import { beforeEach, describe, expect, it } from 'vitest'
import request from 'supertest'
import type Database from 'better-sqlite3'
import { initDb } from '../src/db/schema'
import { createApp } from '../src/app'
import { appAs } from './helpers'

const TABLES = ['somatotype', 'body_composition', 'anthropometry', 'strength', 'wellness']
const SHARED = { date: '2026-03-10', height_cm: 180, weight_kg: 80 }
const SOMATOTYPE = {
  triceps_mm: 9, subscapular_mm: 10, suprailiac_mm: 8, calf_mm: 7, abdominal_mm: 12, thigh_mm: 11,
  humerus_cm: 7, femur_cm: 9.8, wrist_cm: 5.6, arm_circ_cm: 35, calf_circ_cm: 38,
}

describe('nuova misurazione: una sessione', () => {
  let db: Database.Database
  let app: ReturnType<typeof appAs>
  let url: string
  const counts = () => Object.fromEntries(TABLES.map(t => [t,
    (db.prepare(`SELECT COUNT(*) n FROM ${t}_measurements`).get() as { n: number }).n]))
  const NOTHING = { somatotype: 0, body_composition: 0, anthropometry: 0, strength: 0, wellness: 0 }

  beforeEach(async () => {
    db = initDb(':memory:')
    app = appAs(db)
    const { body } = await request(app).post('/api/athletes').send({ name: 'Atleta', sex: 'M' })
    url = `/api/athletes/${body.id}/session`
  })

  it('salva tutte le parti con la stessa data, statura e peso', async () => {
    const res = await request(app).post(url).send({
      ...SHARED, notes: 'mattina', somatotype: SOMATOTYPE,
      anthropometry: { waist_cm: 82, calf_cm: 38, wrist_cm: 5.6 },
      strength: { squat_1rm_kg: 160 }, wellness: { hrv_ms: 70, readiness_score: 8 },
    })
    expect(res.status).toBe(201)
    expect(res.body.somatotype).toMatchObject({ date: '2026-03-10', height_cm: 180, weight_kg: 80, notes: 'mattina' })
    expect(res.body.somatotype.composition.bone_kg).toBeGreaterThan(0)
    expect(res.body.anthropometry).toMatchObject({ date: '2026-03-10', waist_cm: 82, calf_cm: 38, wrist_cm: 5.6 })
    expect(res.body.strength).toMatchObject({ body_weight_kg: 80, squat_rel: 2 })
    expect(res.body.wellness).toMatchObject({ hrv_ms: 70, readiness_score: 8 })
    expect(counts()).toEqual({ ...NOTHING, somatotype: 1, anthropometry: 1, strength: 1, wellness: 1 })
  })

  it('senza somatotipo registra statura e peso', async () => {
    const res = await request(app).post(url).send(SHARED)
    expect(res.status).toBe(201)
    expect(res.body.body_composition).toMatchObject({ height_cm: 180, weight_kg: 80, bmi: 24.69 })
    expect(counts()).toEqual({ ...NOTHING, body_composition: 1 })
  })

  it('non salva nulla se una parte non è valida e dice quale valore correggere', async () => {
    const res = await request(app).post(url).send({ ...SHARED, somatotype: SOMATOTYPE, wellness: { readiness_score: 14 } })
    expect(res.status).toBe(400)
    expect(Object.keys(res.body.error.fieldErrors)).toEqual(['readiness_score'])
    expect(counts()).toEqual(NOTHING)
  })

  it('non salva nulla se la scrittura si interrompe a metà', async () => {
    db.exec(`CREATE TRIGGER stop BEFORE INSERT ON wellness_measurements BEGIN SELECT RAISE(ABORT, 'disco pieno'); END`)
    const res = await request(app).post(url).send({ ...SHARED, somatotype: SOMATOTYPE, wellness: { hrv_ms: 60 } })
    expect(res.status).toBe(500)
    expect(counts()).toEqual(NOTHING)
  })

  it('elenca insieme i valori non validi di più parti', async () => {
    const { triceps_mm, ...partial } = SOMATOTYPE
    const res = await request(app).post(url).send({ ...SHARED, somatotype: partial, strength: { squat_1rm_kg: -1 } })
    expect(Object.keys(res.body.error.fieldErrors).sort()).toEqual(['squat_1rm_kg', 'triceps_mm'])
  })

  it('chiede il peso alla forza e statura e peso al somatotipo', async () => {
    const res = await request(app).post(url).send({ date: '2026-03-10', somatotype: SOMATOTYPE, strength: { squat_1rm_kg: 100 } })
    expect(Object.keys(res.body.error.fieldErrors).sort()).toEqual(['body_weight_kg', 'height_cm', 'weight_kg'])
  })

  it('il solo benessere non richiede statura e peso', async () => {
    const res = await request(app).post(url).send({ date: '2026-03-10', wellness: { hrv_ms: 60 } })
    expect(res.status).toBe(201)
    expect(counts()).toEqual({ ...NOTHING, wellness: 1 })
  })

  it('non perde un peso senza statura', async () => {
    const res = await request(app).post(url).send({ date: '2026-03-10', weight_kg: 80, wellness: { hrv_ms: 60 } })
    expect(res.status).toBe(400)
    expect(Object.keys(res.body.error.fieldErrors)).toEqual(['height_cm'])
    expect(counts()).toEqual(NOTHING)
  })

  it('rifiuta una sessione vuota, una data sbagliata e un atleta inesistente', async () => {
    expect((await request(app).post(url).send({ date: '2026-03-10' })).status).toBe(400)
    expect((await request(app).post(url).send({ ...SHARED, date: '' })).status).toBe(400)
    expect((await request(app).post('/api/athletes/999/session').send(SHARED)).status).toBe(404)
    expect(counts()).toEqual(NOTHING)
  })

  it('richiede l\'accesso', async () => {
    expect((await request(createApp(db)).post(url).send(SHARED)).status).toBe(401)
  })
})
