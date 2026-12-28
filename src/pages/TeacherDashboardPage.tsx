import { useCallback, useEffect, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { Link } from 'react-router-dom'
import { masteryBand } from '../../shared/rewards.js'
import { GAMES_PATH_1 } from '../../shared/games.js'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { formatDate, formatDateTime, pct, timeAgo } from '../lib/format'

type Student = { id: number; username: string; displayName: string; xp: number; streak: number }
type Klass = { id: number; name: string; joinCode: string; leaderboardEnabled: boolean; students: Student[] }
type Credential = { username: string; displayName: string; password: string }

type Concept = { key: string; kind: 'lesson' | 'game'; label: string; short: string; icon: string }
type OverviewRow = {
  id: number
  username: string
  displayName: string
  xp: number
  level: number
  streak: number
  stepsDone: number
  lessonsCompleted: number
  mastery: number
  hintsUsed: number
  attempts: number
  lastActivity: string | null
  active: boolean
  cells: Record<string, number>
}
type Alert = { studentId: number; displayName: string; recentFailures: number; lastActivity: string | null; reason: string }
type CommonError = { lessonNumber: number; lessonTitle: string; stepIndex: number; stepTitle: string; failures: number; students: number; failRate: number }
type MissedQuestion = { battleId: number; battleTitle: string; questionNumber: number; prompt: string; type: string; answered: number; correct: number; correctRate: number }
type Assignment = { id: number; classId: number; kind: 'lesson' | 'game'; game: string | null; targetNumber: number; label: string; dueDate: string | null; createdAt: string }
type BattleRow = { id: number; title: string; status: string; playerCount: number; questionCount: number; createdAt: string | number; endedAt: string | number | null }
type Overview = {
  class: { id: number; name: string; joinCode: string; leaderboardEnabled: boolean }
  summary: { totalStudents: number; activeStudents: number; completionPct: number; averageMastery: number; averageStars: number; lessonsAvailable: number; strugglingStudents: number }
  alerts: Alert[]
  concepts: Concept[]
  rows: OverviewRow[]
  commonErrors: CommonError[]
  mostMissed: MissedQuestion[]
  assignments: Assignment[]
  battles: BattleRow[]
}

type Detail = {
  student: { id: number; username: string; displayName: string; xp: number; level: number; streak: number }
  mastery: Array<{ lessonNumber: number; title: string; stepsDone: number; stepsTotal: number; completed: boolean; attempts: number; passed: number; hintsUsed: number; mastery: number }>
  totals: { attempts: number; passed: number; hintsUsed: number }
  attempts: Array<{ lessonNumber: number; lessonTitle: string; stepIndex: number; passed: boolean; hintsUsed: number; createdAt: string }>
  games: Array<{ game: string; gameTitle: string; levelNumber: number; stars: number; hintsUsed: number; completedAt: string }>
  badges: Array<{ id: string; name: string; icon: string; tone: string; earned: boolean }>
}

type Report = {
  battle: { id: number; title: string; topic: string; status: string; className: string; createdAt: number; startedAt: number | null; endedAt: number | null; questionCount: number; playerCount: number; xpBonus: number }
  questions: Array<{ number: number; type: string; prompt: string; codeSnippet: string; options: string[]; correctIndex: number; tip: string; reached: boolean; skipped: boolean; answered: number; correct: number; accuracy: number | null; optionCounts: number[] }>
  players: Array<{ rank: number; playerId: number; nickname: string; studentName: string | null; guest: boolean; score: number; correctCount: number; answersCount: number; xpAwarded: number }>
  hardest: { number: number; prompt: string; accuracy: number | null } | null
  averageScore: number
  totalCorrect: number
  totalAnswers: number
}

const LESSON_TARGETS = [
  { number: 1, title: 'Print and sequence' },
  { number: 2, title: 'Variables' },
  { number: 3, title: 'Input and data types' },
  { number: 4, title: 'Operators and conditions' },
]
const GAME_TARGETS = GAMES_PATH_1.filter((g) => g.available).map((g) => ({ id: g.id, title: g.title }))

const TONE_PANEL: Record<string, string> = {
  violet: 'bg-violet-soft border-violet text-on-violet-soft',
  mint: 'bg-mint-soft border-mint text-on-mint-soft',
  yellow: 'bg-yellow-soft border-yellow text-on-yellow-soft',
  coral: 'bg-coral-soft border-coral text-on-coral-soft',
}
const TONE_ICON: Record<string, string> = {
  violet: 'text-violet-deep',
  mint: 'text-mint-deep',
  yellow: 'text-yellow-deep',
  coral: 'text-coral-deep',
}
const TONE_BAR: Record<string, string> = {
  violet: 'bg-violet',
  mint: 'bg-mint',
  yellow: 'bg-yellow',
  coral: 'bg-coral',
  neutral: 'bg-cream-border',
}

const BATTLE_STATUS: Record<string, { label: string; tone: string; icon: string }> = {
  lobby: { label: 'Lobby open', tone: 'yellow', icon: 'meeting_room' },
  question: { label: 'Live', tone: 'coral', icon: 'sensors' },
  reveal: { label: 'Reveal', tone: 'violet', icon: 'visibility' },
  ended: { label: 'Ended', tone: 'mint', icon: 'flag' },
}

const TABS = [
  { id: 'overview', label: 'Overview', icon: 'insights' },
  { id: 'students', label: 'Students', icon: 'groups' },
  { id: 'assignments', label: 'Assignments', icon: 'assignment' },
  { id: 'reports', label: 'Battle reports', icon: 'swords' },
  { id: 'classes', label: 'Classes & accounts', icon: 'school' },
] as const

type TabId = (typeof TABS)[number]['id']

function bandClass(value: number) {
  const band = masteryBand(value)
  return { band, panel: TONE_PANEL[band.tone] || 'bg-cream-dim border-cream-border text-ink-muted', bar: TONE_BAR[band.tone] || TONE_BAR.neutral }
}

export function TeacherDashboardPage() {
  const [classes, setClasses] = useState<Klass[]>([])
  const [selectedClassId, setSelectedClassId] = useState<number | null>(null)
  const [tab, setTab] = useState<TabId>('overview')
  const [overview, setOverview] = useState<Overview | null>(null)
  const [overviewBusy, setOverviewBusy] = useState(false)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [credentials, setCredentials] = useState<Credential[]>([])

  const [className, setClassName] = useState('')
  const [newStudent, setNewStudent] = useState({ username: '', displayName: '' })
  const [bulkText, setBulkText] = useState('')
  const [showBulk, setShowBulk] = useState(false)

  const [detailId, setDetailId] = useState<number | null>(null)
  const [studentFilter, setStudentFilter] = useState('')

  const [assignForm, setAssignForm] = useState({ kind: 'lesson', game: 'robot-maze', targetNumber: 1, dueDate: '' })
  const [assignBusy, setAssignBusy] = useState(false)

  const [reportId, setReportId] = useState<number | null>(null)
  const [report, setReport] = useState<Report | null>(null)
  const [reportBusy, setReportBusy] = useState(false)
  const [reportError, setReportError] = useState('')

  const loadClasses = useCallback(async () => {
    const res = await fetch('/api/teacher/classes', { credentials: 'include' })
    if (!res.ok) return
    const data = await res.json()
    setClasses(data.classes || [])
    setSelectedClassId((prev) => prev ?? data.classes?.[0]?.id ?? null)
  }, [])

  const loadOverview = useCallback(async (classId: number) => {
    setOverviewBusy(true)
    try {
      const res = await fetch(`/api/teacher/classes/${classId}/overview`, { credentials: 'include' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) {
        setError(data.error || 'Could not load the class overview.')
        setOverview(null)
        return
      }
      setOverview(data)
    } catch {
      setError('Could not reach the server. Check your connection and try again.')
    } finally {
      setOverviewBusy(false)
    }
  }, [])

  useEffect(() => { void loadClasses() }, [loadClasses])
  useEffect(() => {
    if (selectedClassId) void loadOverview(selectedClassId)
    else setOverview(null)
  }, [selectedClassId, loadOverview])

  const selected = classes.find((c) => c.id === selectedClassId) || null
  const today = useMemo(() => new Date().toISOString().slice(0, 10), [])

  function flash(message: string) {
    setError('')
    setNotice(message)
  }

  async function refreshAll(classId = selectedClassId) {
    await loadClasses()
    if (classId) await loadOverview(classId)
  }

  async function createClass(event: FormEvent) {
    event.preventDefault()
    setError('')
    setNotice('')
    const res = await fetch('/api/teacher/classes', {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
      body: JSON.stringify({ name: className }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return setError(data.error || 'Could not create the class.')
    setClassName('')
    setSelectedClassId(data.id)
    setDetailId(null)
    setReportId(null)
    setReport(null)
    flash(`Class "${data.name}" created. Join code: ${data.joinCode}`)
    await refreshAll(data.id)
  }

  async function addStudent(event: FormEvent) {
    event.preventDefault()
    if (!selected) return
    setError('')
    setNotice('')
    const res = await fetch(`/api/teacher/classes/${selected.id}/students`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
      body: JSON.stringify(newStudent),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return setError(data.error || 'Could not add the student.')
    setNewStudent({ username: '', displayName: '' })
    setCredentials([data.student])
    flash(`${data.student.displayName || data.student.username} added to ${selected.name}.`)
    await refreshAll()
  }

  async function addBulk() {
    if (!selected) return
    setError('')
    setNotice('')
    const rows = bulkText.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
      const [username, displayName] = line.split(/[,\t]+/).map((s) => s.trim())
      return { username, displayName }
    })
    const res = await fetch(`/api/teacher/classes/${selected.id}/students/bulk`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
      body: JSON.stringify({ students: rows }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok && !data.created?.length) return setError(data.error || 'Could not add those students.')
    setCredentials((data.created || []).map((s: Credential) => ({ username: s.username, displayName: s.displayName, password: s.password })))
    if (data.errors?.length) setError(data.errors.join(' '))
    else flash(`Added ${data.created.length} student${data.created.length === 1 ? '' : 's'} to ${selected.name}.`)
    setBulkText('')
    setShowBulk(false)
    await refreshAll()
  }

  async function resetPassword(studentId: number, displayName: string) {
    setError('')
    const res = await fetch(`/api/teacher/students/${studentId}/reset-password`, {
      method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({}),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return setError(data.error || 'Could not reset the password.')
    setCredentials([{ username: data.username, displayName, password: data.password }])
    flash(`New password created for ${displayName || data.username}. It is shown above only once.`)
  }

  async function toggleLeaderboard(klass: Klass) {
    setError('')
    await fetch(`/api/teacher/classes/${klass.id}/leaderboard`, {
      method: 'PATCH', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
      body: JSON.stringify({ enabled: !klass.leaderboardEnabled }),
    })
    flash(`Class leaderboard ${!klass.leaderboardEnabled ? 'turned on' : 'turned off'} for ${klass.name}.`)
    await refreshAll()
  }

  async function openStudent(id: number) {
    setError('')
    setTab('students')
    setDetailId(id)
  }

  async function createAssignment(event: FormEvent) {
    event.preventDefault()
    if (!selected) return
    setError('')
    setNotice('')
    setAssignBusy(true)
    try {
      const target = Number(assignForm.targetNumber)
      const res = await fetch(`/api/teacher/classes/${selected.id}/assignments`, {
        method: 'POST', headers: { 'Content-Type': 'application/json' }, credentials: 'include',
        body: JSON.stringify({
          kind: assignForm.kind,
          game: assignForm.kind === 'game' ? assignForm.game : undefined,
          targetNumber: target,
          dueDate: assignForm.dueDate || undefined,
        }),
      })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) return setError(data.error || 'Could not create the assignment.')
      flash(`Assigned "${data.assignment.label}" to ${selected.name}. Every student in the class got a notification.`)
      setAssignForm((f) => ({ ...f, dueDate: '' }))
      await loadOverview(selected.id)
    } catch {
      setError('Could not reach the server. Try again.')
    } finally {
      setAssignBusy(false)
    }
  }

  async function removeAssignment(id: number) {
    setError('')
    const res = await fetch(`/api/teacher/assignments/${id}`, { method: 'DELETE', credentials: 'include' })
    if (!res.ok) {
      const data = await res.json().catch(() => ({}))
      return setError(data.error || 'Could not remove the assignment.')
    }
    flash('Assignment removed.')
    if (selectedClassId) await loadOverview(selectedClassId)
  }

  async function viewReport(battleId: number) {
    setReportId(battleId)
    setReport(null)
    setReportError('')
    setReportBusy(true)
    try {
      const res = await fetch(`/api/teacher/battles/${battleId}/report`, { credentials: 'include' })
      const data = await res.json().catch(() => ({}))
      if (!res.ok) setReportError(data.error || 'Could not load the battle report.')
      else setReport(data)
    } catch {
      setReportError('Could not reach the server. Try again.')
    } finally {
      setReportBusy(false)
    }
  }

  const filteredRows = useMemo(() => {
    const rows = overview?.rows || []
    const q = studentFilter.trim().toLowerCase()
    if (!q) return rows
    return rows.filter((r) => r.displayName.toLowerCase().includes(q) || r.username.toLowerCase().includes(q))
  }, [overview, studentFilter])

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <h1 className="font-display text-headline-lg-mobile lg:text-headline-lg text-ink">Teacher dashboard</h1>
          <p className="font-body text-body-lg text-ink-muted">See how your class is doing, spot where students struggle, assign work and download battle results.</p>
        </div>
        <div className="flex flex-wrap gap-gutter-sm">
          <Link to="/teacher/quizzes"><Button icon="quiz">Quiz Builder</Button></Link>
          <Link to="/battle/join" target="_blank" rel="noopener noreferrer"><Button variant="white" icon="phone_iphone">Student join screen</Button></Link>
        </div>
      </div>

      {/* Class switcher */}
      <section className="card-surface p-gutter-md flex flex-col gap-gutter-sm" aria-label="Classes">
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <span className="font-label text-label-md text-ink-muted">Class</span>
          {classes.length ? classes.map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={c.id === selectedClassId}
              onClick={() => { setSelectedClassId(c.id); setDetailId(null); setReportId(null); setReport(null) }}
              className={`px-gutter-md py-2 rounded-md border-2 font-label text-label-md transition-colors duration-state-change ${
                c.id === selectedClassId ? 'bg-violet-soft border-ink text-ink border-b-4' : 'bg-cream border-cream-border text-ink-muted hover:text-ink hover:border-ink'
              }`}
            >
              {c.name} <span className="text-ink-muted">· {c.students.length} students</span>
            </button>
          )) : <span className="font-body text-body-md text-ink-muted">No classes yet — create your first one in the “Classes &amp; accounts” tab.</span>}
        </div>
        {selected && (
          <div className="rounded-md bg-cream border-2 border-cream-border px-gutter-md py-gutter-sm flex flex-wrap items-center gap-x-gutter-lg gap-y-gutter-sm">
            <span className="font-body text-body-md text-ink">Join code for <strong>{selected.name}</strong></span>
            <span className="font-code text-title-lg text-violet-deep tabular-nums tracking-widest">{selected.joinCode}</span>
            <button type="button" onClick={() => toggleLeaderboard(selected)} className="font-label text-label-md text-ink-muted hover:text-ink underline underline-offset-2">
              Class leaderboard: {selected.leaderboardEnabled ? 'On' : 'Off'}
            </button>
          </div>
        )}
      </section>

      {/* Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-gutter-sm border-b-2 border-cream-border pb-gutter-sm">
      <div role="tablist" aria-label="Dashboard sections" className="flex flex-wrap gap-gutter-sm">
        {TABS.map((t) => {
          const active = tab === t.id
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`tab-${t.id}`}
              aria-selected={active}
              aria-controls={`panel-${t.id}`}
              onClick={() => setTab(t.id)}
              className={`px-gutter-md py-2 rounded-md font-label text-label-md inline-flex items-center gap-2 border-2 transition-colors duration-state-change ${
                active ? 'bg-violet text-on-violet border-violet-deep' : 'bg-light-surface-container-lowest text-ink-muted border-cream-border hover:text-ink hover:border-ink'
              }`}
            >
              <Icon name={t.icon} className="text-title-md" filled={active} /> {t.label}
              {t.id === 'reports' && overview?.battles.length ? <span className={`pill !px-2 !py-0.5 border-2 ${active ? 'bg-light-surface-container-lowest text-ink border-ink' : 'bg-cream-dim text-ink-muted border-cream-border'}`}>{overview.battles.length}</span> : null}
            </button>
          )
        })}
      </div>
      <Link
        to="/gallery"
        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-light-surface-container-lowest text-ink border-2 border-cream-border font-label text-label-md hover:border-violet"
      >
        <Icon name="image" className="text-title-md" /> Pixel gallery
      </Link>
      </div>

      {error && <div role="alert" className="rounded-md bg-coral-soft border-2 border-coral text-on-coral-soft p-gutter-sm font-body text-body-md">{error}</div>}
      {notice && <div role="status" className="rounded-md bg-mint-soft border-2 border-mint text-on-mint-soft p-gutter-sm font-body text-body-md">{notice}</div>}

      {credentials.length > 0 && (
        <section className="card-surface p-gutter-lg flex flex-col gap-gutter-sm">
          <div className="flex items-start justify-between gap-gutter-sm">
            <div>
              <h2 className="font-display text-headline-md text-ink">Student credentials</h2>
              <p className="font-body text-body-sm text-ink-muted">Share these with students. Passwords are shown only once — this panel disappears when you leave or reload the page.</p>
            </div>
            <button type="button" onClick={() => setCredentials([])} className="p-1.5 rounded-md text-ink-muted hover:text-ink" aria-label="Hide credentials"><Icon name="close" className="text-title-lg" /></button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left font-body text-body-md">
              <thead><tr className="border-b-2 border-cream-border text-ink-muted"><th className="py-2 pr-3">Username</th><th className="pr-3">Name</th><th>Password</th></tr></thead>
              <tbody>
                {credentials.map((c) => (
                  <tr key={c.username} className="border-b border-cream-border">
                    <td className="py-2 pr-3 font-code">{c.username}</td>
                    <td className="pr-3">{c.displayName || '—'}</td>
                    <td className="font-code text-violet-deep">{c.password}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {!selected ? (
        <section className="card-surface p-gutter-lg flex flex-col gap-gutter-sm">
          <h2 className="font-display text-headline-md text-ink">Create your first class</h2>
          <form onSubmit={createClass} className="flex flex-col sm:flex-row gap-gutter-sm sm:items-end">
            <label className="flex flex-col gap-1 flex-1">
              <span className="font-label text-label-md text-ink">Class name</span>
              <input value={className} onChange={(e) => setClassName(e.target.value)} placeholder="CS 101 · Section B" required className="px-4 py-2.5 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md" />
            </label>
            <Button type="submit" icon="add">Create Class</Button>
          </form>
        </section>
      ) : tab === 'overview' ? (
        <div role="tabpanel" id="panel-overview" aria-labelledby="tab-overview" className="flex flex-col gap-gutter-lg">
          {overviewBusy && !overview ? (
            <p className="font-body text-body-lg text-ink-muted" role="status">Loading class insights…</p>
          ) : overview ? (
            <>
              {/* Summary cards */}
              <section className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-gutter-md" aria-label="Class summary">
                <SummaryCard icon="groups" tone="violet" label="Active this week" value={`${overview.summary.activeStudents} / ${overview.summary.totalStudents}`} hint="Students with an attempt, game clear or battle in the last 7 days." />
                <SummaryCard icon="checklist" tone="mint" label="Average lesson completion" value={`${overview.summary.completionPct}%`} hint={`Across ${overview.summary.lessonsAvailable} lessons available now.`} />
                <SummaryCard icon="insights" tone="yellow" label="Average concept mastery" value={`${overview.summary.averageMastery}%`} hint="Lessons plus playable games, 0–100 per concept." />
                <SummaryCard icon="warning" tone="coral" label="Students needing support" value={String(overview.alerts.length || overview.summary.strugglingStudents)} hint="Repeated failures, a week offline, or steps with many failed tries." />
              </section>

              {/* Alerts */}
              <section className="card-surface p-gutter-lg flex flex-col gap-gutter-sm">
                <div className="flex items-center gap-2">
                  <Icon name="notification_important" className="text-title-lg text-coral-deep" filled />
                  <h2 className="font-display text-headline-md text-ink">Alerts</h2>
                </div>
                <p className="font-body text-body-md text-ink-muted">Repeated failures or a week of inactivity — open a student to see what to reteach.</p>
                {overview.alerts.length ? (
                  <ul className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-sm">
                    {overview.alerts.map((a) => (
                      <li key={a.studentId} className="rounded-md bg-coral-soft border-2 border-coral text-on-coral-soft px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
                        <div>
                          <p className="font-label text-label-md">{a.displayName}</p>
                          <p className="font-body text-body-sm">
                            {a.reason} · Last activity: {a.lastActivity ? timeAgo(a.lastActivity) : 'none yet'}
                          </p>
                        </div>
                        <Button variant="white" icon="person_search" className="!px-3 !py-1.5 !text-label-sm" onClick={() => openStudent(a.studentId)}>View student</Button>
                      </li>
                    ))}
                  </ul>
                ) : <p className="font-body text-body-sm text-ink-subtle">No alerts right now — every student is active and no one is stuck on repeated failures.</p>}
              </section>

              {/* Heatmap */}
              <section className="card-surface p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-end justify-between gap-gutter-sm">
                  <div>
                    <h2 className="font-display text-headline-md text-ink">Concept mastery heatmap</h2>
                    <p className="font-body text-body-md text-ink-muted">Each cell shows a 0–100 mastery score and its band label, so colour is never the only clue.</p>
                  </div>
                  <div className="flex flex-wrap gap-2" aria-label="Heatmap legend">
                    {[
                      { label: 'Strong 80+', panel: TONE_PANEL.mint },
                      { label: 'Developing 55–79', panel: TONE_PANEL.violet },
                      { label: 'Needs practice 30–54', panel: TONE_PANEL.yellow },
                      { label: 'Stuck 1–29', panel: TONE_PANEL.coral },
                      { label: 'No data 0', panel: 'bg-cream-dim border-cream-border text-ink-muted' },
                    ].map((item) => (
                      <span key={item.label} className={`pill border-2 !text-[11px] ${item.panel}`}>{item.label}</span>
                    ))}
                  </div>
                </div>
                {overview.rows.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full border-separate" style={{ borderSpacing: '6px 6px' }}>
                      <caption className="sr-only">Concept mastery by student. Rows are students, columns are lessons and games.</caption>
                      <thead>
                        <tr>
                          <th scope="col" className="text-left font-label text-label-sm text-ink-muted px-2 min-w-[150px]">Student</th>
                          {overview.concepts.map((c) => (
                            <th key={c.key} scope="col" className="font-label text-label-sm text-ink-muted px-1 min-w-[108px] align-bottom" title={c.label}>
                              <span className="flex flex-col items-center gap-1">
                                <Icon name={c.icon} className="text-title-md text-violet-deep" />
                                {c.short}
                              </span>
                            </th>
                          ))}
                        </tr>
                      </thead>
                      <tbody>
                        {overview.rows.map((row) => (
                          <tr key={row.id}>
                            <th scope="row" className="text-left px-2 rounded-md bg-cream border-2 border-cream-border">
                              <button type="button" onClick={() => openStudent(row.id)} className="font-label text-label-md text-ink hover:text-violet-deep hover:underline text-left">
                                {row.displayName}
                              </button>
                              <p className="font-body text-[11px] text-ink-muted font-normal">{row.lessonsCompleted}/{overview.summary.lessonsAvailable} lessons · Lv {row.level}</p>
                            </th>
                            {overview.concepts.map((c) => {
                              const value = row.cells[c.key] ?? 0
                              const { band, panel } = bandClass(value)
                              return (
                                <td key={c.key} className={`rounded-md border-2 text-center px-1 py-2 ${panel}`} title={`${row.displayName} · ${c.label}: ${value}% (${band.label})`}>
                                  <span className="block font-display text-title-md tabular-nums leading-none">{value}</span>
                                  <span className="block font-label text-[10px] mt-1 leading-tight">{band.label}</span>
                                </td>
                              )
                            })}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <p className="font-body text-body-md text-ink-muted">No students in this class yet. Add students in “Classes &amp; accounts” and the heatmap will fill in.</p>}
              </section>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
                {/* Common errors */}
                <section className="card-surface p-gutter-lg flex flex-col gap-gutter-sm">
                  <div>
                    <h2 className="font-display text-headline-md text-ink">Common errors &amp; hardest steps</h2>
                    <p className="font-body text-body-md text-ink-muted">Lesson steps with the most failed attempts across this class.</p>
                  </div>
                  {overview.commonErrors.length ? (
                    <ol className="flex flex-col gap-2">
                      {overview.commonErrors.map((e) => (
                        <li key={`${e.lessonNumber}-${e.stepIndex}`} className="rounded-md bg-cream border-2 border-cream-border px-gutter-sm py-2 flex flex-wrap items-center justify-between gap-2">
                          <div>
                            <p className="font-label text-label-md text-ink">Lesson {e.lessonNumber} · {e.lessonTitle} — {e.stepTitle}</p>
                            <p className="font-body text-body-sm text-ink-muted">Step {e.stepIndex + 1} · {e.failures} failed attempt{e.failures === 1 ? '' : 's'} by {e.students} student{e.students === 1 ? '' : 's'}</p>
                          </div>
                          <span className={`pill border-2 ${e.failRate >= 50 ? TONE_PANEL.coral : e.failRate >= 25 ? TONE_PANEL.yellow : 'bg-cream-dim border-cream-border text-ink-muted'}`}>
                            <span className="tabular-nums">{e.failRate}%</span> failed
                          </span>
                        </li>
                      ))}
                    </ol>
                  ) : <p className="font-body text-body-sm text-ink-subtle">No failed attempts recorded yet.</p>}
                </section>

                {/* Most missed battle questions */}
                <section className="card-surface p-gutter-lg flex flex-col gap-gutter-sm">
                  <div>
                    <h2 className="font-display text-headline-md text-ink">Most missed battle questions</h2>
                    <p className="font-body text-body-md text-ink-muted">Accuracy from your ended live battles, lowest first.</p>
                  </div>
                  {overview.mostMissed.length ? (
                    <ol className="flex flex-col gap-2">
                      {overview.mostMissed.map((m) => (
                        <li key={`${m.battleId}-${m.questionNumber}`} className="rounded-md bg-cream border-2 border-cream-border px-gutter-sm py-2 flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <p className="font-body text-body-md text-ink">{m.prompt.length > 96 ? `${m.prompt.slice(0, 96)}…` : m.prompt}</p>
                            <p className="font-body text-body-sm text-ink-muted">{m.battleTitle} · Q{m.questionNumber} · {m.correct} of {m.answered} correct</p>
                          </div>
                          <span className={`pill border-2 shrink-0 ${m.correctRate < 50 ? TONE_PANEL.coral : m.correctRate < 75 ? TONE_PANEL.yellow : TONE_PANEL.mint}`}>
                            <span className="tabular-nums">{m.correctRate}%</span> correct
                          </span>
                        </li>
                      ))}
                    </ol>
                  ) : <p className="font-body text-body-sm text-ink-subtle">No ended battles with answers yet. Host a battle from the Quiz Builder and its question accuracy will appear here.</p>}
                </section>
              </div>
            </>
          ) : null}
        </div>
      ) : tab === 'students' ? (
        <div role="tabpanel" id="panel-students" aria-labelledby="tab-students" className="flex flex-col gap-gutter-lg">
          {detailId !== null && (
            <StudentDetail
              studentId={detailId}
              onClose={() => setDetailId(null)}
              onResetPassword={(name) => resetPassword(detailId, name)}
            />
          )}
          <section className="card-surface p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-end justify-between gap-gutter-sm">
              <div>
                <h2 className="font-display text-headline-md text-ink">Students in {selected.name}</h2>
                <p className="font-body text-body-md text-ink-muted">Level, streak, mastery and hints used. Select a student for their full detail.</p>
              </div>
              <label className="flex flex-col gap-1">
                <span className="sr-only">Search students</span>
                <input value={studentFilter} onChange={(e) => setStudentFilter(e.target.value)} placeholder="Search by name or username" className="px-4 py-2 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md" />
              </label>
            </div>
            {filteredRows.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left font-body text-body-md">
                  <thead>
                    <tr className="border-b-2 border-cream-border text-ink-muted font-label text-label-sm">
                      <th className="py-2 pr-3">Student</th><th className="pr-3">Level / XP</th><th className="pr-3">Streak</th><th className="pr-3">Lessons done</th><th className="pr-3">Mastery</th><th className="pr-3">Hints used</th><th className="pr-3">Attempts</th><th className="pr-3">Last active</th><th>Detail</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredRows.map((s) => {
                      const { band, panel } = bandClass(s.mastery)
                      return (
                        <tr key={s.id} className="border-b border-cream-border align-middle">
                          <td className="py-2 pr-3">
                            <p className="font-label text-label-md text-ink">{s.displayName}</p>
                            <p className="font-code text-body-sm text-ink-muted">@{s.username}</p>
                          </td>
                          <td className="pr-3 tabular-nums">Lv {s.level} <span className="text-ink-muted">· {s.xp} XP</span></td>
                          <td className="pr-3 tabular-nums">{s.streak} day{s.streak === 1 ? '' : 's'}</td>
                          <td className="pr-3 tabular-nums">{s.lessonsCompleted} / {overview?.summary.lessonsAvailable ?? 4}</td>
                          <td className="pr-3">
                            <span className={`pill border-2 ${panel}`}><span className="tabular-nums">{s.mastery}%</span> · {band.label}</span>
                          </td>
                          <td className="pr-3 tabular-nums">{s.hintsUsed}</td>
                          <td className="pr-3 tabular-nums">{s.attempts}</td>
                          <td className="pr-3 text-ink-muted">{s.lastActivity ? timeAgo(s.lastActivity) : 'Never'}</td>
                          <td>
                            <div className="flex flex-wrap gap-2">
                              <Button variant={detailId === s.id ? 'violet' : 'white'} icon="person_search" className="!px-3 !py-1.5 !text-label-sm" onClick={() => openStudent(s.id)}>View</Button>
                              <Button variant="white" icon="key" className="!px-3 !py-1.5 !text-label-sm" onClick={() => resetPassword(s.id, s.displayName)}>Reset password</Button>
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : <p className="font-body text-body-md text-ink-muted">{overview?.rows.length ? 'No students match that search.' : 'No students yet. Add them in “Classes & accounts”.'}</p>}
          </section>
        </div>
      ) : tab === 'assignments' ? (
        <div role="tabpanel" id="panel-assignments" aria-labelledby="tab-assignments" className="grid grid-cols-1 lg:grid-cols-5 gap-gutter-lg">
          <form onSubmit={createAssignment} className="card-surface p-gutter-lg flex flex-col gap-gutter-md lg:col-span-2 self-start">
            <div>
              <h2 className="font-display text-headline-md text-ink">Assign work</h2>
              <p className="font-body text-body-md text-ink-muted">Assign a lesson or a game level to <strong>{selected.name}</strong> with an optional due date. Students get a notification right away.</p>
            </div>
            <fieldset className="flex flex-col gap-1">
              <legend className="font-label text-label-md text-ink mb-1">What are you assigning?</legend>
              <div className="grid grid-cols-2 gap-gutter-sm">
                {(['lesson', 'game'] as const).map((kind) => (
                  <button
                    key={kind}
                    type="button"
                    aria-pressed={assignForm.kind === kind}
                    onClick={() => setAssignForm((f) => ({ ...f, kind, targetNumber: 1 }))}
                    className={`rounded-md border-2 px-gutter-sm py-2 font-label text-label-md inline-flex items-center justify-center gap-1.5 ${
                      assignForm.kind === kind ? 'bg-violet-soft border-ink text-ink border-b-4' : 'bg-cream border-cream-border text-ink-muted hover:text-ink hover:border-ink'
                    }`}
                  >
                    <Icon name={kind === 'lesson' ? 'menu_book' : 'sports_esports'} className="text-title-md" filled /> {kind === 'lesson' ? 'Lesson' : 'Game level'}
                  </button>
                ))}
              </div>
            </fieldset>
            {assignForm.kind === 'game' && (
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-ink">Game</span>
                <select value={assignForm.game} onChange={(e) => setAssignForm((f) => ({ ...f, game: e.target.value, targetNumber: 1 }))} className="px-4 py-2.5 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md">
                  {GAME_TARGETS.map((g) => <option key={g.id} value={g.id}>{g.title}</option>)}
                </select>
              </label>
            )}
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-ink">{assignForm.kind === 'lesson' ? 'Lesson' : 'Level'}</span>
              <select value={assignForm.targetNumber} onChange={(e) => setAssignForm((f) => ({ ...f, targetNumber: Number(e.target.value) }))} className="px-4 py-2.5 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md">
                {assignForm.kind === 'lesson'
                  ? LESSON_TARGETS.map((l) => <option key={l.number} value={l.number}>Lesson {l.number} · {l.title}</option>)
                  : Array.from({ length: 10 }, (_, i) => i + 1).map((n) => <option key={n} value={n}>Level {n}</option>)}
              </select>
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-ink">Due date <span className="text-ink-muted font-body font-normal">(optional)</span></span>
              <input type="date" min={today} value={assignForm.dueDate} onChange={(e) => setAssignForm((f) => ({ ...f, dueDate: e.target.value }))} className="px-4 py-2.5 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md" />
            </label>
            <Button type="submit" icon="assignment_add" disabled={assignBusy}>{assignBusy ? 'Assigning…' : 'Assign to class'}</Button>
          </form>

          <section className="card-surface p-gutter-lg flex flex-col gap-gutter-md lg:col-span-3">
            <div>
              <h2 className="font-display text-headline-md text-ink">Current assignments</h2>
              <p className="font-body text-body-md text-ink-muted">Assignments for {selected.name}, soonest due date first.</p>
            </div>
            {overview?.assignments.length ? (
              <ul className="flex flex-col gap-2">
                {overview.assignments.map((a) => (
                  <li key={a.id} className="rounded-md bg-cream border-2 border-cream-border px-gutter-md py-gutter-sm flex flex-wrap items-center justify-between gap-gutter-sm">
                    <div className="flex items-center gap-gutter-sm">
                      <span className={`w-10 h-10 rounded-md border-2 flex items-center justify-center ${a.kind === 'lesson' ? TONE_PANEL.violet : TONE_PANEL.mint}`}>
                        <Icon name={a.kind === 'lesson' ? 'menu_book' : 'sports_esports'} className={`text-title-md ${a.kind === 'lesson' ? TONE_ICON.violet : TONE_ICON.mint}`} filled />
                      </span>
                      <div>
                        <p className="font-label text-label-md text-ink">{a.label}</p>
                        <p className="font-body text-body-sm text-ink-muted">{a.dueDate ? `Due ${formatDate(a.dueDate)}` : 'No due date'} · Assigned {formatDate(a.createdAt)}</p>
                      </div>
                    </div>
                    <Button variant="white" icon="delete" className="!px-3 !py-1.5 !text-label-sm" onClick={() => removeAssignment(a.id)}>Remove</Button>
                  </li>
                ))}
              </ul>
            ) : <p className="font-body text-body-md text-ink-muted">Nothing assigned yet. Pick a lesson or game level on the left and students will see it on their home screen.</p>}
          </section>
        </div>
      ) : tab === 'reports' ? (
        <div role="tabpanel" id="panel-reports" aria-labelledby="tab-reports" className="flex flex-col gap-gutter-lg">
          <section className="card-surface p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-end justify-between gap-gutter-sm">
              <div>
                <h2 className="font-display text-headline-md text-ink">Live battles</h2>
                <p className="font-body text-body-md text-ink-muted">Open a battle report to see per-question accuracy and final standings, or download the results as a CSV file.</p>
              </div>
              <Link to="/teacher/quizzes"><Button icon="add" className="!px-4 !py-2 !text-label-md">New battle from Quiz Builder</Button></Link>
            </div>
            {overview?.battles.length ? (
              <div className="overflow-x-auto">
                <table className="w-full text-left font-body text-body-md">
                  <thead>
                    <tr className="border-b-2 border-cream-border text-ink-muted font-label text-label-sm">
                      <th className="py-2 pr-3">Battle</th><th className="pr-3">Status</th><th className="pr-3">Players</th><th className="pr-3">Questions</th><th className="pr-3">Created</th><th>Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {overview.battles.map((b) => {
                      const st = BATTLE_STATUS[b.status] || { label: b.status, tone: 'violet', icon: 'flag' }
                      return (
                        <tr key={b.id} className="border-b border-cream-border align-middle">
                          <td className="py-2 pr-3">
                            <p className="font-label text-label-md text-ink">{b.title}</p>
                            <p className="font-body text-body-sm text-ink-muted">Battle #{b.id}{b.endedAt ? ` · Ended ${formatDateTime(b.endedAt)}` : ''}</p>
                          </td>
                          <td className="pr-3"><span className={`pill border-2 ${TONE_PANEL[st.tone]}`}><Icon name={st.icon} className="text-label-md" filled /> {st.label}</span></td>
                          <td className="pr-3 tabular-nums">{b.playerCount}</td>
                          <td className="pr-3 tabular-nums">{b.questionCount}</td>
                          <td className="pr-3 text-ink-muted">{formatDateTime(b.createdAt)}</td>
                          <td>
                            <div className="flex flex-wrap gap-2">
                              <Button variant={reportId === b.id ? 'violet' : 'white'} icon="summarize" className="!px-3 !py-1.5 !text-label-sm" onClick={() => viewReport(b.id)}>View report</Button>
                              {b.status !== 'ended' && <Link to={`/teacher/battle/${b.id}/host`}><Button variant="white" icon="cast" className="!px-3 !py-1.5 !text-label-sm">Host screen</Button></Link>}
                              {b.status === 'ended' && <a href={`/api/teacher/battles/${b.id}/report.csv`} className="btn-white font-label !px-3 !py-1.5 !text-label-sm" download><Icon name="download" className="text-title-md" /><span>CSV</span></a>}
                            </div>
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            ) : <p className="font-body text-body-md text-ink-muted">No battles yet. Open the Quiz Builder, pick a quiz and choose “Host live battle” — the report will appear here when it ends.</p>}
          </section>

          {reportId !== null && (
            <section className="card-surface p-gutter-lg flex flex-col gap-gutter-md" aria-live="polite">
              {reportBusy ? (
                <p className="font-body text-body-lg text-ink-muted" role="status">Loading battle report…</p>
              ) : reportError ? (
                <div role="alert" className="rounded-md bg-coral-soft border-2 border-coral text-on-coral-soft p-gutter-sm font-body text-body-md">{reportError}</div>
              ) : report ? (
                <>
                  <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
                    <div>
                      <h2 className="font-display text-headline-md text-ink">Report · {report.battle.title}</h2>
                      <p className="font-body text-body-md text-ink-muted">
                        {report.battle.className || 'No class'} · {report.battle.playerCount} player{report.battle.playerCount === 1 ? '' : 's'} · {report.battle.questionCount} questions
                        {report.battle.endedAt ? ` · Ended ${formatDateTime(report.battle.endedAt)}` : ' · Still in progress'}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-gutter-sm">
                      <a href={`/api/teacher/battles/${report.battle.id}/report.csv`} className="btn-violet font-label text-label-md" download><Icon name="download" className="text-title-lg" /><span>Download CSV</span></a>
                      <Button variant="white" icon="close" onClick={() => { setReportId(null); setReport(null) }}>Close report</Button>
                    </div>
                  </div>

                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-gutter-sm">
                    <MiniStat label="Players" value={String(report.battle.playerCount)} />
                    <MiniStat label="Average score" value={report.averageScore.toLocaleString()} />
                    <MiniStat label="Overall accuracy" value={report.totalAnswers ? `${Math.round((report.totalCorrect / report.totalAnswers) * 100)}%` : '—'} />
                    <MiniStat label="Hardest question" value={report.hardest ? `Q${report.hardest.number} · ${report.hardest.accuracy}%` : '—'} />
                  </div>

                  <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter-lg">
                    <div className="flex flex-col gap-gutter-sm">
                      <h3 className="font-display text-headline-sm text-ink">Question accuracy</h3>
                      <ol className="flex flex-col gap-2">
                        {report.questions.map((q) => {
                          const tone = q.accuracy === null ? 'bg-cream-dim border-cream-border text-ink-muted' : q.accuracy < 50 ? TONE_PANEL.coral : q.accuracy < 75 ? TONE_PANEL.yellow : TONE_PANEL.mint
                          return (
                            <li key={q.number} className="rounded-md bg-cream border-2 border-cream-border px-gutter-sm py-2 flex flex-col gap-1.5">
                              <div className="flex items-start justify-between gap-2">
                                <p className="font-label text-label-md text-ink">Q{q.number} · {q.prompt}</p>
                                <span className={`pill border-2 shrink-0 ${tone}`}>
                                  {q.skipped ? 'Skipped' : q.accuracy === null ? (q.reached ? 'No answers' : 'Not reached') : <><span className="tabular-nums">{q.accuracy}%</span> correct</>}
                                </span>
                              </div>
                              <p className="font-body text-body-sm text-ink-muted">{q.correct} of {q.answered} answered correctly · Correct answer: <strong className="text-ink">{String.fromCharCode(65 + q.correctIndex)}. {q.options[q.correctIndex]}</strong></p>
                              {!q.skipped && q.answered > 0 && (
                                <div className="flex flex-wrap gap-1.5" aria-label={`Answer choices for question ${q.number}`}>
                                  {q.options.map((_, i) => (
                                    <span key={i} className={`pill !text-[11px] border-2 ${i === q.correctIndex ? 'bg-mint-soft text-on-mint-soft border-mint' : 'bg-light-surface-container-lowest text-ink-muted border-cream-border'}`}>
                                      {String.fromCharCode(65 + i)}: {q.optionCounts[i]} pick{q.optionCounts[i] === 1 ? '' : 's'}{i === q.correctIndex ? ' · correct' : ''}
                                    </span>
                                  ))}
                                </div>
                              )}
                            </li>
                          )
                        })}
                      </ol>
                    </div>

                    <div className="flex flex-col gap-gutter-sm">
                      <h3 className="font-display text-headline-sm text-ink">Final standings</h3>
                      {report.players.length ? (
                        <div className="overflow-x-auto">
                          <table className="w-full text-left font-body text-body-md">
                            <thead>
                              <tr className="border-b-2 border-cream-border text-ink-muted font-label text-label-sm">
                                <th className="py-2 pr-3">Rank</th><th className="pr-3">Nickname</th><th className="pr-3">Account</th><th className="pr-3">Score</th><th className="pr-3">Correct</th><th>XP</th>
                              </tr>
                            </thead>
                            <tbody>
                              {report.players.map((p) => (
                                <tr key={p.playerId} className="border-b border-cream-border">
                                  <td className="py-2 pr-3 tabular-nums font-label text-label-md text-ink">#{p.rank}</td>
                                  <td className="pr-3 font-label text-label-md text-ink">{p.nickname}</td>
                                  <td className="pr-3 text-ink-muted">{p.guest ? <span className="pill bg-cream-dim text-ink-muted border-2 border-cream-border">Guest</span> : p.studentName || 'Student'}</td>
                                  <td className="pr-3 tabular-nums">{p.score.toLocaleString()}</td>
                                  <td className="pr-3 tabular-nums">{p.correctCount} / {report.battle.questionCount}</td>
                                  <td className="tabular-nums text-mint-deep">{p.guest ? '—' : `+${p.xpAwarded}`}</td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                          <p className="font-body text-body-sm text-ink-muted mt-2">Guests play for fun: their scores never count toward mastery or XP. Signed-in students earn +{report.battle.xpBonus} XP when the battle ends.</p>
                        </div>
                      ) : <p className="font-body text-body-md text-ink-muted">No players joined this battle.</p>}
                    </div>
                  </div>
                </>
              ) : null}
            </section>
          )}
        </div>
      ) : (
        <div role="tabpanel" id="panel-classes" aria-labelledby="tab-classes" className="flex flex-col gap-gutter-lg">
          <section className="grid grid-cols-1 lg:grid-cols-3 gap-gutter-lg">
            <form onSubmit={createClass} className="card-surface p-gutter-lg flex flex-col gap-gutter-sm">
              <h2 className="font-display text-headline-md text-ink">Create a class</h2>
              <p className="font-body text-body-sm text-ink-muted">Every class gets its own join code and leaderboard switch.</p>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-md text-ink">Class name</span>
                <input value={className} onChange={(e) => setClassName(e.target.value)} placeholder="CS 101 · Section B" required className="px-4 py-2.5 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md" />
              </label>
              <Button type="submit" icon="add" className="self-start">Create Class</Button>
            </form>

            <div className="card-surface p-gutter-lg flex flex-col gap-gutter-md lg:col-span-2">
              <div>
                <h2 className="font-display text-headline-md text-ink">Students in {selected.name}</h2>
                <p className="font-body text-body-sm text-ink-muted">{selected.students.length} student{selected.students.length === 1 ? '' : 's'} · join code <span className="font-code text-ink">{selected.joinCode}</span></p>
              </div>
              {selected.students.length ? (
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-2">
                  {selected.students.map((s) => (
                    <li key={s.id} className="flex flex-wrap items-center justify-between gap-2 rounded-md bg-cream border-2 border-cream-border px-gutter-sm py-2">
                      <div>
                        <p className="font-label text-label-md text-ink">{s.displayName}</p>
                        <p className="font-code text-body-sm text-ink-muted">{s.username} · {s.xp} XP · {s.streak} day streak</p>
                      </div>
                      <Button variant="white" className="!px-3 !py-1.5 !text-label-sm" icon="key" onClick={() => resetPassword(s.id, s.displayName)}>Reset password</Button>
                    </li>
                  ))}
                </ul>
              ) : <p className="font-body text-body-md text-ink-muted">No students yet. Add them below or share the join code.</p>}
            </div>
          </section>

          <section className="card-surface p-gutter-lg flex flex-col gap-gutter-md">
            <div>
              <h2 className="font-display text-headline-md text-ink">Add students to {selected.name}</h2>
              <p className="font-body text-body-md text-ink-muted">Create accounts with a username and display name. A one-time password is generated for each student.</p>
            </div>
            <form onSubmit={addStudent} className="flex flex-col sm:flex-row gap-gutter-sm sm:items-end">
              <label className="flex flex-col gap-1 flex-1">
                <span className="font-label text-label-md text-ink">Username</span>
                <input value={newStudent.username} onChange={(e) => setNewStudent((s) => ({ ...s, username: e.target.value }))} placeholder="alexk" required className="px-4 py-2.5 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md" />
              </label>
              <label className="flex flex-col gap-1 flex-1">
                <span className="font-label text-label-md text-ink">Display name</span>
                <input value={newStudent.displayName} onChange={(e) => setNewStudent((s) => ({ ...s, displayName: e.target.value }))} placeholder="Alex Kim" className="px-4 py-2.5 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md" />
              </label>
              <Button type="submit" icon="person_add">Add Student</Button>
            </form>
            <button type="button" onClick={() => setShowBulk((v) => !v)} className="font-label text-label-md text-violet-deep self-start hover:underline">
              {showBulk ? 'Hide bulk add' : 'Add in bulk (one "username, name" per line)'}
            </button>
            {showBulk && (
              <div className="flex flex-col gap-gutter-sm">
                <label className="flex flex-col gap-1">
                  <span className="sr-only">Bulk students, one per line</span>
                  <textarea rows={5} value={bulkText} onChange={(e) => setBulkText(e.target.value)} placeholder={'alexk, Alex Kim\nsamr, Sam Rao'} className="w-full p-gutter-sm rounded-md bg-cream border-2 border-cream-border text-ink font-code text-code-sm" />
                </label>
                <Button variant="mint" icon="upload" onClick={addBulk} className="self-start">Add Bulk Students</Button>
              </div>
            )}
          </section>
        </div>
      )}
    </main>
  )
}

function SummaryCard({ icon, tone, label, value, hint }: { icon: string; tone: 'violet' | 'mint' | 'yellow' | 'coral'; label: string; value: string; hint: string }) {
  return (
    <article className="card-surface p-gutter-md flex flex-col gap-1.5">
      <div className="flex items-center justify-between gap-2">
        <p className="font-label text-label-md text-ink-muted">{label}</p>
        <span className={`w-10 h-10 rounded-md border-2 flex items-center justify-center ${TONE_PANEL[tone]}`}>
          <Icon name={icon} className={`text-title-lg ${TONE_ICON[tone]}`} filled />
        </span>
      </div>
      <p className="font-display text-headline-lg text-ink tabular-nums leading-none">{value}</p>
      <p className="font-body text-body-sm text-ink-muted">{hint}</p>
    </article>
  )
}

function MiniStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-md bg-cream border-2 border-cream-border px-gutter-sm py-2">
      <p className="font-label text-label-sm text-ink-muted">{label}</p>
      <p className="font-display text-headline-sm text-ink tabular-nums">{value}</p>
    </div>
  )
}

function StudentDetail({ studentId, onClose, onResetPassword }: {
  studentId: number
  onClose: () => void
  onResetPassword: (displayName: string) => void
}) {
  const [detail, setDetail] = useState<Detail | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(true)

  useEffect(() => {
    let alive = true
    setDetail(null)
    setError('')
    setBusy(true)
    fetch(`/api/teacher/students/${studentId}/detail`, { credentials: 'include' })
      .then(async (res) => {
        const data = await res.json().catch(() => ({}))
        if (!alive) return
        if (!res.ok) setError(data.error || 'Could not load this student.')
        else setDetail(data)
      })
      .catch(() => { if (alive) setError('Could not reach the server. Try again.') })
      .finally(() => { if (alive) setBusy(false) })
    return () => { alive = false }
  }, [studentId])

  return (
    <section className="card-surface p-gutter-lg flex flex-col gap-gutter-md border-l-[6px] !border-l-violet" aria-label="Student detail">
      {busy ? (
        <p className="font-body text-body-lg text-ink-muted" role="status">Loading student detail…</p>
      ) : error ? (
        <>
          <div role="alert" className="rounded-md bg-coral-soft border-2 border-coral text-on-coral-soft p-gutter-sm font-body text-body-md">{error}</div>
          <div><Button variant="white" icon="close" onClick={onClose}>Close</Button></div>
        </>
      ) : detail ? (
        <>
          <div className="flex flex-wrap items-start justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <img src="/assets/student_avatar.jpg" alt="" className="w-14 h-14 rounded-lg border-2 border-ink object-cover" />
              <div>
                <h2 className="font-display text-headline-md text-ink">{detail.student.displayName}</h2>
                <p className="font-body text-body-sm text-ink-muted">@{detail.student.username} · Level {detail.student.level} · {detail.student.xp} XP · {detail.student.streak} day streak</p>
              </div>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button variant="white" icon="key" className="!px-3 !py-1.5 !text-label-sm" onClick={() => onResetPassword(detail.student.displayName)}>Reset password</Button>
              <Button variant="white" icon="close" className="!px-3 !py-1.5 !text-label-sm" onClick={onClose}>Close</Button>
            </div>
          </div>

          <div className="grid grid-cols-2 md:grid-cols-4 gap-gutter-sm">
            <MiniStat label="Lesson attempts" value={String(detail.totals.attempts)} />
            <MiniStat label="Passed attempts" value={String(detail.totals.passed)} />
            <MiniStat label="Hints used" value={String(detail.totals.hintsUsed)} />
            <MiniStat label="Badges earned" value={`${detail.badges.filter((b) => b.earned).length} / ${detail.badges.length}`} />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
            <div className="flex flex-col gap-gutter-sm">
              <h3 className="font-display text-headline-sm text-ink">Mastery by lesson</h3>
              {detail.mastery.map((m) => {
                const { band, panel, bar } = bandClass(m.mastery)
                return (
                  <div key={m.lessonNumber} className="flex flex-col gap-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <p className="font-label text-label-md text-ink">Lesson {m.lessonNumber} · {m.title}</p>
                      <span className={`pill border-2 ${panel}`}><span className="tabular-nums">{m.mastery}%</span> · {band.label}</span>
                    </div>
                    <div className="h-2.5 rounded-full bg-cream border-2 border-cream-border overflow-hidden">
                      <div className={`h-full rounded-full ${bar}`} style={{ width: pct(m.mastery) }} />
                    </div>
                    <p className="font-body text-body-sm text-ink-muted">
                      {m.stepsDone}/{m.stepsTotal} steps{m.completed ? ' · completed' : ''} · {m.attempts} attempt{m.attempts === 1 ? '' : 's'} ({m.passed} passed) · {m.hintsUsed} hint{m.hintsUsed === 1 ? '' : 's'} used
                    </p>
                  </div>
                )
              })}
              <h3 className="font-display text-headline-sm text-ink mt-2">Game levels cleared</h3>
              {detail.games.length ? (
                <ul className="flex flex-wrap gap-2">
                  {detail.games.map((g) => (
                    <li key={`${g.game}-${g.levelNumber}`} className="pill bg-cream border-2 border-cream-border text-ink">
                      <Icon name="sports_esports" className="text-label-md text-mint-deep" filled />
                      {g.gameTitle} L{g.levelNumber} · {g.stars}/3 stars
                    </li>
                  ))}
                </ul>
              ) : <p className="font-body text-body-sm text-ink-subtle">No game levels cleared yet.</p>}
              <div className="flex flex-wrap gap-2 mt-1">
                {detail.badges.map((b) => (
                  <span key={b.id} className={`pill border-2 ${b.earned ? TONE_PANEL[b.tone] || TONE_PANEL.violet : 'bg-cream-dim border-cream-border text-ink-muted'}`}>
                    <Icon name={b.earned ? b.icon : 'lock'} className="text-label-md" filled={b.earned} /> {b.name} {b.earned ? '· earned' : '· locked'}
                  </span>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-gutter-sm">
              <h3 className="font-display text-headline-sm text-ink">Recent attempts</h3>
              {detail.attempts.length ? (
                <div className="overflow-x-auto max-h-96 overflow-y-auto rounded-md border-2 border-cream-border">
                  <table className="w-full text-left font-body text-body-sm">
                    <thead className="sticky top-0 bg-cream">
                      <tr className="border-b-2 border-cream-border text-ink-muted font-label text-label-sm">
                        <th className="py-2 px-2">When</th><th className="px-2">Lesson / step</th><th className="px-2">Result</th><th className="px-2">Hints</th>
                      </tr>
                    </thead>
                    <tbody>
                      {detail.attempts.map((a, index) => (
                        <tr key={`${a.createdAt}-${index}`} className="border-b border-cream-border">
                          <td className="py-1.5 px-2 text-ink-muted whitespace-nowrap">{formatDateTime(a.createdAt)}</td>
                          <td className="px-2">{a.lessonTitle} · Step {a.stepIndex + 1}</td>
                          <td className="px-2">
                            <span className={`pill !px-2 !py-0.5 border-2 ${a.passed ? TONE_PANEL.mint : TONE_PANEL.coral}`}>{a.passed ? 'Passed' : 'Tried'}</span>
                          </td>
                          <td className="px-2 tabular-nums">{a.hintsUsed}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : <p className="font-body text-body-sm text-ink-subtle">No lesson attempts yet.</p>}
            </div>
          </div>
        </>
      ) : null}
    </section>
  )
}
