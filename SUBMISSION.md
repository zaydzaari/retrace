# Blind Spot Hackathon — form answers (copy and paste)

Form: https://docs.google.com/forms/d/e/1FAIpQLScog-mz10zNVpSGhoVUtM3Vp_4RELgTa4VTn8Pq6JFAap4kuQ/viewform
Closes: Sunday 13 December, 06:00 AoE (GMT-12) = 18:00 UTC.

## Fill in yourself
- Team Name: (yours)
- Gmail address: (yours)
- Number of team members / Captain's name / members: (yours)

## GitHub repo (public)
https://github.com/zaydzaari/retrace

## How does your project connect to the key phrase? (two sentences max)
The 2011 tsunami photo rescue made headlines, then the news moved on, but fifteen years later about 790,000 rescued keepsakes, including 68,000 photographs in Rikuzentakata alone, are still waiting in storage and 14 towns have already thrown items away. The photos were saved; the families still can't find them, and RETRACE is built for that forgotten second half of the story.

## Description (max 2000 characters)
After the 2011 Great East Japan Earthquake and tsunami, volunteers pulled family photographs from the debris, cleaned them and digitised them. Fifteen years later, about 790,000 rescued keepsakes are still stored in Iwate, Miyagi and Fukushima, including about 68,000 unclaimed photographs in Rikuzentakata (Kyodo News, March 2026). 14 municipalities have already disposed of stored items. Archives now offer online viewing and can search by a person's name, birth year or neighbourhood (Nippon Foundation, 2026). But a family often has none of that: only a picture in their memory, and no way to search with it.

RETRACE gives them that way. You draw, type or say what you remember (English or Japanese): "my grandfather in the middle, I'm sure he wore red, a tree on the left." You say how sure you are of each detail. Blank space counts as unknown, so scenery you forgot never counts against a photograph. When one detail is remembered wrong, RETRACE notices that several photos match everything else and asks "search without red clothing?" instead of failing. "This might be mine" prepares a printable request for an archive volunteer (this demo sends no claims).

How it works: offline, SegFormer maps what is where in every photo (sky, trees, water, buildings) on an 8x6 grid, and YOLO detects people and the pipeline estimates clothing colours. The search runs in the browser in milliseconds: drawings and typed memories stay on the device (optional voice input may use the browser's speech service). No facial recognition.

Does it work? On 3,381 photos and 500 simulated memories with roughly correct positions, the right photo is in the top 10 85.6% of the time. Given the same sentence, RETRACE reaches 23.6% and CLIP text search 3.2%.

The real rescued photos are private, so RETRACE is designed to run inside the archive. This demo uses openly licensed family photos.

AI tools include SegFormer, YOLO11, CLIP, Kokoro narration, Claude and Codex.

## Background research
Sources:
- Kyodo News survey of 37 municipalities (March 2026, via Bernama): about 790,000 rescued items still stored in Iwate, Miyagi and Fukushima; about 68,000 photographs in Rikuzentakata; 14 municipalities have disposed of items (deterioration, fewer people collecting, storage costs). https://www.bernama.com/tv/news.php?id=2532759
- NPR (2021): one volunteer project digitised more than 750,000 rescued images. https://www.npr.org/sections/pictureshow/2021/03/10/973020150/10-years-later-the-rescued-snapshots-damaged-in-japans-tsunami
- AP (2025): after Hurricane Helene and the Los Angeles fires, volunteers posted found photos online one at a time; one returned about 70 of more than 500. https://www.hawaiinewsnow.com/2025/02/13/how-photos-lost-american-disasters-find-their-way-home-with-little-help-people-who-care/
- Yuksekgonul et al. (2022), "When and why vision-language models behave like bags-of-words": CLIP-style models are weak at spatial relations and attaching attributes to the right object, which is exactly what a memory of a photo contains. https://arxiv.org/abs/2210.01936

- Nippon Foundation (Feb 2026), interview with the Rikuzentakata archive: online viewing, index files lent to people far away, and a database to search by the names, ages and former towns of people in the photos. RETRACE is for when a family has none of those. https://www.nippon-foundation.or.jp/journal/2026/119292/disaster

Method and honest limits: 3,381 openly licensed photos; 4,000 simulated memories in four conditions (accurate, one colour wrong, colour wrong but marked unsure, things forgotten). Results are on the 2,000 odd-numbered memories; settings were tuned on 1,000 of the others. Target photos can recur, so this is a held-out memory test, not an unseen-photo test. Ties are scored at their average position. Top 10: 85.6% / 68.2% / 71.2% / 17.2% for RETRACE vs 3.2% / 3.0% / 2.8% / 0.8% for CLIP text search. Across all 2,000 memories the canvas averages about 60%. The canvas gets positions that the sentences omit, so the fair comparison is the two text results. Simulated memories are built from the same detections the engine uses, so they flatter it. Confidence weighting did not raise accuracy in the simulations. The live Memory Challenge collects real results. Full tables: https://retrace.51-170-131-7.sslip.io/research and https://github.com/zaydzaari/retrace

## Demo video link (public, max 2 minutes)
(upload to YouTube as Unlisted, then paste the link)

## URL to your application
https://retrace.51-170-131-7.sslip.io

## Starchart prize track
Optional. Needs a trystarchart.com account. Skip unless you have time.
