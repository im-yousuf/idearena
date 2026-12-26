/**
 * Robot Maze (PRD §8, §9.1) — 10 levels (Easy 1-3, Medium 4-7, Hard 8-10).
 * Grid legend: '#' wall, '.' floor, 'S' start, 'G' energy gem, 'F' flag.
 * Directions: 0 = East, 1 = South, 2 = West, 3 = North.
 * Commands available in Python: move(), turn_left(), turn_right().
 */

export const MAZE_LEVELS = [
  {
    number: 1,
    title: 'First Steps',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 50,
    targetLines: 3,
    rows: ['######', '.....#', '.....#', '.....#', '#S.GF#', '######'],
    start: { row: 4, col: 1, dir: 0 },
    hints: [
      'Yuta starts facing East. Which command walks one tile forward?',
      'Each move() takes one step. Count how many tiles are between Yuta and the flag.',
      'Call move() three times — you collect the gem on the way to the flag.',
    ],
    solution: 'for _ in range(3):\n    move()',
  },
  {
    number: 2,
    title: 'Turn the Corner',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 60,
    targetLines: 8,
    rows: ['######', '#...F#', '#...##', '#...##', '#S.G.#', '######'],
    start: { row: 4, col: 1, dir: 0 },
    hints: [
      'Collect the gem on the bottom row, then look for the open corridor going up.',
      'turn_left() changes direction without moving. Try it after reaching the gem.',
      'Walk 2 tiles East, turn_left(), walk 3 tiles North, turn_right(), walk 1 tile East.',
    ],
    solution: 'for _ in range(2):\n    move()\nturn_left()\nfor _ in range(3):\n    move()\nturn_right()\nmove()',
  },
  {
    number: 3,
    title: 'Gem Path Loop',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 75,
    targetLines: 8,
    rows: ['###..#', '#..GF#', '###.##', '###.##', '#S.G.#', '##.###'],
    start: { row: 4, col: 1, dir: 0 },
    hints: [
      'There are 2 gems. Follow the corridor and collect both before stepping on the flag.',
      'A short for-loop can repeat move() without writing the same line over and over.',
      'Move 2 tiles East, turn_left(), move 3 tiles North, turn_right(), move 1 tile East.',
    ],
    solution: 'for _ in range(2):\n    move()\nturn_left()\nfor _ in range(3):\n    move()\nturn_right()\nmove()',
  },
  {
    number: 4,
    title: 'Around the Corner',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 85,
    targetLines: 15,
    rows: ['######', '#S.G.#', '####.#', '#G...#', '#.####', '#...F#'],
    start: { row: 1, col: 1, dir: 0 },
    hints: [
      'Follow the corridor clockwise: East, South, West, then South and East again.',
      'Group repeated moves with for _ in range(...): to stay within the target line count.',
      'Move 3 East, turn_right(), move 2 South, turn_right(), move 3 West, turn_left(), move 2 South, turn_left(), move 3 East.',
    ],
    solution: 'for _ in range(3):\n    move()\nturn_right()\nfor _ in range(2):\n    move()\nturn_right()\nfor _ in range(3):\n    move()\nturn_left()\nfor _ in range(2):\n    move()\nturn_left()\nfor _ in range(3):\n    move()',
  },
  {
    number: 5,
    title: 'Loop Lane',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 90,
    targetLines: 8,
    rows: ['######', '#S.GG#', '####.#', '####.#', '#F...#', '######'],
    start: { row: 1, col: 1, dir: 0 },
    hints: [
      'This path is made of three straight sections. A for-loop fits each one.',
      'After the two gems, turn South and walk down to the bottom row before turning West.',
      'Move 3 East, turn_right(), move 3 South, turn_right(), move 3 West.',
    ],
    solution: 'for _ in range(3):\n    move()\nturn_right()\nfor _ in range(3):\n    move()\nturn_right()\nfor _ in range(3):\n    move()',
  },
  {
    number: 6,
    title: 'Double Bend',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 95,
    targetLines: 14,
    rows: ['######', '#S..G#', '####.#', '#G...#', '#.####', '#...F#'],
    start: { row: 1, col: 1, dir: 0 },
    hints: [
      'Collect the gem at the top right, then follow the corridor down and left.',
      'You will turn right twice and left twice before the final stretch to the flag.',
      'Move 3 East, turn_right(), move 2 South, turn_right(), move 3 West, turn_left(), move 2 South, turn_left(), move 3 East.',
    ],
    solution: 'for _ in range(3):\n    move()\nturn_right()\nfor _ in range(2):\n    move()\nturn_right()\nfor _ in range(3):\n    move()\nturn_left()\nfor _ in range(2):\n    move()\nturn_left()\nfor _ in range(3):\n    move()',
  },
  {
    number: 7,
    title: 'Three Gems',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 100,
    targetLines: 11,
    rows: ['######', '#S.G.#', '#.##.#', '#G..G#', '#.####', '#F...#'],
    start: { row: 1, col: 1, dir: 0 },
    hints: [
      'There are 3 gems. Follow the loop so you pass the top gem, the right gem, and the left gem.',
      'Turn right after the top row and again after the right-hand gem.',
      'Move 3 East, turn_right(), move 2 South, turn_right(), move 3 West, turn_left(), move 2 South.',
    ],
    solution: 'for _ in range(3):\n    move()\nturn_right()\nfor _ in range(2):\n    move()\nturn_right()\nfor _ in range(3):\n    move()\nturn_left()\nfor _ in range(2):\n    move()',
  },
  {
    number: 8,
    title: 'Corridor Loops',
    difficulty: 'Hard',
    mode: 'type',
    xp: 110,
    targetLines: 9,
    rows: ['######', '#S.G.#', '#.##.#', '#.##.#', '#F..G#', '######'],
    start: { row: 1, col: 1, dir: 0 },
    hints: [
      'Two corridors wrap around the centre wall. Use a for-loop on each side.',
      'Go East to the top gem, turn South, then West along the bottom to the flag.',
      'Move 3 East, turn_right(), move 3 South, turn_right(), move 3 West.',
    ],
    solution: 'for _ in range(3):\n    move()\nturn_right()\nfor _ in range(3):\n    move()\nturn_right()\nfor _ in range(3):\n    move()',
  },
  {
    number: 9,
    title: 'Spiral Path',
    difficulty: 'Hard',
    mode: 'type',
    xp: 120,
    targetLines: 13,
    rows: ['#S.G.#', '#.##.#', '#.GF.#', '#..G.#', '######', '######'],
    start: { row: 0, col: 1, dir: 0 },
    hints: [
      'The path spirals around the centre wall. Collect the 3 gems as you wind inward.',
      'Count each straight section, then use a for-loop per section.',
      'Move 3 East, turn_right(), move 3 South, turn_right(), move 3 West, turn_right(), move 1 North, turn_right(), move 2 East.',
    ],
    solution: 'for _ in range(3):\n    move()\nturn_right()\nfor _ in range(3):\n    move()\nturn_right()\nfor _ in range(3):\n    move()\nturn_right()\nmove()\nturn_right()\nfor _ in range(2):\n    move()',
  },
  {
    number: 10,
    title: 'Grand Maze',
    difficulty: 'Hard',
    mode: 'type',
    xp: 150,
    targetLines: 15,
    rows: ['######', '#S.GG#', '###..#', '#G...#', '#.####', '#...F#'],
    start: { row: 1, col: 1, dir: 0 },
    hints: [
      'Three gems and one flag. Follow the winding corridor and count each turn.',
      'Break the route into short repeated sections with for-loops.',
      'Move 3 East, turn_right(), move 2 South, turn_right(), move 3 West, turn_left(), move 2 South, turn_left(), move 3 East.',
    ],
    solution: 'for _ in range(3):\n    move()\nturn_right()\nfor _ in range(2):\n    move()\nturn_right()\nfor _ in range(3):\n    move()\nturn_left()\nfor _ in range(2):\n    move()\nturn_left()\nfor _ in range(3):\n    move()',
  },
]

export const MAZE_TOTAL_LEVELS = MAZE_LEVELS.length

export function getMazeLevel(number) {
  return MAZE_LEVELS.find((l) => l.number === Number(number)) || null
}

export function buildMazePayload({ code, level }) {
  return JSON.stringify({
    code: String(code || ''),
    stdin: '',
    tests: [],
    game: 'maze',
    gameConfig: {
      rows: level.rows,
      start: level.start,
    },
  })
}

/** Stars (PRD §8): 1 solved, 2 within target lines, 3 no hints used. */
export function evaluateMazeStars({ success, lineCount, targetLines, hintsUsed }) {
  if (!success) return 0
  let stars = 1
  if (lineCount <= targetLines) stars++
  if (hintsUsed === 0) stars++
  return stars
}
