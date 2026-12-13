import { describe as group, expect, it } from 'vitest'
import { describe } from './describe'

const kinds = (s: string) => describe(s).elements.map(e => e.kind).sort()
const people = (s: string) => describe(s).elements.filter(e => e.kind === 'person')

group('describe it in words', () => {
  it('counts people and finds scenery', () => {
    expect(kinds('me and my mother at the beach, a tree behind us')).toEqual(['person', 'person', 'sand', 'tree', 'water'])
    expect(people('two children in the park')).toHaveLength(2)
    expect(people('my parents')).toHaveLength(2)
    expect(people('my grandmother')).toHaveLength(1) // not grandmother + mother
  })

  it('gives the colour to the right person', () => {
    const p = people('me and my mother, she wore red')
    expect(p.map(x => x.color)).toEqual([undefined, 'red'])
    expect(people('a girl in a blue dress')[0].color).toBe('blue')
  })

  it('uses positions and confidence', () => {
    const d = describe('my father on the left, I think he wore green')
    const dad = d.elements.find(e => e.kind === 'person')!
    expect(dad.x).toBeLessThan(0.4)
    expect(dad.color).toBe('green')
    expect(dad.confidence).toBeLessThanOrEqual(0.4)
    expect(describe('a tree on the right').elements[0].x).toBeGreaterThan(0.6)
  })

  it('understands black and white without making things black or white', () => {
    const d = describe('a black and white photo of my grandfather')
    expect(d.details).toContainEqual({ key: 'bw', value: true, confidence: 0.9 })
    expect(d.elements.every(e => !e.color)).toBe(true)
  })

  it('understands simple Japanese', () => {
    const d = describe('母と私、海の前で。母は赤い服、左に木')
    expect(d.elements.filter(e => e.kind === 'person')).toHaveLength(2)
    expect(d.elements.find(e => e.kind === 'person' && e.color === 'red')).toBeTruthy()
    expect(d.elements.find(e => e.kind === 'tree')!.x).toBeLessThan(0.4)
    expect(people('お母さん')).toHaveLength(1) // not お母さん + 母
  })

  it('returns nothing for nothing', () => {
    expect(describe('').elements).toEqual([])
    expect(describe('hello').understood).toEqual([])
  })
})

it('positions never stated stay unplaced; a stated side is kept', () => {
  const d = describe('a photo of 3 people, someone wearing black, a water on the left, a tree')
  expect(d.elements.filter(e => e.kind === 'person')).toHaveLength(3)
  expect(d.elements.filter(e => e.kind === 'person').every(e => e.pos === 'free')).toBe(true)
  const water = d.elements.find(e => e.kind === 'water')!
  expect(water.pos).toBe('x')
  expect(water.x).toBeLessThan(0.36)
  expect(d.elements.find(e => e.kind === 'tree')!.pos).toBe('free')
})

group('counts, Japanese words and negation', () => {
  it('reads zero and large counts', () => {
    expect(people('0 people')).toHaveLength(0)
    expect(people('no people')).toHaveLength(0)
    expect(people('10 people')).toHaveLength(10)
  })
  it('reads Japanese counters and pairs once', () => {
    expect(people('三人')).toHaveLength(3)
    expect(people('3人と海')).toHaveLength(3)
    expect(people('祖父母')).toHaveLength(2)
    expect(people('夫婦')).toHaveLength(2)
  })
  it('does not read colours or houses inside other words', () => {
    expect(people('赤ちゃん')[0].color).toBeUndefined()
    expect(kinds('家族')).toEqual([])
  })
  it('skips negated scenery and keeps two trees in two places', () => {
    expect(kinds('three people, no trees')).toEqual(['person', 'person', 'person'])
    expect(kinds('a tree on the left and a tree on the right')).toEqual(['tree', 'tree'])
  })
})
