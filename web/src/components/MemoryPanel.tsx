import { detailLabel, elementLabel } from '../engine/score'
import type { ColorName, Kind, Memory } from '../engine/types'
import { Shape } from './Canvas'

type Rgb = Record<ColorName, [number, number, number]>
const COLORED: Kind[] = ['person', 'house', 'building']
export const KINDS: { kind: Kind; label: string }[] = [
  { kind: 'person', label: 'Person' }, { kind: 'tree', label: 'Tree' }, { kind: 'house', label: 'House' },
  { kind: 'building', label: 'Building' }, { kind: 'mountain', label: 'Mountain' }, { kind: 'water', label: 'Water' },
  { kind: 'sky', label: 'Sky' }, { kind: 'grass', label: 'Grass' }, { kind: 'road', label: 'Road' },
  { kind: 'sand', label: 'Beach' }, { kind: 'car', label: 'Car' },
]
const ICON: Record<Kind, { w: number; h: number }> = {
  person: { w: 0.35, h: 0.9 }, tree: { w: 0.8, h: 0.9 }, house: { w: 0.85, h: 0.8 }, building: { w: 0.6, h: 0.9 },
  mountain: { w: 0.95, h: 0.7 }, water: { w: 0.95, h: 0.6 }, sky: { w: 0.95, h: 0.6 }, grass: { w: 0.95, h: 0.5 },
  road: { w: 0.8, h: 0.8 }, sand: { w: 0.95, h: 0.5 }, car: { w: 0.9, h: 0.6 },
}

export function Palette({ rgb, onAdd }: { rgb: Rgb; onAdd: (k: Kind) => void }) {
  return (
    <div className="palette" aria-label="Elements to add">
      {KINDS.map(({ kind, label }) => (
        <button
          key={kind}
          type="button"
          draggable
          onDragStart={e => { e.dataTransfer.setData('text/kind', kind); e.dataTransfer.effectAllowed = 'copy' }}
          onClick={() => onAdd(kind)}
          className="palette-tile"
          aria-label={`Add ${label.toLowerCase()}`}
          title={`Drag onto the canvas, or click to add a ${label.toLowerCase()}`}
        >
          <svg viewBox="0 0 400 300" aria-hidden="true" className="palette-icon">
            <Shape e={{ kind, x: 0.5, y: 0.5, ...ICON[kind] }} rgb={rgb} />
          </svg>
          <span>{label}</span>
        </button>
      ))}
    </div>
  )
}

function Dots({ value, onChange, label }: { value: number; onChange: (v: number) => void; label: string }) {
  return (
    <div className="flex items-center gap-1" role="group" aria-label={`How sure are you about: ${label}`}>
      {[0.2, 0.4, 0.6, 0.8, 1].map(v => (
        <button key={v} aria-pressed={Math.abs(value - v) < 0.01} onClick={() => onChange(v)} aria-label={`${v * 100}% sure`} title={`${v * 100}% sure`}
          className={`h-5 w-5 border border-seal/70 ${v <= value + 0.01 ? 'bg-seal' : 'bg-transparent'}`} />
      ))}
    </div>
  )
}

interface Props {
  memory: Memory
  selected: string | null
  rgb: Rgb
  onSelect: (id: string) => void
  onChange: (m: Memory) => void
}

export function MemoryPanel({ memory, selected, rgb, onSelect, onChange }: Props) {
  const setEl = (id: string, patch: object) => onChange({ ...memory, elements: memory.elements.map(e => (e.id === id ? { ...e, ...patch } : e)) })
  const restore = (pid: string) => onChange({ ...memory, ignored: memory.ignored.filter(x => x !== pid) })
  const empty = !memory.elements.length && !memory.details.length
  return (
    <div className="space-y-2">
      {empty && <p className="text-sm text-muted">Add a detail to choose its colour and how certain you are.</p>}
      {memory.elements.map(e => {
        const colorOff = memory.ignored.includes(`${e.id}:color`)
        return (
          <div key={e.id} onClick={() => onSelect(e.id)}
            className={`border px-3 py-2 ${selected === e.id ? 'border-seal/70 bg-surface' : 'border-rule'} ${memory.ignored.includes(e.id) ? 'opacity-40' : ''}`}>
            <div className="flex items-center justify-between gap-2 text-sm">
              <span>{elementLabel(e)}</span>
              <button aria-label={`Remove ${elementLabel(e)} from memory`} className="text-muted hover:text-ink" onClick={ev => { ev.stopPropagation(); onChange({ ...memory, elements: memory.elements.filter(x => x.id !== e.id) }) }}>×</button>
            </div>
            <div className="mt-1.5 flex items-center justify-between">
              <span className="text-xs text-muted">How sure? {Math.round(e.confidence * 100)}%</span>
              <Dots value={e.confidence} label={elementLabel(e)} onChange={v => setEl(e.id, { confidence: v })} />
            </div>
            {COLORED.includes(e.kind) && (
              <div className="mt-2">
                {colorOff ? (
                  <button className="text-xs text-seal underline" onClick={() => restore(`${e.id}:color`)}>Colour set aside · use it again</button>
                ) : (
                  <div className="flex flex-wrap gap-1" aria-label="Colour">
                    {(Object.keys(rgb) as ColorName[]).map(c => (
                      <button key={c} title={c} aria-label={c} aria-pressed={e.color === c} onClick={() => setEl(e.id, { color: e.color === c ? undefined : c })}
                        className={`h-6 w-6 border ${e.color === c ? 'border-seal ring-1 ring-seal' : 'border-rule'}`}
                        style={{ background: `rgb(${rgb[c].join(',')})` }} />
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        )
      })}
      {memory.details.map(d => (
        <div key={d.key} className={`border border-rule px-3 py-2 ${memory.ignored.includes(`attr:${d.key}`) ? 'opacity-40' : ''}`}>
          <div className="flex items-center justify-between text-sm">
            <span>{detailLabel(d.key, d.value)}</span>
            <button aria-label={`Remove ${detailLabel(d.key, d.value)}`} className="text-muted hover:text-ink" onClick={() => onChange({ ...memory, details: memory.details.filter(x => x.key !== d.key) })}>×</button>
          </div>
          <div className="mt-1.5 flex items-center justify-between">
            <span className="text-xs text-muted">How sure? {Math.round(d.confidence * 100)}%</span>
            <Dots value={d.confidence} label={detailLabel(d.key, d.value)} onChange={v => onChange({ ...memory, details: memory.details.map(x => (x.key === d.key ? { ...x, confidence: v } : x)) })} />
          </div>
        </div>
      ))}
      {memory.ignored.filter(p => !p.endsWith(':color')).map(p => (
        <button key={p} className="block text-xs text-seal underline" onClick={() => restore(p)}>Use a set-aside detail again</button>
      ))}
    </div>
  )
}
