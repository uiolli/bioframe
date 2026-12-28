import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { dateField } from '../validation'
import { calcStrength } from '../calculations/strength'

export const strengthSchema = z.object({
  date: dateField,
  body_weight_kg: z.number().positive(),
  squat_1rm_kg: z.number().positive().optional(),
  bench_1rm_kg: z.number().positive().optional(),
  deadlift_1rm_kg: z.number().positive().optional(),
  ohp_1rm_kg: z.number().positive().optional(),
  notes: z.string().optional(),
})

export function insertStrength(db: Database.Database, athleteId: string, d: z.infer<typeof strengthSchema>) {
  const { squat_rel, bench_rel, deadlift_rel, ohp_rel } = calcStrength(d)
  const result = db.prepare(`
    INSERT INTO strength_measurements
      (athlete_id, date, body_weight_kg, squat_1rm_kg, bench_1rm_kg, deadlift_1rm_kg, ohp_1rm_kg,
       squat_rel, bench_rel, deadlift_rel, ohp_rel, notes)
    VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
  `).run(athleteId, d.date, d.body_weight_kg,
    d.squat_1rm_kg ?? null, d.bench_1rm_kg ?? null, d.deadlift_1rm_kg ?? null, d.ohp_1rm_kg ?? null,
    squat_rel, bench_rel, deadlift_rel, ohp_rel, d.notes ?? null)
  return db.prepare('SELECT * FROM strength_measurements WHERE id = ?').get(result.lastInsertRowid)
}

export default function strengthRouter(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/strength', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM strength_measurements WHERE athlete_id = ? ORDER BY date DESC, id DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/strength', (req, res) => {
    const parse = strengthSchema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    res.status(201).json(insertStrength(db, req.params.athleteId, parse.data))
  })

  router.put('/:athleteId/strength/:id', (req, res) => {
    const parse = strengthSchema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const { squat_rel, bench_rel, deadlift_rel, ohp_rel } = calcStrength(d)
    const result = db.prepare(`
      UPDATE strength_measurements SET
        date=?, body_weight_kg=?, squat_1rm_kg=?, bench_1rm_kg=?, deadlift_1rm_kg=?, ohp_1rm_kg=?,
        squat_rel=?, bench_rel=?, deadlift_rel=?, ohp_rel=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(d.date, d.body_weight_kg,
      d.squat_1rm_kg ?? null, d.bench_1rm_kg ?? null, d.deadlift_1rm_kg ?? null, d.ohp_1rm_kg ?? null,
      squat_rel, bench_rel, deadlift_rel, ohp_rel, d.notes ?? null,
      req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM strength_measurements WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/strength/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM strength_measurements WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
