import { describe, it, expect } from 'vitest'
import { calcVo2max } from '../../src/calculations/endurance'

describe('calcVo2max', () => {
  it('Cooper: 2400m → formula corretta', () => {
    expect(calcVo2max('cooper', 2400)).toBeCloseTo((2400 - 504.9) / 44.73, 0)
  })
  it('manual: restituisce direttamente il valore', () => {
    expect(calcVo2max('manual', 52.5)).toBe(52.5)
  })
  it('beep: restituisce numero positivo', () => {
    expect(calcVo2max('beep', 8)).toBeGreaterThan(0)
  })
})
