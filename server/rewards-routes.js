/**
 * Common screens API (PRD §5, §12, §13):
 * profile (avatar, badges, concept mastery, history), settings + password,
 * notifications, problem reports and admin review of reported hints/nicknames.
 */
import { get, query, run } from './db.js'
import { hashPassword, requireAuth, requireRole, verifyPassword } from './auth.js'
import { LESSONS } from '../shared/lessons.js'
import { MAZE_LEVELS } from '../shared/maze.js'
import { FARM_LEVELS } from '../shared/farm.js'
import { GAMES_PATH_1 } from '../shared/games.js'
import {
  clearOverride,
  gameIndex,
  gameLevelTitle,
  gameOverride,
  lessonOverride,
  lessonWithOverride,
  saveOverride,
} from './content.js'
import {
  BADGES,
  GAME_CONCEPTS,
  YUTA_OUTFITS,
  gameMastery,
  isOutfitUnlocked,
  lessonMastery,
  levelFromXp,
  levelProgress,
} from '../shared/rewards.js'
import { earnedBadges, readSettings, syncBadges, writeSettings } from './rewards.js'

const REPORT_CATEGORIES = ['hint', 'nickname', 'bug', 'other']
const PHASE_1_LESSONS = LESSONS.map((lesson) => lesson.number)

function lessonTitle(number) {
  return LESSONS.find((lesson) => lesson.number === number)?.title || `Lesson ${number}`
}

async function buildHistory(userId) {
  const items = []

  // Recent lesson attempts (passed or failed) — newest first.
  const attempts = await query(`
    SELECT lesson_number, step_index, passed, hints_used, created_at
    FROM attempts WHERE student_id = ? ORDER BY id DESC LIMIT 12
  `, [userId])
  for (const a of attempts) {
    const lesson = LESSONS.find((l) => l.number === a.lesson_number)
    const step = lesson?.steps?.[a.step_index]
    items.push({
      kind: 'lesson',
      icon: a.passed ? 'task_alt' : 'replay',
      tone: a.passed ? 'mint' : 'coral',
      title: `${a.passed ? 'Passed' : 'Tried'}: ${lesson ? lesson.title : `Lesson ${a.lesson_number}`}`,
      detail: `${step ? `Step ${a.step_index + 1} · ${step.title}` : `Step ${a.step_index + 1}`}${a.hints_used ? ` · ${a.hints_used} hint${a.hints_used === 1 ? '' : 's'} used` : ' · no hints'}`,
      at: a.created_at,
    })
  }

  // Game levels cleared.
  const gameRows = await query(`
    SELECT game, level_number, stars, completed_at FROM game_progress WHERE student_id = ? ORDER BY completed_at DESC LIMIT 12
  `, [userId])
  for (const g of gameRows) {
    const meta = GAMES_PATH_1.find((game) => game.id === g.game)
    items.push({
      kind: 'game',
      icon: g.stars >= 3 ? 'stars' : 'sports_esports',
      tone: g.stars >= 3 ? 'yellow' : 'violet',
      title: `${meta ? meta.title : g.game} · Level ${g.level_number}`,
      detail: `Cleared with ${g.stars} / 3 star${g.stars === 1 ? '' : 's'}`,
      at: String(g.completed_at || '').replace(' ', 'T'),
    })
  }

  // Battles: final score, rank and +XP for signed-in students.
  const battles = await query(`
    SELECT b.id, b.title, b.status, b.ended_at, b.questions, p.id AS player_id, p.score, p.correct_count, p.removed, p.xp_awarded, p.joined_at
    FROM battle_players p JOIN battles b ON b.id = p.battle_id
    WHERE p.user_id = ? AND p.removed = 0 AND b.status = 'ended'
    ORDER BY b.ended_at DESC LIMIT 10
  `, [userId])
  for (const row of battles) {
    const players = await query('SELECT id, score, correct_count, joined_at FROM battle_players WHERE battle_id = ? AND removed = 0', [row.id])
    const sorted = [...players].sort((a, b) => (b.score - a.score) || (b.correct_count - a.correct_count) || (a.joined_at - b.joined_at) || (a.id - b.id))
    const rank = sorted.findIndex((p) => p.id === row.player_id) + 1 || null
    const totalQ = (() => {
      try {
        return JSON.parse(row.questions).length
      } catch {
        return 0
      }
    })()
    items.push({
      kind: 'battle',
      icon: rank === 1 ? 'emoji_events' : 'swords',
      tone: rank === 1 ? 'yellow' : 'violet',
      title: `Battle: ${row.title}`,
      detail: `Rank #${rank || '—'} of ${players.length} · ${row.correct_count} / ${totalQ} correct · ${row.score.toLocaleString('en-US')} pts${row.xp_awarded ? ` · +${row.xp_awarded} XP` : ''}`,
      at: row.ended_at ? new Date(row.ended_at).toISOString() : null,
    })
  }

  // Badges earned.
  const badges = await query('SELECT badge_id, earned_at FROM user_badges WHERE user_id = ? ORDER BY earned_at DESC', [userId])
  for (const b of badges) {
    const meta = BADGES.find((badge) => badge.id === b.badge_id)
    if (!meta) continue
    items.push({
      kind: 'badge',
      icon: meta.icon,
      tone: meta.tone,
      title: `Badge earned: ${meta.name}`,
      detail: meta.description,
      at: b.earned_at,
    })
  }

  return items
    .filter((item) => item.at)
    .sort((a, b) => String(b.at).localeCompare(String(a.at)))
    .slice(0, 20)
}

