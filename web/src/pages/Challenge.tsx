import { ArchiveStatus } from '../components/ArchiveStatus'
import { useEffect, useRef, useState } from 'react'
import { SearchView, type PickInfo } from '../components/SearchView'
import { archiveNo } from '../components/Results'
import { challengeEligible, useArchive } from '../data'
import type { Photo } from '../engine/types'

// Each result is also sent (anonymously) to the shared results service shown on the Research page.
const SENSITIVE = /relocation|evacuee|evacuation|internment|incarcerat|manzanar|amache|tule lake|heart mountain|minidoka|topaz|poston|rohwer|jerome|gila river|assembly center|soldier|army|marine|military|navy|mcas|veteran|war\b|wwii|bombing/i

async function save(rec: object) {
  try {
    const log = JSON.parse(localStorage.getItem('retrace-challenge') ?? '[]')
    localStorage.setItem('retrace-challenge', JSON.stringify([...(Array.isArray(log) ? log.slice(-99) : []), rec]))
  } catch { /* Optional browser history may be disabled. */ }
  if (!import.meta.env.PROD) return 'Practice round. No result was submitted.'
  try {
    const response = await fetch('/api/challenge', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(rec), keepalive: true })
    if (response.ok && (await response.json()).ok) return 'Anonymous result added to the Research page.'
  } catch { /* Show an honest offline state below. */ }
  return 'Your result could not be added to the Research page.'
}

type Phase = 'intro' | 'look' | 'search' | 'found' | 'missed'
const SECONDS = 5
const TRIES = 3

export function Challenge() {
  const { archive, ...statusProps } = useArchive()
  const [phase, setPhase] = useState<Phase>('intro')
  const [target, setTarget] = useState<Photo | null>(null)
  const [left, setLeft] = useState(SECONDS)
  const [tries, setTries] = useState(0)
  const [result, setResult] = useState<PickInfo & { seconds: number } | null>(null)
  const [wrong, setWrong] = useState(false)
  const [round, setRound] = useState(0)
  const [ready, setReady] = useState(false)
  const [failed, setFailed] = useState(false)
  const [status, setStatus] = useState('')
  const current = useRef(0)
  const report = async (record: object) => {
    const id = current.current
    setStatus('Saving your result…')
    const message = await save(record)
    if (current.current === id) setStatus(message)
  }
  const started = useRef(0)

  const begin = () => {
    current.current++
    setReady(false); setFailed(false); setStatus('')
    // no photographs of other tragedies (wartime incarceration, war, military) in a memory game
    const all = archive!.photos.filter(p => challengeEligible(p) && !SENSITIVE.test(`${p.credit.title} ${p.credit.author}`))
    const jp = all.filter(p => p.src.startsWith('wc')) // Wikimedia Commons searches for Japanese family photos: used in half the rounds
    const pool = jp.length >= 20 && Math.random() < 0.5 ? jp : all
    setTarget(pool[Math.floor(Math.random() * pool.length)])
    setLeft(SECONDS); setTries(0); setResult(null); setWrong(false); setRound(r => r + 1)
    setPhase('look')
  }

  useEffect(() => { window.scrollTo(0, 0) }, [phase])

  useEffect(() => {
    if (phase !== 'look' || !ready) return
    const t = setTimeout(() => {
      if (left === 1) { started.current = performance.now(); setPhase('search') }
      else setLeft(l => l - 1)
    }, 1000)
    return () => clearTimeout(t)
  }, [phase, left, ready])

  // The engine never sees the target: it is only compared here, after the user picks.
  const pick = (p: PickInfo) => {
    const seconds = Math.round((performance.now() - started.current) / 1000)
    if (p.item.photo.id === target!.id) {
      const r = { ...p, seconds }
      setResult(r)
      setPhase('found')
      void report({ found: true, rank: p.rank, seconds, details: p.details, questions: p.questions, archive: archive!.photos.length })
    } else if (tries + 1 >= TRIES) {
      setPhase('missed')
      void report({ found: false, seconds, archive: archive!.photos.length })
    } else {
      setTries(t => t + 1)
      setWrong(true)
    }
  }

  if (!archive) return <ArchiveStatus {...statusProps} />

  if (phase === 'intro')
    return (
      <main className="challenge-intro grid min-h-[70vh] place-items-center px-6 text-center">
        <div className="max-w-xl">
          <p className="section-label">Memory Challenge</p>
          <h1 className="font-serif text-5xl">Test your memory</h1>
          <div className="challenge-prints" aria-hidden="true">
            {['p3302', 'p3306', 'p3408'].map(id => <img key={id} src={`/photos/thumb/${id}.jpg`} alt="" />)}
          </div>
          <p className="mt-5">Study one photograph for <strong>five seconds</strong>. Then rebuild the scene and find it among {archive.photos.length.toLocaleString()} photographs. You have <strong>three picks</strong>.</p>
          <button onClick={begin} className="button-primary mt-6">I'm ready <span aria-hidden="true">→</span></button>
          <p className="mt-5 text-xs text-muted">The search engine never sees the answer. Completed rounds share anonymous statistics on the Research page. No name, photograph or description is submitted.</p>
        </div>
      </main>
    )

  if (phase === 'look')
    return (
      <main className="challenge-look">
          {failed ? <div role="alert">Photograph unavailable. <button className="underline" onClick={begin}>Try another photograph</button></div> : <>
            <p className="font-serif text-2xl">{ready ? 'Remember this photograph.' : 'Preparing your photograph…'}</p>
            <img key={round} onLoad={() => setReady(true)} onError={() => setFailed(true)} src={`/photos/full/${target!.id}.jpg`} alt={target!.credit.title || 'Challenge photograph'} />
            <div className="countdown">{ready ? String(left).padStart(2, '0') : '…'}<progress max={SECONDS} value={left} aria-label="Seconds remaining" /></div>
          </>}
      </main>
    )

  if (phase === 'found' || phase === 'missed')
    return (
      <main className="grid min-h-[75vh] place-items-center px-6 text-center">
        <div className="max-w-lg">
          <img src={`/photos/full/${target!.id}.jpg`} alt={target!.credit.title || "Challenge photograph"} className="mx-auto max-h-[38vh] challenge-result" />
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
          <p role="status" className="mt-4 text-xs text-muted">{status}</p>
          <button onClick={begin} className="button-primary mt-8">Try another photograph</button>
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
