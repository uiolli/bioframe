import { describe, expect, it } from 'vitest'
import { buildTiles, changeText, missingData, tileChange, type AthleteData, type Tile } from '../src/lib/summary'

const EMPTY: AthleteData = {
  somatotypes: [], bodyComposition: [], strength: [], endurance: [], speed: [], wellness: [],
}
const soma = (date: string, weight_kg: number, comp?: { fat_pct: number; muscle_kg: number }) =>
  ({ id: 1, date, weight_kg, composition: comp ?? null, composition_missing: comp ? [] : ['wrist_cm'] }) as never
const tile = (tiles: Tile[], key: string) => tiles.find(t => t.key === key)!

describe('buildTiles', () => {
  it('mette i valori dal più vecchio al più recente, saltando quelli mancanti', () => {
    const t = tile(buildTiles({ ...EMPTY, strength: [
      { date: '2026-03-01', squat_rel: 2.1 }, { date: '2026-02-01' }, { date: '2026-01-01', squat_rel: 1.8 },
    ] as never }), 'squat')
    expect(t.points).toEqual([{ date: '2026-01-01', value: 1.8 }, { date: '2026-03-01', value: 2.1 }])
  })

  it('raccoglie il peso da tutte le sezioni, uno per giorno, preferendo il somatotipo', () => {
    const t = tile(buildTiles({ ...EMPTY,
      somatotypes: [soma('2026-02-01', 80)],
      bodyComposition: [{ date: '2026-03-01', weight_kg: 81 }] as never,
      strength: [{ date: '2026-02-01', body_weight_kg: 79 }, { date: '2026-01-01', body_weight_kg: 78 }] as never,
    }), 'weight')
    expect(t.points.map(p => p.value)).toEqual([78, 80, 81])
  })

  it('usa per il grasso solo la composizione, mai la stima dal BMI', () => {
    const tiles = buildTiles({ ...EMPTY,
      somatotypes: [soma('2026-02-01', 80, { fat_pct: 11, muscle_kg: 40 }), soma('2026-01-01', 80)],
      bodyComposition: [{ date: '2026-03-01', weight_kg: 81, body_fat_pct: 22 }] as never,
    })
    expect(tile(tiles, 'fat').points).toEqual([{ date: '2026-02-01', value: 11 }])
    expect(tile(tiles, 'muscle').points).toHaveLength(1)
  })
})

describe('tileChange', () => {
  const t = { digits: 1, points: [{ date: 'a', value: 70 }, { date: 'b', value: 74 }, { date: 'c', value: 73.5 }] } as Tile
  it('confronta con la prima o con la precedente', () => {
    expect(tileChange(t, 'first')).toEqual({ since: 'a', diff: 3.5 })
    expect(tileChange(t, 'previous')).toEqual({ since: 'b', diff: -0.5 })
  })
  it('con una sola misura non c\'è confronto', () => {
    expect(tileChange({ ...t, points: [{ date: 'a', value: 1 }] }, 'first')).toBeNull()
  })
  it('una differenza che sparisce con l\'arrotondamento vale zero', () => {
    expect(tileChange({ ...t, points: [{ date: 'a', value: 1 }, { date: 'b', value: 1.04 }] }, 'first')!.diff).toBe(0)
  })
  it('si legge in italiano', () => {
    expect(changeText({ since: '2026-01-10', diff: 3.5 }, 1)).toBe('▲ +3,5 dal 10/01/2026')
    expect(changeText({ since: '2026-01-10', diff: -0.5 }, 1)).toBe('▼ −0,5 dal 10/01/2026')
    expect(changeText({ since: '2026-01-10', diff: 0 }, 1)).toBe('invariato dal 10/01/2026')
  })
})

describe('missingData', () => {
  it('elenca le sezioni vuote con dove inserirle', () => {
    const list = missingData(buildTiles(EMPTY))
    expect(list.map(m => m.to)).toEqual(['body/somatotype', 'performance/strength', 'performance/endurance', 'performance/speed', 'wellness'])
  })
  it('tace quando c\'è tutto', () => {
    expect(missingData(buildTiles({
      somatotypes: [soma('2026-02-01', 80, { fat_pct: 11, muscle_kg: 40 })], bodyComposition: [],
      strength: [{ date: 'a', body_weight_kg: 80, squat_rel: 2 }], endurance: [{ date: 'a', vo2max: 50 }],
      speed: [{ date: 'a', vertical_jump_cm: 40 }], wellness: [{ date: 'a', hrv_ms: 60 }],
    } as never))).toEqual([])
  })
})
