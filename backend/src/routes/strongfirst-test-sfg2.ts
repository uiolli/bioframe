import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { dateField, withSomeValue } from '../validation'
import { calcSfg2Overall } from '../calculations/strongfirst'

const passField = z.number().int().min(0).max(1).optional()

const schema = withSomeValue(z.object({
  date: dateField,
  kb_weight_kg: z.number().positive().optional(),
  double_kb_weight_kg: z.number().positive().optional(),
  body_weight_kg: z.number().positive().optional(),
  snatch_pass: passField, tgu_pass: passField, press_pass: passField,
  double_press_pass: passField, double_front_squat_pass: passField,
  pistol_squat_pass: passField, double_cj_pass: passField,
  notes: z.string().optional(),
}))

export default function strongfirstTestSfg2Router(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/strongfirst-test-sfg2', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM strongfirst_test_sfg2 WHERE athlete_id = ? ORDER BY date DESC, id DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/strongfirst-test-sfg2', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const { overall_pass } = calcSfg2Overall(d)
    const result = db.prepare(`
      INSERT INTO strongfirst_test_sfg2
        (athlete_id, date, kb_weight_kg, double_kb_weight_kg, body_weight_kg,
         snatch_pass, tgu_pass, press_pass, double_press_pass,
         double_front_squat_pass, pistol_squat_pass, double_cj_pass, overall_pass, notes)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(req.params.athleteId, d.date,
      d.kb_weight_kg ?? null, d.double_kb_weight_kg ?? null, d.body_weight_kg ?? null,
      d.snatch_pass ?? null, d.tgu_pass ?? null, d.press_pass ?? null, d.double_press_pass ?? null,
      d.double_front_squat_pass ?? null, d.pistol_squat_pass ?? null, d.double_cj_pass ?? null,
      overall_pass, d.notes ?? null)
    res.status(201).json(db.prepare('SELECT * FROM strongfirst_test_sfg2 WHERE id = ?').get(result.lastInsertRowid))
  })

  router.put('/:athleteId/strongfirst-test-sfg2/:id', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const { overall_pass } = calcSfg2Overall(d)
    const result = db.prepare(`
      UPDATE strongfirst_test_sfg2 SET
        date=?, kb_weight_kg=?, double_kb_weight_kg=?, body_weight_kg=?,
        snatch_pass=?, tgu_pass=?, press_pass=?, double_press_pass=?,
        double_front_squat_pass=?, pistol_squat_pass=?, double_cj_pass=?, overall_pass=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(d.date,
      d.kb_weight_kg ?? null, d.double_kb_weight_kg ?? null, d.body_weight_kg ?? null,
      d.snatch_pass ?? null, d.tgu_pass ?? null, d.press_pass ?? null, d.double_press_pass ?? null,
      d.double_front_squat_pass ?? null, d.pistol_squat_pass ?? null, d.double_cj_pass ?? null,
      overall_pass, d.notes ?? null,
      req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM strongfirst_test_sfg2 WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/strongfirst-test-sfg2/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM strongfirst_test_sfg2 WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
