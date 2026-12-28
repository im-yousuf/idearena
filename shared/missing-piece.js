/**
 * Missing Piece (PRD §9.13) — syntax.
 * Fill blanks from choices on early levels, then by typing the missing piece.
 */
export const MISSING_PIECE_LEVELS = [
  {
    number: 1,
    title: 'Say Hello',
    difficulty: 'Easy',
    mode: 'fill',
    inputMode: 'choices',
    xp: 50,
    targetLines: 1,
    template: 'print([[0]])',
    blanks: [{ accepted: ['"Hello!"', "'Hello!'"], choices: ['"Hello!"', "'Hello!'", 'Hello!', '5'] }],
    hints: [
      'What does a print() of text need around the words?',
      'Text values (strings) go in quotation marks.',
      'Choose "Hello!" so the line becomes print("Hello!").',
    ],
    solution: 'print("Hello!")',
  },
  {
    number: 2,
    title: 'Add It Up',
    difficulty: 'Easy',
    mode: 'fill',
    inputMode: 'choices',
    xp: 60,
    targetLines: 3,
    template: 'a = 2\nb = 3\nprint(a [[0]] b)',
    blanks: [{ accepted: ['+'], choices: ['+', '-', '*', '/'] }],
    hints: [
      'Which operator makes 2 and 3 into 5?',
      'Look at the gap between a and b — pick the arithmetic symbol.',
      'Choose + so the program prints a + b.',
    ],
    solution: 'a = 2\nb = 3\nprint(a + b)',
  },
  {
    number: 3,
    title: 'Loop Three Times',
    difficulty: 'Easy',
    mode: 'fill',
    inputMode: 'choices',
    xp: 75,
    targetLines: 2,
    template: 'for i in [[0]]:\n    print(i)',
    blanks: [{ accepted: ['range(3)'], choices: ['range(3)', 'range(2)', 'range(1, 3)', '3'] }],
    hints: [
      'What function gives a for-loop a countable sequence?',
      'range(3) counts 0, 1, 2 — exactly three numbers.',
      'Choose range(3) so the loop runs three times.',
    ],
    solution: 'for i in range(3):\n    print(i)',
  },
  {
    number: 4,
    title: 'Name Tag',
    difficulty: 'Easy',
    mode: 'fill',
    inputMode: 'choices',
    xp: 85,
    targetLines: 2,
    template: 'name = [[0]]\nprint("Hi " + name)',
    blanks: [{ accepted: ['"Yuta"', "'Yuta'"], choices: ['"Yuta"', "'Yuta'", 'Yuta', '5'] }],
    hints: [
      'The variable name will be joined to text with +, so what type should it be?',
      'Quotation marks make "Yuta" a string.',
      'Choose "Yuta" (or \'Yuta\') so it can join "Hi ".',
    ],
    solution: 'name = "Yuta"\nprint("Hi " + name)',
  },
  {
    number: 5,
    title: 'Old Enough',
    difficulty: 'Medium',
    mode: 'fill',
    inputMode: 'choices',
    xp: 90,
    targetLines: 5,
    template: 'age = 18\nif age [[0]] 18:\n    print("Adult")\nelse:\n    print("Teen")',
    blanks: [{ accepted: ['>='], choices: ['>=', '<=', '==', '>'] }],
    hints: [
      'Should an 18-year-old be treated as an adult here?',
      'The condition needs to be True when age is 18. Which symbol means "18 or older"?',
      'Choose >= so 18 >= 18 is True and the program prints "Adult".',
    ],
    solution: 'age = 18\nif age >= 18:\n    print("Adult")\nelse:\n    print("Teen")',
  },
  {
    number: 6,
    title: 'Countdown',
    difficulty: 'Medium',
    mode: 'fill',
    inputMode: 'type',
    xp: 95,
    targetLines: 4,
    template: 'count = 3\nwhile count [[0]] 0:\n    print(count)\n    count = count - [[1]]',
    blanks: [{ accepted: ['>'] }, { accepted: ['1'] }],
    hints: [
      'What should happen to count each time so the loop eventually stops?',
      'The while condition should be true for 3, 2 and 1, and false at 0.',
      'Type > in the first blank and 1 in the second blank.',
    ],
    solution: 'count = 3\nwhile count > 0:\n    print(count)\n    count = count - 1',
  },
  {
    number: 7,
    title: 'Even Numbers',
    difficulty: 'Medium',
    mode: 'fill',
    inputMode: 'type',
    xp: 100,
    targetLines: 3,
    template: 'for n in range(6):\n    if n [[0]] 2 == 0:\n        print(n)',
    blanks: [{ accepted: ['%'] }],
    hints: [
      'Which operator gives the remainder after division?',
      'A number is even when dividing by 2 leaves remainder 0.',
      'Type % so the condition is n % 2 == 0.',
    ],
    solution: 'for n in range(6):\n    if n % 2 == 0:\n        print(n)',
  },
  {
    number: 8,
    title: 'Build a List',
    difficulty: 'Hard',
    mode: 'fill',
    inputMode: 'type',
    xp: 110,
    targetLines: 4,
    template: 'items = []\nfor i in range(3):\n    items.[[0]](i)\nprint([[1]])',
    blanks: [{ accepted: ['append'] }, { accepted: ['items'] }],
    hints: [
      'Which list method adds one value to the end?',
      'The loop adds i to items; the last line should show the whole list.',
      'Type append in the first blank and items in the second.',
    ],
    solution: 'items = []\nfor i in range(3):\n    items.append(i)\nprint(items)',
  },
  {
    number: 9,
    title: 'Double It',
    difficulty: 'Hard',
    mode: 'fill',
    inputMode: 'type',
    xp: 120,
    targetLines: 3,
    template: 'def double(n):\n    [[0]] n * 2\nprint(double(4))',
    blanks: [{ accepted: ['return'] }],
    hints: [
      'How does a function send a value back to its caller?',
      'The indented line inside double() must hand back n * 2.',
      'Type return so the line reads return n * 2.',
    ],
    solution: 'def double(n):\n    return n * 2\nprint(double(4))',
  },
  {
    number: 10,
    title: 'Count Positives',
    difficulty: 'Hard',
    mode: 'fill',
    inputMode: 'type',
    xp: 130,
    targetLines: 7,
    template: 'def count_positive(numbers):\n    total = 0\n    for n in numbers:\n        if n [[0]] 0:\n            total = total + [[1]]\n    [[2]] total\nprint(count_positive([-1, 2, 3]))',
    blanks: [{ accepted: ['>'] }, { accepted: ['1'] }, { accepted: ['return'] }],
    hints: [
      'How do you tell a positive number apart from zero and negatives?',
      'Each positive number adds one to the count, then the function hands the total back.',
      'Type > in the first blank, 1 in the second, and return in the third.',
    ],
    solution: 'def count_positive(numbers):\n    total = 0\n    for n in numbers:\n        if n > 0:\n            total = total + 1\n    return total\nprint(count_positive([-1, 2, 3]))',
  },
]

export const MISSING_PIECE_TOTAL_LEVELS = MISSING_PIECE_LEVELS.length

export function getMissingPieceLevel(number) {
  return MISSING_PIECE_LEVELS.find((l) => l.number === Number(number)) || null
}

/** Replace [[n]] markers in the template with the student's current values. */
export function assembleMissingPiece(level, values) {
  return String(level?.template || '').replace(/\[\[(\d+)\]\]/g, (_, index) => {
    const value = values?.[Number(index)]
    return value === undefined || value === null ? '' : String(value)
  })
}

export function buildMissingPiecePayload(args) {
  const { code, level, values } = args || {}
  const submitted = (values || []).map((value) => String(value ?? ''))
  return JSON.stringify({
    code: String(code || ''),
    stdin: '',
    tests: [],
    game: 'missing-piece',
    gameConfig: {
      values: submitted,
      accepted: level.blanks.map((blank) => blank.accepted),
      assembled: assembleMissingPiece(level, submitted),
    },
  })
}

export function evaluateMissingPieceStars({ success, attempts = 0, hintsUsed }) {
  if (!success) return 0
  let stars = 1
  // Second star: all blanks correct on the very first check.
  if (attempts === 0) stars++
  if (hintsUsed === 0) stars++
  return stars
}
