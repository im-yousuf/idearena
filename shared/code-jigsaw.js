/**
 * Code Jigsaw (PRD §9.12) — program flow.
 * Arrange shuffled lines into the right order with correct indentation.
 * Easy levels have only the needed lines; hard levels add spare wrong lines.
 */
export const CODE_JIGSAW_LEVELS = [
  {
    number: 1,
    title: 'Two Greetings',
    difficulty: 'Easy',
    mode: 'jigsaw',
    xp: 50,
    targetLines: 2,
    hints: [
      'Which greeting should the program show first?',
      'Both lines are print() calls — put the first message on top.',
      'Place print("Hello, Yuta!") first and print("Welcome to IDEArena!") second.',
    ],
    solution: 'print("Hello, Yuta!")\nprint("Welcome to IDEArena!")',
  },
  {
    number: 2,
    title: 'Score Keeper',
    difficulty: 'Easy',
    mode: 'jigsaw',
    xp: 60,
    targetLines: 3,
    hints: [
      'Can you add to a score before the score exists?',
      'Start by assigning score = 10, then change it, then print it.',
      'Order: create score = 10, add 5 with score = score + 5, then print(score).',
    ],
    solution: 'score = 10\nscore = score + 5\nprint(score)',
  },
  {
    number: 3,
    title: 'Ask for a Name',
    difficulty: 'Easy',
    mode: 'jigsaw',
    xp: 75,
    targetLines: 2,
    hints: [
      'Which line needs the answer before it can use it?',
      'input() asks the question, then the greeting uses the name variable.',
      'Put name = input("Your name? ") first, then the print line that joins "Hello, " + name.',
    ],
    solution: 'name = input("Your name? ")\nprint("Hello, " + name)',
  },
  {
    number: 4,
    title: 'Round and Round',
    difficulty: 'Medium',
    mode: 'jigsaw',
    xp: 85,
    targetLines: 3,
    hints: [
      'Which lines belong inside the loop?',
      'Only the line that repeats should be indented under for.',
      'Start with for i in range(3):, indent print("Round", i) under it, then put print("Done!") last.',
    ],
    solution: 'for i in range(3):\n    print("Round", i)\nprint("Done!")',
  },
  {
    number: 5,
    title: 'Rain or Shine',
    difficulty: 'Medium',
    mode: 'jigsaw',
    xp: 90,
    targetLines: 5,
    hints: [
      'Where does the else branch go?',
      'The if line comes first, then its indented print, then else and its own indented print.',
      'Order: weather = "rain", if weather == "rain":, the umbrella print, else:, the sunglasses print.',
    ],
    solution: 'weather = "rain"\nif weather == "rain":\n    print("Take an umbrella")\nelse:\n    print("Wear sunglasses")',
  },
  {
    number: 6,
    title: 'Lift Off',
    difficulty: 'Medium',
    mode: 'jigsaw',
    xp: 95,
    targetLines: 5,
    hints: [
      'What must happen to count before the loop checks it again?',
      'The countdown update belongs inside the while loop.',
      'Set count = 3, loop while count > 0, print count and subtract 1 inside the loop, then print "Lift off!" after it.',
    ],
    solution: 'count = 3\nwhile count > 0:\n    print(count)\n    count = count - 1\nprint("Lift off!")',
  },
  {
    number: 7,
    title: 'Nested Grid',
    difficulty: 'Medium',
    mode: 'jigsaw',
    xp: 100,
    targetLines: 4,
    hints: [
      'Which loop runs once per row, and which runs once per column?',
      'The inner loop is indented twice; the print inside it is indented three times.',
      'Order: for row in range(2):, for col in range(3): (indented), print(row, col) (more indented), then print("Grid done") outside both.',
    ],
    solution: 'for row in range(2):\n    for col in range(3):\n        print(row, col)\nprint("Grid done")',
  },
  {
    number: 8,
    title: 'Function Fix',
    difficulty: 'Hard',
    mode: 'jigsaw',
    xp: 110,
    targetLines: 4,
    spare: ['return "Bye"', '    print(message)', 'greet("Yuta")'],
    hints: [
      'Some lines in the pile are not needed — can you spot the spares?',
      'A function needs def, an indented return, and a call that stores the result.',
      'Use def greet(name): then return "Hello, " + name, store message = greet("Yuta"), and print(message). Ignore the spare lines.',
    ],
    solution: 'def greet(name):\n    return "Hello, " + name\nmessage = greet("Yuta")\nprint(message)',
  },
  {
    number: 9,
    title: 'Biggest Number',
    difficulty: 'Hard',
    mode: 'jigsaw',
    xp: 120,
    targetLines: 6,
    spare: ['    if n < biggest:', '        biggest = n', 'print(numbers)'],
    hints: [
      'Should the comparison look for bigger or smaller numbers?',
      'biggest starts from the first number, then each loop step checks n against it.',
      'Order: numbers list, biggest = numbers[0], for n in numbers:, if n > biggest: (indented), biggest = n (indented further), then print(biggest). Skip the spares.',
    ],
    solution: 'numbers = [4, 9, 2, 7]\nbiggest = numbers[0]\nfor n in numbers:\n    if n > biggest:\n        biggest = n\nprint(biggest)',
  },
  {
    number: 10,
    title: 'Master Mix',
    difficulty: 'Hard',
    mode: 'jigsaw',
    xp: 130,
    targetLines: 7,
    spare: ['        total = total + n', '    return total + 1', 'print(count_even([2, 4, 6]))'],
    hints: [
      'Which return value belongs inside the function, and which print call uses the example list?',
      'Only the lines that count even numbers from the given list are needed.',
      'Order: def count_even(numbers):, total = 0, for n in numbers:, if n % 2 == 0:, total = total + 1, return total, then print(count_even([1, 2, 3, 4])). Leave the three spare lines out.',
    ],
    solution: 'def count_even(numbers):\n    total = 0\n    for n in numbers:\n        if n % 2 == 0:\n            total = total + 1\n    return total\nprint(count_even([1, 2, 3, 4]))',
  },
]

