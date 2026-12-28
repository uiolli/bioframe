import assert from 'node:assert/strict'
import test from 'node:test'
import { serviceXml } from '../runtime/servizio.mjs'

const xml = serviceXml({ app: 'C:\\Program Files\\Bio & Frame', data: 'C:\\ProgramData\\BioFrame' })

test('protegge i caratteri speciali', () => {
  assert.match(xml, /<executable>C:\\Program Files\\Bio &amp; Frame\\node\\node\.exe<\/executable>/)
  assert.doesNotMatch(xml, /Bio & Frame/)
})
test('parte da solo, con pochi permessi, e riparte dopo un errore', () => {
  assert.match(xml, /<startmode>Automatic<\/startmode>/)
  assert.match(xml, /<domain>NT AUTHORITY<\/domain>\s*<user>LocalService<\/user>/)
  assert.match(xml, /<onfailure action="restart" delay="10 sec" \/>/)
})
test('indica programma, dati, pagine e registri', () => {
  assert.match(xml, /<arguments>"C:\\Program Files\\Bio &amp; Frame\\app\\server\\backend\\src\\service\.js"<\/arguments>/)
  assert.match(xml, /name="BIOFRAME_DATA" value="C:\\ProgramData\\BioFrame"/)
  assert.match(xml, /name="BIOFRAME_WEB" value="C:\\Program Files\\Bio &amp; Frame\\app\\web"/)
  assert.match(xml, /name="BIOFRAME_PORT" value="48731"/)
  assert.match(xml, /<logpath>C:\\ProgramData\\BioFrame\\log<\/logpath>/)
})
