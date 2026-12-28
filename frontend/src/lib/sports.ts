/** Triangolo del somatochart, nelle coordinate del disegno (680 × 460). */
export const ENDO = { x: 60, y: 420 }
export const MESO = { x: 340, y: 30 }
export const ECTO = { x: 620, y: 420 }

export interface Point { x: number; y: number }
export interface Sport {
  eLo: number; eHi: number; mLo: number; mHi: number; ecLo: number; ecHi: number
  label: string; sub: string
}

/** Intervalli indicativi di endo, meso ed ecto per famiglia di sport. */
export const SPORTS: Sport[] = [
  { eLo: 1.5, eHi: 3,   mLo: 6.5, mHi: 9,   ecLo: 1,   ecHi: 2.5, label: 'Velocità / Sprint', sub: '100-400 m · salto in lungo/alto · lanci brevi' },
  { eLo: 3,   eHi: 5.5, mLo: 7,   mHi: 9,   ecLo: 1,   ecHi: 2,   label: 'Forza / Lancio',    sub: 'pesistica olimpica · lancio peso/disco/martello' },
  { eLo: 1,   eHi: 2.5, mLo: 3,   mHi: 5.5, ecLo: 3.5, ecHi: 6.5, label: 'Endurance',         sub: 'maratona · ciclismo · triathlon · sci nordico' },
  { eLo: 2,   eHi: 4,   mLo: 4.5, mHi: 6.5, ecLo: 2,   ecHi: 4,   label: 'Nuoto',             sub: 'nuoto 50-400 m · pallanuoto · sincronizzato' },
  { eLo: 2,   eHi: 4,   mLo: 4,   mHi: 6,   ecLo: 2,   ecHi: 3.5, label: 'Sport di squadra',  sub: 'calcio · rugby · basket · pallamano · hockey' },
  { eLo: 3,   eHi: 5.5, mLo: 5.5, mHi: 7.5, ecLo: 1,   ecHi: 2.5, label: 'Combattimento',     sub: 'lotta · judo · pugilato · MMA · taekwondo' },
  { eLo: 1.5, eHi: 3,   mLo: 5,   mHi: 7.5, ecLo: 2,   ecHi: 4,   label: 'Ginnastica',        sub: 'artistica · ritmica · trampolino · aerobica' },
]

/** Posizione del somatotipo nel triangolo, dalle proporzioni fra le tre componenti. */
export function position(endo: number, meso: number, ecto: number): Point {
  const sum = endo + meso + ecto
  const [e, m, c] = sum > 0 ? [endo / sum, meso / sum, ecto / sum] : [1 / 3, 1 / 3, 1 / 3]
  const at = (k: 'x' | 'y') => Math.round((e * ENDO[k] + m * MESO[k] + c * ECTO[k]) * 100) / 100
  return { x: at('x'), y: at('y') }
}

const cross = (o: Point, a: Point, b: Point) => (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)

function halfHull(points: Point[]): Point[] {
  const hull: Point[] = []
  for (const p of points) {
    while (hull.length >= 2 && cross(hull[hull.length - 2], hull[hull.length - 1], p) <= 0) hull.pop()
    hull.push(p)
  }
  return hull.slice(0, -1)
}

/** Contorno della zona di uno sport. */
export function zone(s: Sport): Point[] {
  const corners = [s.eLo, s.eHi].flatMap(e => [s.mLo, s.mHi].flatMap(m => [s.ecLo, s.ecHi].map(c => position(e, m, c))))
  corners.sort((a, b) => a.x - b.x || a.y - b.y)
  return [...halfHull(corners), ...halfHull([...corners].reverse())]
}

/** Gli sport nella cui zona cade il somatotipo. */
export function sportsFor(endo: number, meso: number, ecto: number): Sport[] {
  const p = position(endo, meso, ecto)
  return SPORTS.filter(s => {
    const z = zone(s)
    return z.every((a, i) => cross(a, z[(i + 1) % z.length], p) >= 0)
  })
}
