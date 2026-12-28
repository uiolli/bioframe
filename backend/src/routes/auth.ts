import { Router, type NextFunction, type Request, type Response } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { hashSecret, newRecoveryCode, normalizeCode, tokenHash, verifySecret } from '../auth/secrets'
import {
  clearSessionCookie, closeSessions, createSession, currentUser, readToken, requireRole, setSessionCookie,
} from '../auth/sessions'
import { Throttle } from '../auth/throttle'
import { centerSchema, readCenter, saveCenter } from './center'
import type { AppStatus, SessionUser, UserAccount } from '../../../shared/types'

const username = z.string().trim().min(3).max(40)
const newPassword = z.string().min(10).max(200)
const role = z.enum(['admin', 'operator'])
const anyPassword = z.string().max(200)

const setupSchema = z.object({ center: centerSchema, admin: z.object({ username, password: newPassword }) })
const loginSchema = z.object({ username: z.string().trim().max(200), password: anyPassword })
const recoverSchema = z.object({ code: z.string().max(100), username: z.string().trim().max(200), password: newPassword })
const createUserSchema = z.object({ username, password: newPassword, role })
const updateUserSchema = z.object({ username: username.optional(), password: newPassword.optional(), role: role.optional() })
const ownPasswordSchema = z.object({ current: anyPassword, password: newPassword })

type UserRow = SessionUser & { password_hash: string }
type Handler = (req: Request, res: Response) => Promise<unknown>
/** Express 4 non intercetta gli errori delle funzioni asincrone. */
const wrap = (fn: Handler) => (req: Request, res: Response, next: NextFunction) => { fn(req, res).catch(next) }

const RECOVERY = 'recovery_code_hash'
const WRONG_LOGIN = 'Nome utente o password non corretti'

const isTaken = (err: unknown) => (err as { code?: string }).code === 'SQLITE_CONSTRAINT_UNIQUE'
const findUser = (db: Database.Database, name: string) =>
  db.prepare('SELECT * FROM users WHERE username = ?').get(name) as UserRow | undefined
const addUser = (db: Database.Database, name: string, hash: string, r: string) =>
  Number(db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?,?,?)').run(name, hash, r).lastInsertRowid)
const saveRecovery = (db: Database.Database, hash: string) =>
  db.prepare('INSERT OR REPLACE INTO settings (key, value) VALUES (?,?)').run(RECOVERY, hash)
const isConfigured = (db: Database.Database) => !!db.prepare("SELECT 1 FROM users WHERE role = 'admin'").get()

async function freshRecovery() {
  const code = newRecoveryCode()
  return { code, hash: await hashSecret(normalizeCode(code)) }
}

const tooMany = (res: Response, seconds: number) =>
  res.status(429).json({ error: `Troppi tentativi. Riprova tra ${seconds} secondi.`, retry_after_s: seconds })

/** Stato, prima configurazione, ingresso, uscita e recupero: le uniche API aperte a chi non è entrato. */
export function publicAuthRouter(db: Database.Database): Router {
  const router = Router()
  const throttle = new Throttle()

  router.get('/status', (req, res) => {
    const center = readCenter(db)
    const status: AppStatus = {
      configured: isConfigured(db),
      user: currentUser(db, req),
      center: center ? { name: center.name, logo: center.logo } : null,
    }
    res.json(status)
  })

  router.post('/setup', wrap(async (req, res) => {
    const done = () => res.status(409).json({ error: 'BioFrame è già configurato' })
    if (isConfigured(db)) return done()
    const parse = setupSchema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const { center, admin } = parse.data
    const [hash, recovery] = await Promise.all([hashSecret(admin.password), freshRecovery()])
    const token = db.transaction(() => {
      if (isConfigured(db)) return null // un'altra richiesta è arrivata prima
      saveCenter(db, center)
      saveRecovery(db, recovery.hash)
      return createSession(db, addUser(db, admin.username, hash, 'admin'))
    })()
    if (!token) return done()
    setSessionCookie(req, res, token)
    res.status(201).json({ recovery_code: recovery.code })
  }))

  router.post('/login', wrap(async (req, res) => {
    const parse = loginSchema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const key = `user:${parse.data.username.toLowerCase()}`
    const wait = throttle.attempt(key)
    if (wait) return tooMany(res, wait)
    const user = findUser(db, parse.data.username)
    if (!await verifySecret(parse.data.password, user?.password_hash)) return res.status(401).json({ error: WRONG_LOGIN })
    throttle.success(key)
    setSessionCookie(req, res, createSession(db, user!.id))
    res.json({ id: user!.id, username: user!.username, role: user!.role })
  }))

  router.post('/logout', (req, res) => {
    const token = readToken(req)
    if (token) db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(tokenHash(token))
    clearSessionCookie(req, res)
    res.status(204).send()
  })

  router.post('/recover', wrap(async (req, res) => {
    const parse = recoverSchema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const wait = throttle.attempt('recovery')
    if (wait) return tooMany(res, wait)
    const used = (db.prepare('SELECT value FROM settings WHERE key = ?').get(RECOVERY) as { value: string } | undefined)?.value
    if (!await verifySecret(normalizeCode(parse.data.code), used)) return res.status(401).json({ error: 'Codice di recupero non corretto' })
    throttle.success('recovery')
    const user = findUser(db, parse.data.username)
    if (user?.role !== 'admin') {
      // Chi ha il codice può vedere i nomi: serve a chi ha dimenticato anche quello.
      const names = (db.prepare("SELECT username FROM users WHERE role = 'admin' ORDER BY username").all() as { username: string }[]).map(u => u.username)
      return res.status(400).json({ error: `Il codice è giusto, ma il nome utente non è di un amministratore. Amministratori: ${names.join(', ')}` })
    }
    const [hash, recovery] = await Promise.all([hashSecret(parse.data.password), freshRecovery()])
    const token = db.transaction(() => {
      // Il codice vale una volta sola, anche con due richieste simultanee
      if (db.prepare('UPDATE settings SET value = ? WHERE key = ? AND value = ?').run(recovery.hash, RECOVERY, used).changes === 0) return null
      db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, user.id)
      closeSessions(db, user.id)
      return createSession(db, user.id)
    })()
    if (!token) return res.status(401).json({ error: 'Codice di recupero non corretto' })
    throttle.success(`user:${user.username.toLowerCase()}`)
    setSessionCookie(req, res, token)
    res.json({ recovery_code: recovery.code })
  }))

  return router
}

