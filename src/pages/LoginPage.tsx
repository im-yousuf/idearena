import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { YutaAvatar } from '../components/YutaCard'
import { useAuth } from '../context/AuthContext'

type Tab = 'student' | 'teacher' | 'admin'

export function LoginPage() {
  const [tab, setTab] = useState<Tab>('student')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const [error, setError] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [requestingTeacher, setRequestingTeacher] = useState(false)
  const [requestName, setRequestName] = useState('')
  const [requestPassword, setRequestPassword] = useState('')
  const [requestMessage, setRequestMessage] = useState('')
  const { setUser } = useAuth()
  const navigate = useNavigate()

  async function handleTeacherRequest(event: FormEvent) {
    event.preventDefault()
    setError('')
    setRequestMessage('')
    setSubmitting(true)
    try {
      const res = await fetch('/api/auth/register-teacher', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: identifier.trim(), password: requestPassword, displayName: requestName.trim() }),
      })
      const data = await res.json()
      if (!res.ok) setError(data.error || 'Could not submit your request.')
      else setRequestMessage(data.message)
    } catch {
      setError('Could not reach the server. Check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setError('')
    setSubmitting(true)
    try {
      const res = await fetch('/api/auth/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ role: tab, identifier: identifier.trim(), password }),
      })
      const data = await res.json()
      if (!res.ok) {
        setError(data.error || 'Sign in failed. Please try again.')
        return
      }
      setUser(data.user)
      navigate(data.user.role === 'student' ? '/home' : '/teacher')
    } catch {
      setError('Could not reach the server. Check your connection and try again.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-xl grid grid-cols-1 lg:grid-cols-2 gap-gutter-xl items-center">
      <section className="flex flex-col gap-gutter-lg items-start">
        <Link to="/" className="inline-flex items-center gap-1 font-label text-label-md text-ink-muted hover:text-ink">
          <Icon name="arrow_back" className="text-title-md" /> Back to Home
        </Link>
        <div className="rounded-xl bg-violet-soft border-2 border-ink p-gutter-lg flex items-start gap-gutter-md max-w-md">
          <YutaAvatar mood="waving" className="w-20 h-20 shrink-0" />
          <div className="flex flex-col gap-1">
            <p className="font-display text-headline-sm text-ink">Yuta</p>
            <p className="font-body text-body-lg text-ink">&ldquo;Welcome back! Ready to earn some Python XP?&rdquo;</p>
          </div>
        </div>
        <div className="hidden lg:block rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg max-w-md w-full">
          <p className="font-display text-headline-md text-ink">New to IDEArena?</p>
          <p className="font-body text-body-md text-ink-muted mt-2">
            Accounts are created by your teacher. Ask your teacher for your username and starting password, or for a class join code.
          </p>
        </div>
      </section>

      <section className="card-surface p-gutter-xl max-w-lg w-full mx-auto flex flex-col gap-gutter-lg">
        <div>
          <h1 className="font-display text-headline-lg-mobile lg:text-headline-lg text-ink">Sign in to IDEArena</h1>
          <p className="font-body text-body-md text-ink-muted mt-1">Choose your account type to continue</p>
        </div>

        <div role="tablist" aria-label="Account type" className="grid grid-cols-3 gap-gutter-sm p-1 rounded-md bg-cream-dim border-2 border-cream-border">
          <button
            role="tab"
            type="button"
            aria-selected={tab === 'student'}
            onClick={() => { setTab('student'); setError(''); setIdentifier('') }}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-sm font-label text-label-lg transition-colors duration-state-change ${
              tab === 'student' ? 'bg-light-surface-container-lowest text-ink border-2 border-ink' : 'text-ink-muted border-2 border-transparent'
            }`}
          >
            <Icon name="school" className="text-title-md" /> Student
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={tab === 'teacher'}
            onClick={() => { setTab('teacher'); setError(''); setIdentifier('') }}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-sm font-label text-label-lg transition-colors duration-state-change ${
              tab === 'teacher' ? 'bg-light-surface-container-lowest text-ink border-2 border-ink' : 'text-ink-muted border-2 border-transparent'
            }`}
          >
            <Icon name="co_present" className="text-title-md" /> Teacher
          </button>
          <button
            role="tab"
            type="button"
            aria-selected={tab === 'admin'}
            onClick={() => { setTab('admin'); setError(''); setIdentifier('') }}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-sm font-label text-label-lg transition-colors duration-state-change ${
              tab === 'admin' ? 'bg-light-surface-container-lowest text-ink border-2 border-ink' : 'text-ink-muted border-2 border-transparent'
            }`}
          >
            <Icon name="admin_panel_settings" className="text-title-md" /> Admin
          </button>
        </div>

        {requestingTeacher ? (
          <form onSubmit={handleTeacherRequest} className="flex flex-col gap-gutter-md" noValidate>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-ink">Your name</span>
              <input
                type="text"
                value={requestName}
                onChange={(e) => setRequestName(e.target.value)}
                required
                placeholder="Ms. Rivera"
                className="w-full px-4 py-3 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-ink">University Email</span>
              <input
                type="email"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                required
                placeholder="you@university.edu"
                className="w-full px-4 py-3 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md"
              />
            </label>
            <label className="flex flex-col gap-1.5">
              <span className="font-label text-label-md text-ink">Choose a password (8+ characters)</span>
              <input
                type="password"
                value={requestPassword}
                onChange={(e) => setRequestPassword(e.target.value)}
                required
                minLength={8}
                className="w-full px-4 py-3 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md"
              />
            </label>
            {requestMessage && (
              <div role="status" className="rounded-md bg-mint-soft border-2 border-mint text-on-mint-soft p-gutter-sm font-body text-body-md">
                {requestMessage}
              </div>
            )}
            {error && (
              <div role="alert" className="rounded-md bg-coral-soft border-2 border-coral text-on-coral-soft p-gutter-sm font-body text-body-md">{error}</div>
            )}
            <Button type="submit" icon="send" disabled={submitting} className="w-full">
              {submitting ? 'Submitting…' : 'Request Teacher Account'}
            </Button>
            <button type="button" onClick={() => { setRequestingTeacher(false); setError(''); setRequestMessage('') }} className="font-label text-label-md text-violet-deep hover:underline">
              Back to sign in
            </button>
          </form>
        ) : (
        <form onSubmit={handleSubmit} className="flex flex-col gap-gutter-md" noValidate>
          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-ink">{tab === 'student' ? 'Username' : 'University Email'}</span>
            <div className="relative">
              <Icon name={tab === 'student' ? 'person' : 'mail'} className="text-title-lg text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={tab === 'student' ? 'text' : 'email'}
                autoComplete="username"
                value={identifier}
                onChange={(e) => setIdentifier(e.target.value)}
                placeholder={tab === 'student' ? 'Your teacher-given username' : 'you@university.edu'}
                required
                className="w-full pl-11 pr-4 py-3 rounded-md bg-cream border-2 border-cream-border text-ink placeholder:text-ink-muted font-body text-body-md"
              />
            </div>
          </label>

          <label className="flex flex-col gap-1.5">
            <span className="font-label text-label-md text-ink">Password</span>
            <div className="relative">
              <Icon name="lock" className="text-title-lg text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                className="w-full pl-11 pr-12 py-3 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md"
              />
              <button
                type="button"
                onClick={() => setShowPassword((v) => !v)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute right-2 top-1/2 -translate-y-1/2 p-1.5 text-ink-muted hover:text-ink"
              >
                <Icon name={showPassword ? 'visibility_off' : 'visibility'} className="text-title-md" />
              </button>
            </div>
          </label>

          {error && (
            <div role="alert" className="rounded-md bg-coral-soft border-2 border-coral text-on-coral-soft p-gutter-sm font-body text-body-md flex items-start gap-2">
              <Icon name="error" className="text-title-md text-coral-deep shrink-0" />
              <span>{error}</span>
            </div>
          )}

          <Button type="submit" icon="login" disabled={submitting} className="w-full">
            {submitting ? 'Signing in…' : tab === 'student' ? 'Sign In as Student' : tab === 'admin' ? 'Sign In as Admin' : 'Sign In as Teacher'}
          </Button>
        </form>
        )}

        <p className="font-body text-body-sm text-ink-muted border-t-2 border-cream-border pt-gutter-md">
          {tab === 'student' ? (
            'Forgot your password? Ask your teacher to reset it for you.'
          ) : tab === 'admin' ? (
            'Admin accounts are created by the system administrator.'
          ) : (
            <span>
              New teachers need admin approval.{' '}
              <button type="button" onClick={() => { setRequestingTeacher(true); setError(''); setRequestMessage('') }} className="font-label text-label-sm text-violet-deep hover:underline">
                Request a teacher account
              </button>
            </span>
          )}
        </p>
      </section>
    </main>
  )
}
