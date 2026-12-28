import { describe, it, expect } from 'vitest'
import { trendData } from '../src/lib/trendData'

describe('trendData', () => {
  it('keeps one point per measurement, oldest first, with null for missing values', () => {
    const newestFirst: { date: string; fc_max?: number | null }[] = [
      { date: '2026-03-01', fc_max: 190 },
      { date: '2026-02-01', fc_max: null },
      { date: '2026-01-01', fc_max: 185 },
      { date: '2025-12-01' },
    ]
    expect(trendData(newestFirst, m => m.fc_max)).toEqual([null, 185, null, 190])
  })

  it('keeps a real 0', () => {
    expect(trendData([{ v: 0 }], m => m.v)).toEqual([0])
  })
})
