// Compila backend e frontend dentro app/, la cartella che finisce nel pacchetto.
import { execSync } from 'node:child_process'
import { rmSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import path from 'node:path'

const here = path.dirname(fileURLToPath(import.meta.url))
const app = path.join(here, 'app')
const run = (command, dir) => execSync(command, { cwd: path.join(here, '..', dir), stdio: 'inherit' })

rmSync(app, { recursive: true, force: true })
run(`npx tsc --outDir "${path.join(app, 'server')}"`, 'backend')
run('npx tsc --noEmit', 'frontend')
run(`npx vite build --outDir "${path.join(app, 'web')}" --emptyOutDir`, 'frontend')
