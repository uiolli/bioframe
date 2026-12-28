// bioframe/backend/src/app.ts
import express from 'express'
import cors from 'cors'
import type Database from 'better-sqlite3'
import athletesRouter from './routes/athletes'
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

export function createApp(db: Database.Database) {
  const app = express()

  app.use(cors({ origin: process.env.FRONTEND_ORIGIN ?? 'http://localhost:5173' }))
  app.use(express.json())
  // I moduli di modifica rimandano la riga letta dal database: un campo null equivale a un campo assente.
  app.use((req, _res, next) => {
    if (req.body && typeof req.body === 'object' && !Array.isArray(req.body)) {
      req.body = Object.fromEntries(Object.entries(req.body).filter(([, v]) => v !== null))
    }
    next()
  })

  app.use('/api/athletes', athletesRouter(db))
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

  app.use((err: Error, _req: express.Request, res: express.Response, _next: express.NextFunction) => {
    console.error(err.stack)
    res.status(500).json({ error: err.message })
  })

  return app
}
