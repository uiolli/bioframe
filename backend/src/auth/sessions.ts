import type { NextFunction, Request, Response } from 'express'
import type Database from 'better-sqlite3'
import { newToken, tokenHash } from './secrets'
import type { Role, SessionUser } from '../../../shared/types'

export const SESSION_COOKIE = 'bioframe_session'
export const IDLE_MS = 12 * 60 * 60 * 1000
const TOUCH_MS = 60 * 1000 // l'uso si registra al massimo una volta al minuto

export function createSession(db: Database.Database, userId: number): string {
  const token = newToken()
  db.prepare('DELETE FROM sessions WHERE last_seen < ?').run(Date.now() - IDLE_MS)
  db.prepare('INSERT INTO sessions (token_hash, user_id, last_seen) VALUES (?,?,?)').run(tokenHash(token), userId, Date.now())
  return token
}

/** Chiude le sessioni dell'utente, tranne quella indicata. */
export function closeSessions(db: Database.Database, userId: number, exceptToken = '') {
  db.prepare('DELETE FROM sessions WHERE user_id = ? AND token_hash <> ?').run(userId, tokenHash(exceptToken))
}

export function readToken(req: Request): string | undefined {
  for (const part of (req.headers.cookie ?? '').split(';')) {
    const [name, value] = part.trim().split('=')
    if (name === SESSION_COOKIE) return value
  }
}

/** In HTTPS si arriva da Tailscale Serve, che lo dichiara in questa intestazione. */
const cookieOptions = (req: Request) =>
  ({ httpOnly: true, sameSite: 'strict', path: '/', secure: req.headers['x-forwarded-proto'] === 'https' }) as const
export const setSessionCookie = (req: Request, res: Response, token: string) => res.cookie(SESSION_COOKIE, token, cookieOptions(req))
export const clearSessionCookie = (req: Request, res: Response) => res.clearCookie(SESSION_COOKIE, cookieOptions(req))

export function currentUser(db: Database.Database, req: Request): SessionUser | null {
  const token = readToken(req)
  if (!token) return null
  const hash = tokenHash(token)
  const row = db.prepare(`
    SELECT u.id, u.username, u.role, s.last_seen FROM sessions s JOIN users u ON u.id = s.user_id WHERE s.token_hash = ?
  `).get(hash) as (SessionUser & { last_seen: number }) | undefined
  if (!row) return null
  const idle = Date.now() - row.last_seen
  if (idle > IDLE_MS) {
    db.prepare('DELETE FROM sessions WHERE token_hash = ?').run(hash)
    return null
  }
  if (idle > TOUCH_MS) db.prepare('UPDATE sessions SET last_seen = ? WHERE token_hash = ?').run(Date.now(), hash)
  return { id: row.id, username: row.username, role: row.role }
}

export const requireLogin = (db: Database.Database) => (req: Request, res: Response, next: NextFunction) => {
  const user = currentUser(db, req)
  if (!user) return res.status(401).json({ error: 'Accesso richiesto' })
  res.locals.user = user
  next()
}

export const requireRole = (role: Role) => (_req: Request, res: Response, next: NextFunction) => {
  if ((res.locals.user as SessionUser).role !== role) return res.status(403).json({ error: 'Operazione riservata agli amministratori' })
  next()
}
