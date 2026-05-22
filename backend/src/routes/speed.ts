// bioframe/backend/src/routes/speed.ts
import { Router } from 'express'
import type Database from 'better-sqlite3'

export default function speedRouter(_db: Database.Database): Router {
  return Router()
}
