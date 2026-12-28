import { Document } from '@react-pdf/renderer'
import type { ReactNode } from 'react'
import CoverPage from './CoverPage'
import SectionPage from './SectionPage'
import ClosingPage from './ClosingPage'
import SomatotypeSection from './sections/SomatotypeSection'
import SilhouettePage from './sections/SilhouettePage'
import { resolveMeasures, toFigure } from '../silhouette/measures'
import type { DetailKey } from '../silhouette/geometry'
import BodyCompSection from './sections/BodyCompSection'
import CompositionSection from './sections/CompositionSection'
import { num, withFullComposition } from '../composition'
import StrengthSection from './sections/StrengthSection'
import EnduranceSection from './sections/EnduranceSection'
import { REPORT_TEXTS } from './reportTexts'
import { interpret } from './interpretations'
import type {
  Athlete, Center, SomatotypeMeasurement, BodyCompositionMeasurement,
  DexaMeasurement, StrengthMeasurement, EnduranceMeasurement, FlexibilityMeasurement,
  SpeedMeasurement, RunningMeasurement, AnthropometryMeasurement,
  WellnessMeasurement, StrongfirstTestSfg1, StrongfirstTestSfg2,
  StrongfirstSs, StrongfirstEtk, StrongfirstPm,
} from '@shared/types'

/** Date e dettagli scelti per la pagina «Evoluzione della forma». */
export interface SilhouetteChoice { currentId: number; previousId: number; details: DetailKey[] }

export interface ReportData {
  athlete: Athlete
  center: Center | null
  reportDate: string
  sections: string[]
  somatotype: SomatotypeMeasurement[]
  bodyComposition: BodyCompositionMeasurement[]
  dexa: DexaMeasurement[]
  strength: StrengthMeasurement[]
  endurance: EnduranceMeasurement[]
  flexibility: FlexibilityMeasurement[]
  speed: SpeedMeasurement[]
  running: RunningMeasurement[]
  anthropometry: AnthropometryMeasurement[]
  wellness: WellnessMeasurement[]
  silhouette?: SilhouetteChoice
  strongfirst: {
    sfg1: StrongfirstTestSfg1[]
    sfg2: StrongfirstTestSfg2[]
    ss: StrongfirstSs[]
    etk: StrongfirstEtk[]
    pm: StrongfirstPm[]
  }
}

function fmtDate(iso: string) {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

function fmtTime(s?: number): string {
  if (s == null) return '-'
  const h = Math.floor(s / 3600)
  const m = Math.floor((s % 3600) / 60)
  const sec = Math.round(s % 60)
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(sec).padStart(2, '0')}`
  return `${m}:${String(sec).padStart(2, '0')}`
}

function deltaTimeStr(prev: number | undefined, curr: number | undefined): string {
  if (prev == null || curr == null) return ''
  const d = curr - prev
  const abs = Math.abs(d)
  const sign = d > 0 ? '+' : '-'
  const m = Math.floor(abs / 60)
  const s = Math.round(abs % 60)
  return `${sign}${m}'${String(s).padStart(2, '0')}`
}

function deltaStr(prev: number | undefined, curr: number | undefined, digits = 1): string {
  if (prev == null || curr == null) return ''
  const d = curr - prev
  return `${d > 0 ? '+' : ''}${d.toFixed(digits)}`
}

function deltaPos(prev: number | undefined, curr: number | undefined, higherBetter = true): boolean | null {
  if (prev == null || curr == null) return null
  const d = curr - prev
  if (Math.abs(d) < 0.001) return null
  return higherBetter ? d > 0 : d < 0
}

type TrendArrow = 'up' | 'down' | 'stable'

function trendArrow(prev: number | undefined, curr: number | undefined, higherBetter = true): TrendArrow {
  if (prev == null || curr == null || Math.abs(curr - prev) < 0.01) return 'stable'
  return (higherBetter ? curr > prev : curr < prev) ? 'up' : 'down'
}

