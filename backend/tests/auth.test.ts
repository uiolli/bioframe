import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest'
import request from 'supertest'
import type Database from 'better-sqlite3'
import { initDb } from '../src/db/schema'
import { createApp } from '../src/app'

const ADMIN = { username: 'Anna', password: 'cavallo-blu-42' }
const CENTER = { name: 'Centro Prova', city: 'Roma', phone: '06 123' }
const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg=='

let db: Database.Database
let app: ReturnType<typeof createApp>
beforeEach(() => { db = initDb(':memory:'); app = createApp(db) })
afterEach(() => { vi.useRealTimers() })

async function setup() {
  const agent = request.agent(app)
  const res = await agent.post('/api/setup').send({ center: CENTER, admin: ADMIN })
  expect(res.status).toBe(201)
  return { admin: agent, code: res.body.recovery_code as string, cookie: String(res.headers['set-cookie']) }
}
async function operator(admin: ReturnType<typeof request.agent>, username = 'Olga') {
  const password = 'lampada-verde-7'
  const { body } = await admin.post('/api/users').send({ username, password, role: 'operator' })
  const agent = request.agent(app)
  expect((await agent.post('/api/login').send({ username, password })).status).toBe(200)
  return { agent, id: body.id as number, username, password }
}

describe('prima configurazione', () => {
  it('prima della configurazione tutto è chiuso tranne lo stato', async () => {
    expect((await request(app).get('/api/status')).body).toEqual({ configured: false, user: null, center: null })
    expect((await request(app).get('/api/athletes')).status).toBe(401)
  })
  it('crea centro e amministratore, entra e mostra il codice di recupero', async () => {
    const { admin, code, cookie } = await setup()
    expect(code).toMatch(/^([A-Z2-9]{5}-){3}[A-Z2-9]{5}$/)
    expect(cookie).toMatch(/HttpOnly/i)
    expect(cookie).toMatch(/SameSite=Strict/i)
    const s = (await admin.get('/api/status')).body
    expect(s).toMatchObject({ configured: true, user: { username: 'Anna', role: 'admin' }, center: { name: 'Centro Prova' } })
  })
  it('non si può ripetere', async () => {
    await setup()
    expect((await request(app).post('/api/setup').send({ center: CENTER, admin: ADMIN })).status).toBe(409)
  })
  it('rifiuta password corte e centro senza nome, senza salvare nulla', async () => {
    expect((await request(app).post('/api/setup').send({ center: CENTER, admin: { ...ADMIN, password: 'corta' } })).status).toBe(400)
    expect((await request(app).post('/api/setup').send({ center: { name: ' ' }, admin: ADMIN })).status).toBe(400)
    expect((await request(app).get('/api/status')).body.configured).toBe(false)
  })
  it('non salva password, codice o sessione in chiaro', async () => {
    const { code, cookie } = await setup()
    const dump = JSON.stringify(['users', 'sessions', 'settings'].map(t => db.prepare(`SELECT * FROM ${t}`).all()))
    for (const secret of [ADMIN.password, code, /=([^;]+);/.exec(cookie)![1]]) expect(dump).not.toContain(secret)
  })
})

describe('accesso', () => {
  it('entra senza badare alle maiuscole del nome utente, esce e chiude la sessione', async () => {
    await setup()
    const a = request.agent(app)
    expect((await a.post('/api/login').send({ ...ADMIN, username: 'anna' })).status).toBe(200)
    expect((await a.get('/api/athletes')).status).toBe(200)
    expect((await a.post('/api/logout')).status).toBe(204)
    expect((await a.get('/api/athletes')).status).toBe(401)
  })
  it('dà la stessa risposta per password errata e utente inesistente', async () => {
    await setup()
    const wrong = await request(app).post('/api/login').send({ username: 'Anna', password: 'sbagliata-123' })
    const none = await request(app).post('/api/login').send({ username: 'Nessuno', password: 'sbagliata-123' })
    expect([wrong.status, none.status]).toEqual([401, 401])
    expect(wrong.body).toEqual(none.body)
  })
  it('dopo 5 errori fa aspettare, sempre di più, anche con la password giusta', async () => {
    await setup()
    vi.useFakeTimers({ toFake: ['Date'] })
    const bad = () => request(app).post('/api/login').send({ username: 'Anna', password: 'sbagliata-123' })
    for (let i = 0; i < 5; i++) expect((await bad()).status).toBe(401)
    const blocked = await request(app).post('/api/login').send(ADMIN)
    expect(blocked.status).toBe(429)
    const first = blocked.body.retry_after_s
    vi.setSystemTime(Date.now() + first * 1000 + 1)
    expect((await bad()).status).toBe(401)
    const second = (await bad()).body.retry_after_s
    expect(second).toBeGreaterThan(first)
    vi.setSystemTime(Date.now() + second * 1000 + 1)
    expect((await request(app).post('/api/login').send(ADMIN)).status).toBe(200)
  })
  it('la sessione scade dopo 12 ore senza uso, non prima', async () => {
    const { admin } = await setup()
    vi.useFakeTimers({ toFake: ['Date'] })
    const h = 3600_000
    vi.setSystemTime(Date.now() + 11 * h)
    expect((await admin.get('/api/athletes')).status).toBe(200)
    vi.setSystemTime(Date.now() + 11 * h)
    expect((await admin.get('/api/athletes')).status).toBe(200)
    vi.setSystemTime(Date.now() + 12 * h + 1000)
    expect((await admin.get('/api/athletes')).status).toBe(401)
  })
})

