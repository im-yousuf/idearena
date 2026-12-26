/**
 * Password Forge (PRD §9.16) — strings.
 * Write code that builds or checks a password against a rule list.
 * Made-up passwords only — never real credentials.
 */
export const PASSWORD_FORGE_LEVELS = [
  { number: 1, title: 'Length Check', difficulty: 'Easy', mode: 'blocks', xp: 50, targetLines: 5, hints: ['Check len(password) against a minimum.', 'Use if/else to accept or reject.'], solution: 'password = "abc123"\nif len(password) >= 6:\n    print("OK")' },
  { number: 2, title: 'Has Number', difficulty: 'Easy', mode: 'blocks', xp: 60, targetLines: 7, hints: ['Check if any character is a digit.', 'Loop through characters with for.'], solution: 'password = "abc123"\nhas_digit = False\nfor c in password:\n    if c.isdigit():\n        has_digit = True\nprint(has_digit)' },
  { number: 3, title: 'Has Upper', difficulty: 'Easy', mode: 'blocks', xp: 75, targetLines: 8, hints: ['Check for uppercase letters.', 'Use .isupper() on each character.'], solution: 'password = "Abc123"\nhas_upper = False\nfor c in password:\n    if c.isupper():\n        has_upper = True\nprint(has_upper)' },
  { number: 4, title: 'All Rules', difficulty: 'Medium', mode: 'arrange', xp: 85, targetLines: 12, hints: ['Combine length, digit, and uppercase checks.', 'All three must be True.'], solution: 'password = "Abc123"\nok = len(password) >= 6\nfor c in password:\n    if c.isdigit():\n        ok = True\n    if c.isupper():\n        ok = True\nprint(ok)' },
  { number: 5, title: 'No Common Words', difficulty: 'Medium', mode: 'arrange', xp: 90, targetLines: 14, hints: ['Check the password is not in a banned list.', 'Use "not in" with a list.'], solution: 'password = "mypassword"\nbanned = ["password", "123456", "qwerty"]\nprint(password not in banned)' },
  { number: 6, title: 'Build Password', difficulty: 'Medium', mode: 'arrange', xp: 95, targetLines: 12, hints: ['Construct a password from parts.', 'Use string concatenation.'], solution: 'part1 = "Ab"\npart2 = "c1"\npart3 = "23"\npassword = part1 + part2 + part3\nprint(password)' },
  { number: 7, title: 'Strength Score', difficulty: 'Hard', mode: 'type', xp: 110, targetLines: 16, hints: ['Score the password: +1 for length, +1 for digit, +1 for upper.', 'Print the total score.'], solution: 'password = "Abc123"\nscore = 0\nif len(password) >= 6:\n    score = score + 1\nfor c in password:\n    if c.isdigit():\n        score = score + 1\n    if c.isupper():\n        score = score + 1\nprint(score)' },
  { number: 8, title: 'Generator', difficulty: 'Hard', mode: 'type', xp: 120, targetLines: 18, hints: ['Build a password from character pools.', 'Use random choices from letters and digits.'], solution: 'import random\nchars = "abc123"\npassword = ""\nfor i in range(6):\n    password = password + random.choice(chars)\nprint(password)' },
  { number: 9, title: 'Validator', difficulty: 'Hard', mode: 'type', xp: 130, targetLines: 20, hints: ['Write a function that returns True/False.', 'Check all rules inside the function.'], solution: 'def check(pw):\n    if len(pw) < 6:\n        return False\n    return True\nprint(check("Abc123"))' },
  { number: 10, title: 'Forge Master', difficulty: 'Hard', mode: 'type', xp: 150, targetLines: 25, hints: ['Combine generation and validation.', 'Make a strong, valid password.'], solution: 'password = "Str0ng!"\nprint(len(password) >= 6)' },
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
    gameConfig: { level: level.number },
  })
}

export function evaluatePasswordForgeStars({ success, lineCount, targetLines, hintsUsed }) {
  if (!success) return 0
  let stars = 1
  if (lineCount <= targetLines) stars++
  if (hintsUsed === 0) stars++
  return stars
}
