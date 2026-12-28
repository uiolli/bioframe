// Esegue i test del backend con ciò che si distribuisce davvero: il Node di Electron e la sua versione di SQLite.
import { spawnSync } from 'node:child_process'
import { createRequire } from 'node:module'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const backend = path.join(here, '../backend')
const electron = createRequire(import.meta.url)('electron')
const { status } = spawnSync(electron, [path.join(backend, 'node_modules/vitest/vitest.mjs'), 'run', '--config', path.join(here, 'vitest.backend.config.mjs'), '--root', backend, ...process.argv.slice(2)],
  { cwd: backend, stdio: 'inherit', env: { ...process.env, ELECTRON_RUN_AS_NODE: '1' } })
process.exit(status ?? 1)
