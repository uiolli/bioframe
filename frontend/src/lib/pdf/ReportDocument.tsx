import { Document } from '@react-pdf/renderer'
import type { ReactNode } from 'react'
import CoverPage from './CoverPage'
import SectionPage from './SectionPage'
import ClosingPage, { type DomainSummary } from './ClosingPage'
import SomatotypeSection from './sections/SomatotypeSection'
import SilhouettePage from './sections/SilhouettePage'
import { formatDay, resolveMeasures, toFigure } from '../silhouette/measures'
import type { DetailKey } from '../silhouette/geometry'
import CompositionSection from './sections/CompositionSection'
import { num, withFullComposition } from '../composition'
import StrengthSection from './sections/StrengthSection'
import LevelGauge from './sections/LevelGauge'
import { REPORT_TEXTS } from './reportTexts'
import { interpret, type Reading } from './interpretations'
import { changeText, fixed, time, timeChangeText, withUnit } from './pdfFormat'
import { BMI_BANDS, VO2_BANDS, bandIndex } from '../levels'
import { sectionLabel } from '../reportSections'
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

const TEST_NAMES = { cooper: 'Cooper', beep: 'Beep test', manual: 'Valore inserito' }
const passed = (v?: number | null) => v == null ? '-' : v ? 'Superato' : 'Non superato'

