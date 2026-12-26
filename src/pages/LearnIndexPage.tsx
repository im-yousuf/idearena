import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { YutaCard } from '../components/YutaCard'
import { useAuth } from '../context/AuthContext'

type LessonInfo = { number: number; title: string; world: string; goal: string; unlocks: string[]; stepCount: number }
type Progress = { lessonNumber: number; completedSteps: number; completed: boolean }

const FUTURE = [
  { number: 5, title: 'For loops', unlocks: 'Farm Bot, Pixel Painter' },
  { number: 6, title: 'While loops', unlocks: 'Snake Coder' },
  { number: 7, title: 'Strings', unlocks: 'Password Forge' },
  { number: 8, title: 'Lists and dictionaries', unlocks: 'Inventory Quest' },
  { number: 9, title: 'Functions', unlocks: 'Bridge Builder, Drone Delivery' },
  { number: 10, title: 'Searching and sorting', unlocks: 'Search Detective, Sorting Race' },
]

export function LearnIndexPage() {
  const { user } = useAuth()
  const [lessons, setLessons] = useState<LessonInfo[]>([])
  const [progress, setProgress] = useState<Progress[]>([])

  useEffect(() => {
    fetch('/api/lessons')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (d) setLessons(d.lessons) })
      .catch(() => {})
    if (user?.role === 'student') {
      fetch('/api/student/dashboard', { credentials: 'include' })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => { if (d) setProgress(d.progress || []) })
        .catch(() => {})
    }
  }, [user])

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-xl flex flex-col gap-section">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <span className="pill bg-violet-soft text-on-violet-soft border-2 border-violet self-start mb-2">
            <Icon name="school" filled /> Lessons 1–4 available now
          </span>
          <h1 className="font-display text-headline-lg-mobile lg:text-headline-lg text-ink">Python Adventure</h1>
          <p className="font-body text-body-lg text-ink-muted">Five guided steps per lesson. Tests decide correctness; Yuta helps you get there.</p>
        </div>
        <Link to="/playground"><Button variant="mint" icon="code">Free Practice Playground</Button></Link>
      </div>

      <YutaCard
        mood="teaching"
        message="Pick a lesson, run real Python in your browser, and ask me for a hint whenever you're stuck. Hints start with a question and unlock step by step."
      />

      <section aria-label="Available lessons" className="grid grid-cols-1 md:grid-cols-2 gap-gutter-lg">
        {lessons.map((l) => {
          const p = progress.find((x) => x.lessonNumber === l.number)
          const done = p?.completedSteps ?? 0
          const completed = Boolean(p?.completed)
          return (
            <article key={l.number} className="card-interactive p-gutter-lg flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <span className="pill bg-cream-dim text-ink border-2 border-cream-border">Lesson {l.number}</span>
                {completed ? (
                  <span className="pill bg-mint-soft text-on-mint-soft border-2 border-mint"><Icon name="check_circle" filled /> Completed</span>
                ) : (
                  <span className="pill bg-yellow-soft text-on-yellow-soft border-2 border-yellow">{done} / {l.stepCount} steps</span>
                )}
              </div>
              <p className="font-label text-label-sm text-violet-deep">{l.world}</p>
              <h2 className="font-display text-headline-md text-ink">{l.title}</h2>
              <p className="font-body text-body-md text-ink-muted flex-1">{l.goal}</p>
              <p className="font-body text-body-sm text-ink-subtle">Unlocks: {l.unlocks.join(', ')}</p>
              <div className="h-2.5 rounded-full bg-cream border border-cream-border overflow-hidden">
                <div className="h-full bg-mint" style={{ width: `${(done / l.stepCount) * 100}%` }} />
              </div>
              <Link to={`/learn/${l.number}`} className="self-start">
                <Button variant={completed ? 'white' : 'violet'} icon="play_arrow">
                  {completed ? 'Practice again' : done ? 'Continue' : 'Start Lesson'}
                </Button>
              </Link>
            </article>
          )
        })}
      </section>

      <section aria-label="Coming soon" className="flex flex-col gap-gutter-md">
        <h2 className="font-display text-headline-md text-ink">Coming next</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-gutter-md">
          {FUTURE.map((l) => (
            <article key={l.number} className="card-surface p-gutter-md flex flex-col gap-1">
              <div className="flex items-center justify-between">
                <span className="font-label text-label-sm text-ink-muted">Lesson {l.number}</span>
                <span className="pill bg-cream-dim text-ink-muted border-2 border-cream-border">Coming soon</span>
              </div>
              <h3 className="font-display text-headline-sm text-ink">{l.title}</h3>
              <p className="font-body text-body-sm text-ink-subtle">Unlocks {l.unlocks}</p>
            </article>
          ))}
        </div>
      </section>
    </main>
  )
}
