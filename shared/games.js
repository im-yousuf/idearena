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
]

export const GAMES_COMING_SOON = [
  { title: 'Bridge Builder', concept: 'Functions', icon: 'architecture', tone: 'yellow' },
  { title: 'Treasure Hunter', concept: 'Conditionals', icon: 'key', tone: 'coral' },
  { title: 'Type Sorter', concept: 'Data types', icon: 'sort', tone: 'violet' },
  { title: 'Variable Vault', concept: 'Variables', icon: 'vault', tone: 'mint' },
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
