// bioframe/backend/tests/athletes.test.ts
import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { initDb } from '../src/db/schema'
import { appAs } from './helpers'
import type Database from 'better-sqlite3'

let db: Database.Database
let app: ReturnType<typeof appAs>

beforeEach(() => {
  db = initDb(':memory:')
  app = appAs(db)
})

describe('GET /api/athletes', () => {
  it('returns empty array', async () => {
    const res = await request(app).get('/api/athletes')
    expect(res.status).toBe(200)
    expect(res.body).toEqual([])
  })
})

describe('sections_count', () => {
  it('conta ogni sezione una volta, comprese corsa, StrongFirst e DEXA', async () => {
    const { body: a } = await request(app).post('/api/athletes').send({ name: 'Test' })
    const add = (domain: string, d: object) => request(app).post(`/api/athletes/${a.id}/${domain}`).send({ date: '2026-01-10', ...d })
    await add('running', { dist_10km_s: 2700 })
    await add('strongfirst-ss', { kb_weight_kg: 32 })
    await add('strongfirst-pm', { kb_weight_kg: 24 })
    await add('dexa', { bmc_kg: 2.9 })
    await add('body-composition', { height_cm: 180, weight_kg: 80 })
    expect((await request(app).get('/api/athletes')).body[0].sections_count).toBe(3)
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

  it('un campo vuoto cancella il valore, un campo assente lo lascia', async () => {
    const { body: a } = await request(app).post('/api/athletes')
      .send({ name: 'Test', birth_date: '2000-05-15', sex: 'M', sport: 'Nuoto', notes: 'nota' })
    const res = await request(app).put(`/api/athletes/${a.id}`).send({ birth_date: '', sex: '', sport: '' })
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject({ name: 'Test', birth_date: null, sex: null, sport: null, notes: 'nota' })
  })

  it('rifiuta una data di nascita impossibile e un nome vuoto', async () => {
    const { body: a } = await request(app).post('/api/athletes').send({ name: 'Test' })
    expect((await request(app).put(`/api/athletes/${a.id}`).send({ birth_date: '2000-02-31' })).status).toBe(400)
    expect((await request(app).put(`/api/athletes/${a.id}`).send({ name: '  ' })).status).toBe(400)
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
