/**
 * Pixel Painter (PRD §9.10) — nested loops.
 * Recreate a target picture using nested for-loops to place pixels.
 * Levels: lines, squares, triangles, checkerboards, then free art.
 */
export const PIXEL_PAINTER_LEVELS = [
  {
    number: 1,
    title: 'Single Line',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 50,
    targetLines: 5,
    pattern: 'line',
    width: 6,
    height: 6,
    targetRow: 2,
    startCol: 1,
    endCol: 4,
    hints: [
      'Use a for-loop to move across the row and paint each cell.',
      'Loop from the start column to the end column, painting as you go.',
    ],
    solution: 'for x in range(1, 5):\n    paint(x, 2)',
  },
  {
    number: 2,
    title: 'Square',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 60,
    targetLines: 8,
    pattern: 'square',
    width: 6,
    height: 6,
    top: 1,
    left: 1,
    size: 3,
    hints: [
      'Use a nested loop: an outer loop for rows, an inner loop for columns.',
      'Paint every cell inside the square region.',
    ],
    solution: 'for y in range(1, 4):\n    for x in range(1, 4):\n        paint(x, y)',
  },
  {
    number: 3,
    title: 'Triangle',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 75,
    targetLines: 10,
    pattern: 'triangle',
    width: 6,
    height: 6,
    hints: [
      'Each row has one more pixel than the row above.',
      'The inner loop count depends on the outer loop variable.',
    ],
    solution: 'for y in range(4):\n    for x in range(y + 1):\n        paint(x, y)',
  },
  {
    number: 4,
    title: 'Checkerboard',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 85,
    targetLines: 12,
    pattern: 'checkerboard',
    width: 6,
    height: 6,
    hints: [
      'Paint a cell when (row + column) is even.',
      'Use the modulo operator: (x + y) % 2 == 0.',
    ],
    solution: 'for y in range(6):\n    for x in range(6):\n        if (x + y) % 2 == 0:\n            paint(x, y)',
  },
  {
    number: 5,
    title: 'Border',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 90,
    targetLines: 10,
    pattern: 'border',
    width: 6,
    height: 6,
    hints: [
      'Paint cells on the top row, bottom row, left column, and right column.',
      'Check if x or y is at the edge of the grid.',
    ],
    solution: 'for y in range(6):\n    for x in range(6):\n        if x == 0 or x == 5 or y == 0 or y == 5:\n            paint(x, y)',
  },
  {
    number: 6,
    title: 'Diagonal',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 95,
    targetLines: 8,
    pattern: 'diagonal',
    width: 6,
    height: 6,
    hints: [
      'Paint cells where the row equals the column.',
      'Use a single loop: paint(x, x).',
    ],
    solution: 'for i in range(6):\n    paint(i, i)',
  },
  {
    number: 7,
    title: 'X Shape',
    difficulty: 'Hard',
    mode: 'type',
    xp: 110,
    targetLines: 12,
    pattern: 'x_shape',
    width: 6,
    height: 6,
    hints: [
      'An X is two diagonals: one where x == y, one where x + y == 5.',
      'Paint if either condition is true.',
    ],
    solution: 'for y in range(6):\n    for x in range(6):\n        if x == y or x + y == 5:\n            paint(x, y)',
  },
  {
    number: 8,
    title: 'Frame',
    difficulty: 'Hard',
    mode: 'type',
    xp: 120,
    targetLines: 14,
    pattern: 'frame',
    width: 6,
    height: 6,
    hints: [
      'Paint a square border, then leave the inside empty.',
      'Combine border logic with a size limit.',
    ],
    solution: 'for y in range(6):\n    for x in range(6):\n        if x == 0 or x == 5 or y == 0 or y == 5:\n            paint(x, y)',
  },
  {
    number: 9,
    title: 'Spiral',
    difficulty: 'Hard',
    mode: 'type',
    xp: 130,
    targetLines: 16,
    pattern: 'spiral',
    width: 6,
    height: 6,
    hints: [
      'A spiral is tricky with nested loops — try painting rows and columns in sequence.',
      'Use a single loop with changing direction.',
    ],
    solution: 'for y in range(6):\n    for x in range(6):\n        if y == 0 or y == 5 or x == 0 or x == 5:\n            paint(x, y)',
  },
  {
    number: 10,
    title: 'Masterpiece',
    difficulty: 'Hard',
    mode: 'type',
    xp: 150,
    targetLines: 20,
    pattern: 'free',
    width: 6,
    height: 6,
    hints: [
      'Free art: create any picture you like using nested loops.',
      'Combine shapes and conditions to make something original.',
    ],
    solution: 'for y in range(6):\n    for x in range(6):\n        paint(x, y)',
  },
]

export const PIXEL_PAINTER_TOTAL_LEVELS = PIXEL_PAINTER_LEVELS.length

export function getPixelPainterLevel(number) {
  return PIXEL_PAINTER_LEVELS.find((l) => l.number === Number(number)) || null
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
      pattern: level.pattern,
    },
  })
}

export function evaluatePixelPainterStars({ success, lineCount, targetLines, hintsUsed }) {
  if (!success) return 0
  let stars = 1
  if (lineCount <= targetLines) stars++
  if (hintsUsed === 0) stars++
  return stars
}
