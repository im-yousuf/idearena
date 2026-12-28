/**
 * Password Forge (PRD §9.16) — strings.
 * Write a function that checks a password against a rule list.
 * Made-up passwords only — never real credentials.
 * Levels build up from one rule to a full strength validator.
 */
export const PASSWORD_FORGE_LEVELS = [
  {
    number: 1,
    title: 'Length Check',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 50,
    targetLines: 2,
    rules: ['Length >= 6 characters'],
    cases: [
      { password: 'abc123', expected: true, rule: -1 },
      { password: 'hello!', expected: true, rule: -1 },
      { password: 'abc12', expected: false, rule: 0 },
      { password: '123', expected: false, rule: 0 },
      { password: 'z', expected: false, rule: 0 },
    ],
    starterCode: '# Return True when pw has at least 6 characters.\ndef is_strong(pw):\n    return False\n',
    hints: [
      'Which built-in function tells you how many characters a string has?',
      'Use len(pw), and >= so that exactly 6 characters is allowed.',
      'Write return len(pw) >= 6 inside is_strong(pw).',
    ],
    solution: 'def is_strong(pw):\n    return len(pw) >= 6',
  },
  {
    number: 2,
    title: 'Add a Digit',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 60,
    targetLines: 3,
    rules: ['Length >= 6 characters', 'Contains a digit'],
    cases: [
      { password: 'abc123', expected: true, rule: -1 },
      { password: 'Passw0rd', expected: true, rule: -1 },
      { password: 'hello7', expected: true, rule: -1 },
      { password: 'ab12', expected: false, rule: 0 },
      { password: '12345', expected: false, rule: 0 },
      { password: 'abcdef', expected: false, rule: 1 },
      { password: 'hellooo', expected: false, rule: 1 },
    ],
    starterCode: '# Return True when pw is long enough AND has a digit.\ndef is_strong(pw):\n    return False\n',
    hints: [
      'A password needs at least 6 characters and at least one digit.',
      'Loop over the characters or use any() with c.isdigit() to look for a digit.',
      'Set digit = any(c.isdigit() for c in pw), then return len(pw) >= 6 and digit.',
    ],
    solution: 'def is_strong(pw):\n    digit = any(c.isdigit() for c in pw)\n    return len(pw) >= 6 and digit',
  },
  {
    number: 3,
    title: 'Add Uppercase',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 75,
    targetLines: 4,
    rules: ['Length >= 6 characters', 'Contains a digit', 'Contains an uppercase letter'],
    cases: [
      { password: 'Abc123', expected: true, rule: -1 },
      { password: 'Xy9zzz', expected: true, rule: -1 },
      { password: 'Passw0rd', expected: true, rule: -1 },
      { password: 'Ab1', expected: false, rule: 0 },
      { password: 'Xy9zz', expected: false, rule: 0 },
      { password: 'Abcdef', expected: false, rule: 1 },
      { password: 'HelloThere', expected: false, rule: 1 },
      { password: 'abc123', expected: false, rule: 2 },
      { password: 'passw0rd', expected: false, rule: 2 },
    ],
    starterCode: '# Return True when pw is long enough, has a digit and an uppercase letter.\ndef is_strong(pw):\n    return False\n',
    hints: [
      'Now there are three rules to check. Every one of them must be True.',
      'Use any() twice: one check with c.isdigit() and one with c.isupper().',
      'Set digit and upper with any(), then return len(pw) >= 6 and digit and upper.',
    ],
    solution: 'def is_strong(pw):\n    digit = any(c.isdigit() for c in pw)\n    upper = any(c.isupper() for c in pw)\n    return len(pw) >= 6 and digit and upper',
  },
  {
    number: 4,
    title: 'Power Up',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 85,
    targetLines: 5,
    rules: ['Length >= 8 characters', 'Contains a digit', 'Contains an uppercase letter', 'Contains a symbol from !@#$%^&*'],
    cases: [
      { password: 'Abc123!x', expected: true, rule: -1 },
      { password: 'Hello@2026', expected: true, rule: -1 },
      { password: 'Z9!aaaaa', expected: true, rule: -1 },
      { password: 'Ab1!xyz', expected: false, rule: 0 },
      { password: 'Abcdef!x', expected: false, rule: 1 },
      { password: 'abc123!x', expected: false, rule: 2 },
      { password: 'Abc12345', expected: false, rule: 3 },
    ],
    hints: [
      'Three rules from before stay, but the minimum length grows to 8.',
      'Add a symbol check with any(c in "!@#$%^&*" for c in pw).',
      'Combine len(pw) >= 8, digit, upper and symbol with and.',
    ],
    solution: 'def is_strong(pw):\n    digit = any(c.isdigit() for c in pw)\n    upper = any(c.isupper() for c in pw)\n    symbol = any(c in "!@#$%^&*" for c in pw)\n    return len(pw) >= 8 and digit and upper and symbol',
  },
  {
    number: 5,
    title: 'No Spaces',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 95,
    targetLines: 5,
    rules: ['Length >= 8 characters', 'Contains a digit', 'Contains an uppercase letter', 'Contains no spaces'],
    cases: [
      { password: 'Abc123!x', expected: true, rule: -1 },
      { password: 'Hello@2026', expected: true, rule: -1 },
      { password: 'Xy9zzzzz', expected: true, rule: -1 },
      { password: 'Ab1!xyz', expected: false, rule: 0 },
      { password: 'Abcdef!x', expected: false, rule: 1 },
      { password: 'abc123!x', expected: false, rule: 2 },
      { password: 'Abc 123!', expected: false, rule: 3 },
      { password: 'Hello 2026', expected: false, rule: 3 },
    ],
    hints: [
      'Spaces are not allowed anywhere in the password.',
      'Use the in operator with not: " " not in pw.',
      'Set no_space = " " not in pw and include it in the return with and.',
    ],
    solution: 'def is_strong(pw):\n    digit = any(c.isdigit() for c in pw)\n    upper = any(c.isupper() for c in pw)\n    no_space = " " not in pw\n    return len(pw) >= 8 and digit and upper and no_space',
  },
  {
    number: 6,
    title: 'Both Cases',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 100,
    targetLines: 5,
    rules: ['Length >= 8 characters', 'Contains a digit', 'Contains an uppercase letter', 'Contains a lowercase letter'],
    cases: [
      { password: 'Abc123!x', expected: true, rule: -1 },
      { password: 'Hello2026', expected: true, rule: -1 },
      { password: 'Xy9zzzzz', expected: true, rule: -1 },
      { password: 'Ab1!xyz', expected: false, rule: 0 },
      { password: 'Abcdef!x', expected: false, rule: 1 },
      { password: 'abc123!x', expected: false, rule: 2 },
      { password: 'ABC123!X', expected: false, rule: 3 },
    ],
    hints: [
      'Passwords now need both an uppercase letter and a lowercase letter.',
      'Check lowercase letters with any(c.islower() for c in pw).',
      'Add lower = any(c.islower() for c in pw) and put lower in the return with and.',
    ],
    solution: 'def is_strong(pw):\n    digit = any(c.isdigit() for c in pw)\n    upper = any(c.isupper() for c in pw)\n    lower = any(c.islower() for c in pw)\n    return len(pw) >= 8 and digit and upper and lower',
  },
  {
    number: 7,
    title: 'Banned Words',
    difficulty: 'Hard',
    mode: 'type',
    xp: 115,
    targetLines: 7,
    rules: ['Length >= 8 characters', 'Contains a digit', 'Contains an uppercase letter', 'Contains a lowercase letter', 'Does not contain a banned word'],
    cases: [
      { password: 'Bridge2026', expected: true, rule: -1 },
      { password: 'Hello2026', expected: true, rule: -1 },
      { password: 'Xy9zzzzz', expected: true, rule: -1 },
      { password: 'Ab1!xyz', expected: false, rule: 0 },
      { password: 'Abcdef!x', expected: false, rule: 1 },
      { password: 'abc123!x', expected: false, rule: 2 },
      { password: 'ABC123!X', expected: false, rule: 3 },
      { password: 'Password1', expected: false, rule: 4 },
      { password: 'Qwerty2026', expected: false, rule: 4 },
      { password: 'Python2026', expected: false, rule: 4 },
    ],
    starterCode: '# Return True when pw meets every rule.\n# Banned words: password, qwerty, python, arena\ndef is_strong(pw):\n    return False\n',
    hints: [
      'Check the banned words against a lowercase copy of the password: pw.lower().',
      'Use all(word not in pw.lower() for word in banned) to make sure none appear.',
      'Make banned = ["password", "qwerty", "python", "arena"], set clean = all(...), then and clean in the return.',
    ],
    solution: 'def is_strong(pw):\n    digit = any(c.isdigit() for c in pw)\n    upper = any(c.isupper() for c in pw)\n    lower = any(c.islower() for c in pw)\n    banned = ["password", "qwerty", "python", "arena"]\n    clean = all(word not in pw.lower() for word in banned)\n    return len(pw) >= 8 and digit and upper and lower and clean',
  },
  {
    number: 8,
    title: 'Start and End',
    difficulty: 'Hard',
    mode: 'type',
    xp: 125,
    targetLines: 4,
    rules: ['Length >= 8 characters', 'Contains an uppercase letter', 'Contains a lowercase letter', 'Starts with a letter', 'Ends with a digit'],
    cases: [
      { password: 'Abcdefg1', expected: true, rule: -1 },
      { password: 'Hello2026', expected: true, rule: -1 },
      { password: 'Xy9zzzz2', expected: true, rule: -1 },
      { password: 'Abcdef1', expected: false, rule: 0 },
      { password: 'abcdefg1', expected: false, rule: 1 },
      { password: 'ABCDEFG1', expected: false, rule: 2 },
      { password: '1Abcdef2', expected: false, rule: 3 },
      { password: 'Abcdefg!', expected: false, rule: 4 },
      { password: 'Abcde12x', expected: false, rule: 4 },
    ],
    starterCode: '# Return True when pw starts with a letter and ends with a digit.\ndef is_strong(pw):\n    return False\n',
    hints: [
      'The first character is pw[0] and the last character is pw[-1].',
      'Use pw[0].isalpha() to check the first character is a letter.',
      'Use pw[-1].isdigit() to check the last character is a digit, and combine every rule with and.',
    ],
    solution: 'def is_strong(pw):\n    upper = any(c.isupper() for c in pw)\n    lower = any(c.islower() for c in pw)\n    return len(pw) >= 8 and upper and lower and pw[0].isalpha() and pw[-1].isdigit()',
  },
  {
    number: 9,
    title: 'No Spaces Allowed',
    difficulty: 'Hard',
    mode: 'type',
    xp: 135,
    targetLines: 6,
    rules: ['Length >= 10 characters', 'Contains an uppercase letter', 'Contains a lowercase letter', 'Contains a digit', 'Contains a symbol from !@#$%^&*', 'Contains no spaces'],
    cases: [
      { password: 'Abcdefg1!x', expected: true, rule: -1 },
      { password: 'Hello@2026!', expected: true, rule: -1 },
      { password: 'Strong#Pass9', expected: true, rule: -1 },
      { password: 'Abcdef1!x', expected: false, rule: 0 },
      { password: 'abcdefg1!x', expected: false, rule: 1 },
      { password: 'ABCDEFG1!X', expected: false, rule: 2 },
      { password: 'Abcdefg!XX', expected: false, rule: 3 },
      { password: 'Abcdefg12X', expected: false, rule: 4 },
      { password: 'Abc 123!Xy', expected: false, rule: 5 },
    ],
    starterCode: '# Return True when pw meets every rule (length 10+).\ndef is_strong(pw):\n    return False\n',
    hints: [
      'Six rules now: length 10+, upper, lower, digit, symbol and no spaces.',
      'Reuse the any() checks from earlier levels and add a symbol check.',
      'Return len(pw) >= 10 and upper and lower and digit and symbol and " " not in pw.',
    ],
    solution: 'def is_strong(pw):\n    upper = any(c.isupper() for c in pw)\n    lower = any(c.islower() for c in pw)\n    digit = any(c.isdigit() for c in pw)\n    symbol = any(c in "!@#$%^&*" for c in pw)\n    return len(pw) >= 10 and upper and lower and digit and symbol and " " not in pw',
  },
  {
    number: 10,
    title: 'Forge Master',
    difficulty: 'Hard',
    mode: 'type',
    xp: 150,
    targetLines: 7,
    rules: ['Length >= 10 characters', 'Contains an uppercase letter', 'Contains a lowercase letter', 'Contains a symbol from !@#$%^&*', 'Contains no spaces', 'Does not contain a banned word', 'Ends with a digit'],
    cases: [
      { password: 'Bridge!2026', expected: true, rule: -1 },
      { password: 'Hello@2026', expected: true, rule: -1 },
      { password: 'Xy9!zzzzz2', expected: true, rule: -1 },
      { password: 'Abcde1!X9', expected: false, rule: 0 },
      { password: 'abcdef1!x9', expected: false, rule: 1 },
      { password: 'ABCDEF1!X9', expected: false, rule: 2 },
      { password: 'AbcdefgX12', expected: false, rule: 3 },
      { password: 'Abc 12!Xy9', expected: false, rule: 4 },
      { password: 'Password!9', expected: false, rule: 5 },
      { password: 'Qwerty!2026', expected: false, rule: 5 },
      { password: 'Abcdefg1!x', expected: false, rule: 6 },
    ],
    starterCode: '# Return True when pw meets all seven rules.\n# Banned words: password, qwerty, python, arena, admin\ndef is_strong(pw):\n    return False\n',
    hints: [
      'This combines every idea from the forge: cases, symbol, spaces, banned words and the last character.',
      'Check banned words on pw.lower() with all(word not in pw.lower() for word in banned).',
      'Return len(pw) >= 10 and upper and lower and symbol and " " not in pw and clean and pw[-1].isdigit().',
    ],
    solution: 'def is_strong(pw):\n    upper = any(c.isupper() for c in pw)\n    lower = any(c.islower() for c in pw)\n    symbol = any(c in "!@#$%^&*" for c in pw)\n    banned = ["password", "qwerty", "python", "arena", "admin"]\n    clean = all(word not in pw.lower() for word in banned)\n    return len(pw) >= 10 and upper and lower and symbol and " " not in pw and clean and pw[-1].isdigit()',
  },
]

export const PASSWORD_FORGE_TOTAL_LEVELS = PASSWORD_FORGE_LEVELS.length

export function getPasswordForgeLevel(number) {
  return PASSWORD_FORGE_LEVELS.find((l) => l.number === Number(number)) || null
}

export function buildPasswordForgePayload({ code, level }) {
  return JSON.stringify({
    code: String(code || ''),
    stdin: '',
    tests: [],
    game: 'password-forge',
    gameConfig: {
      functionName: level.functionName || 'is_strong',
      rules: (level.rules || []).map((label) => ({ label })),
      cases: (level.cases || []).map((item) => ({
        password: item.password,
        expected: Boolean(item.expected),
        rule: Number.isInteger(item.rule) ? item.rule : -1,
      })),
    },
  })
}

export function evaluatePasswordForgeStars({ success, lineCount, targetLines, hintsUsed }) {
  if (!success) return 0
  let stars = 1
  if (lineCount <= targetLines) stars++
  if (hintsUsed === 0) stars++
  return stars
}
