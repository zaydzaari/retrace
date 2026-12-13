> **Historical working notes from the hackathon night; parts are out of date.** For the current project see README.md.

# RETRACE — Build Plan

**Deadline:** Sun 13 Dec 2026, 17:00 · **Submit by:** 16:00 · **Work budget:** ~13 h (after sleep + meals)

> RETRACE is a search engine designed around the imperfections of human memory:
> incomplete (empty space = unknown), uncertain (confidence weights), and sometimes wrong (recovery).

---

## 0. Machine (checked)

| Item | Status | Action |
|---|---|---|
| Python 3.11.9 | ✅ | Use a venv in `pipeline/.venv` |
| Node 24 / npm 11 | ✅ | — |
| GPU RTX 5070 12 GB | ✅ | Installed torch is **CPU-only** → install the CUDA build (cu128) in the venv, in the background while collecting photos |
| Fallback | | CPU works: ~20 min for 1,000 photos with SegFormer-b2. Use b0 if slower. |

---

## 1. Models — what, why

| Model | Exact checkpoint | Job | Why this one |
|---|---|---|---|
| **SegFormer** | `nvidia/segformer-b2-finetuned-ade-512-512` (fallback `-b0-`) | Label every pixel: sky, tree, building, house, mountain, water, grass, road, wall, floor… | ADE20K has the landscape classes YOLO/COCO lacks. Pixel labels → spatial grid for free. |
| **YOLO** | `yolo11n.pt` (ultralytics) | Person boxes (class 0), car boxes (class 2) | Counting and locating individual people; SegFormer merges people into blobs. Nano = fast, good enough. |
| **OpenCV k-means** | `cv2.kmeans` | Torso color per person, color of building region | No extra model. |
| **CLIP** | `openai/clip-vit-base-patch32` | **Baseline only** (text search) in the benchmark | Proves "beats text search". Never shipped to the browser. |

Everything runs **offline once**. The website loads a precomputed `index.json`. No backend.

---

## 2. Dataset

- **Target:** 800–1,200 photos (minimum 500). More photos = scrolling can't beat the search in the challenge.
- **Era/look:** colour family snapshots, roughly 1970–2005: what 2011 family albums held. Some B&W is fine.
- **Source:** Openverse API (aggregates Flickr Commons, Wikimedia, etc.) — gives author, license and source URL per image, so `licenses.csv` builds itself.
  - Queries: `family photo 1980s`, `vintage snapshot`, `family picnic 1970s`, `old family portrait outdoors`, `children 1990s photo`, `family vacation beach 1980s`, `grandparents garden photo`, `school photo 1980s`, …
  - Licenses: CC0, PDM, CC BY, CC BY-SA only (no NC/ND to stay safe).
  - Min long side 600 px. Dedupe by URL + perceptual hash.
- **Curation:** generated contact sheet (`data/review.html`), click to reject junk (scans of text, objects, art). Time-box 20 min.
- **Attribution is mandatory** (CC BY): credits page lists every photo; Inspector shows the credit for the open photo.
- Label the collection on the site: *"Licensed demonstration photographs. Not the Rikuzentakata archive."*

---

## 3. Project structure

```
retrace/
  PLAN.md
  data/
    raw/                 downloaded originals
    licenses.csv         id, file, author, license, source_url, title
    rejected.txt         ids removed in curation
  pipeline/              Python, offline
    requirements.txt
    01_collect.py        Openverse search + download + licenses.csv
    02_review.py         builds review.html contact sheet
    03_analyze.py        resize, SegFormer, YOLO, colors, CLIP → index.json, seg PNGs, clip.npy
    04_memories.py       synthetic memories + CLIP text-baseline ranks → memories.json
  web/                   Vite + React + TS
    public/
      photos/full/       640 px JPEG q78
      photos/thumb/      240 px JPEG
      photos/seg/        segmentation overlay PNG (palette)
      index.json
      benchmark.json
    src/
      engine/types.ts      Photo, Memory, Element, Detail
      engine/score.ts      scoring (single source of truth)
      engine/questions.ts  information-gain question picker
      engine/recover.ts    leave-one-out relaxation
      engine/engine.test.ts  vitest self-checks
      bench/run.ts         runs engine on memories.json → benchmark.json
      components/          Canvas, Palette, DetailPanel, Results, Inspector, QuestionCard, RecoveryBanner, PhotoWall
      pages/               Landing, Search, Challenge, Research, Credits
```

