import type { Scored } from './types'

export interface Suggestion { partId: string; label: string; count: number }

/** Details people misremember most: colours and answers. Positions of drawn things are never second-guessed. */
const relaxable = (id: string) => id.endsWith(':color') || id.startsWith('attr:')

/**
 * Leave-one-out: for each remembered colour/answer, would dropping it reveal photos that match
 * everything else better than the current best match? Suggest it if >= 3 such photos exist.
 * Never claims the memory is wrong.
 */
export function suggestRelax(ranked: Scored[], minCount = 3): Suggestion | null {
  if (ranked.length < 6 || !ranked[0].parts.length) return null
  const cut = ranked[0].score + 0.02
  const best = new Map<string, Suggestion & { conf: number }>()
  for (let i = 5; i < ranked.length; i++) {
    const r = ranked[i]
    let num = 0, den = 0
    for (const x of r.parts) { num += x.weight * x.confidence * x.s; den += x.weight * x.confidence }
    for (const x of r.parts) {
      const k = x.weight * x.confidence
      if (!relaxable(x.id) || x.s >= 0.3 || k <= 0 || den - k <= 0) continue
      if ((num - k * x.s) / (den - k) < cut) continue
      const cur = best.get(x.id) ?? { partId: x.id, label: x.label, count: 0, conf: x.confidence }
      cur.count++
      best.set(x.id, cur)
    }
  }
  const options = [...best.values()].filter(s => s.count >= minCount && ranked[0].parts.length > 1)
  options.sort((a, b) => a.conf - b.conf || b.count - a.count)
  const s = options[0]
  return s ? { partId: s.partId, label: s.label, count: s.count } : null
}
