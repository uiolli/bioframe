// bioframe/backend/src/routes/athletes.ts
import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'

const athleteSchema = z.object({
  name: z.string().min(1),
  birth_date: z.string().optional(),
  sex: z.enum(['M', 'F']).optional(),
  sport: z.string().optional(),
  notes: z.string().optional(),
})

const SECTION_TABLES = [
  'somatotype_measurements', 'body_composition_measurements',
  'strength_measurements', 'endurance_measurements',
  'flexibility_measurements', 'speed_measurements',
  'anthropometry_measurements', 'wellness_measurements',
]

export default function athletesRouter(db: Database.Database): Router {
  const router = Router()

  router.get('/', (_req, res) => {
    const athletes = db.prepare('SELECT * FROM athletes ORDER BY name').all()
    const withCount = athletes.map((a: any) => {
      const count = SECTION_TABLES.reduce((n, table) => {
        const row = db.prepare(`SELECT COUNT(*) as c FROM ${table} WHERE athlete_id = ?`).get(a.id) as { c: number }
        return n + (row.c > 0 ? 1 : 0)
      }, 0)
      return { ...a, sections_count: count }
    })
    res.json(withCount)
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
    ).run(d.name, d.birth_date ?? null, d.sex ?? null, d.sport ?? null, d.notes ?? null)
    const athlete = db.prepare('SELECT * FROM athletes WHERE id = ?').get(result.lastInsertRowid)
    res.status(201).json(athlete)
  })

  router.put('/:id', (req, res) => {
    const existing = db.prepare('SELECT * FROM athletes WHERE id = ?').get(req.params.id)
    if (!existing) return res.status(404).json({ error: 'Atleta non trovato' })
    const parse = athleteSchema.partial().safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    db.prepare(
      `UPDATE athletes SET
        name = COALESCE(?, name), birth_date = COALESCE(?, birth_date),
        sex = COALESCE(?, sex), sport = COALESCE(?, sport),
        notes = COALESCE(?, notes), updated_at = datetime('now')
       WHERE id = ?`
    ).run(d.name ?? null, d.birth_date ?? null, d.sex ?? null, d.sport ?? null, d.notes ?? null, req.params.id)
    res.json(db.prepare('SELECT * FROM athletes WHERE id = ?').get(req.params.id))
  })

  router.delete('/:id', (req, res) => {
    const result = db.prepare('DELETE FROM athletes WHERE id = ?').run(req.params.id)
    if (result.changes === 0) return res.status(404).json({ error: 'Atleta non trovato' })
    res.status(204).send()
  })

  return router
}
