import { useCallback, useEffect, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useNavigate, useSearchParams } from 'react-router-dom'
import { BATTLE_BONUS_XP, normalizePin, questionTypeLabel, validateNickname } from '../../shared/battle.js'
import { Icon } from '../components/Icon'
import { YutaAvatar } from '../components/YutaCard'
import { useAuth } from '../context/AuthContext'
import { playChime } from '../lib/sound'
import {
  ApiError,
  CHIP_TONES,
  OPTION_SHAPES,
  OPTION_TONES,
  apiJson,
  clearBattleSession,
  formatNumber,
  formatPin,
  readBattleSession,
  secondsLeft,
  useBattleStream,
  useRemainingMs,
  writeBattleSession,
} from '../lib/battleClient'
import type { BattleQuestionView, BattleSession, LeaderboardRow, PlayerState } from '../lib/battleClient'

const TYPE_ICONS: Record<string, string> = {
  multiple_choice: 'checklist',
  true_false: 'rule',
  predict_output: 'terminal',
  fix_bug: 'bug_report',
  arrange_code: 'reorder',
}

function letterFor(index: number) {
  return String.fromCharCode(65 + index)
}

function ordinal(n: number) {
  const mod10 = n % 10
  const mod100 = n % 100
  if (mod10 === 1 && mod100 !== 11) return `${n}st`
  if (mod10 === 2 && mod100 !== 12) return `${n}nd`
  if (mod10 === 3 && mod100 !== 13) return `${n}rd`
  return `${n}th`
}

function sameNickname(a: string, b: string) {
  return a.toLowerCase() === b.toLowerCase()
}

function rankBadgeClass(rank: number) {
  if (rank === 1) return 'bg-yellow text-on-yellow border-yellow-deep'
  if (rank === 2) return 'bg-violet text-on-violet border-violet-deep'
  if (rank === 3) return 'bg-mint text-on-mint border-mint-deep'
  return 'bg-light-surface-container-lowest text-ink border-cream-border'
}

function rankRowClass(rank: number, mine: boolean) {
  if (mine) return 'bg-violet-soft border-violet ring-2 ring-ink'
  if (rank === 1) return 'bg-yellow-soft border-yellow'
  if (rank === 2) return 'bg-violet-soft border-violet'
  if (rank === 3) return 'bg-mint-soft border-mint'
  return 'bg-cream border-cream-border'
}

const VIOLET_LINK_BUTTON =
  'inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-violet hover:bg-violet-deep text-on-violet border-2 border-violet-deep border-b-4 font-label text-label-lg transition-transform duration-state-change active:translate-y-0.5 active:border-b-2'
const WHITE_LINK_BUTTON =
  'inline-flex items-center justify-center gap-2 px-5 py-3 rounded-md bg-light-surface-container-lowest hover:bg-cream-dim text-ink border-2 border-cream-border border-b-4 font-label text-label-lg transition-transform duration-state-change active:translate-y-0.5 active:border-b-2'

// ---------------------------------------------------------------------------
// Join screen (Stitch "Battle Join")
// ---------------------------------------------------------------------------

