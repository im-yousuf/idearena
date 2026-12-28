/**
 * Pixel Painter (PRD §9.10) — nested loops.
 * Recreate a target picture using paint(x, y) inside loops.
 * Levels: lines, squares, triangles, checkerboards, borders, then free art.
 */
export const PIXEL_PAINTER_LEVELS = [
  {
    number: 1,
    title: 'Single Line',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 50,
    targetLines: 2,
    width: 6,
    height: 6,
    target: [
      '......',
      '......',
      '.####.',
      '......',
      '......',
      '......',
    ],
    hints: [
      'Look at the target: which row has painted pixels, and which columns are painted?',
      'paint(x, y) takes the column first and the row second. Row 2 needs columns 1, 2, 3 and 4.',
      'Use for x in range(1, 5): and indent paint(x, 2) inside it.',
    ],
    solution: 'for x in range(1, 5):\n    paint(x, 2)',
  },
  {
    number: 2,
    title: 'Square',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 60,
    targetLines: 3,
    width: 6,
    height: 6,
    target: [
      '......',
      '.###..',
      '.###..',
      '.###..',
      '......',
      '......',
    ],
    hints: [
      'The square is three rows tall and three columns wide, starting at row 1, column 1.',
      'Use a nested loop: one loop for rows (y) and one inside it for columns (x).',
      'Outer loop: for y in range(1, 4):. Inner loop: for x in range(1, 4): with paint(x, y) indented twice.',
    ],
    solution: 'for y in range(1, 4):\n    for x in range(1, 4):\n        paint(x, y)',
  },
  {
    number: 3,
    title: 'Triangle',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 75,
    targetLines: 3,
    width: 6,
    height: 6,
    target: [
      '#.....',
      '##....',
      '###...',
      '####..',
      '......',
      '......',
    ],
    hints: [
      'Each painted row has one more pixel than the row above it.',
      'Let the outer loop count rows with y, and make the inner loop repeat y + 1 times.',
      'Write for y in range(4): then for x in range(y + 1): with paint(x, y) indented twice.',
    ],
    solution: 'for y in range(4):\n    for x in range(y + 1):\n        paint(x, y)',
  },
  {
    number: 4,
    title: 'Checkerboard',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 85,
    targetLines: 4,
    width: 6,
    height: 6,
    target: [
      '#.#.#.',
      '.#.#.#',
      '#.#.#.',
      '.#.#.#',
      '#.#.#.',
      '.#.#.#',
    ],
    hints: [
      'Look at the coordinates of painted cells: (0, 0), (2, 0), (1, 1), (3, 1)...',
      'A cell is painted when the row and column add up to an even number.',
      'Use if (x + y) % 2 == 0: inside the nested loops, with paint(x, y) indented under the if.',
    ],
    solution: 'for y in range(6):\n    for x in range(6):\n        if (x + y) % 2 == 0:\n            paint(x, y)',
  },
  {
    number: 5,
    title: 'Border',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 90,
    targetLines: 4,
    width: 6,
    height: 6,
    target: [
      '######',
      '#....#',
      '#....#',
      '#....#',
      '#....#',
      '######',
    ],
    hints: [
      'The border is every cell on the top row, bottom row, left column or right column.',
      'On a 6 × 6 canvas, the edges are at x or y equal to 0 or 5.',
      'Use condition x == 0 or x == 5 or y == 0 or y == 5 before calling paint(x, y).',
    ],
    solution: 'for y in range(6):\n    for x in range(6):\n        if x == 0 or x == 5 or y == 0 or y == 5:\n            paint(x, y)',
  },
  {
    number: 6,
    title: 'Diagonal',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 95,
    targetLines: 2,
    width: 6,
    height: 6,
    target: [
      '#.....',
      '.#....',
      '..#...',
      '...#..',
      '....#.',
      '.....#',
    ],
    hints: [
      'On the diagonal, the column number is always the same as the row number.',
      'You only need one loop variable i because x and y are both i.',
      'Write for i in range(6): and indent paint(i, i) inside it.',
    ],
    solution: 'for i in range(6):\n    paint(i, i)',
  },
  {
    number: 7,
    title: 'X Shape',
    difficulty: 'Hard',
    mode: 'type',
    xp: 110,
    targetLines: 4,
    width: 6,
    height: 6,
    target: [
      '#....#',
      '.#..#.',
      '..##..',
      '..##..',
      '.#..#.',
      '#....#',
    ],
    hints: [
      'An X is two diagonals combined: one goes down-right and the other goes down-left.',
      'On a 6 × 6 canvas the diagonals are x == y and x + y == 5.',
      'Use nested loops over range(6) and paint when x == y or x + y == 5.',
    ],
    solution: 'for y in range(6):\n    for x in range(6):\n        if x == y or x + y == 5:\n            paint(x, y)',
  },
  {
    number: 8,
    title: 'Thick Frame',
    difficulty: 'Hard',
    mode: 'type',
    xp: 120,
    targetLines: 4,
    width: 6,
    height: 6,
    target: [
      '######',
      '######',
      '##..##',
      '##..##',
      '######',
      '######',
    ],
    hints: [
      'This frame is two pixels thick on every side, leaving a 2 × 2 hole in the middle.',
      'Cells stay blank only when x is 2 or 3 AND y is 2 or 3.',
      'Paint when x <= 1 or x >= 4 or y <= 1 or y >= 4.',
    ],
    solution: 'for y in range(6):\n    for x in range(6):\n        if x <= 1 or x >= 4 or y <= 1 or y >= 4:\n            paint(x, y)',
  },
  {
    number: 9,
    title: 'Diamond',
    difficulty: 'Hard',
    mode: 'type',
    xp: 130,
    targetLines: 4,
    width: 7,
    height: 7,
    target: [
      '...#...',
      '..###..',
      '.#####.',
      '#######',
      '.#####.',
      '..###..',
      '...#...',
    ],
    hints: [
      'The diamond is all cells within 3 steps (up, down, left or right) of the centre (3, 3).',
      'For a cell to be inside, x + y must be at least 3 and at most 9, and the difference between x and y must be at most 3.',
      'Paint when x + y >= 3 and x + y <= 9 and x - y <= 3 and y - x <= 3.',
    ],
    solution: 'for y in range(7):\n    for x in range(7):\n        if x + y >= 3 and x + y <= 9 and x - y <= 3 and y - x <= 3:\n            paint(x, y)',
  },
  {
    number: 10,
    title: 'Masterpiece',
    difficulty: 'Hard',
    mode: 'type',
    xp: 150,
    targetLines: 6,
    width: 8,
    height: 8,
    free: true,
    minPixels: 8,
    target: null,
    hints: [
      'Free art! Plan a picture on the 8 × 8 canvas — maybe a heart, a face or a pattern.',
      'Use a loop (or nested loops) to paint at least 8 pixels, then press Run.',
      'Nested loops over range(8) with paint(x, y) fill the canvas. Change the condition or ranges to create your own design.',
    ],
    solution: 'for y in range(8):\n    for x in range(8):\n        paint(x, y)',
  },
]

