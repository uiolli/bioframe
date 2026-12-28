import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { dateField, withSomeValue } from '../validation'

const schema = withSomeValue(z.object({
  date: dateField,
  kb_weight_kg: z.number().positive().optional(),
  ladder_rungs: z.number().int().positive().optional(),
  ladder_sets: z.number().int().positive().optional(),
  pullup_sets: z.number().int().positive().optional(),
  pullup_reps: z.number().int().positive().optional(),
  swing_sets: z.number().int().positive().optional(),
  swing_reps_per_set: z.number().int().positive().optional(),
  notes: z.string().optional(),
}))

export default function strongfirstEtkRouter(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/strongfirst-etk', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM strongfirst_etk WHERE athlete_id = ? ORDER BY date DESC, id DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/strongfirst-etk', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      INSERT INTO strongfirst_etk
        (athlete_id, date, kb_weight_kg, ladder_rungs, ladder_sets,
         pullup_sets, pullup_reps, swing_sets, swing_reps_per_set, notes)
      VALUES (?,?,?,?,?,?,?,?,?,?)
    `).run(req.params.athleteId, d.date,
      d.kb_weight_kg ?? null, d.ladder_rungs ?? null, d.ladder_sets ?? null,
      d.pullup_sets ?? null, d.pullup_reps ?? null,
      d.swing_sets ?? null, d.swing_reps_per_set ?? null, d.notes ?? null)
    res.status(201).json(db.prepare('SELECT * FROM strongfirst_etk WHERE id = ?').get(result.lastInsertRowid))
  })

  router.put('/:athleteId/strongfirst-etk/:id', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      UPDATE strongfirst_etk SET
        date=?, kb_weight_kg=?, ladder_rungs=?, ladder_sets=?,
        pullup_sets=?, pullup_reps=?, swing_sets=?, swing_reps_per_set=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(d.date,
      d.kb_weight_kg ?? null, d.ladder_rungs ?? null, d.ladder_sets ?? null,
      d.pullup_sets ?? null, d.pullup_reps ?? null,
      d.swing_sets ?? null, d.swing_reps_per_set ?? null, d.notes ?? null,
      req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM strongfirst_etk WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/strongfirst-etk/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM strongfirst_etk WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
