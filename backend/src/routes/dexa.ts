import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'

// I limiti servono a fermare gli errori di unità (es. grammi al posto di kg).
const schema = z.object({
  date: z.string().min(1),
  bmc_kg: z.number().positive().max(10).optional(),
  bmd_g_cm2: z.number().positive().max(3).optional(),
  z_score: z.number().min(-10).max(10).optional(),
  t_score: z.number().min(-10).max(10).optional(),
  notes: z.string().optional(),
}).refine(
  d => [d.bmc_kg, d.bmd_g_cm2, d.z_score, d.t_score].some(v => v !== undefined),
  { message: 'Inserisci almeno un valore del referto' },
)

export default function dexaRouter(db: Database.Database): Router {
  const router = Router()
  const byId = db.prepare('SELECT * FROM dexa_measurements WHERE id = ?')

  router.get('/:athleteId/dexa', (req, res) => {
    res.json(db.prepare('SELECT * FROM dexa_measurements WHERE athlete_id = ? ORDER BY date DESC').all(req.params.athleteId))
  })

  router.post('/:athleteId/dexa', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    if (!db.prepare('SELECT 1 FROM athletes WHERE id = ?').get(req.params.athleteId)) {
      return res.status(404).json({ error: 'Atleta non trovato' })
    }
    const d = parse.data
    const result = db.prepare(
      'INSERT INTO dexa_measurements (athlete_id, date, bmc_kg, bmd_g_cm2, z_score, t_score, notes) VALUES (?,?,?,?,?,?,?)'
    ).run(req.params.athleteId, d.date, d.bmc_kg ?? null, d.bmd_g_cm2 ?? null, d.z_score ?? null, d.t_score ?? null, d.notes ?? null)
    res.status(201).json(byId.get(result.lastInsertRowid))
  })

  router.put('/:athleteId/dexa/:id', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(
      'UPDATE dexa_measurements SET date=?, bmc_kg=?, bmd_g_cm2=?, z_score=?, t_score=?, notes=? WHERE id=? AND athlete_id=?'
    ).run(d.date, d.bmc_kg ?? null, d.bmd_g_cm2 ?? null, d.z_score ?? null, d.t_score ?? null, d.notes ?? null, req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(byId.get(req.params.id))
  })

  router.delete('/:athleteId/dexa/:id', (req, res) => {
    const result = db.prepare('DELETE FROM dexa_measurements WHERE id = ? AND athlete_id = ?').run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
