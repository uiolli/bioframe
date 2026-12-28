// bioframe/backend/src/index.ts
import fs from 'fs'
import path from 'path'
import { initDb } from './db/schema'
import { createApp } from './app'

const db = initDb()
// Se il frontend è già compilato lo serve lo stesso server: un solo indirizzo per tutto
const dist = process.env.BIOFRAME_FRONTEND ?? path.join(process.cwd(), '../frontend/dist')
const app = createApp(db, fs.existsSync(path.join(dist, 'index.html')) ? dist : undefined)
const PORT = Number(process.env.BIOFRAME_PORT ?? 3001)
// Solo questo computer: i dati degli atleti non devono essere raggiungibili dalla rete
const HOST = '127.0.0.1'

app.listen(PORT, HOST, () => {
  console.log(`BioFrame backend → http://localhost:${PORT}`)
})
