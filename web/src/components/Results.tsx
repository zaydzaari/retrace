import type { Scored } from '../engine/types'

export const archiveNo = (id: string) => `No. ${id.slice(1)}`
export function Results({ ranked, count, onOpen }: { ranked: Scored[]; count: number; onOpen: (s: Scored) => void }) {
  return <ul className="results-grid">
    {ranked.slice(0, count).map(r => <li key={r.photo.id}>
      <button onClick={() => onOpen(r)} className="result-record" aria-label={`Open photograph ${archiveNo(r.photo.id)}: ${r.photo.credit.title}, match ${Math.round(r.score * 100)}`}>
        <div className="result-image"><img src={`/photos/thumb/${r.photo.id}.jpg`} alt={r.photo.credit.title} loading="lazy" /></div>
        <div className="result-number"><span>{archiveNo(r.photo.id)}</span>{r.parts.length > 0 && <span>Match {Math.round(r.score * 100)}/100</span>}</div>
        <p className="result-title">{r.photo.credit.title}</p><p className="result-credit">{r.photo.credit.author} · {r.photo.credit.license}</p>
      </button>
    </li>)}
  </ul>
}
