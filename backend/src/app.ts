// bioframe/backend/src/app.ts
import express from 'express'
import path from 'path'
import type Database from 'better-sqlite3'
import { isAllowedHost } from './auth/hosts'
import { requireLogin, requireRole } from './auth/sessions'
import { accountRouter, publicAuthRouter } from './routes/auth'
import centerRouter from './routes/center'
import dataRouter from './routes/data'
import athletesRouter from './routes/athletes'
import sessionRouter from './routes/session'
import somatotypeRouter from './routes/somatotype'
import bodyCompositionRouter from './routes/body-composition'
import dexaRouter from './routes/dexa'
import strengthRouter from './routes/strength'
import enduranceRouter from './routes/endurance'
import flexibilityRouter from './routes/flexibility'
import speedRouter from './routes/speed'
import anthropometryRouter from './routes/anthropometry'
import wellnessRouter from './routes/wellness'
import runningRouter from './routes/running'
import strongfirstTestSfg1Router from './routes/strongfirst-test-sfg1'
import strongfirstTestSfg2Router from './routes/strongfirst-test-sfg2'
import strongfirstSsRouter from './routes/strongfirst-ss'
import strongfirstEtkRouter from './routes/strongfirst-etk'
import strongfirstPmRouter from './routes/strongfirst-pm'

export interface AppOptions {
  /** Cartella del frontend compilato, da servire sullo stesso indirizzo delle API. */
  frontendDir?: string
  /** Cartella delle copie di sicurezza automatiche. */
  backupDir?: string
}

export function createApp(db: Database.Database, { frontendDir, backupDir }: AppOptions = {}) {
  const app = express()

  app.disable('x-powered-by')
  app.use((req, res, next) => {
    if (isAllowedHost(req.headers.host)) next()
    else res.status(403).json({ error: 'Indirizzo non consentito' })
  })
  app.use((_req, res, next) => {
    res.set({ 'X-Content-Type-Options': 'nosniff', 'X-Frame-Options': 'DENY', 'Referrer-Policy': 'same-origin' })
    next()
  })
  app.use('/api', (_req, res, next) => { res.set('Cache-Control', 'no-store'); next() })
  app.use(express.json({ limit: '2mb' })) // il logo del centro arriva fino a 1 MB, più la codifica
  // I moduli di modifica rimandano la riga letta dal database: un campo null equivale a un campo assente.
  app.use((req, _res, next) => {
    if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
      req.body = Object.fromEntries(Object.entries(req.body).filter(([, v]) => v !== null))
    }
    next()
  })

  app.use('/api', publicAuthRouter(db))
  // Da qui in poi serve l'accesso: le nuove API vanno montate sotto questa riga
  app.use('/api', requireLogin(db))
  app.use('/api', accountRouter(db))
  app.use('/api/center', centerRouter(db))
  app.use('/api/data', dataRouter(db, backupDir))
  app.delete('/api/athletes/:id', requireRole('admin'))

  app.use('/api/athletes', athletesRouter(db))
  // Ogni misura appartiene a un atleta esistente
  app.use('/api/athletes/:athleteId', (req, res, next) => {
    if (db.prepare('SELECT 1 FROM athletes WHERE id = ?').get(req.params.athleteId)) next()
    else res.status(404).json({ error: 'Atleta non trovato' })
  })
  app.use('/api/athletes', sessionRouter(db))
  app.use('/api/athletes', somatotypeRouter(db))
  app.use('/api/athletes', bodyCompositionRouter(db))
  app.use('/api/athletes', dexaRouter(db))
  app.use('/api/athletes', strengthRouter(db))
  app.use('/api/athletes', enduranceRouter(db))
  app.use('/api/athletes', flexibilityRouter(db))
  app.use('/api/athletes', speedRouter(db))
  app.use('/api/athletes', anthropometryRouter(db))
  app.use('/api/athletes', wellnessRouter(db))
  app.use('/api/athletes', runningRouter(db))
  app.use('/api/athletes', strongfirstTestSfg1Router(db))
  app.use('/api/athletes', strongfirstTestSfg2Router(db))
  app.use('/api/athletes', strongfirstSsRouter(db))
  app.use('/api/athletes', strongfirstEtkRouter(db))
  app.use('/api/athletes', strongfirstPmRouter(db))

  app.use('/api', (_req, res) => { res.status(404).json({ error: 'Indirizzo non trovato' }) })

  if (frontendDir) {
    app.use(express.static(frontendDir))
    app.get('*', (_req, res) => { res.sendFile(path.join(path.resolve(frontendDir), 'index.html')) })
  }

  app.use((err: Error & { status?: number }, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    // Gli errori 4xx arrivano dalla lettura del corpo; tutto il resto è un guasto e resta nel registro
    const status = err.status && err.status < 500 ? err.status : 500
    if (status === 500) console.error(err.stack)
    res.status(status).json({
      error: status === 413 ? 'I dati inviati sono troppo grandi'
        : status < 500 ? 'Richiesta non valida' : 'Errore interno di BioFrame. Riprova.',
    })
  })

  return app
}
