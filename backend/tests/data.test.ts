import { describe, it, expect, beforeEach, afterEach } from 'vitest'
import fs from 'fs'
import os from 'os'
import path from 'path'
import request from 'supertest'
import { initDb } from '../src/db/schema'
import { appAs } from './helpers'
import { dailyBackup } from '../src/backup'
import { startServer } from '../src/server'
import { completeDemo, loadDemo } from '../src/demo'
import type Database from 'better-sqlite3'

const rows = (db: Database.Database, sql: string) => db.prepare(sql).all() as Record<string, any>[]
const count = (db: Database.Database, table: string) => rows(db, `SELECT COUNT(*) AS n FROM ${table}`)[0].n as number
const real = (db: Database.Database, name = 'Persona Reale') =>
  Number(db.prepare('INSERT INTO athletes (name) VALUES (?)').run(name).lastInsertRowid)

let db: Database.Database
beforeEach(() => { db = initDb(':memory:') })

describe('un database nuovo', () => {
  it('non contiene atleti né misure', () => {
    for (const { name } of rows(db, "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%'")) expect(count(db, name)).toBe(0)
  })
})

describe('dati di esempio completi', () => {
  it('ogni sezione dell’app ha dati per tutti e cinque gli atleti', () => {
    loadDemo(db)
    for (const t of ['somatotype', 'body_composition', 'dexa', 'strength', 'endurance', 'flexibility', 'speed', 'anthropometry', 'wellness', 'running']) {
      expect(rows(db, `SELECT COUNT(DISTINCT athlete_id) AS n FROM ${t}_measurements`)[0].n, t).toBe(5)
    }
  })
  it.each([
    ['speed_measurements', ['body_weight_kg', 'watts_estimated', 'sprint_60m_s', 'sprint_100m_s', 'sprint_400m_s', 'horizontal_jump_cm']],
    ['anthropometry_measurements', ['calf_cm', 'wrist_cm', 'humerus_diam_cm', 'femur_diam_cm', 'arm_length_cm', 'leg_length_cm']],
    ['endurance_measurements', ['anaerobic_threshold_hr']],
    ['running_measurements', ['threshold_aerobic', 'threshold_anaerobic']],
  ])('%s non ha valori mancanti', (table, cols) => {
    loadDemo(db)
    for (const c of cols) expect(rows(db, `SELECT COUNT(*) AS n FROM ${table} WHERE ${c} IS NULL`)[0].n, c).toBe(0)
  })
  it('le date finiscono da poco e mai nel futuro', () => {
    loadDemo(db, new Date('2027-08-20T10:00:00Z'))
    const [{ a, b }] = rows(db, 'SELECT MIN(date) AS a, MAX(date) AS b FROM strongfirst_test_sfg2 UNION ALL SELECT MIN(date), MAX(date) FROM wellness_measurements ORDER BY 2 DESC')
    expect(b <= '2027-08-20').toBe(true)
    expect(b > '2027-08-01').toBe(true)
    expect(a < b).toBe(true)
  })
  it('completare non cambia i valori già presenti e non tocca gli altri atleti', () => {
    const id = Number(db.prepare("INSERT INTO athletes (name, sex, demo) VALUES ('Esempio','M',1)").run().lastInsertRowid)
    const other = real(db)
    for (const a of [id, other]) db.prepare("INSERT INTO speed_measurements (athlete_id, date, sprint_30m_s, sprint_60m_s, vertical_jump_cm) VALUES (?, '2026-01-01', 4, 7.7, 50)").run(a)
    completeDemo(db)
    completeDemo(db)
    expect(rows(db, `SELECT sprint_60m_s, sprint_100m_s IS NULL AS vuoto FROM speed_measurements WHERE athlete_id = ${id}`)).toEqual([{ sprint_60m_s: 7.7, vuoto: 0 }])
    expect(rows(db, `SELECT sprint_100m_s, horizontal_jump_cm FROM speed_measurements WHERE athlete_id = ${other}`)).toEqual([{ sprint_100m_s: null, horizontal_jump_cm: null }])
    expect(count(db, `dexa_measurements WHERE athlete_id = ${other}`)).toBe(0)
  })
})

describe('API dei dati', () => {
  it('carica e toglie gli esempi lasciando le persone reali', async () => {
    const app = appAs(db), id = real(db)
    db.prepare("INSERT INTO wellness_measurements (athlete_id, date, rpe) VALUES (?, '2026-01-01', 5)").run(id)
    expect((await request(app).post('/api/data/demo')).status).toBe(201)
    expect((await request(app).get('/api/data')).body.demo).toBe(5)
    expect((await request(app).get('/api/athletes')).body.filter((a: any) => a.demo)).toHaveLength(5)
    expect((await request(app).post('/api/data/demo')).status).toBe(409)
    expect((await request(app).delete('/api/data/demo')).status).toBe(204)
    expect((await request(app).get('/api/athletes')).body.map((a: any) => a.name)).toEqual(['Persona Reale'])
    expect(count(db, 'wellness_measurements')).toBe(1)
  })
  it('è riservata agli amministratori', async () => {
    const app = appAs(db, 'operator')
    expect((await request(app).get('/api/data')).status).toBe(403)
    expect((await request(app).post('/api/data/demo')).status).toBe(403)
    expect((await request(app).delete('/api/data/demo')).status).toBe(403)
    expect((await request(app).get('/api/data/backup')).status).toBe(403)
    expect((await request(app).post('/api/data/restore').type('application/octet-stream').send(Buffer.from('x'))).status).toBe(403)
  })
})

