import { useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { YutaAvatar } from '../components/YutaCard'
import { useAuth } from '../context/AuthContext'

export function LandingPage() {
  const { user } = useAuth()
  const navigate = useNavigate()
  const [pin, setPin] = useState('')
  const [pinMessage, setPinMessage] = useState('')
  const [demoOutput, setDemoOutput] = useState<string | null>(null)

  function handleJoinPin(event: FormEvent) {
    event.preventDefault()
    const digits = pin.replace(/\D/g, '')
    if (digits.length !== 6) {
      setPinMessage('Enter the 6-digit PIN your teacher shared.')
      return
    }
    navigate(`/battle/join?pin=${digits}`)
  }

  return (
    <main id="top" className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-xl flex flex-col gap-section">
      <section aria-label="Hero and live game preview" className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-xl items-center">
        <div className="lg:col-span-6 flex flex-col gap-gutter-lg">
          <span className="pill bg-yellow-soft text-on-yellow-soft border-2 border-yellow self-start">
            <Icon name="rocket_launch" className="text-title-md text-yellow-deep" filled />
            Built for College Python Beginners
          </span>

          <h1 className="font-display text-display-lg-mobile lg:text-display-lg text-ink text-balance">
            Master Python through lessons, coding games, and live quiz battles.
          </h1>

          <p className="font-body text-body-lg text-ink-muted text-pretty max-w-prose">
            Write real Python in your browser from day one—guided by Yuta, your friendly robot study buddy. No setup, no intimidating terminals.
          </p>

          <form id="join-pin" onSubmit={handleJoinPin} className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <label htmlFor="arena-pin-input" className="font-label text-label-md text-ink">
                Have a class code? Join a live battle
              </label>
              <span className="pill bg-coral-soft text-on-coral-soft">
                <span className="w-2 h-2 rounded-full bg-coral" aria-hidden="true" />
                Live Arena
              </span>
            </div>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-gutter-sm">
              <div className="relative flex-1">
                <Icon name="pin" className="text-title-lg text-ink-muted absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  id="arena-pin-input"
                  type="text"
                  inputMode="numeric"
                  maxLength={7}
                  value={pin}
                  onChange={(e) => { setPin(e.target.value); setPinMessage('') }}
                  placeholder="Enter 6-digit PIN (e.g. 482910)"
                  className="w-full pl-11 pr-4 py-3 rounded-md bg-cream border-2 border-cream-border text-ink placeholder:text-ink-muted font-code text-code-md tabular-nums"
                />
              </div>
              <Button type="submit" icon="bolt">Join with PIN</Button>
            </div>
            {pinMessage && <p role="alert" className="font-body text-body-sm text-coral-deep">{pinMessage}</p>}
          </form>

          <div className="flex flex-wrap items-center gap-gutter-sm">
            <Button variant="mint" icon="play_arrow" onClick={() => navigate('/demo')}>
              Try a Demo Level
            </Button>
            {user && (
              <Button variant="white" icon="school" onClick={() => navigate('/home')}>
                Open My Learning
              </Button>
            )}
            {!user && (
              <>
                <Button variant="white" icon="login" onClick={() => navigate('/login')}>
                  Sign in
                </Button>
                <Link to="/join" className="font-label text-label-md text-violet-deep hover:underline self-center">
                  Have a class join code?
                </Link>
              </>
            )}
          </div>
        </div>

        <div className="lg:col-span-6 flex flex-col gap-gutter-md">
          <div className="flex items-center gap-gutter-md rounded-xl bg-violet-soft border-2 border-ink p-gutter-md">
            <YutaAvatar mood="waving" className="w-20 h-20 shrink-0" />
            <div>
              <p className="font-display text-headline-sm text-ink">Yuta says hello!</p>
              <p className="font-body text-body-md text-ink-muted">
                &ldquo;Hey there! Try running this mini Python puzzle—let&apos;s see what it prints!&rdquo;
              </p>
            </div>
          </div>

          <div id="preview" className="rounded-xl bg-light-surface-container-lowest border-2 border-ink border-b-4 overflow-hidden">
            <div className="px-gutter-md py-gutter-sm bg-cream-dim border-b-2 border-cream-border flex items-center justify-between">
              <div className="flex items-center gap-2">
                <Icon name="sports_esports" className="text-title-md text-violet-deep" />
                <span className="font-label text-label-md text-ink">Game Preview · Bug Squasher</span>
              </div>
              <span className="pill bg-mint-soft text-on-mint-soft border-2 border-mint">+50 XP</span>
            </div>
            <div className="p-gutter-md flex flex-col gap-gutter-sm">
              <p className="font-body text-body-md text-ink-muted">Fix the loop to print all 3 snacks</p>
              <div className="rounded-md bg-ink text-on-ink p-gutter-sm font-code text-code-sm overflow-x-auto">
                <div className="text-ink-subtle mb-1">snack_loop.py · Python 3.12</div>
                <pre className="leading-6">{`snacks = ["taco", "ramen", "boba"]
for item in snacks:
    print("Snack:", item)`}</pre>
              </div>
              {demoOutput && (
                <div className="rounded-md bg-mint-soft border-2 border-mint text-on-mint-soft p-gutter-sm font-code text-code-sm">
                  <div className="font-label text-label-sm mb-1">Output</div>
                  <pre>{demoOutput}</pre>
                </div>
              )}
              <Button
                variant="violet"
                icon="play_arrow"
                className="self-start"
                onClick={() => setDemoOutput('Snack: taco\nSnack: ramen\nSnack: boba')}
              >
                Run Code
              </Button>
            </div>
          </div>
        </div>
      </section>

      <section id="modes" aria-label="Three ways to learn" className="flex flex-col gap-gutter-lg">
        <div>
          <h2 className="font-display text-headline-lg-mobile lg:text-headline-lg text-ink">
            Three ways to level up your Python
          </h2>
          <p className="font-body text-body-lg text-ink-muted">
            Switch between guided lessons, quick coding games, and live class battles anytime.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg">
          <ModeCard
            icon="menu_book"
            accent="violet"
            title="Learn"
            subtitle="Guided world-map lessons"
            description="Ten structured lessons take you from your first print() to searching and sorting, with instant hints from Yuta."
            cta="Explore Lessons"
            to={user ? '/learn' : '/login'}
          />
          <ModeCard
            icon="sports_esports"
            accent="mint"
            title="Play"
            subtitle="Bite-sized coding games"
            description="Debug broken snippets, trace outputs, and build puzzle logic in fast arcade coding challenges."
            cta="Try a Mini Game"
            to={user ? '/play' : '/demo'}
          />
          <ModeCard
            icon="swords"
            accent="coral"
            title="Battle"
            subtitle="Live class quiz arenas"
            description="Enter your instructor's 6-digit PIN to race classmates in real-time Python quiz rounds and earn bonus XP."
            cta="Enter Battle Arena"
            to="/battle/join"
          />
        </div>
      </section>
    </main>
  )
}

type ModeCardProps = {
  icon: string
  accent: 'violet' | 'mint' | 'coral'
  title: string
  subtitle: string
  description: string
  cta: string
  to: string
  badge?: string
}

const accents = {
  violet: { iconBg: 'bg-violet-soft', iconColor: 'text-violet-deep', button: 'violet' as const },
  mint: { iconBg: 'bg-mint-soft', iconColor: 'text-mint-deep', button: 'mint' as const },
  coral: { iconBg: 'bg-coral-soft', iconColor: 'text-coral-deep', button: 'coral' as const },
}

function ModeCard({ icon, accent, title, subtitle, description, cta, to, badge }: ModeCardProps) {
  const a = accents[accent]
  return (
    <article className="card-interactive p-gutter-lg flex flex-col gap-gutter-sm">
      <div className="flex items-center justify-between">
        <span className={`w-12 h-12 rounded-md ${a.iconBg} flex items-center justify-center`}>
          <Icon name={icon} className={`text-title-lg ${a.iconColor}`} filled />
        </span>
        {badge && <span className="pill bg-cream-dim text-ink-muted border-2 border-cream-border">{badge}</span>}
      </div>
      <h3 className="font-display text-headline-md text-ink">{title}</h3>
      <p className="font-label text-label-md text-ink-muted">{subtitle}</p>
      <p className="font-body text-body-md text-ink-muted flex-1">{description}</p>
      <Link to={to} className="mt-2">
        <Button variant={a.button} icon="arrow_forward" className="w-full">{cta}</Button>
      </Link>
    </article>
  )
}
