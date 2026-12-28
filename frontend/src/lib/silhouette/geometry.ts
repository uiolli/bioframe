/**
 * Geometria della silhouette: dalle misure (cm) ai tracciati SVG.
 *
 * Unità: 1 = 1 cm. L'asse x è centrato sul corpo, y = 0 è la sommità del capo
 * e y = statura il pavimento. La figura è in scala reale: le circonferenze
 * diventano larghezze frontali assumendo sezioni ellittiche.
 */
export type Sex = 'M' | 'F'
export type DetailKey = 'shouldersChest' | 'arm' | 'waistHips' | 'thigh' | 'calf'

/** Statura e circonferenze, in cm. */
export interface FigureMeasures {
  sex: Sex
  height: number
  neck: number
  shoulders: number
  chest: number
  arm: number
  waist: number
  hips: number
  thigh: number
  calf: number
}

/** Posizione di gomito, polso e gamba: va condivisa quando si confrontano due figure. */
export interface Pose { elbowX: number; wristX: number; legX: number }

export interface FigurePaths {
  body: string
  head: string
  bun: string      // vuoto per la figura maschile
  hair: string     // da ritagliare su `head`
  wear: string     // da ritagliare su `body`
  details: string  // linee interne leggere
  pose: Pose
}

export interface Box { x: number; y: number; w: number; h: number }

type Point = [number, number]
type CircumferenceKey = Exclude<keyof FigureMeasures, 'sex' | 'height'>

/** Rapporto larghezza/profondità della sezione, per sesso. */
export const SECTION_RATIO: Record<CircumferenceKey, Record<Sex, number>> = {
  neck:      { M: 1,    F: 1 },
  shoulders: { M: 1.98, F: 1.95 },
  chest:     { M: 1.4,  F: 1.4 },
  arm:       { M: 0.93, F: 0.93 },
  waist:     { M: 1.34, F: 1.36 },
  hips:      { M: 1.36, F: 1.42 },
  thigh:     { M: 0.98, F: 0.98 },
  calf:      { M: 1,    F: 1 },
}

/** Limiti di disegno (frazione di statura): un errore di battitura non rompe la figura. */
const DRAW_LIMITS: Record<CircumferenceKey, [number, number]> = {
  neck: [0.14, 0.35], shoulders: [0.42, 0.95], chest: [0.35, 0.95], arm: [0.10, 0.36],
  waist: [0.28, 0.95], hips: [0.36, 1], thigh: [0.20, 0.58], calf: [0.13, 0.36],
}

/** Perimetro (Ramanujan) di un'ellisse con semiasse maggiore 1 e minore 1/ratio. */
function unitPerimeter(ratio: number): number {
  const q = 1 / ratio
  return Math.PI * (3 * (1 + q) - Math.sqrt((3 + q) * (1 + 3 * q)))
}
export const halfWidth = (circ: number, ratio: number): number => circ / unitPerimeter(ratio)
export const circumference = (half: number, ratio: number): number => half * unitPerimeter(ratio)

const n = (v: number) => v.toFixed(2)
const mirror = (pts: Point[]): Point[] => pts.map(([x, y]) => [-x, y])

/** Curva morbida che passa per tutti i punti. */
function spline(pts: Point[], closed = true, tension = 1): string {
  const len = pts.length
  const at = (i: number) => closed ? pts[(i + len) % len] : pts[Math.min(len - 1, Math.max(0, i))]
  const dir = (p: Point, q: Point): Point => {
    const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy) || 1
    return [dx / l, dy / l]
  }
  let d = `M${n(pts[0][0])} ${n(pts[0][1])}`
  for (let i = 0; i < (closed ? len : len - 1); i++) {
    const a = at(i - 1), b = at(i), c = at(i + 1), e = at(i + 2)
    const s = Math.hypot(c[0] - b[0], c[1] - b[1]) * 0.36 * tension
    const t1 = dir(a, c), t2 = dir(b, e)
    d += `C${n(b[0] + t1[0] * s)} ${n(b[1] + t1[1] * s)} ${n(c[0] - t2[0] * s)} ${n(c[1] - t2[1] * s)} ${n(c[0])} ${n(c[1])}`
  }
  return d + (closed ? 'Z' : '')
}

