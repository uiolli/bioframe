import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { requireRole } from '../auth/sessions'
import type { Center } from '../../../shared/types'

const MAX_LOGO_BYTES = 1024 * 1024
const SIGNATURES: Record<string, string> = { png: '89504e470d0a1a0a', jpeg: 'ffd8ff' }

function validLogo(url: string): boolean {
  const m = /^data:image\/(png|jpeg);base64,([A-Za-z0-9+/]+={0,2})$/.exec(url)
  if (!m) return false
  const bytes = Buffer.from(m[2], 'base64')
  return bytes.length <= MAX_LOGO_BYTES && bytes.toString('hex', 0, 8).startsWith(SIGNATURES[m[1]])
}

const text = (max: number) => z.string().trim().max(max).nullish().transform(v => v || null)

export const centerSchema = z.object({
  name: z.string().trim().min(1).max(120),
  address: text(160), zip: text(12), city: text(80), province: text(40),
  phone: text(40), email: text(120), website: text(160), vat_number: text(30),
  logo: z.string().nullish().transform(v => v || null)
    .refine(v => v === null || validLogo(v), 'Il logo deve essere PNG o JPG, al massimo 1 MB'),
})

const COLUMNS = ['name', 'address', 'zip', 'city', 'province', 'phone', 'email', 'website', 'vat_number', 'logo'] as const

export const readCenter = (db: Database.Database) =>
  db.prepare(`SELECT ${COLUMNS.join(', ')} FROM center WHERE id = 1`).get() as Center | undefined

export function saveCenter(db: Database.Database, c: z.infer<typeof centerSchema>) {
  db.prepare(`INSERT OR REPLACE INTO center (id, ${COLUMNS.join(', ')}) VALUES (1, ${COLUMNS.map(() => '?').join(', ')})`)
    .run(...COLUMNS.map(k => c[k]))
}

export default function centerRouter(db: Database.Database): Router {
  const router = Router()
  router.get('/', (_req, res) => { res.json(readCenter(db) ?? null) })
  router.put('/', requireRole('admin'), (req, res) => {
    const parse = centerSchema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    saveCenter(db, parse.data)
    res.json(readCenter(db))
  })
  return router
}