export function BattleJoinPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [searchParams] = useSearchParams()
  const queryPin = normalizePin(searchParams.get('pin') || '')
  const [pin, setPin] = useState(queryPin)
  const [nickname, setNickname] = useState('')
  const [joining, setJoining] = useState(false)
  const [error, setError] = useState('')
  const [savedSession, setSavedSession] = useState<BattleSession | null>(() => readBattleSession())

  useEffect(() => {
    if (queryPin.length === 6) setPin(queryPin)
  }, [queryPin])

  async function join(event: FormEvent) {
    event.preventDefault()
    setError('')
    const digits = normalizePin(pin)
    if (digits.length !== 6) {
      setError('Enter the 6-digit Game PIN from the classroom screen.')
      return
    }
    const checked = validateNickname(nickname)
    if (checked.error) {
      setError(checked.error)
      return
    }
    setJoining(true)
    try {
      const data = await apiJson<{
        battleId: number
        pin: string
        playerToken: string
        player: { id: number; nickname: string }
      }>('/api/battles/join', {
        method: 'POST',
        body: JSON.stringify({ pin: digits, nickname: checked.nickname }),
      })
      writeBattleSession({
        battleId: data.battleId,
        pin: data.pin,
        token: data.playerToken,
        nickname: data.player.nickname,
      })
      navigate('/battle/play')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Could not join that battle. Check the PIN and try again.')
    } finally {
      setJoining(false)
    }
  }

  return (
    <main className="flex-1 w-full max-w-xl mx-auto px-gutter-lg py-gutter-xl flex flex-col gap-gutter-lg">
      <div className="flex flex-col items-center text-center gap-gutter-sm">
        <span className="pill bg-violet-soft text-on-violet-soft border-2 border-violet">
          <Icon name="swords" filled className="text-label-md text-violet-deep" /> Live Quiz Battle
        </span>
        <h1 className="font-display text-headline-lg-mobile sm:text-headline-lg text-ink">Join a live battle</h1>
        <p className="font-body text-body-lg text-ink-muted max-w-md">
          Enter the 6-digit Game PIN from your classroom screen, pick a nickname, and get ready to race your class.
        </p>
      </div>

      {savedSession && (
        <div className="rounded-xl bg-mint-soft border-2 border-mint border-b-4 p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <Icon name="history" className="text-title-lg text-mint-deep shrink-0" />
            <p className="font-body text-body-md text-on-mint-soft">
              You were in a battle as <strong>{savedSession.nickname}</strong>
              {savedSession.pin ? ` (PIN ${formatPin(savedSession.pin)})` : ''}.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate('/battle/play')}
              className="px-3.5 py-2 rounded-md bg-mint text-on-mint border-2 border-mint-deep border-b-4 font-label text-label-md hover:bg-mint-deep"
            >
              Rejoin
            </button>
            <button
              type="button"
              onClick={() => {
                clearBattleSession()
                setSavedSession(null)
              }}
              className="px-3 py-2 rounded-md text-ink-muted font-label text-label-md hover:text-ink underline"
            >
              Forget
            </button>
          </div>
        </div>
      )}

      <form onSubmit={join} noValidate className="card-surface p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="join-pin" className="font-label text-label-md text-ink flex items-center gap-1.5">
            <Icon name="pin" className="text-title-md text-violet-deep" /> Game PIN
          </label>
          <input
            id="join-pin"
            value={formatPin(pin)}
            onChange={(event) => {
              setPin(normalizePin(event.target.value))
              setError('')
            }}
            inputMode="numeric"
            autoComplete="off"
            placeholder="000 000"
            maxLength={7}
            aria-describedby="join-pin-help"
            className="w-full px-4 py-3.5 rounded-xl bg-cream border-2 border-cream-border focus:border-violet focus:outline-none font-code text-headline-md sm:text-headline-lg text-center tracking-[0.22em] tabular-nums text-ink placeholder:text-ink-subtle/60"
          />
          <p id="join-pin-help" className="font-body text-body-sm text-ink-muted text-center">
            6 digits, shown big on your teacher&apos;s projector.
          </p>
        </div>

        <div className="flex flex-col gap-1.5">
          <label htmlFor="join-nickname" className="font-label text-label-md text-ink flex items-center gap-1.5">
            <Icon name="badge" className="text-title-md text-violet-deep" /> Nickname
          </label>
          <input
            id="join-nickname"
            value={nickname}
            onChange={(event) => {
              setNickname(event.target.value)
              setError('')
            }}
            maxLength={16}
            autoComplete="off"
            autoCapitalize="none"
            placeholder="e.g. SnakeCharmer"
            className="w-full px-4 py-3 rounded-xl bg-cream border-2 border-cream-border focus:border-violet focus:outline-none font-body text-body-lg text-ink placeholder:text-ink-subtle/70"
          />
          <p className="font-body text-body-sm text-ink-muted">
            2–16 characters. This is what your classmates see on the scoreboard.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="rounded-lg bg-coral-soft border-2 border-coral text-on-coral-soft px-3.5 py-3 font-body text-body-md flex items-start gap-2"
          >
            <Icon name="error" className="text-title-md shrink-0" /> <span>{error}</span>
          </div>
        )}

        <button
          type="submit"
          disabled={joining}
          className="w-full inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-violet hover:bg-violet-deep text-on-violet border-2 border-violet-deep border-b-4 font-label text-label-lg active:translate-y-0.5 active:border-b-2 disabled:opacity-60 disabled:cursor-not-allowed"
        >
          <Icon name={joining ? 'sync' : 'login'} filled={!joining} className={`text-title-lg ${joining ? 'animate-spin' : ''}`} />
          {joining ? 'Joining…' : 'Join Battle'}
        </button>

        <div
          className={`rounded-lg border-2 px-3.5 py-3 flex items-start gap-2.5 ${
            user?.role === 'student'
              ? 'bg-mint-soft border-mint text-on-mint-soft'
              : 'bg-cream border-cream-border text-ink-muted'
          }`}
        >
          <Icon
            name={user?.role === 'student' ? 'bolt' : 'info'}
            filled
            className={`text-title-md shrink-0 ${user?.role === 'student' ? 'text-mint-deep' : 'text-violet-deep'}`}
          />
          <div className="font-body text-body-sm">
            {user?.role === 'student' ? (
              <p>
                Signed in as <strong>{user.displayName}</strong> — you&apos;ll earn +{BATTLE_BONUS_XP} bonus XP when the battle
                ends.
              </p>
            ) : user ? (
              <p>
                Signed in as <strong>{user.displayName}</strong>. Bonus XP is for student accounts, so you&apos;ll play as a
                guest.
              </p>
            ) : (
              <p>
                No account needed — guests can play for fun.{' '}
                <Link to="/login" className="font-label underline text-violet-deep">
                  Sign in as a student
                </Link>{' '}
                first to earn +{BATTLE_BONUS_XP} bonus XP.
              </p>
            )}
          </div>
        </div>
      </form>

      <section className="card-surface p-gutter-lg flex flex-col gap-gutter-sm" aria-label="How live battles work">
        <h2 className="font-headline text-title-lg text-ink">How it works</h2>
        <ol className="flex flex-col gap-2.5">
          <JoinStep n={1} icon="dialpad" text="Enter the Game PIN and a nickname. You'll wait in the lobby until your teacher starts." />
          <JoinStep n={2} icon="touch_app" text="Answer each question on your device before the timer runs out. Faster correct answers score more." />
          <JoinStep n={3} icon="emoji_events" text="Watch the scoreboard after each reveal, and climb the podium when the battle ends." />
        </ol>
      </section>
    </main>
  )
}

function JoinStep({ n, icon, text }: { n: number; icon: string; text: string }) {
  return (
    <li className="flex items-start gap-3">
      <span className="w-8 h-8 rounded-full bg-violet-soft border-2 border-violet text-on-violet-soft flex items-center justify-center shrink-0 relative">
        <Icon name={icon} className="text-body-md" />
        <span className="absolute -top-1.5 -left-1.5 w-5 h-5 rounded-full bg-violet text-on-violet border-2 border-violet-deep font-label text-label-sm flex items-center justify-center">
          {n}
        </span>
      </span>
      <p className="font-body text-body-md text-ink-muted pt-0.5">{text}</p>
    </li>
  )
}

// ---------------------------------------------------------------------------
// Play screen (Stitch "Waiting Lobby", "Live Question", "Result")
// ---------------------------------------------------------------------------

