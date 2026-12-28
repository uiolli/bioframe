import { num, withFullComposition } from '../composition'
import { BMI_BANDS, VO2_BANDS, bandIndex, strengthLevel } from '../levels'
import { formatDay } from '../silhouette/measures'
import { fixed, time, withUnit } from './pdfFormat'
import type {
  SomatotypeMeasurement, BodyCompositionMeasurement, StrengthMeasurement,
  EnduranceMeasurement, FlexibilityMeasurement, SpeedMeasurement,
  RunningMeasurement, AnthropometryMeasurement, WellnessMeasurement,
  StrongfirstTestSfg1, StrongfirstTestSfg2, StrongfirstSs, StrongfirstEtk, StrongfirstPm,
} from '@shared/types'

/**
 * Andamento dalla prima misura. `mixed`: alcuni valori salgono e altri scendono; `none`: manca un confronto;
 * `neutral`: misure che descrivono il fisico, dove più alto non vuol dire né meglio né peggio.
 */
export type Trend = 'up' | 'down' | 'stable' | 'mixed' | 'none' | 'neutral'
export interface Reading { text: string; trend: Trend }

export const TREND_LABELS: Record<Trend, string> = {
  up: 'in miglioramento', down: 'in calo', stable: 'stabile', mixed: 'risultati misti', none: 'nessun confronto', neutral: '',
}

interface Item<M> {
  name: string
  value: (m: M) => number | null | undefined
  format: (v: number) => string
  unit?: string           // scritta una volta sola, dopo il secondo valore
  lowerIsBetter?: boolean
}
interface Pair { first: number; last: number; since: string }

/** Il valore più recente e il primo registrato, saltando le misure che non lo contengono. */
function pairOf<M extends { date: string }>(ms: M[], value: Item<M>['value']): Pair | null {
  const found = ms.filter(m => value(m) != null)
  if (found.length < 2) return null
  const first = found[found.length - 1]
  return { first: value(first)!, last: value(found[0])!, since: first.date }
}

const range = <M,>(i: Item<M>, p: Pair) => `da ${i.format(p.first)} a ${i.format(p.last)}${i.unit ? ` ${i.unit}` : ''}`

/** Divide i valori tra migliorati, in calo e stabili. */
function progress<M extends { date: string }>(ms: M[], items: Item<M>[]): Reading {
  const up: string[] = [], down: string[] = [], same: string[] = []
  for (const i of items) {
    const p = pairOf(ms, i.value)
    if (!p) continue
    if (i.format(p.first) === i.format(p.last)) same.push(i.name)
    else (p.last > p.first !== !!i.lowerIsBetter ? up : down).push(`${i.name} (${range(i, p)})`)
  }
  if (!up.length && !down.length && !same.length) return { text: 'Serve una seconda misura per un confronto.', trend: 'none' }
  const text = [
    `Dalla prima misura.`,
    up.length && `In miglioramento: ${up.join(', ')}.`,
    down.length && `In calo: ${down.join(', ')}.`,
    same.length && `Stabile: ${same.join(', ')}.`,
  ].filter(Boolean).join(' ')
  return { text, trend: up.length && down.length ? 'mixed' : up.length ? 'up' : down.length ? 'down' : 'stable' }
}

/** Per le misure che descrivono il fisico: dice cosa è cambiato, senza giudicare. */
function changes<M extends { date: string }>(ms: M[], items: Item<M>[]): string {
  if (ms.length < 2) return ''
  const parts = items.flatMap(i => {
    const p = pairOf(ms, i.value)
    return p && i.format(p.first) !== i.format(p.last) ? [`${i.name} ${range(i, p)}`] : []
  })
  return parts.length ? `Dalla prima misura (${formatDay(ms[ms.length - 1].date)}): ${parts.join(', ')}.` : 'Dalla prima misura i valori non sono cambiati.'
}

