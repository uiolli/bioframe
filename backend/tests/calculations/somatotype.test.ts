import { describe, it, expect } from 'vitest'
import { calcSomatotype, classifySomatotype } from '../../src/calculations/somatotype'

describe('calcSomatotype', () => {
  it('calcola correttamente i 3 valori per un mesomorfo tipico', () => {
    const result = calcSomatotype({
      height_cm: 175, weight_kg: 75,
      triceps_mm: 8, subscapular_mm: 10, suprailiac_mm: 9, calf_mm: 8,
      humerus_cm: 7.2, femur_cm: 9.5,
      arm_circ_cm: 36, calf_circ_cm: 38,
    })
    expect(result.endo).toBeTypeOf('number')
    expect(result.meso).toBeTypeOf('number')
    expect(result.ecto).toBeTypeOf('number')
    expect(result.category).toBeTypeOf('string')
    expect(result.endo).toBeGreaterThan(0)
    expect(result.meso).toBeGreaterThan(0)
    expect(result.ecto).toBeGreaterThan(0)
  })

  it('arrotonda a 1 decimale', () => {
    const result = calcSomatotype({
      height_cm: 175, weight_kg: 75,
      triceps_mm: 8, subscapular_mm: 10, suprailiac_mm: 9, calf_mm: 8,
      humerus_cm: 7.2, femur_cm: 9.5,
      arm_circ_cm: 36, calf_circ_cm: 38,
    })
    expect(result.endo).toBe(Math.round(result.endo * 10) / 10)
    expect(result.meso).toBe(Math.round(result.meso * 10) / 10)
    expect(result.ecto).toBe(Math.round(result.ecto * 10) / 10)
  })
})

describe('classifySomatotype', () => {
  it('ENDOMORFO quando endo domina', () => {
    expect(classifySomatotype(6, 2, 1)).toBe('ENDOMORFO')
  })
  it('MESOMORFO quando meso domina', () => {
    expect(classifySomatotype(2, 6, 1)).toBe('MESOMORFO')
  })
  it('ECTOMORFO quando ecto domina', () => {
    expect(classifySomatotype(1, 2, 6)).toBe('ECTOMORFO')
  })
  it('MESO-ECTOMORFO quando meso e ecto bilanciati', () => {
    expect(classifySomatotype(1, 4.5, 4.0)).toBe('MESO-ECTOMORFO')
  })
  it('BILANCIATO quando tutti entro 1 punto', () => {
    expect(classifySomatotype(3, 3.5, 3.2)).toBe('BILANCIATO')
  })
})

// Heath-Carter: rapporto ponderale = statura (cm) / radice cubica del peso (kg)
describe('ectomorfia', () => {
  const ecto = (height_cm: number, weight_kg: number) => calcSomatotype({
    height_cm, weight_kg, triceps_mm: 8, subscapular_mm: 8, suprailiac_mm: 8, calf_mm: 8,
    humerus_cm: 6.5, femur_cm: 9, arm_circ_cm: 30, calf_circ_cm: 35,
  }).ecto

  it('persona snella: 164 cm, 54 kg, rapporto 43,39', () => expect(ecto(164, 54)).toBe(3.2))
  it('fascia intermedia: 180 cm, 91,125 kg, rapporto 40', () => expect(ecto(180, 91.125)).toBe(0.9))
  it('persona robusta: 180 cm, 125 kg, rapporto 36', () => expect(ecto(180, 125)).toBe(0.1))
  it('a parità di statura chi pesa meno è più ectomorfo', () => expect(ecto(180, 60)).toBeGreaterThan(ecto(180, 75)))
  it('non scende mai sotto 0,1', () => expect(ecto(153.2, 64)).toBeGreaterThanOrEqual(0.1))
})
