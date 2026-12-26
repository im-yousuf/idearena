import { db, publicUser } from './db.js'
import { hashPassword } from './auth.js'

function ensureUser({ role, username, email, displayName, password, approved = 1 }) {
  const existing = db.prepare('SELECT * FROM users WHERE username = ? OR email = ?').get(username || null, email || null)
  if (existing) return existing
  const info = db.prepare(`
    INSERT INTO users (role, username, email, display_name, password_hash, approved)
    VALUES (?, ?, ?, ?, ?, ?)
  `).run(role, username || null, email || null, displayName, hashPassword(password), approved)
  return db.prepare('SELECT * FROM users WHERE id = ?').get(info.lastInsertRowid)
}

const adminPassword = process.env.IDEARENA_ADMIN_PASSWORD || 'AdminPass123!'
const admin = ensureUser({ role: 'admin', username: 'admin', email: 'admin@idearena.local', displayName: 'IDEArena Admin', password: adminPassword })
const teacher = ensureUser({ role: 'teacher', email: 'teacher@college.edu', displayName: 'Ms. Rivera', password: 'TeachPass123!' })
ensureUser({ role: 'teacher', email: 'pending@college.edu', displayName: 'Mr. Patel', password: 'PendingPass123!', approved: 0 })

let klass = db.prepare('SELECT * FROM classes WHERE join_code = ?').get('482910')
if (!klass) {
  const info = db.prepare('INSERT INTO classes (name, join_code, teacher_id) VALUES (?, ?, ?)').run('CS 101 · Section A', '482910', teacher.id)
  klass = db.prepare('SELECT * FROM classes WHERE id = ?').get(info.lastInsertRowid)
}

const students = [
  { username: 'mayalin', displayName: 'Maya Lin', password: 'LearnPass123!', xp: 620, streak: 3, dailyXp: 50 },
  { username: 'arjun', displayName: 'Arjun Rao', password: 'LearnPass123!', xp: 340, streak: 2, dailyXp: 0 },
  { username: 'sofia', displayName: 'Sofia Chen', password: 'LearnPass123!', xp: 180, streak: 1, dailyXp: 30 },
]

for (const s of students) {
  const user = ensureUser({ role: 'student', username: s.username, displayName: s.displayName, password: s.password })
  db.prepare('UPDATE users SET xp = ?, streak = ?, daily_xp = ? WHERE id = ?').run(s.xp, s.streak, s.dailyXp, user.id)
  db.prepare('INSERT OR IGNORE INTO class_members (class_id, student_id) VALUES (?, ?)').run(klass.id, user.id)
  if (s.username === 'mayalin') {
    db.prepare('INSERT OR IGNORE INTO lesson_progress (student_id, lesson_number, completed_steps, completed, xp_awarded) VALUES (?, ?, 5, 1, 100)').run(user.id, 1)
    db.prepare('INSERT OR IGNORE INTO lesson_progress (student_id, lesson_number, completed_steps, completed, xp_awarded) VALUES (?, ?, 5, 1, 100)').run(user.id, 2)
  }
}

if (!db.prepare("SELECT id FROM assignments WHERE class_id = ? AND kind = 'lesson' AND target_number = 3").get(klass.id)) {
  db.prepare('INSERT INTO assignments (class_id, kind, target_number, due_date) VALUES (?, ?, ?, ?)')
    .run(klass.id, 'lesson', 3, new Date(Date.now() + 5 * 86400_000).toISOString().slice(0, 10))
}

