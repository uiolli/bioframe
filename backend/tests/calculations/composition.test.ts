import { describe, it, expect } from 'vitest'
import { calcComposition } from '../../src/calculations/composition'

// Casi calcolati a mano. Σ6 = 8+10+9+8+12+11 = 58 mm
const BASE = {
  height_cm: 175, weight_kg: 75,
  triceps_mm: 8, subscapular_mm: 10, suprailiac_mm: 9, calf_mm: 8, abdominal_mm: 12, thigh_mm: 11,
  femur_cm: 9.5, wrist_cm: 5.6,
}

describe('calcComposition', () => {
  it('splits a man into fat, bone, residual and muscle', () => {
    const { composition: c, missing } = calcComposition(BASE, 'M')
    expect(missing).toEqual([])
    expect(c!.fat_pct).toBeCloseTo(8.68, 2)      // 0,1051 × 58 + 2,585
    expect(c!.fat_kg).toBeCloseTo(6.51, 2)
    expect(c!.bone_kg).toBeCloseTo(11.47, 1)     // 3,02 × (3,0625 × 0,056 × 0,095 × 400)^0,712
    expect(c!.residual_kg).toBeCloseTo(18.08, 1) // 75 × 0,241
    expect(c!.muscle_kg).toBeCloseTo(38.94, 1)
  })

  it('uses the female coefficients for fat and residual', () => {
    const c = calcComposition(BASE, 'F').composition!
    expect(c.fat_pct).toBeCloseTo(12.56, 2)      // 0,1548 × 58 + 3,580
    expect(c.residual_kg).toBeCloseTo(15.68, 1)  // 75 × 0,209
    expect(c.muscle_kg).toBeCloseTo(38.44, 1)
  })

  it('the four parts add up to body weight', () => {
    const c = calcComposition(BASE, 'M').composition!
    expect(c.fat_kg + c.bone_kg + c.residual_kg + c.muscle_kg!).toBeCloseTo(75, 1)
  })

  it('estimates about 12.7 kg of bone for a 178 cm man with a 5.8 cm wrist', () => {
    const c = calcComposition({ ...BASE, height_cm: 178, wrist_cm: 5.8, femur_cm: 10.2 }, 'M').composition!
    expect(c.bone_kg).toBeCloseTo(12.7, 1)
  })

  it('lists everything that is missing instead of guessing', () => {
    expect(calcComposition({ ...BASE, wrist_cm: null, abdominal_mm: undefined, thigh_mm: null }, null))
      .toEqual({ composition: null, missing: ['sex', 'wrist_cm', 'abdominal_mm', 'thigh_mm'] })
  })

  it('hides muscle when the difference is not plausible', () => {
    const c = calcComposition({ ...BASE, weight_kg: 20, wrist_cm: 12 }, 'M').composition!
    expect(c.muscle_kg).toBeNull()
  })
})
