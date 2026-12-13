/// <reference types="node" />
// Finds photos where the example memory (house colour misremembered) shows the recovery step working.
import { readFileSync } from 'node:fs'
import { exampleFor } from '../data'
import { suggestRelax } from '../engine/recover'
import { rank } from '../engine/score'
import type { Archive } from '../engine/types'

const a: Archive = JSON.parse(readFileSync(new URL('../../public/index.json', import.meta.url), 'utf8'))
const pos = (r: ReturnType<typeof rank>, id: string) => r.findIndex(x => x.photo.id === id) + 1
for (const p of a.photos) for (const wrong of ['house', 'person'] as const) {
  if (process.env.SRC && !p.src.startsWith(process.env.SRC)) continue // e.g. SRC=wc: Japanese photos from Wikimedia Commons
  if (p.people.length < 1 || p.people.length > 3 || p.bw) continue
  if (wrong === 'house' && (!p.colors.building || !p.grid.building)) continue
  if (wrong === 'person' && !p.people[0].color) continue
  const { memory } = exampleFor(p, wrong)
  const before = rank(memory, a.photos, a.meta)
  const s = suggestRelax(before)
  if (!s || !s.partId.endsWith(':color')) continue
  const after = rank({ ...memory, ignored: [s.partId] }, a.photos, a.meta)
  const b = pos(before, p.id), c = pos(after, p.id)
  if (b >= 3 && c <= 2) console.log(p.id, wrong, `before #${b} -> after #${c}`, p.colors.building, p.people.length, 'people', p.grid.tree ? 'tree' : '', s.label)
}
