> **Historical working notes from the hackathon night; parts are out of date.** For the current project see README.md.

# RETRACE: morning report (Sun 13 Dec)

**The story:** *"The photos were saved. The families still can't find them."* (framing in `FRAMING.md`, demo script in `DEMO.md`)
**Live (old version until you approve publishing):** https://retrace.51-170-131-7.sslip.io
**Submit before 10:00.** STILL LIVE (https://stilllive.51-170-131-7.sslip.io) is still online as a backup.

---

## What changed overnight (on the PC, not published yet)

| Change | What it does |
|---|---|
| **New story everywhere** | Landing: 4 boxes (2011 · 790,000 · One by one · 14 towns) + "The only search key a family has is memory. No search engine accepts it. RETRACE does." Search, Challenge, Research, footer, tab title all follow it. Old "74,000" corrected to Kyodo's 68,000. |
| **Research page** | "At a glance" strip, new sources (Kyodo 2026, NPR, AP), section "Why this demonstration does not use the real photographs" (they're private, so RETRACE runs inside the archive). |
| **Japanese photos** | **181** from Wikimedia Commons (plus ~160 already in the archive), paintings and prints filtered out. The landing wall shows them; half of the Memory Challenge rounds use one. More were blocked: Wikimedia asks automated downloaders to include contact details (email or website), and I didn't send yours without asking. |
| **Japanese demo example** | A grandfather carrying his grandchild. Example memory: one person, close to the camera, "I'm sure he wore red". It starts at #20; RETRACE asks "search without red clothing?"; it jumps to **#1**. |
| **Describe it in words** | Type or say the memory, English or Japanese: *"me and my mother at the beach, I think she wore red"*, *「祖母と私、桜の木の下で。祖母は青い着物」*. Fills the canvas; everything can be corrected. 🎤 button where the browser supports speech. |
| **This might be mine** | In the photo view: name, contact, why → copy or print a claim request for the archive. Nothing is stored. |
| **Online human test** | Memory Challenge results are saved anonymously on your server; Research shows the live count. |
| **Quality** | 12 non-photos (paintings, book pages, a banknote) removed from the old archive. Phone layout fixed (landing and header were too wide). |

## Accuracy (simulated memories, right photo in the top 10)

| Memory | RETRACE | Same sentence, read by RETRACE | CLIP text search |
|---|---|---|---|
| Accurate | **85.6%** | 23.6% | 3.2% |
| One colour wrong | **68.2%** | 11.0% | 3.0% |
| One colour wrong, marked unsure | **71.2%** | 12.2% | 2.8% |
| Things forgotten, far off | **17.2%** | 3.8% | 0.8% |

500 memories per row, archive of **3,381 photos**. "Same sentence" = the exact sentence CLIP gets, read by Describe-it-in-words.

## Your morning

1. **Publish** (I'll ask you first): `bash ~/retrace/deploy.sh` then `bash ~/retrace/deploy-results.sh` (the results service). The previous version is kept in `/var/www/retrace.old`.
2. **Share the Memory Challenge** with friends and family right after publishing: https://retrace.51-170-131-7.sslip.io/challenge. Every attempt shows up on the Research page. Don't play it yourself after publishing if you want the numbers to be only other people.
3. **Record the demo** with `DEMO.md` (Win + Alt + R).
4. **Submit before 10:00**: live URL, video, short description:

> RETRACE is a search engine for memory. Fifteen years after the 2011 tsunami, about 790,000 rescued keepsakes, including some 68,000 photographs in Rikuzentakata, are still waiting in storage, and 14 towns have already thrown items away. Families must search by hand, one by one, with only fragments of memory. RETRACE lets them draw, type or say what they remember (in English or Japanese), handles details they remember wrong, and ends with a claim request for the archive. Tested on 2,000 simulated memories (right photo in the top 10 86% of the time vs 3% for text search) and by real people through a live Memory Challenge.

**AI disclosure** (also on the Research page): Claude (Anthropic) wrote much of the code and helped find and check sources; Codex reviewed the idea; pretrained SegFormer, YOLO11 and CLIP models analyse the photos. Make sure it's true for you.
