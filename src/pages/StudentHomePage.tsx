import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { YutaCard } from '../components/YutaCard'
import { useAuth } from '../context/AuthContext'
import { formatDate } from '../lib/format'
import type { SessionUser } from '../types'

type LessonMeta = { number: number; title: string; world: string }
type Dashboard = {
  user: SessionUser
  classes: Array<{ id: number; name: string; leaderboardEnabled: boolean }>
  progress: Array<{ lessonNumber: number; completedSteps: number; completed: boolean; xpAwarded: number }>
  assignments: Array<{ id: number; className: string; kind: string; game: string | null; targetNumber: number; label: string; dueDate: string | null }>
  leaderboard: Array<{ rank: number; displayName: string; xp: number }>
}

const LESSONS: LessonMeta[] = [
  { number: 1, title: 'Print and sequence', world: 'World 1 · Starting Out' },
  { number: 2, title: 'Variables', world: 'World 1 · Starting Out' },
  { number: 3, title: 'Input and data types', world: 'World 2 · Choices' },
  { number: 4, title: 'Operators and conditions', world: 'World 2 · Choices' },
  { number: 5, title: 'For loops', world: 'World 3 · Patterns' },
  { number: 6, title: 'While loops', world: 'World 3 · Patterns' },
  { number: 7, title: 'Strings', world: 'World 3 · Patterns' },
  { number: 8, title: 'Lists and dictionaries', world: 'World 3 · Patterns' },
  { number: 9, title: 'Functions', world: 'World 4 · Functions' },
]

