import { useEffect, useState } from 'react'

type Row = { top1: number; top5: number; top10: number; median: number }
type Bench = { archive: number; perCondition: number; results: Record<string, Record<string, Row>> }
type Human = { found: boolean; rank?: number; seconds: number }

const COND: Record<string, string> = {
  accurate: 'Accurate memory (positions slightly off)',
  wrongColor: 'One colour remembered wrong',
  wrongColorUnsure: 'One colour wrong, but marked as unsure',
  forgotten: '1–2 things forgotten, positions far off',
}

function useJson<T>(url: string) {
  const [d, setD] = useState<T | null>(null)
  useEffect(() => { fetch(url).then(r => (r.ok ? r.json() : null)).then(setD).catch(() => setD(null)) }, [url])
  return d
}

const H2 = ({ children }: { children: React.ReactNode }) => <h2 className="mt-14 font-serif text-3xl">{children}</h2>
const A = ({ href, children }: { href: string; children: React.ReactNode }) => <a href={href} target="_blank" rel="noreferrer" className="text-ink underline">{children}</a>

export function Research() {
  const bench = useJson<Bench>('/benchmark.json')
  // human test: every Memory Challenge played on the live site, stored anonymously by the results service
  const human = useJson<Human[]>('/api/challenge') ?? []
  const found = human.filter(h => h.found)
  const top10 = found.filter(h => h.rank! <= 10).length
  return (
    <main className="editorial-page mx-auto max-w-3xl px-4 pb-20 leading-relaxed text-ink">
      <p className="text-xs text-muted">Research and evidence</p>
      <h1 className="mt-2 font-serif text-5xl">The photos were saved. The families still can't find them.</h1>

      <p className="mt-6 border-l-2 border-seal pl-4 font-serif text-xl text-ink">The photographs were rescued. The problem left is finding them, and the only search key a family has is memory. No search engine accepts memory. RETRACE does.</p>

      <dl className="mt-8 grid grid-cols-2 gap-px border border-rule bg-ink/10 sm:grid-cols-4">
        {[
          ['About 790,000', 'rescued keepsakes still stored, 15 years on (Kyodo 2026)'],
          ['14', 'municipalities have already disposed of stored items (Kyodo 2026)'],
          [bench?.results.accurate ? `${Math.round(bench.results.accurate['RETRACE full'].top10)}% vs ${Math.round(bench.results.accurate['CLIP text search'].top10)}%` : '…', 'right photograph in the top 10: RETRACE vs text search (simulated memories)'],
          [human.length ? String(human.length) : 'Live', human.length ? 'Memory Challenge attempts by real people' : 'human test: results appear here as people play'],
        ].map(([big, text]) => (
          <div key={text} className="bg-paper p-4">
            <dt className="font-serif text-3xl text-ink">{big}</dt>
            <dd className="mt-1 text-xs leading-snug text-muted">{text}</dd>
          </div>
        ))}
      </dl>

      <H2>Why it matters</H2>
      <p className="mt-3">On 11 March 2011 the Great East Japan Earthquake and tsunami swept away homes, and with them family albums. Volunteers recovered photographs from the debris, cleaned and digitised them, and began returning them to their owners. One volunteer project alone digitised more than 750,000 images (<A href="https://www.npr.org/sections/pictureshow/2021/03/10/973020150/10-years-later-the-rescued-snapshots-damaged-in-japans-tsunami">NPR, 2021</A>).</p>
      <p className="mt-3">It is not only Japan. After Hurricane Helene (2024) and the Los Angeles fires (2025), volunteers posted found photographs on social media one at a time; one had returned about 70 of more than 500 (<A href="https://www.hawaiinewsnow.com/2025/02/13/how-photos-lost-american-disasters-find-their-way-home-with-little-help-people-who-care/">AP, 2025</A>).</p>

      <H2>Keepsakes still in storage</H2>
      <p className="mt-3">Fifteen years later, a Kyodo News survey found <strong>about 790,000 rescued items still stored</strong> in Iwate, Miyagi and Fukushima (<A href="https://www.bernama.com/tv/news.php?id=2532759">Kyodo, March 2026</A>).</p>
      <p className="mt-3">14 municipalities have already disposed of stored items, citing deterioration, fewer people coming to collect, and the cost of storage (<A href="https://www.bernama.com/tv/news.php?id=2532759">Kyodo, 2026</A>).</p>

      <H2>How we know it isn't solved</H2>
      <table className="mt-4 w-full text-sm">
        <tbody className="[&_td]:border-b [&_td]:border-rule [&_td]:py-2">
          <tr><td>Rescued items still stored in Iwate, Miyagi and Fukushima (Kyodo 2026)</td><td className="text-right tabular-nums text-ink">about 790,000</td></tr>
          <tr><td>Municipalities that have already disposed of stored items (Kyodo 2026)</td><td className="text-right tabular-nums">14</td></tr>
          <tr><td>Photographs still unclaimed in Rikuzentakata (Kyodo 2026)</td><td className="text-right tabular-nums text-ink">about 68,000</td></tr>
        </tbody>
      </table>
      <p className="mt-3 text-sm text-muted">
        Sources: <A href="https://www.bernama.com/tv/news.php?id=2532759">Kyodo via Bernama (Mar 2026)</A> ·{' '}
        <A href="https://www.nippon-foundation.or.jp/journal/2026/119292/disaster">Nippon Foundation (2026)</A> ·{' '}
        <A href="https://news.tv-asahi.co.jp/news_society/articles/000489729.html">TV Asahi (2026)</A> ·{' '}
        <A href="https://sanriku-archive.org/">Sanriku Archive</A>
      </p>
      <p className="mt-3">The photographs were saved; the problem is finding them. Owners search by visiting in person, and staff identify owners from visitors' information and from the places and people in the pictures (<A href="https://www.bernama.com/tv/news.php?id=2532759">Kyodo, 2026</A>). Families who moved away, or who are elderly, cannot easily do that. And people searching rarely know a date, a place or a filename. They may remember people, clothing or where a tree stood in the photograph.</p>

      <H2>Why this demonstration does not use the real photographs</H2>
      <p className="mt-3">The rescued photographs are private family photographs. They must never be put on the public internet, and the archive releases them only after checking who is asking. That is exactly why RETRACE is designed to run <strong>inside</strong> an archive, for the families, rather than as a public website of their photographs. To show that it works, this demonstration searches thousands of openly licensed family photographs instead, including photographs from Japan, and measures how often people and simulated memories find the right one.</p>

      <H2>How RETRACE helps</H2>
      <p className="mt-3">RETRACE turns those fragments into a search. You place what you remember on a canvas and say how sure you are. Three rules make it fit how memory actually works:</p>
      <ul className="mt-3 list-disc space-y-2 pl-6">
        <li><strong>Empty space is unknown.</strong> Only what you placed is compared. Things you didn't mention never count against a photograph.</li>
        <li><strong>Confidence is weight.</strong> Details you are sure of count more; uncertain ones still help without excluding anything.</li>
        <li><strong>One wrong detail doesn't lose the photograph.</strong> Scores are a confidence-weighted average, not an all-or-nothing match. When several photographs match everything except one detail, RETRACE asks whether to search without it. It never tells you your memory is wrong.</li>
      </ul>
      <p className="mt-3"><strong>Describe it in words.</strong> People who don't want to drag shapes can type or say their memory, in English or Japanese (<span>“me and my mother at the beach, I think she wore red”</span>, <span>「祖母と私、桜の木の下で。祖母は青い着物」</span>). Simple word rules, not an AI service, turn it into the canvas, so it works offline and every guess is visible and can be corrected.</p>
      <p className="mt-3">It also asks questions. Among the closest candidates it finds the question whose answer would split them most evenly (information gain), such as “Was there water nearby?”</p>

      <H2>How it works</H2>
      <ul className="mt-3 list-disc space-y-2 pl-6">
        <li><strong>Scene layout:</strong> <A href="https://arxiv.org/abs/2105.15203">SegFormer</A> (ADE20K) labels every pixel as sky, tree, building, mountain, water, grass, road, sand or indoor. Each photo becomes an 8×6 grid of what is where.</li>
        <li><strong>People:</strong> <A href="https://docs.ultralytics.com/models/yolo11/">YOLO11</A> finds each person; the dominant colour of each torso is extracted with k-means in Lab colour space.</li>
        <li><strong>Why not just text search?</strong> Vision-language models like CLIP are known to be weak at spatial relations and at attaching attributes to the right object (<A href="https://arxiv.org/abs/2210.01936">Yuksekgonul et al., 2022</A>). “A tree on the left, the person on the right wore red” is exactly that kind of query.</li>
        <li>All analysis runs once, offline. Searching runs entirely in your browser: no photograph or memory is sent anywhere. No facial recognition is used.</li>
      </ul>

      <H2>Does it work? Measured results</H2>
      {bench ? (
        <>
          <p className="mt-3 text-sm text-muted">{bench.perCondition.toLocaleString()} held-out simulated memories per condition, searched against all {bench.archive.toLocaleString()} photographs. (Another {bench.perCondition.toLocaleString()} per condition were used to tune the scoring settings and are not counted here.) Percentage of searches where the right photograph was in the top 1 / 5 / 10.</p>
          {Object.entries(bench.results).map(([cond, rows]) => (
            <div key={cond} className="mt-6">
              <h3 className="text-sm text-ink">{COND[cond] ?? cond}</h3>
              <table className="mt-2 w-full text-sm tabular-nums">
                <thead className="text-xs text-muted"><tr><th className="text-left font-normal">Method</th><th className="font-normal">Top 1</th><th className="font-normal">Top 5</th><th className="font-normal">Top 10</th><th className="font-normal">Median rank</th></tr></thead>
                <tbody className="[&_td]:border-b [&_td]:border-rule [&_td]:py-1.5">
                  {Object.entries(rows).map(([m, r]) => (
                    <tr key={m} className={m === 'RETRACE full' ? 'text-ink' : ''}>
                      <td>{m}</td><td className="text-center">{r.top1}%</td><td className="text-center">{r.top5}%</td><td className="text-center">{r.top10}%</td><td className="text-center">{r.median}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ))}
          <p className="mt-4 text-sm text-muted"><strong className="text-ink">How the simulation works, and its limit.</strong> Each simulated memory is built from a photograph's own detected people and scenery, then made imperfect: positions moved, a colour swapped, elements dropped, random confidence. Because these memories come from the same detections the engine uses, they flatter it. The CLIP baseline receives the same memory written as a sentence (for example “a photo of 2 people, someone wearing red, a tree on the left”). “RETRACE from the same sentence” gives that exact sentence to RETRACE's Describe-it-in-words reader instead: same words, four to six times as often in the top 10 as CLIP. A sentence like that says nothing about where each person stood, so the reader scores what is unplaced only on whether it is there. Placing things on the canvas, where they were, is what lifts it much further; the site asks people to do that after typing. Real people are the fairer test, below.</p>
        </>
      ) : <p className="mt-3 text-muted">Benchmark results load here.</p>}

      <h3 className="mt-8 text-sm text-ink">Human test: the Memory Challenge</h3>
      {found.length ? (
        <>
          <p className="mt-2 text-sm"><span className="text-ink">{human.length} real attempts</span> (live count): {found.length} found their photograph ({Math.round(100 * found.length / human.length)}%), {top10} of them in the top 10 results; median position #{[...found].sort((a, b) => a.rank! - b.rank!)[Math.floor(found.length / 2)].rank}; median search time {[...found].sort((a, b) => a.seconds - b.seconds)[Math.floor(found.length / 2)].seconds}s.</p>
          <p className="mt-2 text-xs text-muted">Each player sees a random photograph for five seconds, then searches all photographs from memory, with at most three picks. The search engine is never told the answer. Results are anonymous; testing by the developers is not counted. <a href="/challenge" className="underline">Add yours</a>.</p>
        </>
      ) : <p className="mt-2 text-sm text-muted">Results from real people appear here live as they play. <a href="/challenge" className="underline">Try the Memory Challenge</a>.</p>}

      <H2>Privacy and ethics</H2>
      <ul className="mt-3 list-disc space-y-2 pl-6">
        <li>The real archive uses permission-based access and identity checks. A production RETRACE would run inside that model: private collections, controlled by the archive organisation, never publicly indexed.</li>
        <li>No facial recognition. No automatic ownership decisions: a human verifies before any photograph is released.</li>
        <li>It retrieves existing photographs. It never generates or alters images.</li>
        <li>Intended use: survivors searching together with an archive volunteer at existing viewing events.</li>
        <li>This demonstration uses openly licensed photographs (<a href="/credits" className="underline">credits</a>). We do not have access to, or a partnership with, the Rikuzentakata archive.</li>
      </ul>

      <H2>AI tools disclosure</H2>
      <ul className="mt-3 list-disc space-y-2 pl-6 text-sm">
        <li>Pretrained models used as they are (no training): SegFormer-B5 (NVIDIA, ADE20K), YOLO11x (Ultralytics), CLIP ViT-B/32 (OpenAI, filtering and baseline only).</li>
        <li>Claude (Anthropic) was used to write much of the code and to help find and check sources. Codex (OpenAI) was used to review the idea and redesign the interface.</li>
        <li>“Describe it in words” uses hand-written word rules, not an AI model: what it understood is always shown on the canvas.</li>
        <li>The introduction uses openly licensed demonstration photographs. These are not rescued photographs or images of the disasters described.</li>
      </ul>
    </main>
  )
}
