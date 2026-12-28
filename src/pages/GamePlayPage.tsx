import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { FormEvent, ReactNode } from 'react'
import { Link, useNavigate, useParams, useSearchParams } from 'react-router-dom'
import { MAZE_LEVELS, buildMazePayload, evaluateMazeStars, getMazeLevel } from '../../shared/maze.js'
import { FARM_LEVELS, buildFarmPayload, evaluateFarmStars, getFarmLevel } from '../../shared/farm.js'
import { PIXEL_PAINTER_LEVELS, buildPixelPainterPayload, evaluatePixelPainterStars, getPixelPainterLevel } from '../../shared/pixel-painter.js'
import { SNAKE_CODER_LEVELS, buildSnakeCoderPayload, evaluateSnakeCoderStars, getSnakeCoderLevel } from '../../shared/snake-coder.js'
import { PASSWORD_FORGE_LEVELS, buildPasswordForgePayload, evaluatePasswordForgeStars, getPasswordForgeLevel } from '../../shared/password-forge.js'
import { INVENTORY_QUEST_LEVELS, buildInventoryQuestPayload, evaluateInventoryQuestStars, getInventoryQuestLevel } from '../../shared/inventory-quest.js'
import { CODE_JIGSAW_LEVELS, buildCodeJigsawPayload, buildJigsawTokens, evaluateCodeJigsawStars, getCodeJigsawLevel } from '../../shared/code-jigsaw.js'
import { MISSING_PIECE_LEVELS, assembleMissingPiece, buildMissingPiecePayload, evaluateMissingPieceStars, getMissingPieceLevel } from '../../shared/missing-piece.js'
import { BUG_HUNT_LEVELS, buildBugHuntPayload, evaluateBugHuntStars, getBugHuntLevel } from '../../shared/bug-hunt.js'
import { BugHuntBoard } from '../components/BugHuntBoard'
import { CodeEditor } from '../components/CodeEditor'
import { CodeJigsawBoard } from '../components/CodeJigsawBoard'
import { FarmBoard } from '../components/FarmBoard'
import { FriendlyErrorCard } from '../components/FriendlyErrorCard'
import { Icon } from '../components/Icon'
import { MazeBoard } from '../components/MazeBoard'
import { MissingPieceBoard } from '../components/MissingPieceBoard'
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
  | 'password-forge'
  | 'inventory-quest'
  | 'code-jigsaw'
  | 'missing-piece'
  | 'bug-hunt'

const EMPTY_START = { row: 0, col: 0, dir: 0 }

const GOAL_TEXT: Record<GameKind, string> = {
  maze: 'Guide Yuta to every gem, then the flag',
  farm: 'Make every tile match the target field',
  'pixel-painter': 'Recreate the target picture with nested loops',
  'snake-coder': 'Steer the snake to eat the food without crashing',
  'password-forge': 'Build or check a password against the rules',
  'inventory-quest': 'Add, remove, find and count backpack items',
  'code-jigsaw': 'Arrange the shuffled lines into a working program',
  'missing-piece': 'Fill every blank so the program is complete',
  'bug-hunt': 'Find and fix the bugs so every test passes',
}

const MODE_LABELS: Record<string, string> = {
  blocks: 'Command blocks',
  arrange: 'Arrange lines',
  type: 'Type your own code',
  jigsaw: 'Arrange lines',
  fill: 'Fill the blanks',
  fix: 'Fix the buggy code',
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
}

