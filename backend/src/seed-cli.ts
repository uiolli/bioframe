import { initDb } from './db/schema'
import { seedDemo } from './seed'

try {
  seedDemo(initDb('./bioframe.db'), { force: process.argv.includes('--force') })
  console.log('Dati di esempio inseriti.')
} catch (err) {
  console.error((err as Error).message)
  process.exitCode = 1
}
