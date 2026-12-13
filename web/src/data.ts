import { useEffect, useState } from 'react'
import type { Archive, Cls, Element, Kind, Memory, Photo } from './engine/types'

let cache: Promise<Archive> | null = null
export const loadArchive = (): Promise<Archive> => (cache ??= fetch('/index.json')
  .then(async response => {
    if (!response.ok) throw new Error('Archive unavailable')
    const archive = await response.json()
    if (!Array.isArray(archive?.photos) || !archive.photos.length || !archive.meta) throw new Error('Invalid archive')
    return archive as Archive
  })
  .catch(error => { cache = null; throw error }))

export function useArchive() {
  const [archive, setArchive] = useState<Archive | null>(null)
  const [failed, setFailed] = useState(false)
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    let active = true
    loadArchive().then(data => { if (active) setArchive(data) }, () => { if (active) setFailed(true) })
    return () => { active = false }
  }, [attempt])
  return { archive, failed, retry: () => { setFailed(false); setAttempt(n => n + 1) } }
}

export const emptyMemory = (): Memory => ({ elements: [], details: [], ignored: [] })

export const DEFAULTS: Record<Kind, { w: number; h: number; y?: number }> = {
  person: { w: 0.12, h: 0.42 }, car: { w: 0.22, h: 0.16 }, tree: { w: 0.22, h: 0.45 }, house: { w: 0.28, h: 0.32 },
  building: { w: 0.24, h: 0.5 }, mountain: { w: 0.55, h: 0.35, y: 0.3 }, water: { w: 0.9, h: 0.25, y: 0.82 },
  sky: { w: 0.95, h: 0.28, y: 0.14 }, grass: { w: 0.9, h: 0.25, y: 0.85 }, road: { w: 0.3, h: 0.3, y: 0.82 },
  sand: { w: 0.9, h: 0.22, y: 0.86 },
}

/** Where a click-added element lands, so repeated adds don't stack: k = how many of this kind exist. */
export function spawnX(kind: Kind, k: number) {
  const spots: Partial<Record<Kind, number[]>> = {
    person: [0.42, 0.58, 0.3, 0.7, 0.5], tree: [0.18, 0.82, 0.5], house: [0.72, 0.28], building: [0.75, 0.25], car: [0.7, 0.3],
  }
  const s = spots[kind] ?? [0.5]
  return s[k % s.length]
}

let n = 0
export function newElement(kind: Kind, x = 0.5, y?: number): Element {
  const d = DEFAULTS[kind]
  return { id: `el${Date.now().toString(36)}${n++}`, kind, x, y: y ?? d.y ?? 0.55, w: d.w, h: d.h, confidence: 0.8 }
}

const outdoorCover = (p: Photo) =>
  Object.entries(p.cover).reduce((a, [k, v]) => a + (k === 'indoor' ? 0 : v ?? 0), 0)

/** Photos a person could reasonably remember after 5 seconds. */
export const challengeEligible = (p: Photo) => p.people.length >= 1 && p.people.length <= 4 && outdoorCover(p) >= 0.25

/**
 * The example for judges: built from one photo's detections, with one colour deliberately
 * misremembered so the recovery step can be seen. Labelled as an example in the UI.
 */
export const EXAMPLE_WRONG: 'house' | 'person' = 'person'
export const EXAMPLE_ID = 'p3306' // a Japanese grandfather carrying his grandchild; chosen with SRC=wc src/bench/pickExample.ts: wrong colour hides it, recovery brings it back
export function exampleMemory(photos: Photo[]): { memory: Memory; target: string } | null {
  const p = photos.find(p => p.id === EXAMPLE_ID) ?? photos.find(p => p.colors.building && p.people.length >= 1)
  return p ? exampleFor(p) : null
}

export function exampleFor(p: Photo, wrongPart: 'house' | 'person' = EXAMPLE_WRONG): { memory: Memory; target: string } {
  const els: Element[] = p.people.slice(0, 2).map((d, i) => ({ ...newElement('person', d.x, d.y), w: Math.max(d.w, 0.08), h: Math.max(d.h, 0.25), id: `ex-p${i}`, color: i === 0 && !p.bw ? d.color : undefined }))
  const region = (cls: Cls) => {
    const g = p.grid[cls]!
    let sx = 0, sy = 0, s = 0
    for (let i = 0; i < g.length; i++) { const v = +g[i]; sx += (i % 8 + 0.5) / 8 * v; sy += (Math.floor(i / 8) + 0.5) / 6 * v; s += v }
    return { x: sx / s, y: sy / s }
  }
  // the two biggest scenery areas, as a person would remember them
  const LAND = ['tree', 'building', 'mountain', 'water', 'sky', 'grass', 'road', 'sand'] as const
  const big = LAND.filter(c => (p.cover[c] ?? 0) >= 0.05 && p.grid[c]).sort((a, b) => p.cover[b]! - p.cover[a]!).slice(0, 2)
  for (const c of big) if (c !== 'building' || wrongPart === 'person') els.push({ ...newElement(c), ...region(c), id: `ex-${c}` })
  if (wrongPart === 'person') {
    // the first person's clothing is remembered wrong (confidently)
    const real = els[0].color
    els[0] = { ...els[0], color: real === 'red' ? 'blue' : 'red', confidence: 1 }
  } else {
    const wrong = p.colors.building === 'white' ? 'red' : 'white'
    els.push({ ...newElement('house'), ...region('building'), id: 'ex-house', color: wrong, confidence: 1 })
  }
  return { memory: { elements: els, details: [], ignored: [] }, target: p.id }
}
