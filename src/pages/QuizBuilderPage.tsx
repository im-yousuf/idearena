import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  DEFAULT_TIMER_SECONDS,
  QUESTION_TYPES,
  TIMER_OPTIONS,
  normalizeQuestion,
  normalizeQuizMeta,
  questionTypeLabel,
} from '../../shared/battle.js'
import { Button } from '../components/Button'
import { Icon } from '../components/Icon'
import { QuizPreviewModal } from '../components/QuizPreviewModal'
import { OPTION_TONES, apiJson, formatNumber } from '../lib/battleClient'
import type { BankQuestion, QuestionType, QuizDetail, QuizQuestion, QuizSummary } from '../lib/battleClient'

type ClassOption = { id: number; name: string }

const TYPE_ICONS: Record<string, string> = {
  multiple_choice: 'checklist',
  true_false: 'rule',
  predict_output: 'terminal',
  fix_bug: 'bug_report',
  arrange_code: 'reorder',
}

function typeLabel(type: string) {
  return questionTypeLabel(type) as string
}

function typeIcon(type: string) {
  return TYPE_ICONS[type] || 'help'
}

function typeSummary(types: string[]) {
  const labels = types.map(typeLabel)
  return labels.length ? labels.join(' & ') : 'No questions yet'
}

function defaultQuestion() {
  return {
    type: 'multiple_choice',
    prompt: 'New question',
    codeSnippet: '',
    options: ['Option A', 'Option B', 'Option C', 'Option D'],
    correctIndex: 0,
    tip: '',
  }
}

async function loadClasses(): Promise<ClassOption[]> {
  try {
    const data = await apiJson<{ classes: Array<{ id: number; name: string }> }>('/api/teacher/classes')
    return data.classes.map((c) => ({ id: c.id, name: c.name }))
  } catch {
    return []
  }
}

// ---------------------------------------------------------------------------
// Quiz list ("Quiz Builder" home)
// ---------------------------------------------------------------------------

