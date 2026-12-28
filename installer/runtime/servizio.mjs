// Scrive la configurazione del servizio Windows, letta da WinSW:  servizio.mjs <cartella programma> <cartella dati>
import { writeFileSync } from 'node:fs'
import path from 'node:path'
import { pathToFileURL } from 'node:url'

const esc = s => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

export function serviceXml({ app, data }) {
  const program = (...parts) => esc(path.win32.join(app, ...parts))
  return `<service>
  <id>BioFrame</id>
  <name>BioFrame</name>
  <description>BioFrame, profilazione atleti. Si usa dal browser: http://localhost:48731</description>
  <executable>${program('node', 'node.exe')}</executable>
  <arguments>"${program('app', 'server', 'backend', 'src', 'service.js')}"</arguments>
  <workingdirectory>${program('app')}</workingdirectory>
  <env name="NODE_ENV" value="production" />
  <env name="BIOFRAME_DATA" value="${esc(data)}" />
  <env name="BIOFRAME_WEB" value="${program('app', 'web')}" />
  <env name="BIOFRAME_PORT" value="48731" />
  <serviceaccount>
    <domain>NT AUTHORITY</domain>
    <user>LocalService</user>
  </serviceaccount>
  <startmode>Automatic</startmode>
  <onfailure action="restart" delay="10 sec" />
  <stoptimeout>15 sec</stoptimeout>
  <logpath>${esc(path.win32.join(data, 'log'))}</logpath>
  <log mode="roll-by-size">
    <sizeThreshold>1024</sizeThreshold>
    <keepFiles>5</keepFiles>
  </log>
</service>
`.replace(/\n/g, '\r\n')
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const [app, data] = process.argv.slice(2)
  if (!app || !data) throw new Error('Uso: servizio.mjs <cartella programma> <cartella dati>')
  writeFileSync(path.join(app, 'servizio', 'BioFrame.xml'), serviceXml({ app, data }))
}
