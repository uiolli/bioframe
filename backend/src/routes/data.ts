import express, { Router } from 'express'
import type Database from 'better-sqlite3'
import { requireRole } from '../auth/sessions'
import { BadBackup, backupBytes, localDay, restoreBackup } from '../backup'
import { countDemo, loadDemo, removeDemo } from '../demo'
import type { DataInfo } from '../../../shared/types'

/** Dati di esempio e copie di sicurezza: solo amministratori. */
export default function dataRouter(db: Database.Database, backupDir?: string): Router {
  const router = Router()
  router.use(requireRole('admin'))

  router.get('/', (_req, res) => {
    const info: DataInfo = { demo: countDemo(db), backup_dir: backupDir ?? null }
    res.json(info)
  })

  router.post('/demo', (_req, res) => {
    if (countDemo(db) > 0) return res.status(409).json({ error: 'I dati di esempio sono già presenti' })
    loadDemo(db)
    res.status(201).json({ demo: countDemo(db) })
  })

  router.delete('/demo', (_req, res) => {
    removeDemo(db)
    res.status(204).send()
  })

  router.get('/backup', (_req, res) => {
    res.attachment(`bioframe-copia-${localDay()}.db`).type('application/octet-stream').send(backupBytes(db))
  })

  router.post('/restore', express.raw({ type: 'application/octet-stream', limit: '500mb' }), (req, res) => {
    try {
      restoreBackup(db, Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0), backupDir)
      res.status(204).send()
    } catch (err) {
      if (!(err instanceof BadBackup)) throw err
      res.status(400).json({ error: err.message })
    }
  })

  return router
}
