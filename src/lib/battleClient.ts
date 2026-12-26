import { useEffect, useRef, useState } from 'react'

/** Shared client types + helpers for the Battle UI (PRD §10). */

export type QuestionType = 'multiple_choice' | 'true_false' | 'predict_output' | 'fix_bug' | 'arrange_code'

export type QuizSummary = {
  id: number
  title: string
  description: string
  classId: number | null
  className: string
  timerSeconds: number
  questionCount: number
  questionTypes: string[]
  createdAt: string
  updatedAt: string
}

export type QuizQuestion = {
  id: number
  quizId?: number
  position: number
  type: QuestionType
  prompt: string
  codeSnippet: string
  options: string[]
  correctIndex: number
  tip: string
  timeLimitSec: number | null
}

export type QuizDetail = QuizSummary & { questions: QuizQuestion[] }

export type BankQuestion = QuizQuestion & { quizTitle: string }

export type BattleQuestionView = {
  index: number
  number: number
  total: number
  type: QuestionType
  prompt: string
  codeSnippet: string
  options: string[]
  limitMs: number
  timeLimitSec: number
  remainingMs: number
  paused: boolean
  correctIndex?: number
  tip?: string
  skipped?: boolean
}

export type BattleStatus = 'lobby' | 'question' | 'reveal' | 'ended'

export type HostPlayer = {
  id: number
  nickname: string
  score: number
  correctCount: number
  streak: number
  rank: number
  answered: boolean
  xpAwarded: number
}

export type HostState = {
  id: number
  quizId: number | null
  title: string
  topic: string
  className: string
  pin: string | null
  pinActive: boolean
  status: BattleStatus
  locked: boolean
  paused: boolean
  skipped: boolean
  questionCount: number
  currentIndex: number
  timerSeconds: number
  serverTime: number
  version: number
  xpBonus: number
  question: BattleQuestionView | null
  answerCount: number
  answerCounts: number[] | null
  players: HostPlayer[]
  totalPlayers: number
  finishedAt: number | null
}

export type LeaderboardRow = { rank: number; nickname: string; score: number; correctCount: number }

export type PlayerMe = {
  id: number
  nickname: string
  score: number
  correctCount: number
  streak: number
  rank: number
  totalPlayers: number
  answered: boolean
  answer: { choiceIndex: number; correct: boolean | null; points: number | null } | null
  xpAwarded: number
}

export type PlayerState = {
  id: number
  title: string
  topic: string
  className: string
  status: BattleStatus
  paused: boolean
  locked: boolean
  questionCount: number
  currentIndex: number
  timerSeconds: number
  serverTime: number
  version: number
  xpBonus: number
  question: BattleQuestionView | null
  me: PlayerMe
  leaderboard: LeaderboardRow[]
  roster?: string[]
}

export type BattleSession = {
  battleId: number
  pin: string
  token: string
  nickname: string
}

export const PLAYER_STORAGE_KEY = 'idearena:battle:player'

export function readBattleSession(): BattleSession | null {
  try {
    const raw = localStorage.getItem(PLAYER_STORAGE_KEY)
    if (!raw) return null
    const value = JSON.parse(raw) as Partial<BattleSession>
    if (!value || typeof value.battleId !== 'number' || typeof value.token !== 'string') return null
    return {
      battleId: value.battleId,
      pin: String(value.pin || ''),
      token: value.token,
      nickname: String(value.nickname || ''),
    }
  } catch {
    return null
  }
}

export function writeBattleSession(session: BattleSession) {
  try {
    localStorage.setItem(PLAYER_STORAGE_KEY, JSON.stringify(session))
  } catch {
    // Storage may be blocked (private mode); the battle still works for this tab.
  }
}

export function clearBattleSession() {
  try {
    localStorage.removeItem(PLAYER_STORAGE_KEY)
  } catch {
    // ignore
  }
}

