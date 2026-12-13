import { useEffect, useMemo, useState } from 'react'
import { emptyMemory, exampleMemory, newElement, spawnX } from '../data'
import { nextQuestion } from '../engine/questions'
import { suggestRelax } from '../engine/recover'
import { rank } from '../engine/score'
import type { Archive, AttrKey, Memory, Scored } from '../engine/types'
import { Canvas } from './Canvas'
import { DescribeBox } from './DescribeBox'
import { Inspector } from './Inspector'
import { MemoryPanel, Palette } from './MemoryPanel'
import { Results } from './Results'

export interface PickInfo { item: Scored; rank: number; details: number; questions: number }

interface Props {
  archive: Archive
  /** challenge mode: results hidden until a detail exists, inspector offers "This is it" */
  onPick?: (p: PickInfo) => void
  showExample?: boolean
}

export function SearchView({ archive, onPick, showExample }: Props) {
  const { photos, meta } = archive
  const [memory, setMemory] = useState<Memory>(emptyMemory)
  const [selected, setSelected] = useState<string | null>(null)
  const [skip, setSkip] = useState<Set<AttrKey>>(new Set())
  const [answered, setAnswered] = useState(0)
  const [dismissed, setDismissed] = useState<Set<string>>(new Set())
  const [open, setOpen] = useState<Scored | null>(null)
  const [count, setCount] = useState(24)

  const [resetKey, setResetKey] = useState(0)
  const replaceMemory = (next: Memory, clearText = true) => {
    setMemory(next)
    setSelected(null)
    setSkip(new Set())
    setAnswered(0)
    setDismissed(new Set())
    setCount(24)
    if (clearText) setResetKey(k => k + 1)
  }
  const jump = (id: string) => {
    const node = document.getElementById(id)
    node?.focus({ preventScroll: true })
    node?.scrollIntoView({ block: 'start' })
  }

  const ranked = useMemo(() => rank(memory, photos, meta), [memory, photos, meta])
  const asked = useMemo(() => new Set<AttrKey>([...skip, ...memory.details.map(d => d.key)]), [skip, memory.details])
  const hasInput = memory.elements.length + memory.details.length > 0
  const question = useMemo(() => (hasInput ? nextQuestion(ranked, asked) : null), [ranked, asked, hasInput])
  const suggestion = useMemo(() => {
    const s = hasInput ? suggestRelax(ranked) : null
    return s && !dismissed.has(s.partId) ? s : null
  }, [ranked, dismissed, hasInput])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!selected || !(e.key === 'Delete' || e.key === 'Backspace')) return
      if (!(e.target as Element).closest('.canvas-stage')) return
      e.preventDefault()
      setMemory(m => ({ ...m, elements: m.elements.filter(x => x.id !== selected) }))
      setSelected(null)
    }
    window.addEventListener('keydown', k)
    return () => window.removeEventListener('keydown', k)
  }, [selected])

  const answer = (key: AttrKey, value: string | boolean | null) => {
    setSkip(s => new Set(s).add(key))
    if (value === null) return
    setAnswered(a => a + 1)
    setMemory(m => ({ ...m, details: [...m.details, { key, value, confidence: 0.8 }] }))
  }

  const hidden = onPick && !hasInput
  return (
    <div id="workspace" tabIndex={-1} className="search-workspace mx-auto max-w-[1500px] px-4 pb-16">
      <DescribeBox key={resetKey} onFill={d => replaceMemory({ elements: d.elements, details: d.details, ignored: [] }, false)} />
      <div className="workspace-grid grid gap-5 lg:grid-cols-[150px_minmax(0,1fr)_260px]">
        <aside>
          <h3 className="mb-3 text-xs text-muted">Elements</h3>
          <p className="palette-help">Drag into the picture, or tap to add.</p>
          <Palette rgb={meta.paletteRgb} onAdd={k => { const el = newElement(k, spawnX(k, memory.elements.filter(e => e.kind === k).length)); setMemory(m => ({ ...m, elements: [...m.elements, el] })); setSelected(el.id) }} />
        </aside>
        <section id="drawing" tabIndex={-1} className="drawing-workspace" aria-label="Compose a remembered photograph">
          <div className="canvas-heading mb-3 flex items-baseline justify-between">
            <h3 className="text-xs text-muted">Memory canvas</h3>
            <div className="flex gap-4 text-xs text-muted">
              {showExample && <button className="example-action" onClick={() => { const ex = exampleMemory(photos); if (ex) { replaceMemory(ex.memory); if (window.innerWidth <= 760) requestAnimationFrame(() => jump('drawing')) } }}>Load an example memory</button>}
              {hasInput && <button className="underline hover:text-ink" onClick={() => { replaceMemory(emptyMemory()) }}>Start over</button>}
            </div>
          </div>
          <Canvas elements={memory.elements} selected={selected} rgb={meta.paletteRgb} onSelect={setSelected} onChange={els => setMemory(m => ({ ...m, elements: els }))} />
          <div className="canvas-caption"><span>Place a detail. Move it. Pull a corner to resize.</span><span>Dashed outline = unsure</span></div>
          <p className="canvas-help">Only place details you remember. <span>Keyboard: Tab to select, arrows to move, Shift + arrows to resize, Delete to remove.</span></p>
        </section>
        <aside>
          <h3 className="mb-3 text-xs text-muted">What you remember</h3>
          <div className="search-actions">
            {suggestion && (
              <div className="recovery flex flex-wrap items-center justify-between gap-3 border border-seal/40 bg-seal/5 px-4 py-3" role="status">
                <p className="text-sm">
                  <span className="text-seal">{suggestion.count} photographs</span> match your other details closely.{' '}
                  Would you like to search without <strong className="font-medium">“{suggestion.label.toLowerCase()}”</strong>?
                </p>
                <div className="flex gap-2 text-sm">
                  <button className="border border-seal px-3 py-1.5 text-seal hover:bg-seal/10" onClick={() => { setMemory(m => ({ ...m, ignored: [...m.ignored, suggestion.partId] })); requestAnimationFrame(() => jump('results')) }}>Search without it</button>
                  <button className="px-3 py-1.5 text-muted hover:text-ink" onClick={() => setDismissed(d => new Set(d).add(suggestion.partId))}>Keep it</button>
                </div>
              </div>
            )}
              {hasInput && <button className="jump-results" onClick={() => jump('matches')}>View matches <span aria-hidden="true">↓</span></button>}
          </div>
          <MemoryPanel memory={memory} selected={selected} rgb={meta.paletteRgb} onSelect={setSelected} onChange={setMemory} />
        </aside>
      </div>

      <div id="matches" tabIndex={-1} className="match-tools mt-8 space-y-3">
        {question && (
          <div className="question border border-rule bg-surface px-4 py-3">
            <p className="font-serif text-xl">{question.text}</p>
            <div className="mt-2 flex flex-wrap gap-2 text-sm">
              {question.choices.map(c => (
                <button key={String(c.value)} className="border border-rule px-3 py-1.5 hover:border-seal hover:text-seal" onClick={() => answer(question.key, c.value)}>{c.label}</button>
              ))}
              <button className="px-3 py-1.5 text-muted hover:text-ink" onClick={() => answer(question.key, null)}>I don't remember</button>
            </div>
          </div>
        )}
      </div>

      <div className="mt-8">
        <div id="results" tabIndex={-1} className="results-heading canvas-heading mb-3 flex items-baseline justify-between">
          <h3 className="text-xs text-muted">{hasInput ? 'Closest photographs' : 'The archive'}</h3>
          <button className="text-sm underline" onClick={() => jump('workspace')}>Edit memory ↑</button>
          <span className="text-xs text-muted">{photos.length.toLocaleString()} photographs</span>
        </div>
        {hidden ? (
          <p className="border border-dashed border-rule px-4 py-10 text-center text-muted">Add one thing you remember and the archive will rearrange itself.</p>
        ) : (
          <>
            <Results ranked={ranked} count={count} onOpen={setOpen} />
            {count < photos.length && <button className="mx-auto mt-5 block text-sm text-muted underline hover:text-ink" onClick={() => setCount(c => c + 24)}>Show more</button>}
          </>
        )}
      </div>

      {open && (
        <Inspector item={ranked.find(r => r.photo.id === open.photo.id) ?? open} meta={meta} onClose={() => setOpen(null)}
          action={onPick ? {
            label: 'This is the photograph I remember', onClick: () => {
              const i = ranked.findIndex(r => r.photo.id === open.photo.id)
              setOpen(null)
              onPick({ item: ranked[i], rank: i + 1, details: memory.elements.length + memory.details.length, questions: answered })
            },
          } : undefined} />
      )}
    </div>
  )
}
