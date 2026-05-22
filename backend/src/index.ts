// bioframe/backend/src/index.ts
import { initDb } from './db/schema'
import { createApp } from './app'

const db = initDb()
const app = createApp(db)
const PORT = 3001

app.listen(PORT, () => {
  console.log(`BioFrame backend → http://localhost:${PORT}`)
})
