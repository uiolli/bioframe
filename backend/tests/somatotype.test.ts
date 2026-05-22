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
