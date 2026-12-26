/**
 * Vercel serverless entry point for IDEArena.
 *
 * Wraps the Express app from server/index.js as a single serverless function
 * that handles all /api/* routes on Vercel.
 *
 * Environment variables required on Vercel:
 *   DATABASE_URL   — Supabase PostgreSQL connection string (pooler port 6543)
 *   NODE_ENV       — production
 *   VERCEL         — 1 (set automatically by Vercel)
 */

import { initDb } from '../server/db.js'
import { app } from '../server/index.js'

// Ensure DB schema is initialized on first cold start.
initDb().catch(() => {
  // Schema may already exist; continue.
})

// Vercel Node.js runtime handler
export default async (req: any, res: any) => {
  // Express handles the request/response cycle.
  // Vercel passes the raw Node.js req/res, which Express can handle directly.
  app(req, res, () => {
    if (!res.writableEnded) {
      res.status(404).json({ error: 'Not found' })
    }
  })
}
