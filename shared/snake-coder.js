/**
 * Snake Coder (PRD §9.9) — while loops.
 * Write steering rules so a snake eats food without crashing.
 * Levels add obstacles and longer tails.
 */
export const SNAKE_CODER_LEVELS = [
  { number: 1, title: 'First Bite', difficulty: 'Easy', mode: 'blocks', xp: 50, targetLines: 5, hints: ['Use while True: to keep moving.', 'Check if food is ahead, then turn toward it.'], solution: 'while True:\n    move()' },
  { number: 2, title: 'Growing Tail', difficulty: 'Easy', mode: 'blocks', xp: 60, targetLines: 8, hints: ['The tail gets longer after each meal.', 'Avoid running into your own body.'], solution: 'while True:\n    move()\n    turn_right()' },
  { number: 3, title: 'Wall Avoid', difficulty: 'Easy', mode: 'blocks', xp: 75, targetLines: 10, hints: ['Check walls before moving forward.', 'Turn when you are about to hit a wall.'], solution: 'while True:\n    move()\n    turn_left()' },
  { number: 4, title: 'Food Hunt', difficulty: 'Medium', mode: 'arrange', xp: 85, targetLines: 12, hints: ['Move toward the food using if/else.', 'Turn left or right based on food position.'], solution: 'while True:\n    move()\n    if food_ahead():\n        turn_right()' },
  { number: 5, title: 'Obstacle Course', difficulty: 'Medium', mode: 'arrange', xp: 90, targetLines: 14, hints: ['Obstacles block your path.', 'Steer around them with conditionals.'], solution: 'while True:\n    move()\n    if is_dry():\n        turn_left()' },
  { number: 6, title: 'Long Tail', difficulty: 'Medium', mode: 'arrange', xp: 95, targetLines: 16, hints: ['A long tail limits your turning space.', 'Plan your route carefully.'], solution: 'while True:\n    move()\n    turn_left()\n    move()\n    turn_right()' },
  { number: 7, title: 'Speed Run', difficulty: 'Hard', mode: 'type', xp: 110, targetLines: 18, hints: ['Move efficiently with minimal steps.', 'Take the shortest path to food.'], solution: 'while True:\n    move()\n    turn_right()' },
  { number: 8, title: 'Maze Snake', difficulty: 'Hard', mode: 'type', xp: 120, targetLines: 20, hints: ['Navigate a maze of walls.', 'Use wall-following logic.'], solution: 'while True:\n    move()\n    turn_left()' },
  { number: 9, title: 'Survival', difficulty: 'Hard', mode: 'type', xp: 130, targetLines: 22, hints: ['Survive as long as possible.', 'Avoid walls and your tail.'], solution: 'while True:\n    move()\n    turn_right()' },
  { number: 10, title: 'Master Snake', difficulty: 'Hard', mode: 'type', xp: 150, targetLines: 25, hints: ['Complete mastery of steering rules.', 'Eat all the food in the level.'], solution: 'while True:\n    move()' },
]

export const SNAKE_CODER_TOTAL_LEVELS = SNAKE_CODER_LEVELS.length

export function getSnakeCoderLevel(number) {
  return SNAKE_CODER_LEVELS.find((l) => l.number === Number(number)) || null
}

export function buildSnakeCoderPayload({ code, level }) {
  return JSON.stringify({
    code: String(code || ''),
    stdin: '',
    tests: [],
    game: 'snake-coder',
    gameConfig: { level: level.number },
  })
}

export function evaluateSnakeCoderStars({ success, lineCount, targetLines, hintsUsed }) {
  if (!success) return 0
  let stars = 1
  if (lineCount <= targetLines) stars++
  if (hintsUsed === 0) stars++
  return stars
}
