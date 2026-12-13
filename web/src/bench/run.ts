/// <reference types="node" />
// Runs the real engine (same code as the site) over the synthetic memories. Output: public/benchmark.json
import { readFileSync, writeFileSync } from 'node:fs'
import { describe } from '../engine/describe'
import { rank } from '../engine/score'
import type { Archive, Memory, ScoreOptions } from '../engine/types'

const root = new URL('../../', import.meta.url)
const archive: Archive = JSON.parse(readFileSync(new URL('public/index.json', root), 'utf8'))
// odd-numbered memories only: the even ones were used by tune.ts to choose the settings
const mems: { condition: string; target: string; text: string; clipRank: number; memory: Memory }[] =
  JSON.parse(readFileSync(new URL('../data/memories.json', root), 'utf8')).filter((_: unknown, i: number) => i % 2 === 1)
const N = archive.photos.length

// 'words': the same sentence CLIP receives, read by the Describe-it-in-words parser (no canvas, no positions dragged)
const methods: Record<string, ScoreOptions | 'clip' | 'words'> = {
  'CLIP text search': 'clip',
  'RETRACE from the same sentence': 'words',
  'RETRACE, product (AND) instead of mean': { mode: 'product' },
  'RETRACE, confidence ignored': { useConfidence: false },
  'RETRACE full': {},
}

const stats = (ranks: number[]) => {
  const s = [...ranks].sort((a, b) => a - b)
  const at = (k: number) => +(ranks.filter(r => r <= k).length / ranks.length * 100).toFixed(1)
  return { top1: at(1), top5: at(5), top10: at(10), median: s[Math.floor(s.length / 2)] }
}

const out: Record<string, Record<string, ReturnType<typeof stats>>> = {}
for (const cond of [...new Set(mems.map(m => m.condition))]) {
  const ms = mems.filter(m => m.condition === cond)
  out[cond] = { Random: { top1: +(100 / N).toFixed(1), top5: +(500 / N).toFixed(1), top10: +(1000 / N).toFixed(1), median: Math.round(N / 2) } }
  for (const [name, o] of Object.entries(methods)) {
    const ranks = ms.map(m => {
      if (o === 'clip') return m.clipRank
      const d = o === 'words' ? describe(m.text) : null
      const r = d ? rank({ elements: d.elements, details: d.details, ignored: [] }, archive.photos, archive.meta) : rank(m.memory, archive.photos, archive.meta, o as ScoreOptions)
      const t = r.find(x => x.photo.id === m.target)!.score
      // ties: average position among equal scores, so ties never flatter the engine
      return r.filter(x => x.score > t).length + (r.filter(x => x.score === t).length + 1) / 2
    })
    out[cond][name] = stats(ranks)
  }
  console.log(`\n${cond} (${ms.length} memories, ${N} photos)`)
  console.table(out[cond])
}
writeFileSync(new URL('public/benchmark.json', root), JSON.stringify({ archive: N, perCondition: mems.length / Object.keys(out).length, results: out }, null, 1))