describe('ruoli', () => {
  it("l'operatore lavora sugli atleti ma non li elimina e non tocca centro e utenti", async () => {
    const { admin } = await setup()
    const { agent } = await operator(admin)
    const { body } = await agent.post('/api/athletes').send({ name: 'Atleta' })
    expect((await agent.get('/api/center')).status).toBe(200)
    expect((await agent.delete(`/api/athletes/${body.id}`)).status).toBe(403)
    expect((await agent.put('/api/center').send({ name: 'X' })).status).toBe(403)
    expect((await agent.get('/api/users')).status).toBe(403)
    expect((await agent.post('/api/users').send({ username: 'Z', password: 'x'.repeat(12), role: 'admin' })).status).toBe(403)
    expect((await agent.post('/api/recovery-code').send({ password: 'x' })).status).toBe(403)
    expect((await admin.delete(`/api/athletes/${body.id}`)).status).toBe(204)
  })
  it('un operatore può eliminare una misurazione', async () => {
    const { admin } = await setup()
    const { agent } = await operator(admin)
    const { body: a } = await agent.post('/api/athletes').send({ name: 'Atleta' })
    const { body: d } = await agent.post(`/api/athletes/${a.id}/dexa`).send({ date: '2026-01-01', bmc_kg: 3 })
    expect((await agent.delete(`/api/athletes/${a.id}/dexa/${d.id}`)).status).toBe(204)
  })
})

describe('utenti', () => {
  it("l'elenco non contiene mai le password", async () => {
    const { admin } = await setup()
    const { body } = await admin.get('/api/users')
    expect(Object.keys(body[0]).sort()).toEqual(['created_at', 'id', 'role', 'username'])
  })
  it('rifiuta un nome utente già usato', async () => {
    const { admin } = await setup()
    expect((await admin.post('/api/users').send({ username: 'ANNA', password: 'lampada-verde-7', role: 'operator' })).status).toBe(409)
  })
  it("non elimina né declassa l'ultimo amministratore", async () => {
    const { admin } = await setup()
    const { id } = (await admin.get('/api/users')).body[0]
    expect((await admin.put(`/api/users/${id}`).send({ role: 'operator' })).status).toBe(409)
    expect((await admin.delete(`/api/users/${id}`)).status).toBe(409)
  })
  it("cambiare password o eliminare un utente chiude subito le sue sessioni", async () => {
    const { admin } = await setup()
    const o = await operator(admin)
    expect((await admin.put(`/api/users/${o.id}`).send({ password: 'nuova-chiave-99' })).status).toBe(200)
    expect((await o.agent.get('/api/athletes')).status).toBe(401)
    expect((await o.agent.post('/api/login').send({ username: o.username, password: 'nuova-chiave-99' })).status).toBe(200)
    expect((await admin.delete(`/api/users/${o.id}`)).status).toBe(204)
    expect((await o.agent.get('/api/athletes')).status).toBe(401)
  })
  it('un utente cambia la propria password solo con quella attuale', async () => {
    const { admin } = await setup()
    const o = await operator(admin)
    expect((await o.agent.post('/api/me/password').send({ current: 'sbagliata-123', password: 'nuova-chiave-99' })).status).toBe(400)
    expect((await o.agent.post('/api/me/password').send({ current: o.password, password: 'nuova-chiave-99' })).status).toBe(204)
    expect((await o.agent.get('/api/athletes')).status).toBe(200)
    expect((await request(app).post('/api/login').send({ username: o.username, password: o.password })).status).toBe(401)
  })
})

