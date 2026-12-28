import { describe, it, expect } from 'vitest'
import request from 'supertest'
import { initDb } from '../src/db/schema'
import { createApp } from '../src/app'
import { seedDemo } from '../src/seed'

// I moduli di modifica rimandano la riga letta, con null al posto dei campi vuoti.
const DOMAINS = ['somatotype', 'body-composition', 'strength', 'endurance', 'flexibility', 'anthropometry', 'wellness', 'running']

describe('una misurazione letta si può risalvare senza modifiche', () => {
  const db = initDb(':memory:')
  seedDemo(db)
  const app = createApp(db)
  it.each(DOMAINS)('%s', async domain => {
    let tested = 0
    for (const { id } of (await request(app).get('/api/athletes')).body) {
      const url = `/api/athletes/${id}/${domain}`
      const row = (await request(app).get(url)).body[0]
      if (!row) continue
      tested++
      const res = await request(app).put(`${url}/${row.id}`).send(row)
      expect(res.body.error).toBeUndefined()
      expect(res.body).toEqual(row)
    }
    expect(tested).toBeGreaterThan(0)
  })

  // Il peso serve ai watt ma non è salvato: chi modifica lo reinserisce.
  it('speed, reinserendo il peso', async () => {
    const [{ id }] = (await request(app).get('/api/athletes')).body
    const url = `/api/athletes/${id}/speed`
    const row = (await request(app).get(url)).body[0]
    const res = await request(app).put(`${url}/${row.id}`).send({ ...row, body_weight_kg: 70 })
    expect(res.status).toBe(200)
    expect(res.body.sprint_10m_s).toBe(row.sprint_10m_s)
  })
})
