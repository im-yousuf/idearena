/**
 * Type Sorter (PRD §9.14) — data types.
 * Drop falling values into int, float, str and bool bins.
 * Later levels include conversions and type-changing operators.
 */

const t = (text, type) => ({ text, type })

const sorter = (number, title, difficulty, xp, items, hints) => ({
  number,
  title,
  difficulty,
  mode: 'sort',
  xp,
  targetLines: items.length,
  items,
  hints,
  solution: items.map((item) => `${item.text} -> ${item.type}`).join('\n'),
})

export const TYPE_SORTER_LEVELS = [
  sorter(1, 'Number Basics', 'Easy', 50, [
    t('7', 'int'),
    t('-3', 'int'),
    t('3.14', 'float'),
    t('0.5', 'float'),
    t('"7"', 'str'),
  ], [
    'Whole numbers without a decimal point are int. Decimals are float. Quotes make text a str.',
    'Look at each card: 7 and -3 have no dot, 3.14 and 0.5 do, and "7" has quotes.',
    'Drop 7 and -3 in int; 3.14 and 0.5 in float; "7" in str.',
  ]),
  sorter(2, 'True or False', 'Easy', 60, [
    t('42', 'int'),
    t('2.0', 'float'),
    t('False', 'bool'),
    t('"hello"', 'str'),
    t('True', 'bool'),
  ], [
    'True and False are bool values. Quoted text is always str.',
    '2.0 has a decimal point, so it is a float even though it is a whole number.',
    'Drop 42 in int; 2.0 in float; False and True in bool; "hello" in str.',
  ]),
  sorter(3, 'Quotes Matter', 'Easy', 75, [
    t('"42"', 'str'),
    t('42', 'int'),
    t("'3.5'", 'str'),
    t('3.5', 'float'),
    t('"True"', 'str'),
  ], [
    'Quotes turn anything into a str — even digits or the word True.',
    'Compare "42" with 42, and "3.5" with 3.5.',
    'Drop "42", \'3.5\' and "True" in str; 42 in int; 3.5 in float.',
  ]),
  sorter(4, 'Mix It Up', 'Medium', 85, [
    t('10 / 2', 'float'),
    t('10 // 2', 'int'),
    t('"ha" * 2', 'str'),
    t('7 > 3', 'bool'),
    t('5 + 2.0', 'float'),
  ], [
    'A single / always gives a float in Python. // keeps a whole number.',
    'A comparison returns bool; repeating text with * returns str; adding an int and a float gives a float.',
    'Drop 10 / 2 in float, 10 // 2 in int, "ha" * 2 in str, 7 > 3 in bool, 5 + 2.0 in float.',
  ]),
  sorter(5, 'Conversions 1', 'Medium', 90, [
    t('int("12")', 'int'),
    t('float("2.5")', 'float'),
    t('str(7)', 'str'),
    t('bool(0)', 'bool'),
    t('bool("hi")', 'bool'),
  ], [
    'int() makes a whole number, float() a decimal, str() text, and bool() True or False.',
    'bool(0) is False and bool("hi") is True, but both results are bool.',
    'Drop int("12") in int; float("2.5") in float; str(7) in str; both bool(...) cards in bool.',
  ]),
  sorter(6, 'Truthy Bins', 'Medium', 95, [
    t('bool("")', 'bool'),
    t('bool("False")', 'bool'),
    t('int(3.9)', 'int'),
    t('float(4)', 'float'),
    t('str(False)', 'str'),
  ], [
    'Empty text is falsy, but any non-empty text is truthy — even the text "False".',
    'int(3.9) cuts off the decimal; float(4) adds a decimal point; str(False) is text.',
    'Drop both bool(...) cards in bool; int(3.9) in int; float(4) in float; str(False) in str.',
  ]),
  sorter(7, 'Conversion Mix', 'Medium', 100, [
    t('int("3") + 2', 'int'),
    t('float("1.5") * 2', 'float'),
    t('str(10) + "0"', 'str'),
    t('len("hello")', 'int'),
    t('10 == 10.0', 'bool'),
  ], [
    'Do the conversion or operation first, then check the type of the result.',
    'Adding two strings joins them; len() counts items and returns int; a comparison returns bool.',
    'Drop int("3") + 2 in int; float("1.5") * 2 in float; str(10) + "0" in str; len("hello") in int; 10 == 10.0 in bool.',
  ]),
  sorter(8, 'Operators & Types', 'Hard', 115, [
    t('7 / 2', 'float'),
    t('7 // 2', 'int'),
    t('7 % 2', 'int'),
    t('2 ** 3', 'int'),
    t('not 5', 'bool'),
    t('"5" + "5"', 'str'),
  ], [
    'Single / gives float; //, % and ** with two ints give int.',
    'not turns a value into True or False. Adding quoted strings joins them into text.',
    'Drop 7 / 2 in float; 7 // 2, 7 % 2 and 2 ** 3 in int; not 5 in bool; "5" + "5" in str.',
  ]),
  sorter(9, 'Tricky Conversions', 'Hard', 125, [
    t('bool(" ")', 'bool'),
    t('int(True)', 'int'),
    t('float(True)', 'float'),
    t('str(3.14)', 'str'),
    t('int("8") / 2', 'float'),
    t('round(2.5)', 'int'),
  ], [
    'A space is a non-empty string, so bool(" ") is True. True behaves like 1 in int() and float().',
    'int("8") / 2 uses /, which returns float. round() without a digit count returns int.',
    'Drop bool(" ") in bool; int(True) in int; float(True) in float; str(3.14) in str; int("8") / 2 in float; round(2.5) in int.',
  ]),
  sorter(10, 'Final Sort', 'Hard', 140, [
    t('int("100") / 4', 'float'),
    t('str(2 + 3)', 'str'),
    t('bool(-1)', 'bool'),
    t('float(7) // 2', 'float'),
    t('int(9.99)', 'int'),
    t('bool(0.0)', 'bool'),
  ], [
    'Work inside-out. float(7) is 7.0, so // keeps a float result.',
    'Any non-zero number is truthy; zero and 0.0 are falsy. str() returns text.',
    'Drop int("100") / 4 and float(7) // 2 in float; str(2 + 3) in str; bool(-1) and bool(0.0) in bool; int(9.99) in int.',
  ]),
]

export const TYPE_SORTER_TOTAL_LEVELS = TYPE_SORTER_LEVELS.length
export const TYPE_SORTER_BINS = ['int', 'float', 'str', 'bool']

export function getTypeSorterLevel(number) {
  return TYPE_SORTER_LEVELS.find((l) => l.number === Number(number)) || null
}

export function buildTypeSorterPayload({ level, values }) {
  return JSON.stringify({
    code: '',
    stdin: '',
    tests: [],
    game: 'type-sorter',
    gameConfig: {
      items: (level.items || []).map((item) => ({ text: item.text, type: item.type })),
      values: (values || []).map((value) => String(value ?? '').trim().toLowerCase()),
    },
  })
}

export function evaluateTypeSorterStars({ success, attempts = 0, hintsUsed }) {
  if (!success) return 0
  let stars = 1
  if (attempts === 0) stars++
  if (hintsUsed === 0) stars++
  return stars
}