function symmetricPolygon(right: Point[]): string {
  return 'M' + [...right, ...mirror([...right].reverse())].map(p => p.map(n).join(' ')).join('L') + 'Z'
}

/** Semilarghezze frontali, entro i limiti di disegno. */
function halves(m: FigureMeasures): Record<CircumferenceKey, number> {
  const out = {} as Record<CircumferenceKey, number>
  for (const key of Object.keys(DRAW_LIMITS) as CircumferenceKey[]) {
    const [lo, hi] = DRAW_LIMITS[key]
    const circ = Math.min(hi * m.height, Math.max(lo * m.height, m[key]))
    out[key] = halfWidth(circ, SECTION_RATIO[key][m.sex])
  }
  return out
}

const isF = (m: FigureMeasures) => m.sex === 'F'
/** Scala delle parti senza misura propria (mani, polsi, testa, caviglie). */
const bodyScale = (m: FigureMeasures) => m.height / (isF(m) ? 167 : 180)

function naturalPose(m: FigureMeasures): Pose {
  const s = bodyScale(m), w = halves(m), female = isF(m)
  const wrist = (female ? 2.5 : 2.95) * s
  const elbowX = Math.max(w.shoulders + w.arm * 0.10, w.waist + w.arm + 2.2 * s)
  return {
    elbowX,
    wristX: Math.max(elbowX + 2.6 * s, Math.max(w.hips, w.waist) + wrist + 3 * s),
    legX: Math.max(w.hips - w.thigh * (female ? 1 : 0.99), w.thigh * 0.97 + (female ? 0.7 : 0.9) * s),
  }
}

/**
 * Tracciati della figura.
 * @param opts.pose  posizione degli arti da usare al posto di quella naturale
 * @param opts.floor y del pavimento (predefinito: la statura)
 */
