import { archiveNo } from '../components/Results'
import { useArchive } from '../data'

export function Credits() {
  const archive = useArchive()
  return (
    <main className="editorial-page mx-auto max-w-4xl px-4 pb-16">
      <p className="section-label">The demonstration collection</p>
      <h1 className="font-serif text-4xl">Photo credits</h1>
      <p className="mt-3 text-sm text-muted">
        The demonstration archive uses openly licensed photographs (CC0, public domain, CC BY, CC BY-SA) found through Openverse and Wikimedia Commons, including photographs from Japan.
        Photographs were resized and analysed automatically; no other changes were made. These are not photographs from the Rikuzentakata archive.
      </p>
      <ul className="credits-list mt-8 space-y-1 text-xs text-muted">
        {archive?.photos.map(p => (
          <li key={p.id}>
            <span className="text-ink">{archiveNo(p.id)}</span> · “{p.credit.title || 'Untitled'}” by {p.credit.author} · {p.credit.license} ·{' '}
            <a href={p.credit.url} target="_blank" rel="noreferrer" className="underline">source</a>
          </li>
        ))}
      </ul>
    </main>
  )
}
