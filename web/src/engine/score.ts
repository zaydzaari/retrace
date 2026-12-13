import type { Box, Cls, ColorName, Element, Lab, Memory, Meta, Part, Photo, ScoreOptions, Scored } from './types'

export const W = { position: 1.4, landscape: 1.4, count: 0.8, color: 0.6, detail: 0.7 }
/** Tolerances. Tuned on half the simulated memories (src/bench/tune.ts), reported on the other half. */
export const P = {
  sigma: 0.18, // position tolerance; tuning preferred 0.12 but that hurt rough memories, so 0.18
  near: 0.85, // credit for a landscape element one cell off
  anywhere: 0.3, // credit for the right thing in the wrong place
  colorScale: 50, // colour distance (Lab) at which similarity falls to 1/e
  freeWeight: 1, // weight of a person whose position was never stated (sentence input)
  freeCover: 0.08, // coverage at which unplaced scenery counts as fully present
}

export const kindClass = (k: Element['kind']): Cls | null =>
  k === 'person' || k === 'car' ? null : k === 'house' ? 'building' : k

const KIND_LABEL: Record<Element['kind'], string> = {
  person: 'Person', car: 'Car', tree: 'Tree', house: 'House', building: 'Building', mountain: 'Mountain',
  water: 'Water', sky: 'Sky', grass: 'Grass / field', road: 'Road / path', sand: 'Sand / beach',
}

const side = (x: number) => (x < 0.36 ? 'left' : x > 0.64 ? 'right' : 'centre')
const where = (x: number) => (side(x) === 'centre' ? 'in the centre' : `on the ${side(x)}`)
export const elementLabel = (e: Element) => `${KIND_LABEL[e.kind]}${e.kind === 'person' || e.kind === 'car' || e.pos === 'free' ? '' : ` ${where(e.x)}`}`

const dE = (a: Lab, b: Lab) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])
export function colorSim(want: ColorName, gotName: ColorName | undefined, gotLab: Lab | undefined, meta: Meta) {
  if (!gotLab) return 0
  return Math.max(gotName === want ? 1 : 0, Math.exp(-dE(meta.palette[want], gotLab) / P.colorScale))
}

/** cells [col,row] covered by a box */
function cells(b: Box, cols: number, rows: number): [number, number][] {
  const c0 = Math.max(0, Math.floor((b.x - b.w / 2) * cols)), c1 = Math.min(cols - 1, Math.ceil((b.x + b.w / 2) * cols) - 1)
  const r0 = Math.max(0, Math.floor((b.y - b.h / 2) * rows)), r1 = Math.min(rows - 1, Math.ceil((b.y + b.h / 2) * rows) - 1)
  const out: [number, number][] = []
  for (let r = r0; r <= Math.max(r0, r1); r++) for (let c = c0; c <= Math.max(c0, c1); c++) out.push([c, r])
  return out
}

/** Landscape element: is that class there, near there, or at least somewhere? (empty space elsewhere = unknown) */
export function landscapeScore(e: Element, p: Photo, meta: Meta) {
  const cls = kindClass(e.kind)!
  const g = p.grid[cls]
  if (!g) return 0
  const { cols, rows } = meta
  const at = (c: number, r: number) => (c < 0 || r < 0 || c >= cols || r >= rows ? 0 : +g[r * cols + c] / 9)
  const anywhere = (p.cover[cls] ?? 0) > 0.02 ? P.anywhere : 0
  // position never stated: only "is it in the photo" counts
  if (e.pos === 'free') return Math.min(1, (p.cover[cls] ?? 0) / P.freeCover)
  // only left/right/middle stated: is it in those columns, at any height
  if (e.pos === 'x') {
    const c0 = Math.max(0, Math.floor((e.x - 0.17) * cols)), c1 = Math.min(cols - 1, Math.ceil((e.x + 0.17) * cols) - 1)
    let sum = 0
    for (let c = c0; c <= c1; c++) { let m = 0; for (let r = 0; r < rows; r++) m = Math.max(m, at(c, r)); sum += m }
    return Math.max(Math.min(1, (2 * sum) / (c1 - c0 + 1)), anywhere)
  }
  const cs = cells(e, cols, rows)
  let inside = 0, near = 0
  for (const [c, r] of cs) {
    inside += at(c, r)
    let m = 0
    for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) m = Math.max(m, at(c + dc, r + dr))
    near += m
  }
  inside = Math.min(1, (2 * inside) / cs.length)
  near = P.near * Math.min(1, (2 * near) / cs.length)
  return Math.max(inside, near, anywhere)
}

const gauss = (a: Box, b: Box) => Math.exp(-((a.x - b.x) ** 2 + (a.y - b.y) ** 2) / (2 * P.sigma * P.sigma))
/** position credit, using only what was actually remembered */
const posSim = (e: Element, d: Box) =>
  e.pos === 'free' ? 1 : e.pos === 'x' ? Math.exp(-((e.x - d.x) ** 2) / (2 * P.sigma * P.sigma)) : gauss(e, d)