/** Gli ultimi valori disponibili, uno dopo l'altro. */
function latest<M>(m: M, items: Item<M>[]): string {
  const parts = items.flatMap(i => {
    const v = i.value(m)
    return v == null ? [] : [`${i.name} ${i.format(v)}${i.unit ? ` ${i.unit}` : ''}`]
  })
  return parts.length ? `Ultima misura: ${parts.join(', ')}.` : ''
}

const join = (...parts: string[]) => parts.filter(Boolean).join(' ')
const one = (v: number) => withUnit(v)

const LIFTS: (Item<StrengthMeasurement> & { lift: 'squat' | 'bench' | 'deadlift' | 'ohp'; title: string })[] = [
  { lift: 'squat', title: 'Squat', name: 'squat', value: m => m.squat_rel, format: v => fixed(v, 2) },
  { lift: 'bench', title: 'Panca', name: 'panca', value: m => m.bench_rel, format: v => fixed(v, 2) },
  { lift: 'deadlift', title: 'Stacco', name: 'stacco', value: m => m.deadlift_rel, format: v => fixed(v, 2) },
  { lift: 'ohp', title: 'Lento avanti', name: 'lento avanti', value: m => m.ohp_rel, format: v => fixed(v, 2) },
]
const FLEX: Item<FlexibilityMeasurement>[] = [
  { name: 'Sit & Reach', value: m => m.sit_reach_cm, format: one, unit: 'cm' },
  { name: 'Back Scratch', value: m => m.back_scratch_cm, format: one, unit: 'cm' },
  { name: 'Straight Leg Raise', value: m => m.straight_leg_raise_deg, format: one, unit: 'gradi' },
  { name: 'Thomas Test', value: m => m.thomas_test_score, format: one, unit: 'su 3' },
  { name: 'Lunge Test', value: m => m.lunge_test_cm, format: one, unit: 'cm' },
  { name: 'Deep Squat', value: m => m.deep_squat_score, format: one, unit: 'su 3' },
]
const SPEED: Item<SpeedMeasurement>[] = [
  { name: 'salto verticale', value: m => m.vertical_jump_cm, format: one, unit: 'cm' },
  { name: 'salto orizzontale', value: m => m.horizontal_jump_cm, format: one, unit: 'cm' },
  { name: '10 m', value: m => m.sprint_10m_s, format: one, unit: 's', lowerIsBetter: true },
  { name: '30 m', value: m => m.sprint_30m_s, format: one, unit: 's', lowerIsBetter: true },
  { name: '60 m', value: m => m.sprint_60m_s, format: one, unit: 's', lowerIsBetter: true },
  { name: '100 m', value: m => m.sprint_100m_s, format: one, unit: 's', lowerIsBetter: true },
  { name: '400 m', value: m => m.sprint_400m_s, format: one, unit: 's', lowerIsBetter: true },
]
const RUNNING: Item<RunningMeasurement>[] = [
  { name: '5 km', value: m => m.dist_5000m_s, format: time, lowerIsBetter: true },
  { name: '10 km', value: m => m.dist_10km_s, format: time, lowerIsBetter: true },
  { name: 'mezza maratona', value: m => m.dist_half_s, format: time, lowerIsBetter: true },
  { name: 'maratona', value: m => m.dist_marathon_s, format: time, lowerIsBetter: true },
]
const GIRTHS: Item<AnthropometryMeasurement>[] = [
  { name: 'spalle', value: m => m.shoulders_cm, format: one, unit: 'cm' },
  { name: 'torace', value: m => m.chest_cm, format: one, unit: 'cm' },
  { name: 'vita', value: m => m.waist_cm, format: one, unit: 'cm' },
  { name: 'fianchi', value: m => m.hips_cm, format: one, unit: 'cm' },
  { name: 'braccio', value: m => m.arm_cm, format: one, unit: 'cm' },
  { name: 'coscia', value: m => m.thigh_cm, format: one, unit: 'cm' },
  { name: 'polpaccio', value: m => m.calf_cm, format: one, unit: 'cm' },
]
const WELLNESS: Item<WellnessMeasurement>[] = [
  { name: 'variabilità cardiaca', value: m => m.hrv_ms, format: one, unit: 'ms' },
  { name: 'prontezza', value: m => m.readiness_score, format: one, unit: 'su 10' },
  { name: 'qualità del sonno', value: m => m.sleep_quality, format: one, unit: 'su 5' },
  { name: 'fatica', value: m => m.fatigue_score, format: one, unit: 'su 10', lowerIsBetter: true },
]

