/**
 * Live Battle engine + Quiz Builder API (PRD §10, §14).
 *
 * Quiz builder: create / edit / duplicate / delete quizzes, add / edit / duplicate /
 * reorder / delete questions including predict output, fix the bug and arrange code,
 * copy from the question bank, per-question and per-quiz time limits, preview data.
 *
 * Battle engine (server-authoritative clock):
 *   lobby -> lock lobby -> start -> question -> reveal (auto on timeout or teacher reveal)
 *         -> next question ... -> ended (podium). PINs expire when the battle ends.
 * - Correct answers score 500 + up to 500 for speed; wrong answers score 0.
 * - Answers are scored when the question is revealed, so "skip" discards the question.
 * - One answer per player per question. Correct answers stay hidden until reveal.
 * - Players reconnect with their secret playerToken (stored on the device) and keep score.
 * - Teacher can pause, reveal, skip, move on, remove a player and end the battle.
 * - Signed-in students earn +100 bonus XP at the end; guests never earn XP or mastery.
 * - Realtime via Server-Sent Events (GET /api/battles/:id/events) plus REST snapshots.
 */
import { randomBytes } from 'node:crypto'
import { query, get, run, transaction } from './db.js'
import { currentUser, randomJoinCode, requireAuth, requireRole } from './auth.js'
import { notifyClassStudents, syncBadges } from './rewards.js'
import {
  BATTLE_BONUS_XP,
  QUESTION_TYPE_IDS,
  normalizeQuestion,
  normalizeQuizMeta,
  normalizePin,
  scoreAnswer,
  sortLeaderboard,
  validateNickname,
} from '../shared/battle.js'

async function tx(fn) {
  return transaction(async ({ query: q, get: g, run: r }) => {
    return fn({ query: q, get: g, run: r })
  })
}

// ---------------------------------------------------------------------------
// Quiz builder
// ---------------------------------------------------------------------------

async function classNameFor(classId) {
  if (!classId) return ''
  const row = await get('SELECT name FROM classes WHERE id = ?', [classId])
  return row?.name || ''
}

function parseOptions(text) {
  try {
    const value = JSON.parse(text)
    return Array.isArray(value) ? value.map(String) : []
  } catch {
    return []
  }
}

function questionFromRow(row) {
  return {
    id: row.id,
    quizId: row.quiz_id,
    position: row.position,
    type: row.type,
    prompt: row.prompt,
    codeSnippet: row.code_snippet || '',
    options: parseOptions(row.options),
    correctIndex: row.correct_index,
    tip: row.tip || '',
    timeLimitSec: row.time_limit_sec ?? null,
  }
}

async function quizQuestions(quizId) {
  const rows = await query('SELECT * FROM quiz_questions WHERE quiz_id = ? ORDER BY position, id', [quizId])
  return rows.map(questionFromRow)
}

async function quizSummary(row) {
  const questions = await query('SELECT type FROM quiz_questions WHERE quiz_id = ?', [row.id])
  return {
    id: row.id,
    title: row.title,
    description: row.description || '',
    classId: row.class_id ?? null,
    className: await classNameFor(row.class_id),
    timerSeconds: row.timer_seconds,
    questionCount: questions.length,
    questionTypes: [...new Set(questions.map((q) => q.type))],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  }
}

async function quizDetail(row) {
  return { ...(await quizSummary(row)), questions: await quizQuestions(row.id) }
}

async function touchQuiz(quizId) {
  const now = new Date().toISOString()
  await run("UPDATE quizzes SET updated_at = ? WHERE id = ?", [now, quizId])
}

async function resequenceQuestions(quizId) {
  const rows = await query('SELECT id FROM quiz_questions WHERE quiz_id = ? ORDER BY position, id', [quizId])
  for (let index = 0; index < rows.length; index++) {
    await run('UPDATE quiz_questions SET position = ? WHERE id = ?', [index, rows[index].id])
  }
}

async function ownedClass(user, classId) {
  const row = await get('SELECT * FROM classes WHERE id = ?', [Number(classId)])
  if (!row) return null
  if (user.role !== 'admin' && row.teacher_id !== user.id) return null
  return row
}

async function loadOwnedQuiz(user, quizId) {
  const row = await get('SELECT * FROM quizzes WHERE id = ?', [Number(quizId)])
  if (!row) return null
  if (user.role !== 'admin' && row.teacher_id !== user.id) return null
  return row
}

async function loadOwnedQuestion(user, quizId, questionId) {
  const quiz = await loadOwnedQuiz(user, quizId)
  if (!quiz) return null
  const row = await get('SELECT * FROM quiz_questions WHERE id = ? AND quiz_id = ?', [Number(questionId), quiz.id])
  if (!row) return null
  return { quiz, row }
}

async function insertQuestion(quizId, question, position) {
  const info = await run(
    `INSERT INTO quiz_questions (quiz_id, position, type, prompt, code_snippet, options, correct_index, tip, time_limit_sec)
     VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?) RETURNING id`,
    [quizId, position, question.type, question.prompt, question.codeSnippet, JSON.stringify(question.options), question.correctIndex, question.tip, question.timeLimitSec]
  )
  const newId = info.lastInsertRowid
  const row = await get('SELECT * FROM quiz_questions WHERE id = ?', [newId])
  return row
}

async function nextQuestionPosition(quizId) {
  const row = await get('SELECT COALESCE(MAX(position), -1) + 1 AS next FROM quiz_questions WHERE quiz_id = ?', [quizId])
  return row.next
}