// Demo quiz for hosting live battles (mirrors the Stitch "Python Loops Blitz" screens).
const demoQuizTitle = 'Python Loops Blitz'
const demoQuestion = (type, prompt, codeSnippet, options, correctIndex, tip) => ({ type, prompt, codeSnippet, options, correctIndex, tip })
const demoQuestions = [
  demoQuestion('predict_output', 'What does this Python loop print?', 'for x in range(1, 4):\n    print(x, end=" ")', ['1 2 3', '0 1 2 3', '1 2 3 4', '0 1 2'], 0, 'range(1, 4) starts at 1 and stops right before 4!'),
  demoQuestion('multiple_choice', 'How many times does this loop repeat?', 'for i in range(5):\n    print(i)', ['5 times', '4 times', '6 times', '0 times'], 0, 'range(5) counts 0, 1, 2, 3, 4 — that is five values.'),
  demoQuestion('true_false', 'True or False: range(2, 6) includes the number 6.', '', ['True', 'False'], 1, 'The stop value in range() is never included.'),
  demoQuestion('predict_output', 'What does this loop print?', 'total = 0\nfor n in range(1, 5):\n    total = total + n\nprint(total)', ['10', '9', '15', '4'], 0, '1 + 2 + 3 + 4 = 10.'),
  demoQuestion('multiple_choice', 'Which loop prints "hi" three times?', '', ["for i in range(3):\n    print('hi')", "for i in range(4):\n    print('hi')", "while range(3):\n    print('hi')", "print('hi', 3)"], 0, 'range(3) repeats the indented body three times.'),
  demoQuestion('fix_bug', 'This loop should print 0, 1, 2 but it crashes. Which fix works?', 'for i in range(3)\n    print(i)', ['Add a colon after range(3):', 'Remove the indentation from print(i)', 'Change range(3) to range(2)', "Change print(i) to print('i')"], 0, 'A for loop header always ends with a colon (:).'),
  demoQuestion('predict_output', 'What does this loop print?', 'for x in range(1, 6, 2):\n    print(x, end=" ")', ['1 3 5', '1 2 3 4 5', '1 2 3', '2 4 6'], 0, 'The third value in range() is the step — it adds 2 each time.'),
  demoQuestion('true_false', 'True or False: a for loop can repeat the same indented lines without copying them.', '', ['True', 'False'], 0, 'The indented block is written once and repeated on every loop pass.'),
  demoQuestion('predict_output', 'What does this loop print?', 'for ch in "Py":\n    print(ch)', ['P\ny', 'P y', 'Py\nPy', 'P'], 0, 'A for loop over a string visits one character at a time.'),
  demoQuestion('multiple_choice', 'What is the last value printed by this loop?', 'for n in range(3, 9, 3):\n    print(n, end=" ")', ['6', '9', '3', '8'], 0, 'range(3, 9, 3) gives 3, 6 — it stops before 9.'),
]
if (!db.prepare('SELECT id FROM quizzes WHERE teacher_id = ? AND title = ?').get(teacher.id, demoQuizTitle)) {
  db.exec('BEGIN')
  try {
    const quizInfo = db.prepare(`
      INSERT INTO quizzes (teacher_id, title, description, class_id, timer_seconds) VALUES (?, ?, ?, ?, ?)
    `).run(teacher.id, demoQuizTitle, 'for-loops & range()', klass.id, 20)
    const insertQuestion = db.prepare(`
      INSERT INTO quiz_questions (quiz_id, position, type, prompt, code_snippet, options, correct_index, tip)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `)
    demoQuestions.forEach((q, index) => {
      insertQuestion.run(quizInfo.lastInsertRowid, index, q.type, q.prompt, q.codeSnippet, JSON.stringify(q.options), q.correctIndex, q.tip)
    })
    db.exec('COMMIT')
  } catch (err) {
    db.exec('ROLLBACK')
    throw err
  }
}

console.log('Seeded IDEArena dev data:')
console.log(`  Admin:   admin@idearena.local / ${adminPassword}`)
console.log('  Teacher: teacher@college.edu / TeachPass123!')
console.log('  Pending: pending@college.edu / PendingPass123! (awaiting approval)')
console.log('  Student: mayalin / LearnPass123! (also arjun, sofia)')
console.log(`  Class:   ${klass.name} (join code ${klass.join_code})`)
console.log(`  Quiz:    ${demoQuizTitle} (10 questions, 20s each — ready to host)`)
console.log(`  User preview: ${JSON.stringify(publicUser(teacher))}`)
