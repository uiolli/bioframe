import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { initDb } from '../src/db/schema'
import { appAs } from './helpers'
import type Database from 'better-sqlite3'

let db: Database.Database
let app: ReturnType<typeof appAs>
let athleteId: number

beforeEach(async () => {
  db = initDb(':memory:')
  app = appAs(db)
  const res = await request(app).post('/api/athletes').send({ name: 'Test Runner' })
  athleteId = res.body.id
})

describe('GET /api/athletes/:id/running', () => {
  it('returns empty array initially', async () => {
    const res = await request(app).get(`/api/athletes/${athleteId}/running`)
    expect(res.status).toBe(200)
    expect(res.body).toEqual([])
  })
})

describe('POST /api/athletes/:id/running', () => {
  it('creates a running measurement with all fields', async () => {
    const res = await request(app)
      .post(`/api/athletes/${athleteId}/running`)
      .send({
        date: '2026-05-24',
        fc_max: 185,
        fc_rest: 52,
        threshold_anaerobic: 172,
        dist_5000m_s: 1200,
        dist_10km_s: 2580,
      })
    expect(res.status).toBe(201)
    expect(res.body.fc_max).toBe(185)
    expect(res.body.dist_5000m_s).toBe(1200)
    expect(res.body.threshold_anaerobic).toBe(172)
  })

  it('returns 400 when date is missing', async () => {
    const res = await request(app)
      .post(`/api/athletes/${athleteId}/running`)
      .send({ fc_max: 185 })
    expect(res.status).toBe(400)
  })

  it('creates measurement with a single value', async () => {
    const res = await request(app)
      .post(`/api/athletes/${athleteId}/running`)
      .send({ date: '2026-05-24', dist_10km_s: 2700 })
    expect(res.status).toBe(201)
    expect(res.body.fc_max).toBeNull()
  })
})

describe('PUT /api/athletes/:id/running/:measId', () => {
  it('updates fc_max', async () => {
    const create = await request(app)
      .post(`/api/athletes/${athleteId}/running`)
      .send({ date: '2026-05-24', fc_max: 185 })
    const measId = create.body.id
    const res = await request(app)
      .put(`/api/athletes/${athleteId}/running/${measId}`)
      .send({ date: '2026-05-24', fc_max: 190 })
    expect(res.status).toBe(200)
    expect(res.body.fc_max).toBe(190)
  })

  it('returns 404 for unknown id', async () => {
    const res = await request(app)
      .put(`/api/athletes/${athleteId}/running/9999`)
      .send({ date: '2026-05-24', dist_10km_s: 2700 })
    expect(res.status).toBe(404)
  })
})

describe('DELETE /api/athletes/:id/running/:measId', () => {
  it('deletes the measurement', async () => {
    const create = await request(app)
      .post(`/api/athletes/${athleteId}/running`)
      .send({ date: '2026-05-24', fc_max: 185 })
    const measId = create.body.id
    const del = await request(app).delete(`/api/athletes/${athleteId}/running/${measId}`)
    expect(del.status).toBe(204)
    const get = await request(app).get(`/api/athletes/${athleteId}/running`)
    expect(get.body).toHaveLength(0)
  })
})
