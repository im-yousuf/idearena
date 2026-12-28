/**
 * Pixel Painter class gallery (PRD §9.10): free art is saved to a class gallery
 * after teacher approval. Students submit art, teachers approve or reject it.
 */
import { query, get, run } from './db.js'
import { requireAuth, requireRole } from './auth.js'
import { getPixelPainterLevel } from '../shared/pixel-painter.js'

function parseTiles(raw) {
  try {
    const tiles = JSON.parse(raw)
    return Array.isArray(tiles) ? tiles.map((row) => String(row)) : []
  } catch {
    return []
  }
}

function artworkPayload(row) {
  return {
    id: row.id,
    title: row.title,
    width: row.width,
    height: row.height,
    tiles: parseTiles(row.tiles),
    status: row.status,
    createdAt: row.created_at,
    reviewedAt: row.reviewed_at || null,
    studentId: row.student_id,
    studentName: row.student_name || 'Student',
    className: row.class_name || 'Class',
    classId: row.class_id,
  }
}

export function registerGalleryRoutes(app) {
  app.get('/api/gallery', requireAuth, async (req, res) => {
    if (req.user.role === 'teacher' || req.user.role === 'admin') {
      const params = []
      let scope = ''
      if (req.user.role !== 'admin') {
        scope = 'WHERE c.teacher_id = ?'
        params.push(req.user.id)
      }
      const rows = await query(`
        SELECT a.*, u.display_name AS student_name, c.name AS class_name
        FROM gallery_artworks a
        JOIN users u ON u.id = a.student_id
        JOIN classes c ON c.id = a.class_id
        ${scope}
        ORDER BY CASE WHEN a.status = 'pending' THEN 0 ELSE 1 END, a.created_at DESC, a.id DESC
      `, params)
      return res.json({ role: req.user.role, artworks: rows.map(artworkPayload) })
    }

    const classIds = (await query('SELECT class_id FROM class_members WHERE student_id = ?', [req.user.id]))
      .map((row) => row.class_id)
    const placeholders = classIds.length ? classIds.map(() => '?').join(', ') : 'NULL'
    const rows = await query(`
      SELECT a.*, u.display_name AS student_name, c.name AS class_name
      FROM gallery_artworks a
      JOIN users u ON u.id = a.student_id
      JOIN classes c ON c.id = a.class_id
      WHERE (a.class_id IN (${placeholders}) AND a.status = 'approved') OR a.student_id = ?
      ORDER BY a.created_at DESC, a.id DESC
    `, [...classIds, req.user.id])
    res.json({ role: req.user.role, artworks: rows.map(artworkPayload) })
  })

  app.post('/api/games/pixel-painter/gallery', requireAuth, requireRole('student'), async (req, res) => {
    const level = getPixelPainterLevel(Number(req.body?.levelNumber))
    if (!level || !level.free) {
      return res.status(400).json({ error: 'Only free art from the Masterpiece level can be shared.' })
    }
    const title = String(req.body?.title || '').trim() || 'My pixel art'
    if (title.length > 60) return res.status(400).json({ error: 'Keep your artwork title under 60 characters.' })

    const tiles = req.body?.tiles
    if (!Array.isArray(tiles) || tiles.length !== level.height) {
      return res.status(400).json({ error: 'That artwork does not match the canvas.' })
    }
    let painted = 0
    for (const row of tiles) {
      if (typeof row !== 'string' || row.length !== level.width || !/^[.#]+$/.test(row)) {
        return res.status(400).json({ error: 'That artwork does not match the canvas.' })
      }
      painted += [...row].filter((ch) => ch === '#').length
    }
    if (painted < (level.minPixels || 0)) {
      return res.status(400).json({ error: `Paint at least ${level.minPixels} pixels before sharing.` })
    }

    const klass = await get(`
      SELECT c.id, c.name FROM class_members cm JOIN classes c ON c.id = cm.class_id
      WHERE cm.student_id = ? ORDER BY cm.class_id LIMIT 1
    `, [req.user.id])
    if (!klass) return res.status(400).json({ error: 'Join a class before sharing art in the class gallery.' })

    const pending = await get("SELECT COUNT(*) AS total FROM gallery_artworks WHERE student_id = ? AND status = 'pending'", [req.user.id])
    if (Number(pending?.total || 0) >= 10) {
      return res.status(400).json({ error: 'You already have 10 artworks waiting for approval.' })
    }

    const info = await run(
      'INSERT INTO gallery_artworks (student_id, class_id, title, width, height, tiles, status) VALUES (?, ?, ?, ?, ?, ?, ?) RETURNING id',
      [req.user.id, klass.id, title, level.width, level.height, JSON.stringify(tiles.map((row) => String(row))), 'pending']
    )
    const row = await get(`
      SELECT a.*, u.display_name AS student_name, c.name AS class_name
      FROM gallery_artworks a
      JOIN users u ON u.id = a.student_id
      JOIN classes c ON c.id = a.class_id
      WHERE a.id = ?
    `, [info.lastInsertRowid])
    res.status(201).json({ artwork: artworkPayload(row) })
  })

  app.post('/api/teacher/gallery/:id/status', requireAuth, requireRole('teacher', 'admin'), async (req, res) => {
    const status = String(req.body?.status || '')
    if (!['approved', 'rejected'].includes(status)) {
      return res.status(400).json({ error: 'Choose approved or rejected.' })
    }
    const row = await get(`
      SELECT a.*, c.teacher_id AS class_teacher_id
      FROM gallery_artworks a
      JOIN classes c ON c.id = a.class_id
      WHERE a.id = ?
    `, [Number(req.params.id)])
    if (!row) return res.status(404).json({ error: 'Artwork not found.' })
    if (req.user.role !== 'admin' && row.class_teacher_id !== req.user.id) {
      return res.status(403).json({ error: 'That artwork is not in your class.' })
    }
    await run('UPDATE gallery_artworks SET status = ?, reviewed_at = ?, reviewed_by = ? WHERE id = ?', [
      status,
      new Date().toISOString(),
      req.user.id,
      row.id,
    ])
    const updated = await get(`
      SELECT a.*, u.display_name AS student_name, c.name AS class_name
      FROM gallery_artworks a
      JOIN users u ON u.id = a.student_id
      JOIN classes c ON c.id = a.class_id
      WHERE a.id = ?
    `, [row.id])
    res.json({ artwork: artworkPayload(updated) })
  })
}
