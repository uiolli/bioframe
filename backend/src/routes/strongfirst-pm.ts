import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { dateField, withSomeValue } from '../validation'

const schema = withSomeValue(z.object({
  date: dateField,
  kb_weight_kg: z.number().positive().optional(),
  swing_sets: z.number().int().positive().optional(),
  swing_reps_per_set: z.number().int().positive().optional(),
  tgu_reps_per_side: z.number().int().positive().optional(),
  notes: z.string().optional(),
}))

export default function strongfirstPmRouter(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/strongfirst-pm', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM strongfirst_pm WHERE athlete_id = ? ORDER BY date DESC, id DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/strongfirst-pm', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      INSERT INTO strongfirst_pm
        (athlete_id, date, kb_weight_kg, swing_sets, swing_reps_per_set, tgu_reps_per_side, notes)
      VALUES (?,?,?,?,?,?,?)
    `).run(req.params.athleteId, d.date,
      d.kb_weight_kg ?? null, d.swing_sets ?? null, d.swing_reps_per_set ?? null,
      d.tgu_reps_per_side ?? null, d.notes ?? null)
    res.status(201).json(db.prepare('SELECT * FROM strongfirst_pm WHERE id = ?').get(result.lastInsertRowid))
  })

  router.put('/:athleteId/strongfirst-pm/:id', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      UPDATE strongfirst_pm SET
        date=?, kb_weight_kg=?, swing_sets=?, swing_reps_per_set=?, tgu_reps_per_side=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(d.date,
      d.kb_weight_kg ?? null, d.swing_sets ?? null, d.swing_reps_per_set ?? null,
      d.tgu_reps_per_side ?? null, d.notes ?? null,
      req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM strongfirst_pm WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/strongfirst-pm/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM strongfirst_pm WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
