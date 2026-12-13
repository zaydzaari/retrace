import { useId, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { newElement } from '../data'
import type { ColorName, Element, Kind } from '../engine/types'

export const VW = 400, VH = 300
const LAYER: Record<Kind, number> = { sky: 0, mountain: 1, water: 2, sand: 2, grass: 2, road: 3, building: 4, house: 4, tree: 5, car: 6, person: 7 }
type Rgb = Record<ColorName, [number, number, number]>
// A little less saturation gives the archive's colours a printed-ink finish.
// This only affects the illustration; the remembered colour stays unchanged.
const rgbStr = (c: [number, number, number]) => {
  const grey = (c[0] + c[1] + c[2]) / 3
  return `rgb(${c.map(v => Math.round(v * .8 + grey * .2)).join(',')})`
}
const ink = { stroke: '#363931', strokeWidth: 1.15, vectorEffect: 'non-scaling-stroke' as const, strokeLinejoin: 'round' as const, strokeLinecap: 'round' as const }

/** Artwork occupies the search box; a human keeps its proportions within it. */
export function Shape({ e, rgb }: { e: Pick<Element, 'kind' | 'x' | 'y' | 'w' | 'h' | 'color'>; rgb: Rgb }) {
  const id = useId().replace(/:/g, '')
  const x = (e.x - e.w / 2) * VW, y = (e.y - e.h / 2) * VH, w = e.w * VW, h = e.h * VH
  const c = e.color ? rgbStr(rgb[e.color]) : null
  let drawing: ReactNode
  switch (e.kind) {
    case 'person':
      drawing = <>
        {/* Seven-head figure: relaxed shoulders, sleeves, hands, tailored trousers. */}
        <path {...ink} d="M14 55 L30 55 L29 75 L28 95 L22.5 95 L21 72 L18.5 95 L13 95 L13.5 75 Z" fill="#686b63" />
        <path {...ink} d="M13 94 L18.5 94 L18.5 98.5 L9.5 98.5 Q9 96 13 94 Z M22.5 94 L28 94 Q32.5 96 32 98.5 L22.5 98.5 Z" fill="#373c36" />
        <path {...ink} d="M17.5 14 L17.5 21 L14 23 L22 28 L30 22 L25 20 L25 14 Z" fill="#d4b89a" />
        <path {...ink} d="M6.5 44 L12 45 L11 56 Q10 61 7.5 59 L6 55 Z M31.5 44 L37 43 L38 54 Q38 59 35 59 L33 56 Z" fill="#d4b89a" />
        <path {...ink} d="M17 21 Q12 22 9 25 L5.5 45 L12 47 L14 34 L13 57 Q21 59 30 57 L29.5 34 L32 46 L38 44 L34.5 26 Q32 23 26 21 L22 25 Z" fill={c ?? '#9a9d93'} />
        <path {...ink} d="M17 22 L20 28 L22 25 L25 28 L27 22 M22 28 L22 55 M17 53 L20 53" fill="none" strokeOpacity=".5" strokeWidth=".7" />
        <path {...ink} d="M15 7 Q15 1.5 21.5 1.5 Q28 1.5 28 8 L27 13 Q26 18 22 18 Q17 18 16 13 Z" fill="#d4b89a" />
        <path {...ink} d="M15 10 Q12.5 2 20 1.5 Q28 -0.2 28.5 7 L27 11 L25 6 Q20 8 16 6 Z" fill="#46463e" />
      </>
      break
    case 'tree':
      drawing = <>
        <path {...ink} d="M44 98 Q48 80 46 61 L29 42 L33 38 L49 52 L52 27 L58 28 L55 59 L73 43 L77 47 L56 69 L58 98 Z" fill="#9a8468" />
        <path {...ink} d="M17 46 C3 47 0 36 6 29 C3 19 15 14 25 17 C29 4 45 1 54 9 C67 1 81 9 81 20 C96 19 102 34 94 42 C95 54 77 59 67 52 C53 61 38 55 35 49 C27 54 19 52 17 46 Z" fill="#899580" />
        <path {...ink} d="M7 32 Q12 25 24 29 C25 19 41 17 48 25 C57 17 70 22 71 31 C84 25 97 33 94 43 C91 55 75 58 66 51 C54 61 39 55 35 49 C23 55 10 49 7 42 Z" fill="#6f816b" />
        <path {...ink} d="M17 39 Q23 43 31 39 M47 34 Q53 38 60 33 M70 44 Q78 47 85 42 M50 75 L51 92" fill="none" strokeOpacity=".55" strokeWidth=".8" />
      </>
      break
    case 'house':
      drawing = <>
        <path {...ink} d="M10 43 L90 43 L90 96 L10 96 Z" fill={c ?? '#c7bc9f'} />
        <path {...ink} d="M10 44 L50 13 L90 44 Z" fill="#e0d5bc" />
        <path {...ink} d="M2 45 Q13 36 22 24 L49 3 L77 24 Q87 37 98 45 L88 49 L50 18 L12 49 Z" fill="#626d68" />
        <path {...ink} d="M11 42 L49 11 L89 42 M23 27 L28 31 M35 17 L40 21 M60 19 L65 15 M73 30 L78 26" fill="none" stroke="#d1d1bd" strokeWidth=".7" />
        <path {...ink} d="M17 60 L38 60 L38 79 L17 79 Z M65 60 L83 60 L83 79 L65 79 Z" fill="#dce0d6" />
        <path {...ink} d="M27.5 60 L27.5 79 M17 69.5 L38 69.5 M74 60 L74 79 M65 69.5 L83 69.5" fill="none" strokeWidth=".75" />
        <path {...ink} d="M45 61 L59 61 L59 96 L45 96 Z" fill="#7d7865" />
        <path {...ink} d="M55 76 L55 80 M7 97 L93 97 M10 88 L39 88 M64 88 L90 88" fill="none" strokeWidth=".8" />
      </>
      break
    case 'building':
      drawing = <>
        <path {...ink} d="M6 7 L93 7 L93 98 L6 98 Z" fill={c ?? '#b1b0a0'} />
        <path d="M81 8 L93 8 L93 98 L81 98 Z" fill="#242521" fillOpacity=".1" />
        <path {...ink} d="M3 2 L96 2 L96 9 L3 9 Z" fill="#7c8276" />
        {[0, 1, 2].flatMap(row => [0, 1, 2].map(col => <g key={`${row}-${col}`}>
          <rect {...ink} x={17 + col * 24} y={19 + row * 23} width="13" height="14" fill="#dce2da" strokeWidth=".8" />
          <path {...ink} d={`M${17 + col * 24} ${26 + row * 23} h13`} fill="none" strokeWidth=".6" />
        </g>))}
        <path {...ink} d="M41 83 L58 83 L58 98 L41 98 Z" fill="#59655e" />
        <path {...ink} d="M49.5 84 L49.5 98 M3 98 L96 98" fill="none" strokeWidth=".8" />
      </>
      break
    case 'mountain':
      drawing = <>
        <path {...ink} d="M2 98 L22 44 L34 57 L60 2 L98 98 Z" fill="#b6beb1" />
        <path {...ink} d="M2 98 L34 13 L55 55 L67 38 L98 98 Z" fill="#7e9084" />
        <path d="M34 14 L42 50 L34 43 L26 49 Z" fill="#ecebdf" />
        <path {...ink} d="M34 44 L43 67 L35 83 M67 39 L61 67 L77 97" fill="none" strokeOpacity=".4" strokeWidth=".8" />
        <path d="M2 98 L23 80 L38 89 L55 76 L80 88 L98 98 Z" fill="#647d73" />
      </>
      break
    case 'water':
      drawing = <>
        <rect x=".5" y=".5" width="99" height="99" fill="#b2c9c7" />
        <path d="M0 60 Q25 55 50 61 T100 60 L100 100 L0 100 Z" fill="#9fbab8" />
        <path {...ink} d="M1 2 H99 M9 25 H31 M43 19 H72 M68 42 H91 M20 51 H49 M7 76 H27 M42 82 H76" fill="none" stroke="#597975" strokeWidth=".8" />
        <path {...ink} d="M27 34 H54 M56 64 H86 M13 89 H38" fill="none" stroke="#eef0e4" strokeWidth="1.2" />
      </>
      break
    case 'sky':
      drawing = <>
        <defs><linearGradient id={`${id}-sky`} x2="0" y2="1"><stop stopColor="#b9cfce" /><stop offset="1" stopColor="#e6e8dc" /></linearGradient></defs>
        <rect width="100" height="100" fill={`url(#${id}-sky)`} />
        <path d="M12 40 C7 32 14 26 22 28 C24 14 40 14 44 26 C54 23 61 32 56 40 Z M64 67 C59 61 65 55 72 57 C76 46 87 50 88 57 C96 55 99 63 95 67 Z" fill="#f6f3e9" />
        <path {...ink} d="M13 41 H56 M65 68 H95" stroke="#93aaa6" fill="none" strokeWidth=".7" />
      </>
      break
    case 'grass':
      drawing = <>
        <path d="M0 8 Q25 0 51 6 T100 4 L100 100 L0 100 Z" fill="#b7bf96" />
        <path d="M0 72 Q29 61 57 74 T100 70 L100 100 L0 100 Z" fill="#a9b38b" />
        {[[12, 29], [39, 20], [73, 29], [26, 58], [58, 51], [88, 62], [11, 86], [47, 89], [73, 83]].map(([tx, ty], i) =>
          <path {...ink} key={i} d={`M${tx - 3} ${ty - 4} l3 6 l1 -10 m-1 10 l4 -5`} stroke="#6d7e57" strokeWidth=".8" fill="none" />)}
      </>
      break
    case 'road':
      drawing = <>
        <path {...ink} d="M37 1 L63 1 L98 99 L2 99 Z" fill="#aaa99b" />
        <path {...ink} d="M40 2 L10 98 M60 2 L90 98" stroke="#eee9d9" fill="none" strokeWidth="1" />
        <path d="M49.3 8 H50.7 L51 18 H49 Z M48.7 29 H51.3 L51.8 44 H48.2 Z M47.7 60 H52.3 L53 88 H47 Z" fill="#f4edda" />
      </>
      break
    case 'sand':
      drawing = <>
        <path d="M0 6 Q28 13 52 5 T100 4 L100 100 L0 100 Z" fill="#dbcbab" />
        <path {...ink} d="M2 37 Q24 28 45 37 M60 72 Q80 64 98 69" stroke="#ac9875" strokeWidth=".65" fill="none" />
        {Array.from({ length: 28 }, (_, i) => <circle key={i} cx={5 + (i * 29 % 91)} cy={17 + (i * 19 % 78)} r={i % 3 === 0 ? .75 : .45} fill="#a38e69" />)}
      </>
      break
    case 'car':
      drawing = <>
        <path {...ink} d="M3 28 L15 25 L28 6 Q30 3 36 3 L62 3 Q68 4 72 10 L83 25 L94 28 Q98 29 98 34 L98 42 L2 42 L2 33 Z" fill={c ?? '#a36954'} />
        <path {...ink} d="M22 24 L32 8 L45 8 L45 24 Z M50 8 L62 8 Q65 8 68 12 L77 24 L50 24 Z" fill="#d5e1db" strokeWidth=".85" />
        <path {...ink} d="M48 28 L48 39 M53 29 L59 29 M5 38 H95" fill="none" strokeWidth=".75" />
        <path d="M3 30 H10 V34 H3 Z" fill="#b9654c" /><path d="M90 29 H97 V34 H90 Z" fill="#f1e6bf" />
        {[23, 77].map(cx => <g key={cx}><circle {...ink} cx={cx} cy="41" r="8" fill="#42463f" /><circle cx={cx} cy="41" r="3.7" fill="#c4c5b9" /><circle cx={cx} cy="41" r="1.2" fill="#737a6d" /></g>)}
      </>
      break
  }
  return <svg x={x} y={y} width={w} height={h} viewBox={e.kind === 'person' ? '0 0 44 100' : e.kind === 'car' ? '0 0 100 50' : '0 0 100 100'}
    preserveAspectRatio={e.kind === 'person' ? 'xMidYMid meet' : 'none'} className="memory-illustration" aria-hidden="true" overflow="hidden">{drawing}</svg>
}

interface Props {
  elements: Element[]
  selected: string | null
  rgb: Rgb
  onSelect: (id: string | null) => void
  onChange: (els: Element[]) => void
}

type Corner = 'nw' | 'ne' | 'sw' | 'se'
type Drag = { id: string; mode: 'move' | Corner; px: number; py: number; box: Element }
const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v))
const nameOf = (el: Element) => `${el.kind === 'sand' ? 'Beach' : el.kind[0].toUpperCase() + el.kind.slice(1)}${el.color ? ` · ${el.color}` : ''}`

