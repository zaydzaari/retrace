/// <reference types="node" />
// Picks the Memory Challenge photos: ones the engine finds even from a rough, colourless memory of the people.
import { readFileSync } from 'node:fs'
import { challengeEligible, exampleFor } from '../data'
import { rank } from '../engine/score'
import type { Archive } from '../engine/types'

const a: Archive = JSON.parse(readFileSync(new URL('../../public/index.json', import.meta.url), 'utf8'))
const SENSITIVE = /relocation|evacuee|evacuation|internment|incarcerat|manzanar|amache|tule lake|heart mountain|minidoka|topaz|poston|rohwer|jerome|gila river|assembly center|soldier|army|marine|military|navy|mcas|veteran|war\b|wwii|bombing/i
const pos = (m: Parameters<typeof rank>[0], id: string) => rank(m, a.photos, a.meta).findIndex(x => x.photo.id === id) + 1
const rows = []
for (const p of a.photos) {
  if (!challengeEligible(p) || p.bw || !p.people[0]?.color || SENSITIVE.test(`${p.credit.title} ${p.credit.author}`)) continue
  const { memory } = exampleFor(p, 'person')
  const exact = pos({ ...memory, ignored: [] , elements: memory.elements.map(e => ({ ...e, color: e.kind === 'person' ? p.people[0].color : e.color })) }, p.id)
  // rough: people shifted 0.1 right, scenery shifted, no colours
  const rough = pos({ ...memory, ignored: [], elements: memory.elements.map(e => ({ ...e, x: Math.min(0.95, e.x + 0.1), color: undefined })) }, p.id)
  const bare = pos({ ...memory, ignored: [], elements: memory.elements.filter(e => e.kind === "person").map(e => ({ ...e, x: Math.min(0.95, e.x + 0.08), color: undefined })) }, p.id)
  rows.push({ id: p.id, src: p.src.slice(0, 2), people: p.people.length, exact, rough, bare, title: p.credit.title.slice(0, 50) })
}
rows.sort((x, y) => x.rough + x.exact + x.bare / 20 - y.rough - y.exact - y.bare / 20)
console.log("exact #1:", rows.filter(r => r.exact === 1).length, "of", rows.length, " rough #1:", rows.filter(r => r.rough === 1).length)
console.table(rows.filter(r => r.src === "wc").slice(0, 12))
console.table(rows.slice(0, 25))