async function buildProfile(row) {
  await syncBadges(row.id)
  const xp = row.xp || 0
  const level = levelFromXp(xp)

  const progress = await query('SELECT * FROM lesson_progress WHERE student_id = ?', [row.id])
  const progressByLesson = new Map(progress.map((p) => [p.lesson_number, p]))

  const attemptStats = await query(`
    SELECT lesson_number, COUNT(*) AS total, SUM(passed) AS passed, SUM(hints_used) AS hints
    FROM attempts WHERE student_id = ? GROUP BY lesson_number
  `, [row.id])
  const attemptByLesson = new Map(attemptStats.map((a) => [a.lesson_number, a]))

  const mastery = LESSONS.map((lesson) => {
    const p = progressByLesson.get(lesson.number)
    const a = attemptByLesson.get(lesson.number)
    const stepsDone = p?.completed_steps || 0
    const stepsTotal = lesson.steps.length
    const completed = Boolean(p?.completed)
    return {
      lessonNumber: lesson.number,
      title: lesson.title,
      world: lesson.world,
      stepsDone,
      stepsTotal,
      completed,
      attempts: a?.total || 0,
      mastery: lessonMastery({
        stepsDone,
        stepsTotal,
        completed,
        attemptsPassed: a?.passed || 0,
        attemptsTotal: a?.total || 0,
      }),
    }
  })

  const gameRows = await query('SELECT * FROM game_progress WHERE student_id = ?', [row.id])
  const games = GAME_CONCEPTS.map((concept) => {
    const rows = gameRows.filter((g) => g.game === concept.id)
    const meta = GAMES_PATH_1.find((g) => g.id === concept.id)
    return {
      game: concept.id,
      label: concept.label,
      concept: concept.concept,
      icon: concept.icon,
      levelsCleared: rows.length,
      stars: rows.reduce((sum, g) => sum + g.stars, 0),
      maxStars: (meta?.levels || 10) * 3,
      mastery: gameMastery(rows, meta?.levels || 10),
    }
  })

  const badges = await earnedBadges(row.id)
  const hintsUsed = attemptStats.reduce((sum, a) => sum + (a.hints || 0), 0)
  const attemptsTotal = attemptStats.reduce((sum, a) => sum + (a.total || 0), 0)
  const battlesPlayed = (await get(`
    SELECT COUNT(*) AS n FROM battle_players p JOIN battles b ON b.id = p.battle_id
    WHERE p.user_id = ? AND p.removed = 0 AND b.status = 'ended'
  `, [row.id])).n

  const history = await buildHistory(row.id)

  return {
    user: { ...row, level },
    level: levelProgress(xp),
    badgeCatalog: BADGES,
    badges,
    stats: {
      lessonsCompleted: mastery.filter((m) => m.completed).length,
      lessonsAvailable: LESSONS.length,
      stepsDone: mastery.reduce((sum, m) => sum + m.stepsDone, 0),
      stepsTotal: mastery.reduce((sum, m) => sum + m.stepsTotal, 0),
      hintsUsed,
      attempts: attemptsTotal,
      gamesCleared: games.reduce((sum, g) => sum + g.levelsCleared, 0),
      gameStars: games.reduce((sum, g) => sum + g.stars, 0),
      battlesPlayed,
      badgesEarned: badges.filter((b) => b.earned).length,
      streak: row.streak || 0,
    },
    mastery,
    games,
    history,
    outfits: YUTA_OUTFITS.map((outfit) => ({ ...outfit, unlocked: isOutfitUnlocked(outfit, level) })),
    settings: await readSettings(row),
  }
}

