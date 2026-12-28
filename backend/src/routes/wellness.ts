import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { dateField, withSomeValue } from '../validation'

export const wellnessSchema = withSomeValue(z.object({
  date: dateField,
  hrv_ms: z.number().positive().optional(),
  sleep_quality: z.number().int().min(1).max(5).optional(),
  rpe: z.number().int().min(1).max(10).optional(),
  fatigue_score: z.number().int().min(1).max(10).optional(),
  readiness_score: z.number().int().min(1).max(10).optional(),
  notes: z.string().optional(),
}))

export function insertWellness(db: Database.Database, athleteId: string, d: z.infer<typeof wellnessSchema>) {
  const result = db.prepare(`
    INSERT INTO wellness_measurements
      (athlete_id, date, hrv_ms, sleep_quality, rpe, fatigue_score, readiness_score, notes)
    VALUES (?,?,?,?,?,?,?,?)
  `).run(athleteId, d.date,
    d.hrv_ms ?? null, d.sleep_quality ?? null, d.rpe ?? null,
    d.fatigue_score ?? null, d.readiness_score ?? null, d.notes ?? null)
  return db.prepare('SELECT * FROM wellness_measurements WHERE id = ?').get(result.lastInsertRowid)
}

export default function wellnessRouter(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/wellness', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM wellness_measurements WHERE athlete_id = ? ORDER BY date DESC, id DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/wellness', (req, res) => {
    const parse = wellnessSchema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    res.status(201).json(insertWellness(db, req.params.athleteId, parse.data))
  })

  router.put('/:athleteId/wellness/:id', (req, res) => {
    const parse = wellnessSchema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      UPDATE wellness_measurements SET
        date=?, hrv_ms=?, sleep_quality=?, rpe=?, fatigue_score=?, readiness_score=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(d.date,
      d.hrv_ms ?? null, d.sleep_quality ?? null, d.rpe ?? null,
      d.fatigue_score ?? null, d.readiness_score ?? null, d.notes ?? null,
      req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM wellness_measurements WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/wellness/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM wellness_measurements WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
