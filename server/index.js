import express from 'express'
import cookieParser from 'cookie-parser'
import { query, get, run, exec, initDb, publicUser } from './db.js'
import { LESSONS, getLesson, HINT_MIN_FAILURES } from '../shared/lessons.js'
import { MAZE_LEVELS, getMazeLevel, buildMazePayload, evaluateMazeStars } from '../shared/maze.js'
import { FARM_LEVELS, getFarmLevel, buildFarmPayload, evaluateFarmStars } from '../shared/farm.js'
import { PIXEL_PAINTER_LEVELS, getPixelPainterLevel, buildPixelPainterPayload, evaluatePixelPainterStars } from '../shared/pixel-painter.js'
import { SNAKE_CODER_LEVELS, getSnakeCoderLevel, buildSnakeCoderPayload, evaluateSnakeCoderStars } from '../shared/snake-coder.js'
import { TREASURE_HUNTER_LEVELS, getTreasureHunterLevel, buildTreasureHunterPayload, evaluateTreasureHunterStars } from '../shared/treasure-hunter.js'
import { PASSWORD_FORGE_LEVELS, getPasswordForgeLevel, buildPasswordForgePayload, evaluatePasswordForgeStars } from '../shared/password-forge.js'
import { INVENTORY_QUEST_LEVELS, getInventoryQuestLevel, buildInventoryQuestPayload, evaluateInventoryQuestStars } from '../shared/inventory-quest.js'
import { CODE_JIGSAW_LEVELS, getCodeJigsawLevel, buildCodeJigsawPayload, evaluateCodeJigsawStars } from '../shared/code-jigsaw.js'
import { MISSING_PIECE_LEVELS, getMissingPieceLevel, buildMissingPiecePayload, evaluateMissingPieceStars } from '../shared/missing-piece.js'
import { BUG_HUNT_LEVELS, getBugHuntLevel, buildBugHuntPayload, evaluateBugHuntStars } from '../shared/bug-hunt.js'
import { GATEKEEPER_LEVELS, getGatekeeperLevel, buildGatekeeperPayload, evaluateGatekeeperStars } from '../shared/gatekeeper.js'
import { OUTPUT_ORACLE_LEVELS, getOutputOracleLevel, buildOutputOraclePayload, evaluateOutputOracleStars } from '../shared/output-oracle.js'
import { TYPE_SORTER_LEVELS, getTypeSorterLevel, buildTypeSorterPayload, evaluateTypeSorterStars } from '../shared/type-sorter.js'
import { VARIABLE_VAULT_LEVELS, getVariableVaultLevel, buildVariableVaultPayload, evaluateVariableVaultStars } from '../shared/variable-vault.js'
import { BRIDGE_BUILDER_LEVELS, getBridgeBuilderLevel, buildBridgeBuilderPayload, evaluateBridgeBuilderStars } from '../shared/bridge-builder.js'
import { DRONE_DELIVERY_LEVELS, getDroneDeliveryLevel, buildDroneDeliveryPayload, evaluateDroneDeliveryStars } from '../shared/drone-delivery.js'
import { GAMES_PATH_1, GAMES_COMING_SOON, gameProgressSummary, isGameUnlocked } from '../shared/games.js'
import { buildRequestPayload } from '../shared/runner.js'
import { registerBattleRoutes } from './battle-routes.js'
import { registerDashboardRoutes, assignmentLabel } from './dashboard-routes.js'
import { registerRewardsRoutes } from './rewards-routes.js'
import { registerGalleryRoutes } from './gallery-routes.js'
import { gameLevelTitle, lessonWithOverride } from './content.js'
import { readSettings, syncBadges } from './rewards.js'
import { runPython } from './python.js'
import {
  clearSession,
  createSession,
  currentUser,
  hashPassword,
  randomJoinCode,
  randomPassword,
  requireAuth,
  requireRole,
  verifyPassword,
} from './auth.js'

const app = express()
const PORT = Number(process.env.PORT || 3001)

app.use(express.json({ limit: '1mb' }))
app.use(cookieParser())

// Initialize database schema on startup (creates tables in Supabase/Postgres or SQLite).
initDb().catch((err) => {
  console.error('Failed to initialise database:', err)
  process.exit(1)
})

async function isTeacherOwner(req, classId) {
  const row = await get('SELECT * FROM classes WHERE id = ? AND teacher_id = ?', [classId, req.user.id])
  return row || null
}

function sanitizeUsername(value) {
  return String(value || '').trim().toLowerCase().replace(/\s+/g, '_')
}

// --- Auth ---

app.get('/api/auth/me', async (req, res) => {
  const row = await currentUser(req)
  res.json({ user: row ? publicUser(row) : null, settings: row ? readSettings(row) : null })
})

app.post('/api/auth/register-teacher', async (req, res) => {
  const email = String(req.body.email || '').trim().toLowerCase()
  const password = String(req.body.password || '')
  const displayName = String(req.body.displayName || '').trim()

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return res.status(400).json({ error: 'Enter a valid university email address.' })
  if (password.length < 8) return res.status(400).json({ error: 'Password must be at least 8 characters.' })
  if (displayName.length < 2) return res.status(400).json({ error: 'Enter your name.' })
  const existing = await get('SELECT id FROM users WHERE email = ?', [email])
  if (existing) {
    return res.status(409).json({ error: 'An account with that email already exists.' })
  }

  await run(
    `INSERT INTO users (role, email, display_name, password_hash, approved)
     VALUES ('teacher', ?, ?, ?, 0)`,
    [email, displayName, hashPassword(password)]
  )
  res.status(201).json({ message: 'Teacher account requested. An admin must approve it before you can sign in.' })
})

