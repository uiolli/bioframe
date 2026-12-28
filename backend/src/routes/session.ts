import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { dateField } from '../validation'
import { insertSomatotype, somatotypeSchema } from './somatotype'
import { bodyCompositionSchema, insertBodyComposition } from './body-composition'
import { anthropometrySchema, insertAnthropometry } from './anthropometry'
import { insertStrength, strengthSchema } from './strength'
import { insertWellness, wellnessSchema } from './wellness'
import type { Athlete, MeasurementSession } from '../../../shared/types'

const part = z.record(z.unknown()).optional()
const schema = z.object({
  date: dateField,
  height_cm: z.number().positive().optional(),
  weight_kg: z.number().positive().optional(),
  notes: z.string().optional(),
  somatotype: part, anthropometry: part, strength: part, wellness: part,
})

/** Una sessione di misura: data, statura e peso valgono per tutte le parti. Salva tutto o niente. */
export default function sessionRouter(db: Database.Database): Router {
  const router = Router()

  router.post('/:athleteId/session', (req, res) => {
    const athlete = db.prepare('SELECT * FROM athletes WHERE id = ?').get(req.params.athleteId) as Athlete | undefined
    if (!athlete) return res.status(404).json({ error: 'Atleta non trovato' })
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const { date, height_cm, weight_kg, notes, somatotype, anthropometry, strength, wellness } = parse.data
    const id = req.params.athleteId

    // Prima si controllano tutte le parti, così l'errore elenca insieme ogni valore da correggere
    const fieldErrors: Record<string, string[] | undefined> = {}
    const inserts: [keyof MeasurementSession, () => unknown][] = []
    function add<S extends z.ZodTypeAny>(key: keyof MeasurementSession, s: S, data: object, insert: (d: z.output<S>) => unknown) {
      const r = s.safeParse(data)
      if (r.success) inserts.push([key, () => insert(r.data)])
      else Object.assign(fieldErrors, r.error.flatten().fieldErrors)
    }

    if (somatotype) add('somatotype', somatotypeSchema, { ...somatotype, date, height_cm, weight_kg, notes }, d => insertSomatotype(db, id, d))
    // Il somatotipo contiene già statura e peso: senza, vanno registrati a parte
    else if (weight_kg != null) add('body_composition', bodyCompositionSchema, { date, height_cm, weight_kg, notes }, d => insertBodyComposition(db, athlete, d))
    if (anthropometry) add('anthropometry', anthropometrySchema, { ...anthropometry, date, notes }, d => insertAnthropometry(db, id, d))
    if (strength) add('strength', strengthSchema, { ...strength, date, body_weight_kg: weight_kg, notes }, d => insertStrength(db, id, d))
    if (wellness) add('wellness', wellnessSchema, { ...wellness, date, notes }, d => insertWellness(db, id, d))

    if (Object.keys(fieldErrors).length) return res.status(400).json({ error: { formErrors: [], fieldErrors } })
    if (!inserts.length) return res.status(400).json({ error: 'Inserisci almeno una misura' })
    const saved = db.transaction(() => Object.fromEntries(inserts.map(([key, insert]) => [key, insert()])))()
    res.status(201).json(saved)
  })

  return router
}
