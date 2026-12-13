"""Analyze every kept photo once: SegFormer scene grid, YOLO people/cars, colours, attributes.

Output: web/public/index.json, web/public/photos/{full,thumb,seg}/<id>.(jpg|png)
"""
import csv
import json
from pathlib import Path

import cv2
import numpy as np
import torch
from PIL import Image
from transformers import SegformerForSemanticSegmentation, SegformerImageProcessor
from ultralytics import YOLO

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
PUB = ROOT / "web" / "public"
SEG_ID = __import__("os").environ.get("SEG", "nvidia/segformer-b5-finetuned-ade-640-640")
COLS, ROWS = 8, 6

# Our classes -> ADE20K label names. House+building merged: SegFormer confuses them.
CLASSES = {
    "sky": ["sky"],
    "tree": ["tree", "palm", "plant", "flower"],
    "building": ["building", "house", "skyscraper", "tower", "hovel"],
    "mountain": ["mountain", "hill"],
    "water": ["water", "sea", "river", "lake", "waterfall", "swimming pool"],
    "grass": ["grass", "field", "land"],
    "road": ["road", "sidewalk", "path", "dirt track"],
    "sand": ["sand"],
    "indoor": ["wall", "floor", "ceiling", "bed", "cabinet", "table", "curtain", "sofa", "shelf", "rug", "armchair",
               "desk", "wardrobe", "lamp", "cushion", "fireplace", "refrigerator", "stairs", "bookcase", "chandelier",
               "pillow", "kitchen island", "stove", "countertop", "chair", "door"],
}
OVERLAY = {"sky": (120, 170, 230), "tree": (60, 160, 70), "building": (220, 120, 60), "mountain": (140, 110, 90),
           "water": (40, 110, 220), "grass": (150, 210, 90), "road": (150, 150, 150), "sand": (230, 210, 140),
           "indoor": (170, 120, 200)}
PALETTE = {"red": (200, 30, 40), "orange": (230, 120, 30), "yellow": (235, 210, 50), "green": (40, 140, 60),
           "blue": (40, 80, 180), "purple": (120, 50, 150), "pink": (235, 140, 170), "brown": (120, 75, 40),
           "black": (25, 25, 25), "white": (240, 240, 235), "gray": (128, 128, 128)}


def rgb2lab(rgb: np.ndarray) -> np.ndarray:
    """(N,3) uint8 RGB -> (N,3) float CIE Lab (L 0-100, a/b signed)."""
    lab = cv2.cvtColor(rgb.reshape(-1, 1, 3).astype(np.uint8), cv2.COLOR_RGB2LAB).reshape(-1, 3).astype(float)
    return np.stack([lab[:, 0] * 100 / 255, lab[:, 1] - 128, lab[:, 2] - 128], 1)


PAL_NAMES = list(PALETTE)
PAL_LAB = rgb2lab(np.array([PALETTE[n] for n in PAL_NAMES]))


def dominant_color(pixels: np.ndarray):
    """Largest k-means cluster of RGB pixels -> (name, lab)."""
    if len(pixels) < 50:
        return None
    if len(pixels) > 4000:
        pixels = pixels[np.random.default_rng(0).choice(len(pixels), 4000, replace=False)]
    lab = rgb2lab(pixels).astype(np.float32)
    _, labels, centers = cv2.kmeans(lab, 3, None, (cv2.TERM_CRITERIA_EPS + cv2.TERM_CRITERIA_MAX_ITER, 20, 1.0), 2,
                                    cv2.KMEANS_PP_CENTERS)
    c = centers[np.bincount(labels.ravel(), minlength=3).argmax()]
    name = PAL_NAMES[int(np.linalg.norm(PAL_LAB - c, axis=1).argmin())]
    return name, [round(float(v), 1) for v in c]