export function BattlePlayPage() {
  const navigate = useNavigate()
  const { user } = useAuth()
  const [session, setSession] = useState<BattleSession | null>(() => readBattleSession())
  const [state, setState] = useState<PlayerState | null>(null)
  const [loading, setLoading] = useState(Boolean(session))
  const [fatal, setFatal] = useState('')
  const [loadError, setLoadError] = useState('')
  const [reconnecting, setReconnecting] = useState(false)
  const [reloadKey, setReloadKey] = useState(0)

  const [submitting, setSubmitting] = useState<number | null>(null)
  const [localAnswers, setLocalAnswers] = useState<Record<number, number>>({})
  const [answerError, setAnswerError] = useState('')
  const checkingRef = useRef(false)

  const battleId = session?.battleId ?? null
  const token = session?.token ?? null
  const playUrl = battleId !== null && token ? `/api/battles/${battleId}/play?token=${encodeURIComponent(token)}` : null

  // Initial snapshot (also used for refresh / reconnect: the token keeps the score).
  useEffect(() => {
    if (!playUrl) {
      setLoading(false)
      return
    }
    let alive = true
    setLoading(true)
    setLoadError('')
    apiJson<{ state: PlayerState }>(playUrl)
      .then((data) => {
        if (!alive) return
        setState(data.state)
        setReconnecting(false)
      })
      .catch((err) => {
        if (!alive) return
        if (err instanceof ApiError && (err.status === 403 || err.status === 404)) {
          clearBattleSession()
          setFatal(err.message)
          setState(null)
        } else {
          setLoadError(err instanceof Error ? err.message : 'Could not load the battle.')
        }
      })
      .finally(() => {
        if (alive) setLoading(false)
      })
    return () => {
      alive = false
    }
  }, [playUrl, reloadKey])

  const refreshSnapshot = useCallback(async () => {
    if (!playUrl) return
    try {
      const data = await apiJson<{ state: PlayerState }>(playUrl)
      setState(data.state)
      setReconnecting(false)
    } catch (err) {
      if (err instanceof ApiError && (err.status === 403 || err.status === 404)) {
        clearBattleSession()
        setFatal(err.message)
        setState(null)
      }
    }
  }, [playUrl])

  const handleStreamState = useCallback(
    (payload: unknown) => {
      const next = payload as PlayerState
      if (!next || typeof next !== 'object' || !next.me) return
      if (battleId !== null && next.id !== battleId) return
      setState(next)
      setLoading(false)
      setLoadError('')
      setReconnecting(false)
    },
    [battleId]
  )

  const handleStreamError = useCallback(() => {
    if (!playUrl || checkingRef.current) return
    checkingRef.current = true
    apiJson<{ state: PlayerState }>(playUrl)
      .then((data) => {
        setState(data.state)
        setReconnecting(false)
      })
      .catch((err) => {
        if (err instanceof ApiError && (err.status === 403 || err.status === 404)) {
          clearBattleSession()
          setFatal(err.message)
          setState(null)
        } else {
          setReconnecting(true)
        }
      })
      .finally(() => {
        checkingRef.current = false
      })
  }, [playUrl])

  const ended = state?.status === 'ended'
  const streamUrl =
    battleId !== null && token && !fatal && !ended
      ? `/api/battles/${battleId}/events?token=${encodeURIComponent(token)}`
      : null
  useBattleStream(streamUrl, handleStreamState, handleStreamError)

  const question = state && (state.status === 'question' || state.status === 'reveal') ? state.question : null
  const remainingMs = useRemainingMs(state?.status === 'question' ? state.question : null, state?.version)
  const currentIndex = state?.currentIndex ?? -1

  useEffect(() => {
    setAnswerError('')
  }, [currentIndex, state?.status])

  // Sound cues follow the "Sound effects" preference in Settings (PRD §5).
  const soundCueRef = useRef('')
  useEffect(() => {
    if (!state) return
    let cue = ''
    if (state.status === 'reveal') cue = `reveal:${state.id}:${state.currentIndex}:${state.me.answer?.correct === true ? 'ok' : 'no'}`
    else if (state.status === 'ended') cue = `ended:${state.id}`
    if (!cue || soundCueRef.current === cue) return
    soundCueRef.current = cue
    if (state.status === 'reveal') playChime(state.me.answer?.correct === true ? 'correct' : 'wrong')
    else if (state.status === 'ended') playChime(state.me.rank <= 3 ? 'win' : 'join')
  }, [state])

  const chosenIndex = state
    ? state.me.answer?.choiceIndex ?? (state.status === 'question' && question ? localAnswers[question.index] ?? null : null)
    : null

  async function submitAnswer(choiceIndex: number) {
    if (!session || !state || state.status !== 'question' || !state.question) return
    if (submitting !== null || state.paused) return
    if (state.me.answered || chosenIndex !== null) return
    if (remainingMs <= 0) return
    const activeQuestion = state.question
    setAnswerError('')
    setSubmitting(choiceIndex)
    try {
      await apiJson(`/api/battles/${session.battleId}/answer`, {
        method: 'POST',
        body: JSON.stringify({ token: session.token, questionIndex: activeQuestion.index, choiceIndex }),
      })
      setLocalAnswers((prev) => ({ ...prev, [activeQuestion.index]: choiceIndex }))
    } catch (err) {
      setAnswerError(err instanceof Error ? err.message : 'Could not send your answer. Please try again.')
      if (err instanceof ApiError && (err.status === 400 || err.status === 409)) {
        void refreshSnapshot()
      }
    } finally {
      setSubmitting(null)
    }
  }

  function leaveBattle() {
    const message =
      state && state.status !== 'lobby' && state.status !== 'ended'
        ? 'Leave this battle? It has already started, so you will not be able to rejoin. Your score stays on the classroom screen.'
        : 'Leave this battle? This device will forget your player session.'
    if (!window.confirm(message)) return
    clearBattleSession()
    setSession(null)
    setState(null)
    setFatal('')
    setLoading(false)
    navigate('/battle/join')
  }

  if (!session) {
    return (
      <PlayerNotice icon="sports_esports" title="No battle on this device" message="Enter your teacher's 6-digit Game PIN on the join screen to play a live quiz with your class.">
        <Link to="/battle/join" className={VIOLET_LINK_BUTTON}>
          <Icon name="login" className="text-title-md" /> Enter a Game PIN
        </Link>
        {user?.role === 'student' && (
          <Link to="/home" className={WHITE_LINK_BUTTON}>
            <Icon name="home" className="text-title-md" /> Back to Home
          </Link>
        )}
      </PlayerNotice>
    )
  }

  if (fatal) {
    return (
      <PlayerNotice icon="link_off" title="Can't continue this battle" message={fatal}>
        <Link to="/battle/join" className={VIOLET_LINK_BUTTON}>
          <Icon name="login" className="text-title-md" /> Join with a PIN
        </Link>
      </PlayerNotice>
    )
  }

  if (loading && !state) {
    return (
      <div className="flex-1 flex items-center justify-center p-gutter-xl">
        <div className="flex flex-col items-center gap-gutter-sm text-center">
          <Icon name="sync" className="text-display-lg text-violet animate-spin" />
          <p className="font-body text-body-lg text-ink-muted">Joining the arena…</p>
        </div>
      </div>
    )
  }

  if (!state) {
    return (
      <PlayerNotice icon="wifi_off" title="Could not load the battle" message={loadError || 'Check your connection and try again.'}>
        <button type="button" onClick={() => setReloadKey((key) => key + 1)} className={VIOLET_LINK_BUTTON}>
          <Icon name="refresh" className="text-title-md" /> Try again
        </button>
        <Link to="/battle/join" className={WHITE_LINK_BUTTON}>
          <Icon name="login" className="text-title-md" /> Join with a PIN
        </Link>
      </PlayerNotice>
    )
  }

  const me = state.me

  return (
    <div className="flex-1 bg-cream text-on-cream flex flex-col">
      <header className="sticky top-0 z-20 bg-light-surface-container-lowest border-b-2 border-cream-border">
        <div className="max-w-3xl mx-auto px-gutter-md sm:px-gutter-lg py-2.5 flex items-center justify-between gap-gutter-sm">
          <div className="flex items-center gap-2.5 min-w-0">
            <span className="w-9 h-9 rounded-lg bg-violet border-2 border-violet-deep text-on-violet flex items-center justify-center shrink-0">
              <Icon name="swords" filled className="text-title-md" />
            </span>
            <div className="min-w-0">
              <p className="font-headline text-title-md text-ink truncate leading-tight">{state.title}</p>
              <p className="font-label text-label-sm text-ink-muted truncate">
                {state.className || 'Live Battle'} ·{' '}
                {state.status === 'lobby'
                  ? 'Lobby'
                  : state.status === 'ended'
                    ? 'Finished'
                    : state.status === 'reveal'
                      ? `Question ${question?.number ?? state.currentIndex + 1} revealed`
                      : `Question ${Math.min(state.currentIndex + 1, state.questionCount)} of ${state.questionCount}`}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 shrink-0">
            {state.status !== 'ended' && (
              <>
                <span
                  className="pill bg-violet-soft text-on-violet-soft border-2 border-violet tabular-nums"
                  title="Your score"
                >
                  <Icon name="star" filled className="text-label-md text-violet-deep" /> {formatNumber(me.score)} pts
                </span>
                <button
                  type="button"
                  onClick={leaveBattle}
                  aria-label="Leave battle"
                  title="Leave battle"
                  className="w-9 h-9 rounded-md border-2 border-cream-border bg-cream text-ink-muted hover:text-coral-deep hover:border-coral flex items-center justify-center"
                >
                  <Icon name="logout" className="text-title-md" />
                </button>
              </>
            )}
          </div>
        </div>
        {reconnecting && (
          <div
            role="status"
            className="bg-yellow-soft border-t-2 border-yellow text-on-yellow-soft px-gutter-md py-2 font-body text-body-sm flex items-center justify-center gap-1.5 text-center"
          >
            <Icon name="wifi_off" className="text-title-md text-yellow-deep shrink-0" /> Connection lost — reconnecting… Your
            score is safe.
          </div>
        )}
      </header>

      <main
        className={`flex-1 w-full mx-auto px-gutter-md sm:px-gutter-lg py-gutter-lg flex flex-col gap-gutter-md ${
          state.status === 'lobby' ? 'max-w-2xl' : 'max-w-3xl'
        }`}
      >
        {state.status === 'lobby' && <LobbyView state={state} session={session} />}
        {state.status === 'question' && question && (
          <QuestionView
            state={state}
            question={question}
            remainingMs={remainingMs}
            chosenIndex={chosenIndex}
            submitting={submitting}
            answerError={answerError}
            onSelect={(index) => void submitAnswer(index)}
          />
        )}
        {state.status === 'reveal' && question && <ResultView state={state} question={question} />}
        {state.status === 'ended' && <EndedView state={state} />}
      </main>
    </div>
  )
}

