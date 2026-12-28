import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { calcSomatotype } from '../calculations/somatotype'
import { calcComposition } from '../calculations/composition'
import type { SomatotypeMeasurement } from '../../../shared/types'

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
  wrist_cm: z.number().positive().optional(),
  abdominal_mm: z.number().positive().optional(),
  thigh_mm: z.number().positive().optional(),
  notes: z.string().optional(),
})

export default function somatotypeRouter(db: Database.Database): Router {
  const router = Router()

  // La composizione dipende dal sesso dell'atleta, che può cambiare dopo il salvataggio:
  // si calcola quando si legge la misurazione, non quando la si scrive.
  type Row = Omit<SomatotypeMeasurement, 'composition' | 'composition_missing'>
  const sexOf = (athleteId: number | string) =>
    (db.prepare('SELECT sex FROM athletes WHERE id = ?').get(athleteId) as { sex: 'M' | 'F' | null } | undefined)?.sex
  const withComposition = (row: Row, sex = sexOf(row.athlete_id)): SomatotypeMeasurement => {
    const { composition, missing } = calcComposition(row, sex)
    return { ...row, composition, composition_missing: missing }
  }
  const byId = (id: number | bigint | string) =>
    withComposition(db.prepare('SELECT * FROM somatotype_measurements WHERE id = ?').get(id) as Row)

  router.get('/:athleteId/somatotype', (req, res) => {
    const rows = db.prepare(
      'SELECT * FROM somatotype_measurements WHERE athlete_id = ? ORDER BY date DESC'
    ).all(req.params.athleteId) as Row[]
    const sex = sexOf(req.params.athleteId)
    res.json(rows.map(r => withComposition(r, sex)))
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
         wrist_cm, abdominal_mm, thigh_mm, endo, meso, ecto, category, notes)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      req.params.athleteId, d.date, d.height_cm, d.weight_kg,
      d.triceps_mm, d.subscapular_mm, d.suprailiac_mm, d.calf_mm,
      d.humerus_cm, d.femur_cm, d.arm_circ_cm, d.calf_circ_cm,
      d.wrist_cm ?? null, d.abdominal_mm ?? null, d.thigh_mm ?? null,
      endo, meso, ecto, category, d.notes ?? null
    )
    res.status(201).json(byId(result.lastInsertRowid))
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
        calf_circ_cm=?, wrist_cm=?, abdominal_mm=?, thigh_mm=?, endo=?, meso=?, ecto=?, category=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(
      d.date, d.height_cm, d.weight_kg, d.triceps_mm, d.subscapular_mm,
      d.suprailiac_mm, d.calf_mm, d.humerus_cm, d.femur_cm, d.arm_circ_cm,
      d.calf_circ_cm, d.wrist_cm ?? null, d.abdominal_mm ?? null, d.thigh_mm ?? null, endo, meso, ecto, category, d.notes ?? null,
      req.params.id, req.params.athleteId
    )
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(byId(req.params.id))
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
