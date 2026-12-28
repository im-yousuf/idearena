/**
 * Database access layer — dual mode.
 *
 * Production (Vercel + Supabase): connects to Supabase PostgreSQL via `pg` pool
 * when DATABASE_URL is set.
 * Local dev: falls back to node:sqlite (file-based) so you can develop without
 * a Supabase project.
 *
 * All methods are async. The interface mirrors the old sqlite API:
 *   db.query(sql, params)      -> rows[]
 *   db.get(sql, params)        -> row | undefined
 *   db.run(sql, params)        -> { changes, lastInsertRowid }
 *   db.exec(sql)               -> void
 *   db.transaction(fn)         -> runs fn with a client/connection
 */

import { mkdirSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))

// ---------------------------------------------------------------------------
// Detect backend
// ---------------------------------------------------------------------------
const DATABASE_URL = process.env.DATABASE_URL
const PG_HOST = process.env.PGHOST
const PG_PORT = process.env.PGPORT
const PG_DATABASE = process.env.PGDATABASE
const PG_USER = process.env.PGUSER
const PG_PASSWORD = process.env.PGPASSWORD

// Use PG if DATABASE_URL is set, or if individual PG* env vars are provided
const USE_PG = Boolean(DATABASE_URL || PG_HOST || PG_PASSWORD)

let pool = null
if (USE_PG) {
  const { Pool } = await import('pg')
  const poolConfig = {
    ssl: { rejectUnauthorized: false }, // Supabase requires SSL
    max: 1, // Transaction pooler (PgBouncer) supports only one connection at a time
    idleTimeoutMillis: 30_000,
    prepare: false, // PgBouncer transaction mode doesn't support prepared statements
  }
  if (DATABASE_URL) {
    poolConfig.connectionString = DATABASE_URL
  } else {
    poolConfig.host = PG_HOST
    poolConfig.port = parseInt(PG_PORT || '5432')
    poolConfig.database = PG_DATABASE
    poolConfig.user = PG_USER
    poolConfig.password = PG_PASSWORD
  }
  pool = new Pool(poolConfig)
}

// ---------------------------------------------------------------------------
// SQLite fallback (local development)
// ---------------------------------------------------------------------------
let sqlite = null
if (!USE_PG) {
  const { DatabaseSync } = await import('node:sqlite')
  const dbPath = process.env.IDEARENA_DB || join(here, '..', 'data', 'idearena.db')
  mkdirSync(dirname(dbPath), { recursive: true })
  sqlite = new DatabaseSync(dbPath)
  sqlite.exec('PRAGMA foreign_keys = ON')
}

