import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { formatDateTime } from '../lib/format'

type Teacher = { id: number; email: string | null; display_name: string; approved: number; suspended: number; created_at: string }
type HintReport = { id: number; kind: string; lessonNumber: number; lessonTitle: string; stepIndex: number; stepTitle: string; hintLevel: number; reason: string; createdAt: string }
type ProblemReport = { id: number; kind: string; category: string; message: string; page: string; reporterRole: string; createdAt: string }
type LessonStepContent = { index: number; type: string; title: string; instruction: string; defaultTitle: string; defaultInstruction: string }
type LessonContent = { number: number; title: string; world: string; goal: string; unlocks: string[]; stepCount: number; overridden: boolean; steps: LessonStepContent[] }
type GameContent = { id: string; title: string; concept: string; levels: number; unlockLesson: number | null; route: string; levelList: Array<{ number: number; title: string; defaultTitle: string; difficulty: string | null; mode: string | null; xp: number }> }
type QuizRow = { id: number; title: string; teacherName: string; questionCount: number; updatedAt: string }
type ContentData = { lessons: LessonContent[]; quizzes: QuizRow[]; games: GameContent[]; pendingHintReports: number; pendingProblemReports: number; lessonsAvailable: number; totalLessonsPlanned: number }

const CATEGORY_LABEL: Record<string, string> = {
  hint: 'Hint or explanation',
  nickname: 'Battle nickname',
  bug: 'Broken page or bug',
  other: 'Other',
}

const TABS = [
  { id: 'teachers', label: 'Teachers', icon: 'school' },
  { id: 'reports', label: 'Reports', icon: 'flag' },
  { id: 'content', label: 'Content', icon: 'edit_document' },
] as const

type TabId = (typeof TABS)[number]['id']

