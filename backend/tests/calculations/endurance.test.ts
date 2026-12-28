import { describe, it, expect } from 'vitest'
import { calcVo2max } from '../../src/calculations/endurance'

describe('calcVo2max', () => {
  it('Cooper: 2400 m', () => {
    expect(calcVo2max('cooper', 2400)).toBe(42.4)
  })
  it('manual: restituisce direttamente il valore', () => {
    expect(calcVo2max('manual', 52.5)).toBe(52.5)
  })
  // Léger 1988 per adulti: 6,0 × velocità − 27,4, con 8,5 km/h al livello 1 e +0,5 a ogni livello
  it.each([[1, 23.6], [8, 44.6], [12, 56.6]])('beep: livello %d', (level, vo2) => {
    expect(calcVo2max('beep', level)).toBe(vo2)
  })
  it('beep: le navette dentro il livello non cambiano la velocità', () => {
    expect(calcVo2max('beep', 8.9)).toBe(calcVo2max('beep', 8))
  })
})
