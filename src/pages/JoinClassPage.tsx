import { useState } from 'react'
import type { FormEvent } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { YutaAvatar } from '../components/YutaCard'
import { useAuth } from '../context/AuthContext'

export function JoinClassPage() {
  const [params] = useSearchParams()
  const [joinCode, setJoinCode] = useState(params.get('code') || '')
  const [username, setUsername] = useState('')
  const [displayName, setDisplayName] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const { setUser } = useAuth()
  const navigate = useNavigate()

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const res = await fetch('/api/classes/join', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ joinCode, username, displayName, password }),
      })
      const data = await res.json()
      if (!res.ok) return setError(data.error || 'Could not join the class.')
      setUser(data.user)
      navigate('/home')
    } catch {
      setError('Could not reach the server. Check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex-1 max-w-xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
      <div className="rounded-xl bg-violet-soft border-2 border-ink p-gutter-md flex items-center gap-gutter-md">
        <YutaAvatar mood="waving" className="w-16 h-16 shrink-0" />
        <p className="font-body text-body-md text-ink">&ldquo;Got a join code from your teacher? Let&apos;s get your class set up!&rdquo;</p>
      </div>
      <form onSubmit={handleSubmit} className="card-surface p-gutter-xl flex flex-col gap-gutter-md">
        <h1 className="font-display text-headline-md text-ink">Join your class</h1>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-ink">6-digit join code</span>
          <div className="relative">
            <Icon name="pin" className="text-title-lg text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input value={joinCode} onChange={(e) => setJoinCode(e.target.value)} inputMode="numeric" maxLength={6} required placeholder="482910" className="w-full pl-11 pr-4 py-3 rounded-md bg-cream border-2 border-cream-border text-ink font-code text-code-md tabular-nums" />
          </div>
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-ink">Choose a username</span>
          <input value={username} onChange={(e) => setUsername(e.target.value)} required minLength={3} maxLength={24} placeholder="alexkim" className="px-4 py-3 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-ink">Your name</span>
          <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="Alex Kim" className="px-4 py-3 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md" />
        </label>
        <label className="flex flex-col gap-1">
          <span className="font-label text-label-md text-ink">Choose a password</span>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required minLength={6} className="px-4 py-3 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md" />
        </label>
        {error && <div role="alert" className="rounded-md bg-coral-soft border-2 border-coral text-on-coral-soft p-gutter-sm font-body text-body-md">{error}</div>}
        <Button type="submit" icon="school" disabled={submitting} className="w-full">{submitting ? 'Joining…' : 'Join Class'}</Button>
        <p className="font-body text-body-sm text-ink-muted">Your teacher can reset your password at any time.</p>
      </form>
    </main>
  )
}
