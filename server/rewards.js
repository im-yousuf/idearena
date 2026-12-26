/**
 * Rewards, notifications and preference helpers (PRD §5, §13).
 * Shared by the lesson/game routes (XP + badges) and battle routes (battle notifications).
 */
import { query, get, run } from './db.js'
import { BADGES, evaluateBadges, isOutfitUnlocked, levelFromXp, outfitById, outfitForLevel } from '../shared/rewards.js'
import { sortLeaderboard } from '../shared/battle.js'

export const DEFAULT_AVATAR = { animal: 2, accessory: 0 }

export const DEFAULT_SETTINGS = {
  theme: 'light',
  textSize: 'normal',
  reducedMotion: false,
  sound: true,
  language: 'en',
  outfit: 'classic',
  avatar: DEFAULT_AVATAR,
}

const THEMES = ['light', 'dark']
const TEXT_SIZES = ['normal', 'large', 'xlarge']
const LANGUAGES = ['en']
const MAX_AVATAR_ANIMAL = 18
const MAX_AVATAR_ACCESSORY = 14

function sanitizeAvatar(raw) {
  if (!raw || typeof raw !== 'object') return { ...DEFAULT_AVATAR }
  const animal = Number(raw.animal)
  const accessory = Number(raw.accessory)
  return {
    animal: Number.isInteger(animal) && animal >= 0 && animal <= MAX_AVATAR_ANIMAL ? animal : DEFAULT_AVATAR.animal,
    accessory: Number.isInteger(accessory) && accessory >= -1 && accessory <= MAX_AVATAR_ACCESSORY ? accessory : DEFAULT_AVATAR.accessory,
  }
}

export function sanitizeSettings(raw, level) {
  const out = { ...DEFAULT_SETTINGS, avatar: { ...DEFAULT_AVATAR } }
  const src = raw && typeof raw === 'object' ? raw : {}
  if (THEMES.includes(src.theme)) out.theme = src.theme
  if (TEXT_SIZES.includes(src.textSize)) out.textSize = src.textSize
  if (typeof src.reducedMotion === 'boolean') out.reducedMotion = src.reducedMotion
  if (typeof src.sound === 'boolean') out.sound = src.sound
  if (LANGUAGES.includes(src.language)) out.language = src.language
  if (typeof src.outfit === 'string' && outfitById(src.outfit).id === src.outfit) out.outfit = src.outfit
  out.outfit = outfitForLevel(level, out.outfit).id
  if (src.avatar !== undefined) out.avatar = sanitizeAvatar(src.avatar)
  return out
}

export async function readSettings(user) {
  const row = await get('SELECT data FROM user_settings WHERE user_id = ?', [user.id])
  let raw = {}
  try {
    raw = JSON.parse(row?.data || '{}')
  } catch {
    raw = {}
  }
  return sanitizeSettings(raw, levelFromXp(user.xp))
}

/** Patch settings. Returns { settings } or { error }. */
export async function writeSettings(user, patch) {
  const level = levelFromXp(user.xp)
  const current = await readSettings(user)
  const src = patch && typeof patch === 'object' ? patch : {}
  if (src.theme !== undefined && !THEMES.includes(src.theme)) return { error: 'Choose light or dark theme.' }
  if (src.textSize !== undefined && !TEXT_SIZES.includes(src.textSize)) return { error: 'Choose a valid text size.' }
  if (src.language !== undefined && !LANGUAGES.includes(src.language)) return { error: 'That language is not available yet.' }
  if (src.outfit !== undefined) {
    const wanted = outfitById(src.outfit)
    if (wanted.id !== src.outfit) return { error: 'That Yuta outfit does not exist.' }
    if (!isOutfitUnlocked(wanted, level)) {
      return { error: `${wanted.name} unlocks at level ${wanted.minLevel}. Keep learning to reach it!` }
    }
  }
  if (src.avatar !== undefined) {
    if (!src.avatar || typeof src.avatar !== 'object') return { error: 'Choose a valid avatar.' }
    const animal = Number(src.avatar.animal)
    const accessory = Number(src.avatar.accessory)
    if (!Number.isInteger(animal) || animal < 0 || animal > MAX_AVATAR_ANIMAL) return { error: 'Choose a valid avatar.' }
    if (!Number.isInteger(accessory) || accessory < -1 || accessory > MAX_AVATAR_ACCESSORY) return { error: 'Choose a valid accessory.' }
  }
  const next = sanitizeSettings({ ...current, ...src }, level)
  const now = new Date().toISOString()
  await run(
    `INSERT INTO user_settings (user_id, data, updated_at) VALUES (?, ?, ?)
     ON CONFLICT(user_id) DO UPDATE SET data = excluded.data, updated_at = excluded.updated_at`,
    [user.id, JSON.stringify(next), now]
  )
  return { settings: next }
}