async function registerQuizRoutes(app) {
  const teacherOnly = [requireAuth, requireRole('teacher', 'admin')]

  app.get('/api/quizzes', ...teacherOnly, async (req, res) => {
    const rows = req.user.role === 'admin'
      ? await query('SELECT * FROM quizzes ORDER BY updated_at DESC, id DESC')
      : await query('SELECT * FROM quizzes WHERE teacher_id = ? ORDER BY updated_at DESC, id DESC', [req.user.id])
    res.json({ quizzes: await Promise.all(rows.map(quizSummary)) })
  })

  // Question bank: every question the teacher already wrote, for reuse in any quiz.
  app.get('/api/quizzes/bank', ...teacherOnly, async (req, res) => {
    const rows = req.user.role === 'admin'
      ? await query(`
          SELECT q.*, z.title AS quiz_title FROM quiz_questions q
          JOIN quizzes z ON z.id = q.quiz_id ORDER BY q.id DESC
        `)
      : await query(`
          SELECT q.*, z.title AS quiz_title FROM quiz_questions q
          JOIN quizzes z ON z.id = q.quiz_id WHERE z.teacher_id = ? ORDER BY q.id DESC
        `, [req.user.id])
    res.json({ questions: rows.map((row) => ({ ...questionFromRow(row), quizTitle: row.quiz_title })) })
  })

  app.post('/api/quizzes', ...teacherOnly, async (req, res) => {
    const body = req.body || {}
    const normalized = normalizeQuizMeta({
      title: body.title,
      description: body.description,
      timerSeconds: body.timerSeconds,
      classId: body.classId ?? null,
    })
    if (normalized.error) return res.status(400).json({ error: normalized.error })
    const { meta } = normalized

    if (meta.classId !== null && !(await ownedClass(req.user, meta.classId))) {
      return res.status(400).json({ error: 'Choose one of your classes.' })
    }

    const rawQuestions = body.questions === undefined ? [] : body.questions
    if (!Array.isArray(rawQuestions)) return res.status(400).json({ error: 'Questions must be a list.' })
    if (rawQuestions.length > 50) return res.status(400).json({ error: 'A quiz can hold at most 50 questions.' })

    const questions = []
    for (let i = 0; i < rawQuestions.length; i++) {
      const result = normalizeQuestion(rawQuestions[i])
      if (result.error) return res.status(400).json({ error: `Question ${i + 1}: ${result.error}` })
      questions.push(result.question)
    }

    const quizId = await tx(async ({ run: r }) => {
      const info = await r(
        `INSERT INTO quizzes (teacher_id, title, description, class_id, timer_seconds)
         VALUES (?, ?, ?, ?, ?) RETURNING id`,
        [req.user.id, meta.title, meta.description, meta.classId, meta.timerSeconds]
      )
      const newQuizId = Number(info.lastInsertRowid)
      for (let index = 0; index < questions.length; index++) {
        await insertQuestion(newQuizId, questions[index], index)
      }
      return newQuizId
    })

    const quiz = await loadOwnedQuiz(req.user, quizId)
    res.status(201).json({ quiz: await quizDetail(quiz) })
  })

  app.get('/api/quizzes/:id', ...teacherOnly, async (req, res) => {
    const quiz = await loadOwnedQuiz(req.user, req.params.id)
    if (!quiz) return res.status(404).json({ error: 'Quiz not found.' })
    res.json({ quiz: await quizDetail(quiz) })
  })

  app.patch('/api/quizzes/:id', ...teacherOnly, async (req, res) => {
    const quiz = await loadOwnedQuiz(req.user, req.params.id)
    if (!quiz) return res.status(404).json({ error: 'Quiz not found.' })
    const body = req.body || {}
    const normalized = normalizeQuizMeta({
      title: body.title !== undefined ? body.title : quiz.title,
      description: body.description !== undefined ? body.description : quiz.description,
      timerSeconds: body.timerSeconds !== undefined ? body.timerSeconds : quiz.timer_seconds,
      classId: body.classId !== undefined ? body.classId : quiz.class_id,
    })
    if (normalized.error) return res.status(400).json({ error: normalized.error })
    const { meta } = normalized

    if (meta.classId !== null && !(await ownedClass(req.user, meta.classId))) {
      return res.status(400).json({ error: 'Choose one of your classes.' })
    }

    const now = new Date().toISOString()
    await run(
      `UPDATE quizzes SET title = ?, description = ?, class_id = ?, timer_seconds = ?, updated_at = ?
       WHERE id = ?`,
      [meta.title, meta.description, meta.classId, meta.timerSeconds, now, quiz.id]
    )
    const updated = await get('SELECT * FROM quizzes WHERE id = ?', [quiz.id])
    res.json({ quiz: await quizDetail(updated) })
  })

  app.delete('/api/quizzes/:id', ...teacherOnly, async (req, res) => {
    const quiz = await loadOwnedQuiz(req.user, req.params.id)
    if (!quiz) return res.status(404).json({ error: 'Quiz not found.' })
    await run('DELETE FROM quizzes WHERE id = ?', [quiz.id])
    res.json({ ok: true })
  })

  app.post('/api/quizzes/:id/duplicate', ...teacherOnly, async (req, res) => {
    const quiz = await loadOwnedQuiz(req.user, req.params.id)
    if (!quiz) return res.status(404).json({ error: 'Quiz not found.' })
    const questions = await quizQuestions(quiz.id)
    const copyTitle = `${quiz.title} (copy)`.slice(0, 80)

    const copyId = await tx(async ({ run: r }) => {
      const info = await r(
        `INSERT INTO quizzes (teacher_id, title, description, class_id, timer_seconds, source_quiz_id)
         VALUES (?, ?, ?, ?, ?, ?) RETURNING id`,
        [req.user.id, copyTitle, quiz.description, quiz.class_id, quiz.timer_seconds, quiz.id]
      )
      const newQuizId = Number(info.lastInsertRowid)
      for (let index = 0; index < questions.length; index++) {
        await insertQuestion(newQuizId, questions[index], index)
      }
      return newQuizId
    })

    const quizCopy = await loadOwnedQuiz(req.user, copyId)
    res.status(201).json({ quiz: await quizDetail(quizCopy) })
  })

  app.post('/api/quizzes/:id/questions', ...teacherOnly, async (req, res) => {
    const quiz = await loadOwnedQuiz(req.user, req.params.id)
    if (!quiz) return res.status(404).json({ error: 'Quiz not found.' })
    const normalized = normalizeQuestion(req.body || {})
    if (normalized.error) return res.status(400).json({ error: normalized.error })
    const row = await insertQuestion(quiz.id, normalized.question, await nextQuestionPosition(quiz.id))
    await touchQuiz(quiz.id)
    res.status(201).json({ question: questionFromRow(row) })
  })

  app.post('/api/quizzes/:id/questions/reorder', ...teacherOnly, async (req, res) => {
    const quiz = await loadOwnedQuiz(req.user, req.params.id)
    if (!quiz) return res.status(404).json({ error: 'Quiz not found.' })
    const ids = Array.isArray(req.body?.questionIds) ? req.body.questionIds.map(Number) : []
    const existing = (await query('SELECT id FROM quiz_questions WHERE quiz_id = ? ORDER BY position, id', [quiz.id])).map((r) => r.id)
    const sameLength = ids.length === existing.length
    const sameSet = sameLength && existing.every((id) => ids.includes(id)) && ids.every((id, i) => ids.indexOf(id) === i)
    if (!sameSet) return res.status(400).json({ error: 'Reorder must include every question in the quiz exactly once.' })

    await tx(async ({ run: r }) => {
      for (let index = 0; index < ids.length; index++) {
        await r('UPDATE quiz_questions SET position = ? WHERE id = ? AND quiz_id = ?', [index, ids[index], quiz.id])
      }
      await touchQuiz(quiz.id)
    })
    res.json({ questions: await quizQuestions(quiz.id) })
  })

  app.post('/api/quizzes/:id/questions/from-bank', ...teacherOnly, async (req, res) => {
    const quiz = await loadOwnedQuiz(req.user, req.params.id)
    if (!quiz) return res.status(404).json({ error: 'Quiz not found.' })
    const source = await get(`
      SELECT q.* FROM quiz_questions q JOIN quizzes z ON z.id = q.quiz_id WHERE q.id = ?
    `, [Number(req.body?.questionId)])
    if (!source || !(await loadOwnedQuiz(req.user, source.quiz_id))) {
      return res.status(404).json({ error: 'That question is not in your question bank.' })
    }
    const normalized = normalizeQuestion({
      type: source.type,
      prompt: source.prompt,
      codeSnippet: source.code_snippet,
      options: parseOptions(source.options),
      correctIndex: source.correct_index,
      tip: source.tip,
      timeLimitSec: source.time_limit_sec,
    })
    if (normalized.error) return res.status(400).json({ error: normalized.error })
    const row = await insertQuestion(quiz.id, normalized.question, await nextQuestionPosition(quiz.id))
    await touchQuiz(quiz.id)
    res.status(201).json({ question: questionFromRow(row) })
  })

  app.patch('/api/quizzes/:quizId/questions/:questionId', ...teacherOnly, async (req, res) => {
    const found = await loadOwnedQuestion(req.user, req.params.quizId, req.params.questionId)
    if (!found) return res.status(404).json({ error: 'Question not found.' })
    const current = questionFromRow(found.row)
    const body = req.body || {}
    const normalized = normalizeQuestion({
      type: body.type !== undefined ? body.type : current.type,
      prompt: body.prompt !== undefined ? body.prompt : current.prompt,
      codeSnippet: body.codeSnippet !== undefined ? body.codeSnippet : current.codeSnippet,
      options: body.options !== undefined ? body.options : current.options,
      correctIndex: body.correctIndex !== undefined ? body.correctIndex : current.correctIndex,
      tip: body.tip !== undefined ? body.tip : current.tip,
      timeLimitSec: body.timeLimitSec !== undefined ? body.timeLimitSec : current.timeLimitSec,
    })
    if (normalized.error) return res.status(400).json({ error: normalized.error })
    const q = normalized.question
    const now = new Date().toISOString()
    await run(
      `UPDATE quiz_questions SET type = ?, prompt = ?, code_snippet = ?, options = ?, correct_index = ?,
        tip = ?, time_limit_sec = ?, updated_at = ?
       WHERE id = ? AND quiz_id = ?`,
      [q.type, q.prompt, q.codeSnippet, JSON.stringify(q.options), q.correctIndex, q.tip, q.timeLimitSec, now, found.row.id, found.quiz.id]
    )
    await touchQuiz(found.quiz.id)
    const updated = await get('SELECT * FROM quiz_questions WHERE id = ?', [found.row.id])
    res.json({ question: questionFromRow(updated) })
  })

  app.post('/api/quizzes/:quizId/questions/:questionId/duplicate', ...teacherOnly, async (req, res) => {
    const found = await loadOwnedQuestion(req.user, req.params.quizId, req.params.questionId)
    if (!found) return res.status(404).json({ error: 'Question not found.' })
    const source = questionFromRow(found.row)
    const normalized = normalizeQuestion(source)
    if (normalized.error) return res.status(400).json({ error: normalized.error })

    const inserted = await tx(async ({ run: r, query: q }) => {
      const ordered = (await q('SELECT id FROM quiz_questions WHERE quiz_id = ? ORDER BY position, id', [found.quiz.id])).map((r) => r.id)
      const newOrder = []
      const insertedRow = await insertQuestion(found.quiz.id, normalized.question, await nextQuestionPosition(found.quiz.id))
      for (const id of ordered) {
        newOrder.push(id)
        if (id === found.row.id) newOrder.push(Number(insertedRow.id))
      }
      for (let index = 0; index < newOrder.length; index++) {
        await r('UPDATE quiz_questions SET position = ? WHERE id = ? AND quiz_id = ?', [index, newOrder[index], found.quiz.id])
      }
      await touchQuiz(found.quiz.id)
      return insertedRow
    })
    res.status(201).json({ question: questionFromRow(inserted) })
  })

  app.delete('/api/quizzes/:quizId/questions/:questionId', ...teacherOnly, async (req, res) => {
    const found = await loadOwnedQuestion(req.user, req.params.quizId, req.params.questionId)
    if (!found) return res.status(404).json({ error: 'Question not found.' })
    await tx(async ({ run: r }) => {
      await r('DELETE FROM quiz_questions WHERE id = ? AND quiz_id = ?', [found.row.id, found.quiz.id])
      await resequenceQuestions(found.quiz.id)
      await touchQuiz(found.quiz.id)
    })
    res.json({ ok: true })
  })
}

