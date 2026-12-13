> **Historical working notes from the hackathon night; parts are out of date.** For the current project see README.md.

# RETRACE 2.0: reframe and improve

Deadline: submit **before 10:00, Sun 13 Dec 2026**. Live now: https://retrace.51-170-131-7.sslip.io
STILL LIVE stays online as a backup.

---

## 1. The new framing

### One line
> **"The photos were saved. The families still can't find them."**

### The problem, in four answers (every fact sourced)

| Judges ask | Our answer |
|---|---|
| **Why does it matter?** | After a disaster, a rescued photo may be the only picture a family has left of a person who died. After the 2011 tsunami, volunteers pulled hundreds of thousands of photos from the debris, cleaned them and digitised more than 750,000 [NPR 2021]. |
| **Why was it forgotten?** | The rescue made headlines in 2011. Fifteen years later, **about 790,000 items are still in storage** across Iwate, Miyagi and Fukushima, including **about 68,000 photos in Rikuzentakata alone** [Kyodo, 10 Mar 2026]. Nobody reports on boxes in a storeroom. |
| **How do we know it's unsolved?** | Families must **travel there and look through the photos one by one**; the centre finds owners by asking visitors and recognising faces and places [Kyodo]. **14 towns have already thrown items away** because of deterioration, fewer visitors and storage costs, and "the financial burden of preserving them mounts" [Kyodo]. It keeps happening: after Hurricane Helene and the 2025 Los Angeles fires, volunteers posted found photos on Instagram, and one returned 70 of 500+, "little needles in a haystack" [AP, Feb 2025]. |
| **How does our software help?** | **The bottleneck is search, not rescue.** The only search key a family has is memory, and no search engine accepts memory. RETRACE does: draw what you remember, say how sure you are, and it searches from anywhere, including for families who moved away and can't visit. |

### Why the demo photos aren't Japanese, as a strength
> "The real photos are private family photos and must never be put on the public internet. That's exactly why RETRACE is designed to run **inside** the archive, for the families. We tested it on 3,000+ openly licensed family photos, including Japanese ones."

### The 15-second story for the video
Rescue → storage → 15 years → items being thrown away → "they're not lost, they're unfindable" → RETRACE makes memory searchable.

## 2. Improvements (ranked by judging impact)

### P1: must do
1. **Rewrite the story everywhere with the verified facts.**
   - Landing headline and subtitle.
   - Research page: the problem, neglect, proof, sources.
   - Fix old claims: the "74,000 photos" figure becomes **about 68,000 photos (Kyodo 2026)**, and "funding is ending" becomes the verified wording about storage costs and disposal.
2. **Real human test, online.** Right now Memory Challenge results stay only on the player's own device.
   - Add a tiny server endpoint on the VPS that saves anonymous results (no names, nothing personal).
   - The Research page shows live totals: "N real people played; X% found their photo in the top 10".
   - **You share the Challenge link with friends and family (WhatsApp) tonight and early morning.**
   - This is the strongest credibility upgrade: real people, not just simulation.
3. **"This might be mine" (close the loop).** In the photo view, the button gives the family a claim request: the archive number, their memory, and their contact.
   - This turns "a search result" into "a photo going home".
   - It's printable or copyable, so no personal data is stored by us.

### P2: should do
4. **More Japanese photos in the demo archive.**
   - Finish a smaller Japan download (about 4,000 candidates, so about 700–1,000 more photos).
   - Mix them in (expected 20–30% of the archive).
   - Pick a **Japanese family photo** as the "search without…?" example.
   - Re-run the accuracy test.
5. **"Describe it in words."** Many survivors are elderly and won't drag shapes. They type or say *"me and my mother at the beach, she wore red, trees on the left"* and the canvas fills itself.
   - A simple, reliable word parser: no AI service, works offline. It covers people, colours, places and left/right/centre.

### P3: if time allows
6. **日本語 / English switch** for the real users (survivors are Japanese). It needs a native speaker's check, so the Research page says the translation is a draft.
7. **Design polish:** landing, the photo view and mobile.

## 3. Timeline (tonight)

| Time | Step |
|---|---|
| 00:30–01:15 | P1.1 reframe: landing, Research, sources |
| 01:15–02:00 | P1.2 online human test (server endpoint + live results) → **you start sharing the link** |
| 02:00–02:30 | P1.3 "This might be mine" claim request |
| 02:30–03:45 | P2.4 Japanese photos: download (in the background from 00:30), filter, analyze, re-test, new example |
| 03:45–04:45 | P2.5 "Describe it in words" |
| 04:45–05:15 | Deploy, test live, check the other sites |
| 05:15–05:45 | New 2-minute demo script + morning report |
| (spare) | P3 items |

**Your part:** share the Challenge link as soon as it's live (~02:00), record the demo after 06:00, and submit before 10:00.

## 4. New 2-minute demo (draft)

| Time | Screen | Narration |
|---|---|---|
| 0:00 | Memory Challenge countdown | "Look at this photo. You have five seconds." |
| 0:10 | Research facts | "In 2011, volunteers pulled hundreds of thousands of family photos out of the tsunami debris. Fifteen years later, 790,000 rescued items are still in storage, and some towns have started throwing them away." |
| 0:30 | Landing | "They're not lost. They're unfindable. The only search key a family has is memory, and no search engine accepts memory." |
| 0:40 | Describe it / canvas | "RETRACE does. 'My mother and me, a tree behind us, she wore blue.'" |
| 0:55 | Recovery banner | "But memory is imperfect. RETRACE notices 17 photos match everything except the colour, and asks instead of failing." → photo jumps to #1 |
| 1:15 | "This might be mine" | "One click, and the archive gets a claim request with the photo number." |
| 1:30 | Research: human test + benchmark | "Real people found their photo in the top 10 X% of the time. On 2,000 simulated memories it beats text search 84% to 3%." |
| 1:50 | Landing | "The photos were saved. RETRACE helps them find their way home." + URL |

## 5. Sources to cite
- Kyodo via Bernama, "790,000 mementoes from 2011 Japan disaster still stored in hard-hit areas", 10 Mar 2026: https://www.bernama.com/tv/news.php?id=2532759
- NPR, "10 years later, the rescued snapshots damaged in Japan's tsunami", 10 Mar 2021: https://www.npr.org/sections/pictureshow/2021/03/10/973020150/10-years-later-the-rescued-snapshots-damaged-in-japans-tsunami
- AP, "How photos lost in American disasters find their way home…", 12 Feb 2025: https://www.hawaiinewsnow.com/2025/02/13/how-photos-lost-american-disasters-find-their-way-home-with-little-help-people-who-care/
- Plus the existing sources on the Research page (re-checked).
