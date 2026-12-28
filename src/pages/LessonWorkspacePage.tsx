import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { buildRequestPayload } from '../../shared/runner.js'
import { Button } from '../components/Button'
import { CodeEditor } from '../components/CodeEditor'
import { FriendlyErrorCard } from '../components/FriendlyErrorCard'
import type { FriendlyError } from '../components/FriendlyErrorCard'
import { Icon } from '../components/Icon'
import { LogoIcon } from '../components/Logo'
import { YutaTutorPanel } from '../components/YutaTutorPanel'
import { useAuth } from '../context/AuthContext'
import { runInBrowserPython, warmBrowserPython } from '../lib/python'
import type { PythonResult } from '../lib/python'
import { YUTA_INTRO, yutaReply } from '../lib/yuta'
import type { TutorMessage } from '../lib/yuta'

type StepType = 'meet' | 'predict' | 'edit' | 'solve' | 'unlock'
type LessonStep = {
  type: StepType
  title: string
  instruction: string
  starterCode: string
  stdin: string
  expectedOutput?: string
  options?: string[]
  tests: Array<{ name: string; code: string }>
}
type Lesson = {
  number: number
  title: string
  world: string
  goal: string
  concept: string
  unlocks: string[]
  steps: LessonStep[]
}
type Attempt = { stepIndex: number; code: string; passed: boolean; hintsUsed: number; createdAt: string }
type CheckResponse = { result: PythonResult; passed: boolean; awardedXp: number; user?: unknown }

const STEP_ICONS: Record<StepType, string> = {
  meet: 'lightbulb',
  predict: 'visibility',
  edit: 'edit_note',
  solve: 'task_alt',
  unlock: 'sports_esports',
}

