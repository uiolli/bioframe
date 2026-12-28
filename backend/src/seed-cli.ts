import { initDb } from './db/schema'
import { seedDemo } from './seed'

try {
  seedDemo(initDb('./bioframe.db'), { force: process.argv.includes('--force') })
} catch (err) {
  console.error((err as Error).message)
  process.exitCode = 1
}
