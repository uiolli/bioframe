import express from 'express'
import type Database from 'better-sqlite3'
import { createApp } from '../src/app'
import { createSession, SESSION_COOKIE } from '../src/auth/sessions'
import type { Role } from '../../shared/types'

/** L'app vera, con ogni richiesta fatta da un utente già entrato. */
export function appAs(db: Database.Database, role: Role = 'admin') {
  const { lastInsertRowid } = db.prepare('INSERT INTO users (username, password_hash, role) VALUES (?,?,?)').run(`test-${role}`, 'x', role)
  const token = createSession(db, Number(lastInsertRowid))
  const outer = express()
  outer.use((req, _res, next) => { req.headers.cookie = `${SESSION_COOKIE}=${token}`; next() })
  outer.use(createApp(db))
  return outer
}
