import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { dateField, withSomeValue } from '../validation'

export const anthropometrySchema = withSomeValue(z.object({
  date: dateField,
  shoulders_cm: z.number().positive().optional(),
  chest_cm: z.number().positive().optional(),
  waist_cm: z.number().positive().optional(),
  hips_cm: z.number().positive().optional(),
  arm_cm: z.number().positive().optional(),
  thigh_cm: z.number().positive().optional(),
  calf_cm: z.number().positive().optional(),
  humerus_diam_cm: z.number().positive().optional(),
  femur_diam_cm: z.number().positive().optional(),
  wrist_cm: z.number().positive().optional(),
  arm_length_cm: z.number().positive().optional(),
  leg_length_cm: z.number().positive().optional(),
  notes: z.string().optional(),
}))

export function insertAnthropometry(db: Database.Database, athleteId: string, d: z.infer<typeof anthropometrySchema>) {
  const result = db.prepare(`
    INSERT INTO anthropometry_measurements
      (athlete_id, date, shoulders_cm, chest_cm, waist_cm, hips_cm, arm_cm, thigh_cm, calf_cm,
       humerus_diam_cm, femur_diam_cm, wrist_cm, arm_length_cm, leg_length_cm, notes)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
  `).run(athleteId, d.date,
    d.shoulders_cm ?? null, d.chest_cm ?? null,
    d.waist_cm ?? null, d.hips_cm ?? null, d.arm_cm ?? null, d.thigh_cm ?? null, d.calf_cm ?? null,
    d.humerus_diam_cm ?? null, d.femur_diam_cm ?? null, d.wrist_cm ?? null,
    d.arm_length_cm ?? null, d.leg_length_cm ?? null, d.notes ?? null)
  return db.prepare('SELECT * FROM anthropometry_measurements WHERE id = ?').get(result.lastInsertRowid)
}

export default function anthropometryRouter(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/anthropometry', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM anthropometry_measurements WHERE athlete_id = ? ORDER BY date DESC, id DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/anthropometry', (req, res) => {
    const parse = anthropometrySchema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    res.status(201).json(insertAnthropometry(db, req.params.athleteId, parse.data))
  })

  router.put('/:athleteId/anthropometry/:id', (req, res) => {
    const parse = anthropometrySchema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      UPDATE anthropometry_measurements SET
        date=?, shoulders_cm=?, chest_cm=?, waist_cm=?, hips_cm=?, arm_cm=?, thigh_cm=?, calf_cm=?,
        humerus_diam_cm=?, femur_diam_cm=?, wrist_cm=?, arm_length_cm=?, leg_length_cm=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(d.date,
      d.shoulders_cm ?? null, d.chest_cm ?? null,
      d.waist_cm ?? null, d.hips_cm ?? null, d.arm_cm ?? null, d.thigh_cm ?? null, d.calf_cm ?? null,
      d.humerus_diam_cm ?? null, d.femur_diam_cm ?? null, d.wrist_cm ?? null,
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