function evaluated<M extends { date: string }>(ms: M[], items: Item<M>[]): Reading {
  const p = progress(ms, items)
  return { text: join(latest(ms[0], items), p.text), trend: p.trend }
}

/** Ogni elenco è ordinato dalla misura più recente e contiene almeno una misura. */
export const interpret = {
  somatotype(ms: SomatotypeMeasurement[]): Reading {
    const last = ms[0]
    return {
      trend: 'neutral',
      text: join(
        `Categoria attuale: ${last.category}, con endomorfia ${one(last.endo)}, mesomorfia ${one(last.meso)} ed ectomorfia ${one(last.ecto)}.`,
        changes(ms, [
          { name: 'endomorfia', value: m => m.endo, format: one },
          { name: 'mesomorfia', value: m => m.meso, format: one },
          { name: 'ectomorfia', value: m => m.ecto, format: one },
        ]),
      ),
    }
  },

  bodyComposition(ms: BodyCompositionMeasurement[]): Reading {
    const last = ms[0], f1 = (v: number) => fixed(v, 1)
    return {
      trend: 'neutral',
      text: join(
        `BMI ${f1(last.bmi)} (${BMI_BANDS[bandIndex(last.bmi, BMI_BANDS)].label.replace(/^./, c => c.toLowerCase())}), grasso stimato ${f1(last.body_fat_pct)}%, massa magra stimata ${f1(last.lean_mass_kg)} kg.`,
        changes(ms, [
          { name: 'BMI', value: m => m.bmi, format: f1 },
          { name: 'grasso', value: m => m.body_fat_pct, format: v => `${f1(v)}%` },
          { name: 'massa magra', value: m => m.lean_mass_kg, format: f1, unit: 'kg' },
        ]),
      ),
    }
  },

  /** `ms` contiene solo misurazioni con tutte e 4 le parti. */
  composition(ms: ReturnType<typeof withFullComposition>): Reading {
    const last = ms[0], first = ms[ms.length - 1]
    const now = `Al ${formatDay(last.date)} il grasso stimato è ${num(last.composition.fat_pct)}% e il muscolo ${num(last.composition.muscle_kg)} kg.`
    if (ms.length === 1) return { text: now, trend: 'neutral' }
    const change = (name: string, d: number, up: string, down: string) =>
      Math.abs(d) < 0.05 ? `${name} invariato` : `${name} ${d > 0 ? up : down} di ${num(Math.abs(d))} kg`
    return {
      trend: 'neutral',
      text: `${now} Dal ${formatDay(first.date)}: ${change('grasso', last.composition.fat_kg - first.composition.fat_kg, 'aumentato', 'diminuito')}, `
        + `${change('muscolo', last.composition.muscle_kg - first.composition.muscle_kg, 'aumentato', 'in calo')}. `
        + 'Le ossa cambiano poco negli adulti: piccole differenze dipendono di solito da come si prende la misura.',
    }
  },

  strength(ms: StrengthMeasurement[]): Reading {
    const lifts = LIFTS.flatMap(l => {
      const rel = l.value(ms[0])
      return rel == null ? [] : [`${l.title} ${fixed(rel, 2)} volte il peso (${strengthLevel(l.lift, rel)})`]
    })
    const p = progress(ms, LIFTS)
    return { text: join(lifts.length ? `Forza relativa attuale: ${lifts.join(', ')}.` : '', p.text), trend: p.trend }
  },

  endurance(ms: EnduranceMeasurement[]): Reading {
    const last = ms[0], first = ms[ms.length - 1]
    const level = VO2_BANDS[bandIndex(last.vo2max, VO2_BANDS)].label.toLowerCase()
    const { trend } = progress(ms, [{ name: 'VO2max', value: m => m.vo2max, format: v => fixed(v, 1) }])
    const pct = first.vo2max > 0 ? Math.round((last.vo2max - first.vo2max) / first.vo2max * 100) : 0
    const change = trend === 'none' ? 'Serve una seconda misura per un confronto.'
      : `Dal ${formatDay(first.date)} è passato da ${one(first.vo2max)} a ${one(last.vo2max)}${pct ? ` (${pct > 0 ? '+' : ''}${pct}%)` : ''}.`
    const tests = new Set(ms.map(m => m.test_type))
    return {
      trend,
      text: join(
        `VO2max ${one(last.vo2max)} ml/kg/min: capacità aerobica ${level}.`, change,
        tests.size > 1 ? 'Le misure vengono da test diversi: il confronto è indicativo.' : '',
        last.resting_hr != null ? `Frequenza a riposo ${last.resting_hr} bpm.` : '',
      ),
    }
  },

  flexibility: (ms: FlexibilityMeasurement[]): Reading => evaluated(ms, FLEX),
  speed: (ms: SpeedMeasurement[]): Reading => evaluated(ms, SPEED),
  running: (ms: RunningMeasurement[]): Reading => evaluated(ms, RUNNING),
  wellness: (ms: WellnessMeasurement[]): Reading => evaluated(ms, WELLNESS),
  anthropometry: (ms: AnthropometryMeasurement[]): Reading =>
    ({ text: join(latest(ms[0], GIRTHS), changes(ms, GIRTHS)), trend: 'neutral' }),

  strongfirst(d: {
    sfg1: StrongfirstTestSfg1[], sfg2: StrongfirstTestSfg2[],
    ss: StrongfirstSs[], etk: StrongfirstEtk[], pm: StrongfirstPm[],
  }): Reading {
    const kb = (kg?: number | null) => kg == null ? '' : ` con ${one(kg)} kg`
    const test = (name: string, m?: { overall_pass?: number; kb_weight_kg?: number; date: string }) =>
      m ? [`Ultimo test ${name}${kb(m.kb_weight_kg)} (${formatDay(m.date)}): ${m.overall_pass ? 'superato' : 'non superato'}.`] : []
    const session = (name: string, m?: { kb_weight_kg?: number; date: string }) =>
      m ? [`Ultima sessione ${name}${kb(m.kb_weight_kg)}: ${formatDay(m.date)}.`] : []
    return {
      trend: 'neutral',
      text: [
        ...test('SFG1', d.sfg1[0]), ...test('SFG2', d.sfg2[0]), ...session('Simple & Sinister', d.ss[0]),
        ...session('Enter the Kettlebell', d.etk[0]), ...session('Program Minimum', d.pm[0]),
      ].join(' '),
    }
  },

  /** La sintesi si basa sull'andamento calcolato di ogni sezione, mai sulle parole del suo testo. */
  overall(sections: [string, Reading][]): string {
    const names = (t: Trend) => sections.filter(([, r]) => r.trend === t).map(([name]) => name).join(', ')
    const lines: [Trend, string][] = [
      ['up', 'In miglioramento'], ['mixed', 'Alcuni valori migliorano e altri calano'],
      ['stable', 'Senza variazioni'], ['down', 'In calo, da seguire'], ['none', 'Con una sola misura, ancora senza confronto'],
    ]
    const parts = lines.flatMap(([t, intro]) => names(t) ? [`${intro}: ${names(t)}.`] : [])
    return join(
      parts.length ? `Andamento dalla prima misura. ${parts.join(' ')}` : '',
      names('neutral') ? `Queste sezioni descrivono la situazione attuale e i cambiamenti, senza un voto: ${names('neutral')}.` : '',
    )
  },
}
