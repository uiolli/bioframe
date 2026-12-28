import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
export default { resolve: { alias: { 'better-sqlite3': path.join(here, 'staging/app/node_modules/better-sqlite3') } } }