function parseErrorLine(result: PythonResult): number | null {
  const text = result.error?.traceback || result.error?.message || ''
  const match = text.match(/submission\.py", line (\d+)/)
  return match ? Number(match[1]) : null
}

export function LessonWorkspacePage({ demo = false }: { demo?: boolean }) {
  const params = useParams()
  const lessonNumber = demo ? 1 : Number(params.lessonNumber)
  const { user, setUser } = useAuth()
  const [lesson, setLesson] = useState<Lesson | null>(null)
  const [loadError, setLoadError] = useState('')
  const [stepIndex, setStepIndex] = useState(0)
  const [completedSteps, setCompletedSteps] = useState(0)
  const [code, setCode] = useState('')
  const [stdin, setStdin] = useState('')
  const [result, setResult] = useState<PythonResult | null>(null)
  const [status, setStatus] = useState('Ready')
  const [busy, setBusy] = useState(false)
  const [predicted, setPredicted] = useState<number | null>(null)
  const [failedRuns, setFailedRuns] = useState(0)
  const [hintLevel, setHintLevel] = useState(0)
  const [hintText, setHintText] = useState<string | null>(null)
  const [nextUnlockAfterRuns, setNextUnlockAfterRuns] = useState<number | null>(null)
  const [messages, setMessages] = useState<TutorMessage[]>([YUTA_INTRO])
  const [attempts, setAttempts] = useState<Attempt[]>([])
  const [showAttempts, setShowAttempts] = useState(false)
  const [justPassed, setJustPassed] = useState<{ xp: number; isFinal: boolean } | null>(null)
  const [savedAt, setSavedAt] = useState<string | null>(null)

  const draftKey = useMemo(() => `idearena:draft:${demo ? 'guest' : user?.id ?? 'anon'}:${lessonNumber}:${stepIndex}`, [demo, user?.id, lessonNumber, stepIndex])
  const localAttemptsKey = useMemo(() => `idearena:attempts:guest:${lessonNumber}`, [lessonNumber])

  const loadAttempts = useCallback(async () => {
    if (demo || !user) {
      try { setAttempts(JSON.parse(localStorage.getItem(localAttemptsKey) || '[]')) } catch { setAttempts([]) }
      return
    }
    try {
      const r = await fetch(`/api/lessons/attempts?lessonNumber=${lessonNumber}`, { credentials: 'include' })
      if (r.ok) setAttempts((await r.json()).attempts || [])
    } catch { /* keep current */ }
  }, [demo, user?.id, user?.role, lessonNumber, localAttemptsKey])

  const loadAttemptsRef = useRef(loadAttempts)
  loadAttemptsRef.current = loadAttempts

  useEffect(() => {
    warmBrowserPython()
  }, [])

  useEffect(() => {
    let alive = true
    fetch(`/api/lessons/${lessonNumber}`)
      .then((r) => (r.ok ? r.json() : Promise.reject(new Error('Lesson not found'))))
      .then((data: Lesson) => {
        if (!alive) return
        setLesson(data)
      })
      .catch(() => { if (alive) setLoadError('This lesson is not available yet.') })
    return () => { alive = false }
  }, [lessonNumber])

  useEffect(() => {
    if (demo || !user || user.role !== 'student') return
    let alive = true
    fetch('/api/student/dashboard', { credentials: 'include' })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        const p = d?.progress?.find((x: { lessonNumber: number }) => x.lessonNumber === lessonNumber)
        if (p && alive) setCompletedSteps(p.completedSteps)
      })
      .catch(() => {})
    return () => { alive = false }
  }, [demo, user, lessonNumber])

  // Restore autosaved draft or start from the step's starter code.
  useEffect(() => {
    const step = lesson?.steps[stepIndex]
    if (!step) return
    const saved = localStorage.getItem(draftKey)
    if (saved) {
      try {
        const parsed = JSON.parse(saved)
        setCode(parsed.code ?? step.starterCode)
        setStdin(parsed.stdin ?? step.stdin ?? '')
        setSavedAt(parsed.savedAt || null)
      } catch {
        setCode(step.starterCode)
        setStdin(step.stdin ?? '')
        setSavedAt(null)
      }
    } else {
      setCode(step.starterCode)
      setStdin(step.stdin ?? '')
      setSavedAt(null)
    }
    setResult(null)
    setStatus('Ready')
    setPredicted(null)
    setFailedRuns(0)
    setHintLevel(0)
    setHintText(null)
    setNextUnlockAfterRuns(null)
    setJustPassed(null)
    setMessages([YUTA_INTRO, {
      from: 'yuta',
      mood: 'teaching',
      text: `${step.title}: ${step.instruction}`,
    }])
    void loadAttemptsRef.current()
  }, [lesson, stepIndex, draftKey])

  useEffect(() => {
    if (!lesson) return
    const timer = setTimeout(() => {
      const savedAt = new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })
      localStorage.setItem(draftKey, JSON.stringify({ code, stdin, savedAt }))
      setSavedAt(savedAt)
    }, 500)
    return () => clearTimeout(timer)
  }, [code, stdin, draftKey, lesson])

  const step = lesson?.steps[stepIndex]

  function pushMessage(msg: TutorMessage) {
    setMessages((prev) => [...prev.slice(-20), msg])
  }

  async function handleRun() {
    if (!step || busy) return
    setBusy(true)
    setStatus('Running…')
    try {
      const payload = buildRequestPayload({ code, stdin, step, includeHidden: false })
      const res = await runInBrowserPython(payload)
      setResult(res)
      setStatus(res.error ? `${res.error.type}` : 'Ran')
    } catch {
      setStatus('Runner not ready — try again')
    } finally {
      setBusy(false)
    }
  }

  async function handleCheck() {
    if (!step || !lesson || busy) return
    setBusy(true)
    setStatus('Checking…')
    try {
      // Instant browser feedback on example tests (server result is authoritative).
      const browserPayload = buildRequestPayload({ code, stdin, step, includeHidden: false })
      let browserResult: PythonResult | null = null
      try {
        browserResult = await runInBrowserPython(browserPayload)
        setResult(browserResult)
      } catch {
        // Browser Pyodide unavailable — fall back to server verification below.
      }

      // Authoritative server verification (example + hidden tests) before XP/progress.
      const res = await fetch('/api/lessons/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ lessonNumber: lesson.number, stepIndex, code, stdin, hintsUsed: hintLevel }),
      })
      const data: CheckResponse = await res.json()
      if (!res.ok) {
        setStatus('Check unavailable')
        return
      }

      setResult(data.result)
      const passed = data.passed
      const visibleCount = browserResult ? browserResult.results.length : 0
      const totalCount = data.result.results.length
      if (passed) {
        setStatus(`${totalCount} / ${totalCount} checks passed`)
        setCompletedSteps((prev) => Math.max(prev, stepIndex + 1))
        setJustPassed({ xp: data.awardedXp, isFinal: stepIndex === lesson.steps.length - 1 })
        if (data.user) setUser(data.user as never)
      } else if (data.result.error) {
        setStatus(data.result.error.type)
        setFailedRuns((n) => n + 1)
      } else {
        const failedHidden = totalCount > visibleCount && Boolean(browserResult && browserResult.results.every((r) => r.passed))
        setStatus(failedHidden ? `${visibleCount} / ${totalCount} checks passed (hidden check)` : `${data.result.results.filter((r) => r.passed).length} / ${totalCount} checks passed`)
        setFailedRuns((n) => n + 1)
      }
      await loadAttempts()
    } catch {
      setStatus('Could not check right now')
    } finally {
      setBusy(false)
    }
  }

  async function handleHint() {
    if (!lesson || !step) return
    const res = await fetch('/api/lessons/hint', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lessonNumber: lesson.number, stepIndex, failedRuns, hintsUsed: hintLevel }),
    })
    const data = await res.json()
    if (data.hint === null && !data.level) {
      const n = data.nextUnlockAfterRuns ?? 1
      setNextUnlockAfterRuns(n)
      pushMessage({
        from: 'yuta',
        mood: 'thinking',
        text: `I'm saving the next hint until you've made ${n} more ${n === 1 ? 'Check run' : 'Check runs'}. Give it a try — I'll help you read any error!`,
      })
      return
    }
    setHintLevel(data.level)
    setHintText(data.text)
    setNextUnlockAfterRuns(null)
    pushMessage({ from: 'yuta', mood: data.level === 4 ? 'teaching' : 'thinking', text: `Hint ${data.level}: ${data.text}` })
  }

  function handleAsk(question: string) {
    pushMessage({ from: 'you', text: question })
    const reply = yutaReply(question, { concept: lesson?.concept || '', errorType: result?.error?.type })
    pushMessage(reply)
  }

  function handleReport(reason: string) {
    void fetch('/api/hints/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lessonNumber, stepIndex, hintLevel, reason }),
    })
  }

  function restoreAttempt(attempt: Attempt) {
    setCode(attempt.code)
    setShowAttempts(false)
  }

  function selectStep(index: number) {
    if (!lesson || index > completedSteps) return
    setStepIndex(index)
  }

  function resetStep() {
    if (!step) return
    setCode(step.starterCode)
    setStdin(step.stdin ?? '')
    setResult(null)
    setStatus('Ready')
    setJustPassed(null)
    localStorage.removeItem(draftKey)
  }

  if (loadError) return <main className="flex-1 max-w-3xl mx-auto p-gutter-xl"><p role="alert" className="font-body text-body-lg text-coral-deep">{loadError}</p></main>
  if (!lesson || !step) return <main className="flex-1 max-w-3xl mx-auto p-gutter-xl"><p className="font-body text-body-lg text-ink-muted">Loading lesson…</p></main>

  const errorLine = result ? parseErrorLine(result) : null

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg py-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
      {/* LEFT COLUMN: Lesson Steps */}
      <aside aria-label="Lesson steps" className="lg:col-span-3 rounded-xl bg-light-surface-container-lowest border-2 border-cream-border p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-1">
          <span className="font-label text-label-sm text-violet-deep">Goal</span>
          <h2 className="font-display text-headline-sm text-ink">{lesson.goal}</h2>
          <p className="font-body text-body-sm text-ink-muted">{lesson.world} · {demo ? 'Guest demo' : `Lesson ${lesson.number}`}</p>
        </div>

        <hr className="border-cream-border" />

        <div className="flex flex-col gap-gutter-sm">
          <span className="font-label text-label-sm text-ink-muted">5 Lesson Steps</span>
          {lesson.steps.map((s, i) => {
            const done = i < completedSteps
            const active = i === stepIndex
            const locked = i > completedSteps
            return (
              <button
                key={i}
                type="button"
                disabled={locked}
                onClick={() => selectStep(i)}
                className={`w-full text-left rounded-lg p-gutter-md flex items-start gap-gutter-sm border-2 transition-colors duration-state-change ${
                  active ? 'bg-violet-soft/60 border-violet' : done ? 'bg-mint-soft/60 border-mint' : 'bg-cream border-cream-border opacity-70'
                } ${locked ? 'cursor-not-allowed' : 'hover:border-ink/40'}`}
              >
                <span className={`w-6 h-6 rounded-full flex items-center justify-center shrink-0 mt-0.5 ${
                  done ? 'bg-mint text-on-mint' : active ? 'bg-violet text-on-violet' : 'bg-light-surface-container-lowest text-ink-muted border border-cream-border'
                }`}>
                  <Icon name={done ? 'check' : STEP_ICONS[s.type]} className="text-body-md" filled={done || active} />
                </span>
                <span className="flex flex-col gap-0.5">
                  <span className={`font-label text-label-md ${active ? 'text-on-violet-soft' : done ? 'text-on-mint-soft' : 'text-ink'}`}>
                    {i + 1}. {s.title}
                  </span>
                  {locked && <span className="font-body text-body-sm text-ink-muted">Finish step {i} first</span>}
                </span>
              </button>
            )
          })}
        </div>

        {step.expectedOutput && (
          <div className="rounded-lg bg-cream border-2 border-cream-border p-gutter-md flex flex-col gap-1.5">
            <span className="font-label text-label-sm text-ink-muted">Expected Output</span>
            <pre className="font-code text-code-sm text-ink leading-relaxed whitespace-pre-wrap">{step.expectedOutput}</pre>
          </div>
        )}

        <div className="flex items-center justify-between gap-gutter-sm pt-gutter-sm border-t-2 border-cream-border">
          <span className="font-body text-body-sm text-ink-subtle">{savedAt ? `Saved ${savedAt}` : 'Autosave on'}</span>
          <button type="button" onClick={() => setShowAttempts((v) => !v)} className="font-label text-label-sm text-violet-deep hover:underline">
            Attempts ({attempts.length})
          </button>
        </div>

        {showAttempts && (
          <div className="rounded-lg bg-cream border-2 border-cream-border p-gutter-sm flex flex-col gap-1.5 max-h-52 overflow-y-auto">
            {attempts.length ? attempts.map((a, i) => (
              <button key={i} type="button" onClick={() => restoreAttempt(a)} className="text-left rounded-sm bg-light-surface-container-lowest border border-cream-border px-2 py-1.5 hover:border-violet">
                <span className="font-label text-label-sm text-ink">Step {a.stepIndex + 1} · {a.passed ? 'Passed' : 'Try again'} · {a.hintsUsed} hints</span>
                <span className="block font-code text-code-sm text-ink-subtle truncate">{a.code.replace(/\n/g, ' ↵ ')}</span>
              </button>
            )) : <p className="font-body text-body-sm text-ink-muted">No attempts yet.</p>}
          </div>
        )}
      </aside>

      {/* CENTER COLUMN: Instruction + Code Editor + Controls + Output */}
      <section aria-label="Python code editor and output" className="lg:col-span-6 flex flex-col gap-gutter-md">
        <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border p-gutter-lg flex flex-col gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="pill bg-violet-soft text-on-violet-soft border-2 border-violet">
              <Icon name={STEP_ICONS[step.type]} className="text-title-md text-violet-deep" filled />
              Step {stepIndex + 1} of {lesson.steps.length} · {step.title}
            </span>
            {!demo && <span className="pill bg-yellow-soft text-on-yellow-soft border-2 border-yellow"><Icon name="bolt" filled /> +10 XP</span>}
          </div>
          <p className="font-body text-body-lg text-ink text-pretty">{step.instruction}</p>

          {step.type === 'predict' && step.options && (
            <div className="flex flex-col gap-gutter-sm pt-gutter-sm border-t-2 border-cream-border">
              <span className="font-label text-label-md text-ink">Pick what it prints before running:</span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-gutter-sm">
                {step.options.map((opt, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setPredicted(i)}
                    className={`rounded-md p-gutter-sm border-2 text-left font-code text-code-sm whitespace-pre-line ${
                      predicted === i ? 'bg-violet-soft border-violet text-on-violet-soft' : 'bg-cream border-cream-border text-ink hover:border-violet'
                    }`}
                  >
                    {opt}
                  </button>
                ))}
              </div>
              {predicted !== null && result && !result.error && (
                <p className="font-body text-body-sm text-ink-muted">
                  The program printed: <code className="font-code text-code-sm bg-cream px-1 rounded-sm">{result.stdout.trim() || '(nothing)'}</code>
                  {step.options[predicted] === result.stdout.trim() ? ' — your prediction matched the output.' : ' — compare that with your prediction.'}
                </p>
              )}
            </div>
          )}
        </div>

        <CodeEditor
          code={code}
          onChange={setCode}
          onRun={handleRun}
          onCheck={handleCheck}
          filename={`lesson_${lesson.number}_step_${stepIndex + 1}.py`}
          errorLine={errorLine}
          disabled={busy}
        />

        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <Button variant="mint" icon="play_arrow" onClick={handleRun} disabled={busy}>Run</Button>
            <Button variant="violet" icon="check_circle" onClick={handleCheck} disabled={busy}>Check</Button>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <Button variant="white" icon="restart_alt" onClick={resetStep}>Reset</Button>
            <Button variant="yellow" icon="lightbulb" onClick={handleHint}>Hint</Button>
          </div>
        </div>

        <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border p-gutter-lg flex flex-col gap-gutter-sm">
          <div className="flex items-center justify-between gap-gutter-sm">
            <div className="flex items-center gap-gutter-sm">
              <Icon name="terminal" className="text-title-md text-ink-muted" />
              <h2 className="font-title text-title-md text-ink">Output</h2>
            </div>
            <span className={`px-3 py-0.5 rounded-full border font-label text-label-sm ${
              status.includes('passed') ? 'bg-mint-soft text-on-mint-soft border-mint' : result?.error ? 'bg-coral-soft text-on-coral-soft border-coral' : 'bg-cream text-ink-muted border-cream-border'
            }`}>{status}</span>
          </div>

          <label className="flex flex-col gap-1">
            <span className="font-label text-label-sm text-ink-muted">Input box (one value per line, for programs that use input())</span>
            <textarea
              aria-label="Program input"
              rows={Math.min(4, Math.max(2, (step.stdin || '').split('\n').length))}
              value={stdin}
              onChange={(e) => setStdin(e.target.value)}
              placeholder="Values your program asks for…"
              className="w-full rounded-md bg-cream border-2 border-cream-border p-gutter-sm font-code text-code-sm text-ink focus:border-violet focus:outline-none resize-y"
            />
          </label>

          <pre className="rounded-lg bg-cream border-2 border-cream-border p-gutter-md font-code text-code-md text-ink min-h-24 leading-relaxed whitespace-pre-wrap">
            {result?.error ? '' : result?.stdout || 'Your output will appear here after you press Run.'}
          </pre>

          {result?.error && <FriendlyErrorCard error={result.error as FriendlyError} />}

          {result && !result.error && result.results.length > 0 && (
            <ul className="flex flex-col gap-1">
              {result.results.map((r, i) => (
                <li key={i} className={`flex items-center gap-2 rounded-md px-gutter-sm py-1.5 font-body text-body-sm border ${
                  r.passed ? 'bg-mint-soft border-mint text-on-mint-soft' : 'bg-coral-soft border-coral text-on-coral-soft'
                }`}>
                  <Icon name={r.passed ? 'check_circle' : 'cancel'} className="text-body-md" filled />
                  <span className="font-label text-label-sm">{r.name}</span>
                  {!r.passed && r.message && <span className="ml-auto font-code text-code-sm">{r.message}</span>}
                </li>
              ))}
            </ul>
          )}

          {justPassed && (
            <div className={`rounded-lg border-2 p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm ${
              justPassed.isFinal ? 'bg-violet-soft border-violet' : 'bg-mint-soft border-mint'
            }`}>
              <div className="flex items-center gap-gutter-sm">
                <YutaIcon />
                <div>
                  <p className="font-display text-headline-sm text-ink">
                    {justPassed.isFinal ? `Lesson ${lesson.number} complete!` : 'Step complete!'}
                  </p>
                  <p className="font-body text-body-md text-ink-muted">
                    {justPassed.isFinal
                      ? `You unlocked ${lesson.unlocks.join(' and ')}${demo ? ' in the full course' : ''}.`
                      : `${justPassed.xp ? `+${justPassed.xp} XP earned.` : 'Nice work.'} Ready for the next step?`}
                  </p>
                </div>
              </div>
              {justPassed.isFinal ? (
                <Link to={demo ? '/login' : '/home'}>
                  <Button variant="violet" icon="arrow_forward">{demo ? 'Sign in to save progress' : 'Back to Home'}</Button>
                </Link>
              ) : (
                <Button variant="mint" icon="arrow_forward" onClick={() => setStepIndex((i) => i + 1)}>Next step</Button>
              )}
            </div>
          )}
        </div>
      </section>

      {/* RIGHT COLUMN: Yuta Tutor Chat */}
      <YutaTutorPanel
        messages={messages}
        onAsk={handleAsk}
        hintLevel={hintLevel}
        hintText={hintText}
        nextUnlockAfterRuns={nextUnlockAfterRuns}
        onReport={handleReport}
      />
    </main>
  )
}

