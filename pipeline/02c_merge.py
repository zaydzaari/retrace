"""Append the new Japanese (Wikimedia Commons) photos to the archive without changing the existing ones.

Input:  data/kept.csv + clip_image.npy + clip_ids.txt (current archive)
        data/kept_commons.csv + clip_image_commons.npy + clip_ids_commons.txt (from ONLY=commons SUFFIX=_commons 02_filter.py)
Output: the same current-archive files, with the new photos appended (old versions kept as *.before-commons.*)
"""
import csv
import shutil
from pathlib import Path

import numpy as np

DATA = Path(__file__).resolve().parent.parent / "data"
CAP = int(__import__("os").environ.get("CAP", 3000))

for f in ("kept.csv", "clip_image.npy", "clip_ids.txt"):
    b = DATA / f.replace(".", ".before-commons.", 1)
    if not b.exists():
        shutil.copy(DATA / f, b)

old = list(csv.DictReader((DATA / "kept.before-commons.csv").open(encoding="utf-8")))
ex_file = DATA / "exclude.txt"
exclude = {l.strip() for l in ex_file.read_text().splitlines() if l.strip() and not l.startswith("#")} if ex_file.exists() else set()
old_keep = [i for i, r in enumerate(old) if r["id"] not in exclude]
old = [old[i] for i in old_keep]
new = list(csv.DictReader((DATA / "kept_commons.csv").open(encoding="utf-8")))
have = {r["id"] for r in old}
new_ids = (DATA / "clip_ids_commons.txt").read_text().split("\n")
new_emb = np.load(DATA / "clip_image_commons.npy")
assert new_ids == [r["id"] for r in new], "commons ids and rows out of step"
pick = [i for i, r in enumerate(new) if r["id"] not in have and r["id"] not in exclude][:CAP]  # already sorted best-first by 02_filter

rows = old + [new[i] for i in pick]
with (DATA / "kept.csv").open("w", newline="", encoding="utf-8") as f:
    w = csv.DictWriter(f, fieldnames=list(old[0]))
    w.writeheader()
    w.writerows(rows)
old_emb = np.load(DATA / "clip_image.before-commons.npy")[old_keep]
np.save(DATA / "clip_image.npy", np.concatenate([old_emb, new_emb[pick]]))
(DATA / "clip_ids.txt").write_text("\n".join(r["id"] for r in rows))
assert len(rows) == len(np.load(DATA / "clip_image.npy"))
print(f"archive: {len(old)} existing ({len(exclude)} excluded) + {len(pick)} new Japanese = {len(rows)}")