export class ApiError extends Error {
  status: number
  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

/** Fetch JSON from the API; throws an ApiError carrying the server's friendly message and status. */
export async function apiJson<T>(url: string, init: RequestInit = {}): Promise<T> {
  const headers: Record<string, string> = { ...(init.headers as Record<string, string> | undefined) }
  if (init.body !== undefined && !headers['Content-Type']) headers['Content-Type'] = 'application/json'
  let response: Response
  try {
    response = await fetch(url, { credentials: 'include', ...init, headers })
  } catch {
    throw new ApiError('Could not reach the server. Check your connection and try again.', 0)
  }
  let data: unknown = null
  try {
    data = await response.json()
  } catch {
    data = null
  }
  if (!response.ok) {
    const message = (data as { error?: string } | null)?.error
    throw new ApiError(message || `Something went wrong (${response.status}). Please try again.`, response.status)
  }
  return data as T
}

/** Show a 6-digit PIN as "482 910" for classroom projection and phone keypads. */
export function formatPin(pin: string | number | null | undefined) {
  const digits = String(pin ?? '').replace(/\D/g, '').slice(0, 6)
  return digits.length > 3 ? `${digits.slice(0, 3)} ${digits.slice(3)}` : digits
}

/** Keep only digits in a PIN input and insert a space after the third digit. */
export function formatPinInput(raw: string) {
  return formatPin(raw)
}

export function secondsLeft(remainingMs: number) {
  return Math.max(0, Math.ceil(remainingMs / 1000))
}

export function formatNumber(value: number) {
  return Number(value || 0).toLocaleString('en-US')
}

/** Style tokens for the A–F answer cards used on projector and player screens. */
export const OPTION_TONES = [
  { solid: 'bg-violet text-on-violet border-violet-deep', soft: 'bg-violet-soft text-on-violet-soft border-violet', ring: 'ring-violet' },
  { solid: 'bg-mint text-on-mint border-mint-deep', soft: 'bg-mint-soft text-on-mint-soft border-mint', ring: 'ring-mint-deep' },
  { solid: 'bg-yellow text-on-yellow border-yellow-deep', soft: 'bg-yellow-soft text-on-yellow-soft border-yellow', ring: 'ring-yellow-deep' },
  { solid: 'bg-coral text-on-coral border-coral-deep', soft: 'bg-coral-soft text-on-coral-soft border-coral', ring: 'ring-coral-deep' },
  { solid: 'bg-violet text-on-violet border-violet-deep', soft: 'bg-violet-soft text-on-violet-soft border-violet', ring: 'ring-violet' },
  { solid: 'bg-mint text-on-mint border-mint-deep', soft: 'bg-mint-soft text-on-mint-soft border-mint', ring: 'ring-mint-deep' },
]

export const OPTION_SHAPES = ['change_history', 'square', 'circle', 'star', 'hexagon', 'pentagon']

/** Small colour rotation for nickname chips (projector lobby + student lobby). */
export const CHIP_TONES = [
  'bg-violet-soft text-on-violet-soft border-violet',
  'bg-mint-soft text-on-mint-soft border-mint',
  'bg-yellow-soft text-on-yellow-soft border-yellow',
  'bg-coral-soft text-on-coral-soft border-coral',
  'bg-light-surface-container-lowest text-ink border-cream-border',
  'bg-cream-dim text-ink border-cream-border',
]

/**
 * Count down a question locally from the latest server snapshot.
 * Re-anchors whenever a new snapshot arrives (SSE push) or the question changes.
 */
export function useRemainingMs(question: BattleQuestionView | null | undefined, version: number | undefined) {
  const [remaining, setRemaining] = useState(() => question?.remainingMs ?? 0)

  useEffect(() => {
    if (!question) {
      setRemaining(0)
      return
    }
    const anchor = question.remainingMs
    const startedAt = performance.now()
    setRemaining(anchor)
    if (question.paused) return
    const id = setInterval(() => {
      setRemaining(Math.max(0, anchor - (performance.now() - startedAt)))
    }, 100)
    return () => clearInterval(id)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [question?.remainingMs, question?.paused, question?.index, version])

  return remaining
}

/**
 * Subscribe to a battle's Server-Sent Events stream. The browser retries
 * automatically if the connection drops (e.g. school Wi-Fi blip). The stream is
 * closed for good once the finale state arrives (PIN expired, nothing more to send).
 */
export function useBattleStream(url: string | null, onState: (state: unknown) => void, onError?: () => void) {
  const callbackRef = useRef(onState)
  const errorRef = useRef(onError)
  callbackRef.current = onState
  errorRef.current = onError

  useEffect(() => {
    if (!url) return
    if (typeof EventSource === 'undefined') return
    const source = new EventSource(url, { withCredentials: true })
    const handleState = (event: Event) => {
      try {
        const payload = JSON.parse((event as MessageEvent).data) as { status?: string }
        callbackRef.current(payload)
        if (payload?.status === 'ended') source.close()
      } catch {
        // Ignore malformed frames; the next snapshot or reconnect will fix it.
      }
    }
    source.addEventListener('state', handleState)
    source.addEventListener('error', () => {
      errorRef.current?.()
    })
    return () => {
      source.removeEventListener('state', handleState)
      source.close()
    }
  }, [url])
}
