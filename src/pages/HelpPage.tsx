import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useLocation } from 'react-router-dom'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { YutaCard } from '../components/YutaCard'
import { useAuth } from '../context/AuthContext'

const GUIDE = [
  {
    icon: 'menu_book',
    tone: 'violet',
    title: '1 · Learn',
    text: 'Each lesson has five short steps: meet the idea, predict an output, practise an edit, solve a task and unlock a game. Run your code as often as you like and ask Yuta for a hint when you are stuck.',
    to: '/learn',
    cta: 'Open Lessons',
  },
  {
    icon: 'sports_esports',
    tone: 'mint',
    title: '2 · Play',
    text: 'Robot Maze practises sequence and loops; Farm Bot adds loop challenges. Solve a level to earn one star, stay within the target lines for two, and finish without hints for three.',
    to: '/play',
    cta: 'Open Games',
  },
  {
    icon: 'swords',
    tone: 'coral',
    title: '3 · Battle',
    text: 'Your teacher shows a 6-digit PIN. Enter it with a nickname, wait in the lobby, then answer each question once before the timer runs out. Fast correct answers score more; the right answer stays hidden until the reveal.',
    to: '/battle/join',
    cta: 'Join a Battle',
  },
  {
    icon: 'workspace_premium',
    tone: 'yellow',
    title: '4 · Grow',
    text: 'Lesson steps, game stars and battles earn XP. Level up every 300 XP to unlock Yuta outfits, keep a daily streak, collect badges and check your concept mastery on your profile.',
    to: '/profile',
    cta: 'View Profile',
  },
] as const

const TONE: Record<string, { panel: string; icon: string }> = {
  violet: { panel: 'bg-violet-soft border-violet text-on-violet-soft', icon: 'text-violet-deep' },
  mint: { panel: 'bg-mint-soft border-mint text-on-mint-soft', icon: 'text-mint-deep' },
  coral: { panel: 'bg-coral-soft border-coral text-on-coral-soft', icon: 'text-coral-deep' },
  yellow: { panel: 'bg-yellow-soft border-yellow text-on-yellow-soft', icon: 'text-yellow-deep' },
}

const FAQ = [
  {
    q: 'Who is Yuta, and what can Yuta see?',
    a: 'Yuta is your robot coach. Yuta explains ideas and gives hints one step at a time, and only ever sees your code and the lesson step — never your name, username or classmates. Correctness is decided by automatic tests, not by Yuta.',
  },
  {
    q: 'How is my code checked?',
    a: 'Your Python runs safely in your browser. Each lesson step and game level has automatic tests; if they pass, the step is complete and your XP is saved to your account. Guests can try lessons and games, but guest work never earns XP or mastery.',
  },
  {
    q: 'How does live battle scoring work?',
    a: 'A correct answer earns 500 points plus up to 500 more for speed. A wrong answer earns 0. You can answer each question only once, and the correct answer is shown only when your teacher reveals it or the timer runs out. Signed-in students get a +100 XP bonus when the battle ends; guests play for fun and their scores never affect mastery.',
  },
  {
    q: 'I lost connection during a battle. Can I rejoin?',
    a: 'Yes. Open the battle page again on the same device and browser — your seat, score and streak are restored. If your teacher removed you from the battle, ask them to let you back in with the current PIN.',
  },
  {
    q: 'What are badges and Yuta outfits?',
    a: 'Badges are awarded automatically for milestones such as your first passing program, three-star game levels, a seven-day streak and topping a battle podium. Yuta outfits unlock at level milestones. Nothing is ever bought with money, and there are no ads.',
  },
  {
    q: 'Can I change how IDEArena looks or sounds?',
    a: 'Open Settings to switch between light and dark themes, make text larger, reduce motion, turn battle chimes on or off and change your password. Your choices follow your account on every device.',
  },
  {
    q: 'A hint, question or nickname was confusing or unkind. What should I do?',
    a: 'Use the report form below, or the "Report a problem" link next to a hint or in a battle. Reports go to your teacher or the IDEArena admin team for review without displaying your name.',
  },
]

const CATEGORIES = [
  { id: 'hint', label: 'A hint or explanation was unclear or wrong' },
  { id: 'nickname', label: 'A battle nickname was unkind or inappropriate' },
  { id: 'bug', label: 'Something on the site is broken' },
  { id: 'other', label: 'Something else' },
]