export function registerRewardsRoutes(app) {
  const signedIn = [requireAuth]

  app.get('/api/me/settings', ...signedIn, async (req, res) => {
    res.json({ settings: await readSettings(req.user) })
  })

  app.patch('/api/me/settings', ...signedIn, async (req, res) => {
    const result = await writeSettings(req.user, req.body || {})
    if (result.error) return res.status(400).json({ error: result.error })
    res.json({ settings: result.settings })
  })

  app.post('/api/me/password', ...signedIn, async (req, res) => {
    const current = String(req.body?.currentPassword || '')
    const next = String(req.body?.newPassword || '')
    const row = await get('SELECT * FROM users WHERE id = ?', [req.user.id])
    if (!row || !verifyPassword(current, row.password_hash)) {
      return res.status(400).json({ error: 'Your current password is not correct.' })
    }
    const minLength = row.role === 'student' ? 6 : 8
    if (next.length < minLength) return res.status(400).json({ error: `New password must be at least ${minLength} characters.` })
    if (next === current) return res.status(400).json({ error: 'Choose a password that is different from your current one.' })
    await run('UPDATE users SET password_hash = ? WHERE id = ?', [hashPassword(next), row.id])
    res.json({ ok: true })
  })

  app.get('/api/me/profile', ...signedIn, async (req, res) => {
    const row = await get('SELECT * FROM users WHERE id = ?', [req.user.id])
    res.json(await buildProfile(row))
  })

  // --- Notifications ---

  app.get('/api/notifications', ...signedIn, async (req, res) => {
    const rows = await query('SELECT id, kind, message, read, created_at FROM notifications WHERE user_id = ? ORDER BY id DESC LIMIT 40', [req.user.id])
    const unread = (await get('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read = 0', [req.user.id])).n
    res.json({
      notifications: rows.map((n) => ({ id: n.id, kind: n.kind, message: n.message, read: Boolean(n.read), createdAt: n.created_at })),
      unread,
    })
  })

  app.post('/api/notifications/read', ...signedIn, async (req, res) => {
    const id = req.body?.id === undefined ? null : Number(req.body.id)
    if (id) {
      await run('UPDATE notifications SET read = 1 WHERE id = ? AND user_id = ?', [id, req.user.id])
    } else {
      await run('UPDATE notifications SET read = 1 WHERE user_id = ? AND read = 0', [req.user.id])
    }
    const unread = (await get('SELECT COUNT(*) AS n FROM notifications WHERE user_id = ? AND read = 0', [req.user.id])).n
    res.json({ ok: true, unread })
  })

  // --- Problem reports (Help screen + battle nickname reports); no names or usernames are stored ---

  app.post('/api/reports', async (req, res) => {
    const category = String(req.body?.category || 'other')
    const message = String(req.body?.message || '').trim().slice(0, 500)
    const page = String(req.body?.page || '').trim().slice(0, 120)
    if (!REPORT_CATEGORIES.includes(category)) return res.status(400).json({ error: 'Choose what you are reporting.' })
    if (message.length < 3) return res.status(400).json({ error: 'Add a short note so your teacher or admin can help.' })
    const viewer = req.user || null
    await run(
      'INSERT INTO problem_reports (user_id, category, message, page) VALUES (?, ?, ?, ?)',
      [viewer?.id || null, category, message, page]
    )
    res.status(201).json({ ok: true, message: 'Thanks — your report was sent for review.' })
  })

  const adminOnly = [requireAuth, requireRole('admin')]

  app.get('/api/admin/reports', ...adminOnly, async (_req, res) => {
    const hints = (await query('SELECT * FROM hint_reports ORDER BY id DESC LIMIT 60')).map((row) => {
      const lesson = LESSONS.find((l) => l.number === row.lesson_number)
      const step = lesson?.steps?.[row.step_index]
      return {
        id: row.id,
        kind: 'hint',
        lessonNumber: row.lesson_number,
        lessonTitle: lesson ? lesson.title : `Lesson ${row.lesson_number}`,
        stepIndex: row.step_index,
        stepTitle: step?.title || `Step ${row.step_index + 1}`,
        hintLevel: row.hint_level,
        reason: row.reason,
        createdAt: row.created_at,
      }
    })
    const problems = (await query(`
      SELECT p.id, p.category, p.message, p.page, p.created_at, u.role AS reporter_role
      FROM problem_reports p LEFT JOIN users u ON u.id = p.user_id
      ORDER BY p.id DESC LIMIT 60
    `)).map((row) => ({
      id: row.id,
      kind: 'problem',
      category: row.category,
      message: row.message,
      page: row.page,
      reporterRole: row.reporter_role || 'guest',
      createdAt: row.created_at,
    }))
    res.json({ hints, problems })
  })

  app.delete('/api/admin/reports/hints/:id', ...adminOnly, async (req, res) => {
    const info = await run('DELETE FROM hint_reports WHERE id = ?', [Number(req.params.id)])
    if (!info.changes) return res.status(404).json({ error: 'Report not found.' })
    res.json({ ok: true })
  })

  app.delete('/api/admin/reports/problems/:id', ...adminOnly, async (req, res) => {
    const info = await run('DELETE FROM problem_reports WHERE id = ?', [Number(req.params.id)])
    if (!info.changes) return res.status(404).json({ error: 'Report not found.' })
    res.json({ ok: true })
  })

  // Admin content overview + published edits (PRD §12). Lessons and game levels are
  // code-defined; admins can revise the text students read, preview it, then publish.
  function gameLevelsFor(game) {
    return game === 'robot-maze' ? MAZE_LEVELS : FARM_LEVELS
  }

  async function lessonContent(original) {
    const merged = await lessonWithOverride(original)
    return {
      number: merged.number,
      title: merged.title,
      world: merged.world,
      goal: merged.goal,
      unlocks: merged.unlocks || [],
      stepCount: merged.steps.length,
      overridden: Boolean(lessonOverride(merged.number)),
      steps: merged.steps.map((step, index) => ({
        index,
        type: step.type,
        title: step.title,
        instruction: step.instruction,
        defaultTitle: original.steps[index].title,
        defaultInstruction: original.steps[index].instruction,
      })),
    }
  }

  async function gameContent(meta) {
    const levels = gameLevelsFor(meta.id)
    return {
      id: meta.id,
      title: meta.title,
      concept: meta.concept,
      color: meta.tone || null,
      levels: meta.levels,
      unlockLesson: meta.unlockLesson || null,
      route: meta.route,
      levelList: await Promise.all(levels.map(async (level) => ({
        number: level.number,
        title: await gameLevelTitle(meta.id, level.number, level.title),
        defaultTitle: level.title,
        difficulty: level.difficulty || null,
        mode: level.mode || null,
        xp: level.xp,
      }))),
    }
  }

  app.get('/api/admin/content', ...adminOnly, async (_req, res) => {
    const quizzes = await query(`
      SELECT q.id, q.title, q.updated_at, u.display_name AS teacher_name,
        (SELECT COUNT(*) FROM quiz_questions qq WHERE qq.quiz_id = q.id) AS question_count
      FROM quizzes q JOIN users u ON u.id = q.teacher_id ORDER BY q.updated_at DESC
    `)
    res.json({
      lessons: await Promise.all(LESSONS.map(lessonContent)),
      lessonsAvailable: PHASE_1_LESSONS.length,
      totalLessonsPlanned: 10,
      quizzes: quizzes.map((q) => ({ id: q.id, title: q.title, teacherName: q.teacher_name, questionCount: q.question_count, updatedAt: q.updated_at })),
      games: await Promise.all(GAMES_PATH_1.map(gameContent)),
      pendingHintReports: (await get('SELECT COUNT(*) AS n FROM hint_reports')).n,
      pendingProblemReports: (await get('SELECT COUNT(*) AS n FROM problem_reports')).n,
    })
  })

  app.put('/api/admin/content/lessons/:number', ...adminOnly, async (req, res) => {
    const original = LESSONS.find((l) => l.number === Number(req.params.number))
    if (!original) return res.status(404).json({ error: 'Lesson not found.' })
    const body = req.body && typeof req.body === 'object' ? req.body : {}
    const title = String(body.title ?? original.title).trim()
    const goal = String(body.goal ?? original.goal).trim()
    if (title.length < 2 || title.length > 80) return res.status(400).json({ error: 'Lesson title must be 2–80 characters.' })
    if (goal.length < 5 || goal.length > 240) return res.status(400).json({ error: 'Lesson goal must be 5–240 characters.' })
    const inputSteps = Array.isArray(body.steps) ? body.steps : []
    const steps = original.steps.map((step, index) => {
      const input = inputSteps[index] && typeof inputSteps[index] === 'object' ? inputSteps[index] : {}
      const stepTitle = String(input.title ?? step.title).trim()
      const instruction = String(input.instruction ?? step.instruction).trim()
      return { title: stepTitle, instruction }
    })
    for (const [index, step] of steps.entries()) {
      if (step.title.length < 1 || step.title.length > 80) return res.status(400).json({ error: `Step ${index + 1} title must be 1–80 characters.` })
      if (step.instruction.length < 5 || step.instruction.length > 700) return res.status(400).json({ error: `Step ${index + 1} instruction must be 5–700 characters.` })
    }
    await saveOverride('lesson', original.number, { title, goal, steps })
    res.json({ lesson: lessonContent(original) })
  })

  app.delete('/api/admin/content/lessons/:number', ...adminOnly, async (req, res) => {
    const original = LESSONS.find((l) => l.number === Number(req.params.number))
    if (!original) return res.status(404).json({ error: 'Lesson not found.' })
    await clearOverride('lesson', original.number)
    res.json({ lesson: lessonContent(original) })
  })

  app.put('/api/admin/content/games/:game/levels/:level', ...adminOnly, async (req, res) => {
    const meta = GAMES_PATH_1.find((g) => g.id === req.params.game)
    if (!meta) return res.status(404).json({ error: 'Game not found.' })
    const level = gameLevelsFor(meta.id).find((l) => l.number === Number(req.params.level))
    if (!level) return res.status(404).json({ error: 'Level not found.' })
    const title = String(req.body?.title ?? '').trim()
    if (title.length < 2 || title.length > 60) return res.status(400).json({ error: 'Level title must be 2–60 characters.' })
    const existing = await gameOverride(meta.id) || { levels: {} }
    existing.levels = { ...(existing.levels || {}), [String(level.number)]: { title } }
    await saveOverride('game', gameIndex(meta.id), existing)
    res.json({ game: gameContent(meta) })
  })

  app.delete('/api/admin/content/games/:game/levels/:level', ...adminOnly, async (req, res) => {
    const meta = GAMES_PATH_1.find((g) => g.id === req.params.game)
    if (!meta) return res.status(404).json({ error: 'Game not found.' })
    const level = gameLevelsFor(meta.id).find((l) => l.number === Number(req.params.level))
    if (!level) return res.status(404).json({ error: 'Level not found.' })
    const existing = await gameOverride(meta.id) || { levels: {} }
    const levels = { ...(existing.levels || {}) }
    delete levels[String(level.number)]
    if (Object.keys(levels).length) await saveOverride('game', gameIndex(meta.id), { levels })
    else await clearOverride('game', gameIndex(meta.id))
    res.json({ game: gameContent(meta) })
  })
}
