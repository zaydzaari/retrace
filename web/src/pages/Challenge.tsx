import { useEffect, useRef, useState } from 'react'
import { SearchView, type PickInfo } from '../components/SearchView'
import { archiveNo } from '../components/Results'
import { challengeEligible, useArchive } from '../data'
import type { Photo } from '../engine/types'

// Each result is also sent (anonymously) to the shared results service shown on the Research page.
const save = (rec: object) => {
  const log = JSON.parse(localStorage.getItem('retrace-challenge') ?? '[]')
  log.push(rec)
  localStorage.setItem('retrace-challenge', JSON.stringify(log))
  if (import.meta.env.PROD) fetch('/api/challenge', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rec) }).catch(() => {})
}

type Phase = 'intro' | 'look' | 'search' | 'found' | 'missed'
const SECONDS = 5
const TRIES = 3

export function Challenge() {
  const archive = useArchive()
  const [phase, setPhase] = useState<Phase>('intro')
  const [target, setTarget] = useState<Photo | null>(null)
  const [left, setLeft] = useState(SECONDS)
  const [tries, setTries] = useState(0)
  const [result, setResult] = useState<PickInfo & { seconds: number } | null>(null)
  const [wrong, setWrong] = useState(false)
  const [round, setRound] = useState(0)
  const started = useRef(0)

  const begin = () => {
    const all = archive!.photos.filter(challengeEligible)
    const jp = all.filter(p => p.src.startsWith('wc')) // Japanese photographs (Wikimedia Commons): used in half the rounds
    const pool = jp.length >= 20 && Math.random() < 0.5 ? jp : all
    setTarget(pool[Math.floor(Math.random() * pool.length)])
    setLeft(SECONDS); setTries(0); setResult(null); setWrong(false); setRound(r => r + 1)
    setPhase('look')
  }

  useEffect(() => { window.scrollTo(0, 0) }, [phase])

  useEffect(() => {
    if (phase !== 'look') return
    if (left === 0) { started.current = performance.now(); setPhase('search'); return }
    const t = setTimeout(() => setLeft(l => l - 1), 1000)
    return () => clearTimeout(t)
  }, [phase, left])

  // The engine never sees the target: it is only compared here, after the user picks.
  const pick = (p: PickInfo) => {
    const seconds = Math.round((performance.now() - started.current) / 1000)
    if (p.item.photo.id === target!.id) {
      const r = { ...p, seconds }
      setResult(r)
      setPhase('found')
      save({ found: true, rank: p.rank, seconds, details: p.details, questions: p.questions, archive: archive!.photos.length })
    } else if (tries + 1 >= TRIES) {
      setPhase('missed')
      save({ found: false, seconds, archive: archive!.photos.length })
    } else {
      setTries(t => t + 1)
      setWrong(true)
    }
  }

  if (!archive) return <p className="px-4 text-muted">Opening the archive…</p>

  if (phase === 'intro')
    return (
      <main className="challenge-intro grid min-h-[70vh] place-items-center px-6 text-center">
        <div className="max-w-xl">
          <p className="section-label">An experiment in remembering</p>
          <h1 className="font-serif text-5xl">Test your memory</h1>
          <p className="mt-5 text-muted">A photograph will appear for <span className="text-ink">five seconds</span>. Then it disappears among {archive.photos.length.toLocaleString()} others. Find it again using only what you remember.</p>
          <p className="mt-3 text-xs text-muted">The photograph is chosen at random. The search engine is never told which one it is.</p>
          <button onClick={begin} className="button-primary mt-8">I'm ready</button>
        </div>
      </main>
    )

  if (phase === 'look')
    return (
      <main className="grid min-h-[80vh] place-items-center px-6 text-center">
        <div>
          <p className="font-serif text-2xl text-ink">Remember this photograph.</p>
          <img src={`/photos/full/${target!.id}.jpg`} alt={target!.credit.title} className="mx-auto mt-5 max-h-[60vh]  " />
          <p className="mt-5 font-serif text-6xl text-seal tabular-nums">{String(left).padStart(2, '0')}</p>
        </div>
      </main>
    )

  if (phase === 'found' || phase === 'missed')
    return (
      <main className="grid min-h-[75vh] place-items-center px-6 text-center">
        <div className="max-w-lg">
          <img src={`/photos/full/${target!.id}.jpg`} alt={target!.credit.title} className="mx-auto max-h-[38vh] " />
          <p className="mt-3 text-xs text-muted">{archiveNo(target!.id)} · {target!.credit.title} · {target!.credit.author} · {target!.credit.license}</p>
          <h1 className="mt-6 font-serif text-5xl">{phase === 'found' ? 'Memory found.' : 'Not this time.'}</h1>
          {phase === 'found' && result ? (
            <dl className="mx-auto mt-6 grid max-w-sm grid-cols-2 gap-y-2 text-left text-sm">
              <dt className="text-muted">Photographs in archive</dt><dd className="text-right tabular-nums">{archive.photos.length.toLocaleString()}</dd>
              <dt className="text-muted">Search time</dt><dd className="text-right tabular-nums">{result.seconds}s</dd>
              <dt className="text-muted">Remembered details</dt><dd className="text-right tabular-nums">{result.details}</dd>
              <dt className="text-muted">Questions answered</dt><dd className="text-right tabular-nums">{result.questions}</dd>
              <dt className="text-muted">Position in results</dt><dd className="text-right tabular-nums text-seal">#{result.rank}</dd>
              <dt className="text-muted">Wrong picks first</dt><dd className="text-right tabular-nums">{tries}</dd>
            </dl>
          ) : <p className="mt-4 text-muted">The photograph was {archiveNo(target!.id)}. Try another photograph to practise searching from memory.</p>}
          <p className="mt-4 text-xs text-muted">Measured from this session. Nothing is scripted. Your result (no name, no photo) is added to the public human test on the Research page.</p>
          <button onClick={begin} className="mt-8 border border-rule px-6 py-3 hover:border-ink">Try another photograph</button>
        </div>
      </main>
    )

  return (
    <main>
      <div className="page-intro mx-auto max-w-[1500px] px-4 pb-6">
        <h1 className="font-serif text-4xl">Can you find it again?</h1>
        <p className="mt-2 text-sm text-muted">Rebuild the scene from memory. When you see your photograph, open it and choose “This is the photograph I remember”. {TRIES - tries} {TRIES - tries === 1 ? 'try' : 'tries'} left.</p>
        {wrong && <p className="mt-2 text-sm text-seal" role="status">Not that one. Keep looking.</p>}
      </div>
      <SearchView key={round} archive={archive} onPick={pick} />
    </main>
  )
}
