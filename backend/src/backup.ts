import fs from 'fs'
import os from 'os'
import path from 'path'
import type Database from 'better-sqlite3'
import { initDb } from './db/schema'

const KEEP = 30
const DAILY = /^bioframe-\d{4}-\d{2}-\d{2}\.db$/

const two = (n: number) => String(n).padStart(2, '0')
/** Data locale, come la legge chi usa il programma. */
export const localDay = (d = new Date()) => `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`

/** Copia completa in un solo file. Prima con un nome provvisorio: una copia interrotta non deve sembrare buona. */
function copyTo(db: Database.Database, file: string): void {
  const partial = `${file}.tmp`
  fs.rmSync(partial, { force: true })
  db.prepare('VACUUM INTO ?').run(partial)
  fs.renameSync(partial, file)
}

/** Una copia al giorno; restano le ultime 30. Gli altri file della cartella non si toccano. */
export function dailyBackup(db: Database.Database, dir: string, now = new Date()): void {
  fs.mkdirSync(dir, { recursive: true })
  const file = path.join(dir, `bioframe-${localDay(now)}.db`)
  if (fs.existsSync(file)) return
  copyTo(db, file)
  const old = fs.readdirSync(dir).filter(f => DAILY.test(f)).sort().slice(0, -KEEP)
  for (const f of old) fs.rmSync(path.join(dir, f))
}

/** Prima di sostituire tutto con una copia, i dati attuali finiscono in un file a parte. */
export function backupBeforeRestore(db: Database.Database, dir: string, now = new Date()): void {
  fs.mkdirSync(dir, { recursive: true })
  const time = [now.getHours(), now.getMinutes(), now.getSeconds()].map(two).join('')
  copyTo(db, path.join(dir, `bioframe-prima-del-ripristino-${localDay(now)}-${time}.db`))
}

function withTempFile<T>(use: (file: string) => T): T {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bioframe-'))
  try { return use(path.join(dir, 'copia.db')) } finally { fs.rmSync(dir, { recursive: true, force: true }) }
}

export function backupBytes(db: Database.Database): Buffer {
  return withTempFile(file => { copyTo(db, file); return fs.readFileSync(file) })
}

export class BadBackup extends Error {}

const tables = (db: Database.Database) =>
  (db.prepare("SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%'").all() as { name: string }[]).map(t => t.name)
const columns = (db: Database.Database, table: string) =>
  (db.pragma(`table_info("${table}")`) as { name: string }[]).map(c => c.name)

/** Apre la copia (aggiornandola se viene da una versione precedente) e controlla che sia di BioFrame e integra. */
function openBackup(file: string, current: Database.Database): Database.Database {
  let copy: Database.Database | undefined
  try {
    copy = initDb(file)
    if (copy.pragma('integrity_check', { simple: true }) !== 'ok') throw new Error('rovinata')
    if (!copy.prepare("SELECT 1 FROM users WHERE role = 'admin'").get()) throw new Error('senza utenti')
  } catch {
    copy?.close()
    throw new BadBackup('Il file non è una copia di BioFrame, oppure è rovinato. Non è stato cambiato niente.')
  }
  const known = new Set(tables(current))
  const newer = tables(copy).some(t => !known.has(t) || columns(copy!, t).some(c => !columns(current, t).includes(c)))
  if (newer) {
    copy.close()
    throw new BadBackup('La copia viene da una versione più recente di BioFrame. Aggiorna il programma, poi riprova.')
  }
  return copy
}

/** Sostituisce tutti i dati con quelli della copia, tutto o niente. Gli accessi aperti si chiudono. */
export function restoreBackup(db: Database.Database, data: Buffer, backupDir?: string): void {
  withTempFile(file => {
    fs.writeFileSync(file, data)
    const copy = openBackup(file, db)
    try {
      if (backupDir) backupBeforeRestore(db, backupDir)
      db.transaction(() => {
        db.pragma('defer_foreign_keys = ON')
        for (const t of tables(db)) db.prepare(`DELETE FROM "${t}"`).run()
        for (const t of tables(copy).filter(name => name !== 'sessions')) {
          const cols = columns(copy, t)
          const insert = db.prepare(`INSERT INTO "${t}" (${cols.map(c => `"${c}"`).join(', ')}) VALUES (${cols.map(() => '?').join(', ')})`)
          for (const row of copy.prepare(`SELECT ${cols.map(c => `"${c}"`).join(', ')} FROM "${t}"`).raw().iterate() as Iterable<unknown[]>) insert.run(...row)
        }
      })()
    } finally { copy.close() }
  })
}
