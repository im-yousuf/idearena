import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { MAZE_LEVELS, buildMazePayload, evaluateMazeStars, getMazeLevel } from '../../shared/maze.js'
import { FARM_LEVELS, buildFarmPayload, evaluateFarmStars, getFarmLevel } from '../../shared/farm.js'
import { PIXEL_PAINTER_LEVELS, buildPixelPainterPayload, evaluatePixelPainterStars, getPixelPainterLevel } from '../../shared/pixel-painter.js'
import { SNAKE_CODER_LEVELS, buildSnakeCoderPayload, evaluateSnakeCoderStars, getSnakeCoderLevel } from '../../shared/snake-coder.js'
import { TREASURE_HUNTER_LEVELS, buildTreasureHunterPayload, evaluateTreasureHunterStars, getTreasureHunterLevel } from '../../shared/treasure-hunter.js'
import { PASSWORD_FORGE_LEVELS, buildPasswordForgePayload, evaluatePasswordForgeStars, getPasswordForgeLevel } from '../../shared/password-forge.js'
import { BRIDGE_BUILDER_LEVELS, buildBridgeBuilderPayload, evaluateBridgeBuilderStars, getBridgeBuilderLevel } from '../../shared/bridge-builder.js'
import { DRONE_DELIVERY_LEVELS, buildDroneDeliveryPayload, evaluateDroneDeliveryStars, getDroneDeliveryLevel } from '../../shared/drone-delivery.js'
import { INVENTORY_QUEST_LEVELS, buildInventoryQuestPayload, evaluateInventoryQuestStars, getInventoryQuestLevel } from '../../shared/inventory-quest.js'
import { CODE_JIGSAW_LEVELS, buildCodeJigsawPayload, buildJigsawTokens, evaluateCodeJigsawStars, getCodeJigsawLevel } from '../../shared/code-jigsaw.js'
import { MISSING_PIECE_LEVELS, assembleMissingPiece, buildMissingPiecePayload, evaluateMissingPieceStars, getMissingPieceLevel } from '../../shared/missing-piece.js'
import { BUG_HUNT_LEVELS, buildBugHuntPayload, evaluateBugHuntStars, getBugHuntLevel } from '../../shared/bug-hunt.js'
import { GATEKEEPER_LEVELS, buildGatekeeperPayload, evaluateGatekeeperStars, getGatekeeperLevel } from '../../shared/gatekeeper.js'
import { OUTPUT_ORACLE_LEVELS, buildOutputOraclePayload, evaluateOutputOracleStars, getOutputOracleLevel } from '../../shared/output-oracle.js'
import { TYPE_SORTER_LEVELS, buildTypeSorterPayload, evaluateTypeSorterStars, getTypeSorterLevel } from '../../shared/type-sorter.js'
import { VARIABLE_VAULT_LEVELS, buildVariableVaultPayload, evaluateVariableVaultStars, getVariableVaultLevel } from '../../shared/variable-vault.js'
import { BridgeBuilderBoard } from '../components/BridgeBuilderBoard'
import { BugHuntBoard } from '../components/BugHuntBoard'
import { CodeEditor } from '../components/CodeEditor'
import { CodeJigsawBoard } from '../components/CodeJigsawBoard'
import { DroneDeliveryBoard } from '../components/DroneDeliveryBoard'
import { FarmBoard } from '../components/FarmBoard'
import { FriendlyErrorCard } from '../components/FriendlyErrorCard'
import { GatekeeperBoard } from '../components/GatekeeperBoard'
import { Icon } from '../components/Icon'
import { MazeBoard } from '../components/MazeBoard'
import { MissingPieceBoard } from '../components/MissingPieceBoard'
import { OutputOracleBoard } from '../components/OutputOracleBoard'
import { PasswordForgeBoard } from '../components/PasswordForgeBoard'
import { PixelPainterBoard } from '../components/PixelPainterBoard'
import { SnakeBoard } from '../components/SnakeBoard'
import { TreasureHunterBoard } from '../components/TreasureHunterBoard'
import { TypeSorterBoard } from '../components/TypeSorterBoard'
import { VariableVaultBoard } from '../components/VariableVaultBoard'
import { YutaAvatar } from '../components/YutaCard'
import { useAuth } from '../context/AuthContext'
import { runInBrowserPython, warmBrowserPython } from '../lib/python'
import { yutaReply } from '../lib/yuta'
import type { MazeFrame, PythonResult } from '../lib/python'

export type GameKind =
  | 'maze'
  | 'farm'
  | 'pixel-painter'
  | 'snake-coder'
  | 'treasure-hunter'
  | 'password-forge'
  | 'bridge-builder'
  | 'drone-delivery'
  | 'inventory-quest'
  | 'code-jigsaw'
  | 'missing-piece'
  | 'bug-hunt'
  | 'gatekeeper'
  | 'output-oracle'
  | 'type-sorter'
  | 'variable-vault'

const EMPTY_START = { row: 0, col: 0, dir: 0 }

const GOAL_TEXT: Record<GameKind, string> = {
  maze: 'Guide Yuta to every gem, then the flag',
  farm: 'Make every tile match the target field',
  'pixel-painter': 'Recreate the target picture with nested loops',
  'snake-coder': 'Steer the snake to eat the food without crashing',
  'treasure-hunter': 'Collect keys, open doors and reach the treasure on every map',
  'password-forge': 'Write a validator function that checks every password rule',
  'bridge-builder': 'Write place_span() once and reuse it to build every gap',
  'drone-delivery': 'Write deliver(rooftop, parcel) and deliver every parcel within the battery',
  'inventory-quest': 'Add, remove, find and count backpack items',
  'code-jigsaw': 'Arrange the shuffled lines into a working program',
  'missing-piece': 'Fill every blank so the program is complete',
  'bug-hunt': 'Find and fix the bugs so every test passes',
  gatekeeper: 'Write gate() rules that sort every visitor correctly',
  'output-oracle': 'Predict what each program prints before you run it',
  'type-sorter': 'Drop every value into its correct type bin',
  'variable-vault': 'Trace the code and enter the final values to open the safe',
}

const MODE_LABELS: Record<string, string> = {
  blocks: 'Command blocks',
  arrange: 'Arrange lines',
  type: 'Type your own code',
  jigsaw: 'Arrange lines',
  fill: 'Fill the blanks',
  fix: 'Fix the buggy code',
  predict: 'Predict the output',
  sort: 'Sort the values',
  trace: 'Trace the variables',
}

type StarArgs = { success: boolean; lineCount: number; targetLines: number; hintsUsed: number; attempts?: number }

type LevelSummary = {
  number: number
  title: string
  difficulty: string
  mode: string
  xp: number
  targetLines: number
  stars: number
  unlocked: boolean
  completed: boolean
}

type Outcome = 'idle' | 'running' | 'stepping' | 'won' | 'failed'

type GameLevel = {
  number: number
  title: string
  difficulty: string
  mode: string
  xp: number
  targetLines: number
  rows?: string[]
  targets?: string[]
  start?: { row: number; col: number; dir: number }
  hints: string[]
  solution: string
  starterCode?: string
  template?: string
  blanks?: Array<{ accepted: string[]; choices?: string[] }>
  inputMode?: 'choices' | 'type'
  spare?: string[]
  tests?: Array<{ name: string; code: string }>
  width?: number
  height?: number
  target?: string[] | null
  free?: boolean
  minPixels?: number
  foods?: number[][]
  length?: number
  maps?: Array<{ name?: string; rows: string[]; start: { row: number; col: number; dir: number } }>
  rule?: string
  visitors?: Array<{
    name: string
    age: number
    ticket: boolean
    vip: boolean
    member: boolean
    guard: boolean
    expected: boolean
  }>
  rounds?: Array<{ snippet: string; outputs?: number }>
  items?: Array<{ text: string; type: string }>
  snippet?: string
  variables?: string[]
  river?: string
  spans?: Array<{ length: number; kind: string }>
  requireTotal?: boolean
  city?: string
  battery?: number
  pads?: Array<{ name: string; x: number; height: number; parcels: string[] }>
  rules?: string[]
  cases?: Array<{ password: string; expected: boolean; rule?: number }>
}

type GameFrame = MazeFrame & { tiles?: string[]; keys?: number; mapIndex?: number; eaten?: number }

const SPEED_MS: Record<number, number> = { 1: 420, 2: 210, 4: 100 }
const DIRECTIONS = ['East', 'South', 'West', 'North']

