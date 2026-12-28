/**
 * Output Oracle (PRD §9.4) — reading code.
 * Predict what a program prints before it runs.
 * Levels: prints, variables, conditions, loops, functions.
 * Correct rounds build a streak; stars reward a clean first check and no hints.
 */

const round = (snippet, outputs = 1) => ({ snippet, outputs })

const oracle = (number, title, difficulty, xp, rounds, hints) => ({
  number,
  title,
  difficulty,
  mode: 'predict',
  xp,
  targetLines: rounds.length,
  rounds,
  hints,
  solution: rounds.map((item) => item.snippet).join('\n\n'),
})

export const OUTPUT_ORACLE_LEVELS = [
  oracle(1, 'First Prints', 'Easy', 50, [
    round('print("Hello, arena!")'),
    round('print(7)'),
    round('print(2 + 3 * 4)'),
  ], [
    'Each print() call writes exactly what is inside its brackets.',
    'Text keeps its letters without the quotes; numbers show their value. Multiplication happens before addition.',
    'The three outputs are Hello, arena! / 7 / 14.',
  ]),
  oracle(2, 'Print Tricks', 'Easy', 60, [
    round('print("Py" + "thon")'),
    round('print("Score:", 10)'),
    round('print("ha" * 3)'),
  ], [
    'Adding two pieces of text joins them together. A comma inside print() adds a space.',
    'Multiplying text by a number repeats it.',
    'The outputs are Python / Score: 10 / hahaha.',
  ]),
  oracle(3, 'Name Tags', 'Easy', 75, [
    round('x = 5\ny = x + 2\nx = 1\nprint(x, y)'),
    round('name = "Yuta"\nname = name + "!"\nprint(name)'),
    round('a = 3\nb = 4\na, b = b, a\nprint(a, b)'),
  ], [
    'Read the lines top to bottom and update each variable in order.',
    'In the first snippet y is calculated before x changes to 1. In the last snippet both values swap at once.',
    'The outputs are 1 7 / Yuta! / 4 3.',
  ]),
  oracle(4, 'Branching', 'Medium', 85, [
    round('age = 15\nif age >= 18:\n    print("adult")\nelse:\n    print("young")'),
    round('score = 70\nif score >= 90:\n    print("A")\nelif score >= 70:\n    print("B")\nelse:\n    print("C")'),
    round('x = 8\nif x % 2 == 0 and x > 5:\n    print("yes")\nelse:\n    print("no")'),
  ], [
    'Only the branch whose condition is True runs. Check each test in order.',
    'For score = 70 the first test fails but the elif test passes. The last condition uses and, so both sides must be True.',
    'The outputs are young / B / yes.',
  ]),
  oracle(5, 'Loop Basics', 'Medium', 90, [
    round('for i in range(3):\n    print(i)', 3),
    round('total = 0\nfor n in range(1, 5):\n    total = total + n\nprint(total)'),
    round('for c in "cat":\n    print(c.upper())', 3),
  ], [
    'range(3) gives 0, 1, 2. range(1, 5) stops before 5.',
    'A loop over text visits one letter at a time, and upper() makes letters capital.',
    'The outputs are 0 / 1 / 2 on separate lines, then 10, then C / A / T.',
  ]),
  oracle(6, 'While Loops', 'Medium', 95, [
    round('n = 3\nwhile n > 0:\n    print(n)\n    n = n - 1', 3),
    round('x = 1\nwhile x < 20:\n    x = x * 2\nprint(x)'),
    round('count = 0\nfor i in range(4):\n    if i % 2 == 0:\n        count = count + 1\nprint(count)'),
  ], [
    'A while loop repeats until its condition becomes False.',
    'In the first snippet n counts down 3, 2, 1. In the second x doubles until it reaches 32. In the third only even i values add 1.',
    'The outputs are 3 / 2 / 1, then 32, then 2.',
  ]),
  oracle(7, 'Loop + Condition', 'Medium', 100, [
    round('for i in range(5):\n    if i % 2 == 0:\n        print(i)', 3),
    round('s = 0\nfor n in [2, 5, 8]:\n    if n > 3:\n        s = s + n\nprint(s)'),
    round('for i in range(1, 4):\n    print("*" * i)', 3),
  ], [
    'The if statement sits inside the loop, so it runs on every loop turn.',
    'Even numbers in range(5) are 0, 2, 4. From [2, 5, 8], only 5 and 8 are greater than 3. Text multiplied by i repeats i times.',
    'The outputs are 0 / 2 / 4, then 13, then * / ** / ***.',
  ]),
  oracle(8, 'Function Calls', 'Hard', 115, [
    round('def double(x):\n    return x * 2\nprint(double(6))'),
    round('def greet(name):\n    return "Hi " + name\nprint(greet("Yuta"))'),
    round('def add(a, b=10):\n    return a + b\nprint(add(5))\nprint(add(5, 2))', 2),
  ], [
    'The function body only runs when the function is called. The value after return goes back to the call.',
    'When add(5) is called without b, the default value 10 is used. add(5, 2) supplies b = 2 instead.',
    'The outputs are 12, then Hi Yuta, then 15 and 7 on separate lines.',
  ]),
  oracle(9, 'Functions & Loops', 'Hard', 125, [
    round('def total(nums):\n    s = 0\n    for n in nums:\n        s = s + n\n    return s\nprint(total([1, 2, 3, 4]))'),
    round('def count_down(n):\n    for i in range(n, 0, -1):\n        print(i)\ncount_down(3)', 3),
    round('def repair(word):\n    return word.replace("a", "o")\nprint(repair("banana"))'),
  ], [
    'Follow the argument into the function, run its loop, then print the return value.',
    'range(3, 0, -1) counts down 3, 2, 1. replace("a", "o") swaps every a for an o.',
    'The outputs are 10, then 3 / 2 / 1 on separate lines, then bonono.',
  ]),
  oracle(10, 'Master Predictor', 'Hard', 140, [
    round('values = [3, 6, 9]\ntotal = 0\nfor v in values:\n    if v % 2 == 0:\n        total = total + v\nprint(total)'),
    round('def fizz(n):\n    if n % 3 == 0 and n % 5 == 0:\n        return "FizzBuzz"\n    if n % 3 == 0:\n        return "Fizz"\n    return str(n)\nprint(fizz(15))\nprint(fizz(4))', 2),
    round('word = "arena"\nresult = ""\nfor i in range(len(word)):\n    if i % 2 == 0:\n        result = result + word[i]\nprint(result)'),
  ], [
    'Trace each loop turn slowly and write down the current value of every variable.',
    'In the last snippet only even indices (0, 2, 4) are added to result. In the middle snippet fizz returns as soon as a condition matches.',
    'The outputs are 6, then FizzBuzz and 4 on separate lines, then aea.',
  ]),
]

export const OUTPUT_ORACLE_TOTAL_LEVELS = OUTPUT_ORACLE_LEVELS.length

export function getOutputOracleLevel(number) {
  return OUTPUT_ORACLE_LEVELS.find((l) => l.number === Number(number)) || null
}

export function outputOracleAnswerCount(level) {
  return (level?.rounds || []).reduce((sum, item) => sum + (Number(item.outputs) || 1), 0)
}

export function buildOutputOraclePayload({ level, values }) {
  return JSON.stringify({
    code: '',
    stdin: '',
    tests: [],
    game: 'output-oracle',
    gameConfig: {
      rounds: (level.rounds || []).map((item) => ({ snippet: item.snippet, outputs: Number(item.outputs) || 1 })),
      values: (values || []).map((value) => String(value ?? '')),
    },
  })
}

export function evaluateOutputOracleStars({ success, attempts = 0, hintsUsed }) {
  if (!success) return 0
  let stars = 1
  if (attempts === 0) stars++
  if (hintsUsed === 0) stars++
  return stars
}
