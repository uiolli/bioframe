// Pubblica BioFrame nella rete Tailscale, mai su internet:  remoto.mjs --attiva | --disattiva
import { spawnSync } from 'node:child_process'
import { existsSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const PORT = 48731

/** Chi usa l'indirizzo HTTPS di questo computer, letto da `tailscale serve status --json`. */
export function serveState(config, port) {
  const sites = Object.entries(config?.Web ?? {}).filter(([host]) => host.endsWith(':443')).map(([, site]) => site.Handlers ?? {})
  if (sites.length === 0) return config?.TCP?.['443'] ? 'other' : 'free'
  const mine = new RegExp(`^(http://)?(127\\.0\\.0\\.1|localhost):${port}/?$`)
  return sites.every(h => Object.keys(h).join() === '/' && mine.test(h['/'].Proxy ?? '')) ? 'ours' : 'other'
}

const installed = path.join(process.env.ProgramFiles ?? 'C:\\Program Files', 'Tailscale', 'tailscale.exe')
const program = existsSync(installed) ? installed : 'tailscale'
const read = (...args) => {
  const { status, stdout, error } = spawnSync(program, args, { encoding: 'utf8', windowsHide: true, timeout: 20_000 })
  if (error?.code === 'ENOENT') throw new Error('Tailscale non è installato su questo computer. Si scarica da https://tailscale.com/download')
  return status === 0 ? JSON.parse(stdout || '{}') : null
}
// Il comando può mostrare un link da aprire e aspettare: si lascia scrivere direttamente nella finestra
const run = (...args) => spawnSync(program, args, { stdio: 'inherit' }).status === 0

function check() {
  const status = read('status', '--json')
  if (status?.BackendState !== 'Running') throw new Error('Tailscale non è collegato. Aprilo dall\'icona vicino all\'orologio, entra con il tuo account e riprova.')
  const config = read('serve', 'status', '--json')
  if (!config) throw new Error('Non riesco a leggere le impostazioni di Tailscale. Riprova tra un minuto.')
  return { state: serveState(config, PORT), address: `https://${status.Self.DNSName.replace(/\.$/, '')}` }
}

function enable() {
  const { state, address } = check()
  if (state === 'other') throw new Error('Su questo computer Tailscale pubblica già un altro programma allo stesso indirizzo. Non ho cambiato nulla: contatta DevTub.')
  if (!run('serve', '--bg', String(PORT))) throw new Error('Tailscale non ha accettato il comando. Leggi il messaggio qui sopra.')
  const unattended = run('set', '--unattended=true')
  console.log(`
Accesso remoto attivo. Da telefono, tablet o altri computer collegati alla stessa rete Tailscale apri:

    ${address}

Una cosa da fare una volta sola: in https://login.tailscale.com/admin/machines, nel menu di questo
computer, scegli "Disable key expiry". Altrimenti dopo alcuni mesi il collegamento si interrompe.`)
  if (!unattended) console.log(`
Attenzione: nelle preferenze di Tailscale attiva "Run unattended", altrimenti dopo un riavvio
BioFrame si raggiunge da fuori solo quando qualcuno entra in Windows.`)
}

function disable() {
  const { state } = check()
  if (state !== 'ours') return console.log('L\'accesso remoto a BioFrame non è attivo: non ho cambiato nulla.')
  if (!run('serve', '--https=443', 'off')) throw new Error('Tailscale non ha accettato il comando. Leggi il messaggio qui sopra.')
  console.log('\nAccesso remoto disattivato. BioFrame si apre solo da questo computer.')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  try {
    if (process.argv[2] === '--attiva') enable()
    else if (process.argv[2] === '--disattiva') disable()
    else throw new Error('Uso: remoto.mjs --attiva | --disattiva')
  } catch (err) {
    console.error(`\n${err.message}`)
    process.exitCode = 1
  }
}
