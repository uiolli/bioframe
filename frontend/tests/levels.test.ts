import { describe, it, expect } from 'vitest'
import { BMI_BANDS, VO2_BANDS, bandIndex, bandPosition, strengthLevel } from '../src/lib/levels'

describe('fasce', () => {
  it('trova la fascia; il limite appartiene a quella superiore', () => {
    expect(BMI_BANDS[bandIndex(24.9, BMI_BANDS)].label).toBe('Normopeso')
    expect(BMI_BANDS[bandIndex(25, BMI_BANDS)].label).toBe('Sovrappeso')
    expect(BMI_BANDS[bandIndex(70, BMI_BANDS)].label).toBe('Obesità III')
    expect(VO2_BANDS[bandIndex(45, VO2_BANDS)].label).toBe('Buona')
  })
  it('il segno cade sempre dentro la fascia del suo valore, anche se le fasce sono larghe uguali', () => {
    for (const bands of [BMI_BANDS, VO2_BANDS]) {
      for (let v = 5; v < 90; v += 0.5) {
        const x = bandPosition(v, bands) * bands.length
        expect(x).toBeGreaterThanOrEqual(bandIndex(v, bands))
        expect(x).toBeLessThanOrEqual(bandIndex(v, bands) + 1)
      }
    }
  })
  it('a metà di una fascia il segno è a metà', () => {
    expect(bandPosition(27.5, BMI_BANDS)).toBeCloseTo(2.5 / 6, 5)
  })
})

describe('strengthLevel', () => {
  it('ogni esercizio ha le sue soglie', () => {
    expect(strengthLevel('squat', 1.9)).toBe('Avanzato')
    expect(strengthLevel('bench', 1.5)).toBe('Élite')
    expect(strengthLevel('deadlift', 1.9)).toBe('Intermedio')
    expect(strengthLevel('ohp', 0.4)).toBe('Principiante')
  })
})