app.post('/api/auth/login', async (req, res) => {
  const role = String(req.body.role || '')
  const identifier = String(req.body.identifier || '').trim()
  const password = String(req.body.password || '')

  if (!['student', 'teacher', 'admin'].includes(role)) return res.status(400).json({ error: 'Choose an account type.' })
  if (!identifier || !password) return res.status(400).json({ error: 'Enter both your username/email and password.' })

  const column = role === 'student' ? 'username' : 'email'
  const lookup = identifier.toLowerCase()
  const row = await get(`SELECT * FROM users WHERE role = ? AND lower(${column}) = ?`, [role, lookup])

  // Uniform error so usernames/emails are not disclosed.
  const generic = 'Incorrect username/email or password.'
  if (!row || !verifyPassword(password, row.password_hash)) return res.status(401).json({ error: generic })
  if (row.suspended) return res.status(403).json({ error: 'This account has been suspended. Contact your administrator.' })
  if (!row.approved) return res.status(403).json({ error: 'Your teacher account is waiting for admin approval.' })

  await createSession(res, row.id)
  res.json({ user: publicUser(row) })
})

app.post('/api/auth/logout', async (req, res) => {
  await clearSession(req, res)
  res.json({ ok: true })
})

// --- Class join by code (student self-enrolment into a teacher's class) ---

app.post('/api/classes/join', async (req, res) => {
  const code = String(req.body.joinCode || '').replace(/\D/g, '')
  const username = sanitizeUsername(req.body.username)
  const password = String(req.body.password || '')
  const displayName = String(req.body.displayName || '').trim() || username

  const klass = await get('SELECT * FROM classes WHERE join_code = ?', [code])
  if (!klass) return res.status(404).json({ error: 'That join code was not found. Check it with your teacher.' })
  if (!/^[a-z0-9_]{3,24}$/.test(username)) return res.status(400).json({ error: 'Username must be 3–24 letters, numbers or underscores.' })
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' })
  const taken = await get('SELECT id FROM users WHERE username = ?', [username])
  if (taken) {
    return res.status(409).json({ error: 'That username is taken. Choose another one.' })
  }

  const info = await run(
    `INSERT INTO users (role, username, display_name, password_hash)
     VALUES ('student', ?, ?, ?) RETURNING id`,
    [username, displayName, hashPassword(password)]
  )
  const newId = info.lastInsertRowid
  await run('INSERT INTO class_members (class_id, student_id) VALUES (?, ?)', [klass.id, newId])
  const row = await get('SELECT * FROM users WHERE id = ?', [newId])
  await createSession(res, row.id)
  res.status(201).json({ user: publicUser(row), className: klass.name })
})

// --- Admin ---

app.get('/api/admin/teachers', requireAuth, requireRole('admin'), async (req, res) => {
  const teachers = await query(`SELECT id, email, display_name, approved, suspended, created_at FROM users WHERE role = 'teacher' ORDER BY approved, id`)
  res.json({ teachers })
})

app.post('/api/admin/teachers/:id/approve', requireAuth, requireRole('admin'), async (req, res) => {
  const result = await run("UPDATE users SET approved = 1, suspended = 0 WHERE id = ? AND role = 'teacher'", [Number(req.params.id)])
  if (!result.changes) return res.status(404).json({ error: 'Teacher not found.' })
  res.json({ ok: true })
})

app.post('/api/admin/teachers/:id/suspend', requireAuth, requireRole('admin'), async (req, res) => {
  const result = await run("UPDATE users SET suspended = 1 WHERE id = ? AND role = 'teacher'", [Number(req.params.id)])
  if (!result.changes) return res.status(404).json({ error: 'Teacher not found.' })
  res.json({ ok: true })
})

// --- Teacher ---

app.get('/api/teacher/classes', requireAuth, requireRole('teacher', 'admin'), async (req, res) => {
  const isAdmin = req.user.role === 'admin'
  const classes = isAdmin
    ? await query('SELECT * FROM classes ORDER BY id')
    : await query('SELECT * FROM classes WHERE teacher_id = ? ORDER BY id', [req.user.id])
  const students = isAdmin
    ? await query(`
        SELECT u.id, u.username, u.display_name, u.xp, u.streak, cm.class_id
        FROM class_members cm JOIN users u ON u.id = cm.student_id
        WHERE u.role = 'student'
        ORDER BY u.display_name
      `)
    : await query(`
        SELECT u.id, u.username, u.display_name, u.xp, u.streak, cm.class_id
        FROM class_members cm JOIN users u ON u.id = cm.student_id
        JOIN classes c ON c.id = cm.class_id
        WHERE c.teacher_id = ?
        ORDER BY u.display_name
      `, [req.user.id])
  res.json({
    classes: classes.map((c) => ({
      id: c.id,
      name: c.name,
      joinCode: c.join_code,
      leaderboardEnabled: Boolean(c.leaderboard_enabled),
      students: students
        .filter((s) => s.class_id === c.id)
        .map((s) => ({ id: s.id, username: s.username, displayName: s.display_name, xp: s.xp, streak: s.streak })),
    })),
  })
})

app.post('/api/teacher/classes', requireAuth, requireRole('teacher', 'admin'), async (req, res) => {
  const name = String(req.body.name || '').trim()
  if (name.length < 2) return res.status(400).json({ error: 'Enter a class name.' })
  let code = randomJoinCode()
  while (await get('SELECT id FROM classes WHERE join_code = ?', [code])) code = randomJoinCode()
  const info = await run('INSERT INTO classes (name, join_code, teacher_id) VALUES (?, ?, ?) RETURNING id', [name, code, req.user.id])
  res.status(201).json({ id: info.lastInsertRowid, name, joinCode: code })
})

