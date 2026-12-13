import { useEffect, useRef, useState } from 'react'
import { describe, type Described } from '../engine/describe'

type Rec = { onerror: () => void; lang: string; interimResults: boolean; onresult: (e: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void; onend: () => void; start: () => void; stop: () => void }
const Speech = (window as unknown as { SpeechRecognition?: new () => Rec; webkitSpeechRecognition?: new () => Rec }).SpeechRecognition
  ?? (window as unknown as { webkitSpeechRecognition?: new () => Rec }).webkitSpeechRecognition

/** "Describe it in words": type or say the memory; it fills the canvas, where everything can be corrected. */
export function DescribeBox({ onFill }: { onFill: (d: Described) => void }) {
  const [text, setText] = useState('')
  const [lang, setLang] = useState<'en-US' | 'ja-JP'>('en-US')
  const [listening, setListening] = useState(false)
  const [understood, setUnderstood] = useState<string[] | null>(null)
  const [speechError, setSpeechError] = useState(false)
  const rec = useRef<Rec | null>(null)

  useEffect(() => () => {
    const active = rec.current
    if (active) {
      active.onresult = () => {}
      active.stop()
    }
  }, [])

  const fill = (t = text) => {
    const d = describe(t)
    setUnderstood(d.understood)
    if (d.elements.length || d.details.length) onFill(d)
  }
  const listen = () => {
    if (!Speech) return
    if (listening) { rec.current?.stop(); return }
    const r = new Speech()
    r.lang = lang
    r.interimResults = false
    r.onresult = e => { const t = Array.from(e.results).map(x => x[0].transcript).join(' '); setText(t); fill(t) }
    r.onend = () => { rec.current = null; setListening(false) }
    rec.current = r
    setSpeechError(false)
    r.onerror = () => { setSpeechError(true); setListening(false) }
    try { r.start(); setListening(true) } catch { setSpeechError(true) }
  }

  return (
    <div className="describe-box mb-5 border border-rule bg-surface/60 p-3">
      <label htmlFor="describe" className="text-xs text-muted">Describe it in words <span className="normal-case tracking-normal">(English or 日本語)</span></label>
      <div className="mt-2 flex flex-wrap gap-2">
        <input id="describe" value={text} onChange={e => setText(e.target.value)} onKeyDown={e => e.key === 'Enter' && !e.nativeEvent.isComposing && fill()}
          placeholder={lang === 'ja-JP' ? '例：母と私、海の前で。母は赤い服、左に木' : 'e.g. me and my mother at the beach, I think she wore red, a tree on the left'}
          className="min-w-0 flex-1 basis-full border border-rule bg-paper px-3 py-2 text-sm sm:basis-0 placeholder:text-muted focus:border-seal focus:outline-none" />
        {Speech && (
          <>
            <select value={lang} onChange={e => setLang(e.target.value as 'en-US' | 'ja-JP')} aria-label="Speech language" className="border border-rule bg-paper px-2 text-sm">
              <option value="en-US">EN</option><option value="ja-JP">日本語</option>
            </select>
            <button onClick={listen} aria-pressed={listening} className={`border px-3 py-2 text-sm ${listening ? 'border-seal text-seal' : 'border-rule hover:border-ink'}`}>{listening ? 'Listening… (stop)' : 'Speak'}</button>
          </>
        )}
        <button onClick={() => fill()} className="border border-seal bg-seal/10 px-4 py-2 text-sm text-seal hover:bg-seal/20">Fill the canvas</button>
      </div>
      {Speech && <p className="mt-2 text-xs text-muted">Voice input may send audio to your browser’s speech service. Typing stays on this device.</p>}
      {speechError && <p role="alert">Voice input unavailable. Check microphone permissions or type your memory.</p>}
      {understood && (
        <p className="mt-2 text-xs text-muted" role="status">
          {understood.length ? <>Understood: <span className="text-ink">{understood.join(' · ')}</span>. <strong className="text-ink">Drag details into place</strong> if you remember where they were.</> : 'Nothing recognised yet. Try people (my mother, two children), places (beach, trees, house) or colours.'}
        </p>
      )}
    </div>
  )
}
