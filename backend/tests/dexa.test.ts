import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { initDb } from '../src/db/schema'
import { createApp } from '../src/app'

let app: ReturnType<typeof createApp>
let url: string

beforeEach(async () => {
  app = createApp(initDb(':memory:'))
  const { body } = await request(app).post('/api/athletes').send({ name: 'Test' })
  url = `/api/athletes/${body.id}/dexa`
})

const EXAM = { date: '2026-05-22', bmc_kg: 2.9, bmd_g_cm2: 1.21, z_score: -0.4, t_score: 0.3, notes: 'Referto' }

describe('esami DEXA', () => {
  it('crea, elenca dal più recente, modifica ed elimina', async () => {
    const a = await request(app).post(url).send(EXAM)
    expect(a.status).toBe(201)
    expect(a.body).toMatchObject(EXAM)
    await request(app).post(url).send({ ...EXAM, date: '2026-11-02' })
    const list = await request(app).get(url)
    expect(list.body.map((e: { date: string }) => e.date)).toEqual(['2026-11-02', '2026-05-22'])
    const upd = await request(app).put(`${url}/${a.body.id}`).send({ date: EXAM.date, bmc_kg: 3 })
    expect(upd.body).toMatchObject({ bmc_kg: 3, z_score: null })
    expect((await request(app).delete(`${url}/${a.body.id}`)).status).toBe(204)
    expect((await request(app).delete(`${url}/${a.body.id}`)).status).toBe(404)
  })

  it('accetta un referto con un solo valore, anche uno Z-score pari a zero', async () => {
    const res = await request(app).post(url).send({ date: '2026-05-22', z_score: 0 })
    expect(res.status).toBe(201)
    expect(res.body.z_score).toBe(0)
  })

  it('rifiuta un referto senza valori o con valori impossibili', async () => {
    for (const bad of [{ date: '2026-05-22' }, { ...EXAM, bmc_kg: 2900 }, { ...EXAM, bmd_g_cm2: 0 }, { ...EXAM, t_score: 40 }]) {
      expect((await request(app).post(url).send(bad)).status).toBe(400)
    }
  })

  it('risponde 404 per un atleta inesistente', async () => {
    expect((await request(app).post('/api/athletes/999/dexa').send(EXAM)).status).toBe(404)
  })
})
