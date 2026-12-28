import { expect, it } from 'vitest'
import { NAV, OLD_PATHS } from '../src/lib/nav'
import { buildTiles } from '../src/lib/summary'

const known = NAV.flatMap(n => n.children ? n.children.map(c => `${n.path}/${c.path}`) : [n.path])

it('ogni vecchio indirizzo porta a una pagina esistente', () => {
  expect(Object.values(OLD_PATHS).filter(p => !known.includes(p))).toEqual([])
})
it('ogni riquadro porta a una pagina esistente', () => {
  const tiles = buildTiles({ somatotypes: [], bodyComposition: [], strength: [], endurance: [], speed: [], wellness: [] })
  expect(tiles.filter(t => !known.includes(t.to))).toEqual([])
})