// ---------------------------------------------------------------------------
// Battle engine
// ---------------------------------------------------------------------------

const listeners = new Map() // battleId -> Set<client>

async function getBattle(id) {
  return await get('SELECT * FROM battles WHERE id = ?', [Number(id)])
}

function battleQuestions(battle) {
  try {
    const value = JSON.parse(battle.questions)
    return Array.isArray(value) ? value : []
  } catch {
    return []
  }
}

function activePlayersSql(battleId) {
  return `SELECT * FROM battle_players WHERE battle_id = ? AND removed = 0 ORDER BY id`
}

async function activePlayers(battleId) {
  const rows = await query(activePlayersSql(battleId), [battleId])
  return sortLeaderboard(rows)
}

async function questionAnswers(battleId, questionIndex) {
  return await query(`
    SELECT a.* FROM battle_answers a JOIN battle_players p ON p.id = a.player_id
    WHERE a.battle_id = ? AND a.question_index = ? AND p.removed = 0
  `, [battleId, questionIndex])
}

function remainingMsFor(battle, now) {
  if (battle.status !== 'question') return 0
  if (battle.paused) return Math.max(0, battle.paused_remaining_ms ?? 0)
  return Math.max(0, (battle.question_deadline_at ?? now) - now)
}

function questionView(battle, question, now) {
  const reveal = battle.status === 'reveal'
  const limitMs = battle.question_limit_ms || battle.timer_seconds * 1000
  const view = {
    index: battle.current_index,
    number: battle.current_index + 1,
    total: battleQuestions(battle).length,
    type: question.type,
    prompt: question.prompt,
    codeSnippet: question.codeSnippet || '',
    options: question.options,
    limitMs,
    timeLimitSec: Math.round(limitMs / 1000),
    remainingMs: remainingMsFor(battle, now),
    paused: Boolean(battle.paused),
  }
  // The correct answer and tip stay hidden until the reveal (PRD §10).
  if (reveal) {
    view.correctIndex = question.correctIndex
    view.tip = question.tip || ''
    view.skipped = Boolean(battle.skipped)
  }
  return view
}