export function QuizListPage() {
  const navigate = useNavigate()
  const [quizzes, setQuizzes] = useState<QuizSummary[]>([])
  const [classes, setClasses] = useState<ClassOption[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [notice, setNotice] = useState('')
  const [showCreate, setShowCreate] = useState(false)
  const [form, setForm] = useState({ title: '', description: '', classId: '', timerSeconds: DEFAULT_TIMER_SECONDS })
  const [busy, setBusy] = useState<string | null>(null)
  const [previewQuiz, setPreviewQuiz] = useState<QuizDetail | null>(null)

  const reload = useCallback(async () => {
    try {
      const data = await apiJson<{ quizzes: QuizSummary[] }>('/api/quizzes')
      setQuizzes(data.quizzes)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not load quizzes.')
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    void reload()
    void loadClasses().then(setClasses)
  }, [reload])

  async function createQuiz(event: FormEvent) {
    event.preventDefault()
    setError('')
    setNotice('')
    setBusy('create')
    try {
      const data = await apiJson<{ quiz: QuizDetail }>('/api/quizzes', {
        method: 'POST',
        body: JSON.stringify({
          title: form.title,
          description: form.description,
          classId: form.classId ? Number(form.classId) : null,
          timerSeconds: Number(form.timerSeconds),
        }),
      })
      navigate(`/teacher/quizzes/${data.quiz.id}`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not create the quiz.')
    } finally {
      setBusy(null)
    }
  }

  async function duplicateQuiz(quiz: QuizSummary) {
    setError('')
    setNotice('')
    setBusy(`dup-${quiz.id}`)
    try {
      const data = await apiJson<{ quiz: QuizDetail }>(`/api/quizzes/${quiz.id}/duplicate`, { method: 'POST' })
      await reload()
      setNotice(`Duplicated as "${data.quiz.title}".`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not duplicate the quiz.')
    } finally {
      setBusy(null)
    }
  }

  async function deleteQuiz(quiz: QuizSummary) {
    if (!window.confirm(`Delete "${quiz.title}" and its ${quiz.questionCount} question${quiz.questionCount === 1 ? '' : 's'}? This cannot be undone.`)) return
    setError('')
    setNotice('')
    setBusy(`del-${quiz.id}`)
    try {
      await apiJson(`/api/quizzes/${quiz.id}`, { method: 'DELETE' })
      await reload()
      setNotice(`Deleted "${quiz.title}".`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not delete the quiz.')
    } finally {
      setBusy(null)
    }
  }

  async function previewQuizById(quiz: QuizSummary) {
    setError('')
    try {
      const data = await apiJson<{ quiz: QuizDetail }>(`/api/quizzes/${quiz.id}`)
      setPreviewQuiz(data.quiz)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not open the preview.')
    }
  }

  async function hostQuiz(quiz: QuizSummary) {
    setError('')
    setNotice('')
    if (quiz.questionCount === 0) {
      setError('Add at least one question before hosting this quiz.')
      return
    }
    setBusy(`host-${quiz.id}`)
    try {
      const data = await apiJson<{ battleId: number }>('/api/battles', { method: 'POST', body: JSON.stringify({ quizId: quiz.id }) })
      navigate(`/teacher/battle/${data.battleId}/host`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not start hosting.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-xl flex flex-col gap-gutter-lg">
      <div className="flex flex-wrap items-end justify-between gap-gutter-md">
        <div>
          <p className="font-label text-label-md text-violet-deep uppercase tracking-wider">Teacher tools</p>
          <h1 className="font-display text-headline-lg-mobile lg:text-headline-lg text-ink">Quiz Builder</h1>
          <p className="font-body text-body-lg text-ink-muted">
            Build quizzes, reuse questions from your bank, preview them, then host a live battle with a 6-digit PIN.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-gutter-sm">
          <Link to="/teacher">
            <Button variant="white" icon="dashboard" className="!px-4 !py-2">Dashboard</Button>
          </Link>
          <Button
            icon="add"
            className="!px-4 !py-2"
            onClick={() => {
              setShowCreate((value) => !value)
              setError('')
              setNotice('')
            }}
          >
            {showCreate ? 'Close form' : 'New Quiz'}
          </Button>
        </div>
      </div>

      {error && (
        <div role="alert" className="rounded-md bg-coral-soft border-2 border-coral text-on-coral-soft p-gutter-sm font-body text-body-md">
          {error}
        </div>
      )}
      {notice && (
        <div role="status" className="rounded-md bg-mint-soft border-2 border-mint text-on-mint-soft p-gutter-sm font-body text-body-md">
          {notice}
        </div>
      )}

      {showCreate && (
        <form onSubmit={createQuiz} className="card-surface p-gutter-lg flex flex-col gap-gutter-md">
          <div>
            <h2 className="font-display text-headline-md text-ink">Create a new quiz</h2>
            <p className="font-body text-body-sm text-ink-muted">You will add questions on the next screen. The timer is the default for every question.</p>
          </div>
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-md">
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-ink">Quiz title</span>
              <input
                value={form.title}
                onChange={(event) => setForm((f) => ({ ...f, title: event.target.value }))}
                placeholder="Python Loops Blitz"
                required
                minLength={3}
                maxLength={80}
                className="px-4 py-2.5 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md focus:border-violet focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-ink">Description / topic <span className="text-ink-subtle">(optional)</span></span>
              <input
                value={form.description}
                onChange={(event) => setForm((f) => ({ ...f, description: event.target.value }))}
                placeholder="for-loops & range()"
                maxLength={200}
                className="px-4 py-2.5 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md focus:border-violet focus:outline-none"
              />
            </label>
            <label className="flex flex-col gap-1">
              <span className="font-label text-label-md text-ink">Class <span className="text-ink-subtle">(optional)</span></span>
              <select
                value={form.classId}
                onChange={(event) => setForm((f) => ({ ...f, classId: event.target.value }))}
                className="px-4 py-2.5 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md focus:border-violet focus:outline-none"
              >
                <option value="">No class — open to any class</option>
                {classes.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}</option>
                ))}
              </select>
            </label>
            <div className="flex flex-col gap-1">
              <span className="font-label text-label-md text-ink">Default question timer</span>
              <div className="flex flex-wrap items-center gap-gutter-sm px-3 py-2 rounded-md bg-cream border-2 border-cream-border" role="group" aria-label="Default question timer">
                <Icon name="timer" className="text-title-md text-violet-deep" />
                {TIMER_OPTIONS.map((sec: number) => (
                  <button
                    key={sec}
                    type="button"
                    aria-pressed={form.timerSeconds === sec}
                    onClick={() => setForm((f) => ({ ...f, timerSeconds: sec }))}
                    className={`px-3 py-1.5 rounded-md font-label text-label-sm tabular-nums ${
                      form.timerSeconds === sec ? 'bg-violet text-on-violet' : 'bg-light-surface-container-lowest text-ink-muted border-2 border-cream-border hover:border-violet'
                    }`}
                  >
                    {sec}s
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <Button type="submit" icon="add" disabled={busy === 'create'}>{busy === 'create' ? 'Creating…' : 'Create & Add Questions'}</Button>
            <Button type="button" variant="white" onClick={() => setShowCreate(false)}>Cancel</Button>
          </div>
        </form>
      )}

      {loading ? (
        <p className="font-body text-body-lg text-ink-muted">Loading your quizzes…</p>
      ) : quizzes.length === 0 ? (
        <section className="card-surface p-gutter-xl flex flex-col items-center text-center gap-gutter-sm">
          <span className="w-16 h-16 rounded-xl bg-violet-soft border-2 border-violet flex items-center justify-center">
            <Icon name="quiz" className="text-display-lg-mobile text-violet-deep" filled />
          </span>
          <h2 className="font-display text-headline-md text-ink">No quizzes yet</h2>
          <p className="font-body text-body-md text-ink-muted max-w-md">
            Create your first quiz, add questions (multiple choice, true/false, predict output, fix the bug, arrange code) and host it live.
          </p>
          <Button icon="add" className="mt-2" onClick={() => setShowCreate(true)}>New Quiz</Button>
        </section>
      ) : (
        <section aria-label="Your quizzes" className="grid grid-cols-1 lg:grid-cols-2 gap-gutter-lg">
          {quizzes.map((quiz) => (
            <article key={quiz.id} className="card-surface p-gutter-lg flex flex-col gap-gutter-sm">
              <div className="flex items-start justify-between gap-gutter-sm">
                <div className="flex items-center gap-gutter-sm min-w-0">
                  <span className="w-11 h-11 rounded-lg bg-yellow-soft border-2 border-yellow flex items-center justify-center shrink-0">
                    <Icon name="quiz" filled className="text-title-lg text-yellow-deep" />
                  </span>
                  <div className="min-w-0">
                    <h2 className="font-display text-headline-sm text-ink truncate">{quiz.title}</h2>
                    <p className="font-body text-body-sm text-ink-muted line-clamp-1">{quiz.description || 'No description yet'}</p>
                  </div>
                </div>
                <span className="pill bg-violet-soft text-on-violet-soft border-2 border-violet shrink-0 tabular-nums">
                  {quiz.questionCount} Q
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-x-gutter-md gap-y-1.5 font-label text-label-sm text-ink-muted">
                <span className="inline-flex items-center gap-1">
                  <Icon name="timer" className="text-title-md text-violet-deep" /> {quiz.timerSeconds}s default
                </span>
                <span className="inline-flex items-center gap-1">
                  <Icon name="school" className="text-title-md text-mint-deep" /> {quiz.className || 'Any class'}
                </span>
                <span className="inline-flex items-center gap-1">
                  <Icon name="category" className="text-title-md text-yellow-deep" /> {typeSummary(quiz.questionTypes)}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-gutter-sm pt-gutter-sm border-t-2 border-cream-border mt-auto">
                <Link to={`/teacher/quizzes/${quiz.id}`}>
                  <Button icon="edit" className="!px-4 !py-2">Edit questions</Button>
                </Link>
                <Button
                  variant="mint"
                  icon="cast"
                  className="!px-4 !py-2"
                  disabled={busy === `host-${quiz.id}` || quiz.questionCount === 0}
                  title={quiz.questionCount === 0 ? 'Add a question before hosting' : 'Host a live battle with this quiz'}
                  onClick={() => void hostQuiz(quiz)}
                >
                  {busy === `host-${quiz.id}` ? 'Opening…' : 'Host Live'}
                </Button>
                <div className="flex items-center gap-1.5 sm:ml-auto">
                  <IconActionButton label={`Preview ${quiz.title}`} title="Preview as a student" icon="visibility" onClick={() => void previewQuizById(quiz)} />
                  <IconActionButton label={`Duplicate ${quiz.title}`} title="Duplicate quiz" icon="content_copy" disabled={busy === `dup-${quiz.id}`} onClick={() => void duplicateQuiz(quiz)} />
                  <IconActionButton label={`Delete ${quiz.title}`} title="Delete quiz" icon="delete" tone="coral" disabled={busy === `del-${quiz.id}`} onClick={() => void deleteQuiz(quiz)} />
                </div>
              </div>
            </article>
          ))}
        </section>
      )}

      {previewQuiz && <QuizPreviewModal quiz={previewQuiz} onClose={() => setPreviewQuiz(null)} />}
    </main>
  )
}

function IconActionButton({ label, title, icon, onClick, disabled, tone }: {
  label: string
  title: string
  icon: string
  onClick: () => void
  disabled?: boolean
  tone?: 'coral'
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`w-9 h-9 rounded-md bg-cream border-2 border-cream-border flex items-center justify-center hover:border-violet disabled:opacity-40 ${
        tone === 'coral' ? 'text-coral-deep' : 'text-ink-muted hover:text-ink'
      }`}
    >
      <Icon name={icon} className="text-title-md" />
    </button>
  )
}

// ---------------------------------------------------------------------------
// Quiz Builder editor (matches Stitch "Quiz Builder")
// ---------------------------------------------------------------------------

type Draft = {
  type: QuestionType
  prompt: string
  codeSnippet: string
  options: string[]
  correctIndex: number
  tip: string
  timeLimitSec: number | null
}

function toDraft(question: QuizQuestion): Draft {
  return {
    type: question.type,
    prompt: question.prompt,
    codeSnippet: question.codeSnippet || '',
    options: [...question.options],
    correctIndex: question.correctIndex,
    tip: question.tip || '',
    timeLimitSec: question.timeLimitSec ?? null,
  }
}

function sleep(ms: number) {
  return new Promise<void>((resolve) => setTimeout(resolve, ms))
}

export function QuizBuilderPage() {
  const { quizId: quizIdParam } = useParams()
  const quizId = Number(quizIdParam)
  const navigate = useNavigate()

  const [quiz, setQuiz] = useState<QuizDetail | null>(null)
  const quizRef = useRef<QuizDetail | null>(null)
  const [loading, setLoading] = useState(true)
  const [loadError, setLoadError] = useState('')
  const [banner, setBanner] = useState('')
  const [notice, setNotice] = useState('')
  const [busy, setBusy] = useState<string | null>(null)

  // Editable quiz title / description (autosaved)
  const [metaTitle, setMetaTitle] = useState('')
  const [metaDescription, setMetaDescription] = useState('')
  const [metaError, setMetaError] = useState('')
  const metaRef = useRef({ title: '', description: '' })
  const metaLoadedForRef = useRef<number | null>(null)
  const metaRevRef = useRef(0)
  useEffect(() => {
    metaRef.current = { title: metaTitle, description: metaDescription }
  }, [metaTitle, metaDescription])

  // Selected question draft + autosave bookkeeping
  const [selectedId, setSelectedId] = useState<number | null>(null)
  const selectedIdRef = useRef<number | null>(null)
  const [draft, setDraft] = useState<Draft | null>(null)
  const draftRef = useRef<Draft | null>(null)
  const revRef = useRef(0)
  const savedRevRef = useRef(0)
  const inFlightRef = useRef(false)
  const lastErrorRef = useRef('')
  const [dirty, setDirty] = useState(false)
  const [saveState, setSaveState] = useState<'saved' | 'dirty' | 'saving' | 'error'>('saved')
  const [saveError, setSaveError] = useState('')
  const [saveNonce, setSaveNonce] = useState(0)

  // Modals
  const [previewQuiz, setPreviewQuiz] = useState<QuizDetail | null>(null)
  const [bankOpen, setBankOpen] = useState(false)
  const [bankQuestions, setBankQuestions] = useState<BankQuestion[]>([])
  const [bankLoading, setBankLoading] = useState(false)
  const [bankError, setBankError] = useState('')

  const commitQuiz = useCallback((next: QuizDetail) => {
    quizRef.current = next
    setQuiz(next)
  }, [])

  function openQuestion(question: QuizQuestion) {
    revRef.current += 1
    savedRevRef.current = revRef.current
    selectedIdRef.current = question.id
    setSelectedId(question.id)
    const next = toDraft(question)
    draftRef.current = next
    setDraft(next)
    setDirty(false)
    setSaveState('saved')
    setSaveError('')
    lastErrorRef.current = ''
    setSaveNonce((n) => n + 1)
  }

  function clearEditor() {
    revRef.current += 1
    savedRevRef.current = revRef.current
    selectedIdRef.current = null
    setSelectedId(null)
    draftRef.current = null
    setDraft(null)
    setDirty(false)
    setSaveState('saved')
    setSaveError('')
    lastErrorRef.current = ''
  }

  const loadQuiz = useCallback(async () => {
    setLoading(true)
    setLoadError('')
    try {
      const data = await apiJson<{ quiz: QuizDetail }>(`/api/quizzes/${quizId}`)
      commitQuiz(data.quiz)
      setMetaTitle(data.quiz.title)
      setMetaDescription(data.quiz.description || '')
      setMetaError('')
      metaLoadedForRef.current = data.quiz.id
      const first = data.quiz.questions[0]
      if (first) openQuestion(first)
      else clearEditor()
    } catch (err) {
      setLoadError(err instanceof Error ? err.message : 'Could not load this quiz.')
    } finally {
      setLoading(false)
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [quizId, commitQuiz])

  useEffect(() => {
    if (!Number.isFinite(quizId)) {
      setLoadError('That quiz link is not valid.')
      setLoading(false)
      return
    }
    void loadQuiz()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [loadQuiz])

  function applyDraft(next: Draft) {
    revRef.current += 1
    draftRef.current = next
    setDraft(next)
    setDirty(true)
    setSaveState('dirty')
    setSaveError('')
    lastErrorRef.current = ''
    setNotice('')
  }

  const saveDraft = useCallback(async (): Promise<boolean> => {
    if (inFlightRef.current) return false
    const currentDraft = draftRef.current
    const questionId = selectedIdRef.current
    if (!currentDraft || questionId === null) return true

    const checked = normalizeQuestion(currentDraft)
    if (checked.error) {
      lastErrorRef.current = checked.error
      setSaveState('error')
      setSaveError(checked.error)
      return false
    }

    const rev = revRef.current
    inFlightRef.current = true
    lastErrorRef.current = ''
    setSaveState('saving')
    setSaveError('')
    try {
      const data = await apiJson<{ question: QuizQuestion }>(`/api/quizzes/${quizId}/questions/${questionId}`, {
        method: 'PATCH',
        body: JSON.stringify(checked.question),
      })
      savedRevRef.current = Math.max(savedRevRef.current, rev)
      const previous = quizRef.current
      if (previous) {
        commitQuiz({ ...previous, questions: previous.questions.map((item) => (item.id === questionId ? data.question : item)) })
      }
      if (selectedIdRef.current === questionId) {
        if (revRef.current === rev) {
          const clean = toDraft(data.question)
          draftRef.current = clean
          setDraft(clean)
          setDirty(false)
          setSaveState('saved')
        } else {
          setDirty(true)
          setSaveState('dirty')
          setSaveNonce((n) => n + 1)
        }
      }
      return revRef.current === rev
    } catch (err) {
      const message = err instanceof Error ? err.message : 'Could not save this question. Please try again.'
      lastErrorRef.current = message
      setSaveState('error')
      setSaveError(message)
      return false
    } finally {
      inFlightRef.current = false
    }
  }, [quizId, commitQuiz])

  // Debounced autosave of the question draft ("Draft Saved").
  useEffect(() => {
    if (!draft || !dirty || selectedId === null) return
    const timer = setTimeout(() => {
      void saveDraft()
    }, 650)
    return () => clearTimeout(timer)
  }, [draft, dirty, selectedId, saveNonce, saveDraft])

  async function ensureSaved(): Promise<boolean> {
    for (let attempt = 0; attempt < 80; attempt++) {
      if (inFlightRef.current) {
        await sleep(60)
        continue
      }
      if (!draftRef.current || revRef.current === savedRevRef.current) return true
      const ok = await saveDraft()
      if (ok) return true
      if (lastErrorRef.current) return false
    }
    return false
  }

  // Debounced autosave of the quiz title / description.
  useEffect(() => {
    const current = quiz
    if (!current || metaLoadedForRef.current !== current.id) return
    const title = metaTitle.trim()
    const description = metaDescription.trim()
    if (title === current.title && description === (current.description || '')) return

    const checked = normalizeQuizMeta({ title, description, timerSeconds: current.timerSeconds, classId: current.classId })
    if (checked.error) {
      setMetaError(checked.error)
      return
    }
    setMetaError('')
    const rev = ++metaRevRef.current
    const timer = setTimeout(async () => {
      try {
        const data = await apiJson<{ quiz: QuizDetail }>(`/api/quizzes/${quizId}`, {
          method: 'PATCH',
          body: JSON.stringify({ title, description }),
        })
        if (metaRevRef.current !== rev) return
        const previous = quizRef.current
        if (previous) commitQuiz({ ...previous, title: data.quiz.title, description: data.quiz.description, updatedAt: data.quiz.updatedAt })
        setNotice('')
      } catch (err) {
        if (metaRevRef.current === rev) setMetaError(err instanceof Error ? err.message : 'Could not save quiz details.')
      }
    }, 700)
    return () => clearTimeout(timer)
  }, [metaTitle, metaDescription, quiz, quizId, commitQuiz])

  async function flushMeta(): Promise<boolean> {
    const current = quizRef.current
    if (!current) return false
    const title = metaRef.current.title.trim()
    const description = metaRef.current.description.trim()
    if (title === current.title && description === (current.description || '')) return true
    const checked = normalizeQuizMeta({ title, description, timerSeconds: current.timerSeconds, classId: current.classId })
    if (checked.error) {
      setMetaError(checked.error)
      return false
    }
    try {
      const data = await apiJson<{ quiz: QuizDetail }>(`/api/quizzes/${quizId}`, {
        method: 'PATCH',
        body: JSON.stringify({ title, description }),
      })
      metaRevRef.current += 1
      const previous = quizRef.current
      if (previous) commitQuiz({ ...previous, title: data.quiz.title, description: data.quiz.description, updatedAt: data.quiz.updatedAt })
      setMetaError('')
      return true
    } catch (err) {
      setMetaError(err instanceof Error ? err.message : 'Could not save quiz details.')
      return false
    }
  }

  async function setDefaultTimer(seconds: number) {
    const previous = quizRef.current
    if (!previous || previous.timerSeconds === seconds) return
    setBanner('')
    try {
      const data = await apiJson<{ quiz: QuizDetail }>(`/api/quizzes/${quizId}`, {
        method: 'PATCH',
        body: JSON.stringify({ timerSeconds: seconds }),
      })
      const latest = quizRef.current
      if (latest) commitQuiz({ ...latest, timerSeconds: data.quiz.timerSeconds, updatedAt: data.quiz.updatedAt })
    } catch (err) {
      setBanner(err instanceof Error ? err.message : 'Could not change the default timer.')
    }
  }

  async function selectQuestion(id: number) {
    if (id === selectedIdRef.current) return
    if (!(await ensureSaved())) return
    const question = quizRef.current?.questions.find((item) => item.id === id)
    if (question) {
      openQuestion(question)
      setNotice('')
    }
  }

  async function addQuestion() {
    setBanner('')
    setNotice('')
    if (!(await ensureSaved())) return
    setBusy('add')
    try {
      const data = await apiJson<{ question: QuizQuestion }>(`/api/quizzes/${quizId}/questions`, {
        method: 'POST',
        body: JSON.stringify(defaultQuestion()),
      })
      const previous = quizRef.current
      if (previous) commitQuiz({ ...previous, questions: [...previous.questions, data.question] })
      openQuestion(data.question)
      setNotice('Question added — edit it on the right.')
    } catch (err) {
      setBanner(err instanceof Error ? err.message : 'Could not add a question.')
    } finally {
      setBusy(null)
    }
  }

  async function duplicateQuestion(question: QuizQuestion) {
    setBanner('')
    setNotice('')
    if (!(await ensureSaved())) return
    setBusy(`dup-${question.id}`)
    try {
      const data = await apiJson<{ question: QuizQuestion }>(`/api/quizzes/${quizId}/questions/${question.id}/duplicate`, {
        method: 'POST',
      })
      const previous = quizRef.current
      if (previous) {
        const index = previous.questions.findIndex((item) => item.id === question.id)
        const list = [...previous.questions]
        list.splice(index + 1, 0, data.question)
        commitQuiz({ ...previous, questions: list.map((item, i) => ({ ...item, position: i })) })
      }
      openQuestion(data.question)
      setNotice('Question duplicated.')
    } catch (err) {
      setBanner(err instanceof Error ? err.message : 'Could not duplicate the question.')
    } finally {
      setBusy(null)
    }
  }

  async function deleteQuestion(question: QuizQuestion) {
    if (!window.confirm(`Delete question ${question.position + 1}? This cannot be undone.`)) return
    setBanner('')
    setNotice('')
    const deletingSelected = selectedIdRef.current === question.id
    if (!deletingSelected && !(await ensureSaved())) return
    setBusy(`del-${question.id}`)
    try {
      if (deletingSelected) {
        // Let any in-flight autosave settle before the row disappears.
        for (let i = 0; i < 40 && inFlightRef.current; i++) await sleep(50)
      }
      await apiJson(`/api/quizzes/${quizId}/questions/${question.id}`, { method: 'DELETE' })
      const data = await apiJson<{ quiz: QuizDetail }>(`/api/quizzes/${quizId}`)
      commitQuiz(data.quiz)
      if (deletingSelected) {
        const next = data.quiz.questions[Math.min(question.position, data.quiz.questions.length - 1)]
        if (next) openQuestion(next)
        else clearEditor()
      }
      setNotice('Question deleted.')
    } catch (err) {
      setBanner(err instanceof Error ? err.message : 'Could not delete the question.')
    } finally {
      setBusy(null)
    }
  }

  async function moveQuestion(index: number, delta: number) {
    const previous = quizRef.current
    if (!previous) return
    const target = index + delta
    if (target < 0 || target >= previous.questions.length) return
    setBanner('')
    if (!(await ensureSaved())) return
    const reordered = [...previous.questions]
    const [item] = reordered.splice(index, 1)
    reordered.splice(target, 0, item)
    setBusy('reorder')
    try {
      const data = await apiJson<{ questions: QuizQuestion[] }>(`/api/quizzes/${quizId}/questions/reorder`, {
        method: 'POST',
        body: JSON.stringify({ questionIds: reordered.map((q) => q.id) }),
      })
      const latest = quizRef.current
      if (latest) commitQuiz({ ...latest, questions: data.questions })
    } catch (err) {
      setBanner(err instanceof Error ? err.message : 'Could not reorder the questions.')
    } finally {
      setBusy(null)
    }
  }

  async function openPreview() {
    setBanner('')
    if (!(await flushMeta())) return
    if (!(await ensureSaved())) return
    const current = quizRef.current
    if (current) setPreviewQuiz({ ...current, questions: current.questions })
  }

  async function hostLive() {
    setBanner('')
    setNotice('')
    if (!(await flushMeta())) return
    if (!(await ensureSaved())) return
    const current = quizRef.current
    if (!current) return
    if (!current.questions.length) {
      setBanner('Add at least one question before hosting this quiz.')
      return
    }
    setBusy('host')
    try {
      const data = await apiJson<{ battleId: number }>('/api/battles', { method: 'POST', body: JSON.stringify({ quizId }) })
      navigate(`/teacher/battle/${data.battleId}/host`)
    } catch (err) {
      setBanner(err instanceof Error ? err.message : 'Could not start hosting this quiz.')
    } finally {
      setBusy(null)
    }
  }

  async function openBank() {
    setBankOpen(true)
    setBankLoading(true)
    setBankError('')
    try {
      const data = await apiJson<{ questions: BankQuestion[] }>('/api/quizzes/bank')
      setBankQuestions(data.questions)
    } catch (err) {
      setBankError(err instanceof Error ? err.message : 'Could not load the question bank.')
    } finally {
      setBankLoading(false)
    }
  }

  async function addFromBank(item: BankQuestion) {
    setBankError('')
    if (!(await ensureSaved())) {
      setBankError('Fix the current question first — then you can add another one.')
      return
    }
    setBusy(`bank-${item.id}`)
    try {
      const data = await apiJson<{ question: QuizQuestion }>(`/api/quizzes/${quizId}/questions/from-bank`, {
        method: 'POST',
        body: JSON.stringify({ questionId: item.id }),
      })
      const previous = quizRef.current
      if (previous) commitQuiz({ ...previous, questions: [...previous.questions, data.question] })
      openQuestion(data.question)
      setBankOpen(false)
      setNotice('Question copied from your bank.')
    } catch (err) {
      setBankError(err instanceof Error ? err.message : 'Could not copy that question.')
    } finally {
      setBusy(null)
    }
  }

  // --- Draft editing helpers ---------------------------------------------------

  function changeType(type: QuestionType) {
    if (!draft || draft.type === type) return
    if (type === 'true_false') {
      applyDraft({ ...draft, type, options: ['True', 'False'], correctIndex: 0 })
    } else if (draft.type === 'true_false') {
      applyDraft({ ...draft, type, options: ['', '', '', ''], correctIndex: 0 })
    } else {
      applyDraft({ ...draft, type })
    }
  }

  function setOption(index: number, value: string) {
    if (!draft) return
    applyDraft({ ...draft, options: draft.options.map((option, i) => (i === index ? value : option)) })
  }

  function addOption() {
    if (!draft || draft.options.length >= 6) return
    applyDraft({ ...draft, options: [...draft.options, ''] })
  }

  function removeOption(index: number) {
    if (!draft || draft.options.length <= 2) return
    const options = draft.options.filter((_, i) => i !== index)
    let correctIndex = draft.correctIndex
    if (index === correctIndex) correctIndex = 0
    else if (index < correctIndex) correctIndex -= 1
    applyDraft({ ...draft, options, correctIndex })
  }

  const selectedQuestion = useMemo(
    () => (quiz && selectedId !== null ? quiz.questions.find((q) => q.id === selectedId) || null : null),
    [quiz, selectedId]
  )
  const selectedIndex = quiz && selectedQuestion ? quiz.questions.findIndex((q) => q.id === selectedQuestion.id) : -1
  const perQuestionTimers = useMemo(() => {
    const values = new Set<number>([10, 15, 20, 30, 45, 60])
    if (draft?.timeLimitSec) values.add(draft.timeLimitSec)
    return [...values].sort((a, b) => a - b)
  }, [draft?.timeLimitSec])

  if (loading) {
    return (
      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-xl">
        <p className="font-body text-body-lg text-ink-muted">Loading quiz…</p>
      </main>
    )
  }

  if (!quiz || loadError) {
    return (
      <main className="flex-1 max-w-3xl w-full mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-md">
        <div className="rounded-xl bg-coral-soft border-2 border-coral border-b-4 p-gutter-lg">
          <h1 className="font-display text-headline-md text-on-coral-soft">Quiz not available</h1>
          <p className="font-body text-body-md text-on-coral-soft">{loadError || 'Quiz not found.'}</p>
        </div>
        <Link to="/teacher/quizzes" className="font-label text-label-md text-violet-deep underline self-start">← Back to Quiz Builder</Link>
      </main>
    )
  }

  const saveBadgeClass =
    saveState === 'saved' && !dirty
      ? 'bg-mint-soft text-on-mint-soft border-mint'
      : saveState === 'error'
        ? 'bg-coral-soft text-on-coral-soft border-coral'
        : 'bg-cream text-ink-muted border-cream-border'

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
      <Link to="/teacher/quizzes" className="font-label text-label-sm text-violet-deep underline self-start">← All quizzes</Link>

      {/* Quiz title, default timer & host action bar */}
      <section aria-label="Quiz details and host controls" className="card-surface p-gutter-lg flex flex-col xl:flex-row xl:items-center justify-between gap-gutter-md">
        <div className="flex items-start gap-gutter-md flex-1 min-w-0">
          <div className="w-12 h-12 rounded-lg bg-yellow-soft border-2 border-yellow flex items-center justify-center shrink-0">
            <Icon name="quiz" filled className="text-title-lg text-yellow-deep" />
          </div>
          <div className="flex flex-col gap-1 flex-1 min-w-0">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <input
                aria-label="Quiz title"
                value={metaTitle}
                onChange={(event) => { setMetaTitle(event.target.value); setNotice('') }}
                maxLength={80}
                className="font-headline text-headline-md text-ink bg-transparent border-2 border-transparent hover:border-cream-border focus:border-violet focus:outline-none rounded-md px-1.5 py-0.5 -ml-1.5 flex-1 min-w-[220px]"
              />
              <span role="status" className={`pill border-2 ${saveBadgeClass}`} title={saveError || undefined}>
                <Icon
                  name={saveState === 'error' ? 'error' : saveState === 'saving' ? 'sync' : dirty ? 'edit' : 'cloud_done'}
                  className="text-label-md"
                />
                {saveState === 'saving' ? 'Saving…' : saveState === 'error' ? 'Save failed' : dirty ? 'Unsaved changes' : 'Draft Saved'}
              </span>
            </div>
            <input
              aria-label="Quiz description"
              value={metaDescription}
              onChange={(event) => { setMetaDescription(event.target.value); setNotice('') }}
              maxLength={200}
              placeholder="Add a topic or description (e.g. for-loops & range())"
              className="font-body text-body-md text-ink-muted bg-transparent border-2 border-transparent hover:border-cream-border focus:border-violet focus:outline-none rounded-md px-1.5 py-0.5 -ml-1.5 w-full"
            />
            <p className="font-body text-body-sm text-ink-muted px-0.5">
              {quiz.questions.length} question{quiz.questions.length === 1 ? '' : 's'} · {typeSummary(quiz.questionTypes)}
            </p>
            {metaError && <p role="alert" className="font-body text-body-sm text-coral-deep px-0.5">{metaError}</p>}
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm xl:gap-gutter-md">
          <div className="flex items-center gap-gutter-sm px-3.5 py-2 rounded-lg bg-cream border-2 border-cream-border">
            <Icon name="timer" className="text-title-md text-violet-deep" />
            <span className="font-label text-label-sm text-ink-muted">Timer</span>
            <div className="flex items-center gap-1" role="group" aria-label="Default question timer">
              {TIMER_OPTIONS.map((sec: number) => (
                <button
                  key={sec}
                  type="button"
                  aria-pressed={quiz.timerSeconds === sec}
                  onClick={() => void setDefaultTimer(sec)}
                  className={`px-2.5 py-1 rounded-sm font-label text-label-sm tabular-nums ${
                    quiz.timerSeconds === sec ? 'bg-violet text-on-violet' : 'text-ink-muted hover:bg-cream-dim'
                  }`}
                >
                  {sec}s
                </button>
              ))}
            </div>
          </div>
          <button
            type="button"
            onClick={() => void openPreview()}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-light-surface-container-lowest hover:bg-cream-dim text-ink border-2 border-cream-border border-b-4 font-label text-label-md"
          >
            <Icon name="visibility" className="text-title-md" /> Preview
          </button>
          <button
            type="button"
            onClick={() => void hostLive()}
            disabled={busy === 'host'}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-mint hover:bg-mint-soft text-on-mint border-2 border-mint-deep border-b-4 font-label text-label-lg disabled:opacity-50"
          >
            <Icon name="cast" className="text-title-lg" /> {busy === 'host' ? 'Opening…' : 'Host Live'}
          </button>
        </div>
      </section>

      {banner && (
        <div role="alert" className="rounded-md bg-coral-soft border-2 border-coral text-on-coral-soft p-gutter-sm font-body text-body-md">{banner}</div>
      )}
      {notice && (
        <div role="status" className="rounded-md bg-mint-soft border-2 border-mint text-on-mint-soft p-gutter-sm font-body text-body-md">{notice}</div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        {/* Left column: question list */}
        <aside aria-label="Questions in this quiz" className="lg:col-span-4 card-surface p-gutter-md flex flex-col gap-gutter-sm lg:sticky lg:top-24">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-2">
              <h2 className="font-headline text-headline-sm text-ink">Questions</h2>
              <span className="pill bg-cream border-2 border-cream-border text-ink tabular-nums">{quiz.questions.length}</span>
            </div>
            <button
              type="button"
              onClick={() => void addQuestion()}
              disabled={busy === 'add'}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-violet-soft hover:bg-violet/20 text-on-violet-soft border-2 border-violet font-label text-label-md disabled:opacity-50"
            >
              <Icon name="add" className="text-title-md" /> Add Question
            </button>
          </div>
          <button
            type="button"
            onClick={() => void openBank()}
            className="w-full inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg bg-cream hover:bg-cream-dim text-ink border-2 border-cream-border font-label text-label-md"
          >
            <Icon name="library_books" className="text-title-md text-violet-deep" /> Add from question bank
          </button>

          {quiz.questions.length === 0 ? (
            <div className="rounded-lg bg-cream border-2 border-dashed border-cream-border p-gutter-md text-center flex flex-col items-center gap-2">
              <Icon name="playlist_add" className="text-display-lg-mobile text-ink-subtle" />
              <p className="font-body text-body-md text-ink-muted">No questions yet. Add your first question or copy one from your question bank.</p>
              <button
                type="button"
                onClick={() => void addQuestion()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-violet text-on-violet border-2 border-violet-deep border-b-4 font-label text-label-md"
              >
                <Icon name="add" className="text-title-md" /> Add Question
              </button>
            </div>
          ) : (
            <ol className="flex flex-col gap-gutter-sm max-h-[560px] overflow-y-auto pr-1">
              {quiz.questions.map((question, index) => {
                const active = question.id === selectedId
                return (
                  <li key={question.id}>
                    <div className={`rounded-lg border-2 p-2.5 flex items-start gap-2 ${active ? 'bg-violet-soft border-violet' : 'bg-cream border-cream-border hover:border-violet'}`}>
                      <button
                        type="button"
                        onClick={() => void selectQuestion(question.id)}
                        aria-current={active ? 'true' : undefined}
                        className="flex-1 min-w-0 text-left flex items-start gap-2.5"
                      >
                        <span className={`w-8 h-8 rounded-md border-2 flex items-center justify-center font-label text-label-sm shrink-0 ${active ? 'bg-violet text-on-violet border-violet-deep' : 'bg-light-surface-container-lowest text-ink border-cream-border'}`}>
                          Q{index + 1}
                        </span>
                        <span className="min-w-0 flex flex-col gap-0.5">
                          <span className="font-label text-label-sm text-ink-muted inline-flex items-center gap-1">
                            <Icon name={typeIcon(question.type)} className="text-body-md text-violet-deep" /> {typeLabel(question.type)}
                          </span>
                          <span className="font-body text-body-md text-ink line-clamp-2 break-words">{question.prompt}</span>
                          <span className="font-label text-label-sm text-ink-subtle">
                            {question.timeLimitSec ? `${question.timeLimitSec}s timer` : `Default ${quiz.timerSeconds}s`}
                          </span>
                        </span>
                      </button>
                      <div className="flex flex-col gap-0.5 shrink-0">
                        <ListIconButton label={`Move question ${index + 1} up`} title="Move up" icon="arrow_upward" disabled={index === 0 || busy === 'reorder'} onClick={() => void moveQuestion(index, -1)} />
                        <ListIconButton label={`Move question ${index + 1} down`} title="Move down" icon="arrow_downward" disabled={index === quiz.questions.length - 1 || busy === 'reorder'} onClick={() => void moveQuestion(index, 1)} />
                        <ListIconButton label={`Duplicate question ${index + 1}`} title="Duplicate" icon="content_copy" disabled={busy === `dup-${question.id}`} onClick={() => void duplicateQuestion(question)} />
                        <ListIconButton label={`Delete question ${index + 1}`} title="Delete" icon="delete" tone="coral" disabled={busy === `del-${question.id}`} onClick={() => void deleteQuestion(question)} />
                      </div>
                    </div>
                  </li>
                )
              })}
            </ol>
          )}
        </aside>

        {/* Right column: question editor */}
        <section aria-label="Question editor" className="lg:col-span-8 card-surface p-gutter-lg flex flex-col gap-gutter-md">
          {!draft || !selectedQuestion ? (
            <div className="py-gutter-xl flex flex-col items-center text-center gap-gutter-sm">
              <span className="w-16 h-16 rounded-xl bg-violet-soft border-2 border-violet flex items-center justify-center">
                <Icon name="touch_app" className="text-display-lg-mobile text-violet-deep" />
              </span>
              <h2 className="font-display text-headline-md text-ink">
                {quiz.questions.length ? 'Select a question to edit it' : 'Add your first question'}
              </h2>
              <p className="font-body text-body-md text-ink-muted max-w-md">
                {quiz.questions.length
                  ? 'Pick a question from the list on the left, or add a new one. Changes save automatically.'
                  : 'Use Add Question or copy a question from your bank, then choose the type, prompt, code snippet and answer choices.'}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-gutter-sm pt-gutter-sm">
                <button
                  type="button"
                  onClick={() => void addQuestion()}
                  className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-violet text-on-violet border-2 border-violet-deep border-b-4 font-label text-label-lg"
                >
                  <Icon name="add" className="text-title-md" /> Add Question
                </button>
                <button
                  type="button"
                  onClick={() => void openBank()}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-cream text-ink border-2 border-cream-border font-label text-label-md"
                >
                  <Icon name="library_books" className="text-title-md text-violet-deep" /> From question bank
                </button>
              </div>
            </div>
          ) : (
            <>
              <div className="flex flex-col gap-gutter-md pb-gutter-md border-b-2 border-cream-border">
                <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-gutter-md">
                  <div className="flex items-center gap-gutter-sm">
                    <span className="w-11 h-11 rounded-lg bg-violet-soft border-2 border-violet text-on-violet-soft flex items-center justify-center font-headline text-title-lg shrink-0">
                      Q{selectedIndex + 1}
                    </span>
                    <div>
                      <p className="font-label text-label-sm text-ink-muted uppercase tracking-wider">Question {selectedIndex + 1} of {quiz.questions.length}</p>
                      <h2 className="font-headline text-headline-sm text-ink">Edit Question</h2>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2" role="group" aria-label="Question type">
                    {QUESTION_TYPES.map((t: { id: string; label: string; icon: string }) => {
                      const active = draft.type === t.id
                      return (
                        <button
                          key={t.id}
                          type="button"
                          onClick={() => changeType(t.id as QuestionType)}
                          aria-pressed={active}
                          className={`px-3.5 py-2 rounded-lg border-2 font-label text-label-md inline-flex items-center gap-1.5 transition-colors duration-state-change ${
                            active
                              ? 'bg-violet-soft text-on-violet-soft border-violet'
                              : 'bg-cream text-ink-muted border-cream-border hover:border-violet hover:text-ink'
                          }`}
                        >
                          <Icon name={t.icon} className="text-title-md" /> {t.label}
                        </button>
                      )
                    })}
                  </div>
                </div>
              </div>

              {/* Prompt */}
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="question-prompt" className="font-label text-label-md text-ink">Question Prompt</label>
                <textarea
                  id="question-prompt"
                  rows={2}
                  value={draft.prompt}
                  onChange={(event) => applyDraft({ ...draft, prompt: event.target.value })}
                  placeholder="What does this Python loop print?"
                  maxLength={280}
                  className="w-full px-4 py-3 rounded-lg bg-cream border-2 border-cream-border focus:border-violet focus:outline-none font-body text-body-lg text-ink resize-y"
                />
              </div>

              {/* Code snippet */}
              <div className="flex flex-col gap-gutter-xs">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label htmlFor="question-code" className="font-label text-label-md text-ink">Code Snippet Box</label>
                  <span className="font-body text-body-sm text-ink-muted">Shown to students · needed for Predict Output &amp; Fix the Bug</span>
                </div>
                <div className="rounded-xl bg-ink border-2 border-ink overflow-hidden">
                  <div className="px-4 py-2.5 border-b border-ink-muted/40 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 font-code text-code-sm text-on-ink">
                      <Icon name="code" className="text-title-md text-yellow" /> question_{selectedIndex + 1}.py
                    </div>
                    <span className="font-label text-label-sm text-cream-border">Python 3.12</span>
                  </div>
                  <textarea
                    id="question-code"
                    rows={Math.min(9, Math.max(3, draft.codeSnippet.split('\n').length + 1))}
                    value={draft.codeSnippet}
                    onChange={(event) => applyDraft({ ...draft, codeSnippet: event.target.value })}
                    placeholder={'for x in range(1, 4):\n    print(x, end=" ")'}
                    spellCheck={false}
                    className="w-full bg-ink text-on-ink font-code text-code-md p-4 border-0 focus:outline-none resize-y leading-6 placeholder:text-ink-subtle"
                  />
                </div>
              </div>

              {/* Answer choices */}
              <div className="flex flex-col gap-gutter-sm">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-gutter-sm">
                    <span className="font-label text-label-md text-ink">Answer Choices</span>
                    <span className="font-body text-body-sm text-ink-muted">
                      {draft.type === 'arrange_code'
                        ? 'Each choice is a block of lines — mark the correct order'
                        : draft.type === 'true_false'
                          ? 'Tap a card to set which one is correct'
                          : 'Tap a card to mark the correct answer'}
                    </span>
                  </div>
                  {draft.type !== 'true_false' && (
                    <button
                      type="button"
                      onClick={addOption}
                      disabled={draft.options.length >= 6}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-md bg-cream border-2 border-cream-border font-label text-label-md text-ink hover:border-violet disabled:opacity-40"
                    >
                      <Icon name="add" className="text-title-md" /> Add choice
                    </button>
                  )}
                </div>
                <div className={draft.type === 'arrange_code' ? 'flex flex-col gap-gutter-sm' : 'grid grid-cols-1 sm:grid-cols-2 gap-gutter-md'}>
                  {draft.options.map((option, index) => {
                    const isCorrect = index === draft.correctIndex
                    const tone = OPTION_TONES[index % OPTION_TONES.length]
                    const letter = String.fromCharCode(65 + index)
                    const fixed = draft.type === 'true_false'
                    return (
                      <div
                        key={index}
                        className={`rounded-lg border-2 p-gutter-sm flex flex-col gap-2 transition-colors ${
                          isCorrect ? 'border-mint bg-mint-soft' : 'border-cream-border bg-cream'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <button
                            type="button"
                            onClick={() => applyDraft({ ...draft, correctIndex: index })}
                            aria-pressed={isCorrect}
                            title="Mark as the correct answer"
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full border-2 font-label text-label-sm ${
                              isCorrect ? 'bg-mint text-on-mint border-mint-deep' : tone.soft
                            }`}
                          >
                            <Icon name={isCorrect ? 'check_circle' : 'radio_button_unchecked'} filled={isCorrect} className="text-body-md" />
                            {letter} · {isCorrect ? 'Correct' : 'Mark correct'}
                          </button>
                          {!fixed && draft.options.length > 2 && (
                            <button
                              type="button"
                              onClick={() => removeOption(index)}
                              aria-label={`Remove choice ${letter}`}
                              title="Remove choice"
                              className="w-7 h-7 rounded-md text-ink-muted hover:text-coral-deep hover:bg-light-surface-container-lowest flex items-center justify-center"
                            >
                              <Icon name="close" className="text-body-md" />
                            </button>
                          )}
                        </div>
                        {draft.type === 'arrange_code' ? (
                          <textarea
                            rows={Math.min(4, Math.max(2, option.split('\n').length))}
                            value={option}
                            onChange={(event) => setOption(index, event.target.value)}
                            disabled={fixed}
                            placeholder={`Line block ${letter} — e.g. score = 10`}
                            spellCheck={false}
                            className="w-full px-3 py-2 rounded-md bg-light-surface-container-lowest border-2 border-cream-border font-code text-code-sm text-ink focus:border-violet focus:outline-none resize-y disabled:opacity-70 leading-5"
                          />
                        ) : (
                          <input
                            value={option}
                            onChange={(event) => setOption(index, event.target.value)}
                            disabled={fixed}
                            placeholder={`Answer choice ${letter}`}
                            maxLength={160}
                            className={`w-full px-3 py-2 rounded-md bg-light-surface-container-lowest border-2 border-cream-border focus:border-violet focus:outline-none disabled:opacity-70 ${
                              draft.type === 'multiple_choice' ? 'font-body text-body-md text-ink' : 'font-code text-code-sm text-ink'
                            }`}
                          />
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>

              {/* Tip */}
              <div className="flex flex-col gap-gutter-xs">
                <label htmlFor="question-tip" className="font-label text-label-md text-ink">
                  Yuta&apos;s Quick Tip{' '}
                  <span className="font-body text-body-sm text-ink-muted">(shown after the reveal — hints only, tests decide correctness)</span>
                </label>
                <input
                  id="question-tip"
                  value={draft.tip}
                  onChange={(event) => applyDraft({ ...draft, tip: event.target.value })}
                  placeholder="e.g. range(1, 4) starts at 1 and stops right before 4!"
                  maxLength={300}
                  className="w-full px-4 py-2.5 rounded-lg bg-cream border-2 border-cream-border focus:border-violet focus:outline-none font-body text-body-md text-ink"
                />
              </div>

              {saveError && (
                <p role="alert" className="rounded-md bg-coral-soft border-2 border-coral text-on-coral-soft px-3 py-2 font-body text-body-sm flex items-start gap-2">
                  <Icon name="error" className="text-title-md shrink-0" />
                  <span>{saveError}</span>
                </p>
              )}

              {/* Per-question settings footer */}
              <div className="pt-gutter-md border-t-2 border-cream-border flex flex-wrap items-center justify-between gap-gutter-md">
                <div className="flex flex-wrap items-center gap-gutter-md">
                  <div className="flex items-center gap-2">
                    <label htmlFor="question-timer" className="font-label text-label-sm text-ink-muted inline-flex items-center gap-1">
                      <Icon name="timer" className="text-title-md text-violet-deep" /> Question Timer:
                    </label>
                    <select
                      id="question-timer"
                      value={draft.timeLimitSec ?? ''}
                      onChange={(event) => applyDraft({ ...draft, timeLimitSec: event.target.value === '' ? null : Number(event.target.value) })}
                      className="px-3 py-1.5 rounded-md bg-cream border-2 border-cream-border focus:border-violet focus:outline-none font-label text-label-md text-ink"
                    >
                      <option value="">Quiz default ({quiz.timerSeconds}s)</option>
                      {perQuestionTimers.map((sec) => (
                        <option key={sec} value={sec}>{sec} seconds</option>
                      ))}
                    </select>
                  </div>
                  <span className="pill bg-cream border-2 border-cream-border text-ink-muted">
                    <Icon name="bolt" className="text-label-md text-yellow-deep" filled /> 500 pts + up to 500 speed bonus
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  {saveState === 'error' && (
                    <button
                      type="button"
                      onClick={() => { lastErrorRef.current = ''; void saveDraft() }}
                      className="inline-flex items-center gap-1 px-3 py-2 rounded-md bg-yellow-soft text-on-yellow-soft border-2 border-yellow font-label text-label-md"
                    >
                      <Icon name="refresh" className="text-title-md" /> Retry save
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => void duplicateQuestion(selectedQuestion)}
                    disabled={busy === `dup-${selectedQuestion.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-cream hover:bg-cream-dim border-2 border-cream-border font-label text-label-md text-ink disabled:opacity-50"
                  >
                    <Icon name="content_copy" className="text-title-md" /> Duplicate
                  </button>
                  <button
                    type="button"
                    onClick={() => void deleteQuestion(selectedQuestion)}
                    disabled={busy === `del-${selectedQuestion.id}`}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-coral-soft hover:bg-coral/20 border-2 border-coral font-label text-label-md text-on-coral-soft disabled:opacity-50"
                  >
                    <Icon name="delete" className="text-title-md" /> Delete
                  </button>
                </div>
              </div>
            </>
          )}
        </section>
      </div>

      {previewQuiz && <QuizPreviewModal quiz={previewQuiz} onClose={() => setPreviewQuiz(null)} />}

      {bankOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label="Question bank"
          className="fixed inset-0 z-50 bg-ink/60 p-gutter-md overflow-y-auto flex items-start sm:items-center justify-center"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget) setBankOpen(false)
          }}
        >
          <div className="w-full max-w-2xl my-gutter-md rounded-xl bg-cream border-2 border-ink border-b-4 overflow-hidden flex flex-col max-h-[88vh]">
            <div className="bg-light-surface-container-lowest border-b-2 border-cream-border px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-sm">
              <div>
                <p className="font-label text-label-sm text-violet-deep uppercase tracking-wider">Reuse</p>
                <h2 className="font-display text-headline-sm text-ink">Question bank</h2>
                <p className="font-body text-body-sm text-ink-muted">Every question you have written, ready to copy into this quiz.</p>
              </div>
              <button
                type="button"
                onClick={() => setBankOpen(false)}
                aria-label="Close question bank"
                className="w-10 h-10 rounded-full border-2 border-cream-border bg-cream flex items-center justify-center text-ink hover:border-violet shrink-0"
              >
                <Icon name="close" />
              </button>
            </div>
            <div className="p-gutter-lg overflow-y-auto flex flex-col gap-gutter-sm">
              {bankError && (
                <p role="alert" className="rounded-md bg-coral-soft border-2 border-coral text-on-coral-soft px-3 py-2 font-body text-body-sm">{bankError}</p>
              )}
              {bankLoading ? (
                <p className="font-body text-body-md text-ink-muted">Loading your questions…</p>
              ) : bankQuestions.length === 0 ? (
                <p className="font-body text-body-md text-ink-muted">No questions yet — add questions to any quiz and they will appear here for reuse.</p>
              ) : (
                <ul className="flex flex-col gap-gutter-sm">
                  {bankQuestions.map((item) => (
                    <li key={item.id} className="rounded-lg bg-light-surface-container-lowest border-2 border-cream-border p-gutter-sm flex items-start justify-between gap-gutter-sm">
                      <div className="flex items-start gap-2.5 min-w-0">
                        <span className="w-9 h-9 rounded-md bg-violet-soft text-violet-deep border-2 border-violet flex items-center justify-center shrink-0">
                          <Icon name={typeIcon(item.type)} className="text-title-md" />
                        </span>
                        <div className="min-w-0">
                          <p className="font-body text-body-md text-ink break-words">{item.prompt}</p>
                          <p className="font-label text-label-sm text-ink-subtle">
                            {typeLabel(item.type)} · {item.quizTitle}
                            {item.timeLimitSec ? ` · ${item.timeLimitSec}s` : ''} · {formatNumber(item.options.length)} choices
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => void addFromBank(item)}
                        disabled={busy === `bank-${item.id}`}
                        className="shrink-0 px-3 py-1.5 rounded-md bg-violet-soft text-on-violet-soft border-2 border-violet hover:bg-violet hover:text-on-violet font-label text-label-md disabled:opacity-50"
                      >
                        {busy === `bank-${item.id}` ? 'Adding…' : 'Add'}
                      </button>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          </div>
        </div>
      )}
    </main>
  )
}

function ListIconButton({ label, title, icon, onClick, disabled, tone }: {
  label: string
  title: string
  icon: string
  onClick: () => void
  disabled?: boolean
  tone?: 'coral'
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={title}
      onClick={onClick}
      disabled={disabled}
      className={`w-7 h-7 rounded-md flex items-center justify-center hover:bg-light-surface-container-lowest disabled:opacity-30 ${
        tone === 'coral' ? 'text-coral-deep' : 'text-ink-muted hover:text-ink'
      }`}
    >
      <Icon name={icon} className="text-body-md" />
    </button>
  )
}
