import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { initDb } from '../src/db/schema'
import { createApp } from '../src/app'
import type Database from 'better-sqlite3'

const VALID_MEASUREMENT = {
  date: '2026-05-22',
  height_cm: 175, weight_kg: 75,
  triceps_mm: 8, subscapular_mm: 10, suprailiac_mm: 9, calf_mm: 8,
  humerus_cm: 7.2, femur_cm: 9.5, arm_circ_cm: 36, calf_circ_cm: 38,
}

let db: Database.Database
let app: ReturnType<typeof createApp>
let athleteId: number

beforeEach(async () => {
  db = initDb(':memory:')
  app = createApp(db)
  const res = await request(app).post('/api/athletes').send({ name: 'Test Atleta' })
  athleteId = res.body.id
})

describe('GET /api/athletes/:id/somatotype', () => {
  it('returns empty array initially', async () => {
    const res = await request(app).get(`/api/athletes/${athleteId}/somatotype`)
    expect(res.status).toBe(200)
    expect(res.body).toEqual([])
  })
})

describe('POST /api/athletes/:id/somatotype', () => {
  it('crea misurazione e calcola endo/meso/ecto', async () => {
    const res = await request(app)
      .post(`/api/athletes/${athleteId}/somatotype`)
      .send(VALID_MEASUREMENT)
    expect(res.status).toBe(201)
    expect(res.body.endo).toBeTypeOf('number')
    expect(res.body.meso).toBeTypeOf('number')
    expect(res.body.ecto).toBeTypeOf('number')
    expect(res.body.category).toBeTypeOf('string')
  })

  it('restituisce 400 per dati mancanti', async () => {
    const res = await request(app)
      .post(`/api/athletes/${athleteId}/somatotype`)
      .send({ date: '2026-05-22', height_cm: 175 })
    expect(res.status).toBe(400)
  })
})

describe('DELETE /api/athletes/:id/somatotype/:measId', () => {
  it('elimina la misurazione', async () => {
    const create = await request(app)
      .post(`/api/athletes/${athleteId}/somatotype`)
      .send(VALID_MEASUREMENT)
    const measId = create.body.id
    const del = await request(app).delete(`/api/athletes/${athleteId}/somatotype/${measId}`)
    expect(del.status).toBe(204)
  })
})

describe('composizione in 4 parti nel somatotipo', () => {
  const FULL = { ...VALID_MEASUREMENT, wrist_cm: 5.6, abdominal_mm: 12, thigh_mm: 11 }
  const url = () => `/api/athletes/${athleteId}/somatotype`

  it('salva le misure nuove e restituisce la composizione', async () => {
    await request(app).put(`/api/athletes/${athleteId}`).send({ sex: 'M' })
    const res = await request(app).post(url()).send(FULL)
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject({ wrist_cm: 5.6, abdominal_mm: 12, thigh_mm: 11, composition_missing: [] })
    expect(res.body.composition.bone_kg).toBeGreaterThan(0)
    const list = await request(app).get(url())
    expect(list.body[0].composition).toEqual(res.body.composition)
  })

  it('senza le misure facoltative salva lo stesso e dice che cosa manca', async () => {
    const res = await request(app).post(url()).send(VALID_MEASUREMENT)
    expect(res.status).toBe(201)
    expect(res.body.composition).toBeNull()
    expect(res.body.composition_missing).toEqual(['sex', 'wrist_cm', 'abdominal_mm', 'thigh_mm'])
  })

  it('usa il sesso attuale anche per le misurazioni già salvate', async () => {
    await request(app).post(url()).send(FULL)
    await request(app).put(`/api/athletes/${athleteId}`).send({ sex: 'F' })
    const list = await request(app).get(url())
    expect(list.body[0].composition.fat_pct).toBeCloseTo(12.56, 2)
  })

  it('aggiorna e può svuotare le misure facoltative', async () => {
    await request(app).put(`/api/athletes/${athleteId}`).send({ sex: 'M' })
    const { body } = await request(app).post(url()).send(FULL)
    const upd = await request(app).put(`${url()}/${body.id}`).send({ ...FULL, thigh_mm: 14 })
    expect(upd.body.thigh_mm).toBe(14)
    const cleared = await request(app).put(`${url()}/${body.id}`).send(VALID_MEASUREMENT)
    expect(cleared.body.wrist_cm).toBeNull()
    expect(cleared.body.composition_missing).toEqual(['wrist_cm', 'abdominal_mm', 'thigh_mm'])
  })

  it('rifiuta valori non positivi', async () => {
    const res = await request(app).post(url()).send({ ...FULL, wrist_cm: 0 })
    expect(res.status).toBe(400)
  })
})