export function figure(m: FigureMeasures, opts: { pose?: Pose; floor?: number } = {}): FigurePaths {
  const female = isF(m), s = bodyScale(m)
  const pose = opts.pose ?? naturalPose(m)
  const top = (opts.floor ?? m.height) - m.height
  const y = (f: number) => top + f * m.height
  const { neck, shoulders: sh, chest, arm, waist, hips: hip, thigh, calf } = halves(m)

  const fore = arm * (female ? 0.80 : 0.84)
  const wrist = (female ? 2.5 : 2.95) * s
  const knee = Math.max(thigh * 0.66, (female ? 5.0 : 5.5) * s)
  const ankle = (female ? 3.2 : 3.6) * s

  const right: Point[] = []
  const add = (x: number, yy: number) => { right.push([x, yy]) }

  // Collo e trapezio
  add(neck * 0.55, y(0.100)); add(neck * 0.93, y(0.106)); add(neck * 0.97, y(0.125)); add(neck, y(0.143))
  add(neck * 1.32, y(female ? 0.163 : 0.158)); add(sh * 0.60, y(female ? 0.176 : 0.1715))
  add(sh * 0.86, y(female ? 0.186 : 0.180)); add(sh * 0.985, y(0.205))

  // Braccio: punti a distanza `o` dagli assi spalla→gomito e gomito→polso
  const S: Point = [sh - arm * 1.02, y(0.205)]
  const E: Point = [pose.elbowX, y(0.362)]
  const W: Point = [pose.wristX, y(0.487)]
  const beside = (a: Point, b: Point, t: number, o: number): Point => {
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy)
    return [a[0] + dx * t + dy / l * o, a[1] + dy * t - dx / l * o]
  }
  const upper = (t: number, o: number) => right.push(beside(S, E, t, o))
  const lower = (t: number, o: number) => right.push(beside(E, W, t, o))
  upper(0.22, arm * 1.06); upper(0.52, arm * 0.98); upper(0.80, arm * 0.88); upper(1, fore * 0.95)
  lower(0.24, fore); lower(0.55, fore * 0.82); lower(0.85, wrist * 1.06); lower(1, wrist)

  // Mano rilassata
  const slope = (W[0] - E[0]) / Math.hypot(W[0] - E[0], W[1] - E[1]) * 0.75
  const down = Math.sqrt(1 - slope * slope)
  const hs = s * (female ? 0.88 : 1)
  const HAND: Point[] = [
    [5, 4], [10, 3.9], [15, 2.7], [18, 0.7], [17.2, -1.4], [12.5, -2.5], [10.6, -3.9], [8, -4.4], [4, -3.4],
  ]
  for (const [t, o] of HAND) add(W[0] + (slope * t + down * o) * hs, W[1] + (down * t - slope * o) * hs)

  lower(1, -wrist); lower(0.85, -wrist * 1.06); lower(0.52, -fore * 0.84); lower(0.22, -fore * 0.98); lower(0, -fore * 0.92)
  upper(0.78, -arm * 0.86); upper(0.52, -arm * 0.98)

  // Ascella e fianco
  const armpit = Math.min(chest, beside(S, E, 0.36, -arm)[0] - 0.3 * s)
  add(armpit + 0.35 * s, y(0.262)); add(armpit - 0.1 * s, y(0.278))
  if (female) {
    add(chest * 0.965, y(0.298)); add(chest * 0.88 + waist * 0.06, y(0.325))
    add(waist, y(0.378)); add(waist * 1.07, y(0.405))
    add((waist + hip) / 2 * 1.02, y(0.437)); add(hip * 0.965, y(0.472)); add(hip, y(0.505))
  } else {
    add(chest * 0.97, y(0.305)); add(chest * 0.45 + waist * 0.55, y(0.35))
    add(waist, y(0.398)); add(waist * 0.5 + hip * 0.485, y(0.432))
    add(hip * 0.97, y(0.468)); add(hip, y(0.503))
  }

  // Gamba: esterno, piede, interno
  const gap = (female ? 0.7 : 0.9) * s
  const legX = pose.legX, kneeX = legX * 0.93 + 0.4 * s, calfX = kneeX * 0.98, footX = kneeX * 0.96
  add(legX + thigh * 0.985, y(0.555)); add(legX * 0.6 + kneeX * 0.4 + thigh * 0.90, y(0.61))
  add(kneeX + knee * 1.06, y(0.675)); add(kneeX + knee * 0.95, y(0.72))
  add(calfX + calf * 0.98, y(0.765)); add(calfX + calf, y(0.795)); add(calfX + calf * 0.80, y(0.85))
  add(footX + ankle * 1.02, y(0.915)); add(footX + ankle * 1.05, y(0.95))
  add(footX + ankle * 1.5, y(0.972)); add(footX + ankle * 1.85, y(0.989)); add(footX + ankle * 1.3, y(1))
  add(footX - ankle * 0.4, y(1)); add(footX - ankle * 1.05, y(0.988)); add(footX - ankle * 1.02, y(0.965))
  add(footX - ankle * 0.95, y(0.94)); add(footX - ankle * 0.92, y(0.905))
  add(calfX - calf * 0.84, y(0.835)); add(calfX - calf, y(0.785)); add(calfX - calf * 0.90, y(0.752))
  add(kneeX - knee * 0.90, y(0.718)); add(kneeX - knee * 0.98, y(0.68))
  add(legX * 0.55 + kneeX * 0.45 - thigh * 0.86, y(0.615))
  add(Math.max(gap * 0.75, legX - thigh * 0.97), y(0.56)); add(gap * 0.55, y(female ? 0.532 : 0.536))

  const body = spline([...right, ...mirror([...right].reverse())])

  // Testa e capelli
  const hw = (female ? 6.9 : 7.5) * s
  const face: Point[] = [
    [0, y(0)], [hw * 0.62, y(0.008)], [hw * 0.98, y(0.036)], [hw, y(0.066)],
    [hw * 0.90, y(0.094)], [hw * 0.62, y(0.118)], [hw * 0.26, y(0.1315)],
  ]
  const ear: Point[] = [[hw * 0.95, y(0.060)], [hw * 1.13, y(0.060)], [hw * 1.10, y(0.076)], [hw * 0.94, y(0.083)]]
  const head = spline([...face, ...mirror(face.slice(1).reverse())])
    + (female ? '' : spline(ear) + spline(mirror(ear)))
  const bun = female
    ? spline([[0, y(-0.034)], [hw * 0.50, y(-0.022)], [hw * 0.52, y(0.002)], [0, y(0.016)], [-hw * 0.52, y(0.002)], [-hw * 0.50, y(-0.022)]])
    : ''
  const hl = female ? 0.040 : 0.036
  const hair = symmetricPolygon([
    [0, y(hl - 0.008)], [hw * 0.55, y(hl - 0.004)], [hw * 0.86, y(hl + 0.016)], [hw * 0.9, y(hl + 0.03)],
    [hw * 1.3, y(hl + 0.03)], [hw * 1.3, y(-0.05)], [0, y(-0.05)],
  ])

  // Abbigliamento sportivo
  const side = Math.max(hip, waist) + 0.7 * s
  let wear = symmetricPolygon([
    [0, y(female ? 0.418 : 0.432)], [side, y(female ? 0.412 : 0.426)], [side, y(0.50)],
    [legX + thigh + 1.2 * s, y(female ? 0.585 : 0.605)], [0, y(female ? 0.580 : 0.600)],
  ])
  if (female) {
    const strap: Point[] = [
      [sh * 0.40, y(0.17)], [sh * 0.60, y(0.17)], [sh * 0.64, y(0.215)], [armpit, y(0.262)], [armpit + 0.3 * s, y(0.318)],
    ]
    wear += spline([
      ...strap, [0, y(0.322)], ...mirror([...strap].reverse()), [-sh * 0.30, y(0.215)], [0, y(0.232)], [sh * 0.30, y(0.215)],
    ], true, 0.8)
  }

  // Linee interne
  const both = (pts: Point[]) => spline(pts, false) + spline(mirror(pts), false)
  const details =
    both([[1.6 * s, y(0.183)], [sh * 0.38, y(0.181)], [sh * 0.70, y(0.186)]])
    + both(female
      ? [[chest * 0.90, y(0.272)], [chest * 0.74, y(0.299)], [chest * 0.44, y(0.303)], [chest * 0.16, y(0.290)]]
      : [[chest * 0.96, y(0.262)], [chest * 0.78, y(0.284)], [chest * 0.42, y(0.290)], [chest * 0.06, y(0.279)]])
    + spline([[0, y(female ? 0.31 : 0.295)], [0, y(0.36)], [0, y(0.405)]], false)
    + both([[kneeX - knee * 0.42, y(0.726)], [kneeX, y(0.731)], [kneeX + knee * 0.35, y(0.727)]])

  return { body, head, bun, hair, wear, details, pose }
}

