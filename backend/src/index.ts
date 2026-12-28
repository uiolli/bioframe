// bioframe/backend/src/index.ts
import { initDb } from './db/schema'
import { createApp } from './app'

const db = initDb()
const app = createApp(db)
const PORT = 3001
// Solo questo computer: i dati degli atleti non devono essere raggiungibili dalla rete
const HOST = '127.0.0.1'

app.listen(PORT, HOST, () => {
  console.log(`BioFrame backend → http://localhost:${PORT}`)
})
