import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import fs from 'fs'
import os from 'os'
import path from 'path'
import Database from 'better-sqlite3'
import { initDb } from '../src/db/schema'
import { appAs } from './helpers'

let app: ReturnType<typeof appAs>
let url: string

const FULL = {
  date: '2026-05-24', shoulders_cm: 118, chest_cm: 101, waist_cm: 84, hips_cm: 98,
  arm_cm: 36, thigh_cm: 58, humerus_diam_cm: 7, femur_diam_cm: 9.8,
  arm_length_cm: 76, leg_length_cm: 92, notes: 'ok',
}

beforeEach(async () => {
  app = appAs(initDb(':memory:'))
  const res = await request(app).post('/api/athletes').send({ name: 'Test' })
  url = `/api/athletes/${res.body.id}/anthropometry`
})

describe('anthropometry API', () => {
  it('stores every measurement, including shoulders and chest', async () => {
    const res = await request(app).post(url).send(FULL)
    expect(res.status).toBe(201)
    expect(res.body).toMatchObject(FULL)
    expect((await request(app).get(url)).body[0]).toMatchObject(FULL)
  })

  it('updates every measurement', async () => {
    const { body } = await request(app).post(url).send({ date: '2026-01-01', waist_cm: 80 })
    expect(body.shoulders_cm).toBeNull()
    const res = await request(app).put(`${url}/${body.id}`).send(FULL)
    expect(res.body).toMatchObject(FULL)
  })

  it.each(['shoulders_cm', 'chest_cm'])('rejects a non-positive %s', async field => {
    expect((await request(app).post(url).send({ date: '2026-01-01', [field]: 0 })).status).toBe(400)
  })

  it('returns 404 for unknown measurements and deletes known ones', async () => {
    expect((await request(app).put(`${url}/999`).send(FULL)).status).toBe(404)
    const { body } = await request(app).post(url).send(FULL)
    expect((await request(app).delete(`${url}/${body.id}`)).status).toBe(204)
    expect((await request(app).delete(`${url}/${body.id}`)).status).toBe(404)
  })
})

describe('anthropometry migration', () => {
  it('adds the new columns to an existing database without losing rows', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bioframe-'))
    const file = path.join(dir, 'old.db')
    const old = new Database(file)
    old.exec(`
      CREATE TABLE athletes (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL);
      CREATE TABLE anthropometry_measurements (
        id INTEGER PRIMARY KEY AUTOINCREMENT, athlete_id INTEGER NOT NULL, date TEXT NOT NULL,
        waist_cm REAL, hips_cm REAL, arm_cm REAL, thigh_cm REAL, humerus_diam_cm REAL,
        femur_diam_cm REAL, arm_length_cm REAL, leg_length_cm REAL, notes TEXT);
      INSERT INTO athletes (name) VALUES ('A');
      INSERT INTO anthropometry_measurements (athlete_id, date, waist_cm) VALUES (1, '2026-01-01', 80);`)
    old.close()
    initDb(file).close()
    const db = initDb(file) // la migrazione è ripetibile
    expect(db.prepare('SELECT waist_cm, shoulders_cm, chest_cm FROM anthropometry_measurements').all())
      .toEqual([{ waist_cm: 80, shoulders_cm: null, chest_cm: null }])
    db.close()
    fs.rmSync(dir, { recursive: true })
  })
})
