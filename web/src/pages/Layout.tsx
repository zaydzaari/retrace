import { useEffect } from 'react'
import { Link, NavLink, Outlet, useLocation } from 'react-router'

export function Header() {
  const nav = ({ isActive }: { isActive: boolean }) => (isActive ? 'text-seal' : 'text-muted hover:text-ink')
  return <header className="app-header mx-auto flex max-w-[1500px] flex-wrap items-center justify-between gap-x-4 gap-y-2 px-4 py-5">
        <Link to="/" className="wordmark" aria-label="RETRACE home">RETRACE</Link>
        <nav aria-label="Main navigation" className="flex gap-4 text-sm sm:gap-6">
          <NavLink to="/search" className={nav}>Search</NavLink>
          <NavLink to="/challenge" className={nav}>Memory Challenge</NavLink>
          <NavLink to="/research" className={nav}>Research</NavLink>
        </nav>
      </header>
}

export function Layout() {
  const { pathname } = useLocation()
  useEffect(() => { window.scrollTo(0, 0) }, [pathname])
  return (
    <div className="app-shell min-h-full">
      <a className="skip-link" href="#page-content">Skip to content</a>
      <Header />
      <div id="page-content" tabIndex={-1}><Outlet /></div>
      <footer className="app-footer mx-auto max-w-[1500px] px-4 py-8 text-xs text-muted">
        <p>Demonstration collection of openly licensed photographs. The real rescued photographs are private family photographs and must never be put online, so RETRACE is designed to run inside the archive.</p><div>
        <Link to="/credits" className="underline">Photo credits</Link> · <Link to="/research" className="underline">Sources &amp; method</Link></div>
      </footer>
    </div>
  )
}
