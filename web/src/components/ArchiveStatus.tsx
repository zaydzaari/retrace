export function ArchiveStatus({ failed, retry }: { failed: boolean; retry: () => void }) {
  return <div className="mx-auto max-w-xl px-5 py-12 text-center" role="status">
    {failed ? <>
      <p>We couldn’t open the photo archive. Check your connection and try again.</p>
      <button className="button-primary mt-5" onClick={retry}>Try again</button>
    </> : 'Opening the archive…'}
  </div>
}