export function StudentHomePage() {
  const { user: authUser } = useAuth()
  const [data, setData] = useState<Dashboard | null>(null)

  useEffect(() => {
    let alive = true
    fetch('/api/student/dashboard', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => { if (alive && d) setData(d) })
      .catch(() => {})
    return () => { alive = false }
  }, [])

  const user = data?.user || authUser
  const xp = user?.xp ?? 0
  const level = user?.level ?? 1
  const streak = user?.streak ?? 0
  const dailyXp = user?.dailyXp ?? 0
  const dailyGoal = user?.dailyGoal ?? 150
  const progressByLesson = new Map((data?.progress || []).map((p) => [p.lessonNumber, p]))
  const completed = new Set((data?.progress || []).filter((p) => p.completed).map((p) => p.lessonNumber))
  const nextLesson = LESSONS.find((l) => !completed.has(l.number)) || LESSONS[LESSONS.length - 1]

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-xl flex flex-col gap-section">
      <section className="rounded-xl bg-violet-soft border-2 border-ink p-gutter-lg flex flex-col lg:flex-row gap-gutter-lg items-center justify-between">
        <div className="flex flex-col gap-gutter-sm flex-1">
          <YutaCard
            mood="teaching"
            title={`Hey ${user?.displayName || 'Student'}!`}
            message="Ready to write your first real Python? Start with the next lesson and I'll guide you one step at a time."
            className="border-0 bg-light-surface-container-lowest"
          />
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="pill bg-yellow-soft text-on-yellow-soft border-2 border-yellow">
              <Icon name="bolt" className="text-yellow-deep" filled /> <span className="tabular-nums">{xp.toLocaleString()} XP</span>
            </span>
            <span className="pill bg-white text-ink border-2 border-ink">Level {level}</span>
            <span className="pill bg-coral-soft text-on-coral-soft border-2 border-coral">
              <Icon name="local_fire_department" className="text-coral-deep" filled /> <span className="tabular-nums">{streak} Day Streak</span>
            </span>
          </div>
          <div className="flex flex-col gap-1 max-w-md">
            <div className="flex items-center justify-between font-label text-label-md text-ink">
              <span>Daily Goal: {dailyXp} / {dailyGoal} XP</span>
              <span className="tabular-nums">{Math.min(100, Math.round((dailyXp / dailyGoal) * 100))}%</span>
            </div>
            <div className="h-3 rounded-full bg-cream border-2 border-cream-border overflow-hidden">
              <div className="h-full bg-mint rounded-full" style={{ width: `${Math.min(100, (dailyXp / dailyGoal) * 100)}%` }} />
            </div>
          </div>
        </div>

        <div className="card-surface p-gutter-lg w-full lg:w-80 flex flex-col gap-gutter-sm">
          <span className="pill bg-violet-soft text-on-violet-soft border-2 border-violet self-start">Up Next · Lesson {nextLesson.number}</span>
          <h2 className="font-display text-headline-sm text-ink">{nextLesson.title}</h2>
          <p className="font-body text-body-md text-ink-muted">Follow the five steps, run your code, and ask Yuta for a hint whenever you need one.</p>
          <span className="font-label text-label-sm text-violet-deep">+50 XP</span>
          <Link to={`/learn/${nextLesson.number}`}><Button icon="play_arrow" className="w-full">Continue</Button></Link>
        </div>
      </section>

      <section className="flex flex-col gap-gutter-lg">
        <div className="flex flex-wrap items-end justify-between gap-gutter-sm">
          <div>
            <h2 className="font-display text-headline-lg-mobile lg:text-headline-lg text-ink">Python Adventure Map</h2>
            <p className="font-body text-body-lg text-ink-muted">Ten lessons from your first print() to searching and sorting — lessons 1–9 are open now, and lesson 10 is coming soon.</p>
          </div>
          <span className="pill bg-mint-soft text-on-mint-soft border-2 border-mint">
            <Icon name="check_circle" filled /> {completed.size} / 9 lessons complete
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-gutter-md">
          {LESSONS.map((lesson) => {
            const isCompleted = completed.has(lesson.number)
            const stepsDone = progressByLesson.get(lesson.number)?.completedSteps ?? 0
            return (
              <article key={lesson.number} className="card-interactive p-gutter-md flex flex-col gap-gutter-sm">
                <div className="flex items-center justify-between">
                  <span className="pill bg-cream-dim text-ink border-2 border-cream-border">Lesson {lesson.number}</span>
                  <Icon
                    name={isCompleted ? 'check_circle' : 'star'}
                    className={`text-title-lg ${isCompleted ? 'text-mint-deep' : 'text-yellow-deep'}`}
                    filled
                  />
                </div>
                <p className="font-label text-label-sm text-ink-muted">{lesson.world}</p>
                <h3 className="font-display text-headline-sm text-ink flex-1">{lesson.title}</h3>
                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between font-label text-label-sm text-ink-muted">
                    <span>{stepsDone} / 5 steps</span>
                    {isCompleted && <span className="text-mint-deep">Done</span>}
                  </div>
                  <div className="h-2.5 rounded-full bg-cream border border-cream-border overflow-hidden">
                    <div className="h-full bg-mint" style={{ width: `${(stepsDone / 5) * 100}%` }} />
                  </div>
                </div>
                <Link to={`/learn/${lesson.number}`}>
                  <Button variant={isCompleted ? 'white' : 'violet'} icon="arrow_forward" className="w-full">
                    {isCompleted ? 'Practice again' : stepsDone ? 'Continue' : 'Start Lesson'}
                  </Button>
                </Link>
              </article>
            )
          })}
        </div>
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg">
        <ModeTile icon="menu_book" accent="violet" title="Learn" description="Step through bite-sized Python concepts with runnable examples and instant hints from Yuta." to="/learn" cta="Open Lessons" />
        <ModeTile icon="sports_esports" accent="mint" title="Play" description="Solve Robot Maze levels to earn stars and unlock more games." to="/play" cta="Open Games" />
        <ModeTile icon="swords" accent="coral" title="Battle" description="Join your class's live quiz with a 6-digit PIN — answer fast, climb the scoreboard and earn bonus XP." to="/battle/join" cta="Join a Battle" />
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
        <article className="card-surface p-gutter-lg flex flex-col gap-gutter-sm">
          <h3 className="font-display text-headline-md text-ink">Assigned work</h3>
          {data?.assignments.length ? (
            <ul className="flex flex-col gap-2">
              {data.assignments.map((a) => {
                const to = a.kind === 'lesson' ? `/learn/${a.targetNumber}` : `/games/${a.game || 'robot-maze'}/${a.targetNumber}`
                return (
                  <li key={a.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-cream border-2 border-cream-border px-gutter-sm py-2">
                    <Link to={to} className="font-body text-body-md text-ink hover:text-violet-deep hover:underline">
                      <Icon name={a.kind === 'lesson' ? 'menu_book' : 'sports_esports'} className="text-title-md text-violet-deep mr-1.5" filled />
                      {a.label}
                      <span className="text-ink-muted"> · {a.className}</span>
                    </Link>
                    {a.dueDate && (
                      <span className="pill bg-yellow-soft text-on-yellow-soft border-2 border-yellow">
                        <Icon name="event" className="text-label-md text-yellow-deep" /> Due {formatDate(a.dueDate)}
                      </span>
                    )}
                  </li>
                )
              })}
            </ul>
          ) : <p className="font-body text-body-sm text-ink-subtle">No assignments yet.</p>}
        </article>

        <article className="card-surface p-gutter-lg flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between">
            <h3 className="font-display text-headline-md text-ink">Class leaderboard</h3>
            <Icon name="trophy" className="text-title-lg text-yellow-deep" filled />
          </div>
          {data?.leaderboard.length ? (
            <ol className="flex flex-col gap-1">
              {data.leaderboard.map((l) => (
                <li key={l.rank} className="flex items-center justify-between rounded-md bg-cream px-gutter-sm py-2 font-body text-body-md">
                  <span className="text-ink"><strong className="tabular-nums mr-2">#{l.rank}</strong>{l.displayName}</span>
                  <span className="tabular-nums text-ink-muted">{l.xp} XP</span>
                </li>
              ))}
            </ol>
          ) : <p className="font-body text-body-sm text-ink-subtle">No class leaderboard available yet.</p>}
        </article>
      </section>
    </main>
  )
}

function ModeTile({ icon, accent, title, description, to, cta, badge }: {
  icon: string
  accent: 'violet' | 'mint' | 'coral'
  title: string
  description: string
  to?: string
  cta?: string
  badge?: string
}) {
  const a = {
    violet: { iconBg: 'bg-violet-soft', iconColor: 'text-violet-deep', button: 'violet' as const },
    mint: { iconBg: 'bg-mint-soft', iconColor: 'text-mint-deep', button: 'mint' as const },
    coral: { iconBg: 'bg-coral-soft', iconColor: 'text-coral-deep', button: 'coral' as const },
  }[accent]
  return (
    <article className="card-surface p-gutter-lg flex flex-col gap-gutter-sm">
      <span className={`w-12 h-12 rounded-md ${a.iconBg} flex items-center justify-center`}>
        <Icon name={icon} className={`text-title-lg ${a.iconColor}`} filled />
      </span>
      <h3 className="font-display text-headline-md text-ink">{title}</h3>
      <p className="font-body text-body-md text-ink-muted flex-1">{description}</p>
      {badge
        ? <span className="pill bg-cream-dim text-ink-muted border-2 border-cream-border self-start">{badge}</span>
        : to && cta && <Link to={to}><Button variant={a.button} icon="arrow_forward" className="w-full">{cta}</Button></Link>}
    </article>
  )
}