const GAME_META = {
  maze: {
    apiId: 'robot-maze',
    title: 'Robot Maze',
    filename: 'maze_bot.py',
    levels: MAZE_LEVELS,
    getLevel: getMazeLevel,
    buildPayload: buildMazePayload,
    evaluateStars: evaluateMazeStars,
    failureReason: 'Run your code to guide Yuta to the flag.',
    tutorConcept: 'robot_maze',
    commands: ['move()', 'turn_left()', 'turn_right()'],
    blocks: [
      { label: 'move()', insert: 'move()' },
      { label: 'turn_left()', insert: 'turn_left()' },
      { label: 'turn_right()', insert: 'turn_right()' },
      { label: 'repeat 3× move()', insert: 'for _ in range(3):\n    move()' },
    ],
  },
  farm: {
    apiId: 'farm-bot',
    title: 'Farm Bot',
    filename: 'farm_bot.py',
    levels: FARM_LEVELS,
    getLevel: getFarmLevel,
    buildPayload: buildFarmPayload,
    evaluateStars: evaluateFarmStars,
    failureReason: 'Run your code so every tile matches the target field.',
    tutorConcept: 'farm_bot',
    commands: ['move()', 'turn_left()', 'turn_right()', 'plant()', 'water()', 'harvest()', 'is_dry()'],
    blocks: [
      { label: 'move()', insert: 'move()' },
      { label: 'plant()', insert: 'plant()' },
      { label: 'water()', insert: 'water()' },
      { label: 'harvest()', insert: 'harvest()' },
      { label: 'if is_dry(): water()', insert: 'if is_dry():\n    water()' },
      { label: 'turn_left()', insert: 'turn_left()' },
      { label: 'turn_right()', insert: 'turn_right()' },
    ],
  },
  'pixel-painter': {
    apiId: 'pixel-painter',
    title: 'Pixel Painter',
    filename: 'pixel_painter.py',
    levels: PIXEL_PAINTER_LEVELS,
    getLevel: getPixelPainterLevel,
    buildPayload: buildPixelPainterPayload,
    evaluateStars: evaluatePixelPainterStars,
    failureReason: 'Run your code to paint the target picture.',
    tutorConcept: 'nested_loops',
    commands: ['paint(x, y)', 'for i in range(N):', 'if (x + y) % 2 == 0:'],
    blocks: [
      { label: 'paint(x, y)', insert: 'paint(x, y)' },
      { label: 'for y in range(N):', insert: 'for y in range(N):\n    ' },
      { label: 'for x in range(N):', insert: 'for x in range(N):\n        ' },
      { label: 'if condition:', insert: 'if (x + y) % 2 == 0:\n    ' },
    ],
  },
  'snake-coder': {
    apiId: 'snake-coder',
    title: 'Snake Coder',
    filename: 'snake_coder.py',
    levels: SNAKE_CODER_LEVELS,
    getLevel: getSnakeCoderLevel,
    buildPayload: buildSnakeCoderPayload,
    evaluateStars: evaluateSnakeCoderStars,
    failureReason: 'Run your code to guide the snake to the food.',
    tutorConcept: 'while_loops',
    commands: ['move()', 'turn_left()', 'turn_right()', 'while True:', 'food_ahead()', 'wall_ahead()', 'wall_left()'],
    blocks: [
      { label: 'move()', insert: 'move()' },
      { label: 'turn_left()', insert: 'turn_left()' },
      { label: 'turn_right()', insert: 'turn_right()' },
      { label: 'while True:', insert: 'while True:\n    ' },
      { label: 'if wall_ahead(): turn_right()', insert: 'if wall_ahead():\n    turn_right()\nelse:\n    move()' },
    ],
  },
  'treasure-hunter': {
    apiId: 'treasure-hunter',
    title: 'Treasure Hunter',
    filename: 'treasure_hunter.py',
    levels: TREASURE_HUNTER_LEVELS,
    getLevel: getTreasureHunterLevel,
    buildPayload: buildTreasureHunterPayload,
    evaluateStars: evaluateTreasureHunterStars,
    failureReason: 'Run your code so the hunter finds the treasure on every map.',
    tutorConcept: 'conditions',
    commands: ['move()', 'turn_left()', 'turn_right()', 'take_key()', 'open_door()', 'key_ahead()', 'door_ahead()', 'treasure_ahead()', 'wall_ahead()', 'wall_left()'],
    blocks: [
      { label: 'move()', insert: 'move()' },
      { label: 'take_key()', insert: 'take_key()' },
      { label: 'open_door()', insert: 'open_door()' },
      { label: 'turn_left()', insert: 'turn_left()' },
      { label: 'turn_right()', insert: 'turn_right()' },
      { label: 'while not treasure_ahead():', insert: 'while not treasure_ahead():\n    ' },
      { label: 'if key_ahead(): take_key()', insert: 'if key_ahead():\n    take_key()' },
      { label: 'if door_ahead(): open_door()', insert: 'if door_ahead():\n    open_door()' },
    ],
  },
  'password-forge': {
    apiId: 'password-forge',
    title: 'Password Forge',
    filename: 'password_forge.py',
    levels: PASSWORD_FORGE_LEVELS,
    getLevel: getPasswordForgeLevel,
    buildPayload: buildPasswordForgePayload,
    evaluateStars: evaluatePasswordForgeStars,
    failureReason: 'Write is_strong(pw) so it returns True only for strong passwords.',
    tutorConcept: 'strings',
    commands: ['def is_strong(pw):', 'len(pw)', 'c.isdigit()', 'c.isupper()', 'c.islower()', 'any()', 'all()', 'return ... and ...'],
    blocks: [
      { label: 'def is_strong(pw):', insert: 'def is_strong(pw):\n    ' },
      { label: 'len(pw) >= 8', insert: 'len(pw) >= 8' },
      { label: 'any(c.isdigit())', insert: 'any(c.isdigit() for c in pw)' },
      { label: 'any(c.isupper())', insert: 'any(c.isupper() for c in pw)' },
      { label: 'any(c.islower())', insert: 'any(c.islower() for c in pw)' },
      { label: 'return ... and ...', insert: '    return ' },
    ],
  },
  'bridge-builder': {
    apiId: 'bridge-builder',
    title: 'Bridge Builder',
    filename: 'bridge_builder.py',
    levels: BRIDGE_BUILDER_LEVELS,
    getLevel: getBridgeBuilderLevel,
    buildPayload: buildBridgeBuilderPayload,
    evaluateStars: evaluateBridgeBuilderStars,
    failureReason: 'Call your place_span() function for every gap and cross_island() between gaps.',
    tutorConcept: 'functions',
    commands: ['drop_plank(kind)', 'place_span(length, kind)', 'cross_island()', 'return length'],
    blocks: [
      { label: 'place_span(length)', insert: 'place_span()' },
      { label: 'cross_island()', insert: 'cross_island()' },
      { label: 'def place_span(length):', insert: 'def place_span(length):\n    for i in range(length):\n        drop_plank()' },
      { label: 'drop_plank(kind)', insert: 'drop_plank(kind)' },
      { label: 'return length', insert: '    return length' },
    ],
  },
  'drone-delivery': {
    apiId: 'drone-delivery',
    title: 'Drone Delivery',
    filename: 'drone_delivery.py',
    levels: DRONE_DELIVERY_LEVELS,
    getLevel: getDroneDeliveryLevel,
    buildPayload: buildDroneDeliveryPayload,
    evaluateStars: evaluateDroneDeliveryStars,
    failureReason: 'Call deliver(rooftop, parcel) for every parcel within the battery budget.',
    tutorConcept: 'functions',
    commands: ['deliver(rooftop, parcel)', 'fly_to(rooftop)', 'drop_parcel(parcel)', 'def deliver(rooftop, parcel):'],
    blocks: [
      { label: 'deliver(rooftop, parcel)', insert: 'deliver("", "")' },
      { label: 'fly_to(rooftop)', insert: 'fly_to("")' },
      { label: 'drop_parcel(parcel)', insert: 'drop_parcel("")' },
      { label: 'def deliver(rooftop, parcel):', insert: 'def deliver(rooftop, parcel):\n    fly_to(rooftop)\n    drop_parcel(parcel)' },
    ],
  },
  'inventory-quest': {
    apiId: 'inventory-quest',
    title: 'Inventory Quest',
    filename: 'inventory_quest.py',
    levels: INVENTORY_QUEST_LEVELS,
    getLevel: getInventoryQuestLevel,
    buildPayload: buildInventoryQuestPayload,
    evaluateStars: evaluateInventoryQuestStars,
    failureReason: 'Run your code to complete the inventory quest.',
    tutorConcept: 'lists_dicts',
    commands: ['append()', 'remove()', 'len()', 'in'],
    blocks: [
      { label: 'append()', insert: '.append()' },
      { label: 'remove()', insert: '.remove()' },
      { label: 'len()', insert: 'len()' },
      { label: 'in', insert: ' in ' },
    ],
  },
  'code-jigsaw': {
    apiId: 'code-jigsaw',
    title: 'Code Jigsaw',
    filename: 'code_jigsaw.py',
    levels: CODE_JIGSAW_LEVELS,
    getLevel: getCodeJigsawLevel,
    buildPayload: buildCodeJigsawPayload,
    evaluateStars: evaluateCodeJigsawStars,
    failureReason: 'Arrange the shuffled lines into the right order.',
    tutorConcept: 'program_flow',
    commands: ['print()', 'if', 'for', 'def'],
    blocks: [],
  },
  'missing-piece': {
    apiId: 'missing-piece',
    title: 'Missing Piece',
    filename: 'missing_piece.py',
    levels: MISSING_PIECE_LEVELS,
    getLevel: getMissingPieceLevel,
    buildPayload: buildMissingPiecePayload,
    evaluateStars: evaluateMissingPieceStars,
    failureReason: 'Fill every blank so the program is complete.',
    tutorConcept: 'syntax',
    commands: ['print()', 'range()', 'if', 'return'],
    blocks: [],
  },
  'bug-hunt': {
    apiId: 'bug-hunt',
    title: 'Bug Hunt',
    filename: 'bug_hunt.py',
    levels: BUG_HUNT_LEVELS,
    getLevel: getBugHuntLevel,
    buildPayload: buildBugHuntPayload,
    evaluateStars: evaluateBugHuntStars,
    failureReason: 'Run the tests to see which checks still fail.',
    tutorConcept: 'debugging',
    commands: ['print()', 'range()', 'def', 'return'],
    blocks: [],
  },
  gatekeeper: {
    apiId: 'gatekeeper',
    title: 'Gatekeeper',
    filename: 'gatekeeper.py',
    levels: GATEKEEPER_LEVELS,
    getLevel: getGatekeeperLevel,
    buildPayload: buildGatekeeperPayload,
    evaluateStars: evaluateGatekeeperStars,
    failureReason: 'Run your gate rules so every visitor is sorted correctly.',
    tutorConcept: 'conditions',
    commands: ['def gate(age, ticket, vip, member, guard):', 'if', 'elif', 'else', 'return True', 'and', 'or'],
    blocks: [
      { label: 'return condition', insert: '    return ' },
      { label: 'if condition:', insert: '    if :\n        ' },
      { label: 'elif condition:', insert: '    elif :\n        ' },
      { label: 'else:', insert: '    else:\n        ' },
    ],
  },
  'output-oracle': {
    apiId: 'output-oracle',
    title: 'Output Oracle',
    filename: 'output_oracle.py',
    levels: OUTPUT_ORACLE_LEVELS,
    getLevel: getOutputOracleLevel,
    buildPayload: buildOutputOraclePayload,
    evaluateStars: evaluateOutputOracleStars,
    failureReason: 'Predict what each program prints before you check.',
    tutorConcept: 'reading_code',
    commands: ['print()', 'if', 'for', 'def'],
    blocks: [],
  },
  'type-sorter': {
    apiId: 'type-sorter',
    title: 'Type Sorter',
    filename: 'type_sorter.py',
    levels: TYPE_SORTER_LEVELS,
    getLevel: getTypeSorterLevel,
    buildPayload: buildTypeSorterPayload,
    evaluateStars: evaluateTypeSorterStars,
    failureReason: 'Sort every value into its correct type bin.',
    tutorConcept: 'input_types',
    commands: ['int', 'float', 'str', 'bool'],
    blocks: [],
  },
  'variable-vault': {
    apiId: 'variable-vault',
    title: 'Variable Vault',
    filename: 'variable_vault.py',
    levels: VARIABLE_VAULT_LEVELS,
    getLevel: getVariableVaultLevel,
    buildPayload: buildVariableVaultPayload,
    evaluateStars: evaluateVariableVaultStars,
    failureReason: 'Trace the snippet and enter every final variable value.',
    tutorConcept: 'variables',
    commands: ['=', '+=', 'if', 'for'],
    blocks: [],
  },
} as const