function addStudentToClass(klass, { username: rawUsername, displayName, password: rawPassword }) {
  // This helper is synchronous (validation only); DB writes happen in the caller.
  const username = sanitizeUsername(rawUsername)
  if (!/^[a-z0-9_]{3,24}$/.test(username)) return { error: `Invalid username: "${rawUsername || ''}" (3–24 letters, numbers or underscores).` }
  const password = String(rawPassword || randomPassword())
  if (password.length < 6) return { error: 'Student password must be at least 6 characters.' }
  const name = String(displayName || '').trim() || username
  return { username, name, password }
}

app.post('/api/teacher/classes/:id/students', requireAuth, requireRole('teacher'), async (req, res) => {
  const klass = await isTeacherOwner(req, Number(req.params.id))
  if (!klass) return res.status(404).json({ error: 'Class not found.' })
  const { username, name, password } = addStudentToClass(klass, req.body)
  const taken = await get('SELECT id FROM users WHERE username = ?', [username])
  if (taken) return res.status(400).json({ error: `Username "${username}" is already taken.` })
  const info = await run(
    `INSERT INTO users (role, username, display_name, password_hash)
     VALUES ('student', ?, ?, ?) RETURNING id`,
    [username, name, hashPassword(password)]
  )
  await run('INSERT INTO class_members (class_id, student_id) VALUES (?, ?)', [klass.id, info.lastInsertRowid])
  res.status(201).json({ student: { id: info.lastInsertRowid, username, displayName: name, password } })
})

app.post('/api/teacher/classes/:id/students/bulk', requireAuth, requireRole('teacher'), async (req, res) => {
  const klass = await isTeacherOwner(req, Number(req.params.id))
  if (!klass) return res.status(404).json({ error: 'Class not found.' })
  const rows = Array.isArray(req.body.students) ? req.body.students : []
  if (!rows.length || rows.length > 100) return res.status(400).json({ error: 'Provide between 1 and 100 students.' })

  const created = []
  const errors = []
  for (const row of rows) {
    const { username, name, password } = addStudentToClass(klass, row)
    const taken = await get('SELECT id FROM users WHERE username = ?', [username])
    if (taken) {
      errors.push(`Username "${username}" is already taken.`)
      continue
    }
    const info = await run(
      `INSERT INTO users (role, username, display_name, password_hash)
       VALUES ('student', ?, ?, ?) RETURNING id`,
      [username, name, hashPassword(password)]
    )
    await run('INSERT INTO class_members (class_id, student_id) VALUES (?, ?)', [klass.id, info.lastInsertRowid])
    created.push({ id: info.lastInsertRowid, username, displayName: name, password })
  }
  res.status(created.length ? 201 : 400).json({ created, errors })
})

app.post('/api/teacher/students/:id/reset-password', requireAuth, requireRole('teacher', 'admin'), async (req, res) => {
  let student
  if (req.user.role === 'admin') {
    student = await get("SELECT * FROM users WHERE id = ? AND role = 'student'", [Number(req.params.id)])
  } else {
    student = await get(`
      SELECT u.* FROM users u JOIN class_members cm ON cm.student_id = u.id
      JOIN classes c ON c.id = cm.class_id
      WHERE u.id = ? AND u.role = 'student' AND c.teacher_id = ?
    `, [Number(req.params.id), req.user.id])
  }
  if (!student) return res.status(404).json({ error: 'Student not found in your classes.' })
  const password = String(req.body.newPassword || randomPassword())
  if (password.length < 6) return res.status(400).json({ error: 'Password must be at least 6 characters.' })
  await run('UPDATE users SET password_hash = ? WHERE id = ?', [hashPassword(password), student.id])
  res.json({ username: student.username, password })
})

app.get('/api/teacher/students/:id', requireAuth, requireRole('teacher'), async (req, res) => {
  const student = await get(`
    SELECT u.* FROM users u JOIN class_members cm ON cm.student_id = u.id
    JOIN classes c ON c.id = cm.class_id
    WHERE u.id = ? AND u.role = 'student' AND c.teacher_id = ?
  `, [Number(req.params.id), req.user.id])
  if (!student) return res.status(404).json({ error: 'Student not found in your classes.' })
  const progress = await query('SELECT * FROM lesson_progress WHERE student_id = ? ORDER BY lesson_number', [student.id])
  const attempts = await query('SELECT * FROM attempts WHERE student_id = ? ORDER BY id DESC LIMIT 50', [student.id])
  res.json({
    student: publicUser(student),
    progress,
    attempts: attempts.map((a) => ({
      lessonNumber: a.lesson_number,
      stepIndex: a.step_index,
      code: a.code,
      passed: Boolean(a.passed),
      hintsUsed: a.hints_used,
      createdAt: a.created_at,
    })),
  })
})

app.patch('/api/teacher/classes/:id/leaderboard', requireAuth, requireRole('teacher'), async (req, res) => {
  const klass = await isTeacherOwner(req, Number(req.params.id))
  if (!klass) return res.status(404).json({ error: 'Class not found.' })
  await run('UPDATE classes SET leaderboard_enabled = ? WHERE id = ?', [req.body.enabled ? 1 : 0, klass.id])
  res.json({ ok: true })
})

