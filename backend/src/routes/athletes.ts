// bioframe/backend/src/routes/athletes.ts
import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { dateField } from '../validation'

// Un campo vuoto cancella il valore salvato: per questo '' è ammesso e diventa NULL.
const athleteSchema = z.object({
  name: z.string().trim().min(1),
  birth_date: z.union([dateField, z.literal('')]).optional(),
  sex: z.enum(['M', 'F', '']).optional(),
  sport: z.string().optional(),
  notes: z.string().optional(),
})

/** Le sezioni della scheda, ognuna con le tabelle che la riempiono. */
const SECTIONS = [
  ['somatotype_measurements'],
  ['body_composition_measurements', 'dexa_measurements'],
  ['anthropometry_measurements'],
  ['strength_measurements'],
  ['endurance_measurements'],
  ['running_measurements'],
  ['speed_measurements'],
  ['flexibility_measurements'],
  ['strongfirst_test_sfg1', 'strongfirst_test_sfg2', 'strongfirst_ss', 'strongfirst_etk', 'strongfirst_pm'],
  ['wellness_measurements'],
]
const SECTIONS_COUNT = SECTIONS.map(tables =>
  `(${tables.map(t => `EXISTS(SELECT 1 FROM ${t} WHERE athlete_id = a.id)`).join(' OR ')})`).join(' + ')

export default function athletesRouter(db: Database.Database): Router {
  const router = Router()

  router.get('/', (_req, res) => {
    res.json(db.prepare(`SELECT a.*, ${SECTIONS_COUNT} AS sections_count FROM athletes a ORDER BY name COLLATE NOCASE`).all())
  })

  router.get('/:id', (req, res) => {
    const athlete = db.prepare('SELECT * FROM athletes WHERE id = ?').get(req.params.id)
    if (!athlete) return res.status(404).json({ error: 'Atleta non trovato' })
    res.json(athlete)
  })

  router.post('/', (req, res) => {
    const parse = athleteSchema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(
      'INSERT INTO athletes (name, birth_date, sex, sport, notes) VALUES (?, ?, ?, ?, ?)'
    ).run(d.name, d.birth_date || null, d.sex || null, d.sport || null, d.notes || null)
    const athlete = db.prepare('SELECT * FROM athletes WHERE id = ?').get(result.lastInsertRowid)
    res.status(201).json(athlete)
  })

  router.put('/:id', (req, res) => {
    const existing = db.prepare('SELECT * FROM athletes WHERE id = ?').get(req.params.id)
    if (!existing) return res.status(404).json({ error: 'Atleta non trovato' })
    const parse = athleteSchema.partial().safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const next = { ...(existing as object), ...parse.data } as Record<string, unknown>
    db.prepare(
      "UPDATE athletes SET name=?, birth_date=?, sex=?, sport=?, notes=?, updated_at=datetime('now') WHERE id=?"
    ).run(next.name, next.birth_date || null, next.sex || null, next.sport || null, next.notes || null, req.params.id)
    res.json(db.prepare('SELECT * FROM athletes WHERE id = ?').get(req.params.id))
  })

  router.delete('/:id', (req, res) => {
    const result = db.prepare('DELETE FROM athletes WHERE id = ?').run(req.params.id)
    if (result.changes === 0) return res.status(404).json({ error: 'Atleta non trovato' })
    res.status(204).send()
  })

  return router
}
