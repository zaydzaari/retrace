# RETRACE interface redesign

A public archive reading room: factual text, straight photographs, real record numbers and a precise search tool.

## System

- Paper `#f3f0e8`; surface `#faf8f3`; ink `#242521`; secondary text `#606058`.
- One accent, vermilion `#b53226`, slightly darker than the reference for text contrast. Used for primary actions, the key figure, selections and focus.
- Inter 400/500 for body and controls. Upright Iowan Old Style / Palatino Linotype / Georgia / Yu Mincho / Hiragino Mincho ProN for headings. Tabular figures.
- 4px spacing basis, 12-24px within groups, 32-64px between sections. Landing margins: 64px desktop, 32px tablet, 20px mobile. Working pages: 40px desktop, 20px mobile.
- One-pixel rules, square controls, no site animation, shadows, gradients, textures, decorative arrows or tracked uppercase labels.
- Photographs use their original proportions. Captions and result records use the archive's actual title, author, licence and number. Featured images retain and strengthen the exclusion filter for unrelated tragedies and military material.

## Changed source files

- `src/index.css`
- `src/pages/Landing.tsx`, `Layout.tsx`, `Search.tsx`, `Challenge.tsx`, `Research.tsx`, `Credits.tsx`
- `src/components/Canvas.tsx`, `DescribeBox.tsx`, `MemoryPanel.tsx`, `SearchView.tsx`, `Results.tsx`, `Inspector.tsx`
- `public/favicon.svg`
- This design note.

No dependencies were added. The engine, benchmark code, data logic, archive JSON and source photographs were not edited. Production build output is regenerated under dist/.

## Features and accessibility

Existing search, confidence, recovery, question, example, inspector, claim, challenge-save and research-fetch flows remain in place. The canvas additionally supports Tab selection, arrow-key movement and Shift-arrow resizing. Focus is visible, photograph alt text uses real titles, and the print stylesheet isolates the claim. Responsive grids collapse at tablet/mobile widths; tables and long credits wrap.

## Verification

- `npx tsc -b`: passed.
- `npx vitest run`: passed, 2 files and 13 tests.
- `npm run build`: passed.
- On this Windows host, commands use npx.cmd/npm.cmd because the PowerShell script wrappers are disabled.
- Live browser and screenshot checks could not run: the browser access host was unavailable, and automatic approval review rejected the local headless browser check as blocked by policy. Responsive layout and interactive flows still require a browser review; no screenshot-based claim is made.

The companion video, reproducible script, shot list, narration and credits are in ../video/. FFprobe confirms 45 seconds, 1920x1080, 30fps, H.264, with no audio stream. Opening, fact and ending frames were visually inspected.

Design process informed by the unslop skill by Damir Sokolovsky (@heydamir), CC BY 4.0. The owner's archive/newspaper direction governs this implementation.
