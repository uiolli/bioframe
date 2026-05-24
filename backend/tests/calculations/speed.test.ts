import { describe, it, expect } from 'vitest'
import { calcWatts } from '../../src/calculations/speed'

describe('calcWatts (Lewis formula)', () => {
  it('restituisce numero positivo per input validi', () => {
    expect(calcWatts(40, 75)).toBeGreaterThan(0)
  })
  it('watt aumentano con altezza salto maggiore', () => {
    expect(calcWatts(50, 75)).toBeGreaterThan(calcWatts(40, 75)!)
  })
  it('restituisce null se vertical_jump_cm non fornito', () => {
    expect(calcWatts(undefined, 75)).toBeNull()
  })
})
