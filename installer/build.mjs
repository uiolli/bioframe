// Costruisce il setup di BioFrame per Windows.
//   npm run dist    → output/BioFrame-Setup-<versione>.exe
//   npm run stage   → solo staging/, la cartella che finisce nel setup (basta per i test)
// Serve Inno Setup 6; Node e WinSW si scaricano una volta in cache/ e si controllano con la loro impronta.
import { exec, execFileSync } from 'node:child_process'
import { createHash } from 'node:crypto'
import { copyFileSync, cpSync, existsSync, mkdirSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { promisify } from 'node:util'

const NODE = {
  file: 'node-v24.24.0-win-x64.zip',
  url: 'https://nodejs.org/dist/v24.24.0/node-v24.24.0-win-x64.zip',
  sha256: '97cde0e6f2bfc44422cdb37ea507ca06f257b8bd70852ee532d44684e46561fc',
}
const WINSW = {
  file: 'WinSW-x64-2.12.0.exe',
  url: 'https://github.com/winsw/winsw/releases/download/v2.12.0/WinSW-x64.exe',
  sha256: '05b82d46ad331cc16bdc00de5c6332c1ef818df8ceefcd49c726553209b3a0da',
}

const here = path.dirname(fileURLToPath(import.meta.url))
const cache = path.join(here, 'cache')
const staging = path.join(here, 'staging')
const app = path.join(staging, 'app')
const { version } = JSON.parse(readFileSync(path.join(here, 'package.json'), 'utf8'))
/** I comandi vanno in parallelo: chi fallisce mostra tutto quello che ha scritto. */
const run = (command, cwd) => promisify(exec)(command, { cwd, maxBuffer: 20 * 1024 * 1024 })
  .catch(err => { throw new Error(`Non riuscito: ${command}\n${err.stdout}${err.stderr}`) })

function findIscc() {
  const { LOCALAPPDATA, ProgramFiles } = process.env
  return [path.join(LOCALAPPDATA ?? '', 'Programs'), process.env['ProgramFiles(x86)'] ?? '', ProgramFiles ?? '']
    .map(dir => path.join(dir, 'Inno Setup 6', 'ISCC.exe')).find(existsSync)
}

async function download({ file, url, sha256 }) {
  const target = path.join(cache, file)
  if (!existsSync(target)) {
    console.log(`Scarico ${file}`)
    const res = await fetch(url)
    if (!res.ok) throw new Error(`Download non riuscito (${res.status}): ${url}`)
    writeFileSync(target, Buffer.from(await res.arrayBuffer()))
  }
  if (createHash('sha256').update(readFileSync(target)).digest('hex') !== sha256) {
    rmSync(target)
    throw new Error(`${file} non corrisponde all'impronta prevista: l'ho eliminato`)
  }
  return target
}

/** Il pacchetto non deve contenere dati, segreti o comandi di sviluppo. */
function checkContents() {
  const bad = readdirSync(staging, { recursive: true }).map(String).filter(file =>
    /\.(db|sqlite)(-\w+)?$|(^|[\\/])\.env/i.test(file) || /backend[\\/]src[\\/](index|seed-cli)\.js$/.test(file))
  if (bad.length) throw new Error(`Da non distribuire:\n${bad.join('\n')}`)
}

const onlyStaging = process.argv.includes('--senza-setup')
const iscc = findIscc()
if (!iscc && !onlyStaging) throw new Error('Manca Inno Setup 6: winget install JRSoftware.InnoSetup')

mkdirSync(cache, { recursive: true })
const [nodeZip, winsw] = await Promise.all([download(NODE), download(WINSW)])
const nodeDir = path.join(cache, NODE.file.replace('.zip', ''))
if (!existsSync(path.join(nodeDir, 'node.exe'))) {
  execFileSync(path.join(process.env.SystemRoot, 'System32', 'tar.exe'), ['-xf', nodeZip, '-C', cache], { stdio: 'inherit' })
}

rmSync(staging, { recursive: true, force: true, maxRetries: 10, retryDelay: 500 })
for (const dir of ['app', 'node', 'servizio']) mkdirSync(path.join(staging, dir), { recursive: true })
copyFileSync(path.join(nodeDir, 'node.exe'), path.join(staging, 'node', 'node.exe'))
copyFileSync(path.join(nodeDir, 'LICENSE'), path.join(staging, 'node', 'LICENSE'))
copyFileSync(winsw, path.join(staging, 'servizio', 'BioFrame.exe'))
copyFileSync(path.join(here, 'bioframe.ico'), path.join(staging, 'bioframe.ico'))
cpSync(path.join(here, 'runtime'), path.join(staging, 'runtime'), { recursive: true })
const cmd = path.join(staging, 'runtime', 'accesso-remoto.cmd') // cmd.exe vuole le righe di Windows
writeFileSync(cmd, readFileSync(cmd, 'utf8').replace(/\r?\n/g, '\r\n'))

for (const file of ['package.json', 'package-lock.json']) copyFileSync(path.join(here, file), path.join(app, file))
const npm = path.join(nodeDir, 'node_modules/npm/bin/npm-cli.js')
await Promise.all([
  run(`npx tsc --outDir "${path.join(app, 'server')}"`, path.join(here, '../backend')),
  run('npx tsc --noEmit', path.join(here, '../frontend')),
  run(`npx vite build --outDir "${path.join(app, 'web')}" --emptyOutDir`, path.join(here, '../frontend')),
  // Dipendenze installate con il Node che si distribuisce
  run(`"${path.join(nodeDir, 'node.exe')}" "${npm}" ci --omit=dev --ignore-scripts --no-audit --no-fund`, app),
])
for (const file of ['index.js', 'seed-cli.js']) rmSync(path.join(app, 'server/backend/src', file))
const sqlite = path.join(app, 'node_modules/better-sqlite3')
for (const dir of ['deps', 'src']) rmSync(path.join(sqlite, dir), { recursive: true })
for (const file of readdirSync(path.join(sqlite, 'prebuilds'))) if (file !== 'win32-x64.node') rmSync(path.join(sqlite, 'prebuilds', file))

checkContents()
if (!onlyStaging) {
  execFileSync(iscc, ['/Qp', `/DVersion=${version}`, path.join(here, 'bioframe.iss')], { stdio: 'inherit' })
  console.log(`\nPronto: ${path.join(here, 'output', `BioFrame-Setup-${version}.exe`)}`)
}
