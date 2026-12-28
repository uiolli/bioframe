import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { dateField, withSomeValue } from '../validation'

const schema = withSomeValue(z.object({
  date: dateField,
  dist_5000m_s: z.number().positive().optional(),
  dist_10km_s: z.number().positive().optional(),
  dist_half_s: z.number().positive().optional(),
  dist_marathon_s: z.number().positive().optional(),
  fc_max: z.number().positive().optional(),
  fc_rest: z.number().positive().optional(),
  threshold_aerobic: z.number().positive().optional(),
  threshold_anaerobic: z.number().positive().optional(),
  notes: z.string().optional(),
}))

export default function runningRouter(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/running', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM running_measurements WHERE athlete_id = ? ORDER BY date DESC, id DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/running', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      INSERT INTO running_measurements
        (athlete_id, date, dist_5000m_s, dist_10km_s, dist_half_s, dist_marathon_s,
         fc_max, fc_rest, threshold_aerobic, threshold_anaerobic, notes)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      req.params.athleteId, d.date,
      d.dist_5000m_s ?? null, d.dist_10km_s ?? null,
      d.dist_half_s ?? null, d.dist_marathon_s ?? null,
      d.fc_max ?? null, d.fc_rest ?? null,
      d.threshold_aerobic ?? null, d.threshold_anaerobic ?? null,
      d.notes ?? null
    )
    res.status(201).json(
      db.prepare('SELECT * FROM running_measurements WHERE id = ?').get(result.lastInsertRowid)
    )
  })

  router.put('/:athleteId/running/:id', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      UPDATE running_measurements SET
        date=?, dist_5000m_s=?, dist_10km_s=?, dist_half_s=?, dist_marathon_s=?,
        fc_max=?, fc_rest=?, threshold_aerobic=?, threshold_anaerobic=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(
      d.date,
      d.dist_5000m_s ?? null, d.dist_10km_s ?? null,
      d.dist_half_s ?? null, d.dist_marathon_s ?? null,
      d.fc_max ?? null, d.fc_rest ?? null,
      d.threshold_aerobic ?? null, d.threshold_anaerobic ?? null,
      d.notes ?? null,
      req.params.id, req.params.athleteId
    )
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM running_measurements WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/running/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM running_measurements WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
