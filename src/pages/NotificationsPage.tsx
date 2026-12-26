import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { YutaCard } from '../components/YutaCard'
import { formatDateTime, timeAgo } from '../lib/format'

type Notification = {
  id: number
  kind: string
  message: string
  read: boolean
  createdAt: string
}

const KIND: Record<string, { label: string; icon: string; panel: string; iconColor: string }> = {
  assignment: { label: 'New assignment', icon: 'assignment', panel: 'bg-violet-soft border-violet text-on-violet-soft', iconColor: 'text-violet-deep' },
  battle: { label: 'Battle starting', icon: 'swords', panel: 'bg-coral-soft border-coral text-on-coral-soft', iconColor: 'text-coral-deep' },
  badge: { label: 'Badge earned', icon: 'military_tech', panel: 'bg-yellow-soft border-yellow text-on-yellow-soft', iconColor: 'text-yellow-deep' },
  default: { label: 'Update', icon: 'notifications', panel: 'bg-mint-soft border-mint text-on-mint-soft', iconColor: 'text-mint-deep' },
}

function announceChange() {
  window.dispatchEvent(new Event('idearena:notifications'))
}

export function NotificationsPage() {
  const [items, setItems] = useState<Notification[]>([])
  const [unread, setUnread] = useState(0)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const load = useCallback(async () => {
    try {
      const res = await fetch('/api/notifications', { credentials: 'include' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'Could not load notifications.')
        return
      }
      setError('')
      setItems(data.notifications || [])
      setUnread(data.unread || 0)
    } catch {
      setError('Could not reach the server. Check your connection and try again.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => { void load() }, [load])

  async function markRead(id?: number) {
    setBusy(true)
    setError('')
    try {
      const res = await fetch('/api/notifications/read', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify(id === undefined ? {} : { id }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'Could not update notifications.')
        return
      }
      setItems((list) => list.map((n) => (!id || n.id === id ? { ...n, read: true } : n)))
      setUnread(typeof data.unread === 'number' ? data.unread : 0)
      announceChange()
    } catch {
      setError('Could not reach the server. Try again.')
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="flex-1 max-w-4xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-xl flex flex-col gap-section">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-display text-headline-lg-mobile lg:text-headline-lg text-ink">Notifications</h1>
          <p className="font-body text-body-lg text-ink-muted">New assignments, live battles starting and badges you have earned.</p>
        </div>
        <div className="flex items-center gap-gutter-sm">
          <span className={`pill border-2 ${unread ? 'bg-violet-soft text-on-violet-soft border-violet' : 'bg-cream-dim text-ink-muted border-cream-border'}`}>
            <Icon name={unread ? 'mark_email_unread' : 'mark_email_read'} className="text-title-md" filled />
            <span className="tabular-nums">{unread} unread</span>
          </span>
          <Button variant="white" icon="done_all" disabled={busy || unread === 0} onClick={() => markRead()}>Mark all as read</Button>
        </div>
      </div>

      {error && <div role="alert" className="rounded-md bg-coral-soft border-2 border-coral text-on-coral-soft p-gutter-sm font-body text-body-md">{error}</div>}

      {loading ? (
        <p className="font-body text-body-lg text-ink-muted" role="status">Loading notifications…</p>
      ) : items.length === 0 ? (
        <div className="flex flex-col gap-gutter-lg">
          <YutaCard
            mood="waving"
            title="All caught up"
            message="When your teacher posts an assignment, starts a live battle or you earn a badge, it will show up here."
          />
          <div className="flex flex-wrap gap-gutter-sm">
            <Link to="/home"><Button icon="home">Back to Home</Button></Link>
            <Link to="/battle/join"><Button variant="white" icon="swords">Join a Battle</Button></Link>
          </div>
        </div>
      ) : (
        <ul className="flex flex-col gap-gutter-sm">
          {items.map((n) => {
            const meta = KIND[n.kind] || KIND.default
            return (
              <li
                key={n.id}
                className={`card-surface p-gutter-md flex items-start gap-gutter-md ${n.read ? '' : 'border-l-[6px] !border-l-violet'}`}
              >
                <span className={`w-11 h-11 shrink-0 rounded-md border-2 flex items-center justify-center ${meta.panel}`}>
                  <Icon name={meta.icon} className={`text-title-lg ${meta.iconColor}`} filled />
                </span>
                <div className="flex-1 min-w-0 flex flex-col gap-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-label text-label-md text-ink">{meta.label}</span>
                    {n.read ? (
                      <span className="pill bg-cream-dim text-ink-muted border-2 border-cream-border">Read</span>
                    ) : (
                      <span className="pill bg-violet text-on-violet border-2 border-violet-deep">
                        <Icon name="fiber_manual_record" className="text-[8px]" filled /> Unread
                      </span>
                    )}
                  </div>
                  <p className={`font-body text-body-md ${n.read ? 'text-ink-muted' : 'text-ink'}`}>{n.message}</p>
                  <p className="font-label text-label-sm text-ink-subtle" title={formatDateTime(n.createdAt)}>{timeAgo(n.createdAt)}</p>
                </div>
                {!n.read && (
                  <Button variant="white" className="!px-3 !py-1.5 !text-label-sm shrink-0" icon="mark_email_read" disabled={busy} onClick={() => markRead(n.id)}>
                    Mark read
                  </Button>
                )}
              </li>
            )
          })}
        </ul>
      )}
    </main>
  )
}
