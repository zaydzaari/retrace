# RETRACE

**The photos were saved. The families still can't find them.**

Live: https://retrace.51-170-131-7.sslip.io

After the 2011 Great East Japan Earthquake and tsunami, volunteers pulled family photographs from the debris, cleaned them and digitised them. Fifteen years later, about 790,000 rescued keepsakes are still stored in Iwate, Miyagi and Fukushima, including about 68,000 photographs in Rikuzentakata alone, and 14 municipalities have already disposed of stored items (Kyodo News survey of 37 municipalities, March 2026). To find yours, you travel there and look through them by hand.

A family searching for a photograph rarely knows a date or a file name. They remember fragments: *my mother, a tree on the left, I think she wore red.* No search engine accepts that. RETRACE does.

## What it does

- **Draw, type or say what you remember** (English or Japanese): people, clothing colours, trees, houses, sea, mountains, and where they were.
- **Say how sure you are** about each detail. Sure details count more; unsure ones still help.
- **Empty space is unknown.** Only what you remember is compared; nothing you left out counts against a photograph.
- **One wrong detail doesn't lose the photograph.** When several photographs match everything except one detail, RETRACE asks: *search without "red clothing"?*
- **It asks questions** that best split the remaining candidates ("Was there water nearby?").
- **"This might be mine"** prepares a claim request for the archive, which verifies it before releasing any photograph.
- **Memory Challenge:** see a photograph for five seconds, then find it again among 3,381 others. Anonymous results feed a live human test on the Research page.

Searching runs entirely in the browser. No photograph or memory is sent anywhere. No facial recognition.

## Does it work?

500 held-out simulated memories per condition, searched against 3,381 photographs. Percentage with the right photograph in the top 10 (full tables on the site's Research page and in `web/public/benchmark.json`):

| Memory | RETRACE (canvas) | RETRACE from the same sentence | CLIP text search | Random |
|---|---|---|---|---|
| Accurate | **85.6%** | 18.8% | 3.2% | 0.3% |
| One colour remembered wrong | **68.2%** | 12.2% | 3.0% | 0.3% |
| One colour wrong, marked unsure | **71.2%** | 11.8% | 2.8% | 0.3% |
| 1–2 things forgotten, positions far off | **17.2%** | 3.8% | 0.8% | 0.3% |

Limits, stated plainly: the simulated memories are built from the same detections the engine uses, so they flatter it. The even-numbered memories were used to tune the settings and are not counted. Ties are scored at their average position. Real people (the Memory Challenge) are the fairer test.

## Why the demo doesn't use the real photographs

The rescued photographs are private family photographs. They must never be put on the public internet. RETRACE is designed to run **inside the archive**, for families searching with a volunteer. This demonstration searches openly licensed family photographs instead (Openverse and Wikimedia Commons, including photographs from Japan). We have no access to, or partnership with, the Rikuzentakata archive.

## How it works

1. **Offline, once** (`pipeline/`, Python, one GPU):
   - `01_collect.py`, `01b_commons.py`: collect openly licensed family photographs (no NC/ND licences).
   - `02_filter.py`, `02c_merge.py`: keep real family photographs (CLIP checks; paintings and documents removed).
   - `03_analyze.py`: [SegFormer-B5 (ADE20K)](https://huggingface.co/nvidia/segformer-b5-finetuned-ade-640-640) labels every pixel (sky, tree, building, mountain, water, grass, road, sand); each photo becomes an 8×6 grid of what is where. [YOLO11x](https://docs.ultralytics.com/models/yolo11/) finds people and cars; each person's clothing colour comes from k-means in Lab colour space. Output: `web/public/index.json`.
   - `04_memories.py`: simulated memories and the [CLIP ViT-B/32](https://huggingface.co/openai/clip-vit-base-patch32) text-search baseline.
2. **In the browser** (`web/`, React + TypeScript): `src/engine/` scores every photograph against the memory in a few milliseconds (`score.ts`), reads typed memories (`describe.ts`), suggests what to drop (`recover.ts`) and picks questions (`questions.ts`).
3. **Results service** (`server/results.py`): stores anonymous Memory Challenge results (found, rank, seconds). No names, no photos.

## Data and models

| What | Where |
|---|---|
| Photo analysis (3,381 photos) | `web/public/index.json` |
| Accuracy results | `web/public/benchmark.json` |
| Simulated memories, candidate lists, filter scores, CLIP embeddings | `data/` |
| The 3,381 photographs (full size, thumbnails, scene maps) | [Release v1.0](https://github.com/zaydzaari/retrace/releases/tag/v1.0): `retrace-photos.zip`, unzip into `web/public/photos/` |
| YOLO11x / YOLO11n weights | [Release v1.0](https://github.com/zaydzaari/retrace/releases/tag/v1.0), put in `pipeline/` (or let Ultralytics download them) |
| SegFormer-B5, CLIP ViT-B/32 | Downloaded automatically from Hugging Face (links above) |

Not included: `data/raw/` (2.8 GB, 14,372 unfiltered downloads, most rejected by the filter).

## Run it

```bash
cd web
npm install
# put the photos from the release in web/public/photos/
npm run dev          # site at http://localhost:5173
npx vitest run       # tests
npm run bench        # re-run the accuracy benchmark (writes public/benchmark.json)
```

## Photo credits

Every photograph's title, author, licence and source link are in `web/public/index.json` and on the site's Credits page. Photographs are used under their CC0, public domain, CC BY or CC BY-SA licences.

## AI tools disclosure

- Pretrained models used as they are (no training): SegFormer-B5 (NVIDIA), YOLO11x/YOLO11n (Ultralytics), CLIP ViT-B/32 (OpenAI, filtering and baseline only).
- Claude (Anthropic) was used to write much of the code and to help find and check sources. Codex (OpenAI) was used to review the idea and redesign the interface.
- "Describe it in words" uses hand-written word rules, not an AI model.

## Sources

- Kyodo News via Bernama, March 2026: https://www.bernama.com/tv/news.php?id=2532759
- NPR, 2021: https://www.npr.org/sections/pictureshow/2021/03/10/973020150/10-years-later-the-rescued-snapshots-damaged-in-japans-tsunami
- AP, 2025: https://www.hawaiinewsnow.com/2025/02/13/how-photos-lost-american-disasters-find-their-way-home-with-little-help-people-who-care/
