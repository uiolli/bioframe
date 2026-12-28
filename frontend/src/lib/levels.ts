/** Soglie di riferimento, le stesse per i grafici, i testi e il PDF. */
export interface Band { label: string; max: number }

/** Classi OMS del BMI. */
export const BMI_BANDS: Band[] = [
  { label: 'Sottopeso', max: 18.5 }, { label: 'Normopeso', max: 25 }, { label: 'Sovrappeso', max: 30 },
  { label: 'Obesità I', max: 35 }, { label: 'Obesità II', max: 40 }, { label: 'Obesità III', max: Infinity },
]
/** VO2max in ml/kg/min: riferimento generale, non diviso per età e sesso. */
export const VO2_BANDS: Band[] = [
  { label: 'Molto bassa', max: 25 }, { label: 'Bassa', max: 33 }, { label: 'Nella media', max: 42 },
  { label: 'Buona', max: 52 }, { label: 'Eccellente', max: 62 }, { label: 'Élite', max: Infinity },
]

export const bandIndex = (value: number, bands: Band[]): number => bands.findIndex(b => value < b.max)

/** Posizione da 0 a 1 su una scala con le fasce tutte larghe uguali. */
export function bandPosition(value: number, bands: Band[]): number {
  const i = bandIndex(value, bands)
  // Le due fasce estreme non hanno un limite: valgono quanto la fascia vicina
  const from = i > 0 ? bands[i - 1].max : 2 * bands[0].max - bands[1].max
  const to = bands[i].max === Infinity ? 2 * from - bands[i - 2].max : bands[i].max
  return (i + Math.min(Math.max((value - from) / (to - from), 0), 1)) / bands.length
}

export type Lift = 'squat' | 'bench' | 'deadlift' | 'ohp'
/** Da quale forza relativa (massimale diviso peso) partono intermedio, avanzato ed élite. */
export const STRENGTH_STEPS: Record<Lift, [number, number, number]> = {
  squat: [1.25, 1.75, 2.25], bench: [0.75, 1.25, 1.5], deadlift: [1.5, 2, 2.5], ohp: [0.55, 0.75, 1],
}
export function strengthLevel(lift: Lift, rel: number): string {
  return ['Principiante', 'Intermedio', 'Avanzato', 'Élite'][STRENGTH_STEPS[lift].filter(s => rel >= s).length]
}
