"""Keep only real snapshots of people: CLIP zero-shot + YOLO person check. Replaces manual review.

Output: data/kept.csv (best ~1,200), data/clip_image.npy + data/clip_ids.txt (benchmark baseline)
"""
import csv
from pathlib import Path

import numpy as np
import torch
from PIL import Image
from transformers import CLIPModel, CLIPProcessor
from ultralytics import YOLO

ROOT = Path(__file__).resolve().parent.parent
DATA = ROOT / "data"
KEEP = int(__import__('os').environ.get('KEEP', 1200))
MIN_FAM = float(__import__('os').environ.get('MIN_FAM', 0.5))

POS = ["a candid family snapshot photograph of people", "an old family photo", "a vintage photo of children",
       "a casual photo of friends outdoors", "an old photo of a couple"]
NEG = ["a photo of an object", "a scanned document with text", "a drawing or painting", "a poster or advertisement",
       "a screenshot", "a photo of food", "a landscape photo with no people", "a photo of an animal",
       "a statue or sculpture", "an empty room", "a concert on stage", "a sports game in a stadium",
       "a collage of many photos", "a toy or doll", "a professional fashion photo", "a crowd at a protest",
       "a glass lantern slide with a caption", "a postcard", "a mural or fresco", "a classic car show"]

# transformers 5 returns an output object; older versions a tensor
emb = lambda o: o if torch.is_tensor(o) else o.pooler_output
dev = "cuda" if torch.cuda.is_available() else "cpu"
clip = CLIPModel.from_pretrained("openai/clip-vit-base-patch32").to(dev).eval()
proc = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")
yolo = YOLO(str(Path(__file__).parent / "yolo11n.pt"))

with torch.no_grad():
    t = proc(text=POS + NEG, return_tensors="pt", padding=True).to(dev)
    txt = emb(clip.get_text_features(**t))
    txt = txt / txt.norm(dim=-1, keepdim=True)

rows = list(csv.DictReader((DATA / "candidates.csv").open(encoding="utf-8")))
if __import__('os').environ.get('JAPAN') == '1':  # keep only photos found by Japan searches (round 4 + Japan terms)
    from importlib.util import spec_from_file_location, module_from_spec
    _sp = spec_from_file_location("collect", Path(__file__).parent / "01_collect.py"); _c = module_from_spec(_sp); _sp.loader.exec_module(_c)
    jq = set(_c.ROUND4)
    rows = [r for r in rows if r["query"] in jq or any(w in r["query"].lower() for w in ("japan", "showa", "kimono"))]
    print("Japan candidates:", len(rows), flush=True)
if __import__('os').environ.get('ONLY') == 'commons':  # score only the new Wikimedia Commons candidates
    rows = [r for r in rows if r["query"].startswith("commons")]
    print("Commons candidates:", len(rows), flush=True)
# Commons also returns paintings, woodblock prints and catalogue scans: keep only what CLIP sees as a photograph.
# 0.7 was checked by eye on the first 199 Japanese photos: it removes every painting/print, and a few real photos.
PHOTO = ["a photograph of people", "an old photograph", "a candid snapshot", "a black and white photograph"]
ART = ["a painting", "a japanese woodblock print", "an illustration", "a drawing", "a hand-colored print", "a poster",
       "a scanned page of a book", "a museum catalogue photo of an object"]
with torch.no_grad():
    tp = proc(text=PHOTO + ART, return_tensors="pt", padding=True).to(dev)
    tpx = emb(clip.get_text_features(**tp))
    tpx = tpx / tpx.norm(dim=-1, keepdim=True)
MIN_PHOTO = float(__import__('os').environ.get('MIN_PHOTO', 0.7 if __import__('os').environ.get('ONLY') == 'commons' else 0))
SUFFIX = __import__('os').environ.get('SUFFIX', '')  # write to kept<SUFFIX>.csv etc. instead of overwriting
scored, embs, allscores = [], {}, []
for i, r in enumerate(rows):
    p = DATA / "raw" / f"{r['id']}.jpg"
    if not p.exists():
        continue
    im = Image.open(p).convert("RGB")
    with torch.no_grad():
        e = emb(clip.get_image_features(**proc(images=im, return_tensors="pt").to(dev)))
        e = e / e.norm(dim=-1, keepdim=True)
        prob = (100 * e @ txt.T).softmax(-1)[0]
    fam = float(prob[: len(POS)].sum())
    with torch.no_grad():
        photo = float((100 * e @ tpx.T).softmax(-1)[0][: len(PHOTO)].sum())
    det = yolo(im, classes=[0], conf=0.4, verbose=False)[0]
    areas = [(b[2] - b[0]) * (b[3] - b[1]) / (im.width * im.height) for b in det.boxes.xyxy.tolist()]
    big = sum(a >= 0.01 for a in areas)
    allscores.append((r["id"], round(fam, 3), big))
    embs[r["id"]] = e[0].cpu().numpy()
    if 1 <= big <= 8 and fam >= MIN_FAM and photo >= MIN_PHOTO:
        scored.append((fam, r))
    if i % 200 == 0:
        print(f"{i}/{len(rows)} kept so far {len(scored)}", flush=True)

scored.sort(key=lambda x: -x[0])
kept = [r for _, r in scored[:KEEP]]
with (DATA / f"kept{SUFFIX}.csv").open("w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=list(kept[0]))
    w.writeheader()
    w.writerows(kept)
np.save(DATA / f"clip_image{SUFFIX}.npy", np.stack([embs[r["id"]] for r in kept]))
(DATA / f"clip_ids{SUFFIX}.txt").write_text("\n".join(r["id"] for r in kept))
(DATA / f"scores{SUFFIX}.csv").write_text("id,fam,people\n" + "\n".join(f"{a},{b},{c}" for a, b, c in allscores))
print(f"kept {len(kept)} of {len(rows)} (passed filter: {len(scored)})")
