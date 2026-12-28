/**
 * Variable Vault (PRD §9.15) — variables.
 * Trace how values change line by line and enter the final values to open a safe.
 */

const vault = (number, title, difficulty, xp, snippet, variables, hints) => ({
  number,
  title,
  difficulty,
  mode: 'trace',
  xp,
  targetLines: variables.length,
  snippet,
  variables,
  hints,
  solution: '# Trace the snippet and enter the final value of every target variable.',
})

export const VARIABLE_VAULT_LEVELS = [
  vault(1, 'First Safe', 'Easy', 50,
    'x = 5\nx = x + 3',
    ['x'], [
      'Start at the top: x holds 5 after the first line.',
      'The second line reads the old x (5) and adds 3, then stores the result back in x.',
      '5 + 3 = 8, so type 8 in the x dial.',
    ]),
  vault(2, 'Two Names', 'Easy', 60,
    'age = 10\nage = age + 2\nyears = age * 2',
    ['age', 'years'], [
      'After age = age + 2, what is the new value of age?',
      'years uses the new age value, not the original 10.',
      'age is 12 and years is 12 * 2 = 24.',
    ]),
  vault(3, 'Text Message', 'Easy', 75,
    'name = "Yuta"\ngreeting = "Hi " + name',
    ['greeting'], [
      'name holds the text "Yuta".',
      'The + joins the two strings, including the space after Hi.',
      'Enter Hi Yuta — quotes are optional.',
    ]),
  vault(4, 'Swap', 'Medium', 85,
    'a = 3\nb = 8\nc = a\na = b\nb = c',
    ['a', 'b'], [
      'c saves the old a before a changes.',
      'a takes the value of b (8), then b takes the value of c (3).',
      'a = 8 and b = 3.',
    ]),
  vault(5, 'Counter Steps', 'Medium', 90,
    'count = 1\ncount = count * 3\ncount = count + 4\ncount = count * 2',
    ['count'], [
      'Update count one line at a time.',
      '1 * 3 = 3, then 3 + 4 = 7.',
      'Finally 7 * 2 = 14, so count is 14.',
    ]),
  vault(6, 'Boolean Flag', 'Medium', 95,
    'name = "gate"\nopen = False\nopen = name == "gate"',
    ['open'], [
      'False is replaced by the result of a comparison.',
      'Is "gate" equal to "gate"? Equality uses ==.',
      'The comparison is True, so open is True (capital T).',
    ]),
  vault(7, 'String Build', 'Medium', 100,
    'word = "py"\nword = word + "thon"\nlength = len(word)',
    ['word', 'length'], [
      'Joining "py" and "thon" makes a short word.',
      'len() counts the characters in the new word.',
      'word is python and length is 6.',
    ]),
  vault(8, 'Loop Trace', 'Hard', 115,
    'total = 0\nfor n in range(1, 5):\n    total = total + n',
    ['total'], [
      'range(1, 5) gives 1, 2, 3, 4 — it stops before 5.',
      'Add each n to total one loop turn at a time: 0+1, then +2, then +3, then +4.',
      'The final total is 10.',
    ]),
  vault(9, 'Loop & Condition', 'Hard', 125,
    'score = 0\nfor n in [2, 5, 8, 3]:\n    if n > 4:\n        score = score + n',
    ['score'], [
      'Only numbers greater than 4 pass the if check.',
      'From [2, 5, 8, 3], which values are greater than 4?',
      'Add 5 + 8 = 13, so score is 13.',
    ]),
  vault(10, 'Master Vault', 'Hard', 140,
    'x = 2\ny = 5\nfor i in range(3):\n    x = x * 2\n    y = y + x\nfinal = x + y',
    ['x', 'y', 'final'], [
      'Track x and y through three loop turns; i is 0, 1, 2.',
      'Turn 1: x = 4, y = 9. Turn 2: x = 8, y = 17. Keep going for Turn 3.',
      'Turn 3 gives x = 16 and y = 33, so final = 16 + 33 = 49.',
    ]),
]

export const VARIABLE_VAULT_TOTAL_LEVELS = VARIABLE_VAULT_LEVELS.length

export function getVariableVaultLevel(number) {
  return VARIABLE_VAULT_LEVELS.find((l) => l.number === Number(number)) || null
}

export function buildVariableVaultPayload({ level, values }) {
  return JSON.stringify({
    code: '',
    stdin: '',
    tests: [],
    game: 'variable-vault',
    gameConfig: {
      snippet: level.snippet,
      variables: level.variables || [],
      values: (values || []).map((value) => String(value ?? '')),
    },
  })
}

export function evaluateVariableVaultStars({ success, attempts = 0, hintsUsed }) {
  if (!success) return 0
  let stars = 1
  if (attempts === 0) stars++
  if (hintsUsed === 0) stars++
  return stars
}