function YutaIcon() {
  return <img src="/assets/yuta_celebrating.jpg" alt="" aria-hidden="true" className="w-12 h-12 rounded-lg border-2 border-ink object-cover" />
}

/** Contextual calm lesson header matching the Stitch Lesson Workspace screen. */
export function LessonHeader({ lessonNumber, demo = false }: { lessonNumber: number; demo?: boolean }) {
  return (
    <header className="sticky top-0 z-30 bg-light-surface-container-lowest border-b-2 border-cream-border">
      <div className="max-w-7xl mx-auto px-gutter-lg py-gutter-md flex items-center justify-between gap-gutter-md">
        <div className="flex items-center gap-gutter-md">
          <Link to={demo ? '/' : '/learn'} className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-md bg-cream border-2 border-cream-border text-ink-muted hover:text-ink hover:border-ink/30 font-label text-label-md">
            <Icon name="arrow_back" className="text-title-md" /> {demo ? 'Home' : 'Map'}
          </Link>
          <div className="flex items-center gap-gutter-sm">
            <LogoIcon className="w-8 h-8" />
            <div className="flex flex-col">
              <span className="font-label text-label-sm text-violet-deep">{demo ? 'Guest Demo · Try a Lesson' : `World ${lessonNumber <= 2 ? '1' : '2'} · ${lessonNumber <= 2 ? 'Starting Out' : 'Choices'}`}</span>
              <h1 className="font-display text-title-lg text-ink">Lesson {lessonNumber}: <LessonTitleHint number={lessonNumber} /></h1>
            </div>
          </div>
        </div>
        <div className="flex items-center gap-gutter-md">
          <span className="hidden sm:inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-cream border-2 border-cream-border text-ink-muted font-label text-label-md">5 steps</span>
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-violet-soft text-on-violet-soft border-2 border-violet font-label text-label-md">
            <Icon name="bolt" className="text-title-md text-violet-deep" filled /> {demo ? 'Practice' : '+50 XP'}
          </span>
        </div>
      </div>
    </header>
  )
}

export function LessonRoute({ demo = false }: { demo?: boolean }) {
  const params = useParams()
  const lessonNumber = demo ? 1 : Number(params.lessonNumber)
  return (
    <>
      <LessonHeader lessonNumber={lessonNumber} demo={demo} />
      <LessonWorkspacePage demo={demo} />
    </>
  )
}

export function LessonTitleHint({ number }: { number: number }) {
  const names = ['', 'Print and sequence', 'Variables', 'Input and data types', 'Operators and conditions', 'For loops', 'While loops', 'Strings', 'Lists and dictionaries', 'Functions', 'Searching and sorting']
  return <>{names[number] || ''}</>
}
