import { describe, it, expect } from 'vitest'
import {
  resolveMeasures, compareMeasures, defaultDetails, isSelectable, olderThan, type ResolvedMeasures,
} from '../src/lib/silhouette/measures'
import type { AnthropometryMeasurement, SomatotypeMeasurement } from '@shared/types'

const soma = (date: string, over: Partial<SomatotypeMeasurement> = {}) => ({
  id: 1, athlete_id: 1, date, height_cm: 180, weight_kg: 78, arm_circ_cm: 34, calf_circ_cm: 38, ...over,
}) as SomatotypeMeasurement
const anthro = (date: string, over: Partial<AnthropometryMeasurement> = {}) =>
  ({ id: 1, athlete_id: 1, date, ...over }) as AnthropometryMeasurement
const FULL = { shoulders_cm: 118, chest_cm: 100, waist_cm: 84, hips_cm: 98, thigh_cm: 57 }
const zone = (c: ReturnType<typeof compareMeasures>, z: string) => c.diffs.find(d => d.zone === z)!

describe('resolveMeasures', () => {
  it('takes each field from the nearest survey that contains it', () => {
    const r = resolveMeasures(soma('2026-03-15'), [
      anthro('2026-03-14', { waist_cm: 80 }),
      anthro('2026-03-01', { waist_cm: 90, hips_cm: 99 }),
    ], 'M')
    expect(r.values.waist).toBe(80)
    expect(r.values.hips).toBe(99)
    expect(r.measured).toMatchObject({ waist: true, hips: true, thigh: false, arm: true, calf: true })
  })

  it('accepts 30 days and ignores 31', () => {
    expect(resolveMeasures(soma('2026-03-31'), [anthro('2026-03-01', { waist_cm: 80 })], 'M').measured.waist).toBe(true)
    expect(resolveMeasures(soma('2026-04-01'), [anthro('2026-03-01', { waist_cm: 80 })], 'M').measured.waist).toBe(false)
  })

  it('prefers the older survey when equally distant', () => {
    const list = [anthro('2026-03-20', { waist_cm: 90 }), anthro('2026-03-10', { waist_cm: 80 })]
    expect(resolveMeasures(soma('2026-03-15'), list, 'M').values.waist).toBe(80)
    expect(resolveMeasures(soma('2026-03-15'), [...list].reverse(), 'M').values.waist).toBe(80)
  })

  it.each(['M', 'F'] as const)('estimates plausible values without any survey (%s)', sex => {
    const r = resolveMeasures(soma('2026-03-15'), [], sex)
    expect(r.values.waist).toBeGreaterThan(65)
    expect(r.values.waist).toBeLessThan(95)
    expect(r.values.hips).toBeGreaterThan(r.values.waist)
    expect(r.values.shoulders).toBeGreaterThan(r.values.chest)
    expect(Object.values(r.measured).filter(Boolean)).toHaveLength(2)
  })
})

describe('compareMeasures', () => {
  const resolve = (date: string, a: Partial<AnthropometryMeasurement>, s = {}) =>
    resolveMeasures(soma(date, s), [anthro(date, a)], 'M')

  it('reports differences for zones measured on both dates', () => {
    const c = compareMeasures(resolve('2026-06-01', { ...FULL, waist_cm: 80.4 }), resolve('2026-01-01', FULL))
    expect(zone(c, 'waist')).toMatchObject({ before: 84, after: 80.4, diff: -3.6 })
    expect(c.current.waist).toBe(80.4)
    expect(c.previous.waist).toBe(84)
  })

  it('never shows a change for a zone measured only once', () => {
    const now = resolve('2026-06-01', FULL)
    const before = resolve('2026-01-01', { ...FULL, waist_cm: undefined })
    const c = compareMeasures(now, before)
    expect(zone(c, 'waist')).toMatchObject({ before: null, after: 84, diff: null })
    expect(c.previous.waist).toBe(84)
    const r = compareMeasures(before, now)
    expect(r.current.waist).toBe(84)
    expect(r.previous.waist).toBe(84)
  })

  it('uses one estimate for both dates when a zone was never measured', () => {
    const c = compareMeasures(resolve('2026-06-01', {}, { weight_kg: 90, arm_circ_cm: 38 }), resolve('2026-01-01', {}))
    for (const z of ['shoulders', 'chest', 'waist', 'hips', 'thigh', 'neck'] as const) expect(c.previous[z]).toBe(c.current[z])
    expect(c.previous.arm).toBe(34)
  })
})

describe('details', () => {
  const cmp = (after: Partial<AnthropometryMeasurement>, s = {}) => compareMeasures(
    resolveMeasures(soma('2026-06-01', s), [anthro('2026-06-01', after)], 'M') as ResolvedMeasures,
    resolveMeasures(soma('2026-01-01'), [anthro('2026-01-01', FULL)], 'M'))

  it('preselects the three details with the largest relative change', () => {
    const { diffs } = cmp({ ...FULL, waist_cm: 76, thigh_cm: 56, shoulders_cm: 118.5 }, { arm_circ_cm: 36 })
    expect(defaultDetails(diffs)).toEqual(['waistHips', 'arm', 'thigh'])
  })

  it('does not preselect unchanged details', () => {
    expect(defaultDetails(cmp(FULL).diffs)).toEqual([])
  })

  it('needs at least one zone measured on both dates', () => {
    const { diffs } = cmp({ hips_cm: 97 })
    expect(isSelectable('waistHips', diffs)).toBe(true)
    expect(isSelectable('thigh', diffs)).toBe(false)
    expect(isSelectable('shouldersChest', diffs)).toBe(false)
  })
})

describe('olderThan', () => {
  it('lists only surveys before the chosen one, oldest last, telling same-day surveys apart by id', () => {
    const list = [
      soma('2026-01-01', { id: 1 }), soma('2026-03-01', { id: 3 }), soma('2026-03-01', { id: 2 }), soma('2026-06-01', { id: 4 }),
    ]
    expect(olderThan(list, 3).map(m => m.id)).toEqual([2, 1])
    expect(olderThan(list, 1)).toEqual([])
    expect(olderThan(list, 99)).toEqual([])
  })
})
