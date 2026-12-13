import { useState } from 'react'
import { Link } from 'react-router'
import { exampleMemory, loadArchive } from '../data'
import { rank } from '../engine/score'
import { suggestRelax } from '../engine/recover'
import type { Photo } from '../engine/types'

async function searchExample() {
  const { photos, meta } = await loadArchive()
  const example = exampleMemory(photos)
  if (!example) throw new Error('Example unavailable')
  const before = rank(example.memory, photos, meta)
  const suggestion = suggestRelax(before)
  if (!suggestion) throw new Error('Suggestion unavailable')
  const after = rank({ ...example.memory, ignored: [suggestion.partId] }, photos, meta)
  const position = (list: typeof before) => list.findIndex(r => r.photo.id === example.target) + 1
  return { before, after, suggestion, position }
}

function Print({ photo, place }: { photo: Photo; place: number }) {
  return <figure className="example-print">
    <img src={'/photos/' + (place === 1 ? 'full' : 'thumb') + '/' + photo.id + '.jpg'} alt={photo.credit.title || 'Archive photograph'} />
    <figcaption>#{place} · No. {photo.id.slice(1)}</figcaption>
  </figure>
}

export function MemoryExample() {
  const [example, setExample] = useState<Awaited<ReturnType<typeof searchExample>> | null>(null)
  const [phase, setPhase] = useState<'idle' | 'loading' | 'error' | 'before' | 'after'>('idle')
  const recovered = phase === 'after'
  const matches = example && (recovered ? example.after : example.before)
  const run = async () => {
    setPhase('loading')
    try {
      setExample(await searchExample())
      setPhase('before')
    } catch { setPhase('error') }
  }
  return <section className="example-stage" id="story" aria-label="Interactive search example">
    <div className="example-intro">
      <p className="folio">Try a memory</p>
      <h2>“I’m sure he wore <em>red.</em>”</h2>
      <div aria-live="polite" aria-atomic="true">
        {!example ? <p>Imagine looking for the portrait above. You remember where he stood, but you’ve got his shirt colour wrong. See what happens when you search with that memory.</p> :
          recovered ? <p>Without the colour, the portrait moves from <strong>#{example.position(example.before)}</strong> to <strong>#{example.position(example.after)}</strong>. His position was enough to bring the photograph back.</p> :
          <p>The portrait ranks <strong>#{example.position(example.before)}</strong>. RETRACE found {example.suggestion.count} photographs that closely match the other details. What if you leave out the red shirt?</p>}
        {phase === 'error' && <p>The archive couldn’t load. Check your connection and try again.</p>}
      </div>
      <div className="story-actions">
        {!example ? <button className="button-primary" onClick={run} disabled={phase === 'loading'}>{phase === 'loading' ? 'Searching…' : phase === 'error' ? 'Try again' : 'Search this memory'} <span aria-hidden="true">→</span></button> :
          <button className="button-primary" onClick={() => setPhase(recovered ? 'before' : 'after')}>{recovered ? 'Include red again' : 'Search without red'}</button>}
        <Link to="/search" className="example-link">Start your own search ↗</Link>
      </div>
    </div>
    <div className="example-board">
      <div className="board-header"><span>{example ? 'Closest photographs' : 'Example memory'}</span><span>{example ? 'Top 3' : '01'}</span></div>
      {matches ? <div key={phase} className="example-results">
        {matches.slice(0,3).map((r,i) => <Print key={r.photo.id} photo={r.photo} place={i+1} />)}
      </div> : <div className="memory-drawing">
        <svg viewBox="0 0 420 246" fill="none" aria-label="Illustration of a man in red just left of centre" role="img">
          <g stroke="#503c33" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
            <path d="M99 247 Q108 208 146 199 L173 174 211 175 232 199 Q273 206 283 247" fill="#ac3a28"/>
            <path d="M173 149 L171 186 193 205 216 186 211 146" fill="#dcc4a7"/>
            <path d="M145 100 Q136 79 149 62 Q154 37 191 36 Q237 36 238 88 L237 105 Q251 95 242 119 L231 131 Q219 167 194 170 169 169 150 131 Q133 120 137 104Z" fill="#ead7bb"/>
            <path d="M144 105 Q133 69 151 52 Q176 19 220 40 Q251 53 237 106 L226 82 219 68 Q180 75 163 61 Q150 77 151 112Z" fill="#47443c"/>
            <path d="M163 104 Q168 100 177 104 M201 104 Q209 99 220 104 M161 95 Q171 89 180 94 M200 94 Q208 89 221 94 M189 107 L185 122 194 123 M176 137 Q192 144 205 136 M161 183 190 206 170 223 148 198 M219 185 193 206 212 223 232 199 M193 206 V246 M141 231 144 247 M247 231 245 247"/>
            <path d="M236 163 Q270 158 288 124 H332" strokeDasharray="3 4"/>
          </g>
          <text x="280" y="114" fontFamily="Georgia,serif" fontSize="19" fontStyle="italic" fill="#9c3323">Red shirt?</text>
        </svg>
      </div>}
      <div className="board-footer"><span>{recovered ? 'Colour set aside' : 'Red clothing · 100% sure'}</span><Link to="/credits">Photo credits</Link></div>
    </div>
  </section>
}