// ---------------------------------------------------------------------------
// Schema (PostgreSQL)
// ---------------------------------------------------------------------------
const SCHEMA_PG = `
CREATE TABLE IF NOT EXISTS users (
  id SERIAL PRIMARY KEY,
  role TEXT NOT NULL CHECK (role IN ('student', 'teacher', 'admin')),
  username TEXT UNIQUE,
  email TEXT UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  approved INTEGER NOT NULL DEFAULT 1,
  suspended INTEGER NOT NULL DEFAULT 0,
  xp INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  daily_xp INTEGER NOT NULL DEFAULT 0,
  daily_goal INTEGER NOT NULL DEFAULT 150,
  created_at TEXT NOT NULL DEFAULT (NOW()::text)
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (NOW()::text)
);

CREATE TABLE IF NOT EXISTS classes (
  id SERIAL PRIMARY KEY,
  name TEXT NOT NULL,
  join_code TEXT NOT NULL UNIQUE,
  teacher_id INTEGER NOT NULL REFERENCES users(id),
  leaderboard_enabled INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (NOW()::text)
);

CREATE TABLE IF NOT EXISTS class_members (
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at TEXT NOT NULL DEFAULT (NOW()::text),
  PRIMARY KEY (class_id, student_id)
);

CREATE TABLE IF NOT EXISTS lesson_progress (
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_number INTEGER NOT NULL,
  completed_steps INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 0,
  xp_awarded INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (NOW()::text),
  PRIMARY KEY (student_id, lesson_number)
);

CREATE TABLE IF NOT EXISTS attempts (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_number INTEGER NOT NULL,
  step_index INTEGER NOT NULL,
  code TEXT NOT NULL,
  passed INTEGER NOT NULL DEFAULT 0,
  hints_used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (NOW()::text)
);

CREATE TABLE IF NOT EXISTS game_progress (
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game TEXT NOT NULL,
  level_number INTEGER NOT NULL,
  stars INTEGER NOT NULL DEFAULT 0,
  best_lines INTEGER,
  best_steps INTEGER,
  hints_used INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT NOT NULL DEFAULT (NOW()::text),
  PRIMARY KEY (student_id, game, level_number)
);

CREATE TABLE IF NOT EXISTS assignments (
  id SERIAL PRIMARY KEY,
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('lesson', 'game')),
  target_number INTEGER NOT NULL,
  game TEXT,
  due_date TEXT,
  created_at TEXT NOT NULL DEFAULT (NOW()::text)
);

CREATE TABLE IF NOT EXISTS hint_reports (
  id SERIAL PRIMARY KEY,
  lesson_number INTEGER NOT NULL,
  step_index INTEGER NOT NULL,
  hint_level INTEGER NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (NOW()::text)
);

CREATE TABLE IF NOT EXISTS notifications (
  id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  message TEXT NOT NULL,
  read INTEGER NOT NULL DEFAULT 0,
  dedupe_key TEXT,
  created_at TEXT NOT NULL DEFAULT (NOW()::text)
);

CREATE TABLE IF NOT EXISTS quizzes (
  id SERIAL PRIMARY KEY,
  teacher_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  class_id INTEGER REFERENCES classes(id) ON DELETE SET NULL,
  timer_seconds INTEGER NOT NULL DEFAULT 20,
  source_quiz_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (NOW()::text),
  updated_at TEXT NOT NULL DEFAULT (NOW()::text)
);

CREATE TABLE IF NOT EXISTS quiz_questions (
  id SERIAL PRIMARY KEY,
  quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  type TEXT NOT NULL,
  prompt TEXT NOT NULL,
  code_snippet TEXT NOT NULL DEFAULT '',
  options TEXT NOT NULL,
  correct_index INTEGER NOT NULL,
  tip TEXT NOT NULL DEFAULT '',
  time_limit_sec INTEGER,
  created_at TEXT NOT NULL DEFAULT (NOW()::text),
  updated_at TEXT NOT NULL DEFAULT (NOW()::text)
);

CREATE TABLE IF NOT EXISTS battles (
  id SERIAL PRIMARY KEY,
  quiz_id INTEGER REFERENCES quizzes(id) ON DELETE SET NULL,
  teacher_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  class_id INTEGER REFERENCES classes(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  topic TEXT NOT NULL DEFAULT '',
  timer_seconds INTEGER NOT NULL DEFAULT 20,
  questions TEXT NOT NULL,
  pin TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'lobby' CHECK (status IN ('lobby', 'question', 'reveal', 'ended')),
  locked INTEGER NOT NULL DEFAULT 0,
  current_index INTEGER NOT NULL DEFAULT -1,
  question_started_at BIGINT,
  question_deadline_at BIGINT,
  question_limit_ms INTEGER,
  paused INTEGER NOT NULL DEFAULT 0,
  paused_remaining_ms INTEGER,
  skipped INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 0,
  created_at BIGINT NOT NULL,
  started_at BIGINT,
  ended_at BIGINT
);

CREATE TABLE IF NOT EXISTS battle_players (
  id SERIAL PRIMARY KEY,
  battle_id INTEGER NOT NULL REFERENCES battles(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  nickname TEXT NOT NULL,
  joined_at BIGINT NOT NULL,
  last_seen_at BIGINT NOT NULL,
  removed INTEGER NOT NULL DEFAULT 0,
  score INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  answers_count INTEGER NOT NULL DEFAULT 0,
  xp_awarded INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS battle_answers (
  id SERIAL PRIMARY KEY,
  battle_id INTEGER NOT NULL REFERENCES battles(id) ON DELETE CASCADE,
  player_id INTEGER NOT NULL REFERENCES battle_players(id) ON DELETE CASCADE,
  question_index INTEGER NOT NULL,
  choice_index INTEGER NOT NULL,
  correct INTEGER NOT NULL DEFAULT 0,
  points INTEGER NOT NULL DEFAULT 0,
  remaining_ms INTEGER NOT NULL DEFAULT 0,
  created_at BIGINT NOT NULL,
  UNIQUE (player_id, question_index)
);

CREATE TABLE IF NOT EXISTS user_settings (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (NOW()::text)
);

CREATE TABLE IF NOT EXISTS user_badges (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_id TEXT NOT NULL,
  earned_at TEXT NOT NULL DEFAULT (NOW()::text),
  PRIMARY KEY (user_id, badge_id)
);

CREATE TABLE IF NOT EXISTS problem_reports (
  id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  category TEXT NOT NULL,
  message TEXT NOT NULL,
  page TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (NOW()::text)
);

CREATE TABLE IF NOT EXISTS content_overrides (
  kind TEXT NOT NULL CHECK (kind IN ('lesson', 'game')),
  ref_id INTEGER NOT NULL,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (NOW()::text),
  PRIMARY KEY (kind, ref_id)
);

CREATE TABLE IF NOT EXISTS gallery_artworks (
  id SERIAL PRIMARY KEY,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  tiles TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TEXT NOT NULL DEFAULT (NOW()::text),
  reviewed_at TEXT,
  reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);
`