describe('copie di sicurezza', () => {
  let dir: string
  beforeEach(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bioframe-')) })
  afterEach(() => { fs.rmSync(dir, { recursive: true, force: true }) })
  const download = (app: any) => request(app).get('/api/data/backup').buffer().parse((res, cb) => {
    const parts: Buffer[] = []
    res.on('data', (c: Buffer) => parts.push(c)); res.on('end', () => cb(null, Buffer.concat(parts)))
  })
  const restore = (app: any, data: Buffer) => request(app).post('/api/data/restore').type('application/octet-stream').send(data)

  it('una copia scaricata si ripristina su un’altra installazione', async () => {
    const file = initDb(path.join(dir, 'a.db')) // su file, come nell'uso reale
    const source = appAs(file)
    loadDemo(file); real(file)
    const copy = await download(source)
    expect(copy.status).toBe(200)
    expect(copy.headers['content-disposition']).toMatch(/bioframe-copia-\d{4}-\d{2}-\d{2}\.db/)

    const target = appAs(db); real(db, 'Da sostituire')
    expect((await restore(target, copy.body)).status).toBe(204)
    expect(rows(db, 'SELECT name FROM athletes ORDER BY name')).toEqual(rows(file, 'SELECT name FROM athletes ORDER BY name'))
    for (const t of ['speed_measurements', 'dexa_measurements', 'users']) expect(count(db, t), t).toBe(count(file, t))
    expect(count(db, 'sessions')).toBe(0) // si rientra con gli utenti della copia
    file.close()
  })
  it('un file sbagliato non cambia niente', async () => {
    const app = appAs(db); real(db)
    const empty = initDb(':memory:')
    for (const bad of [Buffer.from('non è un database'), Buffer.alloc(0), empty.serialize()]) {
      const res = await restore(app, bad)
      expect(res.status).toBe(400)
      expect(res.body.error).toMatch(/copia/i)
    }
    expect(rows(db, 'SELECT name FROM athletes')).toEqual([{ name: 'Persona Reale' }])
  })
  it('prima di ripristinare mette da parte i dati attuali', async () => {
    const source = initDb(':memory:')
    const copy = (await download(appAs(source))).body
    appAs(db); real(db, 'Da ritrovare')
    const { restoreBackup } = await import('../src/backup')
    restoreBackup(db, copy, dir)
    const [saved] = fs.readdirSync(dir)
    expect(saved).toMatch(/^bioframe-prima-del-ripristino-/)
    const old = initDb(path.join(dir, saved))
    expect(rows(old, 'SELECT name FROM athletes')).toEqual([{ name: 'Da ritrovare' }])
    old.close()
  })
  it('rifiuta una copia fatta da una versione più recente', async () => {
    const newer = initDb(':memory:')
    const app = appAs(newer)
    newer.exec('ALTER TABLE athletes ADD COLUMN novita TEXT')
    const res = await restore(appAs(db), (await download(app)).body)
    expect(res.status).toBe(400)
    expect(res.body.error).toMatch(/versione più recente/)
  })
  it('ogni giorno una copia, si tengono le ultime 30', () => {
    real(db)
    const day = (n: number) => new Date(2026, 0, n, 12)
    dailyBackup(db, dir, day(1)); dailyBackup(db, dir, day(1))
    expect(fs.readdirSync(dir)).toEqual(['bioframe-2026-01-01.db'])
    fs.writeFileSync(path.join(dir, 'appunti.txt'), 'non mio')
    for (let i = 2; i <= 35; i++) dailyBackup(db, dir, day(i))
    const files = fs.readdirSync(dir).filter(f => f.endsWith('.db'))
    expect(files).toHaveLength(30)
    expect(files[0]).toBe('bioframe-2026-01-06.db')
    expect(fs.existsSync(path.join(dir, 'appunti.txt'))).toBe(true)
  })
})

describe('avvio del server', () => {
  it('crea database e copia del giorno; la porta occupata è un errore', async () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bioframe-'))
    const options = { dbPath: path.join(dir, 'bioframe.db'), backupDir: path.join(dir, 'copie') }
    const first = await startServer({ ...options, port: 0 })
    try {
      const status = await (await fetch(`http://127.0.0.1:${first.port}/api/status`)).json()
      expect(status).toEqual({ configured: false, user: null, center: null })
      expect(fs.readdirSync(options.backupDir)).toHaveLength(1)
      await expect(startServer({ ...options, port: first.port })).rejects.toMatchObject({ code: 'EADDRINUSE' })
    } finally {
      first.close()
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})
