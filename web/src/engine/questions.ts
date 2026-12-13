import { BACKGROUND_LABEL } from './score'
import type { AttrKey, Scored } from './types'

export interface Choice { value: string | boolean; label: string }
export interface Question { key: AttrKey; text: string; choices: Choice[]; bits: number }

const ASKABLE: { key: AttrKey; text: string }[] = [
  { key: 'background', text: 'Do you remember what was behind you?' },
  { key: 'env', text: 'Was the photograph taken indoors or outdoors?' },
  { key: 'peopleBucket', text: 'How many people were in the photograph?' },
  { key: 'hasWater', text: 'Was there water nearby — the sea, a river, a lake?' },
  { key: 'hasMountain', text: 'Were there mountains or hills?' },
  { key: 'bw', text: 'Was the photograph black and white?' },
]

const label = (key: AttrKey, v: string | boolean) =>
  key === 'background' ? BACKGROUND_LABEL[v as string] ?? String(v)
    : key === 'env' ? (v === 'indoor' ? 'Indoors' : 'Outdoors')
      : key === 'peopleBucket' ? String(v)
        : v ? 'Yes' : 'No'

/**
 * Information gain: among the top candidates (weighted by how well they match),
 * ask about the attribute whose answer would split them most evenly.
 */
export function nextQuestion(ranked: Scored[], skip: Set<AttrKey>, topK = 50, minBits = 0.5): Question | null {
  const top = ranked.slice(0, topK)
  if (!top.length) return null
  const mx = top[0].score
  const wts = top.map(r => Math.exp((r.score - mx) / 0.05))
  let best: Question | null = null
  for (const q of ASKABLE) {
    if (skip.has(q.key)) continue
    const dist = new Map<string | boolean, number>()
    top.forEach((r, i) => {
      const v = r.photo.attrs[q.key]
      if (v === 'unknown' || (q.key === 'peopleBucket' && v === '0')) return
      dist.set(v, (dist.get(v) ?? 0) + wts[i])
    })
    const tot = [...dist.values()].reduce((a, b) => a + b, 0)
    if (!tot) continue
    const bits = -[...dist.values()].reduce((h, w) => h + (w / tot) * Math.log2(w / tot), 0)
    if (bits > (best?.bits ?? minBits)) {
      const vals = [...dist.entries()].sort((a, b) => b[1] - a[1]).map(([v]) => v)
      if (typeof vals[0] === 'boolean') vals.sort((a) => (a ? -1 : 1))
      best = { key: q.key, text: q.text, bits, choices: vals.slice(0, 6).map(v => ({ value: v, label: label(q.key, v) })) }
    }
  }
  return best
}