def main():
    dev = "cuda" if torch.cuda.is_available() else "cpu"
    proc = SegformerImageProcessor.from_pretrained(SEG_ID)
    seg = SegformerForSemanticSegmentation.from_pretrained(SEG_ID).to(dev).eval()
    yolo = YOLO(str(Path(__file__).parent / __import__("os").environ.get("YOLO", "yolo11x.pt")))

    names = {i: n.strip().lower() for i, n in seg.config.id2label.items()}
    lut = np.full(len(names), -1, np.int8)  # ADE id -> our class index
    cls_list = list(CLASSES)
    for ci, (c, ade) in enumerate(CLASSES.items()):
        for a in ade:
            ids = [i for i, n in names.items() if n == a or n.split(",")[0] == a]
            assert ids, f"ADE20K label not found: {a}"
            lut[ids] = ci

    for d in ("full", "thumb", "seg"):
        (PUB / "photos" / d).mkdir(parents=True, exist_ok=True)

    rows = list(csv.DictReader((DATA / "kept.csv").open(encoding="utf-8")))
    index = []
    # incremental: photos already analysed keep their number and results (FULL=1 rebuilds everything)
    old = {} if __import__("os").environ.get("FULL") == "1" or not (PUB / "index.json").exists() else \
        {p["src"]: p for p in json.loads((PUB / "index.json").read_text())["photos"]}
    next_n = max((int(p["id"][1:]) for p in old.values()), default=0) + 1
    for n, r in enumerate(rows, 1):
        if r["id"] in old:
            index.append(old[r["id"]])
            continue
        pid = f"p{next_n:04d}"
        next_n += 1
        im = Image.open(DATA / "raw" / f"{r['id']}.jpg").convert("RGB")
        im.thumbnail((640, 640))
        im.save(PUB / "photos" / "full" / f"{pid}.jpg", quality=78)
        th = im.copy()
        th.thumbnail((240, 240))
        th.save(PUB / "photos" / "thumb" / f"{pid}.jpg", quality=72)
        W, H = im.size
        arr = np.asarray(im)

        # --- scene segmentation -> our classes per pixel
        with torch.no_grad():
            logits = seg(**proc(images=im, return_tensors="pt").to(dev)).logits
            ade = torch.nn.functional.interpolate(logits, size=(H, W), mode="bilinear").argmax(1)[0].cpu().numpy()
        lab = lut[ade]

        grid, cover = {}, {}
        for ci, c in enumerate(cls_list):
            m = (lab == ci).astype(np.float32)
            cover[c] = float(m.mean())
            cells = cv2.resize(m, (COLS, ROWS), interpolation=cv2.INTER_AREA)
            if cover[c] >= 0.005:
                grid[c] = "".join(str(min(9, int(round(v * 9)))) for v in cells.ravel())

        ov = np.zeros((H, W, 4), np.uint8)
        for ci, c in enumerate(cls_list):
            ov[lab == ci] = (*OVERLAY[c], 150)
        Image.fromarray(ov).resize((W // 2, H // 2), Image.NEAREST).save(PUB / "photos" / "seg" / f"{pid}.png", optimize=True)

        # --- people and cars
        det = yolo(im, classes=[0, 2], conf=0.4, verbose=False)[0]
        people, cars = [], []
        for (x0, y0, x1, y1), k in zip(det.boxes.xyxy.tolist(), det.boxes.cls.tolist()):
            box = {"x": round((x0 + x1) / 2 / W, 3), "y": round((y0 + y1) / 2 / H, 3),
                   "w": round((x1 - x0) / W, 3), "h": round((y1 - y0) / H, 3)}
            if box["w"] * box["h"] < 0.005:
                continue
            if int(k) == 2:
                cars.append(box)
                continue
            # torso: middle half horizontally, 20-55 % down the box
            tx0, tx1 = int(x0 + 0.25 * (x1 - x0)), int(x0 + 0.75 * (x1 - x0))
            ty0, ty1 = int(y0 + 0.20 * (y1 - y0)), int(y0 + 0.55 * (y1 - y0))
            col = dominant_color(arr[ty0:ty1, tx0:tx1].reshape(-1, 3))
            if col:
                box["color"], box["lab"] = col
            people.append(box)
        people.sort(key=lambda b: -b["w"] * b["h"])
        people = people[:8]

        hsv = cv2.cvtColor(arr, cv2.COLOR_RGB2HSV)
        bw = bool(hsv[..., 1].mean() / 255 < 0.1)
        colors = {}
        if not bw and cover.get("building", 0) >= 0.03:
            bc = dominant_color(arr[lab == cls_list.index("building")])
            if bc:
                colors["building"] = bc[0]
                colors["buildingLab"] = bc[1]

        outdoor = sum(cover[c] for c in cls_list if c != "indoor")
        top = {c: float((lab[: H // 2] == ci).mean()) for ci, c in enumerate(cls_list) if c not in ("road", "sand", "grass")}
        background = max(top, key=top.get) if max(top.values()) > 0.05 else "unknown"
        k = len(people)
        attrs = {
            "env": "indoor" if cover["indoor"] > outdoor else "outdoor",
            "background": background,
            "peopleBucket": "0" if k == 0 else "1" if k == 1 else "2" if k == 2 else "3-4" if k <= 4 else "5+",
            "hasWater": cover["water"] > 0.03,
            "hasMountain": cover["mountain"] > 0.03,
            "hasTrees": cover["tree"] > 0.05,
            "hasBuildings": cover["building"] > 0.05,
            "bw": bw,
        }
        index.append({
            "id": pid, "w": W, "h": H, "bw": bw, "grid": grid,
            "cover": {c: round(v, 3) for c, v in cover.items() if v >= 0.005},
            "people": people, "cars": cars, "colors": colors, "attrs": attrs,
            "credit": {"title": r["title"], "author": r["author"], "license": r["license"], "url": r["source_url"]},
            "src": r["id"],
        })
        if n % 100 == 0:
            print(f"{n}/{len(rows)}", flush=True)

    meta = {"cols": COLS, "rows": ROWS, "palette": {n: [round(float(v), 1) for v in PAL_LAB[i]] for i, n in enumerate(PAL_NAMES)},
            "paletteRgb": PALETTE, "overlay": OVERLAY}
    (PUB / "index.json").write_text(json.dumps({"meta": meta, "photos": index}, separators=(",", ":")))
    print(f"done: {len(index)} photos")


if __name__ == "__main__":
    main()
