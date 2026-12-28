/**
 * Games hub metadata (PRD §8, §9).
 * Path 1: Robot Maze (unlocked by Lesson 1) -> Farm Bot (unlocks after 3 Robot Maze levels).
 * PRD §8: "Finishing three levels unlocks the next game on that path."
 */

export const GAMES_PATH_1 = [
  {
    id: 'robot-maze',
    title: 'Robot Maze',
    concept: 'Sequence & loops',
    difficulty: 'Easy → Hard',
    icon: 'route',
    tone: 'violet',
    route: '/games/robot-maze',
    available: true,
    unlockLesson: 1,
    levels: 10,
  },
  {
    id: 'farm-bot',
    title: 'Farm Bot',
    concept: 'Loops',
    difficulty: 'Easy → Hard',
    icon: 'agriculture',
    tone: 'mint',
    route: '/games/farm-bot',
    available: true,
    unlockAfterLevels: 3,
    unlockGame: 'robot-maze',
    levels: 10,
  },
  {
    id: 'pixel-painter',
    title: 'Pixel Painter',
    concept: 'Nested loops',
    difficulty: 'Easy → Hard',
    icon: 'image',
    tone: 'yellow',
    route: '/games/pixel-painter',
    available: true,
    unlockLesson: 5,
    levels: 10,
  },
  {
    id: 'snake-coder',
    title: 'Snake Coder',
    concept: 'While loops',
    difficulty: 'Easy → Hard',
    icon: 'extension',
    tone: 'coral',
    route: '/games/snake-coder',
    available: true,
    unlockLesson: 6,
    levels: 10,
  },
  {
    id: 'treasure-hunter',
    title: 'Treasure Hunter',
    concept: 'Conditions & loops',
    difficulty: 'Easy → Hard',
    icon: 'key',
    tone: 'coral',
    route: '/games/treasure-hunter',
    available: true,
    unlockLesson: 4,
    levels: 10,
  },
  {
    id: 'password-forge',
    title: 'Password Forge',
    concept: 'Strings',
    difficulty: 'Easy → Hard',
    icon: 'vault',
    tone: 'violet',
    route: '/games/password-forge',
    available: true,
    unlockLesson: 7,
    levels: 10,
  },
  {
    id: 'inventory-quest',
    title: 'Inventory Quest',
    concept: 'Lists & dictionaries',
    difficulty: 'Easy → Hard',
    icon: 'inventory',
    tone: 'mint',
    route: '/games/inventory-quest',
    available: true,
    unlockLesson: 8,
    levels: 10,
  },
  {
    id: 'bridge-builder',
    title: 'Bridge Builder',
    concept: 'Functions',
    difficulty: 'Easy → Hard',
    icon: 'architecture',
    tone: 'yellow',
    route: '/games/bridge-builder',
    available: true,
    unlockLesson: 9,
    levels: 10,
  },
  {
    id: 'drone-delivery',
    title: 'Drone Delivery',
    concept: 'Functions',
    difficulty: 'Easy → Hard',
    icon: 'flight',
    tone: 'mint',
    route: '/games/drone-delivery',
    available: true,
    unlockLesson: 9,
    levels: 10,
  },
  // Phase 4A — practice games that recur after lessons (PRD §6, §15).
  {
    id: 'code-jigsaw',
    title: 'Code Jigsaw',
    concept: 'Program flow',
    difficulty: 'Easy → Hard',
    icon: 'widgets',
    tone: 'violet',
    route: '/games/code-jigsaw',
    available: true,
    unlockLesson: 1,
    levels: 10,
  },
  {
    id: 'missing-piece',
    title: 'Missing Piece',
    concept: 'Syntax',
    difficulty: 'Easy → Hard',
    icon: 'edit_note',
    tone: 'yellow',
    route: '/games/missing-piece',
    available: true,
    unlockLesson: 1,
    levels: 10,
  },
  {
    id: 'bug-hunt',
    title: 'Bug Hunt',
    concept: 'Debugging',
    difficulty: 'Easy → Hard',
    icon: 'bug_report',
    tone: 'coral',
    route: '/games/bug-hunt',
    available: true,
    unlockLesson: 1,
    levels: 10,
  },
  // Phase 4C — variables, data types, conditions and reading code (PRD §6, §9).
  {
    id: 'variable-vault',
    title: 'Variable Vault',
    concept: 'Variables',
    difficulty: 'Easy → Hard',
    icon: 'lock',
    tone: 'mint',
    route: '/games/variable-vault',
    available: true,
    unlockLesson: 2,
    levels: 10,
  },
  {
    id: 'output-oracle',
    title: 'Output Oracle',
    concept: 'Reading code',
    difficulty: 'Easy → Hard',
    icon: 'terminal',
    tone: 'yellow',
    route: '/games/output-oracle',
    available: true,
    unlockLesson: 2,
    levels: 10,
  },
  {
    id: 'type-sorter',
    title: 'Type Sorter',
    concept: 'Data types',
    difficulty: 'Easy → Hard',
    icon: 'sort',
    tone: 'violet',
    route: '/games/type-sorter',
    available: true,
    unlockLesson: 3,
    levels: 10,
  },
  {
    id: 'gatekeeper',
    title: 'Gatekeeper',
    concept: 'Conditions',
    difficulty: 'Easy → Hard',
    icon: 'castle',
    tone: 'violet',
    route: '/games/gatekeeper',
    available: true,
    unlockLesson: 4,
    levels: 10,
  },
]

export const GAMES_COMING_SOON = [
  { title: 'Search Detective', concept: 'Searching', icon: 'search', tone: 'violet' },
  { title: 'Sorting Race', concept: 'Sorting', icon: 'swap_vert', tone: 'yellow' },
  { title: 'Boss Battle', concept: 'Revision', icon: 'shield', tone: 'coral' },
]

export function gameProgressSummary(progressRows) {
  const byGame = {}
  for (const row of progressRows) {
    if (!byGame[row.game]) byGame[row.game] = { completed: 0, stars: 0, bestStars: 0 }
    byGame[row.game].completed++
    byGame[row.game].stars += row.stars
    byGame[row.game].bestStars = Math.max(byGame[row.game].bestStars, row.stars)
  }
  return byGame
}

export function isGameUnlocked(game, { lessonCompleted, progressByGame }) {
  if (game.unlockLesson) return Boolean(lessonCompleted(game.unlockLesson))
  if (game.unlockGame && game.unlockAfterLevels) {
    return (progressByGame[game.unlockGame]?.completed || 0) >= game.unlockAfterLevels
  }
  return true
}