---

## 4. Preprocessing (`03_analyze.py`)

Per photo:

1. **Resize** to 640 px long side (+ 240 px thumb). Keep aspect.
2. **Black & white check:** mean saturation < 0.08 → `bw: true` (colour scoring is skipped for it).
3. **SegFormer** → per-pixel class → mapped to our 9 classes:

| Our class | ADE20K classes |
|---|---|
| `sky` | sky |
| `tree` | tree, palm, plant (outdoor) |
| `building` | building, house, skyscraper, tower, hovel |
| `mountain` | mountain, hill |
| `water` | water, sea, river, lake, waterfall |
| `grass` | grass, field |
| `road` | road, sidewalk, path, dirt track |
| `sand` | sand, beach |
| `indoor` | wall, floor, ceiling, bed, sofa, table, cabinet (used for indoor/outdoor) |

   *House and Building are separate on the canvas but merged in scoring: SegFormer confuses them constantly.*

4. **Grid:** 8 columns × 6 rows. For each class, coverage per cell, quantised to a digit 0–9 → a 48-char string per class. (~430 bytes/photo → index ≈ 0.5–1 MB.)
5. **Environment:** `indoor` if indoor-class pixels > sky+tree+mountain+water+grass pixels, else `outdoor`.
6. **YOLO:** people (conf ≥ 0.4) and cars → normalised boxes `{x,y,w,h}` (centre-based, 0–1).
7. **Torso colour:** crop box x 25–75 %, y 20–55 % → k-means (k=3, Lab) → biggest cluster → nearest named colour:
   `red, orange, yellow, green, blue, purple, pink, brown, black, white, gray`. Store name + Lab.
8. **Building colour:** same, over the building mask pixels (powers the "the house was white" demo).
9. **Attributes for questions:** `env`, `peopleBucket` (0, 1, 2, 3–4, 5+), `background` (class filling most of the top half), `hasWater`, `hasMountain`, `hasTrees`, `hasBuildings`, `bw`, `clothing` (set of colours).
10. **Segmentation overlay PNG** (palette colours per class) for the Inspector toggle.
11. **CLIP image embedding** → `clip.npy` (benchmark only).

### `index.json` record

```json
{
  "id": "p0184", "w": 640, "h": 480, "bw": false, "env": "outdoor",
  "grid": { "sky": "000000009900...", "tree": "..." },
  "people": [{ "x": 0.45, "y": 0.65, "w": 0.10, "h": 0.40, "color": "red", "lab": [52, 60, 38] }],
  "cars": [],
  "colors": { "building": "white" },
  "attrs": { "background": "building", "peopleBucket": "2", "hasWater": false },
  "credit": { "author": "…", "license": "CC BY 2.0", "url": "…" }
}
```

---

## 5. The search engine (`engine/score.ts`)

### Memory (what the canvas produces)

```ts
type Element = { id; kind: 'person'|'tree'|'house'|'building'|'mountain'|'water'|'sky'|'grass'|'road'|'car';
                 x; y; w; h;            // normalised box on a 4:3 canvas
                 color?: ColorName;     // people, house/building
                 confidence: number }   // 0.2 | 0.4 | 0.6 | 0.8 | 1.0
type Detail  = { key: 'env'|'peopleBucket'|'background'|'bw'|'hasWater'|…; value; confidence }
type Memory  = { elements: Element[]; details: Detail[] }
```

### Rule 1 — Empty space is unknown
Only cells **under drawn elements** are scored. Nothing drawn = no penalty. Extra objects in a photo cost nothing.

### Rule 2 — Each detail gets a score 0–1

| Detail | Score |
|---|---|
| Landscape element | Mean class coverage in its cells. Position tolerance: also compare against the grid dilated by 1 cell (×0.7). If the class exists anywhere (>2 % of image) but not there: floor 0.3. → *right object, wrong place still counts.* |
| Person (position) | Greedy match drawn people ↔ detected people by centre distance; score `exp(-d² / (2·0.25²))`. Unmatched drawn person → 0. |
| Person colour | If photo not B&W: `exp(-ΔE_lab / 30)` between chosen and detected torso colour. B&W photo → detail skipped (not 0). |
| Building colour | Same, against `colors.building`. |
| People count | Implied by drawn people: exact 1.0, ±1 0.5, ±2 0.2, else 0. |
| Global detail (env, background…) | 1 if equal, else 0. |

