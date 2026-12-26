/**
 * Teacher dashboard data (PRD §11): class overview, concept mastery heatmap,
 * common errors / hardest tasks / most missed battle questions, alerts,
 * student detail and assignments with due dates.
 */
import { query, get, run } from './db.js'
import { requireAuth, requireRole } from './auth.js'
import { LESSONS } from '../shared/lessons.js'
import { GAMES_PATH_1 } from '../shared/games.js'
import { BADGES, GAME_CONCEPTS, gameMastery, lessonMastery } from '../shared/rewards.js'
import { notifyClassStudents, syncBadges } from './rewards.js'

const DAY_MS = 86400_000

function sqlDateTime(ms) {
  return new Date(ms).toISOString().replace('T', ' ').slice(0, 19)
}

async function ownedClass(user, classId) {
  const row = await get('SELECT * FROM classes WHERE id = ?', [Number(classId)])
  if (!row) return null
  if (user.role !== 'admin' && row.teacher_id !== user.id) return null
  return row
}

export function assignmentLabel(kind, game, targetNumber) {
  if (kind === 'lesson') {
    const lesson = LESSONS.find((l) => l.number === targetNumber)
    return lesson ? `Lesson ${lesson.number} · ${lesson.title}` : `Lesson ${targetNumber}`
  }
  const meta = GAMES_PATH_1.find((g) => g.id === game)
  return `${meta ? meta.title : 'Game'} · Level ${targetNumber}`
}

function assignmentPayload(row) {
  return {
    id: row.id,
    classId: row.class_id,
    kind: row.kind,
    game: row.kind === 'game' ? row.game || null : null,
    targetNumber: row.target_number,
    label: assignmentLabel(row.kind, row.game, row.target_number),
    dueDate: row.due_date || null,
    createdAt: row.created_at,
  }
}

async function classAlerts(classId) {
  const cutoff = new Date(Date.now() - 7 * DAY_MS).toISOString().replace('T', ' ').slice(0, 19)
  const rows = await query(`
    SELECT u.id, u.display_name, u.username, cm.joined_at,
      (SELECT COUNT(*) FROM attempts a WHERE a.student_id = u.id AND a.passed = 0 AND a.created_at > ?) AS recent_failures,
      (SELECT MAX(a.created_at) FROM attempts a WHERE a.student_id = u.id) AS last_attempt,
      (SELECT MAX(g.completed_at) FROM game_progress g WHERE g.student_id = u.id) AS last_game,
      (SELECT MAX(b.ended_at) FROM battle_players p JOIN battles b ON b.id = p.battle_id WHERE p.user_id = u.id AND p.removed = 0 AND b.ended_at IS NOT NULL) AS last_battle
    FROM users u JOIN class_members cm ON cm.student_id = u.id
    WHERE cm.class_id = ? AND u.role = 'student'
  `, [cutoff, classId])

  const alerts = []
  for (const row of rows) {
    const battleIso = row.last_battle ? new Date(row.last_battle).toISOString().replace('T', ' ').slice(0, 19) : null
    const candidates = [row.last_attempt, row.last_game, battleIso].filter(Boolean).sort()
    const lastActivity = candidates.length ? candidates[candidates.length - 1] : null
    if (row.recent_failures >= 3) {
      alerts.push({
        studentId: row.id,
        displayName: row.display_name,
        recentFailures: row.recent_failures,
        lastActivity,
        reason: `Repeated failures — ${row.recent_failures} failed attempts in the last 7 days`,
      })
    } else if ((lastActivity && lastActivity < cutoff) || (!lastActivity && row.joined_at < cutoff)) {
      alerts.push({
        studentId: row.id,
        displayName: row.display_name,
        recentFailures: row.recent_failures,
        lastActivity,
        reason: lastActivity ? 'Inactive for a week' : 'No activity since joining',
      })
    }
  }
  return alerts
}

