/**
 * Bridge Builder (PRD §9.5) — functions.
 * Write a function that builds a bridge piece and reuse it across rivers.
 * Levels add parameters (kind, defaults) and return values (plank count).
 */
export const BRIDGE_BUILDER_LEVELS = [
  {
    number: 1,
    title: 'River Gorge',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 50,
    targetLines: 6,
    river: 'River Gorge',
    spans: [
      { length: 2, kind: 'wood' },
      { length: 1, kind: 'wood' },
    ],
    requireTotal: false,
    starterCode: 'def place_span(length):\n    for i in range(length):\n        drop_plank()\n\nplace_span(2)\n',
    hints: [
      'After the first gap is full, call cross_island() to reach the next gap.',
      'The last gap needs 1 plank, so call place_span(1).',
      'Add cross_island() and place_span(1) after place_span(2).',
    ],
    solution: 'def place_span(length):\n    for i in range(length):\n        drop_plank()\n\nplace_span(2)\ncross_island()\nplace_span(1)',
  },
  {
    number: 2,
    title: 'Twin Crossing',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 60,
    targetLines: 6,
    river: 'Twin Crossing',
    spans: [
      { length: 3, kind: 'wood' },
      { length: 2, kind: 'wood' },
    ],
    requireTotal: false,
    starterCode: 'def place_span(length):\n    for i in range(length):\n        drop_plank()\n\n',
    hints: [
      'Call place_span(3) for the first gap.',
      'Call cross_island() to move to the second gap.',
      'Finish with place_span(2).',
    ],
    solution: 'def place_span(length):\n    for i in range(length):\n        drop_plank()\n\nplace_span(3)\ncross_island()\nplace_span(2)',
  },
  {
    number: 3,
    title: 'Island Hop',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 75,
    targetLines: 8,
    river: 'Three Islands',
    spans: [
      { length: 2, kind: 'wood' },
      { length: 3, kind: 'wood' },
      { length: 1, kind: 'wood' },
    ],
    requireTotal: false,
    starterCode: 'def place_span(length):\n    for i in range(length):\n        drop_plank()\n\nplace_span(2)\ncross_island()\n',
    hints: [
      'There are three gaps: 2 planks, 3 planks, then 1 plank.',
      'Call cross_island() between each gap.',
      'After place_span(2) and cross_island(), add place_span(3), cross_island(), place_span(1).',
    ],
    solution: 'def place_span(length):\n    for i in range(length):\n        drop_plank()\n\nplace_span(2)\ncross_island()\nplace_span(3)\ncross_island()\nplace_span(1)',
  },
  {
    number: 4,
    title: 'Stone and Wood',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 85,
    targetLines: 6,
    river: 'Stone Gorge',
    spans: [
      { length: 2, kind: 'wood' },
      { length: 3, kind: 'stone' },
    ],
    requireTotal: false,
    hints: [
      'Add a second parameter called kind to place_span: def place_span(length, kind):',
      'Pass kind into drop_plank(kind) so the loop builds the right material.',
      'Call place_span(2, "wood"), cross_island(), then place_span(3, "stone").',
    ],
    solution: 'def place_span(length, kind):\n    for i in range(length):\n        drop_plank(kind)\n\nplace_span(2, "wood")\ncross_island()\nplace_span(3, "stone")',
  },
  {
    number: 5,
    title: 'Mixed Materials',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 95,
    targetLines: 8,
    river: 'Mosaic River',
    spans: [
      { length: 2, kind: 'wood' },
      { length: 2, kind: 'stone' },
      { length: 3, kind: 'wood' },
    ],
    requireTotal: false,
    hints: [
      'Three gaps: wood, stone, then wood again.',
      'Every gap uses the same place_span(length, kind) function.',
      'Call place_span(2, "wood"), cross_island(), place_span(2, "stone"), cross_island(), place_span(3, "wood").',
    ],
    solution: 'def place_span(length, kind):\n    for i in range(length):\n        drop_plank(kind)\n\nplace_span(2, "wood")\ncross_island()\nplace_span(2, "stone")\ncross_island()\nplace_span(3, "wood")',
  },
  {
    number: 6,
    title: 'Shortcut Span',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 100,
    targetLines: 8,
    river: 'Default Creek',
    spans: [
      { length: 2, kind: 'wood' },
      { length: 1, kind: 'stone' },
      { length: 2, kind: 'wood' },
    ],
    requireTotal: false,
    hints: [
      'Give kind a default value of "wood" in the function definition.',
      'Use def place_span(length, kind="wood"): so wood gaps only need a length.',
      'Call place_span(2), place_span(1, "stone") and place_span(2) with cross_island() between them.',
    ],
    solution: 'def place_span(length, kind="wood"):\n    for i in range(length):\n        drop_plank(kind)\n\nplace_span(2)\ncross_island()\nplace_span(1, "stone")\ncross_island()\nplace_span(2)',
  },
  {
    number: 7,
    title: 'Return the Count',
    difficulty: 'Medium',
    mode: 'type',
    xp: 115,
    targetLines: 8,
    river: 'Counting Creek',
    spans: [
      { length: 2, kind: 'wood' },
      { length: 3, kind: 'wood' },
    ],
    requireTotal: true,
    starterCode: '# Make place_span return how many planks it placed, add the returned values, and print the total.\ndef place_span(length):\n    for i in range(length):\n        drop_plank()\n    return 0\n',
    hints: [
      'At the end of place_span, return length so the caller gets the number of planks back.',
      'Save the first result: total = place_span(2). Then add the second: total = total + place_span(3).',
      'Print total after adding both calls — it should print 5.',
    ],
    solution: 'def place_span(length):\n    for i in range(length):\n        drop_plank()\n    return length\n\ntotal = place_span(2)\ncross_island()\ntotal = total + place_span(3)\nprint(total)',
  },
  {
    number: 8,
    title: 'Island Chain',
    difficulty: 'Hard',
    mode: 'type',
    xp: 125,
    targetLines: 10,
    river: 'Long Island Chain',
    spans: [
      { length: 3, kind: 'wood' },
      { length: 2, kind: 'stone' },
      { length: 2, kind: 'wood' },
    ],
    requireTotal: true,
    starterCode: '# place_span returns the number of planks placed. Print the total for all three gaps.\ndef place_span(length, kind="wood"):\n    return 0\n',
    hints: [
      'Use the default kind="wood" so the wood gaps can be called with only a length.',
      'Return length from inside place_span, and add each returned value into total.',
      'Total should be 7: place_span(3) + place_span(2, "stone") + place_span(2), printed at the end.',
    ],
    solution: 'def place_span(length, kind="wood"):\n    for i in range(length):\n        drop_plank(kind)\n    return length\n\ntotal = place_span(3)\ncross_island()\ntotal = total + place_span(2, "stone")\ncross_island()\ntotal = total + place_span(2)\nprint(total)',
  },
  {
    number: 9,
    title: 'Four Rivers',
    difficulty: 'Hard',
    mode: 'type',
    xp: 135,
    targetLines: 12,
    river: 'Four Rivers',
    spans: [
      { length: 2, kind: 'stone' },
      { length: 4, kind: 'wood' },
      { length: 1, kind: 'stone' },
      { length: 2, kind: 'wood' },
    ],
    requireTotal: true,
    starterCode: '# Build all four gaps with place_span and print the total number of planks.\ndef place_span(length, kind="wood"):\n    return 0\n',
    hints: [
      'There are four gaps. Remember cross_island() between each gap, but not after the last one.',
      'The gaps are stone 2, wood 4, stone 1, wood 2. Use the default for the wood gaps.',
      'Add each returned count into total and print it — the total is 9.',
    ],
    solution: 'def place_span(length, kind="wood"):\n    for i in range(length):\n        drop_plank(kind)\n    return length\n\ntotal = place_span(2, "stone")\ncross_island()\ntotal = total + place_span(4)\ncross_island()\ntotal = total + place_span(1, "stone")\ncross_island()\ntotal = total + place_span(2)\nprint(total)',
  },
  {
    number: 10,
    title: 'Master Bridge',
    difficulty: 'Hard',
    mode: 'type',
    xp: 150,
    targetLines: 14,
    river: 'Master River',
    spans: [
      { length: 3, kind: 'stone' },
      { length: 2, kind: 'wood' },
      { length: 4, kind: 'wood' },
      { length: 1, kind: 'stone' },
      { length: 2, kind: 'wood' },
    ],
    requireTotal: true,
    starterCode: '# Build the full bridge with place_span(length, kind="wood"), then print the total planks.\ndef place_span(length, kind="wood"):\n    return 0\n',
    hints: [
      'Five gaps: stone 3, wood 2, wood 4, stone 1, wood 2. Cross an island between each pair.',
      'Use place_span(3, "stone"), place_span(2), place_span(4), place_span(1, "stone"), place_span(2).',
      'Add every returned value into total and print it. The total is 12.',
    ],
    solution: 'def place_span(length, kind="wood"):\n    for i in range(length):\n        drop_plank(kind)\n    return length\n\ntotal = place_span(3, "stone")\ncross_island()\ntotal = total + place_span(2)\ncross_island()\ntotal = total + place_span(4)\ncross_island()\ntotal = total + place_span(1, "stone")\ncross_island()\ntotal = total + place_span(2)\nprint(total)',
  },
]

export const BRIDGE_BUILDER_TOTAL_LEVELS = BRIDGE_BUILDER_LEVELS.length

export function getBridgeBuilderLevel(number) {
  return BRIDGE_BUILDER_LEVELS.find((l) => l.number === Number(number)) || null
}

export function buildBridgeBuilderPayload({ code, level }) {
  return JSON.stringify({
    code: String(code || ''),
    stdin: '',
    tests: [],
    game: 'bridge-builder',
    gameConfig: {
      functionName: level.functionName || 'place_span',
      requireTotal: Boolean(level.requireTotal),
      spans: (level.spans || []).map((span) => ({
        length: Number(span.length) || 0,
        kind: span.kind || 'wood',
      })),
    },
  })
}

export function evaluateBridgeBuilderStars({ success, lineCount, targetLines, hintsUsed }) {
  if (!success) return 0
  let stars = 1
  if (lineCount <= targetLines) stars++
  if (hintsUsed === 0) stars++
  return stars
}
