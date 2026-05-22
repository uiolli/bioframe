import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { calcSomatotype } from '../calculations/somatotype'

const schema = z.object({
  date: z.string(),
  height_cm: z.number().positive(),
  weight_kg: z.number().positive(),
  triceps_mm: z.number().positive(),
  subscapular_mm: z.number().positive(),
  suprailiac_mm: z.number().positive(),
  calf_mm: z.number().positive(),
  humerus_cm: z.number().positive(),
  femur_cm: z.number().positive(),
  arm_circ_cm: z.number().positive(),
  calf_circ_cm: z.number().positive(),
  notes: z.string().optional(),
})

export default function somatotypeRouter(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/somatotype', (req, res) => {
    const rows = db.prepare(
      'SELECT * FROM somatotype_measurements WHERE athlete_id = ? ORDER BY date DESC'
    ).all(req.params.athleteId)
    res.json(rows)
  })

  router.post('/:athleteId/somatotype', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const { endo, meso, ecto, category } = calcSomatotype(d)
    const result = db.prepare(`
      INSERT INTO somatotype_measurements
        (athlete_id, date, height_cm, weight_kg, triceps_mm, subscapular_mm,
         suprailiac_mm, calf_mm, humerus_cm, femur_cm, arm_circ_cm, calf_circ_cm,
         endo, meso, ecto, category, notes)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      req.params.athleteId, d.date, d.height_cm, d.weight_kg,
      d.triceps_mm, d.subscapular_mm, d.suprailiac_mm, d.calf_mm,
      d.humerus_cm, d.femur_cm, d.arm_circ_cm, d.calf_circ_cm,
      endo, meso, ecto, category, d.notes ?? null
    )
    res.status(201).json(
      db.prepare('SELECT * FROM somatotype_measurements WHERE id = ?').get(result.lastInsertRowid)
    )
  })

  router.put('/:athleteId/somatotype/:id', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const { endo, meso, ecto, category } = calcSomatotype(d)
    const result = db.prepare(`
      UPDATE somatotype_measurements SET
        date=?, height_cm=?, weight_kg=?, triceps_mm=?, subscapular_mm=?,
        suprailiac_mm=?, calf_mm=?, humerus_cm=?, femur_cm=?, arm_circ_cm=?,
        calf_circ_cm=?, endo=?, meso=?, ecto=?, category=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(
      d.date, d.height_cm, d.weight_kg, d.triceps_mm, d.subscapular_mm,
      d.suprailiac_mm, d.calf_mm, d.humerus_cm, d.femur_cm, d.arm_circ_cm,
      d.calf_circ_cm, endo, meso, ecto, category, d.notes ?? null,
      req.params.id, req.params.athleteId
    )
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM somatotype_measurements WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/somatotype/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM somatotype_measurements WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
