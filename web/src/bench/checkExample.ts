/// <reference types="node" />
// Compare example candidates: rank before/after recovery, ties at the top, what the memory contains.
import { readFileSync } from 'node:fs'
import { exampleFor } from '../data'
import { suggestRelax } from '../engine/recover'
import { rank } from '../engine/score'
import type { Archive } from '../engine/types'
const a: Archive = JSON.parse(readFileSync(new URL('../../public/index.json', import.meta.url), 'utf8'))
for (const id of process.argv.slice(2)) {
  const p = a.photos.find(x => x.id === id)!
  const { memory } = exampleFor(p, 'person')
  const r = rank(memory, a.photos, a.meta), s = suggestRelax(r)
  const r2 = s ? rank({ ...memory, ignored: [s.partId] }, a.photos, a.meta) : r
  const at = (rr: typeof r) => rr.findIndex(x => x.photo.id === id) + 1
  const t = r2.find(x => x.photo.id === id)!.score
  console.log(id, 'before', at(r), 'after', at(r2), 'tiedAtTop', r2.filter(x => x.score >= t).length, 'banner', s?.count, s?.label, '|', memory.elements.map(e => e.kind + (e.color ? ':' + e.color : '')).join(' '))
}