/** Gestione degli utenti e del proprio accesso: da montare dopo `requireLogin`. */
export function accountRouter(db: Database.Database): Router {
  const router = Router()
  const admin = requireRole('admin')
  const throttle = new Throttle()
  const FIELDS = 'id, username, role, created_at'
  const account = (id: number | string) => db.prepare(`SELECT ${FIELDS} FROM users WHERE id = ?`).get(id) as UserAccount | undefined
  const otherAdmins = (id: number) =>
    (db.prepare("SELECT COUNT(*) AS n FROM users WHERE role = 'admin' AND id <> ?").get(id) as { n: number }).n

  /** Chiede di nuovo la password a chi è già entrato. Risponde da sé se non è giusta. */
  async function confirmPassword(res: Response, password: string): Promise<boolean> {
    const me = res.locals.user as SessionUser
    const wait = throttle.attempt(String(me.id))
    if (wait) { tooMany(res, wait); return false }
    const row = db.prepare('SELECT password_hash FROM users WHERE id = ?').get(me.id) as { password_hash: string } | undefined
    if (!await verifySecret(password, row?.password_hash)) {
      res.status(400).json({ error: 'La password attuale non è corretta' })
      return false
    }
    throttle.success(String(me.id))
    return true
  }

  router.post('/me/password', wrap(async (req, res) => {
    const parse = ownPasswordSchema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    if (!await confirmPassword(res, parse.data.current)) return
    const me = res.locals.user as SessionUser
    const hash = await hashSecret(parse.data.password)
    db.prepare('UPDATE users SET password_hash = ? WHERE id = ?').run(hash, me.id)
    closeSessions(db, me.id, readToken(req))
    res.status(204).send()
  }))

  router.post('/recovery-code', admin, wrap(async (req, res) => {
    const parse = z.object({ password: anyPassword }).safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    if (!await confirmPassword(res, parse.data.password)) return
    const { code, hash } = await freshRecovery()
    saveRecovery(db, hash)
    res.json({ recovery_code: code })
  }))

  router.get('/users', admin, (_req, res) => {
    res.json(db.prepare(`SELECT ${FIELDS} FROM users ORDER BY username`).all())
  })

  router.post('/users', admin, wrap(async (req, res) => {
    const parse = createUserSchema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const hash = await hashSecret(parse.data.password)
    try {
      res.status(201).json(account(addUser(db, parse.data.username, hash, parse.data.role)))
    } catch (err) {
      if (!isTaken(err)) throw err
      res.status(409).json({ error: 'Nome utente già usato' })
    }
  }))

  router.put('/users/:id', admin, wrap(async (req, res) => {
    const parse = updateUserSchema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const hash = d.password ? await hashSecret(d.password) : null
    const user = account(req.params.id)
    if (!user) return res.status(404).json({ error: 'Utente non trovato' })
    if (user.role === 'admin' && d.role === 'operator' && otherAdmins(user.id) === 0) {
      return res.status(409).json({ error: "Non puoi togliere il ruolo all'ultimo amministratore" })
    }
    try {
      db.prepare('UPDATE users SET username = COALESCE(?, username), role = COALESCE(?, role), password_hash = COALESCE(?, password_hash) WHERE id = ?')
        .run(d.username ?? null, d.role ?? null, hash, user.id)
    } catch (err) {
      if (!isTaken(err)) throw err
      return res.status(409).json({ error: 'Nome utente già usato' })
    }
    if (hash) closeSessions(db, user.id, user.id === (res.locals.user as SessionUser).id ? readToken(req) : '')
    res.json(account(user.id))
  }))

  router.delete('/users/:id', admin, (req, res) => {
    const user = account(req.params.id)
    if (!user) return res.status(404).json({ error: 'Utente non trovato' })
    if (user.role === 'admin' && otherAdmins(user.id) === 0) {
      return res.status(409).json({ error: "Non puoi eliminare l'ultimo amministratore" })
    }
    db.prepare('DELETE FROM users WHERE id = ?').run(user.id)
    res.status(204).send()
  })

  return router
}
