import { describe, expect, it } from 'vitest'
import { buildSession, type SessionForm } from '../src/lib/session'

const form = (over: Partial<SessionForm>): SessionForm =>
  ({ date: '2026-03-10', height: '180', weight: '80,5', notes: '', groups: [], values: {}, ...over })
const SKINFOLDS = { triceps_mm: '9', subscapular_mm: '10', suprailiac_mm: '8', calf_mm: '7' }
const REST = { arm_cm: '35', calf_cm: '38', humerus_cm: '7', femur_cm: '9,8' }

describe('buildSession', () => {
  it('solo statura e peso', () => {
    expect(buildSession(form({}))).toEqual({ payload: { date: '2026-03-10', height_cm: 180, weight_kg: 80.5 } })
  })

  it('con le pliche compone il somatotipo e salva anche circonferenze e diametri', () => {
    const r = buildSession(form({
      groups: ['skinfolds', 'girths', 'bones'],
      values: { ...SKINFOLDS, ...REST, abdominal_mm: '12', wrist_cm: '5.6', waist_cm: '82' },
    }))
    expect(r).toEqual({ payload: {
      date: '2026-03-10', height_cm: 180, weight_kg: 80.5,
      somatotype: {
        triceps_mm: 9, subscapular_mm: 10, suprailiac_mm: 8, calf_mm: 7, abdominal_mm: 12,
        humerus_cm: 7, femur_cm: 9.8, wrist_cm: 5.6, arm_circ_cm: 35, calf_circ_cm: 38,
      },
      anthropometry: { arm_cm: 35, calf_cm: 38, waist_cm: 82, humerus_diam_cm: 7, femur_diam_cm: 9.8, wrist_cm: 5.6 },
    } })
  })

  it('pliche incomplete: dice che cosa manca, invece di scartarle', () => {
    const r = buildSession(form({ height: '', groups: ['skinfolds', 'girths', 'bones'], values: { ...SKINFOLDS, ...REST, calf_mm: '', femur_cm: '' } }))
    expect(r).toEqual({ error: 'Con le pliche servono anche: statura, plica del polpaccio, diametro del femore.' })
  })

  it('le circonferenze da sole non chiedono le pliche', () => {
    expect(buildSession(form({ groups: ['skinfolds', 'girths'], values: { calf_cm: '38' } })))
      .toMatchObject({ payload: { anthropometry: { calf_cm: 38 } } })
  })

  it('ignora i gruppi non selezionati', () => {
    expect(buildSession(form({ groups: [], values: { squat_1rm_kg: '100' } }))).toEqual({ payload: { date: '2026-03-10', height_cm: 180, weight_kg: 80.5 } })
  })

  it('la forza richiede il peso', () => {
    expect(buildSession(form({ weight: '', groups: ['strength'], values: { squat_1rm_kg: '100' } }))).toEqual({ error: 'Con la forza serve anche il peso.' })
  })

  it('il benessere da solo non richiede altro e non registra la statura proposta', () => {
    expect(buildSession(form({ weight: '', groups: ['wellness'], values: { hrv_ms: '70' } })))
      .toEqual({ payload: { date: '2026-03-10', wellness: { hrv_ms: 70 } } })
  })

  it('segnala un valore illeggibile, il peso senza statura, la data mancante e la sessione vuota', () => {
    expect(buildSession(form({ groups: ['strength'], values: { squat_1rm_kg: '12o' } }))).toEqual({ error: 'Valori da controllare: squat.' })
    expect(buildSession(form({ weight: '-3' }))).toEqual({ error: 'Valori da controllare: peso.' })
    expect(buildSession(form({ height: '' }))).toEqual({ error: 'Con il peso serve anche la statura.' })
    expect(buildSession(form({ date: '' }))).toEqual({ error: 'Indica la data della misurazione.' })
    expect(buildSession(form({ weight: '' }))).toEqual({ error: 'Inserisci almeno una misura.' })
  })
})
