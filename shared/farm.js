/**
 * Farm Bot (PRD §9.2) — 10 levels (Easy 1-3, Medium 4-7, Hard 8-10).
 * Commands: move(), turn_left(), turn_right(), plant(), water(), harvest(), is_dry().
 * Tile states: '.' empty soil, 's' dry seed, 'w' watered crop, 'h' harvested, '#' fence, 'S' start.
 * Goal is met when every tile matches its target state (PRD §9.2).
 */

export const FARM_LEVELS = [
  {
    "number": 1,
    "title": "Plant a Row",
    "difficulty": "Easy",
    "mode": "blocks",
    "xp": 50,
    "targetLines": 4,
    "rows": [
      "######",
      "......",
      "......",
      "......",
      "#S....",
      "######"
    ],
    "targets": [
      "######",
      "......",
      "......",
      "......",
      "#Ssss.",
      "######"
    ],
    "start": {
      "row": 4,
      "col": 1,
      "dir": 0
    },
    "hints": [
      "Yuta starts facing East on the left edge of the field. What does plant() do on the next soil tile?",
      "Use a for-loop to repeat move() and plant() for each tile.",
      "Write for _ in range(3): with an indented move() and plant() inside."
    ],
    "solution": "for _ in range(3):\n    move()\n    plant()"
  },
  {
    "number": 2,
    "title": "Water the Seeds",
    "difficulty": "Easy",
    "mode": "blocks",
    "xp": 60,
    "targetLines": 4,
    "rows": [
      "######",
      "......",
      "......",
      "......",
      "#Ssss#",
      "######"
    ],
    "targets": [
      "######",
      "......",
      "......",
      "......",
      "#Swww#",
      "######"
    ],
    "start": {
      "row": 4,
      "col": 1,
      "dir": 0
    },
    "hints": [
      "The seeds are dry (s). Which command turns a dry seed into a watered crop?",
      "Repeat move() and water() with a for-loop.",
      "Write for _ in range(3): with an indented move() and water() inside."
    ],
    "solution": "for _ in range(3):\n    move()\n    water()"
  },
  {
    "number": 3,
    "title": "Harvest Basket",
    "difficulty": "Easy",
    "mode": "blocks",
    "xp": 75,
    "targetLines": 4,
    "rows": [
      "######",
      "......",
      "......",
      "......",
      "#Swww#",
      "######"
    ],
    "targets": [
      "######",
      "......",
      "......",
      "......",
      "#Shhh#",
      "######"
    ],
    "start": {
      "row": 4,
      "col": 1,
      "dir": 0
    },
    "hints": [
      "Watered crops (w) are ready to pick. Which command harvests them?",
      "Repeat move() and harvest() in a loop.",
      "Write for _ in range(3): with an indented move() and harvest() inside."
    ],
    "solution": "for _ in range(3):\n    move()\n    harvest()"
  },
  {
    "number": 4,
    "title": "Field to Fork",
    "difficulty": "Medium",
    "mode": "arrange",
    "xp": 85,
    "targetLines": 6,
    "rows": [
      "######",
      "......",
      "......",
      "......",
      "#S....",
      "######"
    ],
    "targets": [
      "######",
      "......",
      "......",
      "......",
      "#Shhh.",
      "######"
    ],
    "start": {
      "row": 4,
      "col": 1,
      "dir": 0
    },
    "hints": [
      "Each tile needs plant(), water() and harvest() in that order.",
      "Put all three commands inside one loop after move().",
      "Write for _ in range(3): then indented move(), plant(), water(), harvest()."
    ],
    "solution": "for _ in range(3):\n    move()\n    plant()\n    water()\n    harvest()"
  },
  {
    "number": 5,
    "title": "Two Rows",
    "difficulty": "Medium",
    "mode": "arrange",
    "xp": 90,
    "targetLines": 13,
    "rows": [
      "######",
      "#S....",
      "#....#",
      "......",
      "......",
      "######"
    ],
    "targets": [
      "######",
      "#Shhh.",
      "#hhh.#",
      "......",
      "......",
      "######"
    ],
    "start": {
      "row": 1,
      "col": 1,
      "dir": 0
    },
    "hints": [
      "Work across the top row, turn right, step down, turn right again and work back along the second row.",
      "Two loops of 3 moves cover both rows.",
      "First loop: 3 × (move, plant, water, harvest). Then turn_right(), move(), turn_right(). Second loop: 3 × (move, plant, water, harvest)."
    ],
    "solution": "for _ in range(3):\n    move()\n    plant()\n    water()\n    harvest()\nturn_right()\nmove()\nturn_right()\nfor _ in range(3):\n    move()\n    plant()\n    water()\n    harvest()"
  },
  {
    "number": 6,
    "title": "Mixed Crops",
    "difficulty": "Medium",
    "mode": "arrange",
    "xp": 95,
    "targetLines": 9,
    "rows": [
      "######",
      "......",
      "......",
      "......",
      "#Ssww#",
      "######"
    ],
    "targets": [
      "######",
      "......",
      "......",
      "......",
      "#Shhh#",
      "######"
    ],
    "start": {
      "row": 4,
      "col": 1,
      "dir": 0
    },
    "hints": [
      "Some crops are dry (s) and some are already watered (w). Both need harvesting.",
      "is_dry() tells you whether a planted tile still needs water.",
      "Inside the loop: move(), then if is_dry(): with indented water(), then harvest()."
    ],
    "solution": "for _ in range(3):\n    move()\n    if is_dry():\n        water()\n    harvest()"
  },
  {
    "number": 7,
    "title": "Water Only Dry Tiles",
    "difficulty": "Medium",
    "mode": "arrange",
    "xp": 100,
    "targetLines": 6,
    "rows": [
      "######",
      "......",
      "......",
      "......",
      "#Ssws#",
      "######"
    ],
    "targets": [
      "######",
      "......",
      "......",
      "......",
      "#Swww#",
      "######"
    ],
    "start": {
      "row": 4,
      "col": 1,
      "dir": 0
    },
    "hints": [
      "Watering an already-wet crop is a mistake — check is_dry() first.",
      "Use an if statement inside your loop.",
      "Inside for _ in range(3): write move(), then if is_dry(): with an indented water()."
    ],
    "solution": "for _ in range(3):\n    move()\n    if is_dry():\n        water()"
  },
  {
    "number": 8,
    "title": "Three Rows",
    "difficulty": "Hard",
    "mode": "type",
    "xp": 110,
    "targetLines": 21,
    "rows": [
      "######",
      "#S....",
      "#....#",
      "#....#",
      "......",
      "######"
    ],
    "targets": [
      "######",
      "#Shhh.",
      "#hhh.#",
      "#.hhh#",
      "......",
      "######"
    ],
    "start": {
      "row": 1,
      "col": 1,
      "dir": 0
    },
    "hints": [
      "Snake through three rows: East, South-West, South-East.",
      "Use one loop per row and turn between rows.",
      "3 × (move, plant, water, harvest), turn_right(), move(), turn_right(), 3 × (...), turn_left(), move(), turn_left(), 3 × (...)."
    ],
    "solution": "for _ in range(3):\n    move()\n    plant()\n    water()\n    harvest()\nturn_right()\nmove()\nturn_right()\nfor _ in range(3):\n    move()\n    plant()\n    water()\n    harvest()\nturn_left()\nmove()\nturn_left()\nfor _ in range(3):\n    move()\n    plant()\n    water()\n    harvest()"
  },
  {
    "number": 9,
    "title": "Dry Patch Rescue",
    "difficulty": "Hard",
    "mode": "type",
    "xp": 120,
    "targetLines": 18,
    "rows": [
      "######",
      "#S....",
      "#swsw#",
      "#wsws#",
      "......",
      "######"
    ],
    "targets": [
      "######",
      "#S....",
      "#wwww#",
      "#wwww#",
      "......",
      "######"
    ],
    "start": {
      "row": 1,
      "col": 1,
      "dir": 0
    },
    "hints": [
      "Only dry tiles (s) should be watered; wet tiles (w) must be left alone.",
      "Wrap water() in if is_dry(): on every tile you visit.",
      "Walk along the top path, then snake across the middle rows with 3 × (move, if is_dry(): water())."
    ],
    "solution": "for _ in range(3):\n    move()\nturn_right()\nmove()\nif is_dry():\n    water()\nturn_right()\nfor _ in range(3):\n    move()\n    if is_dry():\n        water()\nturn_left()\nmove()\nturn_left()\nfor _ in range(3):\n    move()\n    if is_dry():\n        water()"
  },
  {
    "number": 10,
    "title": "Grand Harvest",
    "difficulty": "Hard",
    "mode": "type",
    "xp": 150,
    "targetLines": 24,
    "rows": [
      "######",
      "#S....",
      "#swsw#",
      "#....#",
      "......",
      "######"
    ],
    "targets": [
      "######",
      "#Shhh.",
      "#hhhh#",
      "#.hhh#",
      "......",
      "######"
    ],
    "start": {
      "row": 1,
      "col": 1,
      "dir": 0
    },
    "hints": [
      "Empty soil (.) needs planting; existing crops just need water if dry, then harvesting.",
      "For mixed tiles use if is_dry(): water() followed by harvest().",
      "Top and bottom rows: 3 × (move, plant, water, harvest). Middle row: 3 × (move, if is_dry(): water(), harvest)."
    ],
    "solution": "for _ in range(3):\n    move()\n    plant()\n    water()\n    harvest()\nturn_right()\nmove()\nif is_dry():\n    water()\nharvest()\nturn_right()\nfor _ in range(3):\n    move()\n    if is_dry():\n        water()\n    harvest()\nturn_left()\nmove()\nturn_left()\nfor _ in range(3):\n    move()\n    plant()\n    water()\n    harvest()"
  }
]

export const FARM_TOTAL_LEVELS = FARM_LEVELS.length

export function getFarmLevel(number) {
  return FARM_LEVELS.find((l) => l.number === Number(number)) || null
}

export function buildFarmPayload({ code, level }) {
  return JSON.stringify({
    code: String(code || ''),
    stdin: '',
    tests: [],
    game: 'farm',
    gameConfig: {
      rows: level.rows,
      targets: level.targets,
      start: level.start,
    },
  })
}

/** Stars (PRD §8): 1 solved, 2 within target lines, 3 no hints used. */
export function evaluateFarmStars({ success, lineCount, targetLines, hintsUsed }) {
  if (!success) return 0
  let stars = 1
  if (lineCount <= targetLines) stars++
  if (hintsUsed === 0) stars++
  return stars
}
