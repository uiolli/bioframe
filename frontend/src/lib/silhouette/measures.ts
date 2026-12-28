/** Dalle misurazioni salvate alle misure della silhouette e alle loro differenze. */
import type { AnthropometryMeasurement, SomatotypeMeasurement } from '@shared/types'
import { circumference, SECTION_RATIO, type DetailKey, type FigureMeasures, type Sex } from './geometry'

export type Zone = 'shoulders' | 'chest' | 'arm' | 'waist' | 'hips' | 'thigh' | 'calf'

export const ZONES: { key: Zone; label: string }[] = [
  { key: 'shoulders', label: 'Spalle' },
  { key: 'chest', label: 'Torace' },
  { key: 'arm', label: 'Braccio' },
  { key: 'waist', label: 'Vita' },
  { key: 'hips', label: 'Fianchi' },
  { key: 'thigh', label: 'Coscia' },
  { key: 'calf', label: 'Polpaccio' },
]

export const DETAILS: { key: DetailKey; label: string; zones: Zone[] }[] = [
  { key: 'shouldersChest', label: 'Spalle e torace', zones: ['shoulders', 'chest'] },
  { key: 'arm', label: 'Braccio', zones: ['arm'] },
  { key: 'waistHips', label: 'Vita e fianchi', zones: ['waist', 'hips'] },
  { key: 'thigh', label: 'Coscia', zones: ['thigh'] },
  { key: 'calf', label: 'Polpaccio', zones: ['calf'] },
]

export const MAX_PDF_DETAILS = 3
const MATCH_WINDOW_DAYS = 30

export interface ResolvedMeasures {
  date: string
  sex: Sex
  height: number
  neck: number                      // sempre stimato
  values: Record<Zone, number>
  measured: Record<Zone, boolean>   // false = valore stimato
}

export interface ZoneDiff {
  zone: Zone
  label: string
  before: number | null   // null = non misurato in quella data
  after: number | null
  diff: number | null     // null se manca una delle due misure
}

type SurveyField = 'shoulders_cm' | 'chest_cm' | 'waist_cm' | 'hips_cm' | 'thigh_cm'

/** Valore dalla rilevazione più vicina che contiene il campo; a parità di distanza, la più vecchia. */
function nearest(surveys: AnthropometryMeasurement[], date: string, field: SurveyField): number | null {
  const distance = (a: AnthropometryMeasurement) => Math.abs(Date.parse(a.date) - Date.parse(date)) / 86_400_000
  const best = surveys
    .filter(a => a[field] != null && distance(a) <= MATCH_WINDOW_DAYS)
    .sort((a, b) => distance(a) - distance(b) || a.date.localeCompare(b.date))[0]
  return best?.[field] ?? null
}

export function resolveMeasures(
  soma: SomatotypeMeasurement, surveys: AnthropometryMeasurement[], sex: Sex,
): ResolvedMeasures {
  const F = sex === 'F'
  const height = soma.height_cm, arm = soma.arm_circ_cm, calf = soma.calf_circ_cm
  const bmi = soma.weight_kg / (height / 100) ** 2
  const get = (f: SurveyField) => nearest(surveys, soma.date, f)

  // Stime indicative (cm) in funzione di statura, BMI e sesso
  const found = { waist: get('waist_cm'), hips: get('hips_cm'), thigh: get('thigh_cm'), shoulders: get('shoulders_cm'), chest: get('chest_cm') }
  const waist = found.waist ?? height * (F ? 0.405 + 0.013 * (bmi - 22) : 0.455 + 0.012 * (bmi - 23))
  const hips = found.hips ?? height * (F ? 0.545 + 0.010 * (bmi - 22) : 0.545 + 0.008 * (bmi - 24))
  const thigh = found.thigh ?? height * (F ? 0.318 + 0.005 * (bmi - 22) : 0.322 + 0.0035 * (bmi - 24))

  // Spalle, torace e collo: semilarghezza stimata da statura, braccio e vita
  const armExtra = arm - (F ? 27 : 33), waistExtra = waist - (F ? 70 : 84)
  const shoulderHalf = height * (F ? 0.1165 : 0.1285) + armExtra * 0.17 + waistExtra * 0.05
  const chestHalf = shoulderHalf * (F ? 0.70 : 0.725) + waistExtra * 0.05
  const neckHalf = (F ? 4.7 * height / 167 : 6 * height / 180) + armExtra * 0.07 + waistExtra * 0.02

  return {
    date: soma.date, sex, height,
    neck: circumference(neckHalf, SECTION_RATIO.neck[sex]),
    values: {
      shoulders: found.shoulders ?? circumference(shoulderHalf, SECTION_RATIO.shoulders[sex]),
      chest: found.chest ?? circumference(chestHalf, SECTION_RATIO.chest[sex]),
      arm, waist, hips, thigh, calf,
    },
    measured: {
      shoulders: found.shoulders != null, chest: found.chest != null, arm: true,
      waist: found.waist != null, hips: found.hips != null, thigh: found.thigh != null, calf: true,
    },
  }
}

