import { Link, Outlet, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import { LogoIcon } from './Logo'
import { SiteHeader } from './SiteHeader'

export function AppShell() {
  const { user, loading } = useAuth()
  const { pathname } = useLocation()
  // The lesson workspace and live battle arena use their own calm contextual headers.
  const immersive = /^\/(learn\/\d+|demo|battle\/play|teacher\/battle\/\d+\/host)$/.test(pathname)

  return (
    <div className="min-h-screen flex flex-col">
      {!immersive && <SiteHeader user={loading ? null : user} />}
      <Outlet />
      {!immersive && (
        <footer className="border-t-2 border-cream-border bg-light-surface-container-lowest mt-auto">
          <div className="max-w-7xl mx-auto px-gutter-lg lg:px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm text-body-sm text-ink-muted">
            <div className="flex items-center gap-2">
              <LogoIcon className="h-6 w-6" />
              <span>IDEArena · Python learning for college beginners</span>
            </div>
            <nav aria-label="Footer links" className="flex flex-wrap items-center gap-gutter-md font-label text-label-sm">
              <Link to="/help" className="hover:text-ink hover:underline">Help &amp; guides</Link>
              {user && (
                <>
                  {user.role === 'student' && <Link to="/profile" className="hover:text-ink hover:underline">Profile</Link>}
                  <Link to="/settings" className="hover:text-ink hover:underline">Settings</Link>
                  <Link to="/notifications" className="hover:text-ink hover:underline">Notifications</Link>
                </>
              )}
              <span className="text-ink-subtle">Tests decide correctness · Yuta only coaches</span>
            </nav>
          </div>
        </footer>
      )}
    </div>
  )
}
