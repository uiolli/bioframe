import { describe, it, expect } from 'vitest'
import { calcStrength } from '../../src/calculations/strength'

describe('calcStrength', () => {
  it('calcola forza relativa dividendo 1RM per peso corporeo', () => {
    const r = calcStrength({ body_weight_kg: 80, squat_1rm_kg: 120, bench_1rm_kg: 100, deadlift_1rm_kg: 160, ohp_1rm_kg: 70 })
    expect(r.squat_rel).toBeCloseTo(120 / 80, 2)
    expect(r.bench_rel).toBeCloseTo(100 / 80, 2)
    expect(r.deadlift_rel).toBeCloseTo(160 / 80, 2)
    expect(r.ohp_rel).toBeCloseTo(70 / 80, 2)
  })
  it('restituisce null per lift non inseriti', () => {
    const r = calcStrength({ body_weight_kg: 80, squat_1rm_kg: undefined })
    expect(r.squat_rel).toBeNull()
    expect(r.bench_rel).toBeNull()
  })
})