export default function ReportDocument({ data }: { data: ReportData }) {
  const { athlete, center, reportDate, sections } = data
  const sex = athlete.sex ?? 'M'

  const domainSummaries: { key: string; keyValue: string; trend: TrendArrow; oneLiner: string }[] = []
  const interpTexts: Record<string, string> = {}
  const sectionPages: ReactNode[] = []

  // ---------- Somatotype ----------
  if (sections.includes('somatotype') && data.somatotype.length > 0) {
    const ms = data.somatotype
    const last = ms[0], prev = ms[1]
    const interp = interpret.somatotype(ms)
    interpTexts['Somatotipo'] = interp
    domainSummaries.push({
      key: 'somatotype',
      keyValue: last.category,
      trend: trendArrow(prev?.meso, last.meso),
      oneLiner: `Meso ${last.meso} · Endo ${last.endo} · Ecto ${last.ecto}`,
    })
    sectionPages.push(
      <SectionPage key="somatotype"
        title="Somatotipo" athleteName={athlete.name} reportDate={reportDate} center={center}
        introText={REPORT_TEXTS.somatotype.intro}
        metrics={[
          { label: 'Endomorfia', value: String(last.endo), delta: deltaStr(prev?.endo, last.endo), deltaPositive: deltaPos(prev?.endo, last.endo, false) },
          { label: 'Mesomorfia', value: String(last.meso), delta: deltaStr(prev?.meso, last.meso), deltaPositive: deltaPos(prev?.meso, last.meso, true) },
          { label: 'Ectomorfia', value: String(last.ecto), delta: deltaStr(prev?.ecto, last.ecto), deltaPositive: null },
        ]}
        tableData={ms.map(m => ({ Data: fmtDate(m.date), Endo: String(m.endo), Meso: String(m.meso), Ecto: String(m.ecto), Categoria: m.category }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: 'Endo', key: 'Endo' },
          { header: 'Meso', key: 'Meso' }, { header: 'Ecto', key: 'Ecto' },
          { header: 'Categoria', key: 'Categoria' },
        ]}
        interpretationText={interp}
        visual={<SomatotypeSection measurement={last} figure={toFigure(resolveMeasures(last, data.anthropometry, sex))} />}
      />
    )

    const current = ms.find(m => m.id === data.silhouette?.currentId)
    const previous = ms.find(m => m.id === data.silhouette?.previousId)
    if (data.silhouette && current && previous) {
      sectionPages.push(
        <SilhouettePage key="silhouette"
          athleteName={athlete.name} reportDate={reportDate} center={center}
          current={resolveMeasures(current, data.anthropometry, sex)}
          previous={resolveMeasures(previous, data.anthropometry, sex)}
          details={data.silhouette.details}
        />
      )
    }
  }

  // ---------- Body Composition ----------
  // Con pliche e diametri si usano le 4 parti; la stima dal BMI è solo il ripiego.
  // Le due non si mostrano mai insieme: i metodi sono diversi e darebbero due valori di grasso.
  const composed = withFullComposition(data.somatotype)
  if (sections.includes('bodyComposition') && composed.length > 0) {
    const [last, prev] = composed
    const c = last.composition, p = prev?.composition
    const interp = interpret.composition(composed)
    interpTexts['Composizione corporea'] = interp
    domainSummaries.push({
      key: 'bodyComposition',
      keyValue: `${num(c.fat_pct)}% grasso`,
      trend: trendArrow(p?.fat_pct, c.fat_pct, false),
      oneLiner: `Muscolo ${num(c.muscle_kg)} kg · Ossa ${num(c.bone_kg)} kg (stime)`,
    })
    sectionPages.push(
      <SectionPage key="composition"
        title="Composizione Corporea" athleteName={athlete.name} reportDate={reportDate} center={center}
        introText={REPORT_TEXTS.composition.intro}
        metrics={[
          { label: 'Grasso corporeo', value: `${num(c.fat_pct)}%`, delta: deltaStr(p?.fat_pct, c.fat_pct).replace('.', ','), deltaPositive: deltaPos(p?.fat_pct, c.fat_pct, false) },
          { label: 'Muscolo', value: `${num(c.muscle_kg)} kg`, delta: deltaStr(p?.muscle_kg, c.muscle_kg).replace('.', ','), deltaPositive: deltaPos(p?.muscle_kg, c.muscle_kg) },
          { label: 'Ossa', value: `${num(c.bone_kg)} kg` },
        ]}
        tableData={composed.map(m => ({
          Data: fmtDate(m.date), Peso: `${num(m.weight_kg)} kg`, Grasso: `${num(m.composition.fat_pct)}%`,
          Muscolo: `${num(m.composition.muscle_kg)} kg`, Ossa: `${num(m.composition.bone_kg)} kg`,
        }))}
        tableCols={['Data', 'Peso', 'Grasso', 'Muscolo', 'Ossa'].map(k => ({ header: k, key: k }))}
        interpretationText={interp}
        visual={<CompositionSection measurement={last} previous={prev} />}
      />
    )
  } else if (sections.includes('bodyComposition') && data.bodyComposition.length > 0) {
    const ms = data.bodyComposition
    const last = ms[0], prev = ms[1]
    const interp = interpret.bodyComposition(ms)
    interpTexts['Composizione corporea'] = interp
    domainSummaries.push({
      key: 'bodyComposition',
      keyValue: `${last.body_fat_pct.toFixed(1)}% BF`,
      trend: trendArrow(prev?.body_fat_pct, last.body_fat_pct, false),
      oneLiner: `BMI ${last.bmi.toFixed(1)} · Massa magra ${last.lean_mass_kg.toFixed(1)} kg`,
    })
    sectionPages.push(
      <SectionPage key="bodyComp"
        title="Composizione Corporea" athleteName={athlete.name} reportDate={reportDate} center={center}
        introText={REPORT_TEXTS.bodyComposition.intro}
        metrics={[
          { label: 'BMI', value: last.bmi.toFixed(1), delta: deltaStr(prev?.bmi, last.bmi), deltaPositive: deltaPos(prev?.bmi, last.bmi, false) },
          { label: 'Grasso corporeo', value: `${last.body_fat_pct.toFixed(1)}%`, delta: deltaStr(prev?.body_fat_pct, last.body_fat_pct), deltaPositive: deltaPos(prev?.body_fat_pct, last.body_fat_pct, false) },
          { label: 'Massa magra', value: `${last.lean_mass_kg.toFixed(1)} kg`, delta: deltaStr(prev?.lean_mass_kg, last.lean_mass_kg), deltaPositive: deltaPos(prev?.lean_mass_kg, last.lean_mass_kg) },
        ]}
        tableData={ms.map(m => ({ Data: fmtDate(m.date), BMI: m.bmi.toFixed(1), 'Grasso %': m.body_fat_pct.toFixed(1), 'Massa magra': `${m.lean_mass_kg.toFixed(1)} kg`, Peso: `${m.weight_kg} kg` }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: 'BMI', key: 'BMI' },
          { header: 'Grasso %', key: 'Grasso %' }, { header: 'Massa magra', key: 'Massa magra' },
          { header: 'Peso', key: 'Peso' },
        ]}
        interpretationText={interp}
        visual={<BodyCompSection measurement={last} />}
      />
    )
  }

  if (sections.includes('bodyComposition') && data.dexa.length > 0) {
    const last = data.dexa[0]
    const value = (v: number | null | undefined, digits: number, unit = '') => v == null ? '-' : `${num(v, digits).replace('−', '-')}${unit}`
    sectionPages.push(
      <SectionPage key="dexa"
        title="Densità Ossea (DEXA)" athleteName={athlete.name} reportDate={reportDate} center={center}
        introText={REPORT_TEXTS.dexa.intro}
        metrics={[
          { label: 'Contenuto minerale', value: value(last.bmc_kg, 2, ' kg') },
          { label: 'Densità (g/cm²)', value: value(last.bmd_g_cm2, 3) },
          { label: 'Z-score', value: value(last.z_score, 1) },
          { label: 'T-score', value: value(last.t_score, 1) },
        ]}
        tableData={data.dexa.map(m => ({
          Data: fmtDate(m.date), Contenuto: value(m.bmc_kg, 2, ' kg'), Densita: value(m.bmd_g_cm2, 3),
          Z: value(m.z_score, 1), T: value(m.t_score, 1), Note: m.notes ?? '',
        }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: 'Contenuto', key: 'Contenuto' }, { header: 'g/cm²', key: 'Densita' },
          { header: 'Z-score', key: 'Z' }, { header: 'T-score', key: 'T' }, { header: 'Note', key: 'Note' },
        ]}
        interpretationTitle="Come leggere questi valori"
        interpretationText={REPORT_TEXTS.dexa.reading}
      />
    )
  }

  // ---------- Strength ----------
  if (sections.includes('strength') && data.strength.length > 0) {
    const ms = data.strength
    const last = ms[0], prev = ms[1]
    const interp = interpret.strength(ms)
    interpTexts['Forza'] = interp
    domainSummaries.push({
      key: 'strength',
      keyValue: last.squat_rel ? `${last.squat_rel.toFixed(2)}x BW` : '-',
      trend: trendArrow(prev?.squat_rel, last.squat_rel),
      oneLiner: `Squat ${last.squat_1rm_kg ?? '-'} kg · Stacco ${last.deadlift_1rm_kg ?? '-'} kg`,
    })
    sectionPages.push(
      <SectionPage key="strength"
        title="Forza Massimale" athleteName={athlete.name} reportDate={reportDate} center={center}
        introText={REPORT_TEXTS.strength.intro}
        metrics={[
          { label: 'Squat 1RM', value: last.squat_1rm_kg ? `${last.squat_1rm_kg} kg` : '-', delta: deltaStr(prev?.squat_1rm_kg, last.squat_1rm_kg, 0), deltaPositive: deltaPos(prev?.squat_1rm_kg, last.squat_1rm_kg) },
          { label: 'Panca 1RM', value: last.bench_1rm_kg ? `${last.bench_1rm_kg} kg` : '-', delta: deltaStr(prev?.bench_1rm_kg, last.bench_1rm_kg, 0), deltaPositive: deltaPos(prev?.bench_1rm_kg, last.bench_1rm_kg) },
          { label: 'Stacco 1RM', value: last.deadlift_1rm_kg ? `${last.deadlift_1rm_kg} kg` : '-', delta: deltaStr(prev?.deadlift_1rm_kg, last.deadlift_1rm_kg, 0), deltaPositive: deltaPos(prev?.deadlift_1rm_kg, last.deadlift_1rm_kg) },
        ]}
        tableData={ms.map(m => ({ Data: fmtDate(m.date), Squat: m.squat_1rm_kg ? `${m.squat_1rm_kg} kg` : '-', Panca: m.bench_1rm_kg ? `${m.bench_1rm_kg} kg` : '-', Stacco: m.deadlift_1rm_kg ? `${m.deadlift_1rm_kg} kg` : '-', BW: `${m.body_weight_kg} kg` }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: 'Squat', key: 'Squat' },
          { header: 'Panca', key: 'Panca' }, { header: 'Stacco', key: 'Stacco' },
          { header: 'Peso corp.', key: 'BW' },
        ]}
        interpretationText={interp}
        visual={<StrengthSection measurement={last} />}
      />
    )
  }

  // ---------- Endurance ----------
  if (sections.includes('endurance') && data.endurance.length > 0) {
    const ms = data.endurance
    const last = ms[0], prev = ms[1]
    const interp = interpret.endurance(ms)
    interpTexts['Resistenza'] = interp
    domainSummaries.push({
      key: 'endurance',
      keyValue: `VO2max ${last.vo2max}`,
      trend: trendArrow(prev?.vo2max, last.vo2max),
      oneLiner: 'ml/kg/min',
    })
    sectionPages.push(
      <SectionPage key="endurance"
        title="Resistenza Aerobica" athleteName={athlete.name} reportDate={reportDate} center={center}
        introText={REPORT_TEXTS.endurance.intro}
        metrics={[
          { label: 'VO2max', value: String(last.vo2max), delta: deltaStr(prev?.vo2max, last.vo2max), deltaPositive: deltaPos(prev?.vo2max, last.vo2max) },
          { label: 'FC riposo', value: last.resting_hr ? `${last.resting_hr} bpm` : '-', delta: deltaStr(prev?.resting_hr, last.resting_hr, 0), deltaPositive: deltaPos(prev?.resting_hr, last.resting_hr, false) },
          { label: 'Soglia anaerobica', value: last.anaerobic_threshold_hr ? `${last.anaerobic_threshold_hr} bpm` : '-', delta: '', deltaPositive: null },
        ]}
        tableData={ms.map(m => ({ Data: fmtDate(m.date), Test: m.test_type, Valore: String(m.test_value), VO2max: String(m.vo2max), 'FC rip.': m.resting_hr ? String(m.resting_hr) : '-' }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: 'Test', key: 'Test' },
          { header: 'Valore', key: 'Valore' }, { header: 'VO2max', key: 'VO2max' },
          { header: 'FC rip.', key: 'FC rip.' },
        ]}
        interpretationText={interp}
        visual={<EnduranceSection measurement={last} />}
      />
    )
  }

  // ---------- Flexibility ----------
  if (sections.includes('flexibility') && data.flexibility.length > 0) {
    const ms = data.flexibility
    const last = ms[0], prev = ms[1]
    const interp = interpret.flexibility(ms)
    interpTexts['Flessibilita'] = interp
    domainSummaries.push({
      key: 'flexibility',
      keyValue: last.sit_reach_cm != null ? `${last.sit_reach_cm} cm` : '-',
      trend: trendArrow(prev?.sit_reach_cm, last.sit_reach_cm),
      oneLiner: `Deep Squat ${last.deep_squat_score ?? '-'}/3`,
    })
    sectionPages.push(
      <SectionPage key="flexibility"
        title="Flessibilita" athleteName={athlete.name} reportDate={reportDate} center={center}
        introText={REPORT_TEXTS.flexibility.intro}
        metrics={[
          { label: 'Sit & Reach', value: last.sit_reach_cm != null ? `${last.sit_reach_cm} cm` : '-', delta: deltaStr(prev?.sit_reach_cm, last.sit_reach_cm), deltaPositive: deltaPos(prev?.sit_reach_cm, last.sit_reach_cm) },
          { label: 'Deep Squat FMS', value: last.deep_squat_score != null ? `${last.deep_squat_score}/3` : '-', delta: '', deltaPositive: null },
          { label: 'SLR', value: last.straight_leg_raise_deg != null ? `${last.straight_leg_raise_deg} gradi` : '-', delta: '', deltaPositive: null },
        ]}
        tableData={ms.map(m => ({ Data: fmtDate(m.date), 'Sit&Reach': m.sit_reach_cm != null ? `${m.sit_reach_cm} cm` : '-', 'Deep Squat': m.deep_squat_score != null ? `${m.deep_squat_score}/3` : '-', SLR: m.straight_leg_raise_deg != null ? `${m.straight_leg_raise_deg} grad.` : '-' }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: 'Sit&Reach', key: 'Sit&Reach' },
          { header: 'Deep Squat', key: 'Deep Squat' }, { header: 'SLR', key: 'SLR' },
        ]}
        interpretationText={interp}
      />
    )
  }

  // ---------- Speed ----------
  if (sections.includes('speed') && data.speed.length > 0) {
    const ms = data.speed
    const last = ms[0], prev = ms[1]
    const interp = interpret.speed(ms)
    interpTexts['Velocita'] = interp
    domainSummaries.push({
      key: 'speed',
      keyValue: last.vertical_jump_cm != null ? `${last.vertical_jump_cm} cm` : '-',
      trend: trendArrow(prev?.vertical_jump_cm, last.vertical_jump_cm),
      oneLiner: `10m: ${last.sprint_10m_s ?? '-'}s · Potenza: ${last.watts_estimated ?? '-'} W`,
    })
    sectionPages.push(
      <SectionPage key="speed"
        title="Velocita e Potenza" athleteName={athlete.name} reportDate={reportDate} center={center}
        introText={REPORT_TEXTS.speed.intro}
        metrics={[
          { label: '10m sprint', value: last.sprint_10m_s != null ? `${last.sprint_10m_s}s` : '-', delta: deltaStr(prev?.sprint_10m_s, last.sprint_10m_s), deltaPositive: deltaPos(prev?.sprint_10m_s, last.sprint_10m_s, false) },
          { label: 'Salto verticale', value: last.vertical_jump_cm != null ? `${last.vertical_jump_cm} cm` : '-', delta: deltaStr(prev?.vertical_jump_cm, last.vertical_jump_cm), deltaPositive: deltaPos(prev?.vertical_jump_cm, last.vertical_jump_cm) },
          { label: 'Potenza stimata', value: last.watts_estimated != null ? `${last.watts_estimated} W` : '-', delta: '', deltaPositive: null },
        ]}
        tableData={ms.map(m => ({ Data: fmtDate(m.date), '10m': m.sprint_10m_s != null ? `${m.sprint_10m_s}s` : '-', '30m': m.sprint_30m_s != null ? `${m.sprint_30m_s}s` : '-', 'Salto vert.': m.vertical_jump_cm != null ? `${m.vertical_jump_cm} cm` : '-' }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: '10m', key: '10m' },
          { header: '30m', key: '30m' }, { header: 'Salto vert.', key: 'Salto vert.' },
        ]}
        interpretationText={interp}
      />
    )
  }

  // ---------- Running ----------
  if (sections.includes('running') && data.running.length > 0) {
    const ms = data.running
    const last = ms[0], prev = ms[1]
    const interp = interpret.running(ms)
    interpTexts['Running'] = interp
    domainSummaries.push({
      key: 'running',
      keyValue: last.dist_10km_s != null ? fmtTime(last.dist_10km_s) : '-',
      trend: trendArrow(prev?.dist_10km_s, last.dist_10km_s, false),
      oneLiner: `5km: ${fmtTime(last.dist_5000m_s)} · Mezza: ${fmtTime(last.dist_half_s)}`,
    })
    sectionPages.push(
      <SectionPage key="running"
        title="Running" athleteName={athlete.name} reportDate={reportDate} center={center}
        introText={REPORT_TEXTS.running.intro}
        metrics={[
          { label: '5 km', value: last.dist_5000m_s != null ? fmtTime(last.dist_5000m_s) : '-', delta: deltaTimeStr(prev?.dist_5000m_s, last.dist_5000m_s), deltaPositive: deltaPos(prev?.dist_5000m_s, last.dist_5000m_s, false) },
          { label: '10 km', value: last.dist_10km_s != null ? fmtTime(last.dist_10km_s) : '-', delta: deltaTimeStr(prev?.dist_10km_s, last.dist_10km_s), deltaPositive: deltaPos(prev?.dist_10km_s, last.dist_10km_s, false) },
          { label: 'Mezza maratona', value: last.dist_half_s != null ? fmtTime(last.dist_half_s) : '-', delta: deltaTimeStr(prev?.dist_half_s, last.dist_half_s), deltaPositive: deltaPos(prev?.dist_half_s, last.dist_half_s, false) },
        ]}
        tableData={ms.map(m => ({ Data: fmtDate(m.date), '5 km': fmtTime(m.dist_5000m_s), '10 km': fmtTime(m.dist_10km_s), Mezza: fmtTime(m.dist_half_s), Maratona: fmtTime(m.dist_marathon_s) }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: '5 km', key: '5 km' },
          { header: '10 km', key: '10 km' }, { header: 'Mezza', key: 'Mezza' }, { header: 'Maratona', key: 'Maratona' },
        ]}
        interpretationText={interp}
      />
    )
  }

  // ---------- Anthropometry ----------
  if (sections.includes('anthropometry') && data.anthropometry.length > 0) {
    const ms = data.anthropometry
    const last = ms[0], prev = ms[1]
    const interp = interpret.anthropometry(ms)
    interpTexts['Antropometria'] = interp
    domainSummaries.push({
      key: 'anthropometry',
      keyValue: last.waist_cm != null ? `${last.waist_cm} cm` : '-',
      trend: trendArrow(prev?.waist_cm, last.waist_cm, false),
      oneLiner: `Fianchi ${last.hips_cm ?? '-'} cm · Braccio ${last.arm_cm ?? '-'} cm`,
    })
    sectionPages.push(
      <SectionPage key="anthropometry"
        title="Antropometria" athleteName={athlete.name} reportDate={reportDate} center={center}
        introText={REPORT_TEXTS.anthropometry.intro}
        metrics={[
          { label: 'Vita', value: last.waist_cm != null ? `${last.waist_cm} cm` : '-', delta: deltaStr(prev?.waist_cm, last.waist_cm), deltaPositive: deltaPos(prev?.waist_cm, last.waist_cm, false) },
          { label: 'Fianchi', value: last.hips_cm != null ? `${last.hips_cm} cm` : '-', delta: '', deltaPositive: null },
          { label: 'Braccio', value: last.arm_cm != null ? `${last.arm_cm} cm` : '-', delta: deltaStr(prev?.arm_cm, last.arm_cm), deltaPositive: deltaPos(prev?.arm_cm, last.arm_cm) },
        ]}
        tableData={ms.map(m => ({ Data: fmtDate(m.date), Spalle: m.shoulders_cm != null ? `${m.shoulders_cm} cm` : '-', Torace: m.chest_cm != null ? `${m.chest_cm} cm` : '-', Vita: m.waist_cm != null ? `${m.waist_cm} cm` : '-', Fianchi: m.hips_cm != null ? `${m.hips_cm} cm` : '-', Braccio: m.arm_cm != null ? `${m.arm_cm} cm` : '-', Coscia: m.thigh_cm != null ? `${m.thigh_cm} cm` : '-' }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: 'Spalle', key: 'Spalle' },
          { header: 'Torace', key: 'Torace' }, { header: 'Vita', key: 'Vita' },
          { header: 'Fianchi', key: 'Fianchi' }, { header: 'Braccio', key: 'Braccio' },
          { header: 'Coscia', key: 'Coscia' },
        ]}
        interpretationText={interp}
      />
    )
  }

  // ---------- Wellness ----------
  if (sections.includes('wellness') && data.wellness.length > 0) {
    const ms = data.wellness
    const last = ms[0], prev = ms[1]
    const interp = interpret.wellness(ms)
    interpTexts['Wellness'] = interp
    domainSummaries.push({
      key: 'wellness',
      keyValue: last.readiness_score != null ? `${last.readiness_score}/10` : '-',
      trend: trendArrow(prev?.readiness_score, last.readiness_score),
      oneLiner: `HRV ${last.hrv_ms ?? '-'} ms · Sonno ${last.sleep_quality ?? '-'}/5`,
    })
    sectionPages.push(
      <SectionPage key="wellness"
        title="Wellness" athleteName={athlete.name} reportDate={reportDate} center={center}
        introText={REPORT_TEXTS.wellness.intro}
        metrics={[
          { label: 'HRV', value: last.hrv_ms != null ? `${last.hrv_ms} ms` : '-', delta: deltaStr(prev?.hrv_ms, last.hrv_ms, 0), deltaPositive: deltaPos(prev?.hrv_ms, last.hrv_ms) },
          { label: 'Prontezza', value: last.readiness_score != null ? `${last.readiness_score}/10` : '-', delta: '', deltaPositive: null },
          { label: 'Qualita sonno', value: last.sleep_quality != null ? `${last.sleep_quality}/5` : '-', delta: '', deltaPositive: null },
        ]}
        tableData={ms.map(m => ({ Data: fmtDate(m.date), HRV: m.hrv_ms != null ? `${m.hrv_ms} ms` : '-', Prontezza: m.readiness_score != null ? `${m.readiness_score}/10` : '-', Sonno: m.sleep_quality != null ? `${m.sleep_quality}/5` : '-', RPE: m.rpe != null ? String(m.rpe) : '-' }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: 'HRV', key: 'HRV' },
          { header: 'Prontezza', key: 'Prontezza' }, { header: 'Sonno', key: 'Sonno' },
          { header: 'RPE', key: 'RPE' },
        ]}
        interpretationText={interp}
      />
    )
  }

  // ---------- StrongFirst ----------
  const sfHasData = data.strongfirst.sfg1.length > 0 || data.strongfirst.sfg2.length > 0 ||
    data.strongfirst.ss.length > 0 || data.strongfirst.etk.length > 0 || data.strongfirst.pm.length > 0
  if (sections.includes('strongfirst') && sfHasData) {
    const interp = interpret.strongfirst(data.strongfirst)
    interpTexts['StrongFirst'] = interp
    const lastSfg1 = data.strongfirst.sfg1[0]
    const lastSs = data.strongfirst.ss[0]
    domainSummaries.push({
      key: 'strongfirst',
      keyValue: lastSfg1 ? `SFG1 ${lastSfg1.overall_pass ? 'OK' : '?'}` : `SS ${lastSs?.kb_weight_kg ?? '-'} kg`,
      trend: 'stable',
      oneLiner: interp.substring(0, 55) + '...',
    })
    sectionPages.push(
      <SectionPage key="strongfirst"
        title="StrongFirst" athleteName={athlete.name} reportDate={reportDate} center={center}
        introText={REPORT_TEXTS.strongfirst.intro}
        metrics={lastSfg1 ? [
          { label: 'Kettlebell', value: `${lastSfg1.kb_weight_kg ?? '?'} kg`, delta: '', deltaPositive: null },
          { label: 'SFG1', value: lastSfg1.overall_pass ? 'SUPERATO' : 'Non superato', delta: '', deltaPositive: lastSfg1.overall_pass ? true : false },
          { label: 'Snatch', value: lastSfg1.snatch_pass ? 'OK' : '-', delta: '', deltaPositive: null },
        ] : [
          { label: 'Sessioni S&S', value: String(data.strongfirst.ss.length), delta: '', deltaPositive: null },
          { label: 'Sessioni ETK', value: String(data.strongfirst.etk.length), delta: '', deltaPositive: null },
          { label: 'Sessioni PM', value: String(data.strongfirst.pm.length), delta: '', deltaPositive: null },
        ]}
        tableData={data.strongfirst.sfg1.map(m => ({ Data: fmtDate(m.date), KB: `${m.kb_weight_kg ?? '?'} kg`, SFG1: m.overall_pass ? 'PASS' : 'FAIL', Snatch: m.snatch_pass ? 'si' : 'no', TGU: m.tgu_pass ? 'si' : 'no' }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: 'KB', key: 'KB' },
          { header: 'SFG1', key: 'SFG1' }, { header: 'Snatch', key: 'Snatch' },
          { header: 'TGU', key: 'TGU' },
        ]}
        interpretationText={interp}
      />
    )
  }

  const overallText = interpret.overall(interpTexts)

  return (
    <Document title={`Report Atletico - ${athlete.name}`} author={center?.name ?? 'BioFrame'} creator="BioFrame">
      <CoverPage athlete={athlete} sections={sections} reportDate={reportDate} center={center} />
      {sectionPages}
      <ClosingPage
        athlete={athlete}
        reportDate={reportDate}
        center={center}
        domains={domainSummaries}
        overallText={overallText}
      />
    </Document>
  )
}