function parseErrorLine(traceback?: string): number | null {
  const m = /submission\.py", line (\d+)/.exec(traceback || '')
  return m ? Number(m[1]) : null
}

function answerCount(level: GameLevel | null, kind: GameKind) {
  if (!level) return 0
  if (kind === 'missing-piece') return level.blanks?.length || 0
  if (kind === 'output-oracle') {
    return (level.rounds || []).reduce((sum, item) => sum + Math.max(1, Number(item.outputs) || 1), 0)
  }
  if (kind === 'type-sorter') return level.items?.length || 0
  if (kind === 'variable-vault') return level.variables?.length || 0
  return 0
}

function starterCode(level: GameLevel | null, kind: GameKind) {
  if (level?.starterCode !== undefined) return level.starterCode
  if (kind === 'code-jigsaw' || kind === 'missing-piece') return ''
  const comments: Partial<Record<GameKind, string>> = {
    farm: '# Make every tile match the target field.\n',
    'pixel-painter': '# Paint the target picture using paint(x, y) inside loops.\n',
    'snake-coder': '# Keep the snake moving with while True:\n',
    'treasure-hunter': '# One program for every map: keys, doors, walls and treasure.\n',
    maze: '# Guide Yuta to every gem, then the flag.\n',
  }
  if (level?.mode === 'type') return comments[kind] || '# Guide Yuta to every gem, then the flag.\n'
  return '# Build your solution below, then Run or Step.\n'
}

function levelStart(level: GameLevel, kind: GameKind) {
  if (kind === 'treasure-hunter') return level.maps?.[0]?.start || EMPTY_START
  return level.start || EMPTY_START
}

function initialTiles(level: GameLevel, kind: GameKind) {
  if (kind === 'pixel-painter') {
    const width = level.width || 6
    const height = level.height || 6
    return Array.from({ length: height }, () => '.'.repeat(width))
  }
  if (kind === 'snake-coder') {
    const grid = (level.rows || []).map((row) => [...row])
    const start = level.start || EMPTY_START
    const length = Math.max(1, Number(level.length) || 1)
    const dirs = [[0, 1], [1, 0], [0, -1], [-1, 0]]
    const [dr, dc] = dirs[start.dir] || dirs[0]
    for (let i = 0; i < length; i++) {
      const r = start.row - dr * i
      const c = start.col - dc * i
      if (grid[r] && grid[r][c] !== undefined) grid[r][c] = i === 0 ? 'S' : 'o'
    }
    for (const [r, c] of level.foods || []) {
      if (grid[r] && grid[r][c] !== undefined && grid[r][c] !== 'S' && grid[r][c] !== 'o') grid[r][c] = 'F'
    }
    return grid.map((cells) => cells.join(''))
  }
  if (kind === 'treasure-hunter') return level.maps?.[0]?.rows || []
  return level.rows || []
}

function readStoredList(key: string): string[] {
  try {
    const raw = localStorage.getItem(key)
    const parsed = raw ? JSON.parse(raw) : null
    return Array.isArray(parsed) ? parsed.map((value) => String(value ?? '')) : []
  } catch {
    return []
  }
}

const UNLOCK_TEXT: Record<GameKind, { text: string; to: string; cta: string }> = {
  maze: { text: 'Finish Lesson 1', to: '/learn/1', cta: 'Go to Lesson 1' },
  farm: { text: 'Finish 3 Robot Maze levels', to: '/games/robot-maze/1', cta: 'Go to Robot Maze' },
  'pixel-painter': { text: 'Finish Lesson 5', to: '/learn/5', cta: 'Go to Lesson 5' },
  'snake-coder': { text: 'Finish Lesson 6', to: '/learn/6', cta: 'Go to Lesson 6' },
  'treasure-hunter': { text: 'Finish Lesson 4', to: '/learn/4', cta: 'Go to Lesson 4' },
  'password-forge': { text: 'Finish Lesson 7', to: '/learn/7', cta: 'Go to Lesson 7' },
  'bridge-builder': { text: 'Finish Lesson 9', to: '/learn/9', cta: 'Go to Lesson 9' },
  'drone-delivery': { text: 'Finish Lesson 9', to: '/learn/9', cta: 'Go to Lesson 9' },
  'inventory-quest': { text: 'Finish Lesson 8', to: '/learn/8', cta: 'Go to Lesson 8' },
  'code-jigsaw': { text: 'Finish Lesson 1', to: '/learn/1', cta: 'Go to Lesson 1' },
  'missing-piece': { text: 'Finish Lesson 1', to: '/learn/1', cta: 'Go to Lesson 1' },
  'bug-hunt': { text: 'Finish Lesson 1', to: '/learn/1', cta: 'Go to Lesson 1' },
  gatekeeper: { text: 'Finish Lesson 4', to: '/learn/4', cta: 'Go to Lesson 4' },
  'output-oracle': { text: 'Finish Lesson 2', to: '/learn/2', cta: 'Go to Lesson 2' },
  'type-sorter': { text: 'Finish Lesson 3', to: '/learn/3', cta: 'Go to Lesson 3' },
  'variable-vault': { text: 'Finish Lesson 2', to: '/learn/2', cta: 'Go to Lesson 2' },
}

/** Split a solution into top-level code blocks and scramble their order for arranging practice. */
function arrangeBlocks(solution: string, keepLinesSeparate = false) {
  const blocks: string[] = []
  for (const line of solution.split('\n')) {
    if (!line.trim()) continue
    if (keepLinesSeparate || (!line.startsWith(' ') && !line.startsWith('\t'))) {
      blocks.push(line)
    } else if (blocks.length) {
      blocks[blocks.length - 1] += '\n' + line
    }
  }
  const shift = Math.max(1, Math.floor(blocks.length / 2))
  return [...blocks.slice(shift), ...blocks.slice(0, shift)].reverse()
}

function cellsUpTo(frames: GameFrame[], index: number, start: { row: number; col: number }) {
  const seen: string[] = [`${start.row}-${start.col}`]
  const set = new Set(seen)
  for (let i = 0; i <= index && i < frames.length; i++) {
    const key = `${frames[i].row}-${frames[i].col}`
    if (!set.has(key)) {
      set.add(key)
      seen.push(key)
    }
  }
  return seen
}

function countCollected(visited: string[], rows: string[]) {
  const visitedSet = new Set(visited)
  let count = 0
  rows.forEach((line, r) => [...line].forEach((tile, c) => {
    if (tile === 'G' && visitedSet.has(`${r}-${c}`)) count++
  }))
  return count
}

function countMismatches(tiles: string[], targets: string[]) {
  let n = 0
  tiles.forEach((line, r) => [...line].forEach((tile, c) => {
    const wanted = targets[r]?.[c] || '.'
    if (tile !== wanted && !(tile === 'S' && wanted === '.')) n++
  }))
  return n
}

