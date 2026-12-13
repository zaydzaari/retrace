import { SearchView } from '../components/SearchView'
import { useArchive } from '../data'
export function Search() {
  const archive = useArchive()
  return <main>
    <div className="page-intro mx-auto max-w-[1500px] px-4 pb-6"><h1 className="font-serif">Search from memory</h1><p className="mt-3 max-w-2xl text-muted">Describe the photograph or place remembered details on the canvas. Choose how sure you are about each detail. The results update as you go.</p></div>
    {archive ? <SearchView archive={archive} showExample /> : <p className="px-4 text-muted" role="status">Opening the archive…</p>}
  </main>
}
