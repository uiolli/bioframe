// Avvio come servizio di Windows: cartelle e porta arrivano dalla configurazione del servizio.
import fs from 'fs'
import path from 'path'
import { startServer, type ServerOptions } from './server'

const DEFAULT_PORT = 48731

export function serviceOptions(env: NodeJS.ProcessEnv): ServerOptions {
  const need = (name: string) => {
    const value = env[name]
    if (!value) throw new Error(`Manca la variabile ${name}`)
    return value
  }
  const data = need('BIOFRAME_DATA')
  return {
    dbPath: path.join(data, 'dati', 'bioframe.db'),
    backupDir: path.join(data, 'copie'),
    frontendDir: need('BIOFRAME_WEB'),
    port: Number(env.BIOFRAME_PORT ?? DEFAULT_PORT),
  }
}

/** La porta non cambia mai da sola: l'icona e Tailscale puntano sempre alla stessa. */
export async function runService(env: NodeJS.ProcessEnv) {
  const options = serviceOptions(env)
  fs.mkdirSync(path.dirname(options.dbPath), { recursive: true })
  return startServer(options).catch(err => {
    if (err.code === 'EADDRINUSE') throw new Error(`La porta ${options.port} è già usata da un altro programma`)
    throw err
  })
}

if (require.main === module) {
  runService(process.env).then(server => {
    console.log(`BioFrame è attivo sulla porta ${server.port}`)
    const stop = () => { server.close(); process.exit(0) }
    process.on('SIGINT', stop) // così WinSW chiede di fermarsi
    process.on('SIGTERM', stop)
  }, err => {
    console.error(err)
    process.exit(1)
  })
}