// ---------------------------------------------------------------------------
// Schema (SQLite)
// ---------------------------------------------------------------------------
const SCHEMA_SQLITE = `
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  role TEXT NOT NULL CHECK (role IN ('student', 'teacher', 'admin')),
  username TEXT UNIQUE,
  email TEXT UNIQUE,
  display_name TEXT NOT NULL,
  password_hash TEXT NOT NULL,
  approved INTEGER NOT NULL DEFAULT 1,
  suspended INTEGER NOT NULL DEFAULT 0,
  xp INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  daily_xp INTEGER NOT NULL DEFAULT 0,
  daily_goal INTEGER NOT NULL DEFAULT 150,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS sessions (
  token TEXT PRIMARY KEY,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  expires_at TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS classes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  name TEXT NOT NULL,
  join_code TEXT NOT NULL UNIQUE,
  teacher_id INTEGER NOT NULL REFERENCES users(id),
  leaderboard_enabled INTEGER NOT NULL DEFAULT 1,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS class_members (
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  joined_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (class_id, student_id)
);

CREATE TABLE IF NOT EXISTS lesson_progress (
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_number INTEGER NOT NULL,
  completed_steps INTEGER NOT NULL DEFAULT 0,
  completed INTEGER NOT NULL DEFAULT 0,
  xp_awarded INTEGER NOT NULL DEFAULT 0,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (student_id, lesson_number)
);

CREATE TABLE IF NOT EXISTS attempts (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  lesson_number INTEGER NOT NULL,
  step_index INTEGER NOT NULL,
  code TEXT NOT NULL,
  passed INTEGER NOT NULL DEFAULT 0,
  hints_used INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS game_progress (
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  game TEXT NOT NULL,
  level_number INTEGER NOT NULL,
  stars INTEGER NOT NULL DEFAULT 0,
  best_lines INTEGER,
  best_steps INTEGER,
  hints_used INTEGER NOT NULL DEFAULT 0,
  completed_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (student_id, game, level_number)
);

CREATE TABLE IF NOT EXISTS assignments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  kind TEXT NOT NULL CHECK (kind IN ('lesson', 'game')),
  target_number INTEGER NOT NULL,
  game TEXT,
  due_date TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS hint_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  lesson_number INTEGER NOT NULL,
  step_index INTEGER NOT NULL,
  hint_level INTEGER NOT NULL,
  reason TEXT NOT NULL,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS notifications (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  kind TEXT NOT NULL,
  message TEXT NOT NULL,
  read INTEGER NOT NULL DEFAULT 0,
  dedupe_key TEXT,
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS quizzes (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  teacher_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  description TEXT NOT NULL DEFAULT '',
  class_id INTEGER REFERENCES classes(id) ON DELETE SET NULL,
  timer_seconds INTEGER NOT NULL DEFAULT 20,
  source_quiz_id INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS quiz_questions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quiz_id INTEGER NOT NULL REFERENCES quizzes(id) ON DELETE CASCADE,
  position INTEGER NOT NULL DEFAULT 0,
  type TEXT NOT NULL,
  prompt TEXT NOT NULL,
  code_snippet TEXT NOT NULL DEFAULT '',
  options TEXT NOT NULL,
  correct_index INTEGER NOT NULL,
  tip TEXT NOT NULL DEFAULT '',
  time_limit_sec INTEGER,
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS battles (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  quiz_id INTEGER REFERENCES quizzes(id) ON DELETE SET NULL,
  teacher_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  class_id INTEGER REFERENCES classes(id) ON DELETE SET NULL,
  title TEXT NOT NULL,
  topic TEXT NOT NULL DEFAULT '',
  timer_seconds INTEGER NOT NULL DEFAULT 20,
  questions TEXT NOT NULL,
  pin TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'lobby' CHECK (status IN ('lobby', 'question', 'reveal', 'ended')),
  locked INTEGER NOT NULL DEFAULT 0,
  current_index INTEGER NOT NULL DEFAULT -1,
  question_started_at BIGINT,
  question_deadline_at BIGINT,
  question_limit_ms INTEGER,
  paused INTEGER NOT NULL DEFAULT 0,
  paused_remaining_ms INTEGER,
  skipped INTEGER NOT NULL DEFAULT 0,
  version INTEGER NOT NULL DEFAULT 0,
  created_at BIGINT NOT NULL,
  started_at BIGINT,
  ended_at BIGINT
);

CREATE TABLE IF NOT EXISTS battle_players (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  battle_id INTEGER NOT NULL REFERENCES battles(id) ON DELETE CASCADE,
  token TEXT NOT NULL UNIQUE,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  nickname TEXT NOT NULL,
  joined_at BIGINT NOT NULL,
  last_seen_at BIGINT NOT NULL,
  removed INTEGER NOT NULL DEFAULT 0,
  score INTEGER NOT NULL DEFAULT 0,
  correct_count INTEGER NOT NULL DEFAULT 0,
  streak INTEGER NOT NULL DEFAULT 0,
  answers_count INTEGER NOT NULL DEFAULT 0,
  xp_awarded INTEGER NOT NULL DEFAULT 0
);

CREATE TABLE IF NOT EXISTS battle_answers (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  battle_id INTEGER NOT NULL REFERENCES battles(id) ON DELETE CASCADE,
  player_id INTEGER NOT NULL REFERENCES battle_players(id) ON DELETE CASCADE,
  question_index INTEGER NOT NULL,
  choice_index INTEGER NOT NULL,
  correct INTEGER NOT NULL DEFAULT 0,
  points INTEGER NOT NULL DEFAULT 0,
  remaining_ms INTEGER NOT NULL DEFAULT 0,
  created_at BIGINT NOT NULL,
  UNIQUE (player_id, question_index)
);

CREATE TABLE IF NOT EXISTS user_settings (
  user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  data TEXT NOT NULL DEFAULT '{}',
  updated_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS user_badges (
  user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  badge_id TEXT NOT NULL,
  earned_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (user_id, badge_id)
);

CREATE TABLE IF NOT EXISTS problem_reports (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  user_id INTEGER REFERENCES users(id) ON DELETE SET NULL,
  category TEXT NOT NULL,
  message TEXT NOT NULL,
  page TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE TABLE IF NOT EXISTS content_overrides (
  kind TEXT NOT NULL CHECK (kind IN ('lesson', 'game')),
  ref_id INTEGER NOT NULL,
  data TEXT NOT NULL,
  updated_at TEXT NOT NULL DEFAULT (datetime('now')),
  PRIMARY KEY (kind, ref_id)
);

CREATE TABLE IF NOT EXISTS gallery_artworks (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  student_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  class_id INTEGER NOT NULL REFERENCES classes(id) ON DELETE CASCADE,
  title TEXT NOT NULL,
  width INTEGER NOT NULL,
  height INTEGER NOT NULL,
  tiles TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  created_at TEXT NOT NULL DEFAULT (datetime('now')),
  reviewed_at TEXT,
  reviewed_by INTEGER REFERENCES users(id) ON DELETE SET NULL
);
`

