import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'

const schema = z.object({
  date: z.string(),
  shoulders_cm: z.number().positive().optional(),
  chest_cm: z.number().positive().optional(),
  waist_cm: z.number().positive().optional(),
  hips_cm: z.number().positive().optional(),
  arm_cm: z.number().positive().optional(),
  thigh_cm: z.number().positive().optional(),
  humerus_diam_cm: z.number().positive().optional(),
  femur_diam_cm: z.number().positive().optional(),
  arm_length_cm: z.number().positive().optional(),
  leg_length_cm: z.number().positive().optional(),
  notes: z.string().optional(),
})

export default function anthropometryRouter(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/anthropometry', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM anthropometry_measurements WHERE athlete_id = ? ORDER BY date DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/anthropometry', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      INSERT INTO anthropometry_measurements
        (athlete_id, date, shoulders_cm, chest_cm, waist_cm, hips_cm, arm_cm, thigh_cm,
         humerus_diam_cm, femur_diam_cm, arm_length_cm, leg_length_cm, notes)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(req.params.athleteId, d.date,
      d.shoulders_cm ?? null, d.chest_cm ?? null,
      d.waist_cm ?? null, d.hips_cm ?? null, d.arm_cm ?? null, d.thigh_cm ?? null,
      d.humerus_diam_cm ?? null, d.femur_diam_cm ?? null,
      d.arm_length_cm ?? null, d.leg_length_cm ?? null, d.notes ?? null)
    res.status(201).json(db.prepare('SELECT * FROM anthropometry_measurements WHERE id = ?').get(result.lastInsertRowid))
  })

  router.put('/:athleteId/anthropometry/:id', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      UPDATE anthropometry_measurements SET
        date=?, shoulders_cm=?, chest_cm=?, waist_cm=?, hips_cm=?, arm_cm=?, thigh_cm=?,
        humerus_diam_cm=?, femur_diam_cm=?, arm_length_cm=?, leg_length_cm=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(d.date,
      d.shoulders_cm ?? null, d.chest_cm ?? null,
      d.waist_cm ?? null, d.hips_cm ?? null, d.arm_cm ?? null, d.thigh_cm ?? null,
      d.humerus_diam_cm ?? null, d.femur_diam_cm ?? null,
      d.arm_length_cm ?? null, d.leg_length_cm ?? null, d.notes ?? null,
      req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM anthropometry_measurements WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/anthropometry/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM anthropometry_measurements WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
