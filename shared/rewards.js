/**
 * Rewards rules shared by server and client (PRD §13).
 * XP comes from lesson steps, game stars and battles; levels grow with XP;
 * badges are earned once and stored; Yuta outfits unlock with levels.
 * Nothing here is bought with money.
 */

export const XP_PER_LEVEL = 300
export const LEVEL_TITLES = ['Beginner', 'Explorer', 'Builder', 'Problem Solver', 'Loop Wrangler', 'Code Captain', 'Python Pro', 'Arena Master']

export function levelFromXp(xp) {
  return 1 + Math.floor(Math.max(0, Number(xp) || 0) / XP_PER_LEVEL)
}

export function levelTitle(level) {
  return LEVEL_TITLES[Math.min(LEVEL_TITLES.length - 1, Math.max(0, level - 1))]
}

export function levelProgress(xp) {
  const safe = Math.max(0, Number(xp) || 0)
  const level = levelFromXp(safe)
  const into = safe % XP_PER_LEVEL
  return {
    level,
    title: levelTitle(level),
    into,
    span: XP_PER_LEVEL,
    pct: Math.round((into / XP_PER_LEVEL) * 100),
    nextLevel: level + 1,
    xpToNext: XP_PER_LEVEL - into,
    nextLevelAt: level * XP_PER_LEVEL,
  }
}

export const BADGES = [
  {
    id: 'first_program',
    name: 'First Program',
    description: 'Get your first lesson step passing.',
    hint: 'Open Lesson 1 and run a passing print() program.',
    icon: 'code',
    tone: 'violet',
  },
  {
    id: 'bug_squasher',
    name: 'Bug Squasher',
    description: 'Earn 3 stars on any Robot Maze level.',
    hint: 'Three stars need a solve, target size and no hints.',
    icon: 'bug_report',
    tone: 'coral',
  },
  {
    id: 'loop_master',
    name: 'Loop Master',
    description: 'Earn 3 stars on any Farm Bot level.',
    hint: 'Farm Bot opens after you finish three Robot Maze levels.',
    icon: 'autorenew',
    tone: 'mint',
  },
  {
    id: 'seven_day_streak',
    name: 'Seven-Day Streak',
    description: 'Reach a 7-day practice streak.',
    hint: 'Reach your daily goal on seven days in a row.',
    icon: 'local_fire_department',
    tone: 'coral',
  },
  {
    id: 'battle_champion',
    name: 'Battle Champion',
    description: 'Finish #1 in a live class battle.',
    hint: 'Join a class battle as a signed-in student and top the podium.',
    icon: 'emoji_events',
    tone: 'yellow',
  },
]

export const BADGE_IDS = BADGES.map((badge) => badge.id)

/** Pure rule check: which badges does this student's record qualify for right now? */
export function evaluateBadges(stats) {
  const s = stats || {}
  const earned = []
  if ((s.stepsPassed || 0) > 0) earned.push('first_program')
  if ((s.mazeThreeStar || 0) > 0) earned.push('bug_squasher')
  if ((s.farmThreeStar || 0) > 0) earned.push('loop_master')
  if ((s.bestStreak || 0) >= 7) earned.push('seven_day_streak')
  if ((s.battleWins || 0) > 0) earned.push('battle_champion')
  return earned
}

export const YUTA_OUTFITS = [
  {
    id: 'classic',
    name: 'Classic Yuta',
    minLevel: 1,
    icon: 'smart_toy',
    description: 'The original friendly robot coder.',
    accessory: '⚡',
    tint: '',
  },
  {
    id: 'explorer',
    name: 'Explorer Yuta',
    minLevel: 2,
    icon: 'explore',
    description: 'A mint-tinted gear for curious minds who love to test ideas.',
    accessory: '🧭',
    tint: 'hue-rotate(95deg) saturate(1.15)',
  },
  {
    id: 'scholar',
    name: 'Scholar Yuta',
    minLevel: 3,
    icon: 'school',
    description: 'A violet glow for deep thinkers who explain their code.',
    accessory: '📚',
    tint: 'hue-rotate(215deg) saturate(1.2)',
  },
  {
    id: 'champion',
    name: 'Champion Yuta',
    minLevel: 5,
    icon: 'military_tech',
    description: 'A golden shine for arena champions and streak keepers.',
    accessory: '🏆',
    tint: 'sepia(0.55) saturate(3.2) hue-rotate(-18deg)',
  },
]