export default function ReportDocument({ data }: { data: ReportData }) {
  const { athlete, center, reportDate, sections } = data
  const sex = athlete.sex ?? 'M'

  const domains: DomainSummary[] = []
  const readings: [string, Reading][] = []
  const page = { athleteName: athlete.name, reportDate, center }
  const sectionPages: ReactNode[] = []

  // ---------- Somatotype ----------
  if (sections.includes('somatotype') && data.somatotype.length > 0) {
    const ms = data.somatotype
    const last = ms[0], prev = ms[1]
    const interp = interpret.somatotype(ms)
    readings.push([sectionLabel('somatotype'), interp])
    domains.push({
      key: 'somatotype',
      keyValue: last.category,
      trend: interp.trend,
      oneLiner: `Meso ${withUnit(last.meso)} · Endo ${withUnit(last.endo)} · Ecto ${withUnit(last.ecto)}`,
    })
    sectionPages.push(
      <SectionPage key="somatotype"
        title="Somatotipo" {...page}
        introText={REPORT_TEXTS.somatotype.intro}
        metrics={[
          { label: 'Endomorfia', value: withUnit(last.endo), delta: changeText(prev?.endo, last.endo, prev?.date) },
          { label: 'Mesomorfia', value: withUnit(last.meso), delta: changeText(prev?.meso, last.meso, prev?.date) },
          { label: 'Ectomorfia', value: withUnit(last.ecto), delta: changeText(prev?.ecto, last.ecto, prev?.date) },
        ]}
        tableData={ms.map(m => ({ Data: formatDay(m.date), Endo: withUnit(m.endo), Meso: withUnit(m.meso), Ecto: withUnit(m.ecto), Categoria: m.category }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: 'Endo', key: 'Endo' },
          { header: 'Meso', key: 'Meso' }, { header: 'Ecto', key: 'Ecto' },
          { header: 'Categoria', key: 'Categoria' },
        ]}
        interpretationText={interp.text}
        visual={<SomatotypeSection measurement={last} figure={toFigure(resolveMeasures(last, data.anthropometry, sex))} />}
      />
    )

    const current = ms.find(m => m.id === data.silhouette?.currentId)
    const previous = ms.find(m => m.id === data.silhouette?.previousId)
    if (data.silhouette && current && previous) {
      sectionPages.push(
        <SilhouettePage key="silhouette"
          {...page}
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
    readings.push([sectionLabel('bodyComposition'), interp])
    domains.push({
      key: 'bodyComposition',
      keyValue: `${num(c.fat_pct)}% grasso`,
      trend: interp.trend,
      oneLiner: `Muscolo ${num(c.muscle_kg)} kg · Ossa ${num(c.bone_kg)} kg (stime)`,
    })
    sectionPages.push(
      <SectionPage key="composition"
        title="Composizione corporea" {...page}
        introText={REPORT_TEXTS.composition.intro}
        metrics={[
          { label: 'Grasso corporeo', value: `${num(c.fat_pct)}%`, delta: changeText(p?.fat_pct, c.fat_pct, prev?.date) },
          { label: 'Muscolo', value: `${num(c.muscle_kg)} kg`, delta: changeText(p?.muscle_kg, c.muscle_kg, prev?.date) },
          { label: 'Ossa', value: `${num(c.bone_kg)} kg` },
        ]}
        tableData={composed.map(m => ({
          Data: formatDay(m.date), Peso: `${num(m.weight_kg)} kg`, Grasso: `${num(m.composition.fat_pct)}%`,
          Muscolo: `${num(m.composition.muscle_kg)} kg`, Ossa: `${num(m.composition.bone_kg)} kg`,
        }))}
        tableCols={['Data', 'Peso', 'Grasso', 'Muscolo', 'Ossa'].map(k => ({ header: k, key: k }))}
        interpretationText={interp.text}
        visual={<CompositionSection measurement={last} previous={prev} />}
      />
    )
  } else if (sections.includes('bodyComposition') && data.bodyComposition.length > 0) {
    const ms = data.bodyComposition
    const last = ms[0], prev = ms[1]
    const interp = interpret.bodyComposition(ms)
    readings.push([sectionLabel('bodyComposition'), interp])
    domains.push({
      key: 'bodyComposition',
      keyValue: `${fixed(last.body_fat_pct, 1)}% grasso`,
      trend: interp.trend,
      oneLiner: `BMI ${fixed(last.bmi, 1)} · Massa magra ${fixed(last.lean_mass_kg, 1)} kg`,
    })
    sectionPages.push(
      <SectionPage key="bodyComp"
        title="Composizione corporea" {...page}
        introText={REPORT_TEXTS.bodyComposition.intro}
        metrics={[
          { label: 'BMI', value: fixed(last.bmi, 1), delta: changeText(prev?.bmi, last.bmi, prev?.date) },
          { label: 'Grasso corporeo', value: `${fixed(last.body_fat_pct, 1)}%`, delta: changeText(prev?.body_fat_pct, last.body_fat_pct, prev?.date) },
          { label: 'Massa magra', value: `${fixed(last.lean_mass_kg, 1)} kg`, delta: changeText(prev?.lean_mass_kg, last.lean_mass_kg, prev?.date) },
        ]}
        tableData={ms.map(m => ({ Data: formatDay(m.date), BMI: fixed(m.bmi, 1), 'Grasso %': fixed(m.body_fat_pct, 1), 'Massa magra': `${fixed(m.lean_mass_kg, 1)} kg`, Peso: withUnit(m.weight_kg, ' kg') }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: 'BMI', key: 'BMI' },
          { header: 'Grasso %', key: 'Grasso %' }, { header: 'Massa magra', key: 'Massa magra' },
          { header: 'Peso', key: 'Peso' },
        ]}
        interpretationText={interp.text}
        visual={<LevelGauge title="Indice di massa corporea (BMI), classi OMS" value={last.bmi} bands={BMI_BANDS}
          caption={`BMI ${fixed(last.bmi, 1)}: ${BMI_BANDS[bandIndex(last.bmi, BMI_BANDS)].label}. Il BMI non distingue il muscolo dal grasso.`} />}
      />
    )
  }

  if (sections.includes('bodyComposition') && data.dexa.length > 0) {
    const last = data.dexa[0]
    sectionPages.push(
      <SectionPage key="dexa"
        title="Densità ossea (DEXA)" {...page}
        introText={REPORT_TEXTS.dexa.intro}
        metrics={[
          { label: 'Contenuto minerale', value: fixed(last.bmc_kg, 2, ' kg') },
          { label: 'Densità (g/cm²)', value: fixed(last.bmd_g_cm2, 3) },
          { label: 'Z-score', value: fixed(last.z_score, 1) },
          { label: 'T-score', value: fixed(last.t_score, 1) },
        ]}
        tableData={data.dexa.map(m => ({
          Data: formatDay(m.date), Contenuto: fixed(m.bmc_kg, 2, ' kg'), Densita: fixed(m.bmd_g_cm2, 3),
          Z: fixed(m.z_score, 1), T: fixed(m.t_score, 1), Note: m.notes ?? '',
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
    readings.push([sectionLabel('strength'), interp])
    domains.push({
      key: 'strength',
      keyValue: last.squat_rel != null ? `Squat ${fixed(last.squat_rel, 2)} volte il peso` : '-',
      trend: interp.trend,
      oneLiner: `Squat ${withUnit(last.squat_1rm_kg, ' kg')} · Stacco ${withUnit(last.deadlift_1rm_kg, ' kg')}`,
    })
    sectionPages.push(
      <SectionPage key="strength"
        title="Forza massimale" {...page}
        introText={REPORT_TEXTS.strength.intro}
        metrics={[
          { label: 'Squat 1RM', value: withUnit(last.squat_1rm_kg, ' kg'), delta: changeText(prev?.squat_1rm_kg, last.squat_1rm_kg, prev?.date) },
          { label: 'Panca 1RM', value: withUnit(last.bench_1rm_kg, ' kg'), delta: changeText(prev?.bench_1rm_kg, last.bench_1rm_kg, prev?.date) },
          { label: 'Stacco 1RM', value: withUnit(last.deadlift_1rm_kg, ' kg'), delta: changeText(prev?.deadlift_1rm_kg, last.deadlift_1rm_kg, prev?.date) },
        ]}
        tableData={ms.map(m => ({ Data: formatDay(m.date), Squat: withUnit(m.squat_1rm_kg, ' kg'), Panca: withUnit(m.bench_1rm_kg, ' kg'), Stacco: withUnit(m.deadlift_1rm_kg, ' kg'), BW: withUnit(m.body_weight_kg, ' kg') }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: 'Squat', key: 'Squat' },
          { header: 'Panca', key: 'Panca' }, { header: 'Stacco', key: 'Stacco' },
          { header: 'Peso corp.', key: 'BW' },
        ]}
        interpretationText={interp.text}
        visual={<StrengthSection measurement={last} />}
      />
    )
  }

  // ---------- Endurance ----------
  if (sections.includes('endurance') && data.endurance.length > 0) {
    const ms = data.endurance
    const last = ms[0], prev = ms[1]
    const interp = interpret.endurance(ms)
    readings.push([sectionLabel('endurance'), interp])
    domains.push({
      key: 'endurance',
      keyValue: `VO2max ${withUnit(last.vo2max)}`,
      trend: interp.trend,
      oneLiner: 'ml/kg/min',
    })
    sectionPages.push(
      <SectionPage key="endurance"
        title="Resistenza aerobica" {...page}
        introText={REPORT_TEXTS.endurance.intro}
        metrics={[
          { label: 'VO2max', value: withUnit(last.vo2max), delta: changeText(prev?.vo2max, last.vo2max, prev?.date) },
          { label: 'FC riposo', value: withUnit(last.resting_hr, ' bpm'), delta: changeText(prev?.resting_hr, last.resting_hr, prev?.date, 0) },
          { label: 'Soglia anaerobica', value: withUnit(last.anaerobic_threshold_hr, ' bpm') },
        ]}
        tableData={ms.map(m => ({ Data: formatDay(m.date), Test: TEST_NAMES[m.test_type], Valore: withUnit(m.test_value), VO2max: withUnit(m.vo2max), 'FC rip.': withUnit(m.resting_hr) }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: 'Test', key: 'Test' },
          { header: 'Valore', key: 'Valore' }, { header: 'VO2max', key: 'VO2max' },
          { header: 'FC rip.', key: 'FC rip.' },
        ]}
        interpretationText={interp.text}
        visual={<LevelGauge title="VO2max in ml/kg/min" value={last.vo2max} bands={VO2_BANDS}
          caption={`VO2max ${withUnit(last.vo2max)}: ${VO2_BANDS[bandIndex(last.vo2max, VO2_BANDS)].label}. Fasce orientative, uguali per ogni età e per uomini e donne.`} />}
      />
    )
  }

  // ---------- Flexibility ----------
  if (sections.includes('flexibility') && data.flexibility.length > 0) {
    const ms = data.flexibility
    const last = ms[0], prev = ms[1]
    const interp = interpret.flexibility(ms)
    readings.push([sectionLabel('flexibility'), interp])
    domains.push({
      key: 'flexibility',
      keyValue: `Sit & Reach ${withUnit(last.sit_reach_cm, ' cm')}`,
      trend: interp.trend,
      oneLiner: `Deep Squat ${withUnit(last.deep_squat_score, '/3')}`,
    })
    sectionPages.push(
      <SectionPage key="flexibility"
        title="Flessibilità" {...page}
        introText={REPORT_TEXTS.flexibility.intro}
        metrics={[
          { label: 'Sit & Reach', value: withUnit(last.sit_reach_cm, ' cm'), delta: changeText(prev?.sit_reach_cm, last.sit_reach_cm, prev?.date) },
          { label: 'Deep Squat FMS', value: withUnit(last.deep_squat_score, '/3') },
          { label: 'Straight Leg Raise', value: withUnit(last.straight_leg_raise_deg, ' gradi') },
        ]}
        tableData={ms.map(m => ({ Data: formatDay(m.date), 'Sit&Reach': withUnit(m.sit_reach_cm, ' cm'), 'Deep Squat': withUnit(m.deep_squat_score, '/3'), SLR: withUnit(m.straight_leg_raise_deg, ' grad.') }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: 'Sit&Reach', key: 'Sit&Reach' },
          { header: 'Deep Squat', key: 'Deep Squat' }, { header: 'SLR', key: 'SLR' },
        ]}
        interpretationText={interp.text}
      />
    )
  }

  // ---------- Speed ----------
  if (sections.includes('speed') && data.speed.length > 0) {
    const ms = data.speed
    const last = ms[0], prev = ms[1]
    const interp = interpret.speed(ms)
    readings.push([sectionLabel('speed'), interp])
    domains.push({
      key: 'speed',
      keyValue: `Salto ${withUnit(last.vertical_jump_cm, ' cm')}`,
      trend: interp.trend,
      oneLiner: `10 m: ${withUnit(last.sprint_10m_s, ' s')} · Potenza: ${withUnit(last.watts_estimated, ' W')}`,
    })
    sectionPages.push(
      <SectionPage key="speed"
        title="Velocità e potenza" {...page}
        introText={REPORT_TEXTS.speed.intro}
        metrics={[
          { label: 'Sprint 10 m', value: withUnit(last.sprint_10m_s, ' s'), delta: changeText(prev?.sprint_10m_s, last.sprint_10m_s, prev?.date, 2) },
          { label: 'Salto verticale', value: withUnit(last.vertical_jump_cm, ' cm'), delta: changeText(prev?.vertical_jump_cm, last.vertical_jump_cm, prev?.date) },
          { label: 'Potenza stimata', value: withUnit(last.watts_estimated, ' W') },
        ]}
        tableData={ms.map(m => ({ Data: formatDay(m.date), '10 m': withUnit(m.sprint_10m_s, ' s'), '30 m': withUnit(m.sprint_30m_s, ' s'), Potenza: withUnit(m.watts_estimated, ' W'), 'Salto vert.': withUnit(m.vertical_jump_cm, ' cm') }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: '10 m', key: '10 m' },
          { header: '30 m', key: '30 m' }, { header: 'Salto vert.', key: 'Salto vert.' }, { header: 'Potenza', key: 'Potenza' },
        ]}
        interpretationText={interp.text}
      />
    )
  }

  // ---------- Running ----------
  if (sections.includes('running') && data.running.length > 0) {
    const ms = data.running
    const last = ms[0], prev = ms[1]
    const interp = interpret.running(ms)
    readings.push([sectionLabel('running'), interp])
    domains.push({
      key: 'running',
      keyValue: `10 km in ${time(last.dist_10km_s)}`,
      trend: interp.trend,
      oneLiner: `5 km: ${time(last.dist_5000m_s)} · Mezza: ${time(last.dist_half_s)}`,
    })
    sectionPages.push(
      <SectionPage key="running"
        title="Corsa" {...page}
        introText={REPORT_TEXTS.running.intro}
        metrics={[
          { label: '5 km', value: time(last.dist_5000m_s), delta: timeChangeText(prev?.dist_5000m_s, last.dist_5000m_s, prev?.date) },
          { label: '10 km', value: time(last.dist_10km_s), delta: timeChangeText(prev?.dist_10km_s, last.dist_10km_s, prev?.date) },
          { label: 'Mezza maratona', value: time(last.dist_half_s), delta: timeChangeText(prev?.dist_half_s, last.dist_half_s, prev?.date) },
        ]}
        tableData={ms.map(m => ({ Data: formatDay(m.date), '5 km': time(m.dist_5000m_s), '10 km': time(m.dist_10km_s), Mezza: time(m.dist_half_s), Maratona: time(m.dist_marathon_s) }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: '5 km', key: '5 km' },
          { header: '10 km', key: '10 km' }, { header: 'Mezza', key: 'Mezza' }, { header: 'Maratona', key: 'Maratona' },
        ]}
        interpretationText={interp.text}
      />
    )
  }

  // ---------- Anthropometry ----------
  if (sections.includes('anthropometry') && data.anthropometry.length > 0) {
    const ms = data.anthropometry
    const last = ms[0], prev = ms[1]
    const interp = interpret.anthropometry(ms)
    readings.push([sectionLabel('anthropometry'), interp])
    domains.push({
      key: 'anthropometry',
      keyValue: `Vita ${withUnit(last.waist_cm, ' cm')}`,
      trend: interp.trend,
      oneLiner: `Fianchi ${withUnit(last.hips_cm, ' cm')} · Braccio ${withUnit(last.arm_cm, ' cm')}`,
    })
    sectionPages.push(
      <SectionPage key="anthropometry"
        title="Circonferenze e diametri" {...page}
        introText={REPORT_TEXTS.anthropometry.intro}
        metrics={[
          { label: 'Vita', value: withUnit(last.waist_cm, ' cm'), delta: changeText(prev?.waist_cm, last.waist_cm, prev?.date) },
          { label: 'Fianchi', value: withUnit(last.hips_cm, ' cm') },
          { label: 'Braccio', value: withUnit(last.arm_cm, ' cm'), delta: changeText(prev?.arm_cm, last.arm_cm, prev?.date) },
        ]}
        tableData={ms.map(m => ({ Data: formatDay(m.date), Spalle: withUnit(m.shoulders_cm, ' cm'), Torace: withUnit(m.chest_cm, ' cm'), Vita: withUnit(m.waist_cm, ' cm'), Fianchi: withUnit(m.hips_cm, ' cm'), Braccio: withUnit(m.arm_cm, ' cm'), Coscia: withUnit(m.thigh_cm, ' cm'), Polpaccio: withUnit(m.calf_cm, ' cm') }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: 'Spalle', key: 'Spalle' },
          { header: 'Torace', key: 'Torace' }, { header: 'Vita', key: 'Vita' },
          { header: 'Fianchi', key: 'Fianchi' }, { header: 'Braccio', key: 'Braccio' },
          { header: 'Coscia', key: 'Coscia' }, { header: 'Polpaccio', key: 'Polpaccio' },
        ]}
        interpretationText={interp.text}
      />
    )
  }

  // ---------- Wellness ----------
  if (sections.includes('wellness') && data.wellness.length > 0) {
    const ms = data.wellness
    const last = ms[0], prev = ms[1]
    const interp = interpret.wellness(ms)
    readings.push([sectionLabel('wellness'), interp])
    domains.push({
      key: 'wellness',
      keyValue: `Prontezza ${withUnit(last.readiness_score, '/10')}`,
      trend: interp.trend,
      oneLiner: `Variabilità cardiaca ${withUnit(last.hrv_ms, ' ms')} · Sonno ${withUnit(last.sleep_quality, '/5')}`,
    })
    sectionPages.push(
      <SectionPage key="wellness"
        title="Benessere" {...page}
        introText={REPORT_TEXTS.wellness.intro}
        metrics={[
          { label: 'Variabilità cardiaca', value: withUnit(last.hrv_ms, ' ms'), delta: changeText(prev?.hrv_ms, last.hrv_ms, prev?.date, 0) },
          { label: 'Prontezza', value: withUnit(last.readiness_score, '/10') },
          { label: 'Qualità del sonno', value: withUnit(last.sleep_quality, '/5') },
        ]}
        tableData={ms.map(m => ({ Data: formatDay(m.date), HRV: withUnit(m.hrv_ms, ' ms'), Prontezza: withUnit(m.readiness_score, '/10'), Sonno: withUnit(m.sleep_quality, '/5'), RPE: withUnit(m.rpe) }))}
        tableCols={[
          { header: 'Data', key: 'Data' }, { header: 'HRV', key: 'HRV' },
          { header: 'Prontezza', key: 'Prontezza' }, { header: 'Sonno', key: 'Sonno' },
          { header: 'RPE', key: 'RPE' },
        ]}
        interpretationText={interp.text}
      />
    )
  }

  // ---------- StrongFirst ----------
  const { sfg1, sfg2, ss, etk, pm } = data.strongfirst
  // Test e sessioni in un'unica cronologia
  const kettlebell = [
    ...sfg1.map(m => ({ ...m, name: 'Test SFG1', result: passed(m.overall_pass) })),
    ...sfg2.map(m => ({ ...m, name: 'Test SFG2', result: passed(m.overall_pass) })),
    ...ss.map(m => ({ ...m, name: 'Simple & Sinister', result: m.time_total_s ? `in ${time(m.time_total_s)}` : '-' })),
    ...etk.map(m => ({ ...m, name: 'Enter the Kettlebell', result: '-' })),
    ...pm.map(m => ({ ...m, name: 'Program Minimum', result: '-' })),
  ].sort((a, b) => b.date.localeCompare(a.date))
  if (sections.includes('strongfirst') && kettlebell.length > 0) {
    const interp = interpret.strongfirst(data.strongfirst)
    const last = kettlebell[0], test = sfg1[0]
    readings.push([sectionLabel('strongfirst'), interp])
    domains.push({
      key: 'strongfirst',
      keyValue: test ? `SFG1: ${passed(test.overall_pass).toLowerCase()}` : last.name,
      trend: interp.trend,
      oneLiner: `${last.name} con ${withUnit(last.kb_weight_kg, ' kg')}, ${formatDay(last.date)}`,
    })
    sectionPages.push(
      <SectionPage key="strongfirst"
        title="StrongFirst" {...page}
        introText={REPORT_TEXTS.strongfirst.intro}
        metrics={test ? [
          { label: 'Kettlebell', value: withUnit(test.kb_weight_kg, ' kg') },
          { label: 'Test SFG1', value: passed(test.overall_pass) },
          { label: 'Snatch', value: passed(test.snatch_pass) },
        ] : [
          { label: 'Test SFG2', value: String(sfg2.length) },
          { label: 'Sessioni Simple & Sinister', value: String(ss.length) },
          { label: 'Sessioni ETK', value: String(etk.length) },
          { label: 'Sessioni Program Minimum', value: String(pm.length) },
        ]}
        tableData={kettlebell.map(m => ({ Data: formatDay(m.date), Prova: m.name, Kettlebell: withUnit(m.kb_weight_kg, ' kg'), Esito: m.result }))}
        tableCols={['Data', 'Prova', 'Kettlebell', 'Esito'].map(k => ({ header: k, key: k }))}
        interpretationText={interp.text}
      />
    )
  }

  return (
    <Document title={`Report Atletico - ${athlete.name}`} author={center?.name ?? 'BioFrame'} creator="BioFrame">
      <CoverPage athlete={athlete} sections={sections} reportDate={reportDate} center={center} />
      {sectionPages}
      <ClosingPage
        athlete={athlete}
        reportDate={reportDate}
        center={center}
        domains={domains}
        overallText={interpret.overall(readings)}
      />
    </Document>
  )
}
