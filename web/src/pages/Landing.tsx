import { Link } from 'react-router'
import { useArchive } from '../data'
import { archiveNo } from '../components/Results'

const kyodo = 'Kyodo News, survey of 37 municipalities, March 2026'
const featured = ['p3306', 'p3338', 'p3302', 'p3408', 'p3348', 'p3291']
function Actions() {
  return <div className="story-actions"><Link className="button-primary" to="/search">Begin your search</Link><Link className="button-secondary" to="/challenge">Test your memory</Link></div>
}
export function Landing() {
  const archive = useArchive()
  // Keep other tragedies and military material out of the featured story.
  const other = /relocation|evacuee|evacuation|internment|incarcerat|manzanar|amache|assembly center|soldier|army|marine|military|war\b|wwii|navy|mcas|naf |bombing/i
  const pool = archive?.photos.filter(p => p.src.startsWith('wc') && !other.test(`${p.credit.title} ${p.credit.author}`)) ?? []
  const photos = featured.map(id => pool.find(p => p.id === id)).filter(p => p !== undefined)
  const picture = (index: number) => {
    const p = photos[index]
    return p ? <figure className="catalogue-photo">
      <img src={`/photos/full/${p.id}.jpg`} alt={p.credit.title} loading={index === 0 ? 'eager' : 'lazy'} decoding="async" />
      <figcaption><span className="record-number">{archiveNo(p.id)}</span><span>{p.credit.title}<br />{p.credit.author} · {p.credit.license} · <a href={p.credit.url} target="_blank" rel="noreferrer">Source</a></span></figcaption>
    </figure> : <p className="photo-loading" role="status">Loading demonstration photograph…</p>
  }
  return <div className="story">
    <a href="#story-content" className="skip-link">Skip to story</a>
    <header className="story-header"><Link to="/" className="wordmark" aria-label="RETRACE home">RETRACE</Link><nav aria-label="Main navigation"><Link to="/research">Research</Link><Link to="/search">Search the archive</Link></nav></header>
    <main id="story-content">
      <section className="story-hero">
        <div className="hero-copy"><h1>The photos were saved. The families still can't find them.</h1><p>After the 2011 tsunami, volunteers rescued family photographs. Finding yours still means travelling to an archive and looking through them by hand.</p><p>RETRACE lets you search with what you remember.</p><Actions /></div>
        <div>{picture(0)}<p className="collection-note">Openly licensed demonstration photograph. Not a rescued photograph.</p></div>
      </section>
      <section className="story-section">
        <div className="story-copy"><p className="section-date">11 March 2011</p><h2>Volunteers saved the photographs.</h2><p>The Great East Japan Earthquake and tsunami swept away homes and family albums. Volunteers pulled photographs from the debris, cleaned and digitised them.</p><p>One volunteer project alone digitised more than 750,000 images.</p><p className="story-source">NPR, 2021 · <Link to="/research">Sources and research</Link></p></div>{picture(1)}
      </section>
      <section className="story-section">
        <div className="story-copy"><p className="section-date">Fifteen years later</p><h2 className="key-figure"><span>About</span>790,000</h2><p className="figure-description">rescued keepsakes are still stored in Iwate, Miyagi and Fukushima.</p><p>That includes about 68,000 photographs in Rikuzentakata alone.</p><p className="story-source">{kyodo}</p></div>{picture(2)}
      </section>
      <section className="story-section">
        <div className="story-copy"><h2>Finding a photograph still takes a visit.</h2><p>To find yours, you travel there and look through them by hand. Many families moved away; many are elderly.</p><p className="story-source">{kyodo}</p></div>{picture(3)}
      </section>
      <section className="story-section">
        <div className="story-copy"><h2>Some municipalities have stopped keeping them.</h2><p>14 municipalities have already disposed of stored items, citing deterioration, fewer people coming to collect, and storage costs.</p><p className="story-source">Kyodo News, 2026</p></div>{picture(4)}
      </section>
      <section className="story-section">
        <div className="story-copy"><h2>The same problem follows other disasters.</h2><p>After Hurricane Helene in 2024 and the 2025 Los Angeles fires, volunteers posted found photos online one at a time. One had returned about 70 of more than 500.</p><p className="story-source">AP, 2025</p></div><div>{picture(5)}<p className="collection-note">This Japanese demonstration photograph does not depict those disasters.</p></div>
      </section>
      <section className="story-ending"><h2>The only search key a family has is memory. No search engine accepts it. RETRACE does.</h2><div><p>Draw, type or say what you remember, in English or Japanese. Say how sure you are. RETRACE handles a detail remembered wrong and ends with a claim request the archive verifies.</p><Actions /><Link className="research-link" to="/research">Read the research and sources</Link></div></section>
    </main>
    <footer className="story-footer"><Link to="/" className="wordmark">RETRACE</Link><p>Real rescued photographs are private. RETRACE is designed to run inside the archive. This demonstration uses openly licensed photographs.</p><Link to="/credits">Photo credits</Link></footer>
  </div>
}