function PlayerNotice({ icon, title, message, children }: { icon: string; title: string; message: string; children?: ReactNode }) {
  return (
    <main className="flex-1 w-full px-gutter-lg py-gutter-xl flex items-center justify-center">
      <section className="card-surface w-full max-w-md p-gutter-xl flex flex-col items-center text-center gap-gutter-md">
        <span className="w-16 h-16 rounded-xl bg-violet-soft border-2 border-violet flex items-center justify-center">
          <Icon name={icon} className="text-display-lg-mobile text-violet-deep" filled />
        </span>
        <div className="flex flex-col gap-1">
          <h1 className="font-display text-headline-md text-ink">{title}</h1>
          <p className="font-body text-body-md text-ink-muted">{message}</p>
        </div>
        <div className="flex flex-col sm:flex-row flex-wrap items-center justify-center gap-gutter-sm w-full">{children}</div>
      </section>
    </main>
  )
}

// ---------------------------------------------------------------------------
// Lobby
// ---------------------------------------------------------------------------

function LobbyView({ state, session }: { state: PlayerState; session: BattleSession }) {
  const me = state.me
  const roster = state.roster && state.roster.length > 0 ? state.roster : [me.nickname]
  const playerWord = me.totalPlayers === 1 ? 'player' : 'players'

  return (
    <>
      <section className="rounded-xl bg-violet text-on-violet border-2 border-violet-deep border-b-4 p-gutter-lg flex flex-col items-center text-center gap-gutter-sm">
        <span className="w-16 h-16 rounded-full bg-violet-deep border-2 border-on-violet/20 flex items-center justify-center">
          <Icon name="check_circle" filled className="text-display-lg-mobile" />
        </span>
        <p className="font-label text-label-md uppercase tracking-[0.18em] text-violet-soft">You&apos;re in!</p>
        <h1 className="font-display text-headline-lg text-on-violet break-all leading-tight">{me.nickname}</h1>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="pill bg-violet-deep border-2 border-on-violet/20 text-on-violet tabular-nums">
            <Icon name="group" filled className="text-label-md" /> {me.totalPlayers} {playerWord} here
          </span>
          <span className="pill bg-violet-deep border-2 border-on-violet/20 text-on-violet tabular-nums">
            <Icon name="quiz" className="text-label-md" /> {state.questionCount} question{state.questionCount === 1 ? '' : 's'}
          </span>
          {state.timerSeconds > 0 && (
            <span className="pill bg-violet-deep border-2 border-on-violet/20 text-on-violet tabular-nums">
              <Icon name="timer" className="text-label-md" /> {state.timerSeconds}s timer
            </span>
          )}
        </div>
      </section>

      <section className="card-surface p-gutter-lg flex flex-col items-center text-center gap-gutter-sm">
        <span className="relative flex h-3 w-3" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full rounded-full bg-mint opacity-75 animate-ping" />
          <span className="relative inline-flex h-3 w-3 rounded-full bg-mint-deep" />
        </span>
        <h2 className="font-display text-headline-md text-ink">
          {state.locked ? 'Lobby locked — starting soon!' : 'Waiting for your teacher to start…'}
        </h2>
        <p className="font-body text-body-md text-ink-muted max-w-md">
          {state.locked
            ? 'The teacher closed the lobby. Keep this screen open — the first question will appear here automatically.'
            : me.totalPlayers <= 1
              ? `Share Game PIN ${formatPin(session.pin)} with your classmates — they join at /battle/join on their phones.`
              : 'Keep this screen open. The first question will appear here the moment your teacher starts the battle.'}
        </p>
        {!state.locked && (
          <div className="rounded-lg bg-cream border-2 border-cream-border px-4 py-2 flex items-center gap-2">
            <span className="font-label text-label-sm text-ink-muted uppercase tracking-wider">Game PIN</span>
            <span className="font-code text-title-lg text-ink tracking-[0.14em] tabular-nums">{formatPin(session.pin)}</span>
          </div>
        )}
        {state.topic && (
          <span className="pill bg-cream border-2 border-cream-border text-ink-muted">
            <Icon name="category" className="text-label-md text-violet-deep" /> Topic: {state.topic}
          </span>
        )}
      </section>

      <section className="card-surface p-gutter-lg flex flex-col gap-gutter-sm" aria-label="Players in the lobby">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-title-lg text-ink">In the lobby</h2>
          <span className="pill bg-cream border-2 border-cream-border text-ink-muted tabular-nums">{me.totalPlayers}</span>
        </div>
        <div className="flex flex-wrap gap-2" role="list">
          {roster.map((name, index) => {
            const mine = sameNickname(name, me.nickname)
            return (
              <span
                key={`${name}-${index}`}
                role="listitem"
                className={`pill border-2 ${
                  mine ? 'bg-violet text-on-violet border-violet-deep' : CHIP_TONES[index % CHIP_TONES.length]
                }`}
              >
                {name}
                {mine ? ' (you)' : ''}
              </span>
            )
          })}
        </div>
        {me.totalPlayers > roster.length && (
          <p className="font-body text-body-sm text-ink-muted">…and {me.totalPlayers - roster.length} more classmates joining.</p>
        )}
      </section>

      <p className="font-body text-body-sm text-ink-muted text-center flex items-center justify-center gap-1.5">
        <Icon name="wifi" className="text-title-md text-mint-deep" /> Live connection active — if your screen sleeps, it reconnects
        automatically with your score.
      </p>
    </>
  )
}

