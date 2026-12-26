import { useCallback, useEffect, useRef, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { questionTypeLabel } from '../../shared/battle.js'
import { Icon } from '../components/Icon'
import { YutaAvatar } from '../components/YutaCard'
import { useAuth } from '../context/AuthContext'
import {
  CHIP_TONES,
  OPTION_SHAPES,
  OPTION_TONES,
  apiJson,
  formatNumber,
  formatPin,
  secondsLeft,
  useBattleStream,
  useRemainingMs,
} from '../lib/battleClient'
import type { BattleQuestionView, HostPlayer, HostState } from '../lib/battleClient'

type Act = (action: string, body?: Record<string, unknown>) => void

const TYPE_ICONS: Record<string, string> = {
  multiple_choice: 'checklist',
  true_false: 'rule',
  predict_output: 'terminal',
  fix_bug: 'bug_report',
  arrange_code: 'reorder',
}

/**
 * Teacher host / classroom projector (PRD §10, §14):
 * Lobby with 6-digit PIN, live question with timer + answered count, answer
 * reveal + scoreboard, and the final top-three podium. Subscribes to the
 * battle's SSE stream so every student device and the projector stay in sync.
 */
export function BattleHostPage() {
  const { battleId } = useParams()
  const id = Number(battleId)
  const navigate = useNavigate()
  const { user } = useAuth()
  const [state, setState] = useState<HostState | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState<string | null>(null)
  const [deltas, setDeltas] = useState<Record<number, number>>({})
  const prevRef = useRef<{ status: string; scores: Map<number, number> } | null>(null)
  const dashboardPath = user?.role === 'admin' ? '/admin' : '/teacher'

  useEffect(() => {
    if (!Number.isFinite(id)) {
      setError('That battle link is not valid.')
      setLoading(false)
      return
    }
    let alive = true
    setLoading(true)
    setState(null)
    setDeltas({})
    prevRef.current = null
    setError('')
    apiJson<{ state: HostState }>(`/api/battles/${id}/host`)
      .then((data) => {
        if (alive) setState(data.state)
      })
      .catch((err) => {
        if (alive) setError(err instanceof Error ? err.message : 'Could not load this battle.')
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [id])

  const handleStream = useCallback((payload: unknown) => {
    const next = payload as HostState
    if (next && typeof next === 'object' && next.id === id) {
      setState(next)
      setError('')
    }
  }, [id])
  useBattleStream(Number.isFinite(id) && state ? `/api/battles/${id}/events` : null, handleStream)

  // Track score changes between "question" and "reveal" for the "+850" deltas on the scoreboard.
  useEffect(() => {
    if (!state) return
    const previous = prevRef.current
    if (state.status === 'reveal' && previous && previous.status === 'question') {
      const nextDeltas: Record<number, number> = {}
      for (const player of state.players) {
        nextDeltas[player.id] = player.score - (previous.scores.get(player.id) ?? 0)
      }
      setDeltas(nextDeltas)
    } else if (state.status !== 'reveal') {
      setDeltas({})
    }
    prevRef.current = { status: state.status, scores: new Map(state.players.map((player) => [player.id, player.score])) }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state?.version, state?.status])

  const remainingMs = useRemainingMs(state?.question, state?.version)

  async function act(action: string, body: Record<string, unknown> = {}) {
    if (busy) return
    setBusy(action)
    setError('')
    try {
      const data = await apiJson<{ state: HostState }>(`/api/battles/${id}/${action}`, {
        method: 'POST',
        body: JSON.stringify(body),
      })
      if (data.state) setState(data.state)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'That action could not be completed. Please try again.')
    } finally {
      setBusy(null)
    }
  }

  async function playAgain() {
    if (!state?.quizId || busy) return
    setBusy('again')
    setError('')
    try {
      const data = await apiJson<{ battleId: number }>('/api/battles', {
        method: 'POST',
        body: JSON.stringify({ quizId: state.quizId }),
      })
      navigate(`/teacher/battle/${data.battleId}/host`)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not host another battle with this quiz.')
    } finally {
      setBusy(null)
    }
  }

  return (
    <div className="flex-1 bg-cream text-on-cream flex flex-col">
      {loading && (
        <div className="flex-1 flex items-center justify-center p-gutter-xl">
          <p className="font-body text-body-lg text-ink-muted">Setting up the arena…</p>
        </div>
      )}

      {!loading && !state && (
        <main className="flex-1 w-full max-w-2xl mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-md">
          <div className="rounded-xl bg-coral-soft border-2 border-coral border-b-4 p-gutter-lg">
            <h1 className="font-display text-headline-md text-on-coral-soft">Battle not available</h1>
            <p className="font-body text-body-md text-on-coral-soft mt-1">{error || 'This battle could not be found.'}</p>
          </div>
          <div className="flex flex-wrap gap-gutter-sm">
            <Link
              to="/teacher/quizzes"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-md bg-violet text-on-violet border-2 border-violet-deep border-b-4 font-label text-label-md"
            >
              <Icon name="arrow_back" className="text-title-md" /> Back to Quiz Builder
            </Link>
            <button
              type="button"
              onClick={() => navigate(0)}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-md bg-light-surface-container-lowest text-ink border-2 border-cream-border border-b-4 font-label text-label-md"
            >
              <Icon name="refresh" className="text-title-md" /> Retry
            </button>
          </div>
        </main>
      )}

      {state && state.status === 'lobby' && <LobbyView state={state} act={act} busy={busy} />}
      {state && state.status === 'question' && state.question && (
        <QuestionHostView state={state} question={state.question} remainingMs={remainingMs} act={act} busy={busy} />
      )}
      {state && state.status === 'reveal' && state.question && (
        <RevealView state={state} question={state.question} deltas={deltas} act={act} busy={busy} />
      )}
      {state && state.status === 'ended' && (
        <PodiumView
          state={state}
          busy={busy}
          onPlayAgain={() => void playAgain()}
          onDashboard={() => navigate(dashboardPath)}
        />
      )}

      {state && error && (
        <div
          role="alert"
          className="fixed bottom-4 left-1/2 -translate-x-1/2 z-50 max-w-[92vw] rounded-lg bg-coral-soft border-2 border-coral text-on-coral-soft px-4 py-3 shadow-lg flex items-center gap-gutter-sm"
        >
          <Icon name="error" className="text-title-md shrink-0" />
          <span className="font-body text-body-md">{error}</span>
          <button type="button" onClick={() => setError('')} aria-label="Dismiss message" className="ml-2 text-on-coral-soft hover:opacity-70">
            <Icon name="close" className="text-title-md" />
          </button>
        </div>
      )}
    </div>
  )
}

// ---------------------------------------------------------------------------
// Lobby
// ---------------------------------------------------------------------------

function LobbyView({ state, act, busy }: { state: HostState; act: Act; busy: string | null }) {
  const players = state.players
  return (
    <>
      <header className="bg-light-surface-container-lowest border-b-2 border-cream-border">
        <div className="max-w-7xl mx-auto px-gutter-lg lg:px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md min-w-0">
            <span className="w-12 h-12 rounded-lg bg-violet border-2 border-violet-deep flex items-center justify-center text-on-violet shrink-0">
              <Icon name="terminal" filled className="text-title-lg" />
            </span>
            <div className="min-w-0">
              <p className="font-label text-label-sm text-ink-muted uppercase tracking-wider">
                {state.className || 'Your class'} · Live Quiz Battle
              </p>
              <h1 className="font-headline text-headline-md text-ink truncate">{state.title}</h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="pill bg-cream border-2 border-cream-border text-ink tabular-nums">
              <Icon name="group" filled className="text-label-md text-violet-deep" /> {state.totalPlayers} Player{state.totalPlayers === 1 ? '' : 's'} Joined
            </span>
            <button
              type="button"
              onClick={() => act('lock', { locked: !state.locked })}
              disabled={busy !== null}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-light-surface-container-lowest hover:bg-cream-dim text-ink border-2 border-cream-border border-b-4 font-label text-label-md disabled:opacity-50"
            >
              <Icon name={state.locked ? 'lock_open' : 'lock'} className="text-title-md" /> {state.locked ? 'Unlock lobby' : 'Lock lobby'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('End this battle now? Students will see it is over.')) act('end')
              }}
              disabled={busy !== null}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-lg bg-light-surface-container-lowest hover:bg-cream-dim text-coral-deep border-2 border-cream-border border-b-4 font-label text-label-md disabled:opacity-50"
            >
              <Icon name="stop_circle" className="text-title-md" /> End
            </button>
            <button
              type="button"
              onClick={() => act('start')}
              disabled={busy !== null || state.totalPlayers === 0}
              title={state.totalPlayers === 0 ? 'Wait for at least one player to join' : 'Lock the lobby and start Question 1'}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-mint hover:bg-mint-deep text-on-mint border-2 border-mint-deep border-b-4 font-label text-label-lg active:translate-y-0.5 active:border-b-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Icon name="play_arrow" filled className="text-title-lg" /> {busy === 'start' ? 'Starting…' : 'Start Battle'}
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        <section
          aria-label="Game PIN"
          className="rounded-xl bg-violet text-on-violet border-2 border-violet-deep border-b-4 p-gutter-lg grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-center"
        >
          <div className="lg:col-span-3 flex lg:flex-col items-center lg:items-start gap-gutter-sm text-center lg:text-left">
            <span className="w-10 h-10 rounded-lg bg-violet-deep border-2 border-on-violet/20 flex items-center justify-center shrink-0">
              <Icon name="phone_iphone" className="text-title-md" />
            </span>
            <div>
              <p className="font-headline text-headline-sm">Join on your phone</p>
              <p className="font-code text-code-sm text-violet-soft">/battle/join</p>
            </div>
          </div>
          <div className="lg:col-span-6 flex flex-col items-center gap-gutter-sm">
            <span className="font-label text-label-sm uppercase tracking-[0.2em] text-violet-soft">Game PIN</span>
            <div
              aria-label={`Game PIN ${formatPin(state.pin)}`}
              className="w-full max-w-md rounded-xl bg-light-surface-container-lowest text-ink border-2 border-ink border-b-4 px-gutter-md py-gutter-sm flex items-center justify-center"
            >
              <span className="font-code text-display-lg-mobile sm:text-display-lg tracking-[0.16em] tabular-nums leading-none select-all">
                {formatPin(state.pin)}
              </span>
            </div>
            {state.locked && (
              <p className="font-body text-body-sm text-violet-soft text-center">
                Lobby is locked — new players can&apos;t join. Unlock it to let more classmates in, or start the battle.
              </p>
            )}
          </div>
          <div className="lg:col-span-3 flex flex-row lg:flex-col lg:items-end gap-gutter-sm justify-center lg:justify-end flex-wrap">
            <span className="pill bg-violet-deep text-on-violet border-2 border-on-violet/20 tabular-nums">
              <Icon name="quiz" className="text-label-md" /> {state.questionCount} Question{state.questionCount === 1 ? '' : 's'}
            </span>
            <span className="pill bg-violet-deep text-on-violet border-2 border-on-violet/20 tabular-nums">
              <Icon name="timer" className="text-label-md" /> {state.timerSeconds}s default
            </span>
            {state.topic && (
              <p className="font-body text-body-sm text-violet-soft w-full lg:text-right">Topic: {state.topic}</p>
            )}
          </div>
        </section>

        <section aria-label="Players in lobby" className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
          <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
            <div>
              <h2 className="font-headline text-headline-md text-ink">
                {players.length ? 'Waiting for players…' : 'Waiting for your first player…'}
              </h2>
              <p className="font-body text-body-sm text-ink-muted">
                Players appear here as they join. Use the × to remove someone who should rejoin with a new nickname.
              </p>
            </div>
            <span className={`pill border-2 ${state.locked ? 'bg-coral-soft text-on-coral-soft border-coral' : 'bg-mint-soft text-on-mint-soft border-mint'}`}>
              <span className={`w-2 h-2 rounded-full ${state.locked ? 'bg-coral' : 'bg-mint'}`} aria-hidden="true" />
              {state.locked ? 'Lobby Locked' : 'Lobby Open'}
            </span>
          </div>

          {players.length === 0 ? (
            <div className="rounded-lg bg-cream border-2 border-dashed border-cream-border p-gutter-lg text-center flex flex-col items-center gap-2">
              <Icon name="person_add" className="text-display-lg-mobile text-ink-subtle" />
              <p className="font-body text-body-md text-ink-muted max-w-xl">
                Share the PIN <strong className="font-code text-ink">{formatPin(state.pin)}</strong> — students join at{' '}
                <span className="font-code text-ink">/battle/join</span> with a nickname. No account is needed to play; signed-in
                students earn +{state.xpBonus} bonus XP at the end.
              </p>
            </div>
          ) : (
            <div
              role="list"
              aria-label="Joined players"
              className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-gutter-sm max-h-[46vh] overflow-y-auto pr-1 pt-2"
            >
              {players.map((player, index) => (
                <div
                  key={player.id}
                  role="listitem"
                  className={`relative flex items-center justify-center rounded-lg border-2 px-3 py-2.5 min-w-0 ${CHIP_TONES[index % CHIP_TONES.length]}`}
                >
                  <span className="font-label text-title-md truncate" title={player.nickname}>{player.nickname}</span>
                  <button
                    type="button"
                    onClick={() => act(`players/${player.id}/remove`)}
                    disabled={busy !== null}
                    aria-label={`Remove ${player.nickname} from the battle`}
                    title="Remove player"
                    className="absolute -top-2.5 -right-2 w-7 h-7 rounded-full bg-light-surface-container-lowest border-2 border-cream-border text-coral-deep flex items-center justify-center hover:border-coral disabled:opacity-40"
                  >
                    <Icon name="close" className="text-body-md" />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>
      </main>
    </>
  )
}

// ---------------------------------------------------------------------------
// Live question (projector)
// ---------------------------------------------------------------------------

function QuestionHostView({ state, question, remainingMs, act, busy }: {
  state: HostState
  question: BattleQuestionView
  remainingMs: number
  act: Act
  busy: string | null
}) {
  const remainingSec = secondsLeft(remainingMs)
  const low = remainingMs <= 5000 && !state.paused
  const timerClass = state.paused
    ? 'bg-cream-dim text-ink border-cream-border'
    : low
      ? 'bg-coral text-on-coral border-coral-deep'
      : 'bg-yellow-soft text-on-yellow-soft border-yellow'

  return (
    <>
      <header className="bg-light-surface-container-lowest border-b-2 border-cream-border">
        <div className="max-w-7xl mx-auto px-gutter-lg lg:px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="pill bg-violet-soft text-on-violet-soft border-2 border-violet">
              Question {question.number} of {question.total}
            </span>
            <span className="pill bg-cream text-ink border-2 border-cream-border font-code tabular-nums">
              <Icon name="pin" className="text-label-md text-violet-deep" /> PIN: {formatPin(state.pin)}
            </span>
            <span className="pill bg-cream text-ink-muted border-2 border-cream-border">{questionTypeLabel(question.type)}</span>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full bg-cream border-2 border-cream-border font-label text-label-md text-ink tabular-nums">
              <Icon name="how_to_vote" filled className="text-title-md text-violet-deep" /> {state.answerCount} / {state.totalPlayers} Answered
            </span>
            <div
              role="timer"
              aria-label={state.paused ? 'Timer paused' : `${remainingSec} seconds remaining`}
              className={`inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border-2 border-b-4 font-code text-headline-sm tabular-nums ${timerClass}`}
            >
              <Icon name={state.paused ? 'pause_circle' : 'timer'} className="text-title-md" />
              {state.paused ? 'Paused' : `${remainingSec}s`}
            </div>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        {state.paused && (
          <div role="status" className="rounded-lg bg-yellow-soft border-2 border-yellow text-on-yellow-soft px-4 py-3 font-body text-body-md flex items-center gap-2">
            <Icon name="pause_circle" filled className="text-title-md shrink-0" /> The battle is paused. Answers are locked until you resume the timer.
          </div>
        )}

        <section className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-stretch">
          <div className="lg:col-span-6 rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-sm justify-center">
            <span className="pill bg-violet-soft text-on-violet-soft border-2 border-violet self-start">
              <Icon name={TYPE_ICONS[question.type] || 'quiz'} className="text-label-md" /> {questionTypeLabel(question.type)}
            </span>
            <h2 className="font-display text-headline-lg-mobile lg:text-display-lg text-ink text-balance">{question.prompt}</h2>
            <p className="font-body text-body-lg text-ink-muted">Students answer on their phones before the timer runs out.</p>
          </div>

          {question.codeSnippet ? (
            <div className="lg:col-span-6 rounded-xl bg-ink text-on-ink border-2 border-ink border-b-4 overflow-hidden flex flex-col">
              <div className="px-gutter-md py-gutter-sm bg-violet-deep/50 border-b-2 border-ink-muted/40 flex items-center justify-between font-label text-label-sm text-cream-border">
                <span className="inline-flex items-center gap-1.5">
                  <Icon name="code" className="text-title-md text-yellow" /> question_{question.number}.py
                </span>
                <span>Python 3.12</span>
              </div>
              <pre className="flex-1 p-gutter-md font-code text-code-md sm:text-headline-sm leading-7 lg:leading-8 overflow-auto whitespace-pre">{question.codeSnippet}</pre>
            </div>
          ) : (
            <div className="lg:col-span-6 rounded-xl bg-yellow-soft border-2 border-yellow border-b-4 p-gutter-lg flex items-center justify-center gap-gutter-md">
              <Icon name="record_voice_over" className="text-display-lg-mobile text-yellow-deep shrink-0" />
              <p className="font-body text-body-lg text-on-yellow-soft">
                Read the prompt aloud if you like — the answer choices are on the classroom screen.
              </p>
            </div>
          )}
        </section>

        <section aria-label="Answer choices" className="grid grid-cols-1 md:grid-cols-2 gap-gutter-md">
          {question.options.map((option, index) => {
            const tone = OPTION_TONES[index % OPTION_TONES.length]
            return (
              <div
                key={index}
                className={`rounded-xl border-2 border-b-4 p-gutter-md sm:p-gutter-lg flex items-start gap-gutter-md min-h-[84px] ${tone.solid}`}
              >
                <span className="w-10 h-10 rounded-full bg-light-surface-container-lowest text-ink flex items-center justify-center font-display text-headline-sm shrink-0">
                  {String.fromCharCode(65 + index)}
                </span>
                <code className={`font-code text-title-lg sm:text-headline-sm whitespace-pre-wrap break-words flex-1 pt-1.5 ${question.type === 'arrange_code' ? 'leading-6' : ''}`}>
                  {option}
                </code>
                <Icon name={OPTION_SHAPES[index % OPTION_SHAPES.length]} className="text-title-lg opacity-80 shrink-0" />
              </div>
            )
          })}
        </section>

        <section aria-label="Teacher controls" className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
          <span className="font-label text-label-sm text-ink-muted uppercase tracking-wider inline-flex items-center gap-1.5">
            <Icon name="construction" className="text-title-md text-violet-deep" /> Teacher controls
          </span>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={() => act('pause', { paused: !state.paused })}
              disabled={busy !== null}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-cream hover:bg-cream-dim text-ink border-2 border-cream-border border-b-4 font-label text-label-md disabled:opacity-50"
            >
              <Icon name={state.paused ? 'play_arrow' : 'pause'} filled className="text-title-md" /> {state.paused ? 'Resume timer' : 'Pause'}
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('Skip this question? No points will be awarded and streaks stay the same.')) act('skip')
              }}
              disabled={busy !== null}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-coral-soft hover:bg-coral/20 text-on-coral-soft border-2 border-coral border-b-4 font-label text-label-md disabled:opacity-50"
            >
              <Icon name="skip_next" filled className="text-title-md" /> Skip question
            </button>
            <button
              type="button"
              onClick={() => act('reveal')}
              disabled={busy !== null}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-violet hover:bg-violet-deep text-on-violet border-2 border-violet-deep border-b-4 font-label text-label-lg disabled:opacity-50"
            >
              <Icon name="visibility" filled className="text-title-md" /> Reveal answer now
            </button>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('End the battle now and show the final podium?')) act('end')
              }}
              disabled={busy !== null}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-light-surface-container-lowest hover:bg-cream-dim text-coral-deep border-2 border-cream-border border-b-4 font-label text-label-md disabled:opacity-50"
            >
              <Icon name="stop_circle" className="text-title-md" /> End battle
            </button>
          </div>
        </section>
      </main>
    </>
  )
}

