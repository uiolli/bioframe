import fs from 'fs'
import os from 'os'
import path from 'path'
import request from 'supertest'
import { afterAll, beforeAll, describe, expect, it } from 'vitest'
import { createApp } from '../src/app'
import { isAllowedHost } from '../src/auth/hosts'
import { initDb } from '../src/db/schema'
import { runService, serviceOptions } from '../src/service'

describe('isAllowedHost', () => {
  it.each(['localhost:48731', 'localhost', '127.0.0.1:48731', 'pc.tail1234.ts.net', 'PC.tail1234.ts.net:443'])('accetta %s', h =>
    expect(isAllowedHost(h)).toBe(true))
  it.each([undefined, '', 'evil.example', 'ts.net', 'ts.net.evil.example', 'localhost.evil.example', 'evil.example:48731', 'evil/pc.ts.net'])('rifiuta %s', h =>
    expect(isAllowedHost(h)).toBe(false))
})

describe('richieste dal browser', () => {
  const app = createApp(initDb(':memory:'))
  const admin = { username: 'capo', password: 'una password lunga' }

  it('rifiuta un nome estraneo, anche per le pagine', async () => {
    expect((await request(app).get('/api/status').set('Host', 'evil.example')).status).toBe(403)
    expect((await request(app).get('/').set('Host', 'evil.example')).status).toBe(403)
    expect((await request(app).get('/api/status').set('Host', 'pc.tail1234.ts.net')).status).toBe(200)
  })

  it('usa un cookie Secure solo in HTTPS', async () => {
    const cookie = (res: request.Response) => String(res.headers['set-cookie'])
    const setup = await request(app).post('/api/setup').set('X-Forwarded-Proto', 'https').send({ center: { name: 'Centro' }, admin })
    expect(setup.status).toBe(201)
    expect(cookie(setup)).toContain('Secure')
    expect(cookie(await request(app).post('/api/login').set('X-Forwarded-Proto', 'https').send(admin))).toContain('Secure')
    const plain = cookie(await request(app).post('/api/login').send(admin))
    expect(plain).toContain('HttpOnly')
    expect(plain).not.toContain('Secure')
    expect(cookie(await request(app).post('/api/logout').set('X-Forwarded-Proto', 'https'))).toContain('Secure')
  })
})

describe('servizio', () => {
  let dir: string
  beforeAll(() => { dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bioframe-servizio-')) })
  afterAll(() => fs.rmSync(dir, { recursive: true, force: true }))

  it('prende cartelle e porta dalle variabili', () => {
    expect(serviceOptions({ BIOFRAME_DATA: 'C:/d', BIOFRAME_WEB: 'C:/w' })).toEqual({
      dbPath: path.join('C:/d', 'dati', 'bioframe.db'), backupDir: path.join('C:/d', 'copie'), frontendDir: 'C:/w', port: 48731,
    })
    expect(serviceOptions({ BIOFRAME_DATA: 'C:/d', BIOFRAME_WEB: 'C:/w', BIOFRAME_PORT: '5000' }).port).toBe(5000)
  })

  it('dice quale variabile manca', () => {
    expect(() => serviceOptions({ BIOFRAME_WEB: 'C:/w' })).toThrow('BIOFRAME_DATA')
    expect(() => serviceOptions({ BIOFRAME_DATA: 'C:/d' })).toThrow('BIOFRAME_WEB')
  })

  it('crea le cartelle, e con la porta occupata si ferma senza cambiarla', async () => {
    const env = { BIOFRAME_DATA: dir, BIOFRAME_WEB: dir, BIOFRAME_PORT: '0' }
    const first = await runService(env)
    try {
      expect(fs.existsSync(path.join(dir, 'dati', 'bioframe.db'))).toBe(true)
      await expect(runService({ ...env, BIOFRAME_PORT: String(first.port) })).rejects.toThrow(`La porta ${first.port} è già usata da un altro programma`)
    } finally { first.close() }
  })
})