// ---------------------------------------------------------------------------
// Query helpers
// ---------------------------------------------------------------------------
// Convert ? placeholders to $1, $2, ... for PostgreSQL
function pgifySql(sql) {
  let i = 0
  return sql.replace(/\?/g, () => `$${++i}`)
}

export async function query(sql, params = []) {
  if (USE_PG) {
    const { rows } = await pool.query(pgifySql(sql), params)
    return rows
  }
  const stmt = sqlite.prepare(sql)
  return stmt.all(...params)
}

export async function get(sql, params = []) {
  if (USE_PG) {
    const { rows } = await pool.query(pgifySql(sql), params)
    return rows[0]
  }
  const stmt = sqlite.prepare(sql)
  return stmt.get(...params)
}

export async function run(sql, params = []) {
  if (USE_PG) {
    const res = await pool.query(pgifySql(sql), params)
    return { changes: res.rowCount, lastInsertRowid: res.rows[0]?.id }
  }
  const stmt = sqlite.prepare(sql)
  const info = stmt.run(...params)
  return { changes: info.changes, lastInsertRowid: info.lastInsertRowid }
}

export async function exec(sql) {
  if (USE_PG) {
    const statements = sql.split(';').filter((s) => s.trim())
    for (const stmt of statements) {
      await pool.query(pgifySql(stmt))
    }
    return
  }
  sqlite.exec(sql)
}

