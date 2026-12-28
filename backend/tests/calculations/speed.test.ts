import { describe, it, expect } from 'vitest'
import { calcWatts } from '../../src/calculations/speed'

describe('calcWatts (formula di Lewis: √4,9 × peso × √altezza × 9,81)', () => {
  it('75 kg e 60 cm danno circa 1262 W', () => {
    expect(calcWatts(60, 75)).toBeCloseTo(1261.5, 0)
  })
  it('raddoppia se raddoppia il peso', () => {
    expect(calcWatts(40, 120)! / calcWatts(40, 60)!).toBeCloseTo(2, 3)
  })
  it('null senza salto o senza peso', () => {
    expect(calcWatts(undefined, 75)).toBeNull()
    expect(calcWatts(40, undefined)).toBeNull()
  })
})
