import { randomBytes, scryptSync, timingSafeEqual } from 'node:crypto'
import { query, get, run, nowIso } from './db.js'

const COOKIE = 'idearena_session'
const TTL_DAYS = 14

export function hashPassword(password) {
  const salt = randomBytes(16).toString('hex')
  const hash = scryptSync(password, salt, 64).toString('hex')
  return `${salt}:${hash}`
}

export function verifyPassword(password, stored) {
  const [salt, hash] = String(stored || '').split(':')
  if (!salt || !hash) return false
  const candidate = scryptSync(password, salt, 64)
  const expected = Buffer.from(hash, 'hex')
  if (candidate.length !== expected.length) return false
  return timingSafeEqual(candidate, expected)
}

export async function createSession(res, userId) {
  const token = randomBytes(32).toString('hex')
  const expires = new Date(Date.now() + TTL_DAYS * 86400_000).toISOString()
  await run(
    'INSERT INTO sessions (token, user_id, expires_at) VALUES (?, ?, ?)',
    [token, userId, expires]
  )
  res.cookie(COOKIE, token, {
    httpOnly: true,
    sameSite: 'lax',
    secure: process.env.NODE_ENV === 'production',
    maxAge: TTL_DAYS * 86400_000,
    path: '/',
  })
  return token
}

export async function clearSession(req, res) {
  const token = req.cookies?.[COOKIE]
  if (token) await run('DELETE FROM sessions WHERE token = ?', [token])
  res.clearCookie(COOKIE, { path: '/' })
}

export async function currentUser(req) {
  const token = req.cookies?.[COOKIE]
  if (!token) return null
  const row = await get(
    `SELECT u.* FROM sessions s JOIN users u ON u.id = s.user_id
     WHERE s.token = ? AND s.expires_at > ? AND u.suspended = 0`,
    [token, nowIso()]
  )
  return row || null
}

export async function requireAuth(req, res, next) {
  const user = await currentUser(req)
  if (!user) return res.status(401).json({ error: 'Please sign in to continue.' })
  if (user.role !== 'admin' && !user.approved) {
    return res.status(403).json({ error: 'Your account is waiting for admin approval.' })
  }
  req.user = user
  next()
}

export function requireRole(...roles) {
  return (req, res, next) => {
    if (!req.user) return res.status(401).json({ error: 'Please sign in to continue.' })
    if (!roles.includes(req.user.role)) return res.status(403).json({ error: 'You do not have access to this page.' })
    next()
  }
}

export function randomPassword(length = 10) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789'
  const bytes = randomBytes(length)
  return Array.from(bytes, (b) => alphabet[b % alphabet.length]).join('')
}

export function randomJoinCode() {
  return String(randomBytes(4).readUInt32BE(0) % 1_000_000).padStart(6, '0')
}
