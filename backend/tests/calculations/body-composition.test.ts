import { describe, it, expect } from 'vitest'
import { calcBodyComposition } from '../../src/calculations/body-composition'

describe('calcBodyComposition', () => {
  it('calcola BMI correttamente', () => {
    const r = calcBodyComposition(175, 70, 25, 'M')
    expect(r.bmi).toBeCloseTo(70 / (1.75 ** 2), 1)
  })
  it('calcola lean_mass come peso meno grasso', () => {
    const r = calcBodyComposition(175, 70, 25, 'M')
    expect(r.lean_mass_kg).toBeCloseTo(70 * (1 - r.body_fat_pct / 100), 1)
  })
  it('body_fat_pct più alta per F a parità di BMI', () => {
    const male = calcBodyComposition(175, 70, 25, 'M')
    const female = calcBodyComposition(175, 70, 25, 'F')
    expect(female.body_fat_pct).toBeGreaterThan(male.body_fat_pct)
  })
})
