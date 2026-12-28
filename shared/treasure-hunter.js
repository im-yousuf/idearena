/**
 * Treasure Hunter (PRD §9.8) — conditions and loops.
 * Cross each dungeon, collect keys, open doors and reach the treasure.
 * One program must solve every map in the level, even when layouts change.
 * Commands: move(), turn_left(), turn_right(), take_key(), open_door().
 * Senses: key_ahead(), door_ahead(), treasure_ahead(), wall_ahead(), wall_left(), wall_right().
 * Grid: '#' wall, '.' floor, 'S' start, 'K' key, 'D' door, 'T' treasure.
 */
export const TREASURE_HUNTER_LEVELS = [
  {
    number: 1,
    title: 'First Steps',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 50,
    targetLines: 3,
    maps: [
      {
        name: 'Entry Hall',
        rows: [
          '#####',
          '#S.T#',
          '#####',
        ],
        start: { row: 1, col: 1, dir: 0 },
      },
    ],
    hints: [
      'The treasure is straight ahead. Which sense tells you the treasure is in the next tile?',
      'treasure_ahead() is True when the treasure is directly in front of the hunter. A while loop can keep moving until then.',
      'Write while not treasure_ahead(): with an indented move(), then one final move() to step onto the treasure.',
    ],
    solution: 'while not treasure_ahead():\n    move()\nmove()',
  },
  {
    number: 2,
    title: 'Golden Key',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 60,
    targetLines: 6,
    maps: [
      {
        name: 'Key Corridor',
        rows: [
          '#######',
          '#S.K.T#',
          '#######',
        ],
        start: { row: 1, col: 1, dir: 0 },
      },
    ],
    hints: [
      'A key blocks the corridor. The hunter cannot walk through a key tile — it must be picked up first.',
      'Inside the loop, check key_ahead() before moving. take_key() removes the key and adds it to your key ring.',
      'Use while not treasure_ahead(): then if key_ahead(): take_key() else: move(). Finish with move() to step onto the treasure.',
    ],
    solution: 'while not treasure_ahead():\n    if key_ahead():\n        take_key()\n    else:\n        move()\nmove()',
  },
  {
    number: 3,
    title: 'Locked Door',
    difficulty: 'Easy',
    mode: 'blocks',
    xp: 75,
    targetLines: 8,
    maps: [
      {
        name: 'First Lock',
        rows: [
          '########',
          '#S.KD.T#',
          '########',
        ],
        start: { row: 1, col: 1, dir: 0 },
      },
    ],
    hints: [
      'The key comes before the locked door. Pick up the key, then open the door, then keep walking to the treasure.',
      'Check key_ahead() and door_ahead() inside the loop. open_door() only works when you are facing a door and carrying a key.',
      'Write while not treasure_ahead(): with if key_ahead(): take_key(); elif door_ahead(): open_door(); else: move(). Add a final move().',
    ],
    solution: 'while not treasure_ahead():\n    if key_ahead():\n        take_key()\n    elif door_ahead():\n        open_door()\n    else:\n        move()\nmove()',
  },
  {
    number: 4,
    title: 'Changing Halls',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 85,
    targetLines: 8,
    maps: [
      {
        name: 'West Hall',
        rows: [
          '########',
          '#SK.D.T#',
          '########',
        ],
        start: { row: 1, col: 1, dir: 0 },
      },
      {
        name: 'East Hall',
        rows: [
          '#########',
          '#S..K.DT#',
          '#########',
        ],
        start: { row: 1, col: 1, dir: 0 },
      },
    ],
    hints: [
      'Both maps have a key before a door, but the key and door are in different places. One program must solve both.',
      'Do not count moves. Instead, check key_ahead() and door_ahead() on every loop turn.',
      'Use the same 8-line program for both maps: while not treasure_ahead(): handle key, handle door, otherwise move; then one final move().',
    ],
    solution: 'while not treasure_ahead():\n    if key_ahead():\n        take_key()\n    elif door_ahead():\n        open_door()\n    else:\n        move()\nmove()',
  },
  {
    number: 5,
    title: 'Turning Halls',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 90,
    targetLines: 10,
    maps: [
      {
        name: 'Key Corner',
        rows: [
          '#####',
          '#SK.#',
          '###D#',
          '###T#',
          '#####',
        ],
        start: { row: 1, col: 1, dir: 0 },
      },
      {
        name: 'Long Corner',
        rows: [
          '#####',
          '#S.K#',
          '###.#',
          '#T..#',
          '#####',
        ],
        start: { row: 1, col: 1, dir: 0 },
      },
    ],
    hints: [
      'Some corridors turn to the right. When wall_ahead() is True, the hunter needs to turn before moving.',
      'Add another branch for wall_ahead() and call turn_right(). The while loop will check for keys and doors again after turning.',
      'Order matters: check key_ahead(), then door_ahead(), then wall_ahead() (turn_right()), else move(); finish with move().',
    ],
    solution: 'while not treasure_ahead():\n    if key_ahead():\n        take_key()\n    elif door_ahead():\n        open_door()\n    elif wall_ahead():\n        turn_right()\n    else:\n        move()\nmove()',
  },
  {
    number: 6,
    title: 'Double Lock',
    difficulty: 'Medium',
    mode: 'arrange',
    xp: 95,
    targetLines: 10,
    maps: [
      {
        name: 'Twin Keys',
        rows: [
          '########',
          '#SK.DKT#',
          '########',
        ],
        start: { row: 1, col: 1, dir: 0 },
      },
      {
        name: 'Corner Vault',
        rows: [
          '######',
          '#SK.D#',
          '####.#',
          '#T...#',
          '######',
        ],
        start: { row: 1, col: 1, dir: 0 },
      },
    ],
    hints: [
      'There are two keys and two doors on the first map, and a corner on the second. The same loop must handle both.',
      'Keep key_ahead() and door_ahead() checks first, then wall_ahead() to turn right, otherwise move.',
      'The 10-line program from Turning Halls also solves Double Lock — make sure the final move() steps onto the treasure.',
    ],
    solution: 'while not treasure_ahead():\n    if key_ahead():\n        take_key()\n    elif door_ahead():\n        open_door()\n    elif wall_ahead():\n        turn_right()\n    else:\n        move()\nmove()',
  },
  {
    number: 7,
    title: 'Mixed Turns',
    difficulty: 'Hard',
    mode: 'type',
    xp: 110,
    targetLines: 13,
    maps: [
      {
        name: 'Right Wing',
        rows: [
          '#####',
          '#SK.#',
          '###D#',
          '###T#',
          '#####',
        ],
        start: { row: 1, col: 1, dir: 0 },
      },
      {
        name: 'Left Wing',
        rows: [
          '#####',
          '###T#',
          '###.#',
          '#S..#',
          '#####',
        ],
        start: { row: 3, col: 1, dir: 0 },
      },
    ],
    hints: [
      'One corridor turns right and the other turns left. When a wall is ahead, look left: if the left side is open, turn left; otherwise turn right.',
      'wall_left() checks the tile to the hunter\'s left (including outside the map). Use a nested if inside the wall_ahead() branch.',
      'Inside elif wall_ahead(): write if wall_left(): turn_right() else: turn_left(). Then add else: move() and a final move().',
    ],
    solution: 'while not treasure_ahead():\n    if key_ahead():\n        take_key()\n    elif door_ahead():\n        open_door()\n    elif wall_ahead():\n        if wall_left():\n            turn_right()\n        else:\n            turn_left()\n    else:\n        move()\nmove()',
  },
  {
    number: 8,
    title: 'Twisty Dungeon',
    difficulty: 'Hard',
    mode: 'type',
    xp: 120,
    targetLines: 13,
    maps: [
      {
        name: 'Winding Hall',
        rows: [
          '######',
          '#SK..#',
          '#T##D#',
          '#....#',
          '######',
        ],
        start: { row: 1, col: 1, dir: 0 },
      },
      {
        name: 'Left Stair',
        rows: [
          '######',
          '###T##',
          '###D##',
          '#SK.##',
          '######',
        ],
        start: { row: 3, col: 1, dir: 0 },
      },
      {
        name: 'High Walk',
        rows: [
          '######',
          '#.T..#',
          '####.#',
          '####.#',
          '#S...#',
          '######',
        ],
        start: { row: 4, col: 1, dir: 0 },
      },
    ],
    hints: [
      'The dungeon twists both left and right and splits into three different maps. Reuse one rule for every turn.',
      'Whenever wall_ahead() is True, turn toward the open side: left if wall_left() is False, otherwise right.',
      'Keep key_ahead() and door_ahead() checks first, then the wall_ahead() branch with wall_left(), else move(); finish with move().',
    ],
    solution: 'while not treasure_ahead():\n    if key_ahead():\n        take_key()\n    elif door_ahead():\n        open_door()\n    elif wall_ahead():\n        if wall_left():\n            turn_right()\n        else:\n            turn_left()\n    else:\n        move()\nmove()',
  },
  {
    number: 9,
    title: 'Locked Labyrinth',
    difficulty: 'Hard',
    mode: 'type',
    xp: 130,
    targetLines: 13,
    maps: [
      {
        name: 'Long Gallery',
        rows: [
          '###########',
          '#SK.DK.D.T#',
          '###########',
        ],
        start: { row: 1, col: 1, dir: 0 },
      },
      {
        name: 'Lower Vault',
        rows: [
          '######',
          '#SK..#',
          '####D#',
          '#DK..#',
          '#T####',
          '######',
        ],
        start: { row: 1, col: 1, dir: 0 },
      },
      {
        name: 'Key Stair',
        rows: [
          '######',
          '#.T.D#',
          '####K#',
          '####.#',
          '#SK.D#',
          '######',
        ],
        start: { row: 4, col: 1, dir: 0 },
      },
    ],
    hints: [
      'Each map hides two keys and two doors, and the doors appear both before and after turns.',
      'The loop must handle keys and doors before walls, then decide left or right using wall_left().',
      'Use the full 13-line program: key_ahead() -> take_key(), door_ahead() -> open_door(), wall_ahead() -> left/right choice, else move(), final move().',
    ],
    solution: 'while not treasure_ahead():\n    if key_ahead():\n        take_key()\n    elif door_ahead():\n        open_door()\n    elif wall_ahead():\n        if wall_left():\n            turn_right()\n        else:\n            turn_left()\n    else:\n        move()\nmove()',
  },
  {
    number: 10,
    title: 'Vault of Trials',
    difficulty: 'Hard',
    mode: 'type',
    xp: 150,
    targetLines: 13,
    maps: [
      {
        name: 'Vault Hall',
        rows: [
          '#######',
          '#SK..D#',
          '#####K#',
          '##KD..#',
          '##.####',
          '##..T.#',
          '#######',
        ],
        start: { row: 1, col: 1, dir: 0 },
      },
      {
        name: 'Key Ring',
        rows: [
          '#######',
          '#S...K#',
          '#####D#',
          '#T.K..#',
          '#######',
        ],
        start: { row: 1, col: 1, dir: 0 },
      },
      {
        name: 'Final Gate',
        rows: [
          '#######',
          '#T....#',
          '#####D#',
          '#####.#',
          '#####K#',
          '#SK.D.#',
          '#######',
        ],
        start: { row: 5, col: 1, dir: 0 },
      },
    ],
    hints: [
      'The final vault has three large maps with keys, doors and turns in every direction. Follow the corridor and trust the sensors.',
      'Check key_ahead() and door_ahead() on every turn. When a wall is ahead, turn left if wall_left() is False, otherwise turn right.',
      'Use the full universal program: while not treasure_ahead(), handle keys, doors, walls (left if open else right), move otherwise, then final move().',
    ],
    solution: 'while not treasure_ahead():\n    if key_ahead():\n        take_key()\n    elif door_ahead():\n        open_door()\n    elif wall_ahead():\n        if wall_left():\n            turn_right()\n        else:\n            turn_left()\n    else:\n        move()\nmove()',
  },
]

export const TREASURE_HUNTER_TOTAL_LEVELS = TREASURE_HUNTER_LEVELS.length

export function getTreasureHunterLevel(number) {
  return TREASURE_HUNTER_LEVELS.find((l) => l.number === Number(number)) || null
}

/** First map rows for a level, used before the first run starts. */
export function treasureInitialTiles(level) {
  return level?.maps?.[0]?.rows || []
}

export function buildTreasureHunterPayload({ code, level }) {
  return JSON.stringify({
    code: String(code || ''),
    stdin: '',
    tests: [],
    game: 'treasure-hunter',
    gameConfig: {
      maps: level.maps,
    },
  })
}

/** Stars (PRD §8): 1 solved, 2 within target lines, 3 no hints used. */
export function evaluateTreasureHunterStars({ success, lineCount, targetLines, hintsUsed }) {
  if (!success) return 0
  let stars = 1
  if (lineCount <= targetLines) stars++
  if (hintsUsed === 0) stars++
  return stars
}
