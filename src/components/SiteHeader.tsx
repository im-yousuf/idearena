import { useEffect, useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import type { SessionUser } from '../types'
import { AvatarBadge } from './AvatarPicker'
import { Button } from './Button'
import { Icon } from './Icon'
import { Logo } from './Logo'
import { useAuth } from '../context/AuthContext'
import { useSettings } from '../context/SettingsContext'

type SiteHeaderProps = {
  user: SessionUser | null
}

export function SiteHeader({ user }: SiteHeaderProps) {
  const navigate = useNavigate()
  const location = useLocation()
  const { setUser } = useAuth()
  const { settings } = useSettings()
  const [unread, setUnread] = useState(0)

  useEffect(() => {
    if (!user) {
      setUnread(0)
      return
    }
    let alive = true
    const load = () => {
      fetch('/api/notifications', { credentials: 'include' })
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => { if (alive && data && typeof data.unread === 'number') setUnread(data.unread) })
        .catch(() => {})
    }
    load()
    const onChange = () => load()
    window.addEventListener('idearena:notifications', onChange)
    const timer = window.setInterval(load, 30_000)
    return () => {
      alive = false
      window.removeEventListener('idearena:notifications', onChange)
      window.clearInterval(timer)
    }
  }, [user, location.pathname])

  const homeFor = user ? (user.role === 'student' ? '/home' : user.role === 'admin' ? '/admin' : '/teacher') : '/'
  const profileFor = user?.role === 'student' ? '/profile' : homeFor

  return (
    <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b-2 border-cream-border">
      <div className="max-w-7xl mx-auto px-gutter-lg lg:px-page-margin py-gutter-md flex items-center justify-between gap-gutter-lg">
        <Link
          to={homeFor}
          className="flex items-center gap-gutter-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ink rounded-sm"
          aria-label="IDEArena home"
        >
          <Logo className="h-9 w-auto" />
        </Link>

        <nav aria-label="Main navigation" className="hidden md:flex items-center gap-gutter-lg">
          {user ? (
            user.role === 'student' ? (
              <>
                <NavLink to="/home" label="Home" active={location.pathname === '/home'} />
                <NavLink to="/learn" label="Learn" active={location.pathname.startsWith('/learn')} />
                <NavLink to="/play" label="Play" active={location.pathname.startsWith('/play') || location.pathname.startsWith('/games')} />
                <NavLink to="/battle/join" label="Battle" active={location.pathname.startsWith('/battle')} />
              </>
            ) : (
              <>
                <NavLink to={user.role === 'admin' ? '/admin' : '/teacher'} label={user.role === 'admin' ? 'Admin' : 'Dashboard'} active={location.pathname === (user.role === 'admin' ? '/admin' : '/teacher')} />
                <NavLink to="/teacher/quizzes" label="Quiz Builder" active={location.pathname.startsWith('/teacher/quizzes')} />
                {user.role === 'admin' && <NavLink to="/teacher" label="Teachers" active={location.pathname === '/teacher'} />}
              </>
            )
          ) : (
            <>
              <a href="/#preview" className="nav-link">Game Preview</a>
              <a href="/#modes" className="nav-link">Learn, Play &amp; Battle</a>
              <a href="/#join-pin" className="nav-link">Join with PIN</a>
              <NavLink to="/help" label="Help" active={location.pathname === '/help'} />
            </>
          )}
        </nav>

        <div className="flex items-center gap-gutter-sm">
          {user ? (
            <>
              {user.role === 'student' && (
                <>
                  <span className="pill bg-yellow-soft text-on-yellow-soft border-2 border-yellow hidden lg:inline-flex">
                    <Icon name="bolt" className="text-label-md text-yellow-deep" filled />
                    <span className="tabular-nums">{user.xp.toLocaleString()} XP</span>
                  </span>
                  <span className="pill bg-coral-soft text-on-coral-soft border-2 border-coral hidden lg:inline-flex">
                    <Icon name="local_fire_department" className="text-label-md text-coral-deep" filled />
                    <span className="tabular-nums">{user.streak} Day Streak</span>
                  </span>
                </>
              )}
              <Link
                to="/notifications"
                className="relative p-2 rounded-md text-ink-muted hover:text-ink hover:bg-cream-dim focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
                aria-label={unread ? `Notifications, ${unread} unread` : 'Notifications'}
                title="Notifications"
              >
                <Icon name="notifications" className="text-title-lg" filled={unread > 0} />
                {unread > 0 && (
                  <span aria-hidden="true" className="absolute -top-0.5 -right-0.5 min-w-[18px] h-[18px] px-1 rounded-full bg-coral border-2 border-ink text-on-coral font-label text-[10px] leading-none flex items-center justify-center tabular-nums">
                    {unread > 9 ? '9+' : unread}
                  </span>
                )}
              </Link>
              <Link
                to="/settings"
                className="p-2 rounded-md text-ink-muted hover:text-ink hover:bg-cream-dim focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
                aria-label="Settings"
                title="Settings"
              >
                <Icon name="settings" className="text-title-lg" />
              </Link>
              <Link
                to={profileFor}
                className="flex items-center gap-2 rounded-full focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink"
                title={user.role === 'student' ? 'Your profile' : user.displayName}
              >
                {settings.avatar ? (
                  <AvatarBadge
                    animal={settings.avatar.animal}
                    accessory={settings.avatar.accessory ?? -1}
                    size={36}
                    className="border-2 border-ink"
                  />
                ) : (
                  <img
                    src="/assets/student_avatar.jpg"
                    alt={user.role === 'student' ? `${user.displayName}'s profile` : user.displayName}
                    className="w-9 h-9 rounded-full border-2 border-ink object-cover"
                  />
                )}
                <span className="font-label text-label-md text-ink hidden xl:inline">{user.displayName}</span>
              </Link>
              <button
                type="button"
                onClick={async () => {
                  await fetch('/api/auth/logout', { method: 'POST', credentials: 'include' })
                  setUser(null)
                  navigate('/')
                }}
                className="p-2 rounded-md text-ink-muted hover:text-ink hover:bg-cream-dim"
                title="Sign out"
                aria-label="Sign out"
              >
                <Icon name="logout" className="text-title-lg" />
              </button>
            </>
          ) : (
            <>
              <Link to="/help" className="md:hidden nav-link" aria-label="Help">Help</Link>
              <Button icon="login" onClick={() => navigate('/login')}>
                Login
              </Button>
            </>
          )}
        </div>
      </div>
    </header>
  )
}

function NavLink({ to, label, active = false }: { to: string; label: string; active?: boolean }) {
  return (
    <Link
      to={to}
      aria-current={active ? 'page' : undefined}
      className={`nav-link ${active ? '!text-ink underline decoration-2 decoration-violet underline-offset-8' : ''}`}
    >
      {label}
    </Link>
  )
}