/** Greedy match of drawn boxes to detected boxes by distance. Returns detected index per drawn (or -1). */
function match(drawn: Element[], found: (Box & { color?: ColorName; lab?: Lab })[], p: Photo, meta: Meta): number[] {
  const pairs: [number, number, number][] = []
  // best pairs first: close in what is known of the position, and (for unplaced people) wearing the remembered colour
  // an unplaced person with no colour fits anyone, so it waits until the constrained people are matched
  const cost = (d: Element, f: (typeof found)[number]) =>
    d.pos === 'free' && !d.color ? 1
      : d.pos ? 1 - posSim(d, f) * (d.color && !p.bw ? colorSim(d.color, f.color, f.lab, meta) : 1) : (d.x - f.x) ** 2 + (d.y - f.y) ** 2
  drawn.forEach((d, i) => found.forEach((f, j) => pairs.push([cost(d, f), i, j])))
  pairs.sort((a, b) => a[0] - b[0])
  const res = drawn.map(() => -1), used = new Set<number>()
  for (const [, i, j] of pairs) if (res[i] < 0 && !used.has(j)) { res[i] = j; used.add(j) }
  return res
}

const countScore = (a: number, b: number) => [1, 0.5, 0.2][Math.abs(a - b)] ?? 0

/** All evidence parts for one photo. Part ids are stable so recovery can switch them off. */
export function parts(m: Memory, p: Photo, meta: Meta): Part[] {
  const out: Part[] = []
  // a colour the user set aside must not steer which detected person is matched either
  const people = m.elements.filter(e => e.kind === 'person').map(e => m.ignored.includes(`${e.id}:color`) ? { ...e, color: undefined } : e)
  const cars = m.elements.filter(e => e.kind === 'car')
  const pm = match(people, p.people, p, meta)
  people.forEach((e, i) => {
    const d = pm[i] >= 0 ? p.people[pm[i]] : null
    out.push({ id: e.id, label: e.pos === 'free' ? 'Person' : `Person ${where(e.x)}`, s: d ? posSim(e, d) : 0, weight: e.pos === 'free' ? W.position * P.freeWeight : W.position, confidence: e.confidence })
    if (e.color) // black-and-white photo: colour can't be checked, so neutral 0.5
      out.push({ id: `${e.id}:color`, label: `${cap(e.color)} clothing`, s: !d ? 0 : p.bw ? 0.5 : colorSim(e.color, d.color, d.lab, meta), weight: W.color, confidence: e.confidence })
  })
  if (people.length) {
    const conf = people.reduce((a, e) => a + e.confidence, 0) / people.length
    out.push({ id: 'count', label: `${people.length} ${people.length === 1 ? 'person' : 'people'}`, s: countScore(people.length, p.people.length), weight: W.count, confidence: conf })
  }
  const cm = match(cars, p.cars, p, meta)
  cars.forEach((e, i) => out.push({ id: e.id, label: 'Car', s: cm[i] >= 0 ? posSim(e, p.cars[cm[i]]) : 0, weight: W.position, confidence: e.confidence }))
  for (const e of m.elements) {
    if (!kindClass(e.kind)) continue
    out.push({ id: e.id, label: elementLabel(e), s: landscapeScore(e, p, meta), weight: W.landscape, confidence: e.confidence })
    if (e.color && (e.kind === 'house' || e.kind === 'building'))
      out.push({ id: `${e.id}:color`, label: `${cap(e.color)} ${e.kind}`, s: p.bw ? 0.5 : colorSim(e.color, p.colors.building, p.colors.buildingLab, meta), weight: W.color, confidence: e.confidence })
  }
  for (const d of m.details)
    out.push({ id: `attr:${d.key}`, label: detailLabel(d.key, d.value), s: p.attrs[d.key] === d.value ? 1 : 0, weight: W.detail, confidence: d.confidence })
  return out.filter(x => !m.ignored.includes(x.id))
}

export function combine(ps: Part[], o: ScoreOptions = {}) {
  let num = 0, den = 0
  for (const x of ps) {
    const k = x.weight * (o.useConfidence === false ? 1 : x.confidence)
    if (k <= 0) continue
    num += k * (o.mode === 'product' ? Math.log(x.s + 0.01) : x.s)
    den += k
  }
  if (!den) return 0
  return o.mode === 'product' ? Math.exp(num / den) : num / den
}

/** Score and rank the archive. 1,000 photos: a few ms. */
export function rank(m: Memory, photos: Photo[], meta: Meta, o: ScoreOptions = {}): Scored[] {
  return photos
    .map(photo => { const ps = parts(m, photo, meta); return { photo, parts: ps, score: combine(ps, o) } })
    .sort((a, b) => b.score - a.score)
}

const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
export const BACKGROUND_LABEL: Record<string, string> = {
  mountain: 'Mountains', water: 'Water', building: 'Buildings', tree: 'Trees', sky: 'Open sky', indoor: 'Wall / room',
}
export function detailLabel(key: string, v: string | boolean): string {
  if (key === 'env') return v === 'indoor' ? 'Indoors' : 'Outdoors'
  if (key === 'background') return `${BACKGROUND_LABEL[v as string] ?? v} behind`
  if (key === 'peopleBucket') return `${v} ${v === '1' ? 'person' : 'people'} in the photo`
  if (key === 'bw') return v ? 'Black and white' : 'In colour'
  const noun = { hasWater: 'Water', hasMountain: 'Mountains', hasTrees: 'Trees', hasBuildings: 'Buildings' }[key] ?? key
  return v ? `${noun} nearby` : `No ${noun.toLowerCase()}`
}