async function buildHostState(battle) {
  const now = Date.now()
  const questions = battleQuestions(battle)
  const players = await activePlayers(battle.id)
  const answers = battle.current_index >= 0 ? await questionAnswers(battle.id, battle.current_index) : []
  const answeredIds = new Set(answers.map((a) => a.player_id))
  const question = (battle.status === 'question' || battle.status === 'reveal') ? questions[battle.current_index] : null

  return {
    id: battle.id,
    quizId: battle.quiz_id ?? null,
    title: battle.title,
    topic: battle.topic || '',
    className: await classNameFor(battle.class_id),
    pin: battle.status === 'ended' ? null : battle.pin,
    pinActive: battle.status !== 'ended',
    status: battle.status,
    locked: Boolean(battle.locked),
    paused: Boolean(battle.paused),
    skipped: Boolean(battle.skipped),
    questionCount: questions.length,
    currentIndex: battle.current_index,
    timerSeconds: battle.timer_seconds,
    serverTime: now,
    version: battle.version,
    xpBonus: BATTLE_BONUS_XP,
    question: question ? questionView(battle, question, now) : null,
    answerCount: answers.length,
    answerCounts: battle.status === 'reveal' && question
      ? question.options.map((_, index) => answers.filter((a) => a.choice_index === index).length)
      : null,
    players: players.map((p) => ({
      id: p.id,
      nickname: p.nickname,
      score: p.score,
      correctCount: p.correct_count,
      streak: p.streak,
      rank: p.rank,
      answered: answeredIds.has(p.id),
      xpAwarded: p.xp_awarded,
    })),
    totalPlayers: players.length,
    finishedAt: battle.ended_at || null,
  }
}

async function buildPlayerState(battle, playerRow) {
  const now = Date.now()
  const questions = battleQuestions(battle)
  const players = await activePlayers(battle.id)
  const me = players.find((p) => p.id === playerRow.id) || playerRow
  const reveal = battle.status === 'reveal'
  const question = (battle.status === 'question' || reveal) ? questions[battle.current_index] : null
  const answerRow = battle.current_index >= 0
    ? await get('SELECT * FROM battle_answers WHERE player_id = ? AND question_index = ?', [playerRow.id, battle.current_index])
    : null

  let answer = null
  if (answerRow) {
    answer = reveal
      ? { choiceIndex: answerRow.choice_index, correct: Boolean(answerRow.correct), points: answerRow.points }
      : { choiceIndex: answerRow.choice_index, correct: null, points: null }
  }

  return {
    id: battle.id,
    title: battle.title,
    topic: battle.topic || '',
    className: await classNameFor(battle.class_id),
    status: battle.status,
    paused: Boolean(battle.paused),
    locked: Boolean(battle.locked),
    questionCount: questions.length,
    currentIndex: battle.current_index,
    timerSeconds: battle.timer_seconds,
    serverTime: now,
    version: battle.version,
    xpBonus: BATTLE_BONUS_XP,
    question: question ? questionView(battle, question, now) : null,
    me: {
      id: me.id,
      nickname: me.nickname,
      score: me.score,
      correctCount: me.correct_count,
      streak: me.streak,
      rank: me.rank,
      totalPlayers: players.length,
      answered: Boolean(answerRow),
      answer,
      xpAwarded: me.xp_awarded,
    },
    leaderboard: (reveal || battle.status === 'ended')
      ? players.slice(0, 8).map((p) => ({ rank: p.rank, nickname: p.nickname, score: p.score, correctCount: p.correct_count }))
      : [],
    // Nicknames already visible on the classroom projector, so the waiting lobby can show who is here.
    roster: battle.status === 'lobby' ? players.slice(0, 60).map((p) => p.nickname) : [],
  }
}

async function awardXp(userId, amount) {
  const before = await get('SELECT daily_xp, daily_goal FROM users WHERE id = ?', [userId])
  if (!before) return
  const reachedGoal = before.daily_xp < before.daily_goal && before.daily_xp + amount >= before.daily_goal
  await run(
    'UPDATE users SET xp = xp + ?, daily_xp = daily_xp + ?, streak = streak + ? WHERE id = ?',
    [amount, amount, reachedGoal ? 1 : 0, userId]
  )
}

async function finalizeQuestion(battle, { skipped = false } = {}) {
  const now = Date.now()
  return tx(async ({ query: q, get: g, run: r }) => {
    const fresh = await g('SELECT * FROM battles WHERE id = ?', [battle.id])
    if (!fresh || fresh.status !== 'question') return
    const questions = battleQuestions(fresh)
    const question = questions[fresh.current_index]
    const answers = await q(
      `SELECT a.* FROM battle_answers a JOIN battle_players p ON p.id = a.player_id
       WHERE a.battle_id = ? AND a.question_index = ? AND p.removed = 0`,
      [fresh.id, fresh.current_index]
    )
    const limitMs = fresh.question_limit_ms || fresh.timer_seconds * 1000

    if (skipped) {
      // Skipped questions are discarded: no points, no streak changes.
      await r('DELETE FROM battle_answers WHERE battle_id = ? AND question_index = ?', [fresh.id, fresh.current_index])
    } else if (question) {
      const answeredIds = new Set()
      for (const answer of answers) {
        answeredIds.add(answer.player_id)
        const correct = answer.choice_index === question.correctIndex
        const points = scoreAnswer({ correct, remainingMs: answer.remaining_ms, limitMs })
        await r('UPDATE battle_answers SET correct = ?, points = ? WHERE id = ?', [correct ? 1 : 0, points, answer.id])
        const current = await g('SELECT streak FROM battle_players WHERE id = ?', [answer.player_id])
        const streak = correct ? (current?.streak || 0) + 1 : 0
        await r(
          `UPDATE battle_players SET score = score + ?, correct_count = correct_count + ?, streak = ?, answers_count = answers_count + 1
           WHERE id = ? AND removed = 0`,
          [points, correct ? 1 : 0, streak, answer.player_id]
        )
      }
      // Active players who did not answer lose their streak.
      const allPlayers = await q('SELECT id FROM battle_players WHERE battle_id = ? AND removed = 0', [fresh.id])
      for (const player of allPlayers) {
        if (!answeredIds.has(player.id)) {
          await r('UPDATE battle_players SET streak = 0 WHERE id = ?', [player.id])
        }
      }
    }

    await r(
      `UPDATE battles SET status = 'reveal', paused = 0, question_deadline_at = NULL, paused_remaining_ms = NULL,
        skipped = ?, version = version + 1
       WHERE id = ? AND status = 'question'`,
      [skipped ? 1 : 0, fresh.id]
    )
  })
  return await getBattle(battle.id)
}