export function Canvas({ elements, selected, rgb, onSelect, onChange }: Props) {
  const id = useId().replace(/:/g, '')
  const svg = useRef<SVGSVGElement>(null)
  const drag = useRef<Drag | null>(null)
  const [dragging, setDragging] = useState(false)
  const [over, setOver] = useState(false)
  const norm = (e: { clientX: number; clientY: number }) => {
    const r = svg.current!.getBoundingClientRect()
    return { x: (e.clientX - r.left) / r.width, y: (e.clientY - r.top) / r.height }
  }
  const start = (e: React.PointerEvent<SVGGElement>, el: Element, mode: Drag['mode']) => {
    if (e.button !== 0) return
    e.stopPropagation()
    e.preventDefault()
    e.currentTarget.focus({ preventScroll: true })
    svg.current!.setPointerCapture(e.pointerId)
    const p = norm(e)
    drag.current = { id: el.id, mode, px: p.x, py: p.y, box: { ...el } }
    setDragging(true)
    onSelect(el.id)
  }
  const finish = () => { drag.current = null; setDragging(false) }
  const move = (e: React.PointerEvent) => {
    const d = drag.current
    if (!d) return
    const p = norm(e), dx = p.x - d.px, dy = p.y - d.py, b = d.box
    onChange(elements.map(el => {
      if (el.id !== d.id) return el
      // once placed by hand, its position counts
      if (d.mode === 'move') return { ...el, pos: undefined, x: clamp(b.x + dx, b.w / 2, 1 - b.w / 2), y: clamp(b.y + dy, b.h / 2, 1 - b.h / 2) }
      let left = b.x - b.w / 2, right = b.x + b.w / 2, top = b.y - b.h / 2, bottom = b.y + b.h / 2
      if (d.mode.includes('w')) left = clamp(left + dx, 0, right - .05)
      else right = clamp(right + dx, left + .05, 1)
      if (d.mode.includes('n')) top = clamp(top + dy, 0, bottom - .05)
      else bottom = clamp(bottom + dy, top + .05, 1)
      return { ...el, pos: undefined, w: right - left, h: bottom - top, x: (left + right) / 2, y: (top + bottom) / 2 }
    }))
  }
  const keyboard = (e: React.KeyboardEvent, el: Element) => {
    const step = .025
    const dx = e.key === 'ArrowLeft' ? -step : e.key === 'ArrowRight' ? step : 0
    const dy = e.key === 'ArrowUp' ? -step : e.key === 'ArrowDown' ? step : 0
    if (e.key === 'Escape') { onSelect(null); svg.current?.focus(); return }
    if (!dx && !dy) return
    e.preventDefault()
    const w = clamp(el.w + dx, .05, 1), h = clamp(el.h + dy, .05, 1)
    onChange(elements.map(item => item.id !== el.id ? item : e.shiftKey
      ? { ...item, pos: undefined, w, h, x: clamp(item.x, w / 2, 1 - w / 2), y: clamp(item.y, h / 2, 1 - h / 2) }
      : { ...item, pos: undefined, x: clamp(item.x + dx, item.w / 2, 1 - item.w / 2), y: clamp(item.y + dy, item.h / 2, 1 - item.h / 2) }))
  }
  const active = elements.find(el => el.id === selected)
  const sorted = [...elements].sort((a, b) => LAYER[a.kind] - LAYER[b.kind])
  const box = active && { x: (active.x - active.w / 2) * VW, y: (active.y - active.h / 2) * VH, w: active.w * VW, h: active.h * VH }
  return <div className={`canvas-stage${dragging ? ' is-dragging' : ''}${over ? ' is-drop-target' : ''}`}>
    <svg ref={svg} viewBox={`0 0 ${VW} ${VH}`} className="w-full touch-none select-none memory-canvas"
      onPointerMove={move} onPointerUp={finish} onPointerCancel={finish} onLostPointerCapture={finish}
      onPointerDown={() => { onSelect(null); svg.current?.focus({ preventScroll: true }) }}
      onDragOver={e => { e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; setOver(true) }}
      onDragLeave={() => setOver(false)}
      onDrop={e => {
        e.preventDefault()
        setOver(false)
        const kind = e.dataTransfer.getData('text/kind') as Kind
        if (!Object.hasOwn(LAYER, kind)) return
        const p = norm(e), el = newElement(kind, p.x, p.y)
        el.x = clamp(el.x, el.w / 2, 1 - el.w / 2)
        el.y = clamp(el.y, el.h / 2, 1 - el.h / 2)
        onChange([...elements, el]); onSelect(el.id)
      }}
      tabIndex={0} role="application" aria-label="Memory canvas. Drag elements here and move them where you remember them." aria-describedby={`${id}-help`}>
      <desc id={`${id}-help`}>Tab to select a shape. Arrow keys move it; Shift and arrow keys resize it. Delete removes it. Dashed boxes mark uncertain memories.</desc>
      <defs>
        <linearGradient id={`${id}-paper`} x2="0" y2="1"><stop stopColor="#efeee5" /><stop offset=".56" stopColor="#f8f6ef" /><stop offset="1" stopColor="#ebe8dd" /></linearGradient>
        <pattern id={`${id}-grid`} width={VW / 8} height={VH / 6} patternUnits="userSpaceOnUse">
          <path d={`M ${VW / 8} 0 L 0 0 0 ${VH / 6}`} fill="none" stroke="#73796c" strokeOpacity=".14" strokeWidth=".6" />
        </pattern>
      </defs>
      <rect width={VW} height={VH} fill={`url(#${id}-paper)`} />
      <path d="M0 165 Q100 160 200 166 T400 164" fill="none" stroke="#9b9d8c" strokeOpacity=".12" />
      <rect width={VW} height={VH} fill={`url(#${id}-grid)`} />
      {!elements.length && <g pointerEvents="none" aria-hidden="true">
        <g opacity=".27">
          <Shape e={{ kind: 'tree', x: .61, y: .37, w: .18, h: .29 }} rgb={rgb} />
          <Shape e={{ kind: 'person', x: .43, y: .415, w: .065, h: .21 }} rgb={rgb} />
          <path d="M133 157 Q195 153 277 157" fill="none" stroke="#818673" strokeWidth=".75" />
        </g>
        <text x="200" y="195" textAnchor="middle" fill="#555b50" fontSize="16" fontFamily="Georgia, serif">Start with one thing you remember.</text>
        <text x="200" y="217" textAnchor="middle" fill="#606058" fontSize="11"><tspan x="200">Drag a person, a tree, the sea…</tspan><tspan x="200" dy="17">where you remember them. Or tap a tile to begin.</tspan></text>
      </g>}
      {sorted.map(el => {
        const x = (el.x - el.w / 2) * VW, y = (el.y - el.h / 2) * VH, w = el.w * VW, h = el.h * VH
        return <g key={el.id} onPointerDown={e => start(e, el, 'move')} className="canvas-element"
          tabIndex={0} role="button" aria-pressed={el.id === selected}
          aria-label={`${nameOf(el)}, ${Math.round(el.confidence * 100)}% sure. Arrow keys move; Shift and arrow keys resize; Delete removes.`}
          onFocus={() => onSelect(el.id)} onKeyDown={e => keyboard(e, el)}>
          <g opacity={.4 + .6 * el.confidence}><Shape e={el} rgb={rgb} /></g>
          {el.confidence < .6 && <rect x={x} y={y} width={w} height={h} fill="none" stroke="#7b7e6c" strokeWidth=".8" strokeDasharray="3 4" vectorEffect="non-scaling-stroke" pointerEvents="none" />}
          <rect className="element-hitbox" x={x} y={y} width={w} height={h} fill="transparent" vectorEffect="non-scaling-stroke" />
        </g>
      })}
      {active && box && <g className="canvas-selection">
        <rect x={box.x} y={box.y} width={box.w} height={box.h} fill="none" stroke="#b53226" strokeWidth="1" strokeDasharray={active.confidence < .6 ? '3 4' : undefined} vectorEffect="non-scaling-stroke" pointerEvents="none" />
        {(['nw', 'ne', 'sw', 'se'] as const).map(corner => {
          const cx = box.x + (corner.includes('e') ? box.w : 0), cy = box.y + (corner.includes('s') ? box.h : 0)
          return <g key={corner} className={`resize-handle resize-${corner}`} onPointerDown={e => start(e, active, corner)}
            role="button" tabIndex={0} aria-label={`Resize ${nameOf(active)}, ${corner === 'nw' ? 'top left' : corner === 'ne' ? 'top right' : corner === 'sw' ? 'bottom left' : 'bottom right'} corner. Shift and arrow keys resize.`}
            onKeyDown={e => keyboard(e, active)}>
            <rect x={cx - 12} y={cy - 12} width="24" height="24" fill="transparent" />
            <rect className="handle-mark" x={clamp(cx - 3, 1, VW - 7)} y={clamp(cy - 3, 1, VH - 7)} width="6" height="6" fill="#faf8f3" stroke="#b53226" strokeWidth="1.2" vectorEffect="non-scaling-stroke" pointerEvents="none" />
          </g>
        })}
      </g>}
    </svg>
    {active && <div className="canvas-label" style={{ left: `clamp(6px, ${(active.x - active.w / 2) * 100}%, calc(100% - 196px))`, top: `clamp(6px, calc(${(active.y - active.h / 2) * 100}% - 46px), calc(100% - 54px))` }}>
      <span>{nameOf(active)}{active.confidence < .6 && <span className="uncertain-label"> · unsure</span>}</span>
      <button type="button" aria-label={`Remove ${nameOf(active)}`} title="Remove element (Delete)" onClick={() => { onChange(elements.filter(el => el.id !== active.id)); onSelect(null); svg.current?.focus({ preventScroll: true }) }}>×</button>
    </div>}
  </div>
}
