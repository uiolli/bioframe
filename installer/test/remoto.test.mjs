import assert from 'node:assert/strict'
import test from 'node:test'
import { serveState } from '../runtime/remoto.mjs'

const HOST = 'pc.tail1234.ts.net'
const web = (proxy, port = 443) => ({ TCP: { [port]: { HTTPS: true } }, Web: { [`${HOST}:${port}`]: { Handlers: { '/': { Proxy: proxy } } } } })

test('senza pubblicazioni è libera', () => {
  assert.equal(serveState({}, 48731), 'free')
  assert.equal(serveState(null, 48731), 'free')
})
test('riconosce BioFrame', () => {
  assert.equal(serveState(web('http://127.0.0.1:48731'), 48731), 'ours')
  assert.equal(serveState(web('http://localhost:48731/'), 48731), 'ours')
})
test('riconosce un altro programma sulla 443', () => {
  assert.equal(serveState(web('http://127.0.0.1:3000'), 48731), 'other')
  assert.equal(serveState(web('http://127.0.0.1:487310'), 48731), 'other')
  assert.equal(serveState({ TCP: { 443: { TCPForward: '127.0.0.1:5000' } } }, 48731), 'other')
})
test('BioFrame insieme a un altro percorso non è solo nostro', () => {
  const both = web('http://127.0.0.1:48731')
  both.Web[`${HOST}:443`].Handlers['/altro'] = { Proxy: 'http://127.0.0.1:3000' }
  assert.equal(serveState(both, 48731), 'other')
})
test('le altre porte non contano', () => assert.equal(serveState(web('http://127.0.0.1:4000', 8443), 48731), 'free'))