describe('codice di recupero', () => {
  it("reimposta la password dell'amministratore una sola volta e ne dà uno nuovo", async () => {
    const { admin, code } = await setup()
    const body = { code: code.toLowerCase().replace(/-/g, ' '), username: 'anna', password: 'nuova-chiave-99' }
    const res = await request(app).post('/api/recover').send(body)
    expect(res.status).toBe(200)
    expect(res.body.recovery_code).not.toBe(code)
    expect((await admin.get('/api/athletes')).status).toBe(401)
    expect((await request(app).post('/api/login').send({ username: 'Anna', password: 'nuova-chiave-99' })).status).toBe(200)
    expect((await request(app).post('/api/recover').send(body)).status).toBe(401)
  })
  it('non vale per gli operatori e, dopo 5 errori, fa aspettare', async () => {
    const { admin, code } = await setup()
    await operator(admin)
    expect((await request(app).post('/api/recover').send({ code, username: 'Olga', password: 'nuova-chiave-99' })).status).toBe(400)
    const bad = () => request(app).post('/api/recover').send({ code: 'AAAAA-AAAAA-AAAAA-AAAAA', username: 'Anna', password: 'nuova-chiave-99' })
    for (let i = 0; i < 5; i++) expect((await bad()).status).toBe(401)
    expect((await bad()).status).toBe(429)
  })
  it("l'amministratore può crearne uno nuovo con la propria password", async () => {
    const { admin, code } = await setup()
    expect((await admin.post('/api/recovery-code').send({ password: 'sbagliata-123' })).status).toBe(400)
    const res = await admin.post('/api/recovery-code').send({ password: ADMIN.password })
    expect(res.status).toBe(200)
    expect((await request(app).post('/api/recover').send({ code, username: 'Anna', password: 'nuova-chiave-99' })).status).toBe(401)
  })
})

describe('dati del centro', () => {
  it('si modificano, compreso il logo, e si possono svuotare', async () => {
    const { admin } = await setup()
    const res = await admin.put('/api/center').send({ ...CENTER, vat_number: '01234567890', logo: PNG })
    expect(res.body).toMatchObject({ name: 'Centro Prova', vat_number: '01234567890', logo: PNG })
    expect((await request(app).get('/api/status')).body.center).toEqual({ name: 'Centro Prova', logo: PNG })
    expect((await admin.put('/api/center').send({ name: 'Solo nome' })).body).toMatchObject({ name: 'Solo nome', city: null, logo: null })
  })
  it('rifiuta loghi non validi o troppo grandi', async () => {
    const { admin } = await setup()
    const big = 'data:image/png;base64,' + Buffer.concat([Buffer.from('89504e470d0a1a0a', 'hex'), Buffer.alloc(1024 * 1024)]).toString('base64')
    for (const logo of ['data:image/svg+xml;base64,PHN2Zz4=', 'data:image/png;base64,AAAA', 'http://esempio/logo.png', big]) {
      expect((await admin.put('/api/center').send({ ...CENTER, logo })).status).toBe(400)
    }
  })
})

describe('rete', () => {
  it('non autorizza altri siti a leggere le risposte', async () => {
    const res = await request(app).get('/api/status').set('Origin', 'http://localhost:5173')
    expect(res.headers['access-control-allow-origin']).toBeUndefined()
  })
  it('un indirizzo API inesistente risponde 404 in JSON', async () => {
    const { admin } = await setup()
    const res = await admin.get('/api/niente')
    expect(res.status).toBe(404)
    expect(res.body.error).toBeTypeOf('string')
  })
})

describe('frontend sullo stesso indirizzo', () => {
  it("serve l'interfaccia a chiunque e lascia protette le API", async () => {
    const fs = await import('fs'), os = await import('os'), path = await import('path')
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bioframe-web-'))
    try {
      fs.writeFileSync(path.join(dir, 'index.html'), '<title>BioFrame</title>')
      const web = createApp(db, { frontendDir: dir })
      for (const url of ['/', '/athletes/3/strength']) expect((await request(web).get(url)).text).toContain('BioFrame')
      expect((await request(web).get('/api/athletes')).status).toBe(401)
    } finally { fs.rmSync(dir, { recursive: true, force: true }) }
  })
})
