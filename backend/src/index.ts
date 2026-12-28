// bioframe/backend/src/index.ts
import path from 'path'
import { startServer } from './server'

startServer({
  dbPath: path.join(process.cwd(), 'bioframe.db'),
  port: Number(process.env.BIOFRAME_PORT ?? 3001),
  // Se il frontend è già compilato lo serve lo stesso server: un solo indirizzo per tutto
  frontendDir: process.env.BIOFRAME_FRONTEND ?? path.join(process.cwd(), '../frontend/dist'),
}).then(({ port }) => console.log(`BioFrame backend → http://localhost:${port}`), err => {
  console.error(err)
  process.exit(1)
})
