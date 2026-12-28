import fs from 'fs'
import type { Server } from 'http'
import path from 'path'
import { initDb } from './db/schema'
import { createApp } from './app'
import { dailyBackup } from './backup'

export interface ServerOptions {
  dbPath: string
  port: number
  frontendDir?: string
  /** Senza cartella non si fanno copie automatiche. */
  backupDir?: string
}

const HOUR = 60 * 60 * 1000

/** Apre il database e avvia il server, visibile solo da questo computer. Usato da `index.ts` e dall'app installata. */
export function startServer({ dbPath, port, frontendDir, backupDir }: ServerOptions): Promise<{ port: number; close: () => void }> {
  const db = initDb(dbPath)
  const backup = () => {
    if (!backupDir) return
    // Una copia non riuscita (disco pieno, cartella protetta) non deve impedire di lavorare
    try { dailyBackup(db, backupDir) } catch (err) { console.error('Copia di sicurezza non riuscita:', err) }
  }
  backup()
  const timer = setInterval(backup, HOUR) // il programma può restare aperto per giorni
  timer.unref()
  const hasFrontend = frontendDir && fs.existsSync(path.join(frontendDir, 'index.html'))
  const app = createApp(db, { frontendDir: hasFrontend ? frontendDir : undefined, backupDir })
  return new Promise((resolve, reject) => {
    // Solo questo computer: i dati degli atleti non devono essere raggiungibili dalla rete
    const server: Server = app.listen(port, '127.0.0.1')
    const close = () => { clearInterval(timer); server.close(); server.closeAllConnections(); db.close() }
    server.once('listening', () => resolve({ port: (server.address() as { port: number }).port, close }))
    server.once('error', err => { clearInterval(timer); db.close(); reject(err) })
  })
}
