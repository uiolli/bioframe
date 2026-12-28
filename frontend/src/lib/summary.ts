import type {
  BodyCompositionMeasurement, EnduranceMeasurement, SomatotypeMeasurement, SpeedMeasurement,
  StrengthMeasurement, WellnessMeasurement,
} from '@shared/types'
import { num, withFullComposition } from './composition'
import { formatDay } from './silhouette/measures'

export interface AthleteData {
  somatotypes: SomatotypeMeasurement[]
  bodyComposition: BodyCompositionMeasurement[]
  strength: StrengthMeasurement[]
  endurance: EnduranceMeasurement[]
  speed: SpeedMeasurement[]
  wellness: WellnessMeasurement[]
}

export interface Point { date: string; value: number }
export type Area = 'body' | 'performance' | 'wellness'
export type Baseline = 'first' | 'previous'

export interface Tile {
  key: string
  label: string
  unit: string
  digits: number
  area: Area
  to: string        // sezione di dettaglio, relativa alla scheda dell'atleta
  points: Point[]   // dal più vecchio al più recente
}

function points<T extends { date: string }>(rows: T[], value: (r: T) => number | null | undefined): Point[] {
  return rows
    .flatMap(r => { const v = value(r); return v == null ? [] : [{ date: r.date, value: v }] })
    .sort((a, b) => a.date.localeCompare(b.date))
}

/** Il peso si misura in più sezioni: uno al giorno, con precedenza a somatotipo, poi composizione, poi forza. */
function weights(d: AthleteData): Point[] {
  const byDay = new Map<string, number>()
  const all = [
    ...points(d.somatotypes, m => m.weight_kg), ...points(d.bodyComposition, m => m.weight_kg),
    ...points(d.strength, m => m.body_weight_kg),
  ]
  for (const p of all) if (!byDay.has(p.date)) byDay.set(p.date, p.value)
  return [...byDay].map(([date, value]) => ({ date, value })).sort((a, b) => a.date.localeCompare(b.date))
}

export function buildTiles(d: AthleteData): Tile[] {
  const full = withFullComposition(d.somatotypes)
  return [
    { key: 'weight', label: 'Peso', unit: 'kg', digits: 1, area: 'body', to: 'body/composition', points: weights(d) },
    { key: 'fat', label: 'Grasso', unit: '%', digits: 1, area: 'body', to: 'body/composition', points: points(full, m => m.composition.fat_pct) },
    { key: 'muscle', label: 'Muscolo', unit: 'kg', digits: 1, area: 'body', to: 'body/composition', points: points(full, m => m.composition.muscle_kg) },
    { key: 'squat', label: 'Squat', unit: '× peso', digits: 2, area: 'performance', to: 'performance/strength', points: points(d.strength, m => m.squat_rel) },
    { key: 'deadlift', label: 'Stacco', unit: '× peso', digits: 2, area: 'performance', to: 'performance/strength', points: points(d.strength, m => m.deadlift_rel) },
    { key: 'vo2max', label: 'VO₂max', unit: 'ml/kg/min', digits: 1, area: 'performance', to: 'performance/endurance', points: points(d.endurance, m => m.vo2max) },
    { key: 'cmj', label: 'Salto CMJ', unit: 'cm', digits: 1, area: 'performance', to: 'performance/speed', points: points(d.speed, m => m.vertical_jump_cm) },
    { key: 'hrv', label: 'Variabilità cardiaca', unit: 'ms', digits: 0, area: 'wellness', to: 'wellness', points: points(d.wellness, m => m.hrv_ms) },
    { key: 'readiness', label: 'Prontezza', unit: '/ 10', digits: 0, area: 'wellness', to: 'wellness', points: points(d.wellness, m => m.readiness_score) },
    { key: 'fatigue', label: 'Fatica', unit: '/ 10', digits: 0, area: 'wellness', to: 'wellness', points: points(d.wellness, m => m.fatigue_score) },
  ]
}

export interface Change { since: string; diff: number }

export function tileChange(t: Tile, baseline: Baseline): Change | null {
  const n = t.points.length
  if (n < 2) return null
  const from = t.points[baseline === 'first' ? 0 : n - 2]
  const scale = 10 ** t.digits
  const diff = Math.round((t.points[n - 1].value - from.value) * scale) / scale
  return { since: from.date, diff: diff === 0 ? 0 : diff }
}

export function changeText({ since, diff }: Change, digits: number): string {
  const amount = diff === 0 ? 'invariato' : diff > 0 ? `▲ +${num(diff, digits)}` : `▼ ${num(diff, digits)}`
  return `${amount} dal ${formatDay(since)}`
}

const NEEDS: { keys: string[]; text: string; to: string }[] = [
  { keys: ['fat', 'muscle'], text: 'Pliche e diametri, per grasso, muscolo e ossa', to: 'body/somatotype' },
  { keys: ['squat', 'deadlift'], text: 'Massimali di squat e stacco', to: 'performance/strength' },
  { keys: ['vo2max'], text: 'Un test di resistenza, per il VO₂max', to: 'performance/endurance' },
  { keys: ['cmj'], text: 'Il salto verticale (CMJ)', to: 'performance/speed' },
  { keys: ['hrv', 'readiness', 'fatigue'], text: 'Variabilità cardiaca, prontezza e fatica', to: 'wellness' },
]

/** Che cosa non è mai stato misurato, e dove si inserisce. */
export function missingData(tiles: Tile[]): { text: string; to: string }[] {
  const empty = (key: string) => !tiles.find(t => t.key === key)?.points.length
  return NEEDS.filter(n => n.keys.every(empty)).map(({ text, to }) => ({ text, to }))
}
