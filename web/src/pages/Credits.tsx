import { ArchiveStatus } from '../components/ArchiveStatus'
import { archiveNo } from '../components/Results'
import { useArchive } from '../data'

function License({ name }: { name: string }) {
  const match = /^CC (BY(?:-SA)?) ([\d.]+)$/.exec(name)
  if (!match) return <>{name.replace('CC CC0', 'CC0')}</>
  return <a className="underline" href={`https://creativecommons.org/licenses/${match[1].toLowerCase()}/${match[2]}/`} target="_blank" rel="noreferrer">{name}</a>
}

export function Credits() {
  const { archive, ...statusProps } = useArchive()
  return (
    <main className="editorial-page mx-auto max-w-4xl px-4 pb-16">
      <p className="section-label">The demonstration collection</p>
      <h1 className="font-serif text-4xl">Photo credits</h1>
      <p className="mt-3 text-sm text-muted">
        The demonstration archive uses openly licensed photographs (CC0, public domain, CC BY, CC BY-SA) found through Openverse and Wikimedia Commons, including photographs from Japan.
        Photographs were resized and analysed automatically; no other changes were made. These are not photographs from the Rikuzentakata archive.
      </p>
      <h2 className="mt-8 font-serif">A Little Blue Hat</h2>
      <p className="mt-2 text-sm text-muted">The short film tells an imagined memory using demonstration photographs 3306, 3408, 3291, 3338 and 3348, credited below. The film crops and colour grades the images, animates a drawn outline and arranges the prints in a montage. The score was composed in code and the English narration uses the Kokoro synthetic voice af_heart.</p>
      {!archive && <ArchiveStatus {...statusProps} />}
      <ul className="credits-list mt-8 space-y-1 text-xs text-muted">
        {archive?.photos.map(p => (
          <li key={p.id}>
            <span className="text-ink">{archiveNo(p.id)}</span> · “{p.credit.title || 'Untitled'}” by {p.credit.author} · <License name={p.credit.license} /> ·{' '}
            <a href={p.credit.url} target="_blank" rel="noreferrer" className="underline">source</a>
          </li>
        ))}
      </ul>
    </main>
  )
}
