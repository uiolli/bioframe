import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { dateField, withSomeValue } from '../validation'

const schema = withSomeValue(z.object({
  date: dateField,
  sit_reach_cm: z.number().optional(),
  back_scratch_cm: z.number().optional(),
  straight_leg_raise_deg: z.number().optional(),
  thomas_test_score: z.number().int().min(0).max(3).optional(),
  lunge_test_cm: z.number().optional(),
  deep_squat_score: z.number().int().min(0).max(3).optional(),
  notes: z.string().optional(),
}))

export default function flexibilityRouter(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/flexibility', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM flexibility_measurements WHERE athlete_id = ? ORDER BY date DESC, id DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/flexibility', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      INSERT INTO flexibility_measurements
        (athlete_id, date, sit_reach_cm, back_scratch_cm, straight_leg_raise_deg,
         thomas_test_score, lunge_test_cm, deep_squat_score, notes)
      VALUES (?,?,?,?,?,?,?,?,?)
    `).run(
      req.params.athleteId, d.date,
      d.sit_reach_cm ?? null, d.back_scratch_cm ?? null, d.straight_leg_raise_deg ?? null,
      d.thomas_test_score ?? null, d.lunge_test_cm ?? null, d.deep_squat_score ?? null,
      d.notes ?? null
    )
    res.status(201).json(db.prepare('SELECT * FROM flexibility_measurements WHERE id = ?').get(result.lastInsertRowid))
  })

  router.put('/:athleteId/flexibility/:id', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      UPDATE flexibility_measurements SET
        date=?, sit_reach_cm=?, back_scratch_cm=?, straight_leg_raise_deg=?,
        thomas_test_score=?, lunge_test_cm=?, deep_squat_score=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(
      d.date,
      d.sit_reach_cm ?? null, d.back_scratch_cm ?? null, d.straight_leg_raise_deg ?? null,
      d.thomas_test_score ?? null, d.lunge_test_cm ?? null, d.deep_squat_score ?? null,
      d.notes ?? null,
      req.params.id, req.params.athleteId
    )
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM flexibility_measurements WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/flexibility/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM flexibility_measurements WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
