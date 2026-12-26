/**
 * Admin content overrides (PRD §12): published edits to lesson text and game
 * level titles. Lesson tests and hints stay code-defined; admins can revise
 * the words students read, preview them, then publish.
 *
 * Override shapes:
 *   lesson { title?, goal?, steps: [{ title?, instruction? }] }
 *   game   { levels: { "<levelNumber>": { title } } }
 */
import { get, run } from './db.js'

async function readOverride(kind, refId) {
  const row = await get('SELECT data FROM content_overrides WHERE kind = ? AND ref_id = ?', [kind, refId])
  if (!row) return null
  try {
    const value = JSON.parse(row.data)
    return value && typeof value === 'object' ? value : null
  } catch {
    return null
  }
}

export async function lessonOverride(number) {
  return readOverride('lesson', number)
}

export async function gameOverride(gameId) {
  return readOverride('game', gameIndex(gameId))
}

export async function lessonWithOverride(lesson) {
  if (!lesson) return lesson
  const o = await lessonOverride(lesson.number)
  if (!o) return lesson
  return {
    ...lesson,
    title: o.title || lesson.title,
    goal: o.goal || lesson.goal,
    steps: lesson.steps.map((step, index) => ({
      ...step,
      title: o.steps?.[index]?.title || step.title,
      instruction: o.steps?.[index]?.instruction || step.instruction,
    })),
  }
}

export async function gameLevelTitle(gameId, levelNumber, fallback) {
  const o = await gameOverride(gameId)
  return o?.levels?.[String(levelNumber)]?.title || fallback
}

/** Stable numeric key for a game id (the content_overrides table keys on a number). */
export function gameIndex(gameId) {
  if (gameId === 'robot-maze') return 1
  if (gameId === 'farm-bot') return 2
  let hash = 0
  for (const ch of String(gameId)) hash = (hash * 31 + ch.charCodeAt(0)) % 100000
  return hash + 100
}

export async function saveOverride(kind, refId, data) {
  const now = new Date().toISOString()
  await run(
    `INSERT INTO content_overrides (kind, ref_id, data, updated_at) VALUES (?, ?, ?, ?)
     ON CONFLICT(kind, ref_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
    [kind, refId, JSON.stringify(data), now]
  )
}

export async function clearOverride(kind, refId) {
  const res = await run('DELETE FROM content_overrides WHERE kind = ? AND ref_id = ?', [kind, refId])
  return res.changes
}
