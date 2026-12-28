import { describe, it, expect } from 'vitest'
import { compositionRows, gapText, withFullComposition } from '../src/lib/composition'
import { describeApiError } from '../src/lib/apiError'
import type { Composition, SomatotypeMeasurement } from '@shared/types'

const comp = (o: Partial<Composition> = {}): Composition =>
  ({ fat_pct: 10, fat_kg: 8, bone_kg: 12, residual_kg: 19.28, muscle_kg: 40.72, ...o })
const m = (o: Partial<SomatotypeMeasurement>) =>
  ({ id: 1, date: '2026-05-01', weight_kg: 80, composition: comp(), composition_missing: [], ...o }) as SomatotypeMeasurement

describe('compositionRows', () => {
  it('gives kg and share of body weight for the four parts', () => {
    const rows = compositionRows(m({}))
    expect(rows.map(r => [r.label, r.kg, Math.round(r.pct)])).toEqual([
      ['Muscolo', 40.72, 51], ['Grasso', 8, 10], ['Ossa', 12, 15], ['Residuo', 19.28, 24],
    ])
    expect(rows.every(r => r.diff === null)).toBe(true)
  })

  it('compares with a previous date, except for residual which only follows weight', () => {
    const rows = compositionRows(m({}), m({ composition: comp({ fat_kg: 10, muscle_kg: 39.7, residual_kg: 20 }) }))
    expect(rows.map(r => r.diff)).toEqual([1, -2, 0, null])
  })
})

describe('withFullComposition', () => {
  it('keeps only measurements where all four parts are known', () => {
    const list = [m({ id: 3, composition: null }), m({ id: 2, composition: comp({ muscle_kg: null }) }), m({ id: 1 })]
    expect(withFullComposition(list).map(x => x.id)).toEqual([1])
  })
})

describe('gapText', () => {
  it('names what is missing in plain Italian', () => {
    expect(gapText(['wrist_cm'])).toBe('diametro del polso')
    expect(gapText(['sex', 'wrist_cm', 'thigh_mm'])).toBe("sesso dell'atleta, diametro del polso e plica della coscia")
  })
})

describe('describeApiError', () => {
  it('passes plain messages through', () => expect(describeApiError('Non trovato')).toBe('Non trovato'))
  it('names the wrong fields', () => {
    expect(describeApiError({ formErrors: [], fieldErrors: { wrist_cm: ['x'], bmc_kg: ['y'] } }))
      .toBe('Valori da controllare: diametro polso, contenuto minerale')
  })
  it('uses the general message when there is one', () => {
    expect(describeApiError({ formErrors: ['Inserisci almeno un valore del referto'], fieldErrors: {} }))
      .toBe('Inserisci almeno un valore del referto')
  })
  it('never shows an unreadable object', () => expect(describeApiError({ a: 1 })).toBe('Dati non validi'))
})
