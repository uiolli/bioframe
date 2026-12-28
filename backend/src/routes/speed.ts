import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { dateField, withSomeValue } from '../validation'
import { calcWatts } from '../calculations/speed'

const schema = withSomeValue(z.object({
  date: dateField,
  body_weight_kg: z.number().positive().optional(), // serve ai watt del salto
  sprint_10m_s: z.number().positive().optional(),
  sprint_30m_s: z.number().positive().optional(),
  sprint_60m_s: z.number().positive().optional(),
  sprint_100m_s: z.number().positive().optional(),
  sprint_400m_s: z.number().positive().optional(),
  vertical_jump_cm: z.number().positive().optional(),
  horizontal_jump_cm: z.number().positive().optional(),
  notes: z.string().optional(),
}))

export default function speedRouter(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/speed', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM speed_measurements WHERE athlete_id = ? ORDER BY date DESC, id DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/speed', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const watts_estimated = calcWatts(d.vertical_jump_cm, d.body_weight_kg)
    const result = db.prepare(`
      INSERT INTO speed_measurements
        (athlete_id, date, body_weight_kg, sprint_10m_s, sprint_30m_s, sprint_60m_s, sprint_100m_s, sprint_400m_s,
         vertical_jump_cm, horizontal_jump_cm, watts_estimated, notes)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      req.params.athleteId, d.date, d.body_weight_kg ?? null,
      d.sprint_10m_s ?? null, d.sprint_30m_s ?? null, d.sprint_60m_s ?? null,
      d.sprint_100m_s ?? null, d.sprint_400m_s ?? null,
      d.vertical_jump_cm ?? null, d.horizontal_jump_cm ?? null,
      watts_estimated, d.notes ?? null
    )
    res.status(201).json(db.prepare('SELECT * FROM speed_measurements WHERE id = ?').get(result.lastInsertRowid))
  })

  router.put('/:athleteId/speed/:id', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const watts_estimated = calcWatts(d.vertical_jump_cm, d.body_weight_kg)
    const result = db.prepare(`
      UPDATE speed_measurements SET
        date=?, body_weight_kg=?, sprint_10m_s=?, sprint_30m_s=?, sprint_60m_s=?, sprint_100m_s=?, sprint_400m_s=?,
        vertical_jump_cm=?, horizontal_jump_cm=?, watts_estimated=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(
      d.date, d.body_weight_kg ?? null,
      d.sprint_10m_s ?? null, d.sprint_30m_s ?? null, d.sprint_60m_s ?? null,
      d.sprint_100m_s ?? null, d.sprint_400m_s ?? null,
      d.vertical_jump_cm ?? null, d.horizontal_jump_cm ?? null,
      watts_estimated, d.notes ?? null,
      req.params.id, req.params.athleteId
    )
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM speed_measurements WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/speed/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM speed_measurements WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