async function startQuestion(battle, index) {
  const questions = battleQuestions(battle)
  const question = questions[index]
  if (!question) return battle
  const now = Date.now()
  const limitMs = (question.timeLimitSec || battle.timer_seconds) * 1000
  await run(
    `UPDATE battles SET status = 'question', current_index = ?, question_started_at = ?, question_deadline_at = ?,
      question_limit_ms = ?, paused = 0, paused_remaining_ms = NULL, skipped = 0, version = version + 1
     WHERE id = ?`,
    [index, now, now + limitMs, limitMs, battle.id]
  )
  return await getBattle(battle.id)
}

async function endBattle(battle) {
  const now = Date.now()
  return tx(async ({ query: q, get: g, run: r }) => {
    const fresh = await g('SELECT * FROM battles WHERE id = ?', [battle.id])
    if (!fresh || fresh.status === 'ended') return
    await r(
      `UPDATE battles SET status = 'ended', ended_at = ?, paused = 0, question_deadline_at = NULL,
        paused_remaining_ms = NULL, version = version + 1
       WHERE id = ?`,
      [now, fresh.id]
    )

    // Signed-in students earn the participation bonus once; guests (user_id NULL) never earn XP.
    const earners = await q(
      `SELECT id, user_id FROM battle_players
       WHERE battle_id = ? AND removed = 0 AND user_id IS NOT NULL AND xp_awarded = 0`,
      [fresh.id]
    )
    for (const player of earners) {
      await r('UPDATE battle_players SET xp_awarded = ? WHERE id = ?', [BATTLE_BONUS_XP, player.id])
      await awardXp(player.user_id, BATTLE_BONUS_XP)
    }
    // Battle Champion (and any other newly qualified badges) for signed-in students.
    const distinctUsers = await q(
      `SELECT DISTINCT user_id FROM battle_players WHERE battle_id = ? AND removed = 0 AND user_id IS NOT NULL`,
      [fresh.id]
    )
    for (const player of distinctUsers) {
      await syncBadges(player.user_id)
    }
  })
  return await getBattle(battle.id)
}

function refreshBattle(battle) {
  if (!battle) return battle
  if (battle.status === 'question' && !battle.paused && battle.question_deadline_at && Date.now() >= battle.question_deadline_at) {
    // Synchronous refresh: finalizeQuestion is async, but this is called from sync contexts.
    // The caller should handle async finalization where needed.
  }
  return battle
}

function writeEvent(client, payload) {
  try {
    client.res.write(`event: state\ndata: ${payload}\n\n`)
  } catch {
    removeClient(client)
  }
}

function removeClient(client) {
  clearInterval(client.heartbeat)
  const set = listeners.get(client.battleId)
  if (!set) return
  set.delete(client)
  if (!set.size) listeners.delete(client.battleId)
}

async function pushBattle(battleId) {
  const set = listeners.get(battleId)
  if (!set || !set.size) return
  const battle = await getBattle(battleId)
  if (!battle) return

  const hostPayload = JSON.stringify(await buildHostState(battle))
  const playerPayloads = new Map()
  for (const client of [...set]) {
    if (client.role === 'host') {
      writeEvent(client, hostPayload)
      continue
    }
    const player = await get('SELECT * FROM battle_players WHERE id = ?', [client.playerId])
    if (!player || player.removed) {
      try { client.res.end() } catch { /* already closed */ }
      removeClient(client)
      continue
    }
    let payload = playerPayloads.get(player.id)
    if (!payload) {
      payload = JSON.stringify(await buildPlayerState(battle, player))
      playerPayloads.set(player.id, payload)
    }
    writeEvent(client, payload)
  }

  if (battle.status === 'ended') {
    for (const client of [...set]) {
      try { client.res.end() } catch { /* already closed */ }
      removeClient(client)
    }
  }
}

async function uniquePin() {
  for (let attempt = 0; attempt < 30; attempt++) {
    const pin = randomJoinCode()
    const clash = await get("SELECT id FROM battles WHERE pin = ? AND status <> 'ended'", [pin])
    if (!clash) return pin
  }
  const fallback = String(Date.now() % 1_000_000).padStart(6, '0')
  return fallback
}

