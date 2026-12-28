import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { dateField, withSomeValue } from '../validation'
import { calcSfg1Pass, calcSfg1Overall } from '../calculations/strongfirst'

const schema = withSomeValue(z.object({
  date: dateField,
  kb_weight_kg: z.number().positive().optional(),
  body_weight_kg: z.number().positive().optional(),
  snatch_reps: z.number().int().nonnegative().optional(),
  snatch_time_s: z.number().int().positive().optional(),
  tgu_pass: z.number().int().min(0).max(1).optional(),
  press_pass: z.number().int().min(0).max(1).optional(),
  deadlift_pass: z.number().int().min(0).max(1).optional(),
  notes: z.string().optional(),
}))

export default function strongfirstTestSfg1Router(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/strongfirst-test-sfg1', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM strongfirst_test_sfg1 WHERE athlete_id = ? ORDER BY date DESC, id DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/strongfirst-test-sfg1', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const { snatch_pass } = calcSfg1Pass(d)
    const { overall_pass } = calcSfg1Overall({ snatch_pass, tgu_pass: d.tgu_pass, press_pass: d.press_pass, deadlift_pass: d.deadlift_pass })
    const result = db.prepare(`
      INSERT INTO strongfirst_test_sfg1
        (athlete_id, date, kb_weight_kg, body_weight_kg, snatch_reps, snatch_time_s,
         snatch_pass, tgu_pass, press_pass, deadlift_pass, overall_pass, notes)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(req.params.athleteId, d.date,
      d.kb_weight_kg ?? null, d.body_weight_kg ?? null,
      d.snatch_reps ?? null, d.snatch_time_s ?? null,
      snatch_pass, d.tgu_pass ?? null, d.press_pass ?? null, d.deadlift_pass ?? null,
      overall_pass, d.notes ?? null)
    res.status(201).json(db.prepare('SELECT * FROM strongfirst_test_sfg1 WHERE id = ?').get(result.lastInsertRowid))
  })

  router.put('/:athleteId/strongfirst-test-sfg1/:id', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const { snatch_pass } = calcSfg1Pass(d)
    const { overall_pass } = calcSfg1Overall({ snatch_pass, tgu_pass: d.tgu_pass, press_pass: d.press_pass, deadlift_pass: d.deadlift_pass })
    const result = db.prepare(`
      UPDATE strongfirst_test_sfg1 SET
        date=?, kb_weight_kg=?, body_weight_kg=?, snatch_reps=?, snatch_time_s=?,
        snatch_pass=?, tgu_pass=?, press_pass=?, deadlift_pass=?, overall_pass=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(d.date,
      d.kb_weight_kg ?? null, d.body_weight_kg ?? null,
      d.snatch_reps ?? null, d.snatch_time_s ?? null,
      snatch_pass, d.tgu_pass ?? null, d.press_pass ?? null, d.deadlift_pass ?? null,
      overall_pass, d.notes ?? null,
      req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM strongfirst_test_sfg1 WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/strongfirst-test-sfg1/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM strongfirst_test_sfg1 WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