### Rule 3 — Weighted mean, not product

```
score = Σ (confidence_i · weight_i · s_i) / Σ (confidence_i · weight_i)
weights: person position 1.0, landscape 1.0, count 0.8, colour 0.6, global 0.7
```

A **product** is an AND: one wrong detail kills the right photo. A **weighted mean** degrades gracefully: one wrong red dress costs a few points, not the match. Low-confidence details barely move it. **This is the core claim; the benchmark ablation proves it.**

Displayed as `round(score·100)/100`. Ranking = sort. 1,000 photos score in < 5 ms → live on every drag.

### Recovery (`recover.ts`) — "Search without the house colour?"
For each detail *i*: recompute everyone's score without it (O(details × photos), trivial).
Count photos where `s_i < 0.3` but score-without-*i* ≥ current 5th-best score.
If ≥ 3 such photos → banner: *"Several photographs match your other details. Search without **the house colour**?"* Prefer the lowest-confidence detail.
Accept → that detail's confidence goes to 0 (greyed out, one click to restore). **Never says the memory is wrong.**

### Questions (`questions.ts`) — information gain
- Candidates: top 50, weighted by `softmax(score / 0.05)`.
- For every attribute the user hasn't set or skipped: weighted entropy of its values among candidates.
- Ask the highest-entropy one if > 0.5 bits. Answer = a detail at confidence 0.8 (adjustable). "I don't remember" = skip, never asked again.

| Attribute | Question | Choices |
|---|---|---|
| `background` | Do you remember what was behind you? | Mountains · Water · Buildings · Trees · Sky · Wall/room · I don't remember |
| `env` | Was it taken indoors or outdoors? | Indoors · Outdoors · I don't remember |
| `peopleBucket` | How many people were in the photo? | 1 · 2 · 3–4 · 5+ · I don't remember |
| `hasWater` | Was there water nearby — sea, river, lake? | Yes · No · I don't remember |
| `bw` | Was the photo black and white? | Yes · No · I don't remember |

### Self-checks (`engine.test.ts`, vitest)
- Empty memory → all photos score equal.
- Extra objects in a photo don't lower its score.
- One wrong colour at confidence 0.4 keeps the true photo in the top 3 on a 3-photo fixture.
- Recovery suggests the wrong detail on that fixture.
- Question picker returns the attribute that splits a 50/50 fixture.

---

## 6. Benchmark (proof for the judges)

**`04_memories.py`** makes 1,000 synthetic memories from random photos (salient people + the 2–3 largest landscape regions as boxes, with colours, confidences random 0.4–1.0), in 3 conditions:

| Condition | Noise |
|---|---|
| Accurate | positions jittered σ = 0.05 |
| One wrong colour | one colour swapped |
| Forgotten + shifted | 1–2 elements dropped, positions jittered σ = 0.15 |

Each memory is also written as text ("two people, a tree on the left, a white house behind them") → **CLIP text baseline** rank, computed in Python.

**`bench/run.ts`** runs the real engine (same code as the site) on the same memories:

| Method | Top-1 | Top-5 | Top-10 | Median rank |
|---|---|---|---|---|
| Random | k/N | k/N | k/N | N/2 |
| CLIP text search | | | | |
| RETRACE, no confidence (all = 1) | | | | |
| RETRACE, product instead of mean | | | | |
| **RETRACE full** | | | | |

→ `benchmark.json` → rendered on the Research page.

**Honesty notes (printed on the page):** synthetic memories come from the same detections the engine uses, so they flatter it. The fair test is the **human test**: 3–4 people play the Memory Challenge; their real ranks and times are reported separately.

---

## 7. Website

### Pages
1. **Landing** — dark, drifting CSS photo wall (blurred, parallax on mouse; no Three.js). "RETRACE / Some memories are waiting to be found." Buttons: **Begin your search** · **Test your memory**.
2. **Search** — 3 columns + results strip:
   - Left: element palette (SVG icons).
   - Centre: SVG canvas, 4:3. Drag in from palette, drag to move, corner handle to resize, Delete key / button.
   - Right: "Memories" list — each element/detail with confidence dots ●●●○○ and colour swatches.
   - Below: top 24 results, animated reorder (`motion` `layout`), score badge. Question card + recovery banner above results.
   - Click a result → **Inspector**: large photo, segmentation overlay toggle, per-detail ✓ / ~ / ✗ breakdown, score /100, photo credit.