async function buildClassOverview(klass) {
  const students = await query(`
    SELECT u.id, u.username, u.display_name, u.xp, u.streak, cm.joined_at
    FROM class_members cm JOIN users u ON u.id = cm.student_id
    WHERE cm.class_id = ? AND u.role = 'student'
    ORDER BY u.display_name
  `, [klass.id])
  const studentIds = students.map((s) => s.id)

  let progress = []
  let attempts = []
  let gameRows = []
  let battleRows = []

  if (studentIds.length) {
    const placeholders = studentIds.map(() => '?').join(',')
    progress = await query(`SELECT * FROM lesson_progress WHERE student_id IN (${placeholders})`, studentIds)
    attempts = await query(`
      SELECT student_id, lesson_number, step_index, passed, hints_used, created_at
      FROM attempts WHERE student_id IN (${placeholders})
    `, studentIds)
    gameRows = await query(`SELECT * FROM game_progress WHERE student_id IN (${placeholders})`, studentIds)
    battleRows = await query(`
      SELECT p.user_id, MAX(b.ended_at) AS last_battle
      FROM battle_players p JOIN battles b ON b.id = p.battle_id
      WHERE p.user_id IN (${placeholders}) AND p.removed = 0 AND b.ended_at IS NOT NULL
      GROUP BY p.user_id
    `, studentIds)
  }

  const progressByStudent = groupBy(progress, (p) => p.student_id)
  const attemptsByStudent = groupBy(attempts, (a) => a.student_id)
  const gamesByStudent = groupBy(gameRows, (g) => g.student_id)
  const battleByStudent = new Map(battleRows.map((b) => [b.user_id, b.last_battle]))
  const cutoffIso = sqlDateTime(Date.now() - 7 * DAY_MS)

  // Concepts: available lessons + playable games.
  const concepts = [
    ...LESSONS.map((l) => ({ key: `lesson:${l.number}`, kind: 'lesson', number: l.number, label: `L${l.number} · ${l.title}`, short: `Lesson ${l.number}`, icon: 'menu_book' })),
    ...GAME_CONCEPTS.map((g) => ({ key: `game:${g.id}`, kind: 'game', game: g.id, label: g.label, short: g.concept, icon: g.icon })),
  ]

  const rows = students.map((s) => {
    const mine = progressByStudent.get(s.id) || []
    const myAttempts = attemptsByStudent.get(s.id) || []
    const myGames = gamesByStudent.get(s.id) || []
    const cells = {}
    let masterySum = 0
    let lessonsCompleted = 0

    for (const lesson of LESSONS) {
      const p = mine.find((row) => row.lesson_number === lesson.number)
      const la = myAttempts.filter((a) => a.lesson_number === lesson.number)
      const mastery = lessonMastery({
        stepsDone: p?.completed_steps || 0,
        stepsTotal: lesson.steps.length,
        completed: Boolean(p?.completed),
        attemptsPassed: la.filter((a) => a.passed).length,
        attemptsTotal: la.length,
      })
      if (p?.completed) lessonsCompleted++
      cells[`lesson:${lesson.number}`] = mastery
      masterySum += mastery
    }
    for (const g of GAME_CONCEPTS) {
      const meta = GAMES_PATH_1.find((x) => x.id === g.id)
      const mastery = gameMastery(myGames.filter((row) => row.game === g.id), meta?.levels || 10)
      cells[`game:${g.id}`] = mastery
      masterySum += mastery
    }

    const lastAttempt = myAttempts.reduce((max, a) => (!max || a.created_at > max ? a.created_at : max), null)
    const lastGame = myGames.reduce((max, g) => (!max || g.completed_at > max ? g.completed_at : max), null)
    const lastBattle = battleByStudent.get(s.id) || null
    const battleIso = lastBattle ? new Date(lastBattle).toISOString().replace('T', ' ').slice(0, 19) : null
    const dates = [lastAttempt, lastGame, battleIso].filter(Boolean).sort()
    const lastActivity = dates.length ? dates[dates.length - 1] : null
    const active = Boolean(lastActivity && lastActivity >= cutoffIso)

    return {
      id: s.id,
      username: s.username,
      displayName: s.display_name,
      xp: s.xp,
      level: 1 + Math.floor((s.xp || 0) / 300),
      streak: s.streak,
      stepsDone: mine.reduce((sum, p) => sum + (p.completed_steps || 0), 0),
      lessonsCompleted,
      mastery: Math.round(masterySum / concepts.length),
      hintsUsed: myAttempts.reduce((sum, a) => sum + (a.hints_used || 0), 0),
      attempts: myAttempts.length,
      lastActivity,
      active,
      cells,
    }
  })

  const total = rows.length
  const activeStudents = rows.filter((r) => r.active).length
  const completionPct = total ? Math.round((rows.reduce((sum, r) => sum + r.lessonsCompleted / LESSONS.length, 0) / total) * 100) : 0
  const averageMastery = total ? Math.round(rows.reduce((sum, r) => sum + r.mastery, 0) / total) : 0
  const averageStars = total ? Math.round((gameRows.reduce((sum, g) => sum + (g.stars || 0), 0) / total) * 10) / 10 : 0

  // Common errors / hardest tasks from all attempts in this class.
  const errorMap = new Map()
  for (const a of attempts) {
    const key = `${a.lesson_number}:${a.step_index}`
    const entry = errorMap.get(key) || { lessonNumber: a.lesson_number, stepIndex: a.step_index, failures: 0, passes: 0, students: new Set() }
    if (a.passed) entry.passes++
    else {
      entry.failures++
      entry.students.add(a.student_id)
    }
    errorMap.set(key, entry)
  }
  const commonErrors = [...errorMap.values()]
    .filter((e) => e.failures > 0)
    .map((e) => {
      const lesson = LESSONS.find((l) => l.number === e.lessonNumber)
      const step = lesson?.steps?.[e.stepIndex]
      const totalTries = e.failures + e.passes
      return {
        lessonNumber: e.lessonNumber,
        lessonTitle: lesson ? lesson.title : `Lesson ${e.lessonNumber}`,
        stepIndex: e.stepIndex,
        stepTitle: step?.title || `Step ${e.stepIndex + 1}`,
        failures: e.failures,
        students: e.students.size,
        failRate: totalTries ? Math.round((e.failures / totalTries) * 100) : 0,
      }
    })
    .sort((a, b) => b.failures - a.failures || b.students - a.students)
    .slice(0, 6)

  // Most missed battle questions across this teacher's ended battles.
  const endedBattles = await query(`
    SELECT * FROM battles WHERE teacher_id = ? AND status = 'ended' ORDER BY ended_at DESC LIMIT 25
  `, [klass.teacher_id])
  const missed = []
  for (const battle of endedBattles) {
    let questions = []
    try {
      questions = JSON.parse(battle.questions)
    } catch {
      questions = []
    }
    const answerRows = await query(`
      SELECT a.question_index, COUNT(*) AS answered, COALESCE(SUM(a.correct), 0) AS correct
      FROM battle_answers a JOIN battle_players p ON p.id = a.player_id
      WHERE a.battle_id = ? AND p.removed = 0
      GROUP BY a.question_index
    `, [battle.id])
    for (const row of answerRows) {
      const q = questions[row.question_index]
      if (!q || !row.answered) continue
      missed.push({
        battleId: battle.id,
        battleTitle: battle.title,
        questionNumber: row.question_index + 1,
        prompt: q.prompt,
        type: q.type,
        answered: row.answered,
        correct: row.correct,
        correctRate: Math.round((row.correct / row.answered) * 100),
      })
    }
  }
  const mostMissed = missed
    .sort((a, b) => a.correctRate - b.correctRate || b.answered - a.answered)
    .slice(0, 6)

  const assignments = (await query('SELECT * FROM assignments WHERE class_id = ? ORDER BY (due_date IS NULL), due_date, id DESC', [klass.id]))
    .map(assignmentPayload)

  const battles = (await query(`
    SELECT b.id, b.title, b.status, b.created_at, b.started_at, b.ended_at, b.questions,
      (SELECT COUNT(*) FROM battle_players p WHERE p.battle_id = b.id AND p.removed = 0) AS player_count
    FROM battles b WHERE b.teacher_id = ? ORDER BY b.created_at DESC LIMIT 8
  `, [klass.teacher_id])).map((b) => ({
    id: b.id,
    title: b.title,
    status: b.status,
    playerCount: b.player_count,
    questionCount: (() => {
      try {
        return JSON.parse(b.questions).length
      } catch {
        return 0
      }
    })(),
    createdAt: b.created_at,
    endedAt: b.ended_at,
  }))

  return {
    class: { id: klass.id, name: klass.name, joinCode: klass.join_code, leaderboardEnabled: Boolean(klass.leaderboard_enabled) },
    summary: {
      totalStudents: total,
      activeStudents,
      completionPct,
      averageMastery,
      averageStars,
      lessonsAvailable: LESSONS.length,
      strugglingStudents: commonErrors.length ? new Set(commonErrors.flatMap((e) => [...errorMap.get(`${e.lessonNumber}:${e.stepIndex}`).students])).size : 0,
    },
    alerts: await classAlerts(klass.id),
    concepts,
    rows,
    commonErrors,
    mostMissed,
    assignments,
    battles,
  }
}