export function HelpPage() {
  const { user } = useAuth()
  const location = useLocation()
  const [category, setCategory] = useState('hint')
  const [message, setMessage] = useState('')
  const [status, setStatus] = useState<{ tone: 'ok' | 'err'; text: string } | null>(null)
  const [busy, setBusy] = useState(false)

  async function submitReport(event: FormEvent) {
    event.preventDefault()
    setStatus(null)
    setBusy(true)
    try {
      const res = await fetch('/api/reports', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ category, message, page: location.pathname }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setStatus({ tone: 'err', text: data.error || 'Could not send your report. Try again.' })
      } else {
        setStatus({ tone: 'ok', text: data.message || 'Thanks — your report was sent for review.' })
        setMessage('')
      }
    } catch {
      setStatus({ tone: 'err', text: 'Could not reach the server. Check your connection and try again.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <main className="flex-1 max-w-5xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-xl flex flex-col gap-section">
      <div className="flex flex-col gap-gutter-md">
        <YutaCard
          mood="waving"
          title="Help & guides"
          message="New here? This short guide shows how lessons, games and live battles fit together. If something looks wrong, send a report at the bottom of this page."
        />
        <div className="flex flex-wrap gap-gutter-sm">
          <Link to={user ? (user.role === 'student' ? '/home' : user.role === 'admin' ? '/admin' : '/teacher') : '/'}>
            <Button variant="white" icon="arrow_back">{user ? 'Back to your home' : 'Back to the landing page'}</Button>
          </Link>
          {user && <Link to="/settings"><Button variant="white" icon="settings">Settings</Button></Link>}
          {user && <Link to="/notifications"><Button variant="white" icon="notifications">Notifications</Button></Link>}
        </div>
      </div>

      <section className="flex flex-col gap-gutter-lg" aria-labelledby="help-guide">
        <div>
          <h2 id="help-guide" className="font-display text-headline-lg-mobile lg:text-headline-lg text-ink">How IDEArena works</h2>
          <p className="font-body text-body-lg text-ink-muted">Four simple parts — you can start with any of them.</p>
        </div>
        <ol className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
          {GUIDE.map((step) => {
            const tone = TONE[step.tone]
            const dest = step.to === '/profile' && !user ? '/login' : step.to
            return (
              <li key={step.title} className="card-surface p-gutter-lg flex flex-col gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm">
                  <span className={`w-12 h-12 shrink-0 rounded-md border-2 flex items-center justify-center ${tone.panel}`}>
                    <Icon name={step.icon} className={`text-title-lg ${tone.icon}`} filled />
                  </span>
                  <h3 className="font-display text-headline-sm text-ink">{step.title}</h3>
                </div>
                <p className="font-body text-body-md text-ink-muted flex-1">{step.text}</p>
                <Link to={dest} className="self-start">
                  <Button variant="white" icon="arrow_forward" className="!px-3 !py-1.5 !text-label-sm">{step.cta}</Button>
                </Link>
              </li>
            )
          })}
        </ol>
      </section>

      <section className="card-surface p-gutter-lg flex flex-col gap-gutter-sm" aria-labelledby="help-faq">
        <div>
          <h2 id="help-faq" className="font-display text-headline-lg-mobile lg:text-headline-lg text-ink">Common questions</h2>
          <p className="font-body text-body-lg text-ink-muted">Open a question to read the answer.</p>
        </div>
        <div className="flex flex-col divide-y-2 divide-cream-border">
          {FAQ.map((item) => (
            <details key={item.q} className="group py-gutter-md first:pt-2 last:pb-0">
              <summary className="cursor-pointer list-none flex items-center justify-between gap-gutter-sm font-label text-label-lg text-ink rounded-sm focus-visible:outline focus-visible:outline-2 focus-visible:outline-ink">
                <span className="flex items-start gap-2">
                  <Icon name="help" className="text-title-lg text-violet-deep mt-0.5 shrink-0" filled />
                  {item.q}
                </span>
                <Icon name="expand_more" className="text-title-lg text-ink-muted group-open:rotate-180 transition-transform duration-state-change shrink-0" />
              </summary>
              <p className="font-body text-body-md text-ink-muted mt-2 pl-7">{item.a}</p>
            </details>
          ))}
        </div>
      </section>

      <section className="card-surface p-gutter-lg flex flex-col gap-gutter-md" aria-labelledby="help-report">
        <div>
          <h2 id="help-report" className="font-display text-headline-lg-mobile lg:text-headline-lg text-ink">Report a problem</h2>
          <p className="font-body text-body-lg text-ink-muted">
            Tell your teacher or the IDEArena admin team about a confusing hint, an unkind battle nickname or a bug. Reports are reviewed without showing your name.
          </p>
        </div>
        {status && (
          <div
            role={status.tone === 'err' ? 'alert' : 'status'}
            className={`rounded-md border-2 p-gutter-sm font-body text-body-md ${status.tone === 'err' ? 'bg-coral-soft border-coral text-on-coral-soft' : 'bg-mint-soft border-mint text-on-mint-soft'}`}
          >
            {status.text}
          </div>
        )}
        <form onSubmit={submitReport} className="flex flex-col gap-gutter-md">
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-ink">What is this about?</span>
            <select value={category} onChange={(e) => setCategory(e.target.value)} className="px-4 py-2.5 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md">
              {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.label}</option>)}
            </select>
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-ink">What happened?</span>
            <textarea
              rows={4}
              required
              minLength={3}
              maxLength={500}
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Example: In Lesson 1, step 3, hint 2 says to check the quotes but the example has no quotes."
              className="w-full p-gutter-sm rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md"
            />
            <span className="font-label text-label-sm text-ink-subtle">{message.length} / 500 characters · Page: {location.pathname}</span>
          </label>
          <Button type="submit" icon="flag" disabled={busy || message.trim().length < 3} className="self-start">
            {busy ? 'Sending…' : 'Send report'}
          </Button>
        </form>
      </section>
    </main>
  )
}
