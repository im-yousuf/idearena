/**
 * Bug Hunt (PRD §9.6) — debugging.
 * Repair a broken machine by fixing its code.
 * Levels: syntax, names, indentation, logic, multiple bugs.
 */
export const BUG_HUNT_LEVELS = [
  {
    number: 1,
    title: 'Missing Colon',
    difficulty: 'Easy',
    mode: 'fix',
    bugType: 'syntax',
    xp: 50,
    targetLines: 2,
    starterCode: 'for i in range(3)\n    print(i)\n',
    hints: [
      'Read the error line — what did Python expect at the end of the for line?',
      'A for-loop header needs a colon (:) before the indented block.',
      'Add : after range(3) so the line reads for i in range(3): then run the tests.',
    ],
    solution: 'for i in range(3):\n    print(i)',
    tests: [
      { name: 'Prints 0, 1, and 2', code: 'assert lines == ["0", "1", "2"], "Expected 0, 1 and 2 printed on separate lines."' },
    ],
  },
  {
    number: 2,
    title: 'Broken Quotes',
    difficulty: 'Easy',
    mode: 'fix',
    bugType: 'syntax',
    xp: 60,
    targetLines: 1,
    starterCode: 'print("Hello, Yuta!)\n',
    hints: [
      'Look closely at the quotation marks around the message.',
      'Every string needs an opening quote and a matching closing quote.',
      'Close the string before the final parenthesis: print("Hello, Yuta!").',
    ],
    solution: 'print("Hello, Yuta!")',
    tests: [
      { name: 'Prints Hello, Yuta!', code: 'assert lines == ["Hello, Yuta!"], "Expected exactly: Hello, Yuta!"' },
    ],
  },
  {
    number: 3,
    title: 'Wrong Name',
    difficulty: 'Easy',
    mode: 'fix',
    bugType: 'names',
    xp: 75,
    targetLines: 2,
    starterCode: 'name = "Yuta"\nprint(nam)\n',
    hints: [
      'The NameError points at a name Python has never seen.',
      'Compare the name you created with the name you print.',
      'Change nam to name so it matches the variable on the first line.',
    ],
    solution: 'name = "Yuta"\nprint(name)',
    tests: [
      { name: 'Prints Yuta', code: 'assert lines == ["Yuta"], "Expected exactly: Yuta"' },
    ],
  },
  {
    number: 4,
    title: 'Indent Trouble',
    difficulty: 'Medium',
    mode: 'fix',
    bugType: 'indentation',
    xp: 85,
    targetLines: 2,
    starterCode: 'for i in range(3):\nprint(i)\n',
    hints: [
      'Which line is supposed to repeat inside the loop?',
      'Lines inside a for-loop need 4 spaces of indentation.',
      'Indent print(i) by 4 spaces so it sits under the for line.',
    ],
    solution: 'for i in range(3):\n    print(i)',
    tests: [
      { name: 'Prints 0, 1, and 2', code: 'assert lines == ["0", "1", "2"], "Expected 0, 1 and 2 printed on separate lines."' },
    ],
  },
  {
    number: 5,
    title: 'Off By Sign',
    difficulty: 'Medium',
    mode: 'fix',
    bugType: 'logic',
    xp: 90,
    targetLines: 4,
    starterCode: 'total = 0\nfor n in range(1, 4):\n    total = total - n\nprint(total)\n',
    hints: [
      'What total do you expect from 1 + 2 + 3? What does the program print now?',
      'Check the operator on the line that updates total inside the loop.',
      'Change total - n to total + n so the program adds each number.',
    ],
    solution: 'total = 0\nfor n in range(1, 4):\n    total = total + n\nprint(total)',
    tests: [
      { name: 'Prints 6', code: 'assert lines == ["6"], "Expected the total to be 6."' },
      { name: 'Stores the total in total', code: 'assert ns.get("total") == 6, "The variable total should equal 6."' },
    ],
  },
  {
    number: 6,
    title: 'Wrong Condition',
    difficulty: 'Medium',
    mode: 'fix',
    bugType: 'logic',
    xp: 95,
    targetLines: 5,
    starterCode: 'for age in [12, 20]:\n    if age > 18:\n        print("Minor")\n    else:\n        print("Adult")\n',
    hints: [
      'For age 12, which label should be printed?',
      'An age is a minor when it is below 18 — check the comparison and the labels.',
      'Swap the condition or labels so 12 prints Minor and 20 prints Adult: if age < 18 prints Minor.',
    ],
    solution: 'for age in [12, 20]:\n    if age < 18:\n        print("Minor")\n    else:\n        print("Adult")',
    tests: [
      { name: 'Labels 12 as Minor and 20 as Adult', code: 'assert lines == ["Minor", "Adult"], "12 should print Minor and 20 should print Adult."' },
    ],
  },
  {
    number: 7,
    title: 'String Builder',
    difficulty: 'Hard',
    mode: 'fix',
    bugType: 'logic',
    xp: 110,
    targetLines: 5,
    starterCode: 'parts = ["IDEA", "Arena"]\nname = ""\nfor part in parts:\n    name = name + " " + part\nprint(name)\n',
    hints: [
      'The output has extra spaces. Which line adds them?',
      'When joining the parts, the broken code adds " " before every part.',
      'Remove the extra " " so the loop body is name = name + part.',
    ],
    solution: 'parts = ["IDEA", "Arena"]\nname = ""\nfor part in parts:\n    name = name + part\nprint(name)',
    tests: [
      { name: 'Prints IDEAArena', code: 'assert lines == ["IDEAArena"], "Expected IDEAArena with no extra spaces."' },
    ],
  },
  {
    number: 8,
    title: 'Even Sum Mix-up',
    difficulty: 'Hard',
    mode: 'fix',
    bugType: 'logic',
    xp: 120,
    targetLines: 5,
    starterCode: 'total = 0\nfor n in range(1, 6):\n    if n % 2 == 1:\n        total = total + n\nprint(total)\n',
    hints: [
      'The goal is to add the even numbers from 1 to 5: 2 + 4. What does the code add?',
      'An even number leaves remainder 0 when divided by 2.',
      'Change the condition to n % 2 == 0 so only even numbers are added.',
    ],
    solution: 'total = 0\nfor n in range(1, 6):\n    if n % 2 == 0:\n        total = total + n\nprint(total)',
    tests: [
      { name: 'Prints 6', code: 'assert lines == ["6"], "Expected the sum of the even numbers from 1 to 5: 6."' },
      { name: 'Stores the total in total', code: 'assert ns.get("total") == 6, "The variable total should equal 6."' },
    ],
  },
  {
    number: 9,
    title: 'Two Bugs',
    difficulty: 'Hard',
    mode: 'fix',
    bugType: 'multiple',
    xp: 130,
    targetLines: 6,
    starterCode: 'def average(numbers):\n    total = 0\n    for n in numbers\n        total = total + n\n    return total\nprint(average([2, 4, 6]))\n',
    hints: [
      'There are two bugs: one stops the code from running, one makes the answer wrong.',
      'Check the for line for a missing colon, then check what average should do with the count of numbers.',
      'Add : after numbers, and divide the total by len(numbers) in the return line.',
    ],
    solution: 'def average(numbers):\n    total = 0\n    for n in numbers:\n        total = total + n\n    return total / len(numbers)\nprint(average([2, 4, 6]))',
    tests: [
      { name: 'Prints 4.0', code: 'assert lines == ["4.0"], "The average of 2, 4 and 6 should print as 4.0."' },
    ],
  },
  {
    number: 10,
    title: 'Final Debug',
    difficulty: 'Hard',
    mode: 'fix',
    bugType: 'multiple',
    xp: 150,
    targetLines: 7,
    starterCode: 'def count_vowels(word):\n    count = 0\n    for letter in word:\n        if letter in "aeiou":\n            count = count - 1\n    return total\nprint(count_vowels("arena"))\n',
    hints: [
      'Two things are broken: the counter goes the wrong way, and the return uses a name that does not exist.',
      'A vowel should increase count by 1, and the function should return count.',
      'Change count = count - 1 to count = count + 1, and change return total to return count.',
    ],
    solution: 'def count_vowels(word):\n    count = 0\n    for letter in word:\n        if letter in "aeiou":\n            count = count + 1\n    return count\nprint(count_vowels("arena"))',
    tests: [
      { name: 'Prints 3', code: 'assert lines == ["3"], "The word arena has 3 vowels."' },
      { name: 'Counts vowels in any word', code: 'fn = ns.get("count_vowels")\nassert callable(fn), "count_vowels should be a function."\nassert fn("education") == 5, "count_vowels(\\"education\\") should be 5."' },
    ],
  },
]

export const BUG_HUNT_TOTAL_LEVELS = BUG_HUNT_LEVELS.length

export function getBugHuntLevel(number) {
  return BUG_HUNT_LEVELS.find((l) => l.number === Number(number)) || null
}

export function buildBugHuntPayload({ code, level }) {
  return JSON.stringify({
    code: String(code || ''),
    stdin: '',
    tests: level.tests || [],
    game: 'bug-hunt',
    gameConfig: { level: level.number },
  })
}

export function evaluateBugHuntStars({ success, lineCount, targetLines, hintsUsed }) {
  if (!success) return 0
  let stars = 1
  if (lineCount <= targetLines) stars++
  if (hintsUsed === 0) stars++
  return stars
}
