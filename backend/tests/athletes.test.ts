// bioframe/backend/tests/athletes.test.ts
import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { initDb } from '../src/db/schema'
import { createApp } from '../src/app'
import type Database from 'better-sqlite3'

let db: Database.Database
let app: ReturnType<typeof createApp>

beforeEach(() => {
  db = initDb(':memory:')
  app = createApp(db)
})

describe('GET /api/athletes', () => {
  it('returns empty array', async () => {
    const res = await request(app).get('/api/athletes')
    expect(res.status).toBe(200)
    expect(res.body).toEqual([])
  })
})

describe('POST /api/athletes', () => {
  it('creates athlete and returns 201', async () => {
    const res = await request(app)
      .post('/api/athletes')
      .send({ name: 'Luca Bianchi', sex: 'M', sport: 'Calcio', birth_date: '2000-05-15' })
    expect(res.status).toBe(201)
    expect(res.body.id).toBeTypeOf('number')
    expect(res.body.name).toBe('Luca Bianchi')
  })

  it('returns 400 when name is missing', async () => {
    const res = await request(app).post('/api/athletes').send({ sex: 'M' })
    expect(res.status).toBe(400)
  })
})

describe('PUT /api/athletes/:id', () => {
  it('updates athlete', async () => {
    const create = await request(app).post('/api/athletes').send({ name: 'Test' })
    const id = create.body.id
    const res = await request(app).put(`/api/athletes/${id}`).send({ name: 'Test Updated', sport: 'Nuoto' })
    expect(res.status).toBe(200)
    expect(res.body.name).toBe('Test Updated')
  })
})

describe('DELETE /api/athletes/:id', () => {
  it('deletes athlete', async () => {
    const create = await request(app).post('/api/athletes').send({ name: 'Test' })
    const id = create.body.id
    const del = await request(app).delete(`/api/athletes/${id}`)
    expect(del.status).toBe(204)
    const get = await request(app).get(`/api/athletes/${id}`)
    expect(get.status).toBe(404)
  })
})
