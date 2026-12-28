import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { initDb } from '../src/db/schema'
import { appAs } from './helpers'
import type Database from 'better-sqlite3'

let db: Database.Database
let app: ReturnType<typeof appAs>
let aid: number

beforeEach(async () => {
  db = initDb(':memory:')
  app = appAs(db)
  const res = await request(app).post('/api/athletes').send({ name: 'KB Athlete' })
  aid = res.body.id
})

// ── SFG1 ────────────────────────────────────────────────────────────────────

describe('GET /strongfirst-test-sfg1', () => {
  it('returns empty array', async () => {
    const res = await request(app).get(`/api/athletes/${aid}/strongfirst-test-sfg1`)
    expect(res.status).toBe(200)
    expect(res.body).toEqual([])
  })
})

describe('POST /strongfirst-test-sfg1', () => {
  it('creates record and derives snatch_pass and overall_pass', async () => {
    const res = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-test-sfg1`)
      .send({ date: '2026-05-24', snatch_reps: 100, snatch_time_s: 295, tgu_pass: 1, press_pass: 1, deadlift_pass: 1 })
    expect(res.status).toBe(201)
    expect(res.body.snatch_pass).toBe(1)
    expect(res.body.overall_pass).toBe(1)
  })

  it('derives snatch_pass=0 when reps < 100', async () => {
    const res = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-test-sfg1`)
      .send({ date: '2026-05-24', snatch_reps: 90, snatch_time_s: 295 })
    expect(res.status).toBe(201)
    expect(res.body.snatch_pass).toBe(0)
    expect(res.body.overall_pass).toBe(0)
  })

  it('returns 400 when date is missing', async () => {
    const res = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-test-sfg1`)
      .send({ snatch_reps: 100 })
    expect(res.status).toBe(400)
  })

  it('creates with a single value', async () => {
    const res = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-test-sfg1`)
      .send({ date: '2026-05-24', kb_weight_kg: 24 })
    expect(res.status).toBe(201)
    expect(res.body.snatch_pass).toBeNull()
  })
})

describe('PUT /strongfirst-test-sfg1/:id', () => {
  it('updates record and recomputes derived values', async () => {
    const create = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-test-sfg1`)
      .send({ date: '2026-05-24', snatch_reps: 90, snatch_time_s: 295 })
    const id = create.body.id
    const res = await request(app)
      .put(`/api/athletes/${aid}/strongfirst-test-sfg1/${id}`)
      .send({ date: '2026-05-24', snatch_reps: 100, snatch_time_s: 295, tgu_pass: 1, press_pass: 1, deadlift_pass: 1 })
    expect(res.status).toBe(200)
    expect(res.body.snatch_pass).toBe(1)
    expect(res.body.overall_pass).toBe(1)
  })

  it('returns 404 for unknown id', async () => {
    const res = await request(app)
      .put(`/api/athletes/${aid}/strongfirst-test-sfg1/9999`)
      .send({ date: '2026-05-24', kb_weight_kg: 24 })
    expect(res.status).toBe(404)
  })
})

describe('DELETE /strongfirst-test-sfg1/:id', () => {
  it('deletes record', async () => {
    const create = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-test-sfg1`)
      .send({ date: '2026-05-24' })
    await request(app).delete(`/api/athletes/${aid}/strongfirst-test-sfg1/${create.body.id}`)
    const list = await request(app).get(`/api/athletes/${aid}/strongfirst-test-sfg1`)
    expect(list.body).toHaveLength(0)
  })
})

// ── SFG2 ────────────────────────────────────────────────────────────────────

describe('POST /strongfirst-test-sfg2', () => {
  it('derives overall_pass=1 when all 7 pass', async () => {
    const res = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-test-sfg2`)
      .send({
        date: '2026-05-24',
        snatch_pass: 1, tgu_pass: 1, press_pass: 1,
        double_press_pass: 1, double_front_squat_pass: 1,
        pistol_squat_pass: 1, double_cj_pass: 1,
      })
    expect(res.status).toBe(201)
    expect(res.body.overall_pass).toBe(1)
  })

  it('derives overall_pass=0 when any pass is missing', async () => {
    const res = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-test-sfg2`)
      .send({ date: '2026-05-24', snatch_pass: 1 })
    expect(res.status).toBe(201)
    expect(res.body.overall_pass).toBe(0)
  })
})

describe('DELETE /strongfirst-test-sfg2/:id', () => {
  it('deletes record', async () => {
    const c = await request(app).post(`/api/athletes/${aid}/strongfirst-test-sfg2`).send({ date: '2026-05-24' })
    await request(app).delete(`/api/athletes/${aid}/strongfirst-test-sfg2/${c.body.id}`)
    const list = await request(app).get(`/api/athletes/${aid}/strongfirst-test-sfg2`)
    expect(list.body).toHaveLength(0)
  })
})

// ── S&S ─────────────────────────────────────────────────────────────────────

describe('POST /strongfirst-ss', () => {
  it('creates S&S session', async () => {
    const res = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-ss`)
      .send({ date: '2026-05-24', kb_weight_kg: 32, swings_sets: 10, swings_reps_per_set: 10, tgu_reps_per_side: 5, time_total_s: 1140 })
    expect(res.status).toBe(201)
    expect(res.body.kb_weight_kg).toBe(32)
    expect(res.body.time_total_s).toBe(1140)
  })

  it('returns 400 when date missing', async () => {
    const res = await request(app).post(`/api/athletes/${aid}/strongfirst-ss`).send({ kb_weight_kg: 32 })
    expect(res.status).toBe(400)
  })
})

describe('PUT /strongfirst-ss/:id', () => {
  it('updates session', async () => {
    const c = await request(app).post(`/api/athletes/${aid}/strongfirst-ss`).send({ date: '2026-05-24', kb_weight_kg: 32 })
    const res = await request(app).put(`/api/athletes/${aid}/strongfirst-ss/${c.body.id}`).send({ date: '2026-05-24', kb_weight_kg: 36 })
    expect(res.status).toBe(200)
    expect(res.body.kb_weight_kg).toBe(36)
  })
})

// ── ETK ─────────────────────────────────────────────────────────────────────

describe('POST /strongfirst-etk', () => {
  it('creates ETK session', async () => {
    const res = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-etk`)
      .send({ date: '2026-05-24', kb_weight_kg: 24, ladder_rungs: 3, ladder_sets: 5 })
    expect(res.status).toBe(201)
    expect(res.body.ladder_rungs).toBe(3)
  })
})

// ── PM ──────────────────────────────────────────────────────────────────────

describe('POST /strongfirst-pm', () => {
  it('creates PM session', async () => {
    const res = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-pm`)
      .send({ date: '2026-05-24', kb_weight_kg: 24, swing_sets: 10, swing_reps_per_set: 10, tgu_reps_per_side: 5 })
    expect(res.status).toBe(201)
    expect(res.body.kb_weight_kg).toBe(24)
  })
})