3. **Challenge** — random eligible photo (≥ 1 person + ≥ 1 landscape class), 5-s countdown, hide. Search page in challenge mode: results hidden until ≥ 1 detail; target id is never passed to the engine. "This is it" → *Memory found* + real stats: archive size, time, details, questions answered, rank of target at the moment of selection. Wrong pick → "Not this one" (3 tries, then reveal). Results saved to localStorage + "Copy result" for the human test.
4. **Research** — the problem (74,000 photographs and photo stickers, Rikuzentakata, 15 years, subsidy ending), sources, how it works (pipeline diagram), benchmark table, human test, privacy & ethics, AI tool disclosure.
5. **Credits** — every photo's author, license, link (generated from `licenses.csv`).

### Design tokens
| Token | Value |
|---|---|
| Midnight (bg) | `#090A0C` |
| Archive charcoal (panels) | `#151619` |
| Warm ivory (text) | `#F2EEE6` |
| Faded gold (accent) | `#D6B585` |
| Muted gray | `#969696` |
| Headline font | Cormorant Garamond (`@fontsource`) |
| UI font | Inter (`@fontsource`) |
| Borders | 1 px ivory @ 10 % opacity |
| Extras | subtle film grain overlay, archive numbers `No. 0184` on photos |

### Stack
Vite · React · TypeScript · Tailwind v4 · `motion` · `react-router` · `vitest` · `tsx` (bench script). **Nothing else.**

### Deploy
`npm run build` → Vercel (static). Keep `public/` under ~80 MB (640 px JPEGs ≈ 60 KB each). If Vercel refuses the size: Cloudflare Pages.

---

## 8. Timeline (Sat 12 → Sun 13 Dec)

| Time | You | Claude | Checkpoint |
|---|---|---|---|
| **20:00–21:30** | Approve download; run curation (reject junk) | `01_collect.py`, `02_review.py`, CUDA torch install, scaffold `web/` | ≥ 800 clean photos + licenses.csv |
| **21:30–23:00** | Spot-check segmentation overlays | `03_analyze.py`, `engine/score.ts` + tests, `04_memories.py`, `bench/run.ts` | 🚩 **RETRACE full top-10 ≥ 60 % on "accurate"** — else fix scoring before any UI |
| **23:00–01:00** | Try it, report what feels wrong | Canvas, palette, detail panel, results grid | Drag a tree → results reorder |
| **01:00–07:00** | **Sleep** | — | |
| **07:00–08:00** | | Challenge page | Full challenge end-to-end |
| **08:00–09:30** | Human test with 3–4 people (log results) | Questions + recovery + Inspector | "House was white" moment works |
| **09:30–11:30** | Write demo script | Landing, Research, Credits, polish | |
| **11:30–12:30** | Lunch | Deploy | Live URL works on a phone |
| **12:30–14:30** | **Record demo** | Fix what the recording exposes | |
| **14:30–16:00** | Buffer | Buffer | |
| **16:00** | **SUBMIT** | | |

**No new features after 11:30.**

### Cut order if behind
1. Segmentation overlay toggle → 2. Inspector breakdown (keep score only) → 3. Landing animation (static title) → 4. CLIP baseline (keep random + ablations) → 5. Building colour.
**Never cut:** canvas · scoring · results · challenge · one working recovery moment.

---

## 9. Risks

| Risk | Fallback |
|---|---|
| Scoring misses the 🚩 checkpoint | Tune σ / weights against the benchmark; coarsen grid to 4×3 |
| Openverse returns junk | More specific queries; Wikimedia Commons categories by decade |
| Many B&W photos | Colour skipped for them; add the B&W question |
| CUDA torch install fails | CPU + SegFormer-b0 |
| Deploy too large | Lower JPEG quality / size; Cloudflare Pages |
| Hackathon rules on AI-written code | **Check the rules now**; disclose on the Research page |

---

## 10. Demo moment to rehearse
Draw two people, tree left, **red** house behind → target sits at #9 → banner *"Search without the house colour?"* → accept → target jumps to #1 → open Inspector → overlay shows the house is white. *"Remember this photograph?"*
