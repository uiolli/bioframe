import { describe, it, expect } from 'vitest'
import {
  figure, comparePaths, detailBox, halfWidth, circumference, type FigureMeasures,
} from '../src/lib/silhouette/geometry'

const M: FigureMeasures = {
  sex: 'M', height: 180, neck: 38, shoulders: 118, chest: 100, arm: 34, waist: 84, hips: 98, thigh: 57, calf: 38,
}
const F: FigureMeasures = {
  sex: 'F', height: 167, neck: 32, shoulders: 100, chest: 86, arm: 27, waist: 70, hips: 94, thigh: 55, calf: 36,
}

/** Punti (x, y) su cui passa il contorno. */
function anchors(d: string): [number, number][] {
  return [...d.matchAll(/(?:M|C[^C]*? )(-?[\d.]+) (-?[\d.]+)(?=C|Z|$)/g)].map(m => [Number(m[1]), Number(m[2])])
}
/** Semilarghezza del busto all'altezza indicata (frazione di statura). */
function torsoAt(m: FigureMeasures, f: number, tol = 0.006): number {
  const p = figure(m)
  const xs = anchors(p.body).filter(([x, y]) => x > 0 && Math.abs(y - f * m.height) < tol * m.height).map(([x]) => x)
  return Math.min(...xs)
}

describe('circumference conversions', () => {
  it('are inverse of each other', () => {
    expect(halfWidth(circumference(15, 1.4), 1.4)).toBeCloseTo(15)
  })
  it('match a circle when the section is round', () => {
    expect(halfWidth(2 * Math.PI * 10, 1)).toBeCloseTo(10)
  })
})

describe('figure', () => {
  it.each([[M, 0.398], [F, 0.378]])('widens at the waist, and only there, when the waist grows', (m, waistY) => {
    const bigger = { ...m, waist: m.waist + 8 }
    expect(torsoAt(bigger, waistY)).toBeGreaterThan(torsoAt(m, waistY) + 1)
    const calf = (x: FigureMeasures) => anchors(figure(x, { pose: figure(m).pose }).body)
      .filter(([, y]) => y > 0.75 * m.height)
    expect(calf(bigger)).toEqual(calf(m))
  })

  it('uses the real scale: the waist outline moves by the computed half width', () => {
    const bigger = { ...M, waist: M.waist + 8 }
    expect(torsoAt(bigger, 0.398) - torsoAt(M, 0.398)).toBeCloseTo(halfWidth(8, 1.34), 1)
  })

  it.each([
    ['very lean', { ...M, waist: 60, hips: 78, arm: 21, thigh: 40, calf: 28 }],
    ['very large', { ...F, waist: 140, hips: 150, arm: 48, thigh: 85, calf: 52, shoulders: 140, chest: 135 }],
    ['typo, too small', { ...M, waist: 8, arm: 0.3 }],
    ['typo, too large', { ...M, waist: 840, thigh: 570 }],
    ['child', { ...F, height: 110, waist: 52, hips: 58, arm: 17, thigh: 32, calf: 22, shoulders: 68, chest: 56, neck: 25 }],
  ])('stays drawable for a %s body', (_name, m) => {
    const p = figure(m)
    for (const d of [p.body, p.head, p.wear, p.details, p.hair]) expect(d).not.toMatch(/NaN|Infinity/)
    const xs = anchors(p.body).map(([x]) => Math.abs(x))
    expect(Math.max(...xs)).toBeLessThan(m.height * 0.6)
  })
})

describe('comparePaths', () => {
  it('keeps arms and feet in the same place, so only the shape changes', () => {
    const { current, previous } = comparePaths({ ...M, waist: 100, hips: 112 }, M)
    expect(previous.pose).toEqual(current.pose)
  })

  it('aligns both figures to the floor when the height differs', () => {
    const { current, previous } = comparePaths({ ...M, height: 184 }, M)
    const floor = (d: string) => Math.max(...anchors(d).map(([, y]) => y))
    expect(floor(previous.body)).toBeCloseTo(floor(current.body), 1)
  })
})

describe('detailBox', () => {
  it.each(['shouldersChest', 'arm', 'waistHips', 'thigh', 'calf'] as const)('%s is a crop inside the figure', key => {
    const b = detailBox(M, figure(M).pose, key)
    expect(b.y).toBeGreaterThan(0)
    expect(b.y + b.h).toBeLessThan(M.height)
    expect(b.h).toBeLessThan(M.height / 3)
    expect(b.w).toBeGreaterThan(10)
  })
})