// ---------------------------------------------------------------------------
// Live question
// ---------------------------------------------------------------------------

function QuestionView({
  state,
  question,
  remainingMs,
  chosenIndex,
  submitting,
  answerError,
  onSelect,
}: {
  state: PlayerState
  question: BattleQuestionView
  remainingMs: number
  chosenIndex: number | null
  submitting: number | null
  answerError: string
  onSelect: (choiceIndex: number) => void
}) {
  const limitMs = question.limitMs || state.timerSeconds * 1000 || 20000
  const pct = Math.max(0, Math.min(100, (remainingMs / limitMs) * 100))
  const secs = secondsLeft(remainingMs)
  const paused = state.paused || question.paused
  const low = !paused && remainingMs <= 5000
  const timeUp = remainingMs <= 0
  const locked = chosenIndex !== null || state.me.answered
  const disableAll = locked || paused || timeUp || submitting !== null

  const timerText = paused ? 'Paused' : timeUp ? '0s' : `${secs}s`
  const timerColor = paused ? 'text-yellow-deep' : low ? 'text-coral-deep' : 'text-violet-deep'
  const barColor = paused ? 'bg-yellow' : low ? 'bg-coral' : 'bg-violet'

  return (
    <>
      <section className="card-surface p-gutter-md flex flex-col gap-2" aria-label="Question progress and timer">
        <div className="flex items-center justify-between gap-gutter-sm">
          <span className="pill bg-violet-soft text-on-violet-soft border-2 border-violet">
            <Icon name={TYPE_ICONS[question.type] || 'quiz'} className="text-label-md" /> {questionTypeLabel(question.type)}
          </span>
          <span className="font-label text-label-sm text-ink-muted uppercase tracking-wider tabular-nums">
            Question {question.number} of {question.total}
          </span>
          <span
            role="timer"
            aria-label={paused ? 'Timer paused' : `${secs} seconds remaining`}
            className={`font-code text-headline-sm tabular-nums min-w-[54px] text-right ${timerColor}`}
          >
            {timerText}
          </span>
        </div>
        <div className="h-3 rounded-full bg-cream-dim border border-cream-border overflow-hidden" aria-hidden="true">
          <div
            className={`h-full rounded-full ${barColor} ${paused ? '' : 'transition-[width] duration-150 ease-linear'}`}
            style={{ width: `${pct}%` }}
          />
        </div>
      </section>

      <section className="card-surface p-gutter-lg flex flex-col gap-gutter-sm">
        <h1 className="font-display text-headline-md text-ink text-balance">{question.prompt}</h1>
        {question.codeSnippet && (
          <pre className="rounded-xl bg-ink text-on-ink p-gutter-md font-code text-code-sm sm:text-code-md leading-6 overflow-x-auto whitespace-pre border-2 border-ink">
            {question.codeSnippet}
          </pre>
        )}
      </section>

      {paused && (
        <div
          role="status"
          className="rounded-xl bg-yellow-soft border-2 border-yellow text-on-yellow-soft px-4 py-3 font-body text-body-md flex items-center gap-2.5"
        >
          <Icon name="pause_circle" filled className="text-title-lg text-yellow-deep shrink-0" />
          <span>Paused by your teacher — hang tight. The timer resumes where it left off.</span>
        </div>
      )}

      <section className="flex flex-col gap-gutter-sm" aria-label="Answer choices">
        {question.options.map((option, index) => {
          const tone = OPTION_TONES[index % OPTION_TONES.length]
          const selected = chosenIndex === index
          const dimmed = chosenIndex !== null && !selected
          return (
            <button
              key={index}
              type="button"
              onClick={() => onSelect(index)}
              disabled={disableAll}
              aria-pressed={selected}
              className={`w-full text-left rounded-xl border-2 border-b-4 p-3 sm:p-4 flex items-center gap-gutter-sm sm:gap-gutter-md transition-all duration-state-change ease-state-change active:translate-y-0.5 active:border-b-2 disabled:cursor-default ${tone.solid} ${
                selected ? 'ring-4 ring-ink ring-offset-2 ring-offset-cream' : ''
              } ${dimmed ? 'opacity-40' : ''} ${disableAll && !selected ? 'opacity-60' : ''} ${
                submitting === index ? 'animate-pulse' : ''
              }`}
            >
              <span
                className={`w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-light-surface-container-lowest text-ink flex items-center justify-center font-display text-title-lg shrink-0 border-2 ${
                  selected ? 'border-ink' : 'border-transparent'
                }`}
              >
                {letterFor(index)}
              </span>
              <span
                className={`font-code text-code-md sm:text-title-md flex-1 min-w-0 whitespace-pre-wrap break-words ${
                  question.type === 'arrange_code' ? 'leading-6' : ''
                }`}
              >
                {option}
              </span>
              <Icon
                name={selected ? 'check_circle' : OPTION_SHAPES[index % OPTION_SHAPES.length]}
                filled={selected}
                className="text-title-lg sm:text-headline-sm opacity-80 shrink-0"
              />
            </button>
          )
        })}
      </section>

      {answerError && (
        <div
          role="alert"
          className="rounded-lg bg-coral-soft border-2 border-coral text-on-coral-soft px-3.5 py-3 font-body text-body-md flex items-start gap-2"
        >
          <Icon name="error" className="text-title-md shrink-0" /> <span>{answerError}</span>
        </div>
      )}

      {locked ? (
        <div
          role="status"
          className="rounded-xl bg-mint-soft border-2 border-mint text-on-mint-soft p-gutter-md flex items-start gap-gutter-sm"
        >
          <Icon name="lock" filled className="text-title-lg text-mint-deep shrink-0" />
          <div>
            <p className="font-headline text-title-md">Answer locked in!</p>
            <p className="font-body text-body-sm">
              You picked {chosenIndex !== null ? letterFor(chosenIndex) : 'your answer'}. One answer per question — look at the
              projector while your teacher reveals the answer.
            </p>
          </div>
        </div>
      ) : timeUp ? (
        <div
          role="status"
          className="rounded-xl bg-yellow-soft border-2 border-yellow text-on-yellow-soft p-gutter-md flex items-center gap-2.5 font-body text-body-md"
        >
          <Icon name="timer_off" className="text-title-lg text-yellow-deep shrink-0" />
          <span>Time&apos;s up! Waiting for the reveal…</span>
        </div>
      ) : !paused ? (
        <p className="font-body text-body-sm text-ink-muted text-center">
          Tap the answer you think is right. Once you tap, it&apos;s locked in — faster correct answers score more points (500 +
          up to 500 speed bonus).
        </p>
      ) : null}
    </>
  )
}