// ---------------------------------------------------------------------------
// Answer reveal + scoreboard
// ---------------------------------------------------------------------------

function RevealView({ state, question, deltas, act, busy }: {
  state: HostState
  question: BattleQuestionView
  deltas: Record<number, number>
  act: Act
  busy: string | null
}) {
  const counts = state.answerCounts || question.options.map(() => 0)
  const totalAnswers = counts.reduce((sum, n) => sum + n, 0)
  const correctIndex = question.correctIndex ?? 0
  const isLastQuestion = question.number >= question.total

  return (
    <>
      <header className="bg-light-surface-container-lowest border-b-2 border-cream-border">
        <div className="max-w-7xl mx-auto px-gutter-lg lg:px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <span className="w-11 h-11 rounded-lg bg-violet-soft border-2 border-violet flex items-center justify-center text-violet-deep shrink-0">
              <Icon name="leaderboard" filled className="text-title-lg" />
            </span>
            <div>
              <p className="font-label text-label-sm text-ink-muted uppercase tracking-wider">
                After Question {question.number} of {question.total}
                {state.skipped ? ' · Skipped' : ''}
              </p>
              <h1 className="font-headline text-headline-md text-ink">Scoreboard &amp; Answer Reveal</h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <span className="pill bg-cream border-2 border-cream-border text-ink tabular-nums">
              <Icon name="group" filled className="text-label-md text-violet-deep" /> {state.totalPlayers} Player{state.totalPlayers === 1 ? '' : 's'}
            </span>
            <button
              type="button"
              onClick={() => {
                if (window.confirm('End the battle now and show the final podium?')) act('end')
              }}
              disabled={busy !== null}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-light-surface-container-lowest hover:bg-cream-dim text-coral-deep border-2 border-cream-border border-b-4 font-label text-label-md disabled:opacity-50"
            >
              <Icon name="stop_circle" className="text-title-md" /> End battle
            </button>
            <button
              type="button"
              onClick={() => act('next')}
              disabled={busy !== null}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet hover:bg-violet-deep text-on-violet border-2 border-violet-deep border-b-4 font-label text-label-lg disabled:opacity-50"
            >
              {isLastQuestion ? 'Show Final Podium' : 'Next Question'}
              <Icon name="arrow_forward" filled className="text-title-lg" />
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        {state.skipped && (
          <div role="status" className="rounded-xl bg-yellow-soft border-2 border-yellow border-b-4 px-4 py-3 flex items-center gap-gutter-sm font-body text-body-md text-on-yellow-soft">
            <Icon name="skip_next" filled className="text-title-lg text-yellow-deep shrink-0" />
            <span><strong>Question skipped.</strong> No points were awarded and streaks are unchanged.</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
          <section aria-label="Answer reveal" className="lg:col-span-7 rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <span className="pill bg-yellow-soft text-on-yellow-soft border-2 border-yellow">
                <Icon name="visibility" filled className="text-label-md" /> Answer reveal
              </span>
              <span className="pill bg-cream text-ink border-2 border-cream-border">{questionTypeLabel(question.type)}</span>
            </div>
            <h2 className="font-headline text-headline-md text-ink text-balance">{question.prompt}</h2>
            {question.codeSnippet && (
              <pre className="rounded-lg bg-ink text-on-ink p-gutter-md font-code text-code-sm leading-6 overflow-x-auto whitespace-pre">{question.codeSnippet}</pre>
            )}

            <div className="flex flex-col gap-gutter-sm" aria-label="Answer distribution">
              {question.options.map((option, index) => {
                const correct = index === correctIndex
                const tone = OPTION_TONES[index % OPTION_TONES.length]
                const count = counts[index] ?? 0
                const pct = totalAnswers > 0 ? Math.round((count / totalAnswers) * 100) : 0
                return (
                  <div
                    key={index}
                    className={`rounded-lg border-2 p-gutter-sm flex flex-col gap-2 ${correct ? 'bg-mint-soft border-mint' : 'bg-cream border-cream-border'}`}
                  >
                    <div className="flex items-start gap-gutter-sm">
                      <span className={`w-8 h-8 rounded-full border-2 flex items-center justify-center font-display text-label-md shrink-0 ${correct ? 'bg-mint text-on-mint border-mint-deep' : tone.soft}`}>
                        {String.fromCharCode(65 + index)}
                      </span>
                      <code className="font-code text-code-sm sm:text-code-md whitespace-pre-wrap break-words flex-1 pt-1">{option}</code>
                      <div className="text-right shrink-0">
                        <p className="font-label text-label-md text-ink tabular-nums">{count} vote{count === 1 ? '' : 's'}</p>
                        <p className="font-label text-label-sm text-ink-muted tabular-nums">{pct}%</p>
                      </div>
                      {correct && <Icon name="check_circle" filled className="text-title-lg text-mint-deep shrink-0" />}
                    </div>
                    <div className="h-2.5 rounded-full bg-light-surface-container-lowest border border-cream-border overflow-hidden">
                      <div
                        className={`h-full rounded-full ${correct ? 'bg-mint' : 'bg-violet/70'}`}
                        style={{ width: totalAnswers > 0 ? `${(count / totalAnswers) * 100}%` : '0%' }}
                      />
                    </div>
                  </div>
                )
              })}
            </div>

            <div className="rounded-lg bg-cream border-2 border-cream-border p-gutter-md flex items-start gap-gutter-md">
              <YutaAvatar mood="teaching" className="w-14 h-14 shrink-0" />
              <div className="min-w-0">
                <p className="font-label text-label-md text-ink">
                  Yuta&apos;s Quick Tip <span className="font-label text-label-sm text-violet-deep">· Yuta · AI</span>
                </p>
                <p className="font-body text-body-md text-ink-muted">
                  {question.tip || 'Ask students to explain why the correct answer works before moving on.'}
                </p>
                <p className="font-body text-body-sm text-ink-subtle mt-1 break-words">
                  Correct answer: {String.fromCharCode(65 + correctIndex)} · <span className="font-code">{question.options[correctIndex]}</span>
                </p>
              </div>
            </div>
          </section>

          <section aria-label="Leaderboard" className="lg:col-span-5 rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-sm">
            <div className="flex items-center justify-between gap-gutter-sm">
              <h2 className="font-headline text-headline-md text-ink">Scoreboard</h2>
              <span className="pill bg-cream border-2 border-cream-border text-ink-muted tabular-nums">
                {state.totalPlayers} player{state.totalPlayers === 1 ? '' : 's'}
              </span>
            </div>
            {state.players.length === 0 ? (
              <p className="font-body text-body-md text-ink-muted">No players yet.</p>
            ) : (
              <ol className="flex flex-col gap-2 max-h-[520px] overflow-y-auto pr-1" aria-label="Live ranks">
                {state.players.map((player) => {
                  const delta = deltas[player.id] ?? 0
                  const rowClass =
                    player.rank === 1
                      ? 'bg-yellow-soft border-yellow'
                      : player.rank === 2
                        ? 'bg-violet-soft border-violet'
                        : player.rank === 3
                          ? 'bg-mint-soft border-mint'
                          : 'bg-cream border-cream-border'
                  const badgeClass =
                    player.rank === 1
                      ? 'bg-yellow text-on-yellow border-yellow-deep'
                      : player.rank === 2
                        ? 'bg-violet text-on-violet border-violet-deep'
                        : player.rank === 3
                          ? 'bg-mint text-on-mint border-mint-deep'
                          : 'bg-light-surface-container-lowest text-ink border-cream-border'
                  return (
                    <li key={player.id} className={`rounded-lg border-2 border-b-4 px-gutter-sm py-2 flex items-center gap-gutter-sm ${rowClass}`}>
                      <span className={`w-8 h-8 rounded-full border-2 flex items-center justify-center font-display text-title-md tabular-nums shrink-0 ${badgeClass}`}>
                        {player.rank}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="font-label text-title-md text-ink truncate">{player.nickname}</p>
                        <p className="font-label text-label-sm text-ink-muted inline-flex items-center gap-1">
                          {player.streak >= 1 && (
                            <>
                              <Icon name="local_fire_department" filled className="text-body-md text-coral-deep" /> {player.streak} streak ·{' '}
                            </>
                          )}
                          {player.correctCount} / {question.number} correct
                        </p>
                      </div>
                      <div className="text-right shrink-0">
                        {delta > 0 && <p className="font-label text-label-sm text-mint-deep tabular-nums">+{formatNumber(delta)}</p>}
                        <p className="font-code text-code-md text-ink tabular-nums">{formatNumber(player.score)} pts</p>
                      </div>
                      <button
                        type="button"
                        onClick={() => act(`players/${player.id}/remove`)}
                        disabled={busy !== null}
                        aria-label={`Remove ${player.nickname} from the battle`}
                        title="Remove player"
                        className="w-7 h-7 rounded-md text-ink-subtle hover:text-coral-deep hover:bg-light-surface-container-lowest flex items-center justify-center shrink-0 disabled:opacity-40"
                      >
                        <Icon name="person_remove" className="text-title-md" />
                      </button>
                    </li>
                  )
                })}
              </ol>
            )}
            <p className="font-body text-body-sm text-ink-muted">
              Students see the correct answer and Yuta&apos;s tip on their phones when you click {isLastQuestion ? 'Show Final Podium' : 'Next Question'}.
            </p>
          </section>
        </div>
      </main>
    </>
  )
}

// ---------------------------------------------------------------------------
// Final podium
// ---------------------------------------------------------------------------

function PodiumView({ state, busy, onPlayAgain, onDashboard }: {
  state: HostState
  busy: string | null
  onPlayAgain: () => void
  onDashboard: () => void
}) {
  const players = state.players
  const [first, second, third] = players
  const earnedCount = players.filter((player) => player.xpAwarded > 0).length
  const className = state.className || 'class'

  return (
    <>
      <header className="bg-light-surface-container-lowest border-b-2 border-cream-border">
        <div className="max-w-7xl mx-auto px-gutter-lg lg:px-page-margin py-gutter-md flex flex-wrap items-center justify-between gap-gutter-md">
          <div className="flex items-center gap-gutter-md">
            <span className="w-12 h-12 rounded-lg bg-yellow-soft border-2 border-yellow flex items-center justify-center shrink-0">
              <Icon name="emoji_events" filled className="text-title-lg text-yellow-deep" />
            </span>
            <div>
              <p className="font-label text-label-sm text-ink-muted uppercase tracking-wider">Final Results · {state.className || 'Class'}</p>
              <h1 className="font-display text-headline-md lg:text-headline-lg text-ink">{state.title} Podium</h1>
            </div>
          </div>
          <div className="flex flex-wrap items-center gap-gutter-sm">
            <button
              type="button"
              onClick={onPlayAgain}
              disabled={busy !== null}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-light-surface-container-lowest hover:bg-cream-dim text-ink border-2 border-cream-border border-b-4 font-label text-label-md disabled:opacity-50"
            >
              <Icon name="replay" className="text-title-md" /> {busy === 'again' ? 'Starting…' : 'Play Again'}
            </button>
            <button
              type="button"
              onClick={onDashboard}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-violet hover:bg-violet-deep text-on-violet border-2 border-violet-deep border-b-4 font-label text-label-md"
            >
              <Icon name="arrow_back" className="text-title-md" /> Back to Dashboard
            </button>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
        <div className="rounded-xl bg-light-surface-container-lowest border-2 border-violet border-b-4 p-gutter-md flex items-center gap-gutter-md">
          <YutaAvatar mood="teaching" className="w-16 h-16 shrink-0" />
          <p className="font-headline text-headline-sm text-ink text-balance">
            {earnedCount > 0
              ? `“Way to go, ${className}! ${earnedCount} signed-in student${earnedCount === 1 ? '' : 's'} earned +${state.xpBonus} bonus XP. Guests play for fun — XP is only saved for signed-in students.”`
              : `“Great game, ${className}! Sign in before the next battle to earn +${state.xpBonus} bonus XP — guests play for fun.”`}
          </p>
        </div>

        {players.length === 0 ? (
          <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-xl text-center flex flex-col items-center gap-gutter-sm">
            <Icon name="sentiment_satisfied" className="text-display-lg text-ink-subtle" />
            <h2 className="font-display text-headline-md text-ink">No players joined this battle</h2>
            <p className="font-body text-body-md text-ink-muted">Host the quiz again and share the new PIN with your class.</p>
          </div>
        ) : (
          <>
            <section aria-label="Top three podium" className="grid grid-cols-1 md:grid-cols-3 gap-gutter-lg md:items-end pt-gutter-sm">
              {second && <PodiumCard player={second} place={2} questionCount={state.questionCount} />}
              {first && <PodiumCard player={first} place={1} questionCount={state.questionCount} />}
              {third && <PodiumCard player={third} place={3} questionCount={state.questionCount} />}
            </section>

            <section aria-label="Full results" className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-sm">
              <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-md text-ink">All players</h2>
                <span className="pill bg-cream border-2 border-cream-border text-ink-muted tabular-nums">
                  {players.length} player{players.length === 1 ? '' : 's'} · {state.questionCount} question{state.questionCount === 1 ? '' : 's'}
                </span>
              </div>
              <ol className="flex flex-col gap-2 max-h-[340px] overflow-y-auto pr-1" aria-label="Final rankings">
                {players.map((player) => (
                  <li key={player.id} className="rounded-lg bg-cream border-2 border-cream-border px-gutter-sm py-2 flex items-center gap-gutter-sm">
                    <span className={`w-8 h-8 rounded-full border-2 flex items-center justify-center font-display text-label-md tabular-nums shrink-0 ${
                      player.rank === 1
                        ? 'bg-yellow text-on-yellow border-yellow-deep'
                        : player.rank === 2
                          ? 'bg-violet text-on-violet border-violet-deep'
                          : player.rank === 3
                            ? 'bg-mint text-on-mint border-mint-deep'
                            : 'bg-light-surface-container-lowest text-ink border-cream-border'
                    }`}>
                      {player.rank}
                    </span>
                    <span className="font-label text-title-md text-ink flex-1 truncate">{player.nickname}</span>
                    {player.xpAwarded > 0 ? (
                      <span className="pill bg-mint-soft text-on-mint-soft border-2 border-mint shrink-0">+{player.xpAwarded} XP</span>
                    ) : (
                      <span className="hidden sm:inline font-label text-label-sm text-ink-subtle shrink-0">Guest</span>
                    )}
                    <span className="font-label text-label-sm text-ink-muted tabular-nums w-24 text-right shrink-0">
                      {player.correctCount} / {state.questionCount} correct
                    </span>
                    <span className="font-code text-code-md text-ink tabular-nums w-24 text-right shrink-0">{formatNumber(player.score)} pts</span>
                  </li>
                ))}
              </ol>
            </section>
          </>
        )}
      </main>
    </>
  )
}

function PodiumCard({ player, place, questionCount }: { player: HostPlayer; place: 1 | 2 | 3; questionCount: number }) {
  const first = place === 1
  const styles = first
    ? {
        order: 'order-1 md:order-2',
        card: 'border-yellow',
        pill: 'bg-yellow-soft text-on-yellow-soft border-yellow',
        block: 'bg-yellow text-on-yellow border-yellow-deep',
        label: '1st Place Champion',
        name: 'text-headline-lg',
        height: 'md:py-gutter-lg',
      }
    : place === 2
      ? {
          order: 'order-2 md:order-1',
          card: 'border-violet',
          pill: 'bg-violet-soft text-on-violet-soft border-violet',
          block: 'bg-violet text-on-violet border-violet-deep',
          label: '2nd Place',
          name: 'text-headline-md',
          height: 'md:py-gutter-md',
        }
      : {
          order: 'order-3',
          card: 'border-mint',
          pill: 'bg-mint-soft text-on-mint-soft border-mint',
          block: 'bg-mint text-on-mint border-mint-deep',
          label: '3rd Place',
          name: 'text-headline-md',
          height: 'md:py-gutter-md',
        }

  return (
    <article className={`${styles.order} flex flex-col gap-gutter-sm`} aria-label={`${styles.label}: ${player.nickname}`}>
      {first && (
        <div className="flex justify-center">
          <span className="w-14 h-14 rounded-full bg-yellow border-2 border-yellow-deep border-b-4 flex items-center justify-center text-on-yellow">
            <Icon name="workspace_premium" filled className="text-headline-md" />
          </span>
        </div>
      )}
      <div className={`rounded-t-xl bg-light-surface-container-lowest border-2 border-b-0 ${styles.card} p-gutter-lg flex flex-col items-center text-center gap-1`}>
        <span className={`pill border-2 ${styles.pill}`}>{styles.label}</span>
        <h2 className={`font-display ${styles.name} text-ink break-all`}>{player.nickname}</h2>
        <p className="font-code text-headline-sm text-violet-deep tabular-nums">{formatNumber(player.score)} pts</p>
      </div>
      <div className={`rounded-b-xl border-2 border-t-0 border-b-4 ${styles.block} px-gutter-md py-gutter-md ${styles.height} flex flex-col items-center gap-0.5`}>
        <span className="font-display text-[52px] leading-none">{place}</span>
        <span className="font-label text-label-md tabular-nums">{player.correctCount} / {questionCount} correct</span>
      </div>
    </article>
  )
}
