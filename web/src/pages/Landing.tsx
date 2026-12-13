import { useState } from 'react'
import { Link } from 'react-router'
import { Film, MemoryPortrait } from './Film'
import { MemoryExample } from './MemoryExample'
import { Header } from './Layout'
import featured from './featured.json'

function Actions() {
  return <div className="story-actions">
    <Link className="button-primary" to="/search">Begin your search <span aria-hidden="true">→</span></Link>
    <Link className="button-secondary" to="/challenge"><svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" aria-hidden="true"><circle cx="12" cy="14" r="8.5"/><path d="M9 2h6m-3 0v3m6 3 2-2m-8 8 3-4"/></svg>Test your memory</Link>
  </div>
}

function Collection() {
  const [index, setIndex] = useState(1)
  const photo = featured[index]
  const step = (delta: number) => setIndex(i => (i + delta + featured.length) % featured.length)
  return <figure className="collection" aria-label="Demonstration photographs">
    <div className="print-stack">
      <div className="paper-print">
        <img key={photo.id} src={'/photos/full/' + photo.id + '.jpg'} alt={photo.alt} loading="lazy" />
        <div className="print-info"><span>No. {photo.id.slice(1)}</span><span>Demonstration collection</span></div>
      </div>
    </div>
    <figcaption>
      <div aria-live="polite"><a href={photo.url} target="_blank" rel="noreferrer">{photo.author}</a> · <span className="whitespace-nowrap">{photo.license}</span></div>
      <div className="photo-steps">
        <button aria-label="Previous photograph" onClick={() => step(-1)}>←</button>
        <span>0{index + 1} / 0{featured.length}</span>
        <button aria-label="Next photograph" onClick={() => step(1)}>→</button>
      </div>
    </figcaption>
  </figure>
}

export function Landing() {
  return <div className="story">
    <a href="#story-content" className="skip-link">Skip to story</a>
    <Header />
    <main id="story-content">
      <section className="cinema">
        <MemoryPortrait />
        <div className="cinema-inner">
        <div className="hero-copy">
          <p className="folio">After the headlines · Japan, 2011</p>
          <h1>Find a photo<br/><em>from memory.</em></h1>
          <p>Volunteers saved family photographs after Japan’s tsunami. Thousands are still unclaimed. Sketch a scene or describe it to search by memory.</p>
          <div className="story-actions">
            <Link className="button-primary" to="/search">Begin your search <span aria-hidden="true">→</span></Link>
            <Film />
          </div>
        </div>
        </div>
        <div className="cinema-foot">
          <a href="#story" className="continue-story"><span aria-hidden="true">↓</span> Try the example</a>
          <Link to="/credits">Illustrative photograph · Marie-Sophie Mejan · CC BY 4.0</Link>
        </div>
      </section>
      <MemoryExample />
      <section className="history">
        <div className="history-inner">
          <div><p className="folio">Fifteen years later</p>
            <h2>About <strong>790,000</strong></h2>
            <p>rescued keepsakes remain in storage across Iwate, Miyagi and Fukushima.</p>
            <Link to="/research">Read the research <span aria-hidden="true">↗</span></Link>
          </div>
          <div className="history-text">
            <h3>The photos were saved.<br/>The search continues.</h3>
            <p>On 11 March 2011, the earthquake and tsunami swept away homes and family albums. Volunteers recovered photographs, cleaned them and digitised them. In Rikuzentakata alone, about 68,000 photographs were still unclaimed in March 2026.</p>
            <p>Families can search with help from archive staff, including through online viewing. But what if you have no name or date to look up? You might remember a red coat, a tree on the left, or two people by the sea.</p>
            <small>Kyodo News, March 2026 · Nippon Foundation, 2026</small>
          </div>
        </div>
      </section>
      <section className="story-hero">
        <div className="hero-copy">
          <p className="folio">The demonstration archive</p>
          <h2>What do you <em>remember?</em></h2>
          <p>A blue hat. A blanket. The view over someone’s shoulder. Even one detail can help you begin.</p>
          <p>Sketch the scene or describe it in English or Japanese. RETRACE ranks 3,381 openly licensed photographs as you go. Real rescued photographs stay private.</p>
          <Actions />
        </div>
        <Collection />
      </section>
    </main>
    <footer className="story-footer"><Link to="/" className="wordmark">RETRACE</Link><p>A demonstration using openly licensed photographs.</p><Link to="/credits">Photo credits</Link></footer>
  </div>
}
