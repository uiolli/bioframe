import type { Composition, CompositionGap, SomatotypeMeasurement } from '@shared/types'

export type PartKey = 'muscle_kg' | 'fat_kg' | 'bone_kg' | 'residual_kg'

/** Le 4 parti, sempre nello stesso ordine e con lo stesso colore (schermo e stampa). */
export const PARTS: { key: PartKey; label: string; color: string; print: string }[] = [
  { key: 'muscle_kg',   label: 'Muscolo', color: '#338ced', print: '#2272c3' },
  { key: 'fat_kg',      label: 'Grasso',  color: '#e76624', print: '#d9540f' },
  { key: 'bone_kg',     label: 'Ossa',    color: '#00a888', print: '#00876d' },
  { key: 'residual_kg', label: 'Residuo', color: '#6b6b80', print: '#b9b9c6' },
]

export const BMI_FAT_NOTE = 'Stima dal BMI, poco precisa per chi è muscoloso.'
export const COMPOSITION_NOTE =
  'Stima da pliche e diametri, non una diagnosi. Residuo: organi, pelle e sangue, calcolato come quota fissa del peso.'
export const BONE_NOTE = 'È una stima di quanto pesa lo scheletro, non della densità delle ossa.'

type Full = SomatotypeMeasurement & { composition: Composition & { muscle_kg: number } }

/** Solo le misurazioni in cui tutte e 4 le parti sono note. */
export const withFullComposition = (ms: SomatotypeMeasurement[]): Full[] =>
  ms.filter((m): m is Full => m.composition != null && m.composition.muscle_kg != null)

export interface CompositionRow { key: PartKey; label: string; color: string; print: string; kg: number; pct: number; diff: number | null }

/** Il residuo segue il peso per definizione: la sua differenza non dice nulla e non si mostra. */
export function compositionRows(m: SomatotypeMeasurement, previous?: SomatotypeMeasurement): CompositionRow[] {
  return PARTS.map(p => {
    const kg = m.composition?.[p.key] ?? 0
    const before = previous?.composition?.[p.key]
    return {
      ...p, kg, pct: kg / m.weight_kg * 100,
      diff: before == null || p.key === 'residual_kg' ? null : Math.round((kg - before) * 10) / 10,
    }
  })
}

const GAPS: Record<CompositionGap, string> = {
  sex: "sesso dell'atleta",
  wrist_cm: 'diametro del polso',
  abdominal_mm: "plica dell'addome",
  thigh_mm: 'plica della coscia',
}

export function gapText(gaps: CompositionGap[]): string {
  const names = gaps.map(g => GAPS[g])
  return names.length < 2 ? names.join('') : `${names.slice(0, -1).join(', ')} e ${names[names.length - 1]}`
}

export const num = (v: number | null | undefined, digits = 1): string =>
  v == null ? '—' : v.toFixed(digits).replace('.', ',').replace('-', '−')

export function kgDiff(d: number | null): string {
  if (d == null) return '—'
  if (d === 0) return 'invariato'
  return `${d > 0 ? '+' : ''}${num(d)} kg`
}
