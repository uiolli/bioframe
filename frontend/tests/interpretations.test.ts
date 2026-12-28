import { describe, it, expect } from 'vitest'
import { interpret, type Reading } from '../src/lib/pdf/interpretations'
import { changeText, timeChangeText } from '../src/lib/pdf/pdfFormat'

const row = <T>(date: string, d: object) => ({ id: 1, athlete_id: 1, date, ...d }) as T

describe('interpretazioni del report', () => {
  it('forza: usa le stesse soglie del grafico e nomina miglioramenti e cali', () => {
    const r = interpret.strength([
      row('2026-06-01', { body_weight_kg: 80, squat_rel: 2.3, bench_rel: 1.1, deadlift_rel: 2.4 }),
      row('2026-01-01', { body_weight_kg: 80, squat_rel: 2.0, bench_rel: 1.2, deadlift_rel: 2.4 }),
    ])
    expect(r.trend).toBe('mixed')
    expect(r.text).toContain('Squat 2,30 volte il peso (Élite)')
    expect(r.text).toContain('In miglioramento: squat (da 2,00 a 2,30)')
    expect(r.text).toContain('In calo: panca (da 1,20 a 1,10)')
    expect(r.text).toContain('Stabile: stacco')
  })
  it('un primo valore mancante o zero non produce confronti assurdi', () => {
    const r = interpret.strength([
      row('2026-06-01', { body_weight_kg: 80, squat_rel: 2, bench_rel: null, deadlift_rel: null }),
      row('2026-01-01', { body_weight_kg: 80, squat_rel: null, bench_rel: null, deadlift_rel: null }),
    ])
    expect(r.trend).toBe('none')
    expect(r.text).not.toMatch(/NaN|Infinity|null|undefined/)
  })
  it('confronta con la prima misura che contiene quel valore', () => {
    const r = interpret.speed([
      row('2026-06-01', { vertical_jump_cm: 45 }), row('2026-03-01', { vertical_jump_cm: 40 }), row('2026-01-01', { sprint_10m_s: 1.9 }),
    ])
    expect(r.trend).toBe('up')
    expect(r.text).toContain('salto verticale (da 40 a 45 cm)')
  })
  it('corsa: un tempo più basso è un miglioramento', () => {
    const r = interpret.running([row('2026-06-01', { dist_10km_s: 2700 }), row('2026-01-01', { dist_10km_s: 2820 })])
    expect(r.trend).toBe('up')
    expect(r.text).toContain('10 km (da 47:00 a 45:00)')
  })
  it('benessere: più fatica è un calo', () => {
    expect(interpret.wellness([row('2026-06-01', { fatigue_score: 8 }), row('2026-01-01', { fatigue_score: 4 })]).trend).toBe('down')
  })
  it('resistenza: categoria uguale al grafico, percentuale con segno', () => {
    const r = interpret.endurance([row('2026-06-01', { vo2max: 53.5 }), row('2026-01-01', { vo2max: 50 })])
    expect(r.text).toContain('VO2max 53,5 ml/kg/min: capacità aerobica eccellente')
    expect(r.text).toContain('+7%')
  })
  it('somatotipo e circonferenze descrivono, non giudicano', () => {
    const s = interpret.somatotype([
      row('2026-06-01', { endo: 2.5, meso: 4.8, ecto: 2.1, category: 'Mesomorfo' }), row('2026-01-01', { endo: 3, meso: 5.2, ecto: 2, category: 'Mesomorfo' }),
    ])
    expect(s.trend).toBe('neutral')
    expect(s.text).not.toMatch(/miglior|peggior/)
    expect(s.text).toContain('mesomorfia da 5,2 a 4,8')
    expect(interpret.anthropometry([row('2026-06-01', { waist_cm: 80.5 }), row('2026-01-01', { waist_cm: 83 })]).text)
      .toContain('vita da 83 a 80,5 cm')
  })
  it('strongfirst considera anche ETK e Program Minimum', () => {
    const text = interpret.strongfirst({ sfg1: [], sfg2: [], ss: [], etk: [row('2026-06-01', { kb_weight_kg: 24 })], pm: [row('2026-05-01', { kb_weight_kg: 16 })] }).text
    expect(text).toContain('Enter the Kettlebell')
    expect(text).toContain('Program Minimum')
  })
})

describe('sintesi finale', () => {
  const r = (trend: Reading['trend']): Reading => ({ trend, text: 'miglioramento e peggioramento' })
  it('ogni sezione compare una volta sola, secondo il suo andamento e non secondo le parole del testo', () => {
    const text = interpret.overall([['Forza', r('up')], ['Benessere', r('down')], ['Velocità', r('mixed')], ['Somatotipo', r('neutral')], ['Corsa', r('none')]])
    for (const name of ['Forza', 'Benessere', 'Velocità', 'Corsa']) expect(text.split(name)).toHaveLength(2)
    expect(text).toContain('In miglioramento: Forza.')
    expect(text).toContain('In calo, da seguire: Benessere.')
  })
  it('senza sezioni valutate non inventa conclusioni', () => {
    expect(interpret.overall([['Somatotipo', r('neutral')]])).not.toMatch(/miglior|stabil/)
  })
})

describe('differenze scritte sotto i valori', () => {
  it('usa la virgola e il trattino, che i font del PDF sanno disegnare', () => {
    expect(changeText(80, 78.5, '2026-01-05')).toBe('-1,5 dal 05/01/2026')
    expect(changeText(80, 81, '2026-01-05', 0)).toBe('+1 dal 05/01/2026')
    expect(changeText(80, 80.02, '2026-01-05')).toBe('invariato dal 05/01/2026')
    expect(changeText(undefined, 80, '2026-01-05')).toBe('')
  })
  it('tempi', () => {
    expect(timeChangeText(2820, 2700, '2026-01-05')).toBe("-2'00 dal 05/01/2026")
    expect(timeChangeText(2700, 2700, '2026-01-05')).toBe('invariato dal 05/01/2026')
    expect(timeChangeText(2700, 2759.8, '2026-01-05')).toBe("+1'00 dal 05/01/2026")
  })
})
