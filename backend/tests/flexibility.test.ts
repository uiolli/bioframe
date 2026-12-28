import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { initDb } from '../src/db/schema'
import { appAs } from './helpers'

let app: ReturnType<typeof appAs>
let url: string

const FULL = {
  date: '2026-05-24',
  sit_reach_cm: 25.5,
  back_scratch_cm: -4,
  straight_leg_raise_deg: 78,
  thomas_test_score: 2,
  lunge_test_cm: 11.5,
  deep_squat_score: 3,
  notes: 'ok',
}

beforeEach(async () => {
  app = appAs(initDb(':memory:'))
  const res = await request(app).post('/api/athletes').send({ name: 'Test' })
  url = `/api/athletes/${res.body.id}/flexibility`
})

describe('flexibility API', () => {
  it('stores and returns every named test', async () => {
    const res = await request(app).post(url).send(FULL)
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject(FULL)
  })

  it('stores omitted tests as null', async () => {
    const res = await request(app).post(url).send({ date: '2026-05-24', sit_reach_cm: 20 })
    expect(res.status).toBe(201)
    expect(res.body.deep_squat_score).toBeNull()
  })

  it('accepts a score of 0', async () => {
    const res = await request(app).post(url).send({ date: '2026-05-24', deep_squat_score: 0 })
    expect(res.body.deep_squat_score).toBe(0)
  })

  it.each([
    ['thomas_test_score', 4],
    ['deep_squat_score', -1],
    ['deep_squat_score', 1.5],
  ])('rejects %s = %s', async (field, value) => {
    const res = await request(app).post(url).send({ date: '2026-05-24', [field]: value })
    expect(res.status).toBe(400)
  })

  it('rejects a missing date', async () => {
    const res = await request(app).post(url).send({ sit_reach_cm: 20 })
    expect(res.status).toBe(400)
  })

  it('lists measurements newest first', async () => {
    await request(app).post(url).send({ date: '2026-01-01', sit_reach_cm: 5 })
    await request(app).post(url).send({ date: '2026-03-01', sit_reach_cm: 6 })
    const res = await request(app).get(url)
    expect(res.body.map((m: { date: string }) => m.date)).toEqual(['2026-03-01', '2026-01-01'])
  })

  it('updates every named test', async () => {
    const { body } = await request(app).post(url).send({ date: '2026-01-01', sit_reach_cm: 5 })
    const res = await request(app).put(`${url}/${body.id}`).send(FULL)
    expect(res.status).toBe(200)
    expect(res.body).toMatchObject(FULL)
  })

  it('returns 404 when updating an unknown measurement', async () => {
    const res = await request(app).put(`${url}/999`).send(FULL)
    expect(res.status).toBe(404)
  })

  it('deletes a measurement', async () => {
    const { body } = await request(app).post(url).send(FULL)
    expect((await request(app).delete(`${url}/${body.id}`)).status).toBe(204)
    expect((await request(app).get(url)).body).toEqual([])
  })
})