/** Due figure confrontabili: stessa posa e stesso pavimento, cambia solo la forma. */
export function comparePaths(current: FigureMeasures, previous: FigureMeasures): { current: FigurePaths; previous: FigurePaths } {
  const a = naturalPose(current), b = naturalPose(previous)
  const pose: Pose = {
    elbowX: Math.max(a.elbowX, b.elbowX),
    wristX: Math.max(a.wristX, b.wristX),
    legX: (a.legX + b.legX) / 2,
  }
  return { current: figure(current, { pose }), previous: figure(previous, { pose, floor: current.height }) }
}

/** Riquadro della figura intera. */
export function fullBox(m: FigureMeasures, pose: Pose): Box {
  const half = Math.max(pose.wristX + 9, m.height * 0.2), margin = m.height * 0.05
  return { x: -half, y: -margin, w: half * 2, h: m.height + margin * 1.4 }
}

/** Riquadro di un dettaglio, da ingrandire in modo uniforme. */
export function detailBox(m: FigureMeasures, pose: Pose, key: DetailKey): Box {
  const w = halves(m), h = m.height
  const centered = (half: number, from: number, to: number): Box =>
    ({ x: -half, y: from * h, w: half * 2, h: (to - from) * h })
  switch (key) {
    case 'shouldersChest': return centered(w.shoulders + w.arm * 0.6 + 2, 0.14, 0.33)
    case 'waistHips':      return centered(Math.max(w.hips, w.waist) + 4, 0.35, 0.53)
    case 'thigh':          return centered(pose.legX + w.thigh + 4, 0.51, 0.70)
    case 'calf':           return centered(pose.legX + w.calf + 4, 0.72, 0.88)
    case 'arm': {
      const left = w.shoulders - w.arm * 2.4 - 2
      return { x: left, y: 0.19 * h, w: pose.elbowX + w.arm + 3 - left, h: 0.19 * h }
    }
  }
}