export const CODE_JIGSAW_TOTAL_LEVELS = CODE_JIGSAW_LEVELS.length

export function getCodeJigsawLevel(number) {
  return CODE_JIGSAW_LEVELS.find((l) => l.number === Number(number)) || null
}

export function jigsawSolutionLines(level) {
  return String(level?.solution || '')
    .split('\n')
    .map((line) => line.replace(/\s+$/, ''))
    .filter((line) => line.trim().length > 0)
}

/** Shuffled line tokens (correct lines + spare wrong lines) for the jigsaw board. */
export function buildJigsawTokens(level) {
  const lines = jigsawSolutionLines(level)
  const spare = (level?.spare || [])
    .map((line) => String(line).replace(/\s+$/, ''))
    .filter((line) => line.trim().length > 0)
  const tokens = [
    ...lines.map((text, i) => ({ id: `c${i}`, text, spare: false })),
    ...spare.map((text, i) => ({ id: `s${i}`, text, spare: true })),
  ]
  // Deterministic shuffle seeded by the level number so the pile is stable across renders/devices.
  let seed = 7919 * Number(level?.number || 1) + 104729
  const next = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff
    return seed / 0x7fffffff
  }
  for (let i = tokens.length - 1; i > 0; i--) {
    const j = Math.floor(next() * (i + 1))
    ;[tokens[i], tokens[j]] = [tokens[j], tokens[i]]
  }
  const alreadySolved = tokens.length === lines.length && tokens.every((token, i) => token.text === lines[i])
  if (alreadySolved) tokens.reverse()
  return tokens
}

export function buildCodeJigsawPayload({ code, level }) {
  return JSON.stringify({
    code: '',
    stdin: '',
    tests: [],
    game: 'code-jigsaw',
    gameConfig: {
      assembled: String(code || ''),
      expected: jigsawSolutionLines(level),
    },
  })
}

export function evaluateCodeJigsawStars({ success, lineCount, targetLines, hintsUsed }) {
  if (!success) return 0
  let stars = 1
  // Second star: only the correct lines were used (no spare lines placed).
  if (lineCount <= targetLines) stars++
  if (hintsUsed === 0) stars++
  return stars
}
