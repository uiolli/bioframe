import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { dateField } from '../validation'
import { calcVo2max } from '../calculations/endurance'

/** Limiti per ogni test: fermano gli errori di unità (es. km al posto di metri). */
const LIMITS = { cooper: [600, 5000], beep: [1, 23], manual: [10, 100] } as const

const schema = z.object({
  date: dateField,
  test_type: z.enum(['cooper', 'beep', 'manual']),
  test_value: z.number().positive(),
  resting_hr: z.number().positive().optional(),
  anaerobic_threshold_hr: z.number().positive().optional(),
  notes: z.string().optional(),
}).refine(d => d.test_value >= LIMITS[d.test_type][0] && d.test_value <= LIMITS[d.test_type][1],
  { path: ['test_value'], message: 'Fuori dai limiti del test' })

export default function enduranceRouter(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/endurance', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM endurance_measurements WHERE athlete_id = ? ORDER BY date DESC, id DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/endurance', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const vo2max = calcVo2max(d.test_type, d.test_value)
    const result = db.prepare(`
      INSERT INTO endurance_measurements
        (athlete_id, date, test_type, test_value, vo2max, resting_hr, anaerobic_threshold_hr, notes)
      VALUES (?,?,?,?,?,?,?,?)
    `).run(req.params.athleteId, d.date, d.test_type, d.test_value, vo2max,
      d.resting_hr ?? null, d.anaerobic_threshold_hr ?? null, d.notes ?? null)
    res.status(201).json(db.prepare('SELECT * FROM endurance_measurements WHERE id = ?').get(result.lastInsertRowid))
  })

  router.put('/:athleteId/endurance/:id', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const vo2max = calcVo2max(d.test_type, d.test_value)
    const result = db.prepare(`
      UPDATE endurance_measurements SET
        date=?, test_type=?, test_value=?, vo2max=?, resting_hr=?, anaerobic_threshold_hr=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(d.date, d.test_type, d.test_value, vo2max,
      d.resting_hr ?? null, d.anaerobic_threshold_hr ?? null, d.notes ?? null,
      req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM endurance_measurements WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/endurance/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM endurance_measurements WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