// ---------------------------------------------------------------------------
// Reveal / result
// ---------------------------------------------------------------------------

function ResultView({ state, question }: { state: PlayerState; question: BattleQuestionView }) {
  const me = state.me
  const answer = me.answer
  const skipped = Boolean(question.skipped)
  const correctIndex = question.correctIndex ?? 0
  const correctOption = question.options[correctIndex] ?? ''
  const wasCorrect = !skipped && answer?.correct === true
  const answeredWrong = !skipped && Boolean(answer) && answer?.correct === false
  const isLast = question.number >= question.total
  const rows = state.leaderboard
  const inTop = rows.some((row) => sameNickname(row.nickname, me.nickname))

  const bannerClass = skipped
    ? 'bg-yellow-soft border-yellow text-on-yellow-soft'
    : wasCorrect
      ? 'bg-mint border-mint-deep text-on-mint'
      : answeredWrong
        ? 'bg-coral border-coral-deep text-on-coral'
        : 'bg-violet-soft border-violet text-on-violet-soft'
  const iconName = skipped ? 'skip_next' : wasCorrect ? 'check_circle' : answeredWrong ? 'cancel' : 'timer_off'

  return (
    <>
      <section
        className={`rounded-xl border-2 border-b-4 p-gutter-lg flex flex-col items-center text-center gap-1 ${bannerClass}`}
        aria-live="polite"
      >
        <Icon name={iconName} filled className="text-display-lg" />
        <p className="font-label text-label-md uppercase tracking-[0.18em] opacity-80">
          {skipped ? 'Question skipped' : wasCorrect ? 'Correct!' : answeredWrong ? 'Not quite' : 'Time ran out'}
        </p>
        {!skipped && (
          <p className="font-display text-display-lg-mobile">
            {wasCorrect ? `+${formatNumber(answer?.points ?? 0)} pts` : '+0 pts'}
          </p>
        )}
        <p className="font-body text-body-md max-w-md">
          {skipped
            ? 'Your teacher skipped this question, so nobody scored and streaks are unchanged.'
            : wasCorrect
              ? `You picked ${letterFor(answer?.choiceIndex ?? 0)}.${
                  (me.streak || 0) >= 2 ? ` That's ${me.streak} correct in a row!` : ''
                }`
              : answeredWrong
                ? `You picked ${letterFor(answer?.choiceIndex ?? 0)}. The correct answer is ${letterFor(correctIndex)}.`
                : `You didn't lock in an answer before the timer ran out. The correct answer is ${letterFor(correctIndex)}.`}
        </p>
      </section>

      <section className="card-surface p-gutter-lg flex flex-col gap-gutter-sm">
        <p className="font-body text-body-sm text-ink-muted">{question.prompt}</p>
        <div className="rounded-lg bg-mint-soft border-2 border-mint p-gutter-sm flex items-start gap-gutter-sm">
          <span className="w-8 h-8 rounded-full bg-mint text-on-mint border-2 border-mint-deep font-display text-label-md flex items-center justify-center shrink-0">
            {letterFor(correctIndex)}
          </span>
          <div className="min-w-0 flex-1">
            <p className="font-label text-label-sm text-mint-deep uppercase tracking-wider">Correct answer</p>
            <code className="font-code text-code-md text-ink whitespace-pre-wrap break-words">{correctOption}</code>
          </div>
          <Icon name="check_circle" filled className="text-title-lg text-mint-deep shrink-0" />
        </div>
        <div className="rounded-lg bg-cream border-2 border-cream-border p-gutter-sm flex items-start gap-gutter-sm">
          <YutaAvatar mood="teaching" className="w-12 h-12 shrink-0" />
          <div className="min-w-0">
            <p className="font-label text-label-md text-ink">
              Yuta&apos;s Quick Tip <span className="font-label text-label-sm text-violet-deep">· Yuta · AI</span>
            </p>
            <p className="font-body text-body-md text-ink-muted">
              {question.tip || 'Explain to a neighbour why the correct answer works — teaching it is the fastest way to remember it!'}
            </p>
          </div>
        </div>
      </section>

      <section className="card-surface p-gutter-lg flex flex-col gap-gutter-sm" aria-label="Leaderboard">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-title-lg text-ink flex items-center gap-1.5">
            <Icon name="leaderboard" filled className="text-title-lg text-violet-deep" /> Leaderboard
          </h2>
          <span className="pill bg-violet-soft text-on-violet-soft border-2 border-violet tabular-nums">
            Your rank: #{me.rank} of {me.totalPlayers}
          </span>
        </div>
        <ol className="flex flex-col gap-1.5">
          {rows.map((row) => {
            const mine = sameNickname(row.nickname, me.nickname)
            return (
              <li
                key={`${row.rank}-${row.nickname}`}
                className={`rounded-lg border-2 border-b-4 px-3 py-2 flex items-center gap-2.5 ${rankRowClass(row.rank, mine)}`}
              >
                <span
                  className={`w-7 h-7 rounded-full border-2 flex items-center justify-center font-display text-label-md tabular-nums shrink-0 ${rankBadgeClass(row.rank)}`}
                >
                  {row.rank}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="font-label text-title-md text-ink truncate">
                    {row.nickname}
                    {mine ? ' (you)' : ''}
                  </p>
                  <p className="font-label text-label-sm text-ink-muted">
                    {row.correctCount} correct · +{formatNumber(row.score)} pts
                  </p>
                </div>
                <span className="font-code text-code-md text-ink tabular-nums shrink-0">{formatNumber(row.score)}</span>
              </li>
            )
          })}
          {!inTop && (
            <li className="rounded-lg border-2 border-b-4 px-3 py-2 flex items-center gap-2.5 bg-violet-soft border-violet ring-2 ring-ink">
              <span className="w-7 h-7 rounded-full border-2 flex items-center justify-center font-display text-label-md tabular-nums shrink-0 bg-light-surface-container-lowest text-ink border-cream-border">
                {me.rank}
              </span>
              <div className="min-w-0 flex-1">
                <p className="font-label text-title-md text-ink truncate">{me.nickname} (you)</p>
                <p className="font-label text-label-sm text-ink-muted">
                  {me.correctCount} correct · +{formatNumber(me.score)} pts
                </p>
              </div>
              <span className="font-code text-code-md text-ink tabular-nums shrink-0">{formatNumber(me.score)}</span>
            </li>
          )}
        </ol>
        <p className="font-body text-body-sm text-ink-muted text-center flex items-center justify-center gap-1.5">
          <Icon name="sync" className="text-title-md text-violet-deep animate-spin" /> Waiting for your teacher to{' '}
          {isLast ? 'finish the battle' : 'continue to the next question'}…
        </p>
      </section>
    </>
  )
}

