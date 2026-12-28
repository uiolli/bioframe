import { describe, expect, it } from 'vitest'
import { SPORTS, position, sportsFor } from '../src/lib/sports'

const names = (e: number, m: number, c: number) => sportsFor(e, m, c).map(s => s.label)

describe('sport vicini al somatotipo', () => {
  it('un profilo longilineo cade nella resistenza e non nella forza', () => {
    expect(names(1.5, 4, 5)).toContain('Endurance')
    expect(names(1.5, 4, 5)).not.toContain('Forza / Lancio')
  })
  it('un profilo molto muscoloso cade nella velocità', () => {
    expect(names(2, 8, 1.5)).toContain('Velocità / Sprint')
  })
  it('il centro di ogni zona appartiene alla propria zona', () => {
    for (const s of SPORTS) {
      expect(names((s.eLo + s.eHi) / 2, (s.mLo + s.mHi) / 2, (s.ecLo + s.ecHi) / 2)).toContain(s.label)
    }
  })
  it('un profilo solo endomorfo non cade in nessuna zona', () => {
    expect(names(9, 1, 1)).toEqual([])
  })
  it('un somatotipo a zero sta al centro senza errori', () => {
    expect(position(0, 0, 0)).toEqual({ x: 340, y: 290 })
  })
})