app.get('/api/teacher/alerts', requireAuth, requireRole('teacher'), async (req, res) => {
  const cutoff = new Date(Date.now() - 7 * 86400_000).toISOString().replace('T', ' ').slice(0, 19)
  const alerts = await query(`
    SELECT u.id, u.display_name, u.username, cm.joined_at,
      (SELECT COUNT(*) FROM attempts a WHERE a.student_id = u.id AND a.passed = 0 AND a.created_at > ?) AS recent_failures,
      (SELECT MAX(a.created_at) FROM attempts a WHERE a.student_id = u.id) AS last_activity
    FROM users u JOIN class_members cm ON cm.student_id = u.id
    JOIN classes c ON c.id = cm.class_id
    WHERE c.teacher_id = ? AND u.role = 'student'
  `, [cutoff, req.user.id])
  res.json({
    alerts: alerts
      .filter((a) => a.recent_failures >= 3 || (a.last_activity && a.last_activity < cutoff) || (!a.last_activity && a.joined_at < cutoff))
      .map((a) => ({
        studentId: a.id,
        displayName: a.display_name,
        recentFailures: a.recent_failures,
        lastActivity: a.last_activity,
        reason: a.recent_failures >= 3 ? 'Repeated failures' : 'Inactive for a week',
      })),
  })
})

// --- Lessons ---

app.get('/api/lessons', async (_req, res) => {
  const lessons = []
  for (const lesson of LESSONS) {
    const l = await lessonWithOverride(lesson)
    lessons.push({
      number: l.number,
      title: l.title,
      world: l.world,
      goal: l.goal,
      unlocks: l.unlocks,
      stepCount: l.steps.length,
      stepTypes: l.steps.map((s) => s.type),
    })
  }
  res.json({ lessons })
})

app.get('/api/lessons/attempts', async (req, res) => {
  const viewer = await currentUser(req)
  if (!viewer || viewer.role !== 'student') return res.json({ attempts: [] })
  const lessonNumber = Number(req.query.lessonNumber)
  const stepIndex = req.query.stepIndex === undefined ? null : Number(req.query.stepIndex)
  let rows
  if (stepIndex === null) {
    rows = await query('SELECT lesson_number, step_index, code, passed, hints_used, created_at FROM attempts WHERE student_id = ? AND lesson_number = ? ORDER BY id DESC LIMIT 25', [viewer.id, lessonNumber])
  } else {
    rows = await query('SELECT lesson_number, step_index, code, passed, hints_used, created_at FROM attempts WHERE student_id = ? AND lesson_number = ? AND step_index = ? ORDER BY id DESC LIMIT 15', [viewer.id, lessonNumber, stepIndex])
  }
  res.json({ attempts: rows.map((a) => ({
    lessonNumber: a.lesson_number,
    stepIndex: a.step_index,
    code: a.code,
    passed: Boolean(a.passed),
    hintsUsed: a.hints_used,
    createdAt: a.created_at,
  })) })
})

app.get('/api/lessons/:number', async (req, res) => {
  const lesson = await lessonWithOverride(getLesson(req.params.number))
  if (!lesson) return res.status(404).json({ error: 'This lesson is not available in Phase 1.' })
  res.json({
    number: lesson.number,
    title: lesson.title,
    world: lesson.world,
    goal: lesson.goal,
    concept: lesson.concept,
    unlocks: lesson.unlocks,
    steps: lesson.steps.map((s) => ({
      type: s.type,
      title: s.title,
      instruction: s.instruction,
      starterCode: s.starterCode,
      stdin: s.stdin,
      expectedOutput: s.expectedOutput,
      options: s.options,
      correctOption: s.correctOption,
      tests: s.tests,
    })),
  })
})

app.post('/api/lessons/run', async (req, res) => {
  const result = await runPython(JSON.stringify({ code: String(req.body.code || ''), stdin: String(req.body.stdin || ''), tests: [] }))
  res.json({ result })
})