export const PIXEL_PAINTER_TOTAL_LEVELS = PIXEL_PAINTER_LEVELS.length

export function getPixelPainterLevel(number) {
  return PIXEL_PAINTER_LEVELS.find((l) => l.number === Number(number)) || null
}

/** Rows of blank canvas dots matching a level's grid size. */
export function blankPixelCanvas(level) {
  return Array.from({ length: level.height }, () => '.'.repeat(level.width))
}

/** Number of pixels in a level's target picture (0 for free art). */
export function pixelTargetCount(level) {
  if (!level || level.free || !level.target) return 0
  return level.target.reduce((sum, row) => sum + [...row].filter((ch) => ch === '#').length, 0)
}

export function buildPixelPainterPayload({ code, level }) {
  return JSON.stringify({
    code: String(code || ''),
    stdin: '',
    tests: [],
    game: 'pixel-painter',
    gameConfig: {
      width: level.width,
      height: level.height,
      target: level.free ? null : level.target,
      free: Boolean(level.free),
      minPixels: level.minPixels || 0,
    },
  })
}

/** Stars (PRD §8): 1 solved, 2 within target lines, 3 no hints used. */
export function evaluatePixelPainterStars({ success, lineCount, targetLines, hintsUsed }) {
  if (!success) return 0
  let stars = 1
  if (lineCount <= targetLines) stars++
  if (hintsUsed === 0) stars++
  return stars
}
