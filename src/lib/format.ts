/** Small display helpers shared by Profile, Notifications, Help and dashboards. */

const SQLITE_UTC = /^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/

/** Parses SQLite datetime('now') strings (UTC), ISO strings and epoch milliseconds. */
export function parseWhen(value: string | number | null | undefined): Date | null {
  if (value === null || value === undefined || value === '') return null
  if (typeof value === 'number') {
    const d = new Date(value)
    return Number.isNaN(d.getTime()) ? null : d
  }
  const text = String(value)
  const d = SQLITE_UTC.test(text) ? new Date(text.replace(' ', 'T') + 'Z') : new Date(text)
  return Number.isNaN(d.getTime()) ? null : d
}

export function formatDateTime(value: string | number | null | undefined): string {
  const d = parseWhen(value)
  if (!d) return '—'
  return d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })
}

export function formatDate(value: string | number | null | undefined): string {
  const d = parseWhen(value)
  if (!d) return '—'
  return d.toLocaleDateString(undefined, { year: 'numeric', month: 'short', day: 'numeric' })
}

export function timeAgo(value: string | number | null | undefined): string {
  const d = parseWhen(value)
  if (!d) return 'Never'
  const diff = Date.now() - d.getTime()
  if (diff < 60_000) return 'Just now'
  const mins = Math.floor(diff / 60_000)
  if (mins < 60) return `${mins}m ago`
  const hours = Math.floor(mins / 60)
  if (hours < 24) return `${hours}h ago`
  const days = Math.floor(hours / 24)
  if (days < 14) return `${days}d ago`
  return formatDate(d.getTime())
}

export function pct(value: number | null | undefined): string {
  return `${Math.max(0, Math.min(100, Math.round(Number(value) || 0)))}%`
}