// ---------------------------------------------------------------------------
// Final results
// ---------------------------------------------------------------------------

function EndedView({ state }: { state: PlayerState }) {
  const { user } = useAuth()
  const me = state.me
  const isStudent = user?.role === 'student'
  const rows = state.leaderboard
  const inTop = rows.some((row) => sameNickname(row.nickname, me.nickname))
  const total = state.questionCount
  const placeTitle = me.rank === 1 ? 'Champion!' : `${ordinal(me.rank)} Place`
  const podiumTone =
    me.rank === 1
      ? 'bg-yellow-soft border-yellow text-on-yellow-soft'
      : me.rank <= 3
        ? 'bg-mint-soft border-mint text-on-mint-soft'
        : 'bg-violet-soft border-violet text-on-violet-soft'

  return (
    <>
      <section
        className={`rounded-xl border-2 border-b-4 p-gutter-lg flex flex-col items-center text-center gap-gutter-sm ${podiumTone}`}
        aria-live="polite"
      >
        <span className="w-16 h-16 rounded-full bg-light-surface-container-lowest border-2 border-ink border-b-4 flex items-center justify-center">
          <Icon
            name={me.rank <= 3 ? 'emoji_events' : 'military_tech'}
            filled
            className={`text-display-lg-mobile ${me.rank <= 3 ? 'text-yellow-deep' : 'text-violet-deep'}`}
          />
        </span>
        <p className="font-label text-label-md uppercase tracking-[0.18em] opacity-80">Battle complete</p>
        <h1 className="font-display text-headline-lg text-ink">{placeTitle}</h1>
        <p className="font-body text-body-md text-ink-muted">
          {me.nickname} · {state.title}
        </p>
        <div className="flex flex-wrap items-center justify-center gap-2">
          <span className="pill bg-light-surface-container-lowest text-ink border-2 border-ink tabular-nums">
            <Icon name="star" filled className="text-label-md text-violet-deep" /> {formatNumber(me.score)} pts
          </span>
          <span className="pill bg-light-surface-container-lowest text-ink border-2 border-ink tabular-nums">
            <Icon name="check_circle" filled className="text-label-md text-mint-deep" /> {me.correctCount} / {total} correct
          </span>
          <span className="pill bg-light-surface-container-lowest text-ink border-2 border-ink tabular-nums">
            <Icon name="group" filled className="text-label-md text-violet-deep" /> #{me.rank} of {me.totalPlayers}
          </span>
        </div>
      </section>

      {me.xpAwarded > 0 ? (
        <section className="rounded-xl bg-mint-soft border-2 border-mint border-b-4 p-gutter-md flex items-center gap-gutter-md">
          <span className="w-11 h-11 rounded-full bg-mint text-on-mint border-2 border-mint-deep flex items-center justify-center shrink-0">
            <Icon name="bolt" filled className="text-title-lg" />
          </span>
          <div>
            <p className="font-headline text-headline-sm text-on-mint-soft">+{me.xpAwarded} bonus XP added to your account!</p>
            <p className="font-body text-body-sm text-on-mint-soft/80">
              Signed-in students keep their battle XP. Guests play for fun.
            </p>
          </div>
        </section>
      ) : (
        <section className="rounded-xl bg-yellow-soft border-2 border-yellow border-b-4 p-gutter-md flex items-start gap-gutter-md">
          <span className="w-11 h-11 rounded-full bg-yellow text-on-yellow border-2 border-yellow-deep flex items-center justify-center shrink-0">
            <Icon name="person" filled className="text-title-lg" />
          </span>
          <div>
            <p className="font-headline text-headline-sm text-on-yellow-soft">
              {isStudent ? 'No bonus XP this time' : 'Playing as a guest — score not saved to progress'}
            </p>
            <p className="font-body text-body-sm text-on-yellow-soft/80">
              {isStudent
                ? 'Great game! Keep an eye on your XP on the Home screen.'
                : `Guests play for fun and their scores never affect mastery. Sign in as a student before the next battle to earn +${state.xpBonus} bonus XP!`}
            </p>
          </div>
        </section>
      )}

      <section className="card-surface p-gutter-md flex items-center gap-gutter-md">
        <YutaAvatar mood="celebrating" className="w-14 h-14 shrink-0" />
        <p className="font-body text-body-md text-ink">
          {me.rank === 1
            ? `“Amazing work, ${me.nickname}! You topped the leaderboard — keep that Python brain sharp.”`
            : total > 0 && me.correctCount === total
              ? `“Perfect score, ${me.nickname}! Every answer was right — fantastic focus.”`
              : `“Great effort, ${me.nickname}! Every question made your Python thinking stronger. See you in the next battle!”`}
        </p>
      </section>

      <section className="card-surface p-gutter-lg flex flex-col gap-gutter-sm" aria-label="Final leaderboard">
        <div className="flex items-center justify-between gap-gutter-sm">
          <h2 className="font-headline text-title-lg text-ink flex items-center gap-1.5">
            <Icon name="leaderboard" filled className="text-title-lg text-violet-deep" /> Final leaderboard
          </h2>
          <span className="pill bg-cream border-2 border-cream-border text-ink-muted tabular-nums">
            {me.totalPlayers} player{me.totalPlayers === 1 ? '' : 's'}
          </span>
        </div>
        <ol className="flex flex-col gap-1.5">
          {rows.map((row) => (
            <FinalRow key={`${row.rank}-${row.nickname}`} row={row} mine={sameNickname(row.nickname, me.nickname)} total={total} />
          ))}
          {!inTop && (
            <FinalRow
              row={{ rank: me.rank, nickname: me.nickname, score: me.score, correctCount: me.correctCount }}
              mine
              total={total}
            />
          )}
        </ol>
        <p className="font-body text-body-sm text-ink-subtle text-center flex items-center justify-center gap-1.5">
          <Icon name="lock_clock" className="text-title-md text-ink-subtle" /> This Game PIN has expired — this battle is closed.
        </p>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-sm pb-gutter-sm">
        <Link to="/battle/join" onClick={() => clearBattleSession()} className={VIOLET_LINK_BUTTON}>
          <Icon name="swords" className="text-title-md" /> Join another battle
        </Link>
        {isStudent ? (
          <Link to="/home" onClick={() => clearBattleSession()} className={WHITE_LINK_BUTTON}>
            <Icon name="home" className="text-title-md" /> Back to Home
          </Link>
        ) : (
          <Link to="/" onClick={() => clearBattleSession()} className={WHITE_LINK_BUTTON}>
            <Icon name="home" className="text-title-md" /> IDEArena Home
          </Link>
        )}
      </div>
    </>
  )
}

function FinalRow({ row, mine, total }: { row: LeaderboardRow; mine: boolean; total: number }) {
  return (
    <li className={`rounded-lg border-2 border-b-4 px-3 py-2 flex items-center gap-2.5 ${rankRowClass(row.rank, mine)}`}>
      <span
        className={`w-8 h-8 rounded-full border-2 flex items-center justify-center font-display text-label-md tabular-nums shrink-0 ${rankBadgeClass(
          row.rank
        )}`}
      >
        {row.rank}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-label text-title-md text-ink truncate">
          {row.nickname}
          {mine ? ' (you)' : ''}
        </p>
        <p className="font-label text-label-sm text-ink-muted">
          {row.correctCount} / {total} correct
        </p>
      </div>
      <span className="font-code text-code-md text-ink tabular-nums shrink-0">{formatNumber(row.score)} pts</span>
    </li>
  )
}