// ---------------------------------------------------------------------------
// Initialize schema
// ---------------------------------------------------------------------------
export async function initDb() {
  if (USE_PG) {
    await exec(SCHEMA_PG)
    // Migrate existing INTEGER columns to BIGINT for millisecond timestamps
    await exec(`
      ALTER TABLE battles ALTER COLUMN question_started_at TYPE BIGINT;
      ALTER TABLE battles ALTER COLUMN question_deadline_at TYPE BIGINT;
      ALTER TABLE battles ALTER COLUMN created_at TYPE BIGINT;
      ALTER TABLE battles ALTER COLUMN started_at TYPE BIGINT;
      ALTER TABLE battles ALTER COLUMN ended_at TYPE BIGINT;
      ALTER TABLE battle_players ALTER COLUMN joined_at TYPE BIGINT;
      ALTER TABLE battle_players ALTER COLUMN last_seen_at TYPE BIGINT;
      ALTER TABLE battle_answers ALTER COLUMN created_at TYPE BIGINT;
    `)
  } else {
    sqlite.exec(SCHEMA_SQLITE)
    // Lightweight migrations for databases created by earlier phases.
    function ensureColumn(table, column, definition) {
      const columns = sqlite.prepare(`PRAGMA table_info(${table})`).all()
      if (!columns.some((col) => col.name === column)) {
        sqlite.exec(`ALTER TABLE ${table} ADD COLUMN ${column} ${definition}`)
      }
    }
    ensureColumn('assignments', 'game', 'TEXT')
    ensureColumn('notifications', 'dedupe_key', 'TEXT')
  }
}

// ---------------------------------------------------------------------------
// Transaction helper (pg client, sqlite sync)
// ---------------------------------------------------------------------------
export async function transaction(fn) {
  if (USE_PG) {
    const client = await pool.connect()
    try {
      await client.query('BEGIN')
      const result = await fn({
        query: (sql, params) => client.query(pgifySql(sql), params),
        get: async (sql, params) => {
          const { rows } = await client.query(pgifySql(sql), params)
          return rows[0]
        },
        run: async (sql, params) => {
          const res = await client.query(pgifySql(sql), params)
          return { changes: res.rowCount, lastInsertRowid: res.rows[0]?.id }
        },
      })
      await client.query('COMMIT')
      return result
    } catch (e) {
      await client.query('ROLLBACK')
      throw e
    } finally {
      client.release()
    }
  }
  // SQLite: synchronous, just call fn with the same shape
  return fn({
    query: (sql, params) => sqlite.prepare(sql).all(...params),
    get: (sql, params) => sqlite.prepare(sql).get(...params),
    run: (sql, params) => {
      const info = sqlite.prepare(sql).run(...params)
      return { changes: info.changes, lastInsertRowid: info.lastInsertRowid }
    },
  })
}

export function nowIso() {
  return new Date().toISOString()
}

export function publicUser(row) {
  const level = 1 + Math.floor(row.xp / 300)
  return {
    id: row.id,
    role: row.role,
    username: row.username ?? undefined,
    email: row.email ?? undefined,
    displayName: row.display_name,
    xp: row.xp,
    level,
    streak: row.streak,
    dailyGoal: row.daily_goal,
    dailyXp: row.daily_xp,
  }
}