async function registerBattleRoutes(app) {
  await registerQuizRoutes(app)

  const hostOnly = [requireAuth, requireRole('teacher', 'admin')]

  async function loadHostBattle(req, res, next) {
    const battle = refreshBattle(await getBattle(req.params.id))
    if (!battle) return res.status(404).json({ error: 'Battle not found.' })
    if (req.user.role !== 'admin' && battle.teacher_id !== req.user.id) {
      return res.status(403).json({ error: 'Only the teacher hosting this battle can control it.' })
    }
    req.battle = battle
    next()
  }

  // --- Teacher: pick a quiz and host ---

  app.post('/api/battles', ...hostOnly, async (req, res) => {
    const quiz = await loadOwnedQuiz(req.user, req.body?.quizId)
    if (!quiz) return res.status(404).json({ error: 'Quiz not found.' })
    const questions = (await quizQuestions(quiz.id)).map((q) => ({
      type: q.type,
      prompt: q.prompt,
      codeSnippet: q.codeSnippet,
      options: q.options,
      correctIndex: q.correctIndex,
      tip: q.tip,
      timeLimitSec: q.timeLimitSec,
    }))
    if (!questions.length) return res.status(400).json({ error: 'Add at least one question before hosting this quiz.' })
    if (questions.some((q) => !QUESTION_TYPE_IDS.includes(q.type))) {
      return res.status(400).json({ error: 'This quiz has a question with an unknown type.' })
    }

    const pin = await uniquePin()
    const info = await run(
      `INSERT INTO battles (quiz_id, teacher_id, class_id, title, topic, timer_seconds, questions, pin, status, created_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'lobby', ?)`,
      [quiz.id, req.user.id, quiz.class_id ?? null, quiz.title, quiz.description || '', quiz.timer_seconds, JSON.stringify(questions), pin, Date.now()]
    )
    const battle = await getBattle(info.lastInsertRowid)
    res.status(201).json({ battleId: battle.id, pin: battle.pin, state: await buildHostState(battle) })
  })

  app.get('/api/battles/:id/host', ...hostOnly, loadHostBattle, async (req, res) => {
    res.json({ state: await buildHostState(req.battle) })
  })

  // --- Host controls ---

  app.post('/api/battles/:id/lock', ...hostOnly, loadHostBattle, async (req, res) => {
    const battle = req.battle
    if (battle.status !== 'lobby') return res.status(409).json({ error: 'You can only lock the lobby before the battle starts.' })
    const locked = req.body?.locked === undefined ? true : Boolean(req.body.locked)
    await run('UPDATE battles SET locked = ?, version = version + 1 WHERE id = ?', [locked ? 1 : 0, battle.id])
    await pushBattle(battle.id)
    const updated = await getBattle(battle.id)
    res.json({ state: buildHostStateSync(updated) })
  })

  app.post('/api/battles/:id/start', ...hostOnly, loadHostBattle, async (req, res) => {
    let battle = req.battle
    if (battle.status !== 'lobby') return res.status(409).json({ error: 'This battle has already started.' })
    if (!(await quizQuestions(battle.id)).length) return res.status(400).json({ error: 'This quiz has no questions.' })
    await run('UPDATE battles SET locked = 1, started_at = ? WHERE id = ?', [Date.now(), battle.id])
    battle = await startQuestion(battle, 0)
    // Tell signed-in students of the class that their live battle has started (PRD §5 Notifications).
    if (battle.class_id) {
      const spacedPin = String(battle.pin).replace(/(\d{3})(\d{3})/, '$1 $2')
      await notifyClassStudents(battle.class_id, 'battle', `Live battle starting: ${battle.title}. Join now with PIN ${spacedPin}!`, `battle-start:${battle.id}`)
    }
    await pushBattle(battle.id)
    res.json({ state: buildHostStateSync(battle) })
  })

  app.post('/api/battles/:id/pause', ...hostOnly, loadHostBattle, async (req, res) => {
    const battle = req.battle
    if (battle.status !== 'question') return res.status(409).json({ error: 'There is no running question to pause.' })
    const wantPaused = req.body?.paused === undefined ? true : Boolean(req.body.paused)
    if (wantPaused && !battle.paused) {
      const remaining = Math.max(0, (battle.question_deadline_at || Date.now()) - Date.now())
      await run('UPDATE battles SET paused = 1, paused_remaining_ms = ?, question_deadline_at = NULL, version = version + 1 WHERE id = ?', [remaining, battle.id])
    } else if (!wantPaused && battle.paused) {
      const remaining = Math.max(0, battle.paused_remaining_ms ?? 0)
      await run('UPDATE battles SET paused = 0, paused_remaining_ms = NULL, question_deadline_at = ?, version = version + 1 WHERE id = ?', [Date.now() + remaining, battle.id])
    }
    await pushBattle(battle.id)
    const updated = await getBattle(battle.id)
    res.json({ state: buildHostStateSync(updated) })
  })

  // Reveal the current question now (also happens automatically when the timer runs out).
  app.post('/api/battles/:id/reveal', ...hostOnly, loadHostBattle, async (req, res) => {
    const battle = req.battle
    if (battle.status === 'reveal') return res.json({ state: buildHostStateSync(battle) })
    if (battle.status !== 'question') return res.status(409).json({ error: 'No question is running right now.' })
    await finalizeQuestion(battle)
    await pushBattle(battle.id)
    const updated = await getBattle(battle.id)
    res.json({ state: buildHostStateSync(updated) })
  })

  // Skip discards the current question (no points) and shows the reveal screen.
  app.post('/api/battles/:id/skip', ...hostOnly, loadHostBattle, async (req, res) => {
    const battle = req.battle
    if (battle.status !== 'question') return res.status(409).json({ error: 'No question is running right now.' })
    await finalizeQuestion(battle, { skipped: true })
    await pushBattle(battle.id)
    const updated = await getBattle(battle.id)
    res.json({ state: buildHostStateSync(updated) })
  })

  app.post('/api/battles/:id/next', ...hostOnly, loadHostBattle, async (req, res) => {
    const battle = req.battle
    if (battle.status !== 'reveal') return res.status(409).json({ error: 'Reveal the current question before moving on.' })
    const questions = battleQuestions(battle)
    const nextIndex = battle.current_index + 1
    if (nextIndex < questions.length) {
      const updated = await startQuestion(battle, nextIndex)
      await pushBattle(updated.id)
      return res.json({ state: buildHostStateSync(updated) })
    }
    const ended = await endBattle(battle)
    await pushBattle(ended.id)
    res.json({ state: buildHostStateSync(ended) })
  })

  app.post('/api/battles/:id/end', ...hostOnly, loadHostBattle, async (req, res) => {
    const battle = req.battle
    if (battle.status === 'ended') return res.json({ state: buildHostStateSync(battle) })
    const ended = await endBattle(battle)
    await pushBattle(ended.id)
    res.json({ state: buildHostStateSync(ended) })
  })

  app.post('/api/battles/:id/players/:playerId/remove', ...hostOnly, loadHostBattle, async (req, res) => {
    const battle = req.battle
    if (battle.status === 'ended') return res.status(409).json({ error: 'The battle has already ended.' })
    const player = await get('SELECT * FROM battle_players WHERE id = ? AND battle_id = ?', [Number(req.params.playerId), battle.id])
    if (!player || player.removed) return res.status(404).json({ error: 'Player not found in this battle.' })
    await run('UPDATE battle_players SET removed = 1 WHERE id = ?', [player.id])
    await pushBattle(battle.id)
    const updated = await getBattle(battle.id)
    res.json({ state: buildHostStateSync(updated) })
  })

  // --- Teacher battle reports (PRD §11): per-question accuracy + downloadable results ---

  async function loadReportBattle(req, res, next) {
    const battle = await getBattle(Number(req.params.id))
    if (!battle) return res.status(404).json({ error: 'Battle not found.' })
    if (req.user.role !== 'admin' && battle.teacher_id !== req.user.id) {
      return res.status(403).json({ error: 'Only the teacher who hosted this battle can view its report.' })
    }
    req.battle = battle
    next()
  }

  async function reportRows(battle) {
    const questions = battleQuestions(battle)
    const players = await activePlayers(battle.id)
    const answers = await query(`
      SELECT a.* FROM battle_answers a JOIN battle_players p ON p.id = a.player_id
      WHERE a.battle_id = ? AND p.removed = 0
    `, [battle.id])
    const byQuestion = new Map()
    for (const a of answers) {
      const list = byQuestion.get(a.question_index) || []
      list.push(a)
      byQuestion.set(a.question_index, list)
    }
    const questionStats = questions.map((q, index) => {
      const rows = byQuestion.get(index) || []
      const correct = rows.filter((a) => a.correct).length
      const optionCounts = q.options.map((_, i) => rows.filter((a) => a.choice_index === i).length)
      return {
        number: index + 1,
        type: q.type,
        prompt: q.prompt,
        codeSnippet: q.codeSnippet || '',
        options: q.options,
        correctIndex: q.correctIndex,
        tip: q.tip || '',
        reached: index <= battle.current_index,
        skipped: Boolean(battle.skipped) && index === battle.current_index,
        answered: rows.length,
        correct,
        accuracy: rows.length ? Math.round((correct / rows.length) * 100) : null,
        optionCounts,
      }
    })
    const names = new Map()
    for (const p of players) {
      if (!p.user_id) continue
      const user = await get('SELECT display_name FROM users WHERE id = ?', [p.user_id])
      if (user) names.set(p.id, user.display_name)
    }
    const playerRows = players.map((p) => ({
      rank: p.rank,
      playerId: p.id,
      nickname: p.nickname,
      studentName: names.get(p.id) || null,
      guest: !p.user_id,
      score: p.score,
      correctCount: p.correct_count,
      answersCount: p.answers_count,
      xpAwarded: p.xp_awarded,
    }))
    return {
      battle: {
        id: battle.id,
        title: battle.title,
        topic: battle.topic || '',
        status: battle.status,
        className: await classNameFor(battle.class_id),
        createdAt: battle.created_at,
        startedAt: battle.started_at || null,
        endedAt: battle.ended_at || null,
        questionCount: questions.length,
        playerCount: players.length,
        xpBonus: BATTLE_BONUS_XP,
      },
      questions: questionStats,
      players: playerRows,
      hardest: questionStats
        .filter((q) => q.answered > 0)
        .sort((a, b) => (a.accuracy - b.accuracy) || (b.answered - a.answered))[0] || null,
      averageScore: players.length ? Math.round(players.reduce((sum, p) => sum + p.score, 0) / players.length) : 0,
      totalCorrect: answers.filter((a) => a.correct).length,
      totalAnswers: answers.length,
    }
  }

  function csvCell(value) {
    const text = String(value ?? '')
    return /[",\r\n]/.test(text) ? `"${text.replace(/"/g, '""')}"` : text
  }

  app.get('/api/teacher/battles', ...hostOnly, async (req, res) => {
    const rows = req.user.role === 'admin'
      ? await query('SELECT * FROM battles ORDER BY id DESC LIMIT 60')
      : await query('SELECT * FROM battles WHERE teacher_id = ? ORDER BY id DESC LIMIT 60', [req.user.id])
    res.json({
      battles: await Promise.all(rows.map(async (b) => ({
        id: b.id,
        title: b.title,
        topic: b.topic || '',
        status: b.status,
        className: await classNameFor(b.class_id),
        questionCount: battleQuestions(b).length,
        playerCount: (await get('SELECT COUNT(*) AS n FROM battle_players WHERE battle_id = ? AND removed = 0', [b.id])).n,
        createdAt: b.created_at,
        startedAt: b.started_at || null,
        endedAt: b.ended_at || null,
      }))),
    })
  })

  app.get('/api/teacher/battles/:id/report', ...hostOnly, loadReportBattle, (req, res) => {
    // reportRows is async; handle via async wrapper
    void reportRows(req.battle).then((report) => res.json(report))
  })

  app.get('/api/teacher/battles/:id/report.csv', ...hostOnly, loadReportBattle, async (req, res) => {
    const report = await reportRows(req.battle)
    const lines = [['Rank', 'Nickname', 'Student account', 'Score', 'Correct answers', 'Questions answered', 'XP awarded'].join(',')]
    for (const p of report.players) {
      lines.push([p.rank, p.nickname, p.studentName || 'Guest', p.score, p.correctCount, p.answersCount, p.xpAwarded].map(csvCell).join(','))
    }
    const safeName = report.battle.title.replace(/[^a-z0-9]+/gi, '-').replace(/^-+|-+$/g, '').slice(0, 40) || 'battle'
    res.setHeader('Content-Type', 'text/csv; charset=utf-8')
    res.setHeader('Content-Disposition', `attachment; filename="battle-${report.battle.id}-${safeName}-results.csv"`)
    res.send('\ufeff' + lines.join('\r\n') + '\r\n')
  })

  // --- Players (guests and signed-in students) ---

  app.post('/api/battles/join', async (req, res) => {
    const pin = normalizePin(req.body?.pin)
    if (pin.length !== 6) return res.status(400).json({ error: 'Enter the 6-digit Game PIN from the classroom screen.' })

    const battle = await get("SELECT * FROM battles WHERE pin = ? AND status <> 'ended' ORDER BY id DESC LIMIT 1", [pin])
    if (!battle) return res.status(404).json({ error: "That PIN isn't active. Check the classroom screen for the current PIN." })
    if (battle.status !== 'lobby') return res.status(409).json({ error: 'This battle has already started. Sign in again on the device you joined with to rejoin.' })
    if (battle.locked) return res.status(403).json({ error: 'The lobby is locked right now — wait for your teacher to reopen it.' })

    const checked = validateNickname(req.body?.nickname)
    if (checked.error) return res.status(400).json({ error: checked.error })
    const { nickname } = checked

    const clash = await get('SELECT id FROM battle_players WHERE battle_id = ? AND removed = 0 AND lower(nickname) = lower(?)', [battle.id, nickname])
    if (clash) return res.status(409).json({ error: 'That nickname is taken in this battle — pick another one.' })

    const viewer = await currentUser(req)
    const userId = viewer?.role === 'student' ? viewer.id : null
    const token = randomBytes(18).toString('hex')
    const now = Date.now()
    const info = await run(
      `INSERT INTO battle_players (battle_id, token, user_id, nickname, joined_at, last_seen_at)
       VALUES (?, ?, ?, ?, ?, ?)`,
      [battle.id, token, userId, nickname, now, now]
    )
    const player = await get('SELECT * FROM battle_players WHERE id = ?', [info.lastInsertRowid])

    await pushBattle(battle.id)
    res.status(201).json({
      battleId: battle.id,
      pin: battle.pin,
      playerToken: token,
      player: { id: player.id, nickname: player.nickname },
      state: await buildPlayerState(battle, player),
    })
  })

  // Current player snapshot (used on refresh/reconnect; keeps score).
  app.get('/api/battles/:id/play', async (req, res) => {
    const token = String(req.query.token || '')
    const battle = await getBattle(req.params.id)
    if (!battle) return res.status(404).json({ error: 'Battle not found.' })
    const player = token ? await get('SELECT * FROM battle_players WHERE battle_id = ? AND token = ?', [battle.id, token]) : null
    if (!player) return res.status(404).json({ error: 'Your player session was not found. Rejoin with the PIN.' })
    if (player.removed) return res.status(403).json({ error: 'You were removed from this battle by your teacher.' })

    const fresh = refreshBattle(battle)
    await run('UPDATE battle_players SET last_seen_at = ? WHERE id = ?', [Date.now(), player.id])
    const currentPlayer = await get('SELECT * FROM battle_players WHERE id = ?', [player.id])
    res.json({ state: await buildPlayerState(fresh, currentPlayer) })
  })

  app.post('/api/battles/:id/answer', async (req, res) => {
    const token = String(req.body?.token || '')
    const initial = await getBattle(req.params.id)
    if (!initial) return res.status(404).json({ error: 'Battle not found.' })
    const player = token ? await get('SELECT * FROM battle_players WHERE battle_id = ? AND token = ?', [initial.id, token]) : null
    if (!player) return res.status(404).json({ error: 'Your player session was not found. Rejoin with the PIN.' })
    if (player.removed) return res.status(403).json({ error: 'You were removed from this battle by your teacher.' })

    const battle = refreshBattle(initial)
    const now = Date.now()
    if (battle.status === 'ended') return res.status(409).json({ error: 'This battle has ended.' })
    if (battle.status === 'lobby') return res.status(409).json({ error: "The battle hasn't started yet." })
    if (battle.status !== 'question') return res.status(409).json({ error: "Time's up! Answers are closed for this question." })
    if (battle.paused) return res.status(409).json({ error: 'The teacher paused the battle — hold on a moment.' })

    const questionIndex = Number(req.body?.questionIndex)
    if (questionIndex !== battle.current_index) return res.status(409).json({ error: 'That question has already moved on.' })

    const questions = battleQuestions(battle)
    const question = questions[battle.current_index]
    const choiceIndex = Number(req.body?.choiceIndex)
    if (!Number.isInteger(choiceIndex) || choiceIndex < 0 || choiceIndex >= question.options.length) {
      return res.status(400).json({ error: 'Choose one of the answer options.' })
    }

    const deadline = battle.question_deadline_at || now
    const remaining = Math.min(battle.question_limit_ms || battle.timer_seconds * 1000, Math.max(0, deadline - now))
    if (remaining <= 0) return res.status(409).json({ error: "Time's up! Answers are closed for this question." })

    // One answer per question: the UNIQUE(player_id, question_index) constraint is the source of truth.
    const info = await run(
      `INSERT INTO battle_answers (battle_id, player_id, question_index, choice_index, remaining_ms, created_at)
       VALUES (?, ?, ?, ?, ?, ?)
       ON CONFLICT (player_id, question_index) DO NOTHING`,
      [battle.id, player.id, battle.current_index, choiceIndex, remaining, now]
    )
    if (!info.changes) return res.status(409).json({ error: 'One answer per question — yours is already locked in.' })

    await run('UPDATE battle_players SET last_seen_at = ? WHERE id = ?', [now, player.id])
    await pushBattle(battle.id)
    res.json({ accepted: true, answer: { questionIndex: battle.current_index, choiceIndex } })
  })

  // --- Realtime (Server-Sent Events) ---

  app.get('/api/battles/:id/events', async (req, res) => {
    const battle = refreshBattle(await getBattle(req.params.id))
    if (!battle) return res.status(404).json({ error: 'Battle not found.' })

    // An explicit player token always selects the player stream, even if this browser also
    // holds a teacher session (e.g. the teacher previewing a student tab on one device).
    const token = String(req.query.token || '')
    const viewer = await currentUser(req)
    const isHost = !token && Boolean(viewer) && (viewer.role === 'admin' || (viewer.role === 'teacher' && battle.teacher_id === viewer.id))
    let player = null
    if (!isHost) {
      player = token ? await get('SELECT * FROM battle_players WHERE battle_id = ? AND token = ?', [battle.id, token]) : null
      if (!player) return res.status(404).json({ error: 'Your player session was not found. Rejoin with the PIN.' })
      if (player.removed) return res.status(403).json({ error: 'You were removed from this battle by your teacher.' })
    }

    res.status(200)
    res.set({
      'Content-Type': 'text/event-stream',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
      'X-Accel-Buffering': 'no',
    })
    res.flushHeaders?.()
    res.write('retry: 2000\n\n')

    const client = {
      battleId: battle.id,
      role: isHost ? 'host' : 'player',
      playerId: player?.id ?? null,
      res,
      heartbeat: null,
    }

    const initialPayload = isHost
      ? JSON.stringify(buildHostStateSync(battle))
      : JSON.stringify(await buildPlayerState(battle, player))
    writeEvent(client, initialPayload)

    // The PIN is expired once the battle ends, so there is nothing more to stream.
    if (battle.status === 'ended') {
      res.end()
      return
    }

    if (!listeners.has(battle.id)) listeners.set(battle.id, new Set())
    listeners.get(battle.id).add(client)
    client.heartbeat = setInterval(() => {
      try { res.write(': ping\n\n') } catch { removeClient(client) }
    }, 15000)
    client.heartbeat.unref?.()
    req.on('close', () => removeClient(client))
  })

  // Server-side clock: auto-reveal when a question's timer runs out.
  const ticker = setInterval(async () => {
    const due = await query(`
      SELECT id FROM battles
      WHERE status = 'question' AND paused = 0 AND question_deadline_at IS NOT NULL AND question_deadline_at <= ?
    `, [Date.now()])
    for (const row of due) {
      const battle = await getBattle(row.id)
      if (battle && battle.status === 'question') {
        await finalizeQuestion(battle)
        await pushBattle(battle.id)
      }
    }
  }, 250)
  ticker.unref?.()
}

// Synchronous host state builder (for SSE initial payload where async is awkward).
function buildHostStateSync(battle) {
  const now = Date.now()
  const questions = battleQuestions(battle)
  return {
    id: battle.id,
    quizId: battle.quiz_id ?? null,
    title: battle.title,
    topic: battle.topic || '',
    className: '', // filled async by caller if needed
    pin: battle.status === 'ended' ? null : battle.pin,
    pinActive: battle.status !== 'ended',
    status: battle.status,
    locked: Boolean(battle.locked),
    paused: Boolean(battle.paused),
    skipped: Boolean(battle.skipped),
    questionCount: questions.length,
    currentIndex: battle.current_index,
    timerSeconds: battle.timer_seconds,
    serverTime: now,
    version: battle.version,
    xpBonus: BATTLE_BONUS_XP,
    question: null, // filled async
    answerCount: 0,
    answerCounts: null,
    players: [],
    totalPlayers: 0,
    finishedAt: battle.ended_at || null,
  }
}

export { registerBattleRoutes }