function groupBy(list, keyFn) {
  const map = new Map()
  for (const item of list) {
    const key = keyFn(item)
    const arr = map.get(key) || []
    arr.push(item)
    map.set(key, arr)
  }
  return map
}

export function registerDashboardRoutes(app) {
  const teacherOnly = [requireAuth, requireRole('teacher', 'admin')]

  app.get('/api/teacher/classes/:id/overview', ...teacherOnly, async (req, res) => {
    const klass = await ownedClass(req.user, req.params.id)
    if (!klass) return res.status(404).json({ error: 'Class not found.' })
    res.json(await buildClassOverview(klass))
  })

  app.post('/api/teacher/classes/:id/assignments', ...teacherOnly, async (req, res) => {
    const klass = await ownedClass(req.user, req.params.id)
    if (!klass) return res.status(404).json({ error: 'Class not found.' })
    const kind = String(req.body?.kind || '')
    const targetNumber = Number(req.body?.targetNumber)
    const game = kind === 'game' ? String(req.body?.game || '') : null
    const dueRaw = String(req.body?.dueDate || '').trim()
    let dueDate = null

    if (!['lesson', 'game'].includes(kind)) return res.status(400).json({ error: 'Choose a lesson or a game assignment.' })
    if (!Number.isInteger(targetNumber) || targetNumber < 1) return res.status(400).json({ error: 'Choose what to assign.' })
    if (kind === 'lesson' && !LESSONS.some((l) => l.number === targetNumber)) {
      return res.status(400).json({ error: `Lessons 1–${LESSONS.length} are available right now.` })
    }
    if (kind === 'game') {
      const meta = GAMES_PATH_1.find((g) => g.id === game)
      if (!meta) return res.status(400).json({ error: 'Choose Robot Maze or Farm Bot.' })
      if (targetNumber > meta.levels) return res.status(400).json({ error: `${meta.title} has levels 1–${meta.levels}.` })
    }
    if (dueRaw) {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(dueRaw)) return res.status(400).json({ error: 'Use a due date like 2026-01-15.' })
      const today = new Date()
      const todayStr = `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`
      if (dueRaw < todayStr) return res.status(400).json({ error: 'The due date cannot be in the past.' })
      dueDate = dueRaw
    }

    const duplicate = await get(`
      SELECT id FROM assignments WHERE class_id = ? AND kind = ? AND target_number = ? AND COALESCE(game, '') = COALESCE(?, '') AND COALESCE(due_date, '') = COALESCE(?, '')
    `, [klass.id, kind, targetNumber, game, dueDate])
    if (duplicate) return res.status(409).json({ error: 'That assignment is already on the list.' })

    const info = await run('INSERT INTO assignments (class_id, kind, game, target_number, due_date) VALUES (?, ?, ?, ?, ?) RETURNING id', [klass.id, kind, game, targetNumber, dueDate])
    const row = await get('SELECT * FROM assignments WHERE id = ?', [info.lastInsertRowid])
    const label = assignmentLabel(kind, game, targetNumber)
    await notifyClassStudents(klass.id, 'assignment', `New assignment for ${klass.name}: ${label}${dueDate ? ` — due ${dueDate}` : ''}`)
    res.status(201).json({ assignment: assignmentPayload(row) })
  })

  app.delete('/api/teacher/assignments/:id', ...teacherOnly, async (req, res) => {
    const row = await get('SELECT * FROM assignments WHERE id = ?', [Number(req.params.id)])
    if (!row) return res.status(404).json({ error: 'Assignment not found.' })
    const klass = await ownedClass(req.user, row.class_id)
    if (!klass) return res.status(404).json({ error: 'Assignment not found.' })
    await run('DELETE FROM assignments WHERE id = ?', [row.id])
    res.json({ ok: true })
  })

  // --- Student detail (progress, attempts, hints used, games, badges) ---

  app.get('/api/teacher/students/:id/detail', ...teacherOnly, async (req, res) => {
    const student = await get('SELECT * FROM users WHERE id = ? AND role = ?', [Number(req.params.id), 'student'])
    if (!student) return res.status(404).json({ error: 'Student not found.' })
    const shared = await get(`
      SELECT c.id FROM classes c JOIN class_members cm ON cm.class_id = c.id
      WHERE cm.student_id = ? AND (c.teacher_id = ? OR ? = 1) LIMIT 1
    `, [student.id, req.user.id, req.user.role === 'admin' ? 1 : 0])
    if (!shared) return res.status(404).json({ error: 'Student is not in your classes.' })

    await syncBadges(student.id)
    const progress = await query('SELECT * FROM lesson_progress WHERE student_id = ?', [student.id])
    const attempts = await query('SELECT * FROM attempts WHERE student_id = ? ORDER BY id DESC LIMIT 40', [student.id])
    const gameRows = await query('SELECT * FROM game_progress WHERE student_id = ? ORDER BY completed_at DESC', [student.id])
    const earned = (await query('SELECT badge_id, earned_at FROM user_badges WHERE user_id = ?', [student.id])).map((b) => b.badge_id)

    const mastery = LESSONS.map((lesson) => {
      const p = progress.find((row) => row.lesson_number === lesson.number)
      const la = attempts.filter((a) => a.lesson_number === lesson.number)
      return {
        lessonNumber: lesson.number,
        title: lesson.title,
        stepsDone: p?.completed_steps || 0,
        stepsTotal: lesson.steps.length,
        completed: Boolean(p?.completed),
        attempts: la.length,
        passed: la.filter((a) => a.passed).length,
        hintsUsed: la.reduce((sum, a) => sum + (a.hints_used || 0), 0),
        mastery: lessonMastery({
          stepsDone: p?.completed_steps || 0,
          stepsTotal: lesson.steps.length,
          completed: Boolean(p?.completed),
          attemptsPassed: la.filter((a) => a.passed).length,
          attemptsTotal: la.length,
        }),
      }
    })

    const totals = attempts.reduce((acc, a) => ({
      attempts: acc.attempts + 1,
      passed: acc.passed + (a.passed ? 1 : 0),
      hints: acc.hints + (a.hints_used || 0),
    }), { attempts: 0, passed: 0, hints: 0 })

    res.json({
      student: {
        id: student.id,
        username: student.username,
        displayName: student.display_name,
        xp: student.xp,
        level: 1 + Math.floor((student.xp || 0) / 300),
        streak: student.streak,
      },
      mastery,
      totals,
      attempts: attempts.map((a) => ({
        lessonNumber: a.lesson_number,
        lessonTitle: LESSONS.find((l) => l.number === a.lesson_number)?.title || `Lesson ${a.lesson_number}`,
        stepIndex: a.step_index,
        passed: Boolean(a.passed),
        hintsUsed: a.hints_used,
        createdAt: a.created_at,
      })),
      games: gameRows.map((g) => ({
        game: g.game,
        gameTitle: GAMES_PATH_1.find((x) => x.id === g.game)?.title || g.game,
        levelNumber: g.level_number,
        stars: g.stars,
        hintsUsed: g.hints_used,
        completedAt: g.completed_at,
      })),
      badges: BADGES.map((b) => ({ id: b.id, name: b.name, icon: b.icon, tone: b.tone, earned: earned.includes(b.id) })),
    })
  })
}
