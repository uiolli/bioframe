import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { dateField } from '../validation'
import { calcBodyComposition, ageFromBirthDate } from '../calculations/body-composition'
import type { Athlete } from '../../../shared/types'

export const bodyCompositionSchema = z.object({
  date: dateField,
  height_cm: z.number().positive(),
  weight_kg: z.number().positive(),
  notes: z.string().optional(),
})

export function insertBodyComposition(db: Database.Database, athlete: Athlete, d: z.infer<typeof bodyCompositionSchema>) {
  const age = athlete.birth_date ? ageFromBirthDate(athlete.birth_date) : null
  const { bmi, body_fat_pct, lean_mass_kg } = calcBodyComposition(d.height_cm, d.weight_kg, age, athlete.sex)
  const result = db.prepare(
    'INSERT INTO body_composition_measurements (athlete_id, date, height_cm, weight_kg, bmi, body_fat_pct, lean_mass_kg, notes) VALUES (?,?,?,?,?,?,?,?)'
  ).run(athlete.id, d.date, d.height_cm, d.weight_kg, bmi, body_fat_pct, lean_mass_kg, d.notes ?? null)
  return db.prepare('SELECT * FROM body_composition_measurements WHERE id = ?').get(result.lastInsertRowid)
}

export default function bodyCompositionRouter(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/body-composition', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM body_composition_measurements WHERE athlete_id = ? ORDER BY date DESC, id DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/body-composition', (req, res) => {
    const parse = bodyCompositionSchema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const athlete = db.prepare('SELECT * FROM athletes WHERE id = ?').get(req.params.athleteId) as Athlete
    if (!athlete) return res.status(404).json({ error: 'Atleta non trovato' })
    res.status(201).json(insertBodyComposition(db, athlete, parse.data))
  })

  router.put('/:athleteId/body-composition/:id', (req, res) => {
    const parse = bodyCompositionSchema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const athlete = db.prepare('SELECT * FROM athletes WHERE id = ?').get(req.params.athleteId) as Athlete
    if (!athlete) return res.status(404).json({ error: 'Atleta non trovato' })
    const d = parse.data
    const age = athlete.birth_date ? ageFromBirthDate(athlete.birth_date) : null
    const { bmi, body_fat_pct, lean_mass_kg } = calcBodyComposition(d.height_cm, d.weight_kg, age, athlete.sex)
    const result = db.prepare(
      'UPDATE body_composition_measurements SET date=?, height_cm=?, weight_kg=?, bmi=?, body_fat_pct=?, lean_mass_kg=?, notes=? WHERE id=? AND athlete_id=?'
    ).run(d.date, d.height_cm, d.weight_kg, bmi, body_fat_pct, lean_mass_kg, d.notes ?? null, req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM body_composition_measurements WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/body-composition/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM body_composition_measurements WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