export function AdminPage() {
  const [tab, setTab] = useState<TabId>('teachers')
  const [teachers, setTeachers] = useState<Teacher[]>([])
  const [hints, setHints] = useState<HintReport[]>([])
  const [problems, setProblems] = useState<ProblemReport[]>([])
  const [content, setContent] = useState<ContentData | null>(null)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')

  const loadTeachers = useCallback(async () => {
    const res = await fetch('/api/admin/teachers', { credentials: 'include' })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return setError(data.error || 'Could not load teachers.')
    setTeachers(data.teachers || [])
  }, [])

  const loadReports = useCallback(async () => {
    const res = await fetch('/api/admin/reports', { credentials: 'include' })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return setError(data.error || 'Could not load reports.')
    setHints(data.hints || [])
    setProblems(data.problems || [])
  }, [])

  const loadContent = useCallback(async () => {
    const res = await fetch('/api/admin/content', { credentials: 'include' })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return setError(data.error || 'Could not load content.')
    setContent(data)
  }, [])

  useEffect(() => {
    void loadTeachers()
    void loadReports()
    void loadContent()
  }, [loadTeachers, loadReports, loadContent])

  const pendingCount = hints.length + problems.length

  async function actTeacher(id: number, action: 'approve' | 'suspend') {
    setError('')
    setNotice('')
    const res = await fetch(`/api/admin/teachers/${id}/${action}`, { method: 'POST', credentials: 'include' })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return setError(data.error || 'Action failed.')
    const teacher = teachers.find((t) => t.id === id)
    setNotice(`${teacher?.display_name || 'Teacher'} ${action === 'approve' ? 'approved' : 'suspended'}.`)
    await loadTeachers()
  }

  async function dismissHint(id: number) {
    setError('')
    const res = await fetch(`/api/admin/reports/hints/${id}`, { method: 'DELETE', credentials: 'include' })
    if (!res.ok) return setError('Could not dismiss that report.')
    setNotice('Hint report reviewed and dismissed.')
    await Promise.all([loadReports(), loadContent()])
  }

  async function dismissProblem(id: number) {
    setError('')
    const res = await fetch(`/api/admin/reports/problems/${id}`, { method: 'DELETE', credentials: 'include' })
    if (!res.ok) return setError('Could not dismiss that report.')
    setNotice('Report reviewed and dismissed.')
    await Promise.all([loadReports(), loadContent()])
  }

  async function publishLesson(number: number, payload: { title: string; goal: string; steps: Array<{ title: string; instruction: string }> }): Promise<string | null> {
    const res = await fetch(`/api/admin/content/lessons/${number}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify(payload),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return data.error || 'Could not publish the lesson.'
    setNotice(`Lesson ${number} published. Students now see the updated text.`)
    await loadContent()
    return null
  }

  async function restoreLesson(number: number): Promise<string | null> {
    const res = await fetch(`/api/admin/content/lessons/${number}`, { method: 'DELETE', credentials: 'include' })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return data.error || 'Could not restore the original lesson.'
    setNotice(`Lesson ${number} restored to its original text.`)
    await loadContent()
    return null
  }

  async function saveLevelTitle(gameId: string, levelNumber: number, title: string): Promise<string | null> {
    const res = await fetch(`/api/admin/content/games/${gameId}/levels/${levelNumber}`, {
      method: 'PUT', headers: { 'Content-Type': 'application/json' }, credentials: 'include', body: JSON.stringify({ title }),
    })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return data.error || 'Could not save the level title.'
    setNotice(`Level title published for ${gameId === 'robot-maze' ? 'Robot Maze' : 'Farm Bot'} · Level ${levelNumber}.`)
    await loadContent()
    return null
  }

  async function restoreLevelTitle(gameId: string, levelNumber: number): Promise<string | null> {
    const res = await fetch(`/api/admin/content/games/${gameId}/levels/${levelNumber}`, { method: 'DELETE', credentials: 'include' })
    const data = await res.json().catch(() => ({}))
    if (!res.ok) return data.error || 'Could not restore the original level title.'
    setNotice(`Level ${levelNumber} title restored.`)
    await loadContent()
    return null
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
      <div>
        <h1 className="font-display text-headline-lg-mobile lg:text-headline-lg text-ink">Admin</h1>
        <p className="font-body text-body-lg text-ink-muted">Approve teachers, review reported hints and nicknames, and update lesson text or game level titles before publishing.</p>
      </div>

      <div role="tablist" aria-label="Admin sections" className="flex flex-wrap gap-gutter-sm border-b-2 border-cream-border pb-gutter-sm">
        {TABS.map((t) => {
          const active = tab === t.id
          const count = t.id === 'reports' ? pendingCount : t.id === 'teachers' ? teachers.filter((x) => !x.approved && !x.suspended).length : 0
          return (
            <button
              key={t.id}
              type="button"
              role="tab"
              id={`admin-tab-${t.id}`}
              aria-selected={active}
              aria-controls={`admin-panel-${t.id}`}
              onClick={() => { setTab(t.id); setNotice(''); setError('') }}
              className={`px-gutter-md py-2 rounded-md font-label text-label-md inline-flex items-center gap-2 border-2 transition-colors duration-state-change ${
                active ? 'bg-violet text-on-violet border-violet-deep' : 'bg-light-surface-container-lowest text-ink-muted border-cream-border hover:text-ink hover:border-ink'
              }`}
            >
              <Icon name={t.icon} className="text-title-md" filled={active} /> {t.label}
              {count > 0 && <span className={`pill !px-2 !py-0.5 border-2 ${active ? 'bg-light-surface-container-lowest text-ink border-ink' : 'bg-coral-soft text-on-coral-soft border-coral'}`}>{count}</span>}
            </button>
          )
        })}
      </div>

      {error && <div role="alert" className="rounded-md bg-coral-soft border-2 border-coral text-on-coral-soft p-gutter-sm font-body text-body-md">{error}</div>}
      {notice && <div role="status" className="rounded-md bg-mint-soft border-2 border-mint text-on-mint-soft p-gutter-sm font-body text-body-md">{notice}</div>}

      {tab === 'teachers' && (
        <div role="tabpanel" id="admin-panel-teachers" aria-labelledby="admin-tab-teachers" className="flex flex-col gap-gutter-lg">
          <section className="card-surface p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex flex-wrap items-end justify-between gap-2">
              <div>
                <h2 className="font-display text-headline-md text-ink">Teacher accounts</h2>
                <p className="font-body text-body-md text-ink-muted">New teacher sign-ups wait here until you approve them. Suspending an account blocks sign-in immediately.</p>
              </div>
              <span className="pill bg-cream-dim text-ink border-2 border-cream-border">{teachers.length} teacher{teachers.length === 1 ? '' : 's'}</span>
            </div>
            {teachers.length ? (
              <ul className="flex flex-col gap-2">
                {teachers.map((t) => (
                  <li key={t.id} className="flex flex-wrap items-center justify-between gap-gutter-sm rounded-md bg-cream border-2 border-cream-border px-gutter-md py-gutter-sm">
                    <div>
                      <p className="font-label text-label-md text-ink">{t.display_name}</p>
                      <p className="font-body text-body-sm text-ink-muted">{t.email} · Requested {formatDateTime(t.created_at)}</p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`pill ${t.suspended ? 'bg-coral-soft text-on-coral-soft border-2 border-coral' : t.approved ? 'bg-mint-soft text-on-mint-soft border-2 border-mint' : 'bg-yellow-soft text-on-yellow-soft border-2 border-yellow'}`}>
                        <Icon name={t.suspended ? 'block' : t.approved ? 'check_circle' : 'schedule'} filled />
                        {t.suspended ? 'Suspended' : t.approved ? 'Approved' : 'Pending approval'}
                      </span>
                      {!t.approved && !t.suspended && <Button variant="mint" className="!px-3 !py-1.5 !text-label-sm" icon="check" onClick={() => actTeacher(t.id, 'approve')}>Approve</Button>}
                      {t.suspended && <Button variant="mint" className="!px-3 !py-1.5 !text-label-sm" icon="undo" onClick={() => actTeacher(t.id, 'approve')}>Restore access</Button>}
                      {!t.suspended && <Button variant="white" className="!px-3 !py-1.5 !text-label-sm" icon="block" onClick={() => actTeacher(t.id, 'suspend')}>Suspend</Button>}
                    </div>
                  </li>
                ))}
              </ul>
            ) : <p className="font-body text-body-md text-ink-muted">No teacher accounts yet.</p>}
          </section>
        </div>
      )}

      {tab === 'reports' && (
        <div role="tabpanel" id="admin-panel-reports" aria-labelledby="admin-tab-reports" className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
          <section className="card-surface p-gutter-lg flex flex-col gap-gutter-sm">
            <div>
              <h2 className="font-display text-headline-md text-ink">Reported hints &amp; explanations</h2>
              <p className="font-body text-body-md text-ink-muted">Sent from lesson hints and the Help page. Reports never include a student name or username.</p>
            </div>
            {hints.length ? (
              <ul className="flex flex-col gap-2">
                {hints.map((h) => (
                  <li key={h.id} className="rounded-md bg-cream border-2 border-cream-border px-gutter-md py-gutter-sm flex items-start justify-between gap-gutter-sm">
                    <div className="flex flex-col gap-0.5">
                      <p className="font-label text-label-md text-ink">Lesson {h.lessonNumber} · {h.lessonTitle} — {h.stepTitle}</p>
                      <p className="font-body text-body-md text-ink">{h.reason}</p>
                      <p className="font-body text-body-sm text-ink-muted">Hint {h.hintLevel + 1} · Step {h.stepIndex + 1} · {formatDateTime(h.createdAt)}</p>
                    </div>
                    <Button variant="white" icon="done" className="!px-3 !py-1.5 !text-label-sm shrink-0" onClick={() => dismissHint(h.id)}>Dismiss</Button>
                  </li>
                ))}
              </ul>
            ) : <p className="font-body text-body-sm text-ink-subtle">No reported hints waiting for review.</p>}
          </section>

          <section className="card-surface p-gutter-lg flex flex-col gap-gutter-sm">
            <div>
              <h2 className="font-display text-headline-md text-ink">Problem reports &amp; battle nicknames</h2>
              <p className="font-body text-body-md text-ink-muted">Sent from the Help page. Admins see the kind of reporter (student, teacher or guest) but not their name.</p>
            </div>
            {problems.length ? (
              <ul className="flex flex-col gap-2">
                {problems.map((p) => (
                  <li key={p.id} className="rounded-md bg-cream border-2 border-cream-border px-gutter-md py-gutter-sm flex items-start justify-between gap-gutter-sm">
                    <div className="flex flex-col gap-0.5">
                      <p className="font-label text-label-md text-ink inline-flex items-center gap-1.5">
                        <Icon name={p.category === 'nickname' ? 'badge' : p.category === 'bug' ? 'bug_report' : 'flag'} className="text-title-md text-coral-deep" filled />
                        {CATEGORY_LABEL[p.category] || p.category}
                      </p>
                      <p className="font-body text-body-md text-ink">{p.message}</p>
                      <p className="font-body text-body-sm text-ink-muted">Reported from {p.page || 'unknown page'} · by {p.reporterRole} · {formatDateTime(p.createdAt)}</p>
                    </div>
                    <Button variant="white" icon="done" className="!px-3 !py-1.5 !text-label-sm shrink-0" onClick={() => dismissProblem(p.id)}>Dismiss</Button>
                  </li>
                ))}
              </ul>
            ) : <div className="flex flex-col gap-2">
              <p className="font-body text-body-sm text-ink-subtle">No problem reports waiting for review.</p>
              <Link to="/teacher" className="font-label text-label-md text-violet-deep hover:underline self-start">Open battle reports in the teacher dashboard →</Link>
            </div>}
          </section>
        </div>
      )}

      {tab === 'content' && (
        <div role="tabpanel" id="admin-panel-content" aria-labelledby="admin-tab-content" className="flex flex-col gap-gutter-lg">
          {!content ? (
            <p className="font-body text-body-lg text-ink-muted" role="status">Loading content…</p>
          ) : (
            <>
              <section className="card-surface p-gutter-lg flex flex-col gap-gutter-sm">
                <h2 className="font-display text-headline-md text-ink">Lessons</h2>
                <p className="font-body text-body-md text-ink-muted">
                  Edit the words students read, preview the draft exactly as a student would see it, then publish. Lesson tests, starter code and hints stay code-defined for this phase.
                </p>
                <LessonAdmin
                  lessons={content.lessons}
                  lessonsAvailable={content.lessonsAvailable}
                  totalLessonsPlanned={content.totalLessonsPlanned}
                  onPublish={publishLesson}
                  onRestore={restoreLesson}
                />
              </section>

              <section className="card-surface p-gutter-lg flex flex-col gap-gutter-md">
                <div>
                  <h2 className="font-display text-headline-md text-ink">Game level titles</h2>
                  <p className="font-body text-body-md text-ink-muted">Robot Maze and Farm Bot levels use code-defined puzzle layouts; you can revise the level titles students see. Open a level in a new tab to preview the game.</p>
                </div>
                {content.games.map((g) => (
                  <GameAdmin key={g.id} game={g} onSave={saveLevelTitle} onRestore={restoreLevelTitle} />
                ))}
              </section>

              <section className="card-surface p-gutter-lg flex flex-col gap-gutter-md">
                <div className="flex flex-wrap items-end justify-between gap-gutter-sm">
                  <div>
                    <h2 className="font-display text-headline-md text-ink">Quiz question banks</h2>
                    <p className="font-body text-body-md text-ink-muted">Quizzes are stored in the database. Open any quiz in the Quiz Builder to edit its questions, reorder them and preview before hosting.</p>
                  </div>
                  <Link to="/teacher/quizzes"><Button icon="quiz">Open Quiz Builder</Button></Link>
                </div>
                {content.quizzes.length ? (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left font-body text-body-md">
                      <thead>
                        <tr className="border-b-2 border-cream-border text-ink-muted font-label text-label-sm">
                          <th className="py-2 pr-3">Quiz</th><th className="pr-3">Teacher</th><th className="pr-3">Questions</th><th className="pr-3">Last updated</th><th>Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {content.quizzes.map((q) => (
                          <tr key={q.id} className="border-b border-cream-border">
                            <td className="py-2 pr-3 font-label text-label-md text-ink">{q.title}</td>
                            <td className="pr-3 text-ink-muted">{q.teacherName}</td>
                            <td className="pr-3 tabular-nums">{q.questionCount}</td>
                            <td className="pr-3 text-ink-muted">{formatDateTime(q.updatedAt)}</td>
                            <td>
                              <Link to={`/teacher/quizzes/${q.id}`} className="btn-white font-label !px-3 !py-1.5 !text-label-sm">
                                <Icon name="edit" className="text-title-md" /><span>Edit questions</span>
                              </Link>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                ) : <p className="font-body text-body-md text-ink-muted">No quizzes have been created yet.</p>}
              </section>
            </>
          )}
        </div>
      )}
    </main>
  )
}

// ---------------------------------------------------------------------------
// Lesson editor with draft preview + publish
// ---------------------------------------------------------------------------

type LessonDraft = { title: string; goal: string; steps: Array<{ title: string; instruction: string }> }
type SaveResult = Promise<string | null>

function draftFromLesson(lesson: LessonContent): LessonDraft {
  return {
    title: lesson.title,
    goal: lesson.goal,
    steps: lesson.steps.map((s) => ({ title: s.title, instruction: s.instruction })),
  }
}

function LessonAdmin({ lessons, lessonsAvailable, totalLessonsPlanned, onPublish, onRestore }: {
  lessons: LessonContent[]
  lessonsAvailable: number
  totalLessonsPlanned: number
  onPublish: (number: number, payload: LessonDraft) => SaveResult
  onRestore: (number: number) => SaveResult
}) {
  const [selectedNumber, setSelectedNumber] = useState(lessons[0]?.number ?? 1)
  const lesson = lessons.find((l) => l.number === selectedNumber) || lessons[0]
  const [draft, setDraft] = useState<LessonDraft>(() => (lessons[0] ? draftFromLesson(lessons[0]) : { title: '', goal: '', steps: [] }))
  const [preview, setPreview] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  // When the selected lesson or its published version changes, reset the draft.
  const publishedKey = useMemo(() => (lesson ? JSON.stringify(draftFromLesson(lesson)) : ''), [lesson])
  useEffect(() => {
    if (lesson) setDraft(draftFromLesson(lesson))
    setPreview(false)
    setError('')
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [publishedKey, selectedNumber])

  if (!lesson) return <p className="font-body text-body-md text-ink-muted">No lessons available.</p>

  const dirty = JSON.stringify(draft) !== publishedKey
  const valid = draft.title.trim().length >= 2 && draft.goal.trim().length >= 5 && draft.steps.every((s) => s.title.trim().length >= 1 && s.instruction.trim().length >= 5)

  async function publish() {
    setBusy(true)
    setError('')
    const result = await onPublish(lesson.number, {
      title: draft.title.trim(),
      goal: draft.goal.trim(),
      steps: draft.steps.map((s) => ({ title: s.title.trim(), instruction: s.instruction.trim() })),
    })
    if (result) setError(result)
    setBusy(false)
  }

  async function restore() {
    setBusy(true)
    setError('')
    const result = await onRestore(lesson.number)
    if (result) setError(result)
    setBusy(false)
  }

  return (
    <div className="flex flex-col gap-gutter-md">
      <div className="flex flex-wrap gap-gutter-sm" role="group" aria-label="Choose a lesson">
        {lessons.map((l) => (
          <button
            key={l.number}
            type="button"
            aria-pressed={l.number === lesson.number}
            onClick={() => setSelectedNumber(l.number)}
            className={`px-gutter-md py-2 rounded-md border-2 font-label text-label-md inline-flex items-center gap-2 ${
              l.number === lesson.number ? 'bg-violet-soft border-ink text-ink border-b-4' : 'bg-cream border-cream-border text-ink-muted hover:text-ink hover:border-ink'
            }`}
          >
            Lesson {l.number} · {l.title}
            {l.overridden && <span className="pill bg-yellow-soft text-on-yellow-soft border-2 border-yellow !px-2 !py-0.5">edited</span>}
          </button>
        ))}
        <span className="self-center font-body text-body-sm text-ink-subtle">Lessons {lessonsAvailable}–{totalLessonsPlanned} unlock in a later phase.</span>
      </div>

      {error && <div role="alert" className="rounded-md bg-coral-soft border-2 border-coral text-on-coral-soft p-gutter-sm font-body text-body-md">{error}</div>}

      <div className="grid grid-cols-1 xl:grid-cols-2 gap-gutter-lg">
        <div className="flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center gap-2">
            <span className="pill bg-cream-dim text-ink border-2 border-cream-border">{lesson.world}</span>
            {lesson.overridden && <span className="pill bg-yellow-soft text-on-yellow-soft border-2 border-yellow"><Icon name="edit" className="text-label-md" /> Published edit</span>}
            {dirty && <span className="pill bg-coral-soft text-on-coral-soft border-2 border-coral"><Icon name="pending" className="text-label-md" /> Unpublished changes</span>}
          </div>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-ink">Lesson title</span>
            <input value={draft.title} maxLength={80} onChange={(e) => setDraft((d) => ({ ...d, title: e.target.value }))} className="px-4 py-2.5 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md" />
          </label>
          <label className="flex flex-col gap-1">
            <span className="font-label text-label-md text-ink">Lesson goal</span>
            <textarea rows={2} value={draft.goal} maxLength={240} onChange={(e) => setDraft((d) => ({ ...d, goal: e.target.value }))} className="w-full px-4 py-2.5 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md" />
          </label>
          {draft.steps.map((step, index) => (
            <fieldset key={index} className="rounded-md bg-cream border-2 border-cream-border p-gutter-md flex flex-col gap-gutter-sm">
              <legend className="font-label text-label-md text-ink px-1">Step {index + 1} · {lesson.steps[index]?.type}</legend>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-ink-muted">Step title</span>
                <input
                  value={step.title}
                  maxLength={80}
                  onChange={(e) => setDraft((d) => ({ ...d, steps: d.steps.map((s, i) => (i === index ? { ...s, title: e.target.value } : s)) }))}
                  className="px-3 py-2 rounded-md bg-light-surface-container-lowest border-2 border-cream-border text-ink font-body text-body-md"
                />
              </label>
              <label className="flex flex-col gap-1">
                <span className="font-label text-label-sm text-ink-muted">Instruction students read</span>
                <textarea
                  rows={3}
                  value={step.instruction}
                  maxLength={700}
                  onChange={(e) => setDraft((d) => ({ ...d, steps: d.steps.map((s, i) => (i === index ? { ...s, instruction: e.target.value } : s)) }))}
                  className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest border-2 border-cream-border text-ink font-body text-body-md"
                />
                <span className="font-body text-body-sm text-ink-muted">Original: “{lesson.steps[index]?.defaultInstruction}”</span>
              </label>
            </fieldset>
          ))}
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <Button type="button" variant={preview ? 'mint' : 'violet'} icon={preview ? 'visibility' : 'preview'} onClick={() => setPreview((p) => !p)}>
              {preview ? 'Hide student preview' : 'Preview draft'}
            </Button>
            <Button type="button" icon="publish" disabled={busy || !dirty || !valid} onClick={publish}>{busy ? 'Publishing…' : 'Publish changes'}</Button>
            {lesson.overridden && (
              <Button type="button" variant="white" icon="restart_alt" disabled={busy} onClick={restore}>Restore original</Button>
            )}
            {dirty && <button type="button" className="font-label text-label-md text-violet-deep hover:underline" onClick={() => setDraft(draftFromLesson(lesson))}>Discard draft</button>}
          </div>
          {!valid && <p className="font-body text-body-sm text-coral-deep" role="alert">Add a title (2+ characters), a goal (5+ characters) and at least 5 characters of instruction for every step before publishing.</p>}
          {!dirty && <p className="font-body text-body-sm text-ink-subtle">No unpublished changes. Edit a field to enable preview and publishing.</p>}
        </div>

        {/* Student preview */}
        <div className="rounded-lg border-2 border-dashed border-ink p-gutter-md bg-light-surface-container-lowest flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="pill bg-violet-soft text-on-violet-soft border-2 border-violet"><Icon name="visibility" className="text-label-md" /> Student preview</span>
            <span className="font-body text-body-sm text-ink-muted">{dirty ? 'Showing your unpublished draft' : 'Showing the published lesson'}</span>
          </div>
          <p className="font-label text-label-sm text-ink-muted">{lesson.world}</p>
          <h3 className="font-display text-headline-md text-ink">{draft.title || 'Untitled lesson'}</h3>
          <p className="font-body text-body-md text-ink-muted">{draft.goal}</p>
          <ol className="flex flex-col gap-gutter-sm mt-1">
            {draft.steps.map((step, index) => (
              <li key={index} className={`rounded-md border-2 p-gutter-sm ${preview || index === 0 ? 'bg-cream border-cream-border' : 'bg-cream-dim border-cream-border opacity-70'}`}>
                <p className="font-label text-label-sm text-violet-deep">Step {index + 1} · {lesson.steps[index]?.type}</p>
                <p className="font-label text-label-md text-ink">{step.title || 'Untitled step'}</p>
                <p className="font-body text-body-md text-ink-muted mt-0.5">{step.instruction}</p>
              </li>
            ))}
          </ol>
          <p className="font-body text-body-sm text-ink-subtle">Nothing changes for students until you press “Publish changes”. Starter code, tests and hints are not affected by text edits.</p>
        </div>
      </div>
    </div>
  )
}

function GameAdmin({ game, onSave, onRestore }: {
  game: GameContent
  onSave: (gameId: string, levelNumber: number, title: string) => SaveResult
  onRestore: (gameId: string, levelNumber: number) => SaveResult
}) {
  const [titles, setTitles] = useState<Record<number, string>>({})
  const [busy, setBusy] = useState<number | null>(null)
  const [error, setError] = useState('')

  useEffect(() => {
    setTitles(Object.fromEntries(game.levelList.map((l) => [l.number, l.title])))
    setError('')
  }, [game])

  async function save(levelNumber: number) {
    setBusy(levelNumber)
    setError('')
    const result = await onSave(game.id, levelNumber, (titles[levelNumber] || '').trim())
    if (result) setError(result)
    setBusy(null)
  }

  async function restore(levelNumber: number) {
    setBusy(levelNumber)
    setError('')
    const result = await onRestore(game.id, levelNumber)
    if (result) setError(result)
    setBusy(null)
  }

  return (
    <div className="rounded-lg bg-cream border-2 border-cream-border p-gutter-md flex flex-col gap-gutter-sm">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-headline-sm text-ink inline-flex items-center gap-2">
            <Icon name={game.id === 'robot-maze' ? 'route' : 'agriculture'} className="text-title-lg text-mint-deep" filled /> {game.title}
          </h3>
          <p className="font-body text-body-sm text-ink-muted">{game.concept} · {game.levels} levels · {game.unlockLesson ? `unlocks after Lesson ${game.unlockLesson}` : 'playable from the start'}</p>
        </div>
        <Link to={game.route} target="_blank" rel="noopener noreferrer" className="font-label text-label-md text-violet-deep hover:underline inline-flex items-center gap-1">
          Open game in new tab <Icon name="open_in_new" className="text-title-md" />
        </Link>
      </div>
      {error && <div role="alert" className="rounded-md bg-coral-soft border-2 border-coral text-on-coral-soft p-gutter-sm font-body text-body-sm">{error}</div>}
      <ul className="grid grid-cols-1 lg:grid-cols-2 gap-2">
        {game.levelList.map((level) => {
          const value = titles[level.number] ?? level.title
          const changed = value.trim() !== level.title
          const overridden = level.title !== level.defaultTitle
          return (
            <li key={level.number} className="rounded-md bg-light-surface-container-lowest border-2 border-cream-border p-gutter-sm flex flex-col gap-1.5">
              <div className="flex items-center justify-between gap-2">
                <label htmlFor={`${game.id}-level-${level.number}`} className="font-label text-label-sm text-ink-muted">
                  Level {level.number}{level.difficulty ? ` · ${level.difficulty}` : ''}{level.xp ? ` · +${level.xp} XP` : ''}
                </label>
                <span className="flex items-center gap-1.5">
                  {overridden && <span className="pill bg-yellow-soft text-on-yellow-soft border-2 border-yellow !px-2 !py-0.5">edited</span>}
                  <Link to={`${game.route}/${level.number}`} target="_blank" rel="noopener noreferrer" className="font-label text-label-sm text-violet-deep hover:underline">Preview</Link>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  id={`${game.id}-level-${level.number}`}
                  value={value}
                  maxLength={60}
                  onChange={(e) => setTitles((t) => ({ ...t, [level.number]: e.target.value }))}
                  className="flex-1 min-w-[140px] px-3 py-1.5 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md"
                />
                <Button type="button" className="!px-3 !py-1.5 !text-label-sm" icon="publish" disabled={busy === level.number || !changed || value.trim().length < 2} onClick={() => save(level.number)}>Save</Button>
                {overridden && (
                  <Button type="button" variant="white" className="!px-3 !py-1.5 !text-label-sm" icon="restart_alt" disabled={busy === level.number} onClick={() => restore(level.number)}>Reset</Button>
                )}
              </div>
              {overridden && <p className="font-body text-body-sm text-ink-muted">Original title: “{level.defaultTitle}”</p>}
            </li>
          )
        })}
      </ul>
    </div>
  )
}
