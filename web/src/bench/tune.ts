/// <reference types="node" />
// Honest tuning: coordinate search over scoring settings using ONLY the even-numbered simulated memories.
// bench/run.ts reports results on the odd-numbered ones, which tuning never sees.
import { readFileSync } from 'node:fs'
import { P, W, rank } from '../engine/score'
import type { Archive, Memory } from '../engine/types'

const root = new URL('../../', import.meta.url)
const archive: Archive = JSON.parse(readFileSync(new URL('public/index.json', root), 'utf8'))
const all: { condition: string; target: string; memory: Memory }[] = JSON.parse(readFileSync(new URL('../data/memories.json', root), 'utf8'))
const tuneSet = all.filter((_, i) => i % 2 === 0).filter((_, i) => i % 2 === 0) // 1 in 4: fast enough to search

/** objective: mean top-10 rate across conditions, plus a little top-1 to break ties */
function evaluate() {
  let top10 = 0, top1 = 0
  for (const m of tuneSet) {
    const r = rank(m.memory, archive.photos, archive.meta)
    const t = r.find(x => x.photo.id === m.target)!.score
    const pos = r.filter(x => x.score > t).length + (r.filter(x => x.score === t).length + 1) / 2
    top10 += +(pos <= 10)
    top1 += +(pos <= 1)
  }
  return (top10 + 0.25 * top1) / tuneSet.length
}

const knobs: [Record<string, number>, string, number[]][] = [
  [P, 'sigma', [0.12, 0.18, 0.25, 0.35]],
  [P, 'near', [0.5, 0.7, 0.85]],
  [P, 'anywhere', [0.1, 0.3, 0.5]],
  [P, 'colorScale', [20, 35, 50]],
  [W, 'position', [0.6, 1, 1.4]],
  [W, 'landscape', [0.6, 1, 1.4]],
  [W, 'count', [0.4, 0.8, 1.2]],
  [W, 'color', [0.3, 0.6, 0.9]],
]

let best = evaluate()
console.log(`start ${best.toFixed(4)} on ${tuneSet.length} tuning memories`)
for (let pass = 0; pass < 2; pass++) {
  let changed = false
  for (const [obj, key, vals] of knobs) {
    let cur = obj[key]
    for (const v of vals) {
      if (v === cur) continue
      obj[key] = v
      const s = evaluate()
      if (s > best + 0.002) { best = s; cur = v; changed = true; console.log(`  ${key}=${v} -> ${s.toFixed(4)}`) }
      obj[key] = cur
    }
  }
  if (!changed) break
}
console.log('BEST', best.toFixed(4), JSON.stringify({ P, W }))
