import { useRef, useState } from 'react'
import { Link } from 'react-router'

export function Film() {
  const dialog = useRef<HTMLDialogElement>(null)
  const player = useRef<HTMLVideoElement>(null)
  const [ended, setEnded] = useState(false)
  const [failed, setFailed] = useState(false)

  function play() {
    const video = player.current!
    if (!dialog.current!.open) dialog.current!.showModal()
    setEnded(false)
    setFailed(false)
    if (!video.getAttribute('src')) video.src = '/blue-hat.mp4'
    if (video.error) video.load()
    video.currentTime = 0
    void video.play().catch(error => {
      if (error.name !== 'AbortError' && error.name !== 'NotAllowedError') setFailed(true)
    })
  }

  return <>
    <button type="button" className="play-film" onClick={play} aria-haspopup="dialog">
      <svg width="36" height="36" viewBox="0 0 36 36" aria-hidden="true">
        <circle cx="18" cy="18" r="17" fill="none" stroke="currentColor"/>
        <path d="M15 11.8 24.5 18 15 24.2Z" fill="currentColor"/>
      </svg>
      Watch the film <small>0:39</small>
    </button>
    <dialog ref={dialog} className="theatre" aria-label="A Little Blue Hat" onClose={() => player.current?.pause()}
      onClick={e => { if (e.target === e.currentTarget) e.currentTarget.close() }}>
      <div>
        <header><h2>A Little Blue Hat</h2><button aria-label="Close film" onClick={() => dialog.current?.close()}>×</button></header>
        <video ref={player} playsInline controls preload="none" aria-label="A Little Blue Hat, narrated short film"
          onEnded={() => setEnded(true)} onPlay={() => setEnded(false)} onError={() => setFailed(true)}>
          <track src="/blue-hat.vtt" kind="captions" srcLang="en" label="English" default />
        </video>
        {failed && <p role="alert">The film couldn’t load. <button onClick={play}>Try again</button></p>}
        <footer>
          {ended ? <button onClick={play}>Replay film ↺</button> : <span>Imagined memory · Illustrative photographs · <Link to="/credits">Credits</Link></span>}
          <Link className="button-primary" to="/search">Begin your search <span aria-hidden="true">→</span></Link>
        </footer>
      </div>
    </dialog>
  </>
}

export function MemoryPortrait() {
  return <div className="portrait" aria-hidden="true">
    <div className="exposure">
      <img src="/photos/full/p3306.jpg" width="640" height="438" alt="" fetchPriority="high" />
      <svg viewBox="0 0 640 438" fill="none" strokeLinecap="round" strokeLinejoin="round">
        <g stroke="#f1d6b3">
          <path pathLength="1" d="M83 438 Q89 375 124 281 Q104 243 103 187 Q110 53 184 45 C248 27 285 93 274 177 Q292 165 276 209 L250 237 Q206 296 146 287"/>
          <path pathLength="1" d="M107 151 Q137 65 159 81 Q252 84 252 189 M119 166 Q136 158 151 169 M182 173 Q203 165 220 179 M151 178 Q124 216 180 213 M131 244 Q153 233 188 245"/>
          <path pathLength="1" d="M91 423 Q112 361 173 346 C249 308 274 259 322 276 Q389 221 428 247 Q456 260 495 438 M195 335 L247 438 M288 286 L342 438 M389 249 L435 438 M210 361 Q302 303 458 287 M261 418 Q378 352 477 350"/>
        </g>
        <g stroke="#c5e0ff">
          <path pathLength="1" d="M275 163 Q278 135 304 127 Q327 93 357 128 C397 131 402 169 411 232 Q353 156 283 198 M276 153 Q342 101 400 161 M277 165 Q336 118 405 185"/>
          <path pathLength="1" d="M270 220 Q269 281 320 275 M290 232 Q301 226 311 233 M341 230 Q352 223 363 229 M322 236 Q311 259 334 258"/>
        </g>
      </svg>
    </div>
  </div>
}