// ---------------------------------------------------------------------------
// Notifications
// ---------------------------------------------------------------------------

export async function notify(userId, kind, message, dedupeKey = null) {
  if (!userId) return false
  if (dedupeKey) {
    const exists = await get('SELECT id FROM notifications WHERE user_id = ? AND dedupe_key = ?', [userId, dedupeKey])
    if (exists) return false
  }
  await run(
    'INSERT INTO notifications (user_id, kind, message, dedupe_key) VALUES (?, ?, ?, ?)',
    [userId, kind, String(message).slice(0, 280), dedupeKey]
  )
  return true
}

export async function notifyClassStudents(classId, kind, message, dedupeKey = null) {
  if (!classId) return 0
  const members = await query('SELECT student_id FROM class_members WHERE class_id = ?', [classId])
  let sent = 0
  for (const member of members) {
    const key = dedupeKey ? `${dedupeKey}:${member.student_id}` : null
    if (await notify(member.student_id, kind, message, key)) sent++
  }
  return sent
}

// ---------------------------------------------------------------------------
// Badges
// ---------------------------------------------------------------------------

export async function badgeStats(userId) {
  const stepsPassed = (await get('SELECT COALESCE(SUM(completed_steps), 0) AS n FROM lesson_progress WHERE student_id = ?', [userId])).n
  const mazeThreeStar = (await get("SELECT COUNT(*) AS n FROM game_progress WHERE student_id = ? AND game = 'robot-maze' AND stars >= 3", [userId])).n
  const farmThreeStar = (await get("SELECT COUNT(*) AS n FROM game_progress WHERE student_id = ? AND game = 'farm-bot' AND stars >= 3", [userId])).n
  const bestStreak = (await get('SELECT streak FROM users WHERE id = ?', [userId]))?.streak || 0

  // Championship: rank #1 on the final podium of an ended battle, against at least one other player.
  let battleWins = 0
  const playedBattles = await query('SELECT DISTINCT battle_id FROM battle_players WHERE user_id = ? AND removed = 0', [userId])
  for (const row of playedBattles) {
    const battle = await get('SELECT id, status FROM battles WHERE id = ?', [row.battle_id])
    if (!battle || battle.status !== 'ended') continue
    const players = await query('SELECT id, user_id, score, correct_count, joined_at FROM battle_players WHERE battle_id = ? AND removed = 0', [battle.id])
    if (players.length < 2) continue
    const top = sortLeaderboard(players)[0]
    if (top && top.user_id === userId) battleWins++
  }

  return { stepsPassed, mazeThreeStar, farmThreeStar, bestStreak, battleWins }
}

/**
 * Records any newly qualified badges for a student and sends a "badge earned"
 * notification for each one. Returns the list of newly earned badge ids.
 */
export async function syncBadges(userId) {
  if (!userId) return []
  const user = await get('SELECT id, role FROM users WHERE id = ?', [userId])
  if (!user || user.role !== 'student') return []
  const qualified = evaluateBadges(await badgeStats(userId))
  if (!qualified.length) return []
  const owned = new Set((await query('SELECT badge_id FROM user_badges WHERE user_id = ?', [userId])).map((row) => row.badge_id))
  const fresh = []
  for (const badgeId of qualified) {
    if (owned.has(badgeId)) continue
    const info = await run(
      'INSERT INTO user_badges (user_id, badge_id) VALUES (?, ?) ON CONFLICT DO NOTHING',
      [userId, badgeId]
    )
    if (info.changes) {
      fresh.push(badgeId)
      const badge = BADGES.find((b) => b.id === badgeId)
      if (badge) await notify(userId, 'badge', `Badge earned: ${badge.name} — ${badge.description}`, `badge:${badgeId}`)
    }
  }
  return fresh
}

export async function earnedBadges(userId) {
  const rows = await query('SELECT badge_id, earned_at FROM user_badges WHERE user_id = ?', [userId])
  const map = new Map(rows.map((row) => [row.badge_id, row.earned_at]))
  return BADGES.map((badge) => ({ ...badge, earned: map.has(badge.id), earnedAt: map.get(badge.id) || null }))
}
