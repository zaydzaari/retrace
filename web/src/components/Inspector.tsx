import { useEffect, useRef, useState } from 'react'
import type { Meta, Scored } from '../engine/types'
import { archiveNo } from './Results'

const LEGEND: Record<string, string> = { sky: 'Sky', tree: 'Trees', building: 'Buildings', mountain: 'Mountains', water: 'Water', grass: 'Grass', road: 'Road', sand: 'Sand', indoor: 'Indoors' }

export function Inspector({ item, meta, onClose, action }: {
  item: Scored
  meta: Meta & { overlay?: Record<string, [number, number, number]> }
  onClose: () => void
  action?: { label: string; onClick: () => void }
}) {
  const dialog = useRef<HTMLDivElement>(null)
  const [overlay, setOverlay] = useState(false)
  const [claim, setClaim] = useState(false)
  const [date] = useState(() => new Date().toLocaleDateString())
  const [copyStatus, setCopyStatus] = useState('')
  const [who, setWho] = useState({ name: '', contact: '', note: '' })
  const p = item.photo
  // The claim request is only shown, copied or printed here; nothing is stored or sent.
  const claimText = [
    'PHOTOGRAPH CLAIM REQUEST (prepared with RETRACE)',
    `Photograph: ${archiveNo(p.id)}`,
    `Date: ${date}`,
    '',
    'What I remembered before finding it:',
    ...(item.parts.length ? item.parts.map(x => `- ${x.label} (${x.s >= 0.7 ? 'matches' : x.s >= 0.3 ? 'partly matches' : 'does not match'})`) : ['- (no details entered)']),
    '',
    `Name: ${who.name}`,
    `Contact: ${who.contact}`,
    `Why I think it is mine: ${who.note}`,
    '',
    'Please verify my identity and connection to this photograph before releasing it.',
  ].join('\n')
  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null
    const panel = dialog.current!
    const focusables = () => Array.from(panel.querySelectorAll<HTMLElement>('button, a[href], input, select, textarea, [tabindex="0"]')).filter(el => !el.hasAttribute('disabled'))
    focusables()[0]?.focus()
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    const k = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose()
      if (e.key !== 'Tab') return
      const items = focusables()
      const first = items[0], last = items[items.length - 1]
      if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last?.focus() }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first?.focus() }
    }
    window.addEventListener('keydown', k)
    return () => { window.removeEventListener('keydown', k); document.body.style.overflow = previousOverflow; previous?.focus() }
  }, [onClose])
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-paper/85 p-4 " onClick={onClose} role="dialog" aria-modal="true" aria-label={`Photograph ${archiveNo(p.id)}`}>
      <div ref={dialog} className="inspector-panel grid max-h-full w-full max-w-5xl gap-6 overflow-auto border border-rule bg-surface p-5 md:grid-cols-[3fr_2fr]" onClick={e => e.stopPropagation()}>
        <div>
          <div className="relative">
            <img src={`/photos/full/${p.id}.jpg`} alt={p.credit.title || 'Archive photograph'} className="w-full" />
            {overlay && <img src={`/photos/seg/${p.id}.png`} alt="" className="absolute inset-0 h-full w-full" style={{ imageRendering: 'pixelated' }} />}
            {overlay && p.people.map((b, i) => (
              <div key={i} className="absolute border-2 border-seal" style={{ left: `${(b.x - b.w / 2) * 100}%`, top: `${(b.y - b.h / 2) * 100}%`, width: `${b.w * 100}%`, height: `${b.h * 100}%` }}>
                {b.color && <span className="absolute -top-5 left-0 bg-paper/80 px-1 text-[10px]">person · {b.color}</span>}
              </div>
            ))}
          </div>
          <label className="mt-3 flex cursor-pointer items-center gap-2 text-sm text-muted">
            <input type="checkbox" checked={overlay} onChange={e => setOverlay(e.target.checked)} className="accent-[#b53226]" />
            Show what the computer sees
          </label>
          {overlay && meta.overlay && (
            <div className="mt-2 flex flex-wrap gap-3 text-xs text-muted">
              {Object.entries(meta.overlay).filter(([k]) => p.cover[k as keyof typeof p.cover]).map(([k, c]) => (
                <span key={k} className="flex items-center gap-1"><i className="inline-block h-3 w-3" style={{ background: `rgb(${c.join(',')})` }} />{LEGEND[k]}</span>
              ))}
              <span className="flex items-center gap-1"><i className="inline-block h-3 w-3 border-2 border-seal" />People</span>
            </div>
          )}
        </div>
        <div className="flex flex-col">
          <div className="flex items-start justify-between">
            <div>
              <p className="text-xs text-muted">{archiveNo(p.id)}</p>
              <h2 className="font-serif text-3xl">Why this photograph?</h2>
            </div>
            <button onClick={onClose} aria-label="Close" className="text-2xl text-muted hover:text-ink">×</button>
          </div>
          <ul className="mt-4 space-y-2 text-sm">
            {item.parts.length === 0 && <li className="text-muted">Add details to your memory to see how this photograph matches.</li>}
            {item.parts.map(x => (
              <li key={x.id} className="flex items-center gap-3">
                <span className={`w-4 text-center ${x.s >= 0.7 ? 'text-seal' : x.s >= 0.3 ? 'text-ink' : 'text-muted'}`}>{x.s >= 0.7 ? '✓' : x.s >= 0.3 ? '~' : '✗'}</span>
                <span className="flex-1">{x.label}</span>
                <span className="text-xs text-muted">{Math.round(x.s * 100)}%</span>
              </li>
            ))}
          </ul>
          {item.parts.length > 0 && (
            <div className="mt-5 flex items-baseline justify-between border-t border-rule pt-4">
              <span className="text-sm text-muted">Similarity</span>
              <span className="font-serif text-4xl text-seal">{Math.round(item.score * 100)}<span className="text-lg text-muted">/100</span></span>
            </div>
          )}
          <p className="mt-2 text-xs text-muted">A similarity ranking, not a probability that this photograph is yours.</p>
          {action && <button onClick={action.onClick} className="button-primary mt-5">{action.label}</button>}
          {!action && !claim && <button onClick={() => setClaim(true)} className="button-primary mt-5">This might be mine</button>}
          {!action && claim && (
            <div className="mt-5 border-t border-rule pt-4 text-sm">
              <h3 className="font-serif text-2xl">Ask the archive to check</h3>
              <p className="mt-1 text-xs text-muted">Prepare a request for an archive volunteer to review. This demo does not send claims or store your contact details.</p>
              {(['name', 'contact', 'note'] as const).map(k => (
                <label key={k} className="mt-3 block">
                  <span className="text-xs text-muted">{k === 'name' ? 'Your name' : k === 'contact' ? 'Phone or email' : 'Why you think it is yours (who is in it, where, when)'}</span>
                  {k === 'note'
                    ? <textarea value={who.note} onChange={e => setWho({ ...who, note: e.target.value })} rows={2} className="mt-1 w-full border border-rule bg-paper px-2 py-1" />
                    : <input value={who[k]} onChange={e => setWho({ ...who, [k]: e.target.value })} className="mt-1 w-full border border-rule bg-paper px-2 py-1" />}
                </label>
              ))}
              <div className="mt-4 flex gap-3">
                <button onClick={async () => { try { await navigator.clipboard.writeText(claimText); setCopyStatus('Request copied.') } catch { setCopyStatus('Copy unavailable. Select the request below or print it.') } }} className="border border-rule px-4 py-2 hover:border-ink">Copy request</button>
                <button onClick={() => window.print()} className="border border-seal bg-seal/10 px-4 py-2 text-seal hover:bg-seal/20">Print request</button>
              </div>
              <p role="status" className="mt-2 text-sm">{copyStatus}</p>
              {copyStatus.startsWith('Copy unavailable') && <textarea aria-label="Prepared request" readOnly value={claimText} className="w-full" rows={6} />}
              <pre className="claim-print hidden whitespace-pre-wrap font-sans text-black print:block">{claimText}</pre>
            </div>
          )}
          <p className="mt-auto pt-6 text-xs text-muted">
            “{p.credit.title || 'Untitled'}” by {p.credit.author} · {p.credit.license} ·{' '}
            <a href={p.credit.url} target="_blank" rel="noreferrer" className="underline">source</a>
          </p>
        </div>
      </div>
    </div>
  )
}
