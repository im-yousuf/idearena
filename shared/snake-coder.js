/**
 * Snake Coder (PRD §9.9) — while loops.
 * Write steering rules so a snake eats all the food without crashing.
 * Commands: move(), turn_left(), turn_right().
 * Senses: food_ahead(), wall_ahead(), food_left(), food_right().
 * Levels add turns, obstacles and longer tails.
 */
export const SNAKE_CODER_LEVELS = [
  {
    number: 1,
    title: 'First Bite',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 50,
    targetLines: 2,
    rows: [
      '#######',
      '#.....#',
      '#######',
    ],
    start: { row: 1, col: 1, dir: 0 },
    length: 1,
    foods: [[1, 5]],
    hints: [
      'The food is straight ahead in the same row. What command moves the snake one tile forward?',
      'A while loop repeats forever until the machine stops it when all food is eaten.',
      'Write while True: and indent move() under it. The snake will eat the food before hitting the wall.',
    ],
    solution: 'while True:\n    move()',
  },
  {
    number: 2,
    title: 'Growing Tail',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 60,
    targetLines: 5,
    rows: [
      '######',
      '#....#',
      '####.#',
      '####.#',
    ],
    start: { row: 1, col: 2, dir: 0 },
    length: 2,
    foods: [[3, 4]],
    hints: [
      'The food is around the corner to the right. What tells the snake a wall is directly ahead?',
      'wall_ahead() becomes True when the next tile is a wall or outside the board.',
      'Inside while True:, use if wall_ahead(): turn_right() else: move(). Every time the head eats, the tail gets longer.',
    ],
    solution: 'while True:\n    if wall_ahead():\n        turn_right()\n    else:\n        move()',
  },
  {
    number: 3,
    title: 'Wall Avoid',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 75,
    targetLines: 5,
    rows: [
      '######',
      '#....#',
      '#....#',
      '#....#',
      '#....#',
    ],
    start: { row: 4, col: 4, dir: 0 },
    length: 2,
    foods: [[1, 1]],
    hints: [
      'The snake starts facing a wall. Should it turn right or turn left to head up the room?',
      'After heading north it meets another wall and needs to turn left again.',
      'Use while True: with if wall_ahead(): turn_left() else: move().',
    ],
    solution: 'while True:\n    if wall_ahead():\n        turn_left()\n    else:\n        move()',
  },
  {
    number: 4,
    title: 'Food Hunt',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 85,
    targetLines: 7,
    rows: [
      '#######',
      '#.....#',
      '###.###',
      '#######',
    ],
    start: { row: 1, col: 1, dir: 0 },
    length: 1,
    foods: [[1, 3], [2, 3]],
    hints: [
      'The first food is straight ahead. Once it is eaten, the second food is directly to the snake\'s right.',
      'Check food_ahead() first, then food_right(). Use turn_right() to face the second food.',
      'Inside while True: if food_ahead(): move(); elif food_right(): turn_right(); else: move().',
    ],
    solution: 'while True:\n    if food_ahead():\n        move()\n    elif food_right():\n        turn_right()\n    else:\n        move()',
  },
  {
    number: 5,
    title: 'Obstacle Course',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 90,
    targetLines: 5,
    rows: [
      '.....',
      '####.',
      '####.',
      '.....',
    ],
    start: { row: 0, col: 0, dir: 0 },
    length: 1,
    foods: [[1, 4], [3, 0]],
    hints: [
      'Walls block the middle of the room. Follow the open path around the right side and then the bottom.',
      'Every turn on this route is a right turn when wall_ahead() is True.',
      'Use while True: with if wall_ahead(): turn_right() else: move().',
    ],
    solution: 'while True:\n    if wall_ahead():\n        turn_right()\n    else:\n        move()',
  },
  {
    number: 6,
    title: 'Long Tail',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 95,
    targetLines: 5,
    rows: [
      '.....',
      '.....',
      '.....',
      '.....',
      '.....',
    ],
    start: { row: 0, col: 2, dir: 0 },
    length: 3,
    foods: [[0, 4], [4, 4], [4, 0], [2, 0]],
    hints: [
      'The snake starts with a long tail and grows every time it eats. Avoid steering into its own body.',
      'Follow the outer edge clockwise: east, then south, then west, then north.',
      'All four corners are right turns when wall_ahead() is True: if wall_ahead(): turn_right() else: move().',
    ],
    solution: 'while True:\n    if wall_ahead():\n        turn_right()\n    else:\n        move()',
  },
  {
    number: 7,
    title: 'Speed Run',
    difficulty: 'Hard',
    mode: 'type',
    xp: 110,
    targetLines: 5,
    rows: [
      '......',
      '.####.',
      '.####.',
      '.####.',
      '......',
    ],
    start: { row: 4, col: 0, dir: 0 },
    length: 1,
    foods: [[4, 3], [0, 5], [0, 1], [2, 0]],
    hints: [
      'This time the open path turns left at every wall, travelling around the outside of the obstacles.',
      'The ring corridor is one tile wide, so keep the code short and check wall_ahead() before moving.',
      'Use while True: with if wall_ahead(): turn_left() else: move().',
    ],
    solution: 'while True:\n    if wall_ahead():\n        turn_left()\n    else:\n        move()',
  },
  {
    number: 8,
    title: 'Maze Snake',
    difficulty: 'Hard',
    mode: 'type',
    xp: 120,
    targetLines: 8,
    rows: [
      '.....##',
      '####.##',
      '####.##',
      '####.##',
      '##...##',
      '##.####',
      '##.####',
    ],
    start: { row: 0, col: 0, dir: 0 },
    length: 1,
    foods: [[0, 3], [4, 3], [6, 2]],
    hints: [
      'When a wall blocks the path, the snake should turn left if the left side is open — otherwise turn right.',
      'wall_left() tells you whether the tile on the snake\'s left is blocked (including outside the board).',
      'Inside while True:, if wall_ahead(): check if wall_left(): turn_right() else: turn_left(); otherwise move().',
    ],
    solution: 'while True:\n    if wall_ahead():\n        if wall_left():\n            turn_right()\n        else:\n            turn_left()\n    else:\n        move()',
  },
  {
    number: 9,
    title: 'Survival',
    difficulty: 'Hard',
    mode: 'type',
    xp: 130,
    targetLines: 8,
    rows: [
      '......##',
      '#####.##',
      '#####.##',
      '##....##',
      '##.#####',
      '##.#####',
      '##....##',
      '#####.##',
    ],
    start: { row: 0, col: 0, dir: 0 },
    length: 1,
    foods: [[0, 4], [3, 4], [6, 4], [7, 5]],
    hints: [
      'The corridor twists around several walls and the snake grows at every snack. Check the left side whenever a wall is ahead.',
      'Always check wall_ahead() first, then choose left when it is open, otherwise turn right.',
      'The same rule works for every turn: if wall_ahead(): if wall_left(): turn_right() else: turn_left(); else: move().',
    ],
    solution: 'while True:\n    if wall_ahead():\n        if wall_left():\n            turn_right()\n        else:\n            turn_left()\n    else:\n        move()',
  },
  {
    number: 10,
    title: 'Master Snake',
    difficulty: 'Hard',
    mode: 'type',
    xp: 150,
    targetLines: 8,
    rows: [
      '.......#',
      '######.#',
      '##.....#',
      '##.#####',
      '##.....#',
      '######.#',
      '#......#',
      '########',
    ],
    start: { row: 0, col: 1, dir: 0 },
    length: 2,
    foods: [[0, 5], [2, 4], [4, 5], [6, 1]],
    hints: [
      'This is the longest route yet and the snake starts with an extra body segment. Follow the corridor without turning into yourself.',
      'Use the left-if-open rule for every corner, and let the while loop keep stepping until all food is gone.',
      'Write while True:, check if wall_ahead(), then inside it if wall_left(): turn_right() else: turn_left(); use else: move() for the open path.',
    ],
    solution: 'while True:\n    if wall_ahead():\n        if wall_left():\n            turn_right()\n        else:\n            turn_left()\n    else:\n        move()',
  },
]