export function outfitById(id) {
  return YUTA_OUTFITS.find((outfit) => outfit.id === id) || YUTA_OUTFITS[0]
}

export function isOutfitUnlocked(outfit, level) {
  return level >= (outfit?.minLevel || 1)
}

export function outfitForLevel(level, preferredId) {
  const preferred = outfitById(preferredId)
  if (isOutfitUnlocked(preferred, level)) return preferred
  return YUTA_OUTFITS[0]
}

/** Lesson mastery 0–100: completed = 100, otherwise steps done (70%) + share of attempts passed (30%). */
export function lessonMastery({ stepsDone = 0, stepsTotal = 5, completed = false, attemptsPassed = 0, attemptsTotal = 0 } = {}) {
  if (completed) return 100
  const stepPart = stepsTotal > 0 ? Math.min(1, Math.max(0, stepsDone) / stepsTotal) : 0
  const passRate = attemptsTotal > 0 ? Math.min(1, Math.max(0, attemptsPassed) / attemptsTotal) : 0
  return Math.max(0, Math.min(99, Math.round(stepPart * 70 + passRate * 30)))
}

/** Game concepts shown next to lessons on mastery views. */
export const GAME_CONCEPTS = [
  { id: 'robot-maze', label: 'Robot Maze', concept: 'Sequence', icon: 'route' },
  { id: 'farm-bot', label: 'Farm Bot', concept: 'Loops', icon: 'agriculture' },
  { id: 'pixel-painter', label: 'Pixel Painter', concept: 'Nested loops', icon: 'image' },
  { id: 'snake-coder', label: 'Snake Coder', concept: 'While loops', icon: 'extension' },
  { id: 'treasure-hunter', label: 'Treasure Hunter', concept: 'Conditions & loops', icon: 'key' },
  { id: 'password-forge', label: 'Password Forge', concept: 'Strings', icon: 'vault' },
  { id: 'inventory-quest', label: 'Inventory Quest', concept: 'Lists & dictionaries', icon: 'inventory' },
  { id: 'code-jigsaw', label: 'Code Jigsaw', concept: 'Program flow', icon: 'widgets' },
  { id: 'missing-piece', label: 'Missing Piece', concept: 'Syntax', icon: 'edit_note' },
  { id: 'bug-hunt', label: 'Bug Hunt', concept: 'Debugging', icon: 'bug_report' },
  { id: 'variable-vault', label: 'Variable Vault', concept: 'Variables', icon: 'lock' },
  { id: 'output-oracle', label: 'Output Oracle', concept: 'Reading code', icon: 'terminal' },
  { id: 'type-sorter', label: 'Type Sorter', concept: 'Data types', icon: 'sort' },
  { id: 'gatekeeper', label: 'Gatekeeper', concept: 'Conditions', icon: 'castle' },
  { id: 'bridge-builder', label: 'Bridge Builder', concept: 'Functions', icon: 'architecture' },
  { id: 'drone-delivery', label: 'Drone Delivery', concept: 'Functions', icon: 'flight' },
]

/** 0–100 mastery for a game from its levels (Phase 1–2 paths have 10 levels, 3 stars each). */
export function gameMastery(rows, maxLevels = 10) {
  if (!rows || !rows.length) return 0
  const stars = rows.reduce((sum, row) => sum + (Number(row.stars) || 0), 0)
  return Math.max(0, Math.min(100, Math.round((stars / (maxLevels * 3)) * 100)))
}

/** Mastery band keeps meaning off colour alone (PRD §14): label + tone used by charts. */
export function masteryBand(value) {
  const v = Number(value) || 0
  if (v >= 80) return { id: 'strong', label: 'Strong', tone: 'mint' }
  if (v >= 55) return { id: 'developing', label: 'Developing', tone: 'violet' }
  if (v >= 30) return { id: 'needs', label: 'Needs practice', tone: 'yellow' }
  if (v > 0) return { id: 'stuck', label: 'Stuck', tone: 'coral' }
  return { id: 'none', label: 'No data', tone: 'neutral' }
}
