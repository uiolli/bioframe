// Test del backend con ciò che si distribuisce davvero: il Node e la versione di SQLite preparati in staging/.
import { spawnSync } from 'node:child_process'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const backend = path.join(here, '../backend')
const { status } = spawnSync(path.join(here, 'staging/node/node.exe'),
  [path.join(backend, 'node_modules/vitest/vitest.mjs'), 'run', '--config', path.join(here, 'vitest.backend.config.mjs'), '--root', backend, ...process.argv.slice(2)],
  { cwd: backend, stdio: 'inherit' })
process.exit(status ?? 1)