type GameFrame = MazeFrame & { tiles?: string[] }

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
    commands: ['paint(x, y)', 'for i in range(N):'],
    blocks: [
      { label: 'paint(x, y)', insert: 'paint(x, y)' },
      { label: 'for y in range(N):', insert: 'for y in range(N):\n    ' },
      { label: 'for x in range(N):', insert: 'for x in range(N):\n        ' },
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
    commands: ['move()', 'turn_left()', 'turn_right()', 'while True:'],
    blocks: [
      { label: 'move()', insert: 'move()' },
      { label: 'turn_left()', insert: 'turn_left()' },
      { label: 'turn_right()', insert: 'turn_right()' },
      { label: 'while True:', insert: 'while True:\n    ' },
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
    failureReason: 'Run your code to build or check the password.',
    tutorConcept: 'strings',
    commands: ['print()', 'if', 'for', 'len()'],
    blocks: [
      { label: 'print()', insert: 'print()' },
      { label: 'if', insert: 'if :\n    ' },
      { label: 'for', insert: 'for c in password:\n    ' },
      { label: 'len()', insert: 'len(password)' },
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
} as const

function parseErrorLine(traceback?: string): number | null {
  const m = /submission\.py", line (\d+)/.exec(traceback || '')
  return m ? Number(m[1]) : null
}

function starterCode(level: GameLevel | null, kind: GameKind) {
  if (level?.starterCode !== undefined) return level.starterCode
  if (kind === 'code-jigsaw' || kind === 'missing-piece') return ''
  if (level?.mode === 'type') return kind === 'farm' ? '# Make every tile match the target field.\n' : '# Guide Yuta to every gem, then the flag.\n'
  return '# Build your solution below, then Run or Step.\n'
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
  'password-forge': { text: 'Finish Lesson 7', to: '/learn/7', cta: 'Go to Lesson 7' },
  'inventory-quest': { text: 'Finish Lesson 8', to: '/learn/8', cta: 'Go to Lesson 8' },
  'code-jigsaw': { text: 'Finish Lesson 1', to: '/learn/1', cta: 'Go to Lesson 1' },
  'missing-piece': { text: 'Finish Lesson 1', to: '/learn/1', cta: 'Go to Lesson 1' },
  'bug-hunt': { text: 'Finish Lesson 1', to: '/learn/1', cta: 'Go to Lesson 1' },
}

/** Split a solution into top-level code blocks and scramble their order for arranging practice. */
function arrangeBlocks(solution: string) {
  const blocks: string[] = []
  for (const line of solution.split('\n')) {
    if (!line.trim()) continue
    if (!line.startsWith(' ') && !line.startsWith('\t')) {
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
  const usesEditor = !isJigsaw && !isMissingPiece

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
    if (!isMissingPiece || !level) return []
    const saved = readStoredList(valuesKey)
    return Array.from({ length: level.blanks?.length || 0 }, (_, index) => saved[index] || '')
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
  const [position, setPosition] = useState(level?.start || EMPTY_START)
  const [visited, setVisited] = useState<string[]>(level?.start ? [`${level.start.row}-${level.start.col}`] : [])
  const [tiles, setTiles] = useState<string[]>(level?.rows || [])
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
        : isJigsaw
          ? "Hi! I'm Yuta, an AI Python study buddy. Ask about program order, indentation or loops — I won't tell you if your arrangement wins. That's what Check shows!"
          : isMissingPiece
            ? "Hi! I'm Yuta, an AI Python study buddy. Ask about syntax, quotes, operators or loops — I won't tell you the answers. That's what Check shows!"
            : isBugHunt
              ? "Hi! I'm Yuta, an AI Python study buddy. Ask about an error, names, indentation or conditions — I won't tell you the fix. That's what the tests show!"
              : "Hi! I'm Yuta, an AI Python study buddy. Ask about move(), turns or an error — I won't tell you if your code wins. That's what Run shows!",
    },
  ])
  const [question, setQuestion] = useState('')
  const [reportSent, setReportSent] = useState(false)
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
    } else if (isMissingPiece) {
      const saved = readStoredList(valuesKey)
      setBlankValues(Array.from({ length: level.blanks?.length || 0 }, (_, index) => saved[index] || ''))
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
    setPosition(level.start || EMPTY_START)
    setVisited(level.start ? [`${level.start.row}-${level.start.col}`] : [])
    setTiles(level.rows || [])
    setFrames([])
    setActiveLine(null)
    setStars(0)
    setAwardedXp(0)
    setErrorBanner('')
    setStepIndex(0)
  }, [levelNumber, draftKey, pickedKey, valuesKey, hintsKey, failedKey, level, game, isJigsaw, isMissingPiece])

  useEffect(() => {
    if (isJigsaw || isMissingPiece) return
    localStorage.setItem(draftKey, code)
  }, [code, draftKey, isJigsaw, isMissingPiece])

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
    const fallbackStart = level!.start || EMPTY_START
    setOutcome(gameResult?.won ? 'won' : 'failed')
    setPosition(
      gameResult?.final
        ? { row: gameResult.final.row, col: gameResult.final.col, dir: gameResult.final.dir }
        : finalFrames.length
          ? { row: finalFrames[finalFrames.length - 1].row, col: finalFrames[finalFrames.length - 1].col, dir: finalFrames[finalFrames.length - 1].dir }
          : fallbackStart
    )
    setVisited(cellsUpTo(finalFrames, finalFrames.length - 1, fallbackStart))
    setTiles(gameResult?.final?.tiles || level!.rows || [])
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
      void verifyOnServer(sourceCode, usedHints, usedAttempts, res, isMissingPiece ? blankValues : undefined)
    } else {
      setStars(0)
      setAwardedXp(0)
    }
  }, [level, meta, failedKey, verifyOnServer, isMissingPiece, blankValues])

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
        const start = level.start || EMPTY_START
        setPosition(start)
        setVisited(cellsUpTo(allFrames, 0, start))
        setTiles(allFrames[0].tiles || level.rows || [])
        setActiveLine(allFrames[0].line)
      }
    } catch (err) {
      setErrorBanner(err instanceof Error ? err.message : 'Python could not start. Please try again.')
      setOutcome('failed')
    } finally {
      setBusy(false)
    }
  }, [level, busy, meta, sourceCode, blankValues, attempts, hintsUsed, finishOutcome])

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
    setVisited(cellsUpTo(allFrames, stepIndex, level.start || EMPTY_START))
    if (frame.tiles) setTiles(frame.tiles)
    setActiveLine(frame.line)
    stepTimer.current = setTimeout(() => setStepIndex((i) => i + 1), SPEED_MS[speed] || 420)
    return () => {
      if (stepTimer.current) clearTimeout(stepTimer.current)
    }
  }, [outcome, result, frames, stepIndex, speed, level, sourceCode, hintsUsed, attempts, finishOutcome])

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
    const padded = Array.from({ length: level?.blanks?.length || 0 }, (_, index) => next[index] || '')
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
    if (isMissingPiece) {
      setBlankValues(Array.from({ length: level.blanks?.length || 0 }, () => ''))
      localStorage.removeItem(valuesKey)
    }
    setCode(starterCode(level, game))
    setAttempts(0)
    setResult(null)
    setOutcome('idle')
    const start = level.start || EMPTY_START
    setPosition(start)
    setVisited(level.start ? [`${start.row}-${start.col}`] : [])
    setTiles(level.rows || [])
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

  async function reportHint(reason: string) {
    await fetch('/api/hints/report', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ lessonNumber: 0, stepIndex: levelNumber, hintLevel, reason }),
    }).catch(() => {})
    setReportSent(true)
  }

  const blocks = useMemo(() => (level ? arrangeBlocks(level.solution) : []), [level])
  const errorLine = result?.error ? parseErrorLine(result.error.traceback) : null
  const isGuest = guest || apiGuest
  const lockedByLesson = !isGuest && !lessonReady
  const totalGems = game === 'maze' && level ? [...(level.rows || []).join('')].filter((c) => c === 'G').length : 0
  const gemCount = game === 'maze' ? countCollected(visited, level?.rows || []) : 0
  const targetMismatches = game === 'farm' && level ? countMismatches(tiles, level.targets || level.rows || []) : 0
  const lastLines = result?.game?.final?.lines ?? 0

  const status = outcome === 'won'
    ? 'Completed!'
    : outcome === 'failed'
      ? `Stopped at (${position.row}, ${position.col})`
      : outcome === 'stepping'
        ? `Step ${Math.min(stepIndex + 1, frames.length)} · ${DIRECTIONS[position.dir]}`
        : `Step 0 · Facing ${DIRECTIONS[position.dir]}`

  if (!level) {
    return <main className="max-w-7xl mx-auto p-gutter-xl"><p className="text-body-lg text-ink">That level does not exist. <Link to="/play" className="text-violet-deep underline">Back to Games Hub</Link></p></main>
  }

  const unlockText = UNLOCK_TEXT[game]
  const firstGoal = game === 'maze'
    ? `Collect all ${totalGems} gem${totalGems === 1 ? '' : 's'} and reach the flag`
    : game === 'farm'
      ? 'Make every tile match the target field'
      : isJigsaw
        ? 'Build the exact program from the shuffled lines'
        : isMissingPiece
          ? 'Fill every blank with the right piece'
          : isBugHunt
            ? 'Fix the bugs so every test passes'
            : GOAL_TEXT[game]
  const secondGoal = isJigsaw
    ? `Use only the lines the program needs (≤ ${level.targetLines} lines)`
    : isMissingPiece
      ? 'Get every blank correct on the first check'
      : `Solve in ≤ ${level.targetLines} lines`
  const secondGoalDone = isMissingPiece
    ? outcome === 'won' && attempts === 0
    : Boolean(result) && lastLines <= level.targetLines
  const statusLine = game === 'maze' || game === 'farm'
    ? `Ready at (${position.row}, ${position.col}) · Facing ${DIRECTIONS[position.dir]}`
    : isJigsaw
      ? 'Tap a line to place it — reorder with the arrows.'
      : isMissingPiece
        ? 'Fill every blank, then press Check.'
        : isBugHunt
          ? 'Read the checks, fix the bugs, then press Run.'
          : 'Run your code when you are ready.'
  const progressText = isJigsaw
    ? `${pickedLines.length} / ${jigsawTokens.filter((token) => !token.spare).length} lines placed`
    : isMissingPiece
      ? `${blankValues.filter((value) => value.trim()).length} / ${level.blanks?.length || 0} blanks filled`
      : isBugHunt
        ? `${(result?.results || []).filter((r) => r.passed).length} / ${level.tests?.length || 0} checks passing`
        : game === 'maze'
          ? `${gemCount} / ${totalGems} Gems`
          : game === 'farm'
            ? `${targetMismatches} tiles to fix`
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
          <Icon name="info" className="text-title-md" />
          <span>Guest preview — feedback only; stars and XP only count when you sign in.</span>
          <Link to="/login" className="font-label text-label-md text-violet-deep underline ml-auto">Sign in</Link>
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
                    : isJigsaw
                      ? 'Ask Yuta about order, indentation or loops…'
                      : isMissingPiece
                        ? 'Ask Yuta about quotes, operators or syntax…'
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
          ) : (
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
          )}

          {level.mode === 'blocks' && (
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
                {isJigsaw || isMissingPiece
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
