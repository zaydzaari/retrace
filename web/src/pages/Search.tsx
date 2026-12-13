import { ArchiveStatus } from '../components/ArchiveStatus'
import { SearchView } from '../components/SearchView'
import { useArchive } from '../data'
export function Search() {
  const { archive, ...statusProps } = useArchive()
  return <main>
    <div className="page-intro mx-auto max-w-[1500px] px-4 pb-6"><h1 className="font-serif">Search from memory</h1><p className="mt-3 max-w-2xl text-muted">Type a memory or place details on the canvas. The photographs update as you go.</p></div>
    {archive ? <SearchView archive={archive} showExample /> : <ArchiveStatus {...statusProps} />}
  </main>
}