export const SNAKE_CODER_TOTAL_LEVELS = SNAKE_CODER_LEVELS.length

export function getSnakeCoderLevel(number) {
  return SNAKE_CODER_LEVELS.find((l) => l.number === Number(number)) || null
}

const SNAKE_DIRS = [[0, 1], [1, 0], [0, -1], [-1, 0]]

/** Initial board rows with the snake and food placed from a level definition. */
export function renderSnakeInitialTiles(level) {
  const grid = level.rows.map((row) => [...row])
  const { row, col, dir } = level.start
  const length = Math.max(1, Number(level.length) || 1)
  const [dr, dc] = SNAKE_DIRS[dir] || SNAKE_DIRS[0]
  for (let i = 0; i < length; i++) {
    const r = row - dr * i
    const c = col - dc * i
    if (grid[r] && grid[r][c] !== undefined) {
      grid[r][c] = i === 0 ? 'S' : 'o'
    }
  }
  for (const [r, c] of level.foods || []) {
    if (grid[r] && grid[r][c] !== undefined && grid[r][c] !== 'S' && grid[r][c] !== 'o') {
      grid[r][c] = 'F'
    }
  }
  return grid.map((cells) => cells.join(''))
}

export function buildSnakeCoderPayload({ code, level }) {
  return JSON.stringify({
    code: String(code || ''),
    stdin: '',
    tests: [],
    game: 'snake-coder',
    gameConfig: {
      rows: level.rows,
      start: level.start,
      length: level.length || 1,
      foods: level.foods,
    },
  })
}

/** Stars (PRD §8): 1 solved, 2 within target lines, 3 no hints used. */
export function evaluateSnakeCoderStars({ success, lineCount, targetLines, hintsUsed }) {
  if (!success) return 0
  let stars = 1
  if (lineCount <= targetLines) stars++
  if (hintsUsed === 0) stars++
  return stars
}