export function GamePlayPage({ game }: { game: GameKind }) {
  const { levelNumber: param } = useParams()
  const [searchParams] = useSearchParams()
  const navigate = useNavigate()
  const { user, setUser } = useAuth()
  const meta = GAME_META[game]
  const levelNumber = Number(param || 1)
  const level = meta.getLevel(levelNumber) as GameLevel | null
  const guest = searchParams.has('demo') || !user || user.role !== 'student'

  const storageScope = guest ? 'guest' : `u${user?.id}`
  const prefix = `idearena:${meta.apiId}`
  const draftKey = `${prefix}:draft:${storageScope}:${levelNumber}`
  const hintsKey = `${prefix}:hints:${storageScope}:${levelNumber}`
  const failedKey = `${prefix}:failed:${storageScope}:${levelNumber}`
  const pickedKey = `${prefix}:picked:${storageScope}:${levelNumber}`
  const valuesKey = `${prefix}:values:${storageScope}:${levelNumber}`
  const isJigsaw = game === 'code-jigsaw'
  const isMissingPiece = game === 'missing-piece'
  const isBugHunt = game === 'bug-hunt'
  const isGatekeeper = game === 'gatekeeper'
  const isOracle = game === 'output-oracle'
  const isSorter = game === 'type-sorter'
  const isVault = game === 'variable-vault'
  const isBridge = game === 'bridge-builder'
  const isDrone = game === 'drone-delivery'
  const isPassword = game === 'password-forge'
  const isAnswerGame = isMissingPiece || isOracle || isSorter || isVault
  const usesEditor = !isJigsaw && !isAnswerGame

  const jigsawTokens = useMemo(
    () => (isJigsaw && level ? buildJigsawTokens(level) : []),
    [isJigsaw, level],
  )

  const [code, setCode] = useState(() => localStorage.getItem(draftKey) ?? starterCode(level, game))
  const [pickedLines, setPickedLines] = useState<string[]>(() => {
    if (!isJigsaw || !level) return []
    const tokens = buildJigsawTokens(level)
    return readStoredList(pickedKey).filter((id) => tokens.some((token) => token.id === id))
  })
  const [blankValues, setBlankValues] = useState<string[]>(() => {
    if (!isAnswerGame || !level) return []
    const saved = readStoredList(valuesKey)
    return Array.from({ length: answerCount(level, game) }, (_, index) => saved[index] || '')
  })
  const [attempts, setAttempts] = useState(0)
  const [hintsUsed, setHintsUsed] = useState(() => Number(localStorage.getItem(hintsKey) || 0))
  const [failedRuns, setFailedRuns] = useState(() => Number(localStorage.getItem(failedKey) || 0))
  const [hintText, setHintText] = useState<string | null>(null)
  const [hintLevel, setHintLevel] = useState(0)
  const [hintGate, setHintGate] = useState<string | null>(null)
  const [levels, setLevels] = useState<LevelSummary[]>([])
  const [lessonReady, setLessonReady] = useState(true)
  const [apiGuest, setApiGuest] = useState(false)

  const [result, setResult] = useState<PythonResult | null>(null)
  const [outcome, setOutcome] = useState<Outcome>('idle')
  const [position, setPosition] = useState(() => (level ? levelStart(level, game) : EMPTY_START))
  const [visited, setVisited] = useState<string[]>(() => {
    const start = level ? levelStart(level, game) : EMPTY_START
    return level?.start || (game === 'treasure-hunter' && level?.maps?.length) ? [`${start.row}-${start.col}`] : []
  })
  const [tiles, setTiles] = useState<string[]>(() => (level ? initialTiles(level, game) : []))
  const [mapIndex, setMapIndex] = useState(0)
  const [keys, setKeys] = useState(0)
  const [frames, setFrames] = useState<GameFrame[]>([])
  const [stepIndex, setStepIndex] = useState(0)
  const [activeLine, setActiveLine] = useState<number | null>(null)
  const [speed, setSpeed] = useState(1)
  const [stars, setStars] = useState(0)
  const [awardedXp, setAwardedXp] = useState(0)
  const [busy, setBusy] = useState(false)
  const [errorBanner, setErrorBanner] = useState('')
  const [tutorMessages, setTutorMessages] = useState<Array<{ from: 'yuta' | 'you'; text: string }>>([
    {
      from: 'yuta',
      text: game === 'farm'
        ? "Hi! I'm Yuta, an AI Python study buddy. Ask about plant(), water(), harvest() or an error — I won't tell you if your code wins. That's what Run shows!"
        : game === 'pixel-painter'
          ? "Hi! I'm Yuta, an AI Python study buddy. Ask about paint(x, y), nested loops or an error — I won't tell you if your picture matches. That's what Run shows!"
          : game === 'snake-coder'
            ? "Hi! I'm Yuta, an AI Python study buddy. Ask about while True, turns, wall_ahead() or an error — I won't tell you if your snake wins. That's what Run shows!"
            : game === 'treasure-hunter'
              ? "Hi! I'm Yuta, an AI Python study buddy. Ask about conditions, loops, keys or doors — I won't tell you if your hunter wins. That's what Run shows!"
              : isJigsaw
                ? "Hi! I'm Yuta, an AI Python study buddy. Ask about program order, indentation or loops — I won't tell you if your arrangement wins. That's what Check shows!"
                : isGatekeeper
                  ? "Hi! I'm Yuta, an AI Python study buddy. Ask about if, elif, else, and, or or gate() — I won't tell you if every visitor passes. That's what Run shows!"
                  : isBridge
                    ? "Hi! I'm Yuta, an AI Python study buddy. Ask about functions, parameters, place_span(), drop_plank(), cross_island() or return — I won't tell you if your bridge is finished. That's what Run shows!"
                    : isDrone
                      ? "Hi! I'm Yuta, an AI Python study buddy. Ask about functions, deliver(rooftop, parcel), fly_to(), drop_parcel() or battery — I won't tell you if every parcel is delivered. That's what Run shows!"
                      : isPassword
                        ? "Hi! I'm Yuta, an AI Python study buddy. Ask about strings, len(), any(), isupper(), isdigit() or return — I won't tell you if every rule is met. That's what Run shows!"
                        : isOracle
                    ? "Hi! I'm Yuta, an AI Python study buddy. Ask about print(), variables, conditions, loops or functions — I won't tell you the output. That's what Check shows!"
                    : isSorter
                      ? "Hi! I'm Yuta, an AI Python study buddy. Ask about int, float, str, bool or conversions — I won't tell you which bin a value belongs in. That's what Check shows!"
                      : isVault
                        ? "Hi! I'm Yuta, an AI Python study buddy. Ask about variables, assignment, loops or operators — I won't tell you the final values. That's what Check shows!"
                        : isMissingPiece
                          ? "Hi! I'm Yuta, an AI Python study buddy. Ask about syntax, quotes, operators or loops — I won't tell you the answers. That's what Check shows!"
                          : isBugHunt
                            ? "Hi! I'm Yuta, an AI Python study buddy. Ask about an error, names, indentation or conditions — I won't tell you the fix. That's what the tests show!"
                            : "Hi! I'm Yuta, an AI Python study buddy. Ask about move(), turns or an error — I won't tell you if your code wins. That's what Run shows!",
    },
  ])
  const [question, setQuestion] = useState('')
  const [reportSent, setReportSent] = useState(false)
  const [artTitle, setArtTitle] = useState('')
  const [artStatus, setArtStatus] = useState<'idle' | 'sending' | 'sent' | 'error'>('idle')
  const [artMessage, setArtMessage] = useState('')
  const stepTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  useEffect(() => warmBrowserPython(), [])

  useEffect(() => {
    if (!level) return
    if (isJigsaw) {
      const tokens = buildJigsawTokens(level)
      const saved = readStoredList(pickedKey).filter((id) => tokens.some((token) => token.id === id))
      setPickedLines(saved)
      setBlankValues([])
      setCode('')
    } else if (isAnswerGame) {
      const saved = readStoredList(valuesKey)
      setBlankValues(Array.from({ length: answerCount(level, game) }, (_, index) => saved[index] || ''))
      setPickedLines([])
      setCode('')
    } else {
      setPickedLines([])
      setBlankValues([])
      setCode(localStorage.getItem(draftKey) ?? starterCode(level, game))
    }
    setAttempts(0)
    setHintsUsed(Number(localStorage.getItem(hintsKey) || 0))
    setFailedRuns(Number(localStorage.getItem(failedKey) || 0))
    setHintText(null)
    setHintLevel(0)
    setHintGate(null)
    setResult(null)
    setOutcome('idle')
    const resetStart = levelStart(level, game)
    setPosition(resetStart)
    setVisited(level.start || (game === 'treasure-hunter' && level.maps?.length) ? [`${resetStart.row}-${resetStart.col}`] : [])
    setTiles(initialTiles(level, game))
    setMapIndex(0)
    setKeys(0)
    setFrames([])
    setActiveLine(null)
    setStars(0)
    setAwardedXp(0)
    setErrorBanner('')
    setStepIndex(0)
    setArtTitle('')
    setArtStatus('idle')
    setArtMessage('')
  }, [levelNumber, draftKey, pickedKey, valuesKey, hintsKey, failedKey, level, game, isJigsaw, isAnswerGame])

  useEffect(() => {
    if (isJigsaw || isAnswerGame) return
    localStorage.setItem(draftKey, code)
  }, [code, draftKey, isJigsaw, isAnswerGame])

  useEffect(() => {
    void fetch(`/api/games/${meta.apiId}`, { credentials: 'include' })
      .then((r) => r.json())
      .then((d: { levels: LevelSummary[]; lessonReady: boolean; guest: boolean }) => {
        setLevels(d.levels || [])
        setLessonReady(Boolean(d.lessonReady))
        setApiGuest(Boolean(d.guest))
      })
      .catch(() => {})
  }, [user?.id, meta.apiId])

  const verifyOnServer = useCallback(async (
    sourceCode: string,
    usedHints: number,
    usedAttempts: number,
    browserResult: PythonResult | null,
    values?: string[],
  ) => {
    try {
      const response = await fetch(`/api/games/${meta.apiId}/check`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({
          levelNumber,
          code: sourceCode,
          hintsUsed: usedHints,
          attempts: usedAttempts,
          values,
          result: browserResult,
          demo: guest,
        }),
      })
      const data = await response.json()
      if (!response.ok) return
      setStars(data.stars || 0)
      setAwardedXp(data.awardedXp || 0)
      if (data.user) setUser(data.user)
      if (data.success) {
        localStorage.removeItem(hintsKey)
        localStorage.removeItem(failedKey)
      }
    } catch {
      // Browser run already gave feedback; server XP verification can be retried on next Run.
    }
  }, [levelNumber, guest, meta.apiId, hintsKey, failedKey, setUser])

  const finishOutcome = useCallback((res: PythonResult, sourceCode: string, usedHints: number, usedAttempts: number) => {
    const gameResult = res.game
    const finalFrames = gameResult?.frames || []
    const fallbackStart = levelStart(level!, game)
    const finalFrame = finalFrames.length ? finalFrames[finalFrames.length - 1] : null
    setOutcome(gameResult?.won ? 'won' : 'failed')
    setPosition(
      gameResult?.final
        ? { row: gameResult.final.row, col: gameResult.final.col, dir: gameResult.final.dir }
        : finalFrame
          ? { row: finalFrame.row, col: finalFrame.col, dir: finalFrame.dir }
          : fallbackStart
    )
    setVisited(cellsUpTo(finalFrames, finalFrames.length - 1, fallbackStart))
    setTiles(gameResult?.final?.tiles || initialTiles(level!, game))
    setMapIndex(Number(gameResult?.final?.mapIndex ?? finalFrame?.mapIndex ?? 0))
    setKeys(Number(gameResult?.final?.keys ?? finalFrame?.keys ?? 0))
    setActiveLine(null)
    if (!gameResult?.won) {
      setAttempts((n) => n + 1)
      setFailedRuns((n) => {
        const next = n + 1
        localStorage.setItem(failedKey, String(next))
        return next
      })
    }
    if (gameResult?.won) {
      const codeLines = gameResult.final?.lines ?? 0
      const starArgs: StarArgs = {
        success: true,
        lineCount: codeLines,
        targetLines: level!.targetLines,
        hintsUsed: usedHints,
        attempts: usedAttempts,
      }
      setStars(meta.evaluateStars(starArgs))
      void verifyOnServer(sourceCode, usedHints, usedAttempts, res, isAnswerGame ? blankValues : undefined)
    } else {
      setStars(0)
      setAwardedXp(0)
    }
  }, [level, game, meta, failedKey, verifyOnServer, isAnswerGame, blankValues])

  const pickedTokenMap = useMemo(() => new Map(jigsawTokens.map((token) => [token.id, token.text])), [jigsawTokens])
  const jigsawSource = pickedLines
    .map((id) => pickedTokenMap.get(id))
    .filter((line): line is string => typeof line === 'string')
    .join('\n')
  const sourceCode = isJigsaw
    ? jigsawSource
    : isMissingPiece && level
      ? assembleMissingPiece(level, blankValues)
      : code

  const execute = useCallback(async (mode: 'run' | 'step') => {
    if (!level || busy) return
    if (stepTimer.current) clearTimeout(stepTimer.current)
    setBusy(true)
    setErrorBanner('')
    setResult(null)
    setOutcome(mode === 'step' ? 'stepping' : 'running')
    setActiveLine(null)
    const plannedAttempts = attempts
    try {
      const payloadArgs = { code: sourceCode, level, values: blankValues }
      const payload = meta.buildPayload(payloadArgs)
      const res = await runInBrowserPython(payload)
      setResult(res)
      const allFrames = (res.game?.frames || []) as GameFrame[]
      setFrames(allFrames)
      setStepIndex(0)
      if (mode === 'run' || !allFrames.length) {
        finishOutcome(res, sourceCode, hintsUsed, plannedAttempts)
      } else {
        const start = levelStart(level, game)
        setPosition(start)
        setVisited(cellsUpTo(allFrames, 0, start))
        setTiles(allFrames[0].tiles || initialTiles(level, game))
        setMapIndex(Number(allFrames[0].mapIndex ?? 0))
        setKeys(Number(allFrames[0].keys ?? 0))
        setActiveLine(allFrames[0].line)
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Python could not start. Please try again.')
      setOutcome('failed')
    } finally {
      setBusy(false)
    }
  }, [level, game, busy, meta, sourceCode, blankValues, attempts, hintsUsed, finishOutcome])

  // Step animation: highlight the running line and show the game state at that line.
  useEffect(() => {
    if (outcome !== 'stepping' || !result?.game || !level) return
    const allFrames = frames
    if (stepIndex >= allFrames.length) {
      finishOutcome(result, sourceCode, hintsUsed, attempts)
      return
    }
    const frame = allFrames[stepIndex]
    setPosition({ row: frame.row, col: frame.col, dir: frame.dir })
    setVisited(cellsUpTo(allFrames, stepIndex, levelStart(level, game)))
    if (frame.tiles) setTiles(frame.tiles)
    if (frame.mapIndex !== undefined) setMapIndex(Number(frame.mapIndex))
    if (frame.keys !== undefined) setKeys(Number(frame.keys))
    setActiveLine(frame.line)
    stepTimer.current = setTimeout(() => setStepIndex((i) => i + 1), SPEED_MS[speed] || 420)
    return () => {
      if (stepTimer.current) clearTimeout(stepTimer.current)
    }
  }, [outcome, result, frames, stepIndex, speed, level, game, sourceCode, hintsUsed, attempts, finishOutcome])

  function handleStepButton() {
    if (outcome === 'stepping') {
      if (stepTimer.current) clearTimeout(stepTimer.current)
      setOutcome('idle')
      return
    }
    void execute('step')
  }

  function handlePickedChange(next: string[]) {
    setPickedLines(next)
    localStorage.setItem(pickedKey, JSON.stringify(next))
  }

  function handleValuesChange(next: string[]) {
    const padded = Array.from({ length: answerCount(level, game) }, (_, index) => next[index] || '')
    setBlankValues(padded)
    localStorage.setItem(valuesKey, JSON.stringify(padded))
  }

  function handleReset() {
    if (stepTimer.current) clearTimeout(stepTimer.current)
    if (!level) return
    if (isJigsaw) {
      setPickedLines([])
      localStorage.removeItem(pickedKey)
    }
    if (isAnswerGame) {
      setBlankValues(Array.from({ length: answerCount(level, game) }, () => ''))
      localStorage.removeItem(valuesKey)
    }
    setCode(starterCode(level, game))
    setAttempts(0)
    setResult(null)
    setOutcome('idle')
    const start = levelStart(level, game)
    setPosition(start)
    setVisited(level.start || (game === 'treasure-hunter' && level.maps?.length) ? [`${start.row}-${start.col}`] : [])
    setTiles(initialTiles(level, game))
    setMapIndex(0)
    setKeys(0)
    setFrames([])
    setStepIndex(0)
    setActiveLine(null)
    setStars(0)
    setAwardedXp(0)
    setHintGate(null)
  }

  async function handleHint() {
    setHintGate(null)
    try {
      const response = await fetch(`/api/games/${meta.apiId}/hint`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ levelNumber, failedRuns, hintsUsed }),
      })
      const data = await response.json()
      if (!data.level) {
        const remaining = Math.max(0, data.nextUnlockAfterRuns || 0)
        setHintGate(remaining ? `Make ${remaining} more failed Run/Step attempt${remaining === 1 ? '' : 's'} to unlock this hint.` : null)
        return
      }
      setHintLevel(data.level)
      setHintText(data.text)
      setHintsUsed(data.level)
      localStorage.setItem(hintsKey, String(data.level))
    } catch {
      setHintGate('Hint is unavailable right now — try again.')
    }
  }

  function askYuta(event: FormEvent) {
    event.preventDefault()
    const q = question.trim()
    if (!q) return
    setTutorMessages((prev) => [...prev.slice(-10), { from: 'you', text: q }, yutaReply(q, { concept: meta.tutorConcept, errorType: result?.error?.type })])
    setQuestion('')
  }

  async function submitArtwork() {
    if (game !== 'pixel-painter' || !level?.free || outcome !== 'won') return
    setArtStatus('sending')
    setArtMessage('')
    try {
      const finalTiles = result?.game?.final?.tiles || tiles
      const response = await fetch('/api/games/pixel-painter/gallery', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        credentials: 'include',
        body: JSON.stringify({ levelNumber, title: artTitle, tiles: finalTiles }),
      })
      const data = await response.json()
      if (!response.ok) throw new Error(data.error || 'Could not submit your artwork.')
      setArtStatus('sent')
      setArtMessage('Sent to your teacher for approval. Once approved it will appear in the class gallery.')
    } catch (err) {
      setArtStatus('error')
      setArtMessage(err instanceof Error ? err.message : 'Could not submit your artwork.')
    }
  }

  async function reportHint(reason: string) {
    await fetch('/api/hints/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lessonNumber: 0, stepIndex: levelNumber, hintLevel, reason }),
    }).catch(() => {})
    setReportSent(true)
  }

  const blocks = useMemo(() => (level ? arrangeBlocks(level.solution, isGatekeeper || isPassword) : []), [level, isGatekeeper, isPassword])
  const errorLine = result?.error ? parseErrorLine(result.error.traceback) : null
  const isGuest = guest || apiGuest
  const lockedByLesson = !isGuest && !lessonReady
  const totalGems = game === 'maze' && level ? [...(level.rows || []).join('')].filter((c) => c === 'G').length : 0
  const gemCount = game === 'maze' ? countCollected(visited, level?.rows || []) : 0
  const targetMismatches = game === 'farm' && level ? countMismatches(tiles, level.targets || level.rows || []) : 0
  const lastLines = result?.game?.final?.lines ?? 0
  const levelMapCount = level?.maps?.length || 1
  const paintedPixels = tiles.reduce((sum, line) => sum + [...line].filter((cell) => cell === '#').length, 0)
  const pixelTargetTotal = level?.free
    ? level.minPixels || 0
    : (level?.target || []).reduce((sum, line) => sum + [...line].filter((cell) => cell === '#').length, 0)
  const snakeTotalFood = level?.foods?.length || 0
  const snakeFoodLeft = tiles.reduce((sum, line) => sum + [...line].filter((cell) => cell === 'F').length, 0)
  const snakeEaten = Math.max(0, snakeTotalFood - snakeFoodLeft)
  const mapsSolvedNow = outcome === 'stepping'
    ? mapIndex
    : result?.game?.final?.mapsSolved ?? (outcome === 'won' ? levelMapCount : 0)
  const finalInfo = result?.game?.final
  const totalGaps = level?.spans?.length || 0
  const gapsDone = finalInfo?.gapsDone ?? (outcome === 'won' ? totalGaps : 0)
  const totalParcels = (level?.pads || []).reduce((sum, pad) => sum + (pad.parcels?.length || 0), 0)
  const deliveredParcels = finalInfo?.deliveredTotal ?? finalInfo?.delivered?.length ?? 0
  const totalRules = level?.rules?.length || 0
  const rulesMetCount = finalInfo?.rulesMet ?? 0

  const status = outcome === 'won'
    ? 'Completed!'
    : outcome === 'failed'
      ? game === 'pixel-painter'
        ? 'Not matched yet'
        : game === 'snake-coder'
          ? 'Snake stopped'
          : game === 'treasure-hunter'
            ? `Map ${Math.min(mapIndex + 1, levelMapCount)} stopped`
            : isGatekeeper
              ? 'Some visitors stopped'
              : isBridge
                ? 'Bridge not finished yet'
                : isDrone
                  ? 'Parcels still waiting'
                  : isPassword
                    ? 'Some rules not met yet'
                    : isOracle
                ? 'Outputs do not match yet'
                : isSorter
                  ? 'Some values in the wrong bin'
                  : isVault
                    ? 'Safe still locked'
                    : `Stopped at (${position.row}, ${position.col})`
      : outcome === 'stepping'
        ? `Step ${Math.min(stepIndex + 1, frames.length)} · ${DIRECTIONS[position.dir]}`
        : game === 'pixel-painter'
          ? 'Blank canvas'
          : game === 'snake-coder'
            ? 'Ready to slither'
            : game === 'treasure-hunter'
              ? `Map 1 · Facing ${DIRECTIONS[position.dir]}`
              : isGatekeeper
                ? `${level?.visitors?.length || 0} visitors waiting`
                : isBridge
                  ? `${totalGaps} gaps to cross`
                  : isDrone
                    ? `${totalParcels} parcels waiting`
                    : isPassword
                      ? `${totalRules} rules to check`
                      : isOracle
                        ? 'Crystal ball waiting'
                        : isSorter
                          ? 'Conveyor ready'
                          : isVault
                            ? 'Safe locked'
                            : `Step 0 · Facing ${DIRECTIONS[position.dir]}`

  if (!level) {
    return <main className="max-w-7xl mx-auto p-gutter-xl"><p className="text-body-lg text-ink">That level does not exist. <Link to="/play" className="text-violet-deep underline">Back to Games Hub</Link></p></main>
  }

  const unlockText = UNLOCK_TEXT[game]
  const firstGoal = game === 'maze'
    ? `Collect all ${totalGems} gem${totalGems === 1 ? '' : 's'} and reach the flag`
    : game === 'farm'
      ? 'Make every tile match the target field'
      : game === 'pixel-painter'
        ? level.free
          ? `Paint at least ${level.minPixels || 8} pixels with a loop to make your own art`
          : 'Recreate the target picture exactly'
        : game === 'snake-coder'
          ? 'Eat every food without hitting a wall or your own tail'
          : game === 'treasure-hunter'
            ? levelMapCount > 1
              ? `Clear all ${levelMapCount} maps with one program`
              : 'Collect the key, open the door and reach the treasure'
            : isJigsaw
              ? 'Build the exact program from the shuffled lines'
              : isMissingPiece
                ? 'Fill every blank with the right piece'
                : isGatekeeper
                  ? 'Sort every visitor correctly'
                  : isBridge
                    ? 'Build every gap with place_span() and cross each island'
                    : isDrone
                      ? 'Deliver every parcel within the battery limit'
                      : isPassword
                        ? 'Return True only for strong passwords'
                        : isOracle
                          ? 'Predict every output correctly'
                          : isSorter
                            ? 'Sort every value into the right bin'
                            : isVault
                              ? 'Enter every final variable value correctly'
                              : isBugHunt
                                ? 'Fix the bugs so every test passes'
                                : GOAL_TEXT[game]
  const secondGoal = isJigsaw
    ? `Use only the lines the program needs (≤ ${level.targetLines} lines)`
    : isOracle
      ? 'Get every round right on the first check'
      : isAnswerGame
        ? 'Get every answer right on the first check'
        : `Solve in ≤ ${level.targetLines} lines`
  const secondGoalDone = isAnswerGame
    ? outcome === 'won' && attempts === 0
    : outcome === 'won' && lastLines <= level.targetLines
  const statusLine = game === 'maze' || game === 'farm'
    ? `Ready at (${position.row}, ${position.col}) · Facing ${DIRECTIONS[position.dir]}`
    : game === 'pixel-painter'
      ? level.free
        ? `Paint at least ${level.minPixels || 8} pixels inside a loop, then press Run.`
        : 'Paint every target pixel, then press Run.'
      : game === 'snake-coder'
        ? 'Guide the snake to every snack — while True keeps it moving.'
        : game === 'treasure-hunter'
          ? `Map ${Math.min(mapIndex + 1, levelMapCount)} of ${levelMapCount} · one program must clear every map.`
          : isJigsaw
            ? 'Tap a line to place it — reorder with the arrows.'
            : isMissingPiece
              ? 'Fill every blank, then press Check.'
              : isGatekeeper
                ? 'Write the gate() rule, then press Run.'
                : isBridge
                  ? 'Write place_span(), call it for each gap, then press Run.'
                  : isDrone
                    ? 'Write deliver(rooftop, parcel), call it for each parcel, then press Run.'
                    : isPassword
                      ? 'Write is_strong(pw) to check every rule, then press Run.'
                      : isOracle
                        ? 'Read each snippet, type what Python prints, then press Check.'
                        : isSorter
                          ? 'Sort every value into a bin, then press Check.'
                          : isVault
                            ? 'Trace the values, enter the final values, then press Check.'
                            : isBugHunt
                              ? 'Read the checks, fix the bugs, then press Run.'
                              : 'Run your code when you are ready.'
  const progressText = isJigsaw
    ? `${pickedLines.length} / ${jigsawTokens.filter((token) => !token.spare).length} lines placed`
    : isMissingPiece
      ? `${blankValues.filter((value) => value.trim()).length} / ${level.blanks?.length || 0} blanks filled`
      : isGatekeeper
        ? `${(result?.results || []).filter((r) => r.passed).length} / ${level.visitors?.length || 0} visitors sorted`
        : isBridge
          ? `${gapsDone} / ${totalGaps} gaps built`
          : isDrone
            ? `${deliveredParcels} / ${totalParcels} parcels delivered`
            : isPassword
              ? `${rulesMetCount} / ${totalRules} rules met`
              : isOracle
          ? `${(result?.results || []).filter((r) => r.passed).length} / ${level.rounds?.length || 0} rounds right`
          : isSorter
            ? `${(result?.results || []).filter((r) => r.passed).length} / ${level.items?.length || 0} values sorted`
            : isVault
              ? `${(result?.results || []).filter((r) => r.passed).length} / ${level.variables?.length || 0} dials open`
              : isBugHunt
                ? `${(result?.results || []).filter((r) => r.passed).length} / ${level.tests?.length || 0} checks passing`
                : game === 'maze'
          ? `${gemCount} / ${totalGems} Gems`
          : game === 'farm'
            ? `${targetMismatches} tiles to fix`
            : game === 'pixel-painter'
              ? `${paintedPixels} / ${pixelTargetTotal} pixels painted`
              : game === 'snake-coder'
                ? `${snakeEaten} / ${snakeTotalFood} food eaten`
                : game === 'treasure-hunter'
                  ? `${mapsSolvedNow} / ${levelMapCount} maps cleared`
                  : ''

  const commandsNode: ReactNode = (
    <>
      <span className="font-label text-label-sm text-cream-border">Commands:</span>
      {meta.commands.map((cmd) => (
        <code key={cmd} className="font-code text-code-sm px-2 py-0.5 rounded-sm bg-violet-deep/60 text-on-violet">{cmd}</code>
      ))}
    </>
  )

  return (
    <main className="flex-1 max-w-7xl w-full mx-auto px-gutter-lg lg:px-page-margin py-gutter-lg flex flex-col gap-gutter-lg">
      <section aria-label={`${meta.title} level header`} className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
        <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
          <div>
            <Link to="/play" className="font-label text-label-sm text-violet-deep underline">← Games Hub</Link>
            <h1 className="font-display text-headline-lg text-ink">{meta.title} · Level {level.number}: {level.title}</h1>
            <p className="font-body text-body-sm text-ink-muted">
              {level.difficulty} · {MODE_LABELS[level.mode] || 'Type your own code'} · Goal: {GOAL_TEXT[game]}
            </p>
          </div>
          <div className="flex items-center gap-gutter-sm">
            <span className="pill bg-yellow-soft text-on-yellow-soft border-2 border-yellow">
              <Icon name="star" className="text-title-md text-yellow-deep" filled />
              <span className="tabular-nums">{stars} / 3 stars</span>
            </span>
            <span className="pill bg-violet-soft text-on-violet-soft border-2 border-violet">
              <Icon name="bolt" className="text-title-md" filled />
              <span className="tabular-nums">{level.xp} XP</span>
            </span>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-gutter-sm" role="navigation" aria-label="Game levels">
          {levels.length
            ? levels.map((l) => {
              const current = l.number === levelNumber
              const target = isGuest ? '?demo=1' : ''
              if (!l.unlocked) {
                return (
                  <span key={l.number} title="Locked" className="w-9 h-9 rounded-lg border-2 border-cream-border bg-cream-dim text-ink-subtle flex items-center justify-center font-label text-label-sm">
                    <Icon name="lock" className="text-title-md" />
                  </span>
                )
              }
              return (
                <button
                  key={l.number}
                  type="button"
                  onClick={() => navigate(`/games/${meta.apiId}/${l.number}${target}`)}
                  className={`w-9 h-9 rounded-lg border-2 flex items-center justify-center font-label text-label-sm tabular-nums ${
                    current ? 'bg-violet text-on-violet border-violet-deep' : l.completed ? 'bg-mint-soft text-mint-deep border-mint' : 'bg-light-surface-container-lowest text-ink border-cream-border hover:border-violet'
                  }`}
                >
                  {l.number}
                </button>
              )
            })
            : meta.levels.map((l) => (
              <span key={l.number} className={`w-9 h-9 rounded-lg border-2 flex items-center justify-center font-label text-label-sm ${l.number === levelNumber ? 'bg-violet text-on-violet border-violet-deep' : 'bg-cream text-ink-muted border-cream-border'}`}>{l.number}</span>
            ))}
        </div>
      </section>

      {isGuest && (
        <div className="rounded-xl bg-violet-soft border-2 border-violet p-gutter-md flex items-center gap-gutter-sm text-body-md text-on-violet-soft">
          <Icon name="info" className="text-title-md shrink-0" />
          <span>Guest preview — feedback only; stars and XP only count when you sign in.</span>
          <Link to="/login" className="font-label text-label-md text-violet-deep underline ml-auto whitespace-nowrap shrink-0">Sign in</Link>
        </div>
      )}
      {lockedByLesson && (
        <div className="rounded-xl bg-yellow-soft border-2 border-yellow p-gutter-md flex flex-wrap items-center gap-gutter-sm text-body-md text-on-yellow-soft">
          <Icon name="lock" className="text-title-md" />
          <span>{unlockText.text} to save stars and XP for {meta.title}.</span>
          <Link to={unlockText.to} className="font-label text-label-md text-violet-deep underline">
            {unlockText.cta}
          </Link>
        </div>
      )}
      {errorBanner && <p className="text-body-md text-coral-deep">{errorBanner}</p>}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-gutter-lg items-start">
        <section aria-label={`${meta.title} board and goals`} className="lg:col-span-6 flex flex-col gap-gutter-md">
          {game === 'maze' && (
            <MazeBoard
              rows={level.rows || []}
              start={level.start || EMPTY_START}
              position={position}
              visited={visited}
              status={status}
              tone={outcome === 'won' ? 'won' : outcome === 'failed' || result?.error ? 'failed' : 'neutral'}
            />
          )}
          {game === 'farm' && (
            <FarmBoard
              tiles={tiles}
              targets={level.targets || level.rows || []}
              position={position}
              status={status}
              tone={outcome === 'won' ? 'won' : outcome === 'failed' || result?.error ? 'failed' : 'neutral'}
            />
          )}
          {game === 'pixel-painter' && (
            <PixelPainterBoard
              level={level}
              tiles={tiles}
              status={status}
              tone={outcome === 'won' ? 'won' : outcome === 'failed' || result?.error ? 'failed' : 'neutral'}
            />
          )}
          {game === 'snake-coder' && (
            <SnakeBoard
              level={level}
              tiles={tiles}
              position={position}
              status={status}
              tone={outcome === 'won' ? 'won' : outcome === 'failed' || result?.error ? 'failed' : 'neutral'}
            />
          )}
          {game === 'treasure-hunter' && (
            <TreasureHunterBoard
              level={level}
              tiles={tiles}
              position={position}
              keys={keys}
              mapIndex={mapIndex}
              mapsSolved={mapsSolvedNow}
              status={status}
              tone={outcome === 'won' ? 'won' : outcome === 'failed' || result?.error ? 'failed' : 'neutral'}
            />
          )}
          {isJigsaw && (
            <CodeJigsawBoard
              tokens={jigsawTokens}
              picked={pickedLines}
              onChangePicked={handlePickedChange}
              tone={outcome === 'won' ? 'won' : outcome === 'failed' ? 'failed' : 'neutral'}
            />
          )}
          {isMissingPiece && (
            <MissingPieceBoard
              level={level}
              values={blankValues}
              onChange={handleValuesChange}
              tone={outcome === 'won' ? 'won' : outcome === 'failed' ? 'failed' : 'neutral'}
            />
          )}
          {isBugHunt && (
            <BugHuntBoard
              level={level}
              results={result?.results || []}
              outcome={outcome}
            />
          )}
          {isGatekeeper && (
            <GatekeeperBoard
              level={level}
              results={result?.results || []}
              outcome={outcome}
              status={status}
            />
          )}
          {isBridge && (
            <BridgeBuilderBoard
              level={level}
              results={result?.results || []}
              outcome={outcome}
              status={status}
              final={finalInfo}
            />
          )}
          {isDrone && (
            <DroneDeliveryBoard
              level={level}
              results={result?.results || []}
              outcome={outcome}
              status={status}
              final={finalInfo}
            />
          )}
          {isPassword && (
            <PasswordForgeBoard
              level={level}
              results={result?.results || []}
              outcome={outcome}
              status={status}
              final={finalInfo}
            />
          )}
          {isOracle && (
            <OutputOracleBoard
              level={level}
              values={blankValues}
              onChange={handleValuesChange}
              results={result?.results || []}
              outcome={outcome}
            />
          )}
          {isSorter && (
            <TypeSorterBoard
              level={level}
              values={blankValues}
              onChange={handleValuesChange}
              results={result?.results || []}
              outcome={outcome}
            />
          )}
          {isVault && (
            <VariableVaultBoard
              level={level}
              values={blankValues}
              onChange={handleValuesChange}
              results={result?.results || []}
              outcome={outcome}
            />
          )}

          <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-sm">
            <h2 className="font-headline text-headline-sm text-ink">Star Goals</h2>
            <div className="flex items-center gap-gutter-sm rounded-lg bg-cream border-2 border-cream-border p-gutter-sm">
              <Icon name="star" className="text-title-lg text-yellow-deep shrink-0" filled />
              <span className="font-body text-body-sm text-ink">{firstGoal}</span>
            </div>
            <div className="flex items-center gap-gutter-sm rounded-lg bg-cream border-2 border-cream-border p-gutter-sm">
              <Icon name="star" className={`text-title-lg shrink-0 ${secondGoalDone ? 'text-yellow-deep' : 'text-ink-subtle'}`} filled />
              <span className="font-body text-body-sm text-ink tabular-nums">{secondGoal}</span>
            </div>
            <div className="flex items-center gap-gutter-sm rounded-lg bg-cream border-2 border-cream-border p-gutter-sm">
              <Icon name="star" className={`text-title-lg shrink-0 ${hintsUsed === 0 ? 'text-yellow-deep' : 'text-ink-subtle'}`} filled />
              <span className="font-body text-body-sm text-ink">No hints used</span>
            </div>
          </div>

          <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-md flex flex-col gap-gutter-sm">
            <div className="flex items-center gap-gutter-md">
              <div className="w-16 h-16 rounded-lg bg-cream border-2 border-violet p-1 overflow-hidden shrink-0">
                <YutaAvatar mood={outcome === 'won' ? 'teaching' : 'curious'} className="w-full h-full border-0 rounded-sm" />
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-gutter-sm">
                  <h2 className="font-headline text-headline-sm text-ink">Yuta's Hint</h2>
                  <span className="font-label text-label-sm text-violet-deep">Yuta · AI</span>
                </div>
                <p className="font-body text-body-md text-ink-muted">
                  {hintText || 'Stuck? Ask for a hint or tap Hint to get a nudge from Yuta.'}
                </p>
                {hintGate && <p className="font-body text-body-sm text-coral-deep">{hintGate}</p>}
              </div>
            </div>
            <div className="flex flex-wrap items-center gap-gutter-sm">
              <button
                type="button"
                onClick={() => void handleHint()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-md bg-yellow text-on-yellow border-2 border-yellow-deep border-b-4 font-label text-label-md hover:bg-yellow-soft"
              >
                <Icon name="lightbulb" filled /> Hint {hintsUsed ? `(${hintsUsed}/3)` : ''}
              </button>
              <button
                type="button"
                onClick={() => void reportHint(reportSent ? 'Hint unclear' : 'Hint or explanation was not helpful')}
                className="px-3 py-2 rounded-md border-2 border-cream-border text-body-sm text-ink-muted hover:text-ink"
              >
                {reportSent ? 'Report sent' : 'Report'}
              </button>
            </div>
            <form onSubmit={askYuta} className="flex items-center gap-gutter-sm pt-gutter-sm border-t border-cream-border">
              <input
                aria-label="Ask Yuta about Python"
                value={question}
                onChange={(e) => setQuestion(e.target.value)}
                placeholder={
                  game === 'farm'
                    ? 'Ask Yuta about loops, water() or an error…'
                    : game === 'pixel-painter'
                      ? 'Ask Yuta about paint(x, y), nested loops or an error…'
                      : game === 'snake-coder'
                        ? 'Ask Yuta about while loops, turns or wall_ahead()…'
                        : game === 'treasure-hunter'
                          ? 'Ask Yuta about conditions, keys or doors…'
                          : isJigsaw
                            ? 'Ask Yuta about order, indentation or loops…'
                            : isMissingPiece
                              ? 'Ask Yuta about quotes, operators or syntax…'
                              : isGatekeeper
                                ? 'Ask Yuta about if, elif, and, or or gate()…'
                                : isBridge
                                  ? 'Ask Yuta about functions, parameters, place_span() or return…'
                                  : isDrone
                                    ? 'Ask Yuta about functions, deliver() or battery…'
                                    : isPassword
                                      ? 'Ask Yuta about strings, any(), isupper() or isdigit()…'
                                      : isOracle
                                  ? 'Ask Yuta about print(), loops or variables…'
                                  : isSorter
                                    ? 'Ask Yuta about int, float, str, bool or int()…'
                                    : isVault
                                      ? 'Ask Yuta about variables, loops or operators…'
                                      : isBugHunt
                                        ? 'Ask Yuta about names, indentation or conditions…'
                                        : 'Ask Yuta about move(), loops or an error…'
                }
                className="flex-1 rounded-lg bg-cream border-2 border-cream-border px-3 py-2 font-body text-body-sm text-ink focus:border-violet focus:outline-none"
              />
              <button type="submit" className="px-3 py-2 rounded-md bg-violet-soft text-violet-deep border-2 border-violet font-label text-label-sm">Ask</button>
            </form>
            {tutorMessages.length > 1 && (
              <div className="flex flex-col gap-gutter-sm max-h-40 overflow-auto pt-gutter-sm">
                {tutorMessages.slice(-4).map((m, i) => (
                  <p key={i} className={`font-body text-body-sm rounded-lg p-gutter-sm ${m.from === 'you' ? 'bg-violet-soft text-violet-deep self-end' : 'bg-cream text-ink'}`}>
                    <strong>{m.from === 'you' ? 'You' : 'Yuta · AI'}:</strong> {m.text}
                  </p>
                ))}
              </div>
            )}
          </div>
        </section>

        <section aria-label={`${meta.title} Python code editor and controls`} className="lg:col-span-6 flex flex-col gap-gutter-md">
          {usesEditor ? (
            <CodeEditor
              code={code}
              onChange={setCode}
              onRun={() => void execute('run')}
              onCheck={handleStepButton}
              filename={meta.filename}
              errorLine={errorLine}
              activeLine={activeLine}
              shortcutHint="Ctrl+Enter Run · Ctrl+Shift+Enter Step"
              commands={commandsNode}
            />
          ) : isJigsaw || isMissingPiece ? (
            <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-sm">
              <div className="flex items-center justify-between gap-gutter-sm">
                <h2 className="font-headline text-headline-sm text-ink">Your program</h2>
                <span className="font-code text-code-sm text-ink-muted">{meta.filename}</span>
              </div>
              <pre
                aria-label="Program preview"
                className="m-0 rounded-lg bg-ink border-2 border-ink p-gutter-md overflow-x-auto font-code text-code-md leading-7 whitespace-pre text-on-ink min-h-[9rem]"
              >{sourceCode || '# Your program will appear here as you build it.'}</pre>
              <p className="font-body text-body-sm text-ink-muted">
                {isJigsaw
                  ? 'Lines appear here in the order you place them. Indentation is kept exactly as shown on each line.'
                  : 'Each blank you fill updates this preview of the complete program.'}
              </p>
            </div>
          ) : null}

          {level.mode === 'blocks' && meta.blocks.length > 0 && (
            <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-md flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm text-ink-muted uppercase tracking-wider">Command blocks · click to add</span>
              <div className="flex flex-wrap gap-gutter-sm">
                {meta.blocks.map((b) => (
                  <button
                    key={b.label}
                    type="button"
                    onClick={() => setCode((c) => (c.endsWith('\n') || !c ? c : c + '\n') + b.insert + '\n')}
                    className="px-3 py-2 rounded-lg bg-violet-soft text-violet-deep border-2 border-violet font-code text-code-sm hover:bg-violet hover:text-on-violet whitespace-pre"
                  >
                    {b.label}
                  </button>
                ))}
              </div>
            </div>
          )}

          {level.mode === 'arrange' && (
            <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-md flex flex-col gap-gutter-sm">
              <span className="font-label text-label-sm text-ink-muted uppercase tracking-wider">Arrange lines · click a block to add it in the right order</span>
              <div className="flex flex-col gap-gutter-sm">
                {blocks.map((block, i) => (
                  <button
                    key={`${block}-${i}`}
                    type="button"
                    onClick={() => setCode((c) => (c.endsWith('\n') || !c ? c : c + '\n') + block + '\n')}
                    className="text-left px-3 py-2 rounded-lg bg-cream border-2 border-cream-border hover:border-violet font-code text-code-sm text-ink whitespace-pre"
                  >
                    {block}
                  </button>
                ))}
              </div>
            </div>
          )}

          <div className="rounded-xl bg-light-surface-container-lowest border-2 border-cream-border border-b-4 p-gutter-lg flex flex-col gap-gutter-md">
            <div className="flex flex-wrap items-center justify-between gap-gutter-sm">
              <div className="flex flex-wrap items-center gap-gutter-sm">
                {usesEditor ? (
                  <>
                    <button
                      type="button"
                      onClick={() => void execute('run')}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-mint text-on-mint border-2 border-mint-deep border-b-4 font-label text-label-lg hover:bg-mint-soft disabled:opacity-60"
                    >
                      <Icon name="play_arrow" filled /> Run
                    </button>
                    <button
                      type="button"
                      onClick={handleStepButton}
                      disabled={busy}
                      className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-violet text-on-violet border-2 border-violet-deep border-b-4 font-label text-label-lg hover:bg-violet-deep disabled:opacity-60"
                    >
                      <Icon name="step_over" filled /> {outcome === 'stepping' ? 'Pause' : 'Step'}
                    </button>
                  </>
                ) : (
                  <button
                    type="button"
                    onClick={() => void execute('run')}
                    disabled={busy}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-mint text-on-mint border-2 border-mint-deep border-b-4 font-label text-label-lg hover:bg-mint-soft disabled:opacity-60"
                  >
                    <Icon name="task_alt" filled /> Check
                  </button>
                )}
                <button
                  type="button"
                  onClick={handleReset}
                  className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-md bg-cream text-ink border-2 border-cream-border font-label text-label-md hover:border-violet"
                >
                  <Icon name="restart_alt" /> Reset
                </button>
              </div>
              {usesEditor && (
                <div className="flex flex-wrap items-center gap-gutter-sm">
                  <div role="group" aria-label="Execution speed" className="inline-flex items-center rounded-md bg-cream border-2 border-cream-border p-1 gap-1">
                    <span className="font-label text-label-sm text-ink-muted px-2">Speed</span>
                    {[1, 2, 4].map((s) => (
                      <button
                        key={s}
                        type="button"
                        onClick={() => setSpeed(s)}
                        className={`px-2.5 py-1 rounded-sm font-label text-label-sm tabular-nums ${speed === s ? 'bg-violet text-on-violet' : 'text-ink-muted hover:text-ink'}`}
                      >
                        {s}x
                      </button>
                    ))}
                  </div>
                </div>
              )}
            </div>
            <div className="rounded-lg bg-cream border-2 border-cream-border p-gutter-md flex flex-wrap items-center justify-between gap-gutter-sm font-code text-code-sm text-ink">
              <span>{statusLine}</span>
              {progressText && <span className="tabular-nums">{progressText}</span>}
            </div>
          </div>

          {result?.error && <FriendlyErrorCard error={result.error} />}

          {outcome === 'won' && (
            <div className="rounded-xl bg-mint-soft text-on-mint-soft border-2 border-mint border-b-4 p-gutter-lg flex flex-col gap-gutter-sm" role="status">
              <div className="flex items-center gap-gutter-sm">
                <Icon name="celebration" className="text-display-lg-mobile text-mint-deep" filled />
                <h2 className="font-display text-headline-md">Level {level.number} complete!</h2>
              </div>
              <div className="flex items-center gap-1">
                {[1, 2, 3].map((i) => (
                  <Icon key={i} name="star" filled={i <= stars} className={`text-display-lg-mobile ${i <= stars ? 'text-yellow-deep' : 'text-ink-subtle'}`} />
                ))}
                <span className="font-label text-label-md ml-2 tabular-nums">{stars} / 3 stars · +{awardedXp} XP</span>
              </div>
              {game === 'pixel-painter' && level.free && (
                <div className="rounded-lg bg-light-surface-container-lowest border-2 border-mint p-gutter-md flex flex-col gap-2 text-ink">
                  <h3 className="font-headline text-headline-sm">Share your art in the class gallery</h3>
                  {isGuest ? (
                    <p className="font-body text-body-sm text-ink-muted">
                      <Link to="/login" className="font-label text-violet-deep underline">Sign in</Link> as a student to submit your masterpiece for teacher approval.
                    </p>
                  ) : artStatus === 'sent' ? (
                    <p role="status" className="font-body text-body-sm text-mint-deep">{artMessage}</p>
                  ) : (
                    <div className="flex flex-col sm:flex-row gap-gutter-sm">
                      <input
                        aria-label="Artwork title"
                        value={artTitle}
                        onChange={(e) => setArtTitle(e.target.value)}
                        placeholder="Artwork title"
                        maxLength={60}
                        className="flex-1 px-4 py-2.5 rounded-md bg-cream border-2 border-cream-border text-ink font-body text-body-md"
                      />
                      <button
                        type="button"
                        onClick={() => void submitArtwork()}
                        disabled={artStatus === 'sending'}
                        className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-md bg-violet text-on-violet border-2 border-violet-deep border-b-4 font-label text-label-md disabled:opacity-60"
                      >
                        <Icon name="image" /> {artStatus === 'sending' ? 'Sending…' : 'Submit for approval'}
                      </button>
                    </div>
                  )}
                  {artStatus === 'error' && <p role="alert" className="font-body text-body-sm text-coral-deep">{artMessage}</p>}
                  <Link to="/gallery" className="font-label text-label-md text-violet-deep underline self-start">View class gallery</Link>
                </div>
              )}
              <div className="flex flex-wrap gap-gutter-sm pt-gutter-sm">
                {levelNumber < meta.levels.length && (
                  <button
                    type="button"
                    onClick={() => navigate(`/games/${meta.apiId}/${levelNumber + 1}${isGuest ? '?demo=1' : ''}`)}
                    className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-md bg-violet text-on-violet border-2 border-violet-deep border-b-4 font-label text-label-lg"
                  >
                    Next level <Icon name="arrow_forward" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={() => navigate('/play')}
                  className="px-4 py-2.5 rounded-md bg-light-surface-container-lowest text-ink border-2 border-cream-border font-label text-label-md"
                >
                  Games Hub
                </button>
              </div>
            </div>
          )}

          {outcome === 'failed' && (
            <div className="rounded-xl bg-coral-soft text-on-coral-soft border-2 border-coral border-b-4 p-gutter-lg flex flex-col gap-gutter-sm" role="status">
              <div className="flex items-center gap-gutter-sm">
                <Icon name="sentiment_dissatisfied" className="text-display-lg-mobile text-coral-deep" />
                <h2 className="font-headline text-headline-sm">Not quite there yet — try again!</h2>
              </div>
              <p className="font-body text-body-md">
                {result?.game?.reason || result?.error?.tip || meta.failureReason}
              </p>
              <p className="font-body text-body-sm text-ink-muted">
                Tip: {level.hints[0]}{' '}
                {isJigsaw || isAnswerGame
                  ? 'Unlimited retries — press Check again after changing your answer.'
                  : 'Unlimited retries — press Run or Step after editing your code.'}
              </p>
            </div>
          )}
        </section>
      </div>
    </main>
  )
}