app.post('/api/lessons/check', async (req, res) => {
  const lesson = getLesson(req.body.lessonNumber)
  if (!lesson) return res.status(404).json({ error: 'Lesson not available.' })
  const stepIndex = Number(req.body.stepIndex)
  const step = lesson.steps[stepIndex]
  if (!step) return res.status(400).json({ error: 'Step not found.' })
  const code = String(req.body.code || '')
  const viewer = await currentUser(req)

  const payload = buildRequestPayload({ code, stdin: String(req.body.stdin ?? step.stdin ?? ''), step, includeHidden: true })
  const result = await runPython(payload)
  const passed = !result.error && result.results.length > 0 && result.results.every((r) => r.passed)
  const hintsUsed = Math.max(0, Number(req.body.hintsUsed) || 0)

  if (viewer?.role === 'student') {
    await run(
      `INSERT INTO attempts (student_id, lesson_number, step_index, code, passed, hints_used)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [viewer.id, lesson.number, stepIndex, code, passed ? 1 : 0, hintsUsed]
    )

    let awardedXp = 0
    if (passed) {
      const progress = await get('SELECT * FROM lesson_progress WHERE student_id = ? AND lesson_number = ?', [viewer.id, lesson.number])
      const alreadyCompletedSteps = progress ? progress.completed_steps : 0
      if (stepIndex >= alreadyCompletedSteps) {
        awardedXp = 10
        const completedSteps = Math.max(alreadyCompletedSteps, stepIndex + 1)
        const completed = completedSteps >= lesson.steps.length ? 1 : 0
        const now = new Date().toISOString()
        await run(
          `INSERT INTO lesson_progress (student_id, lesson_number, completed_steps, completed, xp_awarded, updated_at)
           VALUES (?, ?, ?, ?, ?, ?)
           ON CONFLICT(student_id, lesson_number) DO UPDATE SET
             completed_steps = excluded.completed_steps,
             completed = excluded.completed,
             xp_awarded = lesson_progress.xp_awarded + excluded.xp_awarded,
             updated_at = excluded.updated_at`,
          [viewer.id, lesson.number, completedSteps, completed, awardedXp, now]
        )

        const before = await get('SELECT xp, daily_xp, daily_goal, streak FROM users WHERE id = ?', [viewer.id])
        const reachedGoal = before.daily_xp < before.daily_goal && before.daily_xp + awardedXp >= before.daily_goal
        await run(
          `UPDATE users SET xp = xp + ?, daily_xp = daily_xp + ?, streak = streak + ? WHERE id = ?`,
          [awardedXp, awardedXp, reachedGoal ? 1 : 0, viewer.id]
        )
        await syncBadges(viewer.id)
      }
    }
    const user = await get('SELECT * FROM users WHERE id = ?', [viewer.id])
    res.json({ result, passed, awardedXp, user: publicUser(user) })
    return
  }

  // Guest demo: feedback only; scores do not affect mastery or XP.
  res.json({ result, passed, awardedXp: 0, user: viewer ? publicUser(viewer) : null })
})

app.post('/api/lessons/hint', (req, res) => {
  const lesson = getLesson(req.body.lessonNumber)
  const step = lesson?.steps[Number(req.body.stepIndex)]
  if (!step) return res.status(404).json({ error: 'Step not found.' })
  const failedRuns = Math.max(0, Number(req.body.failedRuns) || 0)
  const hintsUsed = Math.max(0, Number(req.body.hintsUsed) || 0)
  // PRD §7: hint 1 on first request; 2 after another failed run; 3 after two more; 4 after three more.
  let allowedLevel = 0
  for (let i = 0; i < HINT_MIN_FAILURES.length; i++) {
    if (failedRuns >= HINT_MIN_FAILURES[i]) allowedLevel = i + 1
  }
  const nextLevel = hintsUsed + 1
  if (nextLevel > allowedLevel) {
    return res.json({ hint: null, nextUnlockAfterRuns: (HINT_MIN_FAILURES[nextLevel - 1] ?? 99) - failedRuns })
  }
  res.json({ level: nextLevel, text: step.hints[nextLevel - 1], maxLevel: step.hints.length })
})

// Reports contain no names, usernames or user IDs (PRD §7).
app.post('/api/hints/report', async (req, res) => {
  const reason = String(req.body.reason || '').trim().slice(0, 500)
  if (!reason) return res.status(400).json({ error: 'Add a short note about what was unclear.' })
  await run(
    'INSERT INTO hint_reports (lesson_number, step_index, hint_level, reason) VALUES (?, ?, ?, ?)',
    [Number(req.body.lessonNumber) || 0, Number(req.body.stepIndex) || 0, Number(req.body.hintLevel) || 0, reason]
  )
  res.status(201).json({ ok: true })
})

// --- Games: shared rules (PRD §8) and Robot Maze (PRD §9.1) ---

async function studentGameContext(req) {
  const viewer = await currentUser(req)
  if (!viewer || viewer.role !== 'student') return { viewer, progressRows: [], completedLessons: new Set() }
  const progressRows = await query('SELECT * FROM game_progress WHERE student_id = ?', [viewer.id])
  const completedRows = await query('SELECT lesson_number FROM lesson_progress WHERE student_id = ? AND completed = 1', [viewer.id])
  const completedLessons = new Set(completedRows.map((r) => r.lesson_number))
  return { viewer, progressRows, completedLessons }
}

app.get('/api/games', async (req, res) => {
  const { viewer, progressRows, completedLessons } = await studentGameContext(req)
  const progressByGame = gameProgressSummary(progressRows)
  const canPlay = (game) => viewer && viewer.role === 'student'
    ? isGameUnlocked(game, { lessonCompleted: (n) => completedLessons.has(n), progressByGame })
    : true

  res.json({
    games: GAMES_PATH_1.map((game) => {
      const summary = progressByGame[game.id] || { completed: 0, stars: 0, bestStars: 0 }
      return {
        ...game,
        unlocked: canPlay(game),
        completed: summary.completed >= game.levels,
        completedLevels: summary.completed,
        stars: summary.stars,
        maxStars: game.levels * 3,
      }
    }),
    comingSoon: GAMES_COMING_SOON,
    progress: progressRows.map((p) => ({
      game: p.game,
      levelNumber: p.level_number,
      stars: p.stars,
      bestLines: p.best_lines,
      bestSteps: p.best_steps,
    })),
    guest: !viewer || viewer.role !== 'student',
  })
})

function registerGameRoutes(gameId, config) {
  app.get(`/api/games/${gameId}`, async (req, res) => {
    const { viewer, progressRows, completedLessons } = await studentGameContext(req)
    const progress = Object.fromEntries(progressRows.filter((p) => p.game === gameId).map((p) => [p.level_number, p]))
    const guest = !viewer || viewer.role !== 'student'
    const ready = guest || config.unlocked({ completedLessons, progressByGame: gameProgressSummary(progressRows) })

    let previousCompleted = true
    const levels = await Promise.all(config.levels.map(async (level) => {
      const row = progress[level.number]
      const unlocked = ready && previousCompleted
      previousCompleted = Boolean(row)
      return {
        number: level.number,
        title: await gameLevelTitle(gameId, level.number, level.title),
        difficulty: level.difficulty,
        mode: level.mode,
        xp: level.xp,
        targetLines: level.targetLines,
        stars: row?.stars || 0,
        bestLines: row?.best_lines ?? null,
        bestSteps: row?.best_steps ?? null,
        unlocked,
        completed: Boolean(row),
      }
    }))
    res.json({ lessonReady: ready, guest, levels })
  })

  app.post(`/api/games/${gameId}/check`, async (req, res) => {
    const level = config.getLevel(req.body.levelNumber)
    if (!level) return res.status(404).json({ error: 'Level not found.' })
    const code = String(req.body.code || '')
    const hintsUsed = Math.max(0, Number(req.body.hintsUsed) || 0)
    const attempts = Math.max(0, Number(req.body.attempts) || 0)
    const values = Array.isArray(req.body.values) ? req.body.values.map((v) => String(v ?? '')) : undefined

    // On Vercel/serverless, server-side Pyodide (worker_threads) is unavailable.
    // Trust the client's browser-run result; on local dev, re-verify server-side.
    let result = null
    let success
    let lineCount
    let stars
    try {
      result = await runPython(config.buildPayload({ code, level, values }))
    } catch {
      result = null
    }
    const serverVerified = Boolean(result && (result.game || (Array.isArray(result.results) && result.results.length)))
    if (!serverVerified && req.body.result && typeof req.body.result === 'object') {
      // Server runner unavailable (e.g. serverless): use the browser's run result.
      result = req.body.result
    }
    if (!result) {
      result = { game: { won: false, reason: config.failureReason, frames: [], final: {} } }
    }
    const game = result.game || { won: false, reason: config.failureReason, frames: [], final: {} }
    success = Boolean(game.won)
    lineCount = game.final?.lines ?? 0
    stars = config.evaluateStars({ success, lineCount, targetLines: level.targetLines, hintsUsed, attempts })
    const { viewer, progressRows, completedLessons } = await studentGameContext(req)

    if (req.body.demo || !viewer || viewer.role !== 'student') {
      // Guest preview: feedback only, no XP or mastery.
      return res.json({ result, success, stars, awardedXp: 0, user: viewer ? publicUser(viewer) : null, guest: true })
    }
    if (!config.unlocked({ completedLessons, progressByGame: gameProgressSummary(progressRows) })) {
      return res.status(403).json({ error: config.lockedMessage })
    }
    const levels = (await query('SELECT level_number FROM game_progress WHERE student_id = ? AND game = ?', [viewer.id, gameId]))
      .map((r) => r.level_number)
    if (level.number > 1 && !levels.includes(level.number - 1)) {
      return res.status(403).json({ error: 'Finish the previous level first.' })
    }

    let awardedXp = 0
    if (success) {
      const previous = await get('SELECT * FROM game_progress WHERE student_id = ? AND game = ? AND level_number = ?', [viewer.id, gameId, level.number])
      if (!previous) {
        awardedXp = level.xp
        await run(
          `INSERT INTO game_progress (student_id, game, level_number, stars, best_lines, best_steps, hints_used)
           VALUES (?, ?, ?, ?, ?, ?, ?)`,
          [viewer.id, gameId, level.number, stars, lineCount, game.final?.steps ?? 0, hintsUsed]
        )
      } else if (stars > previous.stars) {
        awardedXp = (stars - previous.stars) * 10
        await run(
          `UPDATE game_progress SET stars = ?, best_lines = ?, best_steps = ?, hints_used = ?, completed_at = ?
           WHERE student_id = ? AND game = ? AND level_number = ?`,
          [
            Math.max(stars, previous.stars),
            Math.min(lineCount, previous.best_lines ?? lineCount),
            Math.min(game.final?.steps ?? 0, previous.best_steps ?? 0),
            Math.min(hintsUsed, previous.hints_used),
            new Date().toISOString(),
            viewer.id,
            gameId,
            level.number,
          ]
        )
      }
      if (awardedXp > 0) {
        const before = await get('SELECT daily_xp, daily_goal FROM users WHERE id = ?', [viewer.id])
        const reachedGoal = before.daily_xp < before.daily_goal && before.daily_xp + awardedXp >= before.daily_goal
        await run(
          `UPDATE users SET xp = xp + ?, daily_xp = daily_xp + ?, streak = streak + ? WHERE id = ?`,
          [awardedXp, awardedXp, reachedGoal ? 1 : 0, viewer.id]
        )
        await syncBadges(viewer.id)
      }
    }
    const user = await get('SELECT * FROM users WHERE id = ?', [viewer.id])
    res.json({ result, success, stars, awardedXp, user: publicUser(user), guest: false })
  })

  app.post(`/api/games/${gameId}/hint`, (req, res) => {
    const level = config.getLevel(req.body.levelNumber)
    if (!level) return res.status(404).json({ error: 'Level not found.' })
    const failedRuns = Math.max(0, Number(req.body.failedRuns) || 0)
    const hintsUsed = Math.max(0, Number(req.body.hintsUsed) || 0)
    // First hint on request; deeper hints after 1 and 3 failed runs.
    const minFailures = [0, 1, 3]
    let allowedLevel = 0
    for (let i = 0; i < minFailures.length; i++) {
      if (failedRuns >= minFailures[i]) allowedLevel = i + 1
    }
    const nextLevel = hintsUsed + 1
    if (nextLevel > allowedLevel) {
      return res.json({ hint: null, nextUnlockAfterRuns: (minFailures[nextLevel - 1] ?? 99) - failedRuns })
    }
    res.json({ level: nextLevel, text: level.hints[nextLevel - 1], maxLevel: level.hints.length })
  })
}

registerGameRoutes('robot-maze', {
  levels: MAZE_LEVELS,
  getLevel: getMazeLevel,
  buildPayload: buildMazePayload,
  evaluateStars: evaluateMazeStars,
  unlocked: ({ completedLessons }) => completedLessons.has(1),
  lockedMessage: 'Complete Lesson 1 to unlock Robot Maze.',
  failureReason: 'Run your code to guide Yuta to the flag.',
})

registerGameRoutes('farm-bot', {
  levels: FARM_LEVELS,
  getLevel: getFarmLevel,
  buildPayload: buildFarmPayload,
  evaluateStars: evaluateFarmStars,
  unlocked: ({ progressByGame }) => (progressByGame['robot-maze']?.completed || 0) >= 3,
  lockedMessage: 'Finish 3 Robot Maze levels to unlock Farm Bot.',
  failureReason: 'Run your code so every tile matches the target field.',
})

registerGameRoutes('pixel-painter', {
  levels: PIXEL_PAINTER_LEVELS,
  getLevel: getPixelPainterLevel,
  buildPayload: buildPixelPainterPayload,
  evaluateStars: evaluatePixelPainterStars,
  unlocked: ({ completedLessons }) => completedLessons.has(5),
  lockedMessage: 'Complete Lesson 5 to unlock Pixel Painter.',
  failureReason: 'Run your code to paint the target picture.',
})

registerGameRoutes('snake-coder', {
  levels: SNAKE_CODER_LEVELS,
  getLevel: getSnakeCoderLevel,
  buildPayload: buildSnakeCoderPayload,
  evaluateStars: evaluateSnakeCoderStars,
  unlocked: ({ completedLessons }) => completedLessons.has(6),
  lockedMessage: 'Complete Lesson 6 to unlock Snake Coder.',
  failureReason: 'Run your code to guide the snake to the food.',
})

registerGameRoutes('treasure-hunter', {
  levels: TREASURE_HUNTER_LEVELS,
  getLevel: getTreasureHunterLevel,
  buildPayload: buildTreasureHunterPayload,
  evaluateStars: evaluateTreasureHunterStars,
  unlocked: ({ completedLessons }) => completedLessons.has(4),
  lockedMessage: 'Complete Lesson 4 to unlock Treasure Hunter.',
  failureReason: 'Run your code so the hunter finds the treasure on every map.',
})

registerGameRoutes('password-forge', {
  levels: PASSWORD_FORGE_LEVELS,
  getLevel: getPasswordForgeLevel,
  buildPayload: buildPasswordForgePayload,
  evaluateStars: evaluatePasswordForgeStars,
  unlocked: ({ completedLessons }) => completedLessons.has(7),
  lockedMessage: 'Complete Lesson 7 to unlock Password Forge.',
  failureReason: 'Write is_strong(pw) so it returns True only for strong passwords.',
})

registerGameRoutes('inventory-quest', {
  levels: INVENTORY_QUEST_LEVELS,
  getLevel: getInventoryQuestLevel,
  buildPayload: buildInventoryQuestPayload,
  evaluateStars: evaluateInventoryQuestStars,
  unlocked: ({ completedLessons }) => completedLessons.has(8),
  lockedMessage: 'Complete Lesson 8 to unlock Inventory Quest.',
  failureReason: 'Run your code to complete the inventory quest.',
})

// Phase 4D — functions and string validation (PRD §6, §9).
registerGameRoutes('bridge-builder', {
  levels: BRIDGE_BUILDER_LEVELS,
  getLevel: getBridgeBuilderLevel,
  buildPayload: buildBridgeBuilderPayload,
  evaluateStars: evaluateBridgeBuilderStars,
  unlocked: ({ completedLessons }) => completedLessons.has(9),
  lockedMessage: 'Complete Lesson 9 to unlock Bridge Builder.',
  failureReason: 'Call your place_span() function for every gap and cross_island() between gaps.',
})

registerGameRoutes('drone-delivery', {
  levels: DRONE_DELIVERY_LEVELS,
  getLevel: getDroneDeliveryLevel,
  buildPayload: buildDroneDeliveryPayload,
  evaluateStars: evaluateDroneDeliveryStars,
  unlocked: ({ completedLessons }) => completedLessons.has(9),
  lockedMessage: 'Complete Lesson 9 to unlock Drone Delivery.',
  failureReason: 'Call deliver(rooftop, parcel) for every parcel within the battery budget.',
})

// Phase 4A — practice games (PRD §15): Code Jigsaw, Missing Piece, Bug Hunt.
registerGameRoutes('code-jigsaw', {
  levels: CODE_JIGSAW_LEVELS,
  getLevel: getCodeJigsawLevel,
  buildPayload: buildCodeJigsawPayload,
  evaluateStars: evaluateCodeJigsawStars,
  unlocked: ({ completedLessons }) => completedLessons.has(1),
  lockedMessage: 'Complete Lesson 1 to unlock Code Jigsaw.',
  failureReason: 'Arrange the shuffled lines into the right order.',
})

registerGameRoutes('missing-piece', {
  levels: MISSING_PIECE_LEVELS,
  getLevel: getMissingPieceLevel,
  buildPayload: buildMissingPiecePayload,
  evaluateStars: evaluateMissingPieceStars,
  unlocked: ({ completedLessons }) => completedLessons.has(1),
  lockedMessage: 'Complete Lesson 1 to unlock Missing Piece.',
  failureReason: 'Fill every blank so the program is complete.',
})

registerGameRoutes('bug-hunt', {
  levels: BUG_HUNT_LEVELS,
  getLevel: getBugHuntLevel,
  buildPayload: buildBugHuntPayload,
  evaluateStars: evaluateBugHuntStars,
  unlocked: ({ completedLessons }) => completedLessons.has(1),
  lockedMessage: 'Complete Lesson 1 to unlock Bug Hunt.',
  failureReason: 'Run the tests to see which checks still fail.',
})

// Phase 4C — variables, types, conditions and reading code (PRD §6, §9).
registerGameRoutes('variable-vault', {
  levels: VARIABLE_VAULT_LEVELS,
  getLevel: getVariableVaultLevel,
  buildPayload: buildVariableVaultPayload,
  evaluateStars: evaluateVariableVaultStars,
  unlocked: ({ completedLessons }) => completedLessons.has(2),
  lockedMessage: 'Complete Lesson 2 to unlock Variable Vault.',
  failureReason: 'Trace the snippet and enter every final variable value.',
})

registerGameRoutes('output-oracle', {
  levels: OUTPUT_ORACLE_LEVELS,
  getLevel: getOutputOracleLevel,
  buildPayload: buildOutputOraclePayload,
  evaluateStars: evaluateOutputOracleStars,
  unlocked: ({ completedLessons }) => completedLessons.has(2),
  lockedMessage: 'Complete Lesson 2 to unlock Output Oracle.',
  failureReason: 'Predict what each program prints before you check.',
})

registerGameRoutes('type-sorter', {
  levels: TYPE_SORTER_LEVELS,
  getLevel: getTypeSorterLevel,
  buildPayload: buildTypeSorterPayload,
  evaluateStars: evaluateTypeSorterStars,
  unlocked: ({ completedLessons }) => completedLessons.has(3),
  lockedMessage: 'Complete Lesson 3 to unlock Type Sorter.',
  failureReason: 'Sort every value into its correct type bin.',
})

registerGameRoutes('gatekeeper', {
  levels: GATEKEEPER_LEVELS,
  getLevel: getGatekeeperLevel,
  buildPayload: buildGatekeeperPayload,
  evaluateStars: evaluateGatekeeperStars,
  unlocked: ({ completedLessons }) => completedLessons.has(4),
  lockedMessage: 'Complete Lesson 4 to unlock Gatekeeper.',
  failureReason: 'Run your gate rules so every visitor is sorted correctly.',
})

// --- Battle + Quiz Builder (PRD §10) ---

registerBattleRoutes(app)
registerRewardsRoutes(app)
registerDashboardRoutes(app)
registerGalleryRoutes(app)

// --- Student ---

app.get('/api/student/dashboard', requireAuth, requireRole('student'), async (req, res) => {
  const row = await get('SELECT * FROM users WHERE id = ?', [req.user.id])
  const classes = await query(`
    SELECT c.* FROM classes c JOIN class_members cm ON cm.class_id = c.id WHERE cm.student_id = ?
  `, [req.user.id])
  const progress = await query('SELECT * FROM lesson_progress WHERE student_id = ?', [req.user.id])
  const gameProgress = await query('SELECT * FROM game_progress WHERE student_id = ?', [req.user.id])
  let assignments = []
  if (classes.length) {
    assignments = await query(`
      SELECT a.*, c.name AS class_name FROM assignments a JOIN classes c ON c.id = a.class_id
      WHERE a.class_id IN (${classes.map(() => '?').join(', ')}) ORDER BY a.due_date
    `, classes.map((c) => c.id))
  }

  const leaderboard = classes.length
    ? await query(`
        SELECT u.id, u.display_name, u.xp FROM class_members cm
        JOIN users u ON u.id = cm.student_id
        WHERE cm.class_id = ? ORDER BY u.xp DESC LIMIT 10
      `, [classes[0].id])
    : []

  res.json({
    user: publicUser(row),
    classes: classes.map((c) => ({ id: c.id, name: c.name, leaderboardEnabled: Boolean(c.leaderboard_enabled) })),
    progress: progress.map((p) => ({ lessonNumber: p.lesson_number, completedSteps: p.completed_steps, completed: Boolean(p.completed), xpAwarded: p.xp_awarded })),
    gameProgress: gameProgress.map((p) => ({ game: p.game, levelNumber: p.level_number, stars: p.stars, bestLines: p.best_lines, bestSteps: p.best_steps })),
    assignments: assignments.map((a) => ({
      id: a.id,
      className: a.class_name,
      kind: a.kind,
      game: a.kind === 'game' ? a.game || null : null,
      targetNumber: a.target_number,
      label: assignmentLabel(a.kind, a.game, a.target_number),
      dueDate: a.due_date,
    })),
    leaderboard: classes[0]?.leaderboard_enabled ? leaderboard.map((l, i) => ({ rank: i + 1, displayName: l.display_name, xp: l.xp })) : [],
  })
})

// --- Production: serve the built Vite frontend + SPA fallback ---
if (process.env.NODE_ENV === 'production') {
  const path = await import('node:path')
  const { fileURLToPath } = await import('node:url')
  const __filename = fileURLToPath(import.meta.url)
  const __dirname = path.dirname(__filename)
  const distPath = path.resolve(__dirname, '..', 'dist')
  app.use(express.static(distPath))
  // SPA fallback: any non-API route serves index.html so client-side routing works on refresh.
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(path.resolve(distPath, 'index.html'))
  })
}

app.use((err, _req, res, _next) => {
  console.error(err)
  res.status(500).json({ error: 'Something went wrong on the server.' })
})

// Only listen when run directly (not imported by Vercel serverless).
if (process.env.VERCEL !== '1') {
  app.listen(PORT, () => console.log(`IDEArena API listening on port ${PORT} (${process.env.NODE_ENV || 'development'})`))
}

export { app }