export function toFigure(r: ResolvedMeasures): FigureMeasures {
  return { sex: r.sex, height: r.height, neck: r.neck, ...r.values }
}

/**
 * Confronto tra due date. Una zona cambia solo se è misurata in entrambe:
 * altrimenti le due figure usano lo stesso valore, così una stima non sembra
 * mai un cambiamento.
 */
export function compareMeasures(current: ResolvedMeasures, previous: ResolvedMeasures): {
  current: FigureMeasures; previous: FigureMeasures; diffs: ZoneDiff[]
} {
  const now = toFigure(current)
  const before = { ...toFigure(previous), neck: now.neck }
  const diffs = ZONES.map(({ key, label }): ZoneDiff => {
    const a = previous.measured[key], b = current.measured[key]
    if (!(a && b)) {
      const shared = b || !a ? current.values[key] : previous.values[key]
      now[key] = shared
      before[key] = shared
    }
    return {
      zone: key, label,
      before: a ? previous.values[key] : null,
      after: b ? current.values[key] : null,
      diff: a && b ? Math.round((current.values[key] - previous.values[key]) * 10) / 10 : null,
    }
  })
  return { current: now, previous: before, diffs }
}

const zonesOf = (key: DetailKey) => DETAILS.find(d => d.key === key)!.zones

/** Differenze disponibili in un dettaglio. */
export function detailDiffs(key: DetailKey, diffs: ZoneDiff[]): ZoneDiff[] {
  return diffs.filter(d => zonesOf(key).includes(d.zone) && d.diff != null)
}

export const isSelectable = (key: DetailKey, diffs: ZoneDiff[]): boolean => detailDiffs(key, diffs).length > 0

/** I dettagli con la variazione percentuale maggiore, esclusi quelli invariati. */
export function defaultDetails(diffs: ZoneDiff[], max = MAX_PDF_DETAILS): DetailKey[] {
  return DETAILS
    .map(({ key }) => ({ key, change: Math.max(0, ...detailDiffs(key, diffs).map(d => Math.abs(d.diff!) / d.before!)) }))
    .filter(d => d.change > 0)
    .sort((a, b) => b.change - a.change)
    .slice(0, max)
    .map(d => d.key)
}

/** «+1,8 cm», «−8,6 cm», «invariato», «—» se il confronto non è possibile. */
export function formatDiff(diff: number | null): string {
  if (diff == null) return '—'
  if (diff === 0) return 'invariato'
  return `${diff > 0 ? '+' : '−'}${formatCm(Math.abs(diff))} cm`
}
export const formatCm = (v: number | null): string => v == null ? '—' : v.toFixed(1).replace('.', ',')
export const formatDay = (iso: string): string => iso.split('-').reverse().join('/')

/** Misurazioni dalla più recente alla più vecchia; nello stesso giorno vale l'ordine di inserimento. */
export function newestFirst<T extends { id: number; date: string }>(list: T[]): T[] {
  return [...list].sort((a, b) => b.date.localeCompare(a.date) || b.id - a.id)
}

/** Misurazioni precedenti a quella indicata: le uniche con cui ha senso confrontarla. */
export function olderThan<T extends { id: number; date: string }>(list: T[], id: number): T[] {
  const sorted = newestFirst(list)
  const i = sorted.findIndex(m => m.id === id)
  return i < 0 ? [] : sorted.slice(i + 1)
}
