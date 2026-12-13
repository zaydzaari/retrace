import { describe, expect, it } from 'vitest'
import { nextQuestion } from './questions'
import { suggestRelax } from './recover'
import { rank } from './score'
import type { Attrs, Cls, Element, Lab, Meta, Memory, Photo } from './types'

const meta: Meta = {
  cols: 8, rows: 6, paletteRgb: {} as Meta['paletteRgb'],
  palette: { red: [43, 63, 44], orange: [62, 40, 64], yellow: [85, -5, 78], green: [51, -44, 30], blue: [37, 18, -60],
    purple: [32, 47, -38], pink: [70, 40, 3], brown: [37, 15, 33], black: [9, 0, 0], white: [95, -1, 3], gray: [54, 0, 0] },
}
/** grid string with a block of class coverage at cols c0..c1, rows r0..r1 */
const block = (c0: number, c1: number, r0: number, r1: number) =>
  Array.from({ length: 48 }, (_, i) => { const c = i % 8, r = Math.floor(i / 8); return c >= c0 && c <= c1 && r >= r0 && r <= r1 ? '9' : '0' }).join('')
const attrs = (a: Partial<Attrs> = {}): Attrs => ({ env: 'outdoor', background: 'tree', peopleBucket: '2', hasWater: false, hasMountain: false, hasTrees: true, hasBuildings: true, bw: false, ...a })
function photo(id: string, grid: Partial<Record<Cls, string>>, opt: Partial<Photo> = {}): Photo {
  const cover = Object.fromEntries(Object.entries(grid).map(([k, g]) => [k, [...g!].filter(d => d !== '0').length / 48]))
  return { id, w: 640, h: 480, bw: false, grid, cover, people: [], cars: [], colors: {}, attrs: attrs(), credit: { title: '', author: '', license: '', url: '' }, src: id, ...opt }
}
const el = (id: string, kind: Element['kind'], x: number, y: number, extra: Partial<Element> = {}): Element =>
  ({ id, kind, x, y, w: 0.2, h: 0.3, confidence: 1, ...extra })
const mem = (elements: Element[], extra: Partial<Memory> = {}): Memory => ({ elements, details: [], ignored: [], ...extra })
const lab = (l: Lab) => l

const treeLeft = photo('treeLeft', { tree: block(0, 2, 1, 4) })
const treeRight = photo('treeRight', { tree: block(5, 7, 1, 4) })
const noTree = photo('noTree', { building: block(2, 5, 0, 3) })

describe('scoring rules', () => {
  it('empty memory ranks everything equally', () => {
    const r = rank(mem([]), [treeLeft, treeRight, noTree], meta)
    expect(new Set(r.map(x => x.score)).size).toBe(1)
  })

  it('spatial: tree on the left prefers the photo with the tree on the left', () => {
    const r = rank(mem([el('t', 'tree', 0.15, 0.45)]), [treeRight, noTree, treeLeft], meta)
    expect(r.map(x => x.photo.id)).toEqual(['treeLeft', 'treeRight', 'noTree'])
  })

  it('empty space is unknown: extra objects in a photo cost nothing', () => {
    const busy = photo('busy', { tree: block(0, 2, 1, 4), building: block(4, 7, 0, 3), sky: block(0, 7, 0, 0) })
    const r = rank(mem([el('t', 'tree', 0.15, 0.45)]), [treeLeft, busy], meta)
    expect(r[0].score).toBeCloseTo(r[1].score)
  })

  it('one wrong low-confidence colour keeps the true photo on top', () => {
    const people = [{ x: 0.4, y: 0.6, w: 0.1, h: 0.4, color: 'pink' as const, lab: lab([70, 38, 5]) }, { x: 0.6, y: 0.6, w: 0.1, h: 0.4, color: 'blue' as const, lab: lab([37, 18, -58]) }]
    const target = photo('target', { tree: block(0, 2, 1, 4) }, { people })
    const decoy = photo('decoy', { building: block(5, 7, 1, 4) }, { people: [{ ...people[0], color: 'red', lab: lab([43, 63, 44]) }] })
    const m = mem([el('t', 'tree', 0.15, 0.45), el('a', 'person', 0.4, 0.6, { color: 'red', confidence: 0.4 }), el('b', 'person', 0.6, 0.6)])
    expect(rank(m, [decoy, target], meta)[0].photo.id).toBe('target')
  })

  it('weighted mean degrades gracefully where a product does not', () => {
    const m = mem([el('t', 'tree', 0.15, 0.45), el('h', 'building', 0.7, 0.3, { color: 'red', confidence: 0.6 })])
    const white = photo('white', { tree: block(0, 2, 1, 4), building: block(5, 7, 0, 3) }, { colors: { building: 'white', buildingLab: [95, -1, 3] } })
    const mean = rank(m, [white], meta)[0].score
    const prod = rank(m, [white], meta, { mode: 'product' })[0].score
    expect(mean).toBeGreaterThan(0.6)
    expect(prod).toBeLessThan(mean)
  })
})

describe('recovery', () => {
  it('suggests dropping the detail that hides several otherwise-perfect photos', () => {
    // confident "red house"; the house was white. Decoys: red house, tree slightly off.
    const m = mem([el('t', 'tree', 0.15, 0.45), el('h', 'building', 0.7, 0.3, { color: 'red' })])
    const white = (i: number) => photo(`white${i}`, { tree: block(0, 2, 1, 4), building: block(5, 7, 0, 3) }, { colors: { building: 'white', buildingLab: [95, -1, 3] } })
    const decoy = (i: number) => photo(`decoy${i}`, { tree: block(2, 4, 1, 4), building: block(5, 7, 0, 3) }, { colors: { building: 'red', buildingLab: [43, 63, 44] } })
    const photos = [...Array.from({ length: 6 }, (_, i) => decoy(i)), ...Array.from({ length: 3 }, (_, i) => white(i))]
    const before = rank(m, photos, meta)
    expect(before.slice(0, 5).every(r => r.photo.id.startsWith('decoy'))).toBe(true)
    const s = suggestRelax(before)
    expect(s?.partId).toBe('h:color')
    const after = rank({ ...m, ignored: ['h:color'] }, photos, meta)
    expect(after.slice(0, 3).every(r => r.photo.id.startsWith('white'))).toBe(true)
  })
})

describe('questions', () => {
  it('asks about the attribute that splits the candidates', () => {
    const ps = Array.from({ length: 20 }, (_, i) => photo(`p${i}`, { tree: block(0, 2, 1, 4) }, { attrs: attrs({ hasWater: i % 2 === 0 }) }))
    const q = nextQuestion(rank(mem([el('t', 'tree', 0.15, 0.45)]), ps, meta), new Set())
    expect(q?.key).toBe('hasWater')
    expect(q?.bits).toBeCloseTo(1)
  })
})
