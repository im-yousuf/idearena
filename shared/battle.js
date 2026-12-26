/**
 * Shared Battle rules (PRD §10, §14, §15):
 * - Question types: multiple choice, true/false, predict output, fix the bug, arrange code.
 * - Wrong answers score 0. Correct answers score 500 + up to 500 for speed.
 * - One answer per question; the correct answer stays hidden until the reveal.
 * - Guests (no account) play with a nickname; their score never becomes mastery or XP.
 */

export const QUESTION_TYPES = [
  { id: 'multiple_choice', label: 'Multiple Choice', icon: 'checklist' },
  { id: 'true_false', label: 'True / False', icon: 'rule' },
  { id: 'predict_output', label: 'Predict Output', icon: 'terminal' },
  { id: 'fix_bug', label: 'Fix the Bug', icon: 'bug_report' },
  { id: 'arrange_code', label: 'Arrange Code', icon: 'reorder' },
]

export const QUESTION_TYPE_IDS = QUESTION_TYPES.map((t) => t.id)

export const TIMER_OPTIONS = [10, 15, 20, 30, 45]
export const DEFAULT_TIMER_SECONDS = 20
export const MIN_TIME_SECONDS = 5
export const MAX_TIME_SECONDS = 120

export const BASE_POINTS = 500
export const SPEED_POINTS = 500
export const BATTLE_BONUS_XP = 100

export const ANSWER_LETTERS = ['A', 'B', 'C', 'D', 'E', 'F']

export const OPTION_TONES = ['violet', 'mint', 'yellow', 'coral', 'violet', 'mint']

export function questionTypeLabel(type) {
  return QUESTION_TYPES.find((t) => t.id === type)?.label || 'Question'
}

/** 500 for a correct answer + up to 500 for speed (remaining time). Wrong = 0. */
export function scoreAnswer({ correct, remainingMs, limitMs }) {
  if (!correct) return 0
  const limit = Number(limitMs) || 0
  const ratio = limit > 0 ? Math.min(1, Math.max(0, (Number(remainingMs) || 0) / limit)) : 0
  return BASE_POINTS + Math.round(SPEED_POINTS * ratio)
}

function cleanText(value) {
  return String(value ?? '').replace(/\r\n/g, '\n')
}

/** Validate full quiz metadata; returns { meta } or { error }. */
export function normalizeQuizMeta(input = {}) {
  const title = String(input.title ?? '').trim()
  if (title.length < 3) return { error: 'Give the quiz a title (at least 3 characters).' }
  if (title.length > 80) return { error: 'Keep the quiz title under 80 characters.' }

  const description = String(input.description ?? '').trim()
  if (description.length > 200) return { error: 'Keep the quiz description under 200 characters.' }

  const timerSeconds = input.timerSeconds === undefined || input.timerSeconds === null || input.timerSeconds === ''
    ? DEFAULT_TIMER_SECONDS
    : Number(input.timerSeconds)
  if (!Number.isInteger(timerSeconds) || timerSeconds < MIN_TIME_SECONDS || timerSeconds > MAX_TIME_SECONDS) {
    return { error: `Timer must be between ${MIN_TIME_SECONDS} and ${MAX_TIME_SECONDS} seconds.` }
  }

  let classId = null
  if (input.classId !== undefined && input.classId !== null && input.classId !== '') {
    classId = Number(input.classId)
    if (!Number.isInteger(classId) || classId < 1) return { error: 'Choose a valid class.' }
  }

  return { meta: { title, description, timerSeconds, classId } }
}

/** Validate a complete question; returns { question } or { error }. */
export function normalizeQuestion(input = {}) {
  const type = String(input.type ?? '').trim()
  if (!QUESTION_TYPE_IDS.includes(type)) return { error: 'Choose a question type.' }

  const prompt = String(input.prompt ?? '').trim()
  if (prompt.length < 3) return { error: 'Write the question prompt.' }
  if (prompt.length > 280) return { error: 'Keep the question prompt under 280 characters.' }

  const codeSnippet = cleanText(input.codeSnippet).trimEnd()
  if (codeSnippet.length > 2000) return { error: 'Keep the code snippet under 2000 characters.' }

  let options
  if (type === 'true_false') {
    options = ['True', 'False']
  } else {
    if (!Array.isArray(input.options)) return { error: 'Add at least two answer choices.' }
    options = input.options.map((o) => cleanText(o).trim())
    if (options.length < 2 || options.length > 6) return { error: 'Add between 2 and 6 answer choices.' }
    if (options.some((o) => !o)) return { error: 'Fill in every answer choice or remove the empty one.' }
    if (options.some((o) => o.length > 160)) return { error: 'Keep each answer choice under 160 characters.' }
    const seen = new Set()
    for (const option of options) {
      const key = option.toLowerCase()
      if (seen.has(key)) return { error: 'Answer choices must be different from each other.' }
      seen.add(key)
    }
  }

  const correctIndex = Number(input.correctIndex)
  if (!Number.isInteger(correctIndex) || correctIndex < 0 || correctIndex >= options.length) {
    return { error: 'Mark which answer choice is correct.' }
  }

  const tip = cleanText(input.tip).trim()
  if (tip.length > 300) return { error: 'Keep the quick tip under 300 characters.' }

  let timeLimitSec = null
  if (input.timeLimitSec !== undefined && input.timeLimitSec !== null && input.timeLimitSec !== '') {
    timeLimitSec = Number(input.timeLimitSec)
    if (!Number.isInteger(timeLimitSec) || timeLimitSec < MIN_TIME_SECONDS || timeLimitSec > MAX_TIME_SECONDS) {
      return { error: `Question time limit must be between ${MIN_TIME_SECONDS} and ${MAX_TIME_SECONDS} seconds.` }
    }
  }

  return { question: { type, prompt, codeSnippet, options, correctIndex, tip, timeLimitSec } }
}

/** Nickname rules for battle players (no account needed). */
export function validateNickname(raw) {
  const nickname = String(raw ?? '').replace(/\s+/g, ' ').trim()
  if (nickname.length < 2 || nickname.length > 16) return { error: 'Nickname must be 2–16 characters.' }
  if (!/^[A-Za-z0-9][A-Za-z0-9 ._-]*$/.test(nickname)) {
    return { error: 'Use letters, numbers, spaces, dots, dashes or underscores only.' }
  }
  return { nickname }
}

/** Keep only the six digits of a Game PIN. */
export function normalizePin(raw) {
  return String(raw ?? '').replace(/\D/g, '').slice(0, 6)
}

/**
 * Sort active players for the leaderboard and attach 1-based ranks.
 * Expects DB rows with score, correct_count, joined_at and id.
 * Ties: more correct answers first, then whoever joined earlier, then lower id.
 */
export function sortLeaderboard(players) {
  return [...players]
    .sort((a, b) =>
      (b.score - a.score) ||
      (b.correct_count - a.correct_count) ||
      (a.joined_at - b.joined_at) ||
      (a.id - b.id))
    .map((p, index) => ({ ...p, rank: index + 1 }))
}
