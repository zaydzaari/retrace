"""Synthetic memories for the benchmark + CLIP text-search baseline ranks.

Each memory is built from a target photo's own detections, then made imperfect:
  accurate   positions jittered (sigma 0.05)
  wrongColor one remembered colour swapped
  wrongColorUnsure  same, but the person marked that detail as unsure (confidence 0.2-0.4)
  forgotten  1-2 elements dropped, positions jittered (sigma 0.15)
Caveat (shown on the site): memories come from the same detections the engine uses, so they flatter it.
Output: data/memories.json
"""
import json
import random
from pathlib import Path

import numpy as np
import torch
from transformers import CLIPModel, CLIPProcessor

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
N = 1000
rng = random.Random(7)

archive = json.loads((ROOT / "web" / "public" / "index.json").read_text())
photos, meta = archive["photos"], archive["meta"]
COLS, ROWS = meta["cols"], meta["rows"]
COLORS = list(meta["palette"])
LAND = ["tree", "building", "mountain", "water", "sky", "grass", "road", "sand"]


def side(x):
    return "on the left" if x < 0.36 else "on the right" if x > 0.64 else "in the middle"


def region(grid):
    """Box around the cells where a class is strong."""
    v = np.array([int(c) for c in grid], float).reshape(ROWS, COLS)
    if v.sum() == 0:
        return None
    ys, xs = np.mgrid[0:ROWS, 0:COLS]
    cx, cy = ((xs + 0.5) * v).sum() / v.sum() / COLS, ((ys + 0.5) * v).sum() / v.sum() / ROWS
    sx = np.sqrt((((xs + 0.5) / COLS - cx) ** 2 * v).sum() / v.sum())
    sy = np.sqrt((((ys + 0.5) / ROWS - cy) ** 2 * v).sum() / v.sum())
    return {"x": cx, "y": cy, "w": float(np.clip(2.5 * sx, 0.15, 0.8)), "h": float(np.clip(2.5 * sy, 0.15, 0.8))}


def base_memory(p):
    els = []
    for i, d in enumerate(p["people"][:3]):
        e = {"kind": "person", "x": d["x"], "y": d["y"], "w": max(d["w"], 0.08), "h": max(d["h"], 0.2)}
        if i == 0 and d.get("color") and not p["bw"]:
            e["color"] = d["color"]
        els.append(e)
    land = sorted((c for c in LAND if p["cover"].get(c, 0) >= 0.05), key=lambda c: -p["cover"][c])[:2]
    for c in land:
        r = region(p["grid"][c])
        if not r:
            continue
        e = {"kind": c, **r}
        if c == "building" and p["colors"].get("building"):
            e["color"] = p["colors"]["building"]
        els.append(e)
    for i, e in enumerate(els):
        e["id"] = f"e{i}"
        e["confidence"] = round(rng.uniform(0.4, 1.0), 2)
    return els


def jitter(els, s):
    for e in els:
        e["x"] = min(0.97, max(0.03, e["x"] + rng.gauss(0, s)))
        e["y"] = min(0.97, max(0.03, e["y"] + rng.gauss(0, s)))
    return els


def describe(els):
    n = sum(e["kind"] == "person" for e in els)
    words = [f"{n} {'person' if n == 1 else 'people'}"] if n else []
    for e in els:
        if e["kind"] == "person" and e.get("color"):
            words.append(f"someone wearing {e['color']}")
        elif e["kind"] != "person":
            name = "house" if e["kind"] == "building" else e["kind"]
            words.append(f"{'a ' + e['color'] + ' ' if e.get('color') else 'a '}{name} {side(e['x'])}")
    return "a photo of " + ", ".join(words)


def make(cond, p):
    els = base_memory(p)
    if len(els) < 2:
        return None
    if cond == "accurate":
        return jitter(els, 0.05)
    if cond in ("wrongColor", "wrongColorUnsure"):
        colored = [e for e in els if e.get("color")]
        if not colored:
            return None
        e = rng.choice(colored)
        e["color"] = rng.choice([c for c in COLORS if c != e["color"]])
        if cond == "wrongColorUnsure":  # the person marked that detail as uncertain
            e["confidence"] = round(rng.uniform(0.2, 0.4), 2)
        return jitter(els, 0.05)
    drop = rng.randint(1, min(2, len(els) - 1))
    for _ in range(drop):
        els.pop(rng.randrange(len(els)))
    return jitter(els, 0.15)


def main():
    dev = "cuda" if torch.cuda.is_available() else "cpu"
    clip = CLIPModel.from_pretrained("openai/clip-vit-base-patch32").to(dev).eval()
    proc = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")
    img = torch.tensor(np.load(DATA / "clip_image.npy")).to(dev)
    src_ids = (DATA / "clip_ids.txt").read_text().split("\n")
    row_of = {s: i for i, s in enumerate(src_ids)}
    assert all(p["src"] in row_of for p in photos)
    img = img[[row_of[p["src"]] for p in photos]]  # align with archive order

    out = []
    for cond in ("accurate", "wrongColor", "wrongColorUnsure", "forgotten"):
        made = 0
        while made < N:
            ti = rng.randrange(len(photos))
            els = make(cond, photos[ti])
            if not els:
                continue
            text = describe(els)
            with torch.no_grad():
                t = clip.get_text_features(**proc(text=[text], return_tensors="pt", padding=True, truncation=True).to(dev))
                t = t if torch.is_tensor(t) else t.pooler_output
                t = t / t.norm(dim=-1, keepdim=True)
                sims = (img @ t.T)[:, 0]
            clip_rank = int((sims > sims[ti]).sum().item()) + 1
            out.append({"condition": cond, "target": photos[ti]["id"], "text": text, "clipRank": clip_rank,
                        "memory": {"elements": els, "details": [], "ignored": []}})
            made += 1
        print(cond, "done", flush=True)
    (DATA / "memories.json").write_text(json.dumps(out))
    print(f"{len(out)} memories")


if __name__ == "__main__":
    main()
