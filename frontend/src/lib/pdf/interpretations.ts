import { num, withFullComposition } from '../composition'
import { formatDay } from '../silhouette/measures'
import type {
  SomatotypeMeasurement, BodyCompositionMeasurement, StrengthMeasurement,
  EnduranceMeasurement, FlexibilityMeasurement, SpeedMeasurement,
  RunningMeasurement, AnthropometryMeasurement, WellnessMeasurement,
  StrongfirstTestSfg1, StrongfirstTestSfg2, StrongfirstSs, StrongfirstEtk, StrongfirstPm,
} from '@shared/types'

type Trend = 'miglioramento' | 'stabile' | 'peggioramento'

function trend(first: number | undefined, last: number | undefined, higherIsBetter = true): Trend {
  if (first == null || last == null) return 'stabile'
  const diff = last - first
  if (Math.abs(diff) < 0.01) return 'stabile'
  return (higherIsBetter ? diff > 0 : diff < 0) ? 'miglioramento' : 'peggioramento'
}

function delta(prev: number | undefined, curr: number | undefined, digits = 1): string {
  if (prev == null || curr == null) return ''
  const d = curr - prev
  const sign = d > 0 ? '+' : ''
  return `${sign}${d.toFixed(digits)}`
}

function formatDate(d: string): string {
  const [y, m, day] = d.split('-')
  return `${day}/${m}/${y}`
}

export const interpret = {
  somatotype(ms: SomatotypeMeasurement[]): string {
    if (ms.length === 0) return 'Nessuna misurazione disponibile.'
    const last = ms[0], first = ms[ms.length - 1]
    if (ms.length === 1) {
      return `Profilo attuale: categoria ${last.category}. Endomorfia ${last.endo}, Mesomorfia ${last.meso}, Ectomorfia ${last.ecto}.`
    }
    const mesoTrend = trend(first.meso, last.meso)
    const endoTrend = trend(first.endo, last.endo, false)
    const dMeso = delta(ms[1]?.meso, last.meso)
    const dEndo = delta(ms[1]?.endo, last.endo)
    const period = `${formatDate(first.date)} - ${formatDate(last.date)}`
    let text = `Profilo ${mesoTrend === 'miglioramento' ? 'in miglioramento' : mesoTrend === 'peggioramento' ? 'in peggioramento' : 'stabile'} nel periodo ${period}. `
    if (mesoTrend === 'miglioramento') text += `La mesomorfia e aumentata da ${first.meso} a ${last.meso} (${delta(first.meso, last.meso)}), indicando un incremento della massa muscolare. `
    if (endoTrend === 'miglioramento') text += `L'endomorfia e diminuita da ${first.endo} a ${last.endo} (${delta(first.endo, last.endo)}), segnalando una riduzione della componente grassa. `
    if (ms[1]) text += `Rispetto alla misurazione precedente: Meso ${dMeso || '='}, Endo ${dEndo || '='}.`
    text += ` Categoria attuale: ${last.category}.`
    return text
  },

  bodyComposition(ms: BodyCompositionMeasurement[]): string {
    if (ms.length === 0) return 'Nessuna misurazione disponibile.'
    const last = ms[0], first = ms[ms.length - 1]
    const bmiCat = last.bmi < 18.5 ? 'Sottopeso' : last.bmi < 25 ? 'Normopeso' : last.bmi < 30 ? 'Sovrappeso' : 'Obesita'
    if (ms.length === 1) {
      return `BMI attuale ${last.bmi.toFixed(1)} (${bmiCat}). Grasso corporeo ${last.body_fat_pct.toFixed(1)}%, massa magra ${last.lean_mass_kg.toFixed(1)} kg.`
    }
    const fatTrend = trend(first.body_fat_pct, last.body_fat_pct, false)
    const leanTrend = trend(first.lean_mass_kg, last.lean_mass_kg)
    let text = `BMI attuale ${last.bmi.toFixed(1)} (${bmiCat}). `
    text += `Grasso corporeo: ${fatTrend === 'miglioramento' ? 'diminuito' : fatTrend === 'peggioramento' ? 'aumentato' : 'stabile'} dal ${first.body_fat_pct.toFixed(1)}% al ${last.body_fat_pct.toFixed(1)}% (${delta(first.body_fat_pct, last.body_fat_pct)}%). `
    text += `Massa magra: ${leanTrend === 'miglioramento' ? 'aumentata' : leanTrend === 'peggioramento' ? 'diminuita' : 'stabile'} da ${first.lean_mass_kg.toFixed(1)} a ${last.lean_mass_kg.toFixed(1)} kg (${delta(first.lean_mass_kg, last.lean_mass_kg)} kg).`
    return text
  },

  /** `ms` contiene solo misurazioni con tutte e 4 le parti, dalla più recente. */
  composition(ms: ReturnType<typeof withFullComposition>): string {
    const last = ms[0], first = ms[ms.length - 1]
    const now = `Al ${formatDay(last.date)} il grasso stimato è ${num(last.composition.fat_pct)}% e il muscolo ${num(last.composition.muscle_kg)} kg.`
    if (ms.length === 1) return now
    const change = (name: string, d: number, up: string, down: string, unit: string) =>
      Math.abs(d) < 0.05 ? `${name} invariato` : `${name} ${d > 0 ? up : down} di ${num(Math.abs(d))} ${unit}`
    return `${now} Dal ${formatDay(first.date)}: ${change('grasso', last.composition.fat_kg - first.composition.fat_kg, 'aumentato', 'diminuito', 'kg')}, `
      + `${change('muscolo', last.composition.muscle_kg - first.composition.muscle_kg, 'aumentato', 'in calo', 'kg')}. `
      + 'Le ossa cambiano poco negli adulti: piccole differenze dipendono di solito da come si prende la misura.'
  },

  strength(ms: StrengthMeasurement[]): string {
    if (ms.length === 0) return 'Nessuna misurazione disponibile.'
    const last = ms[0], first = ms[ms.length - 1]
    const lifts = [
      { name: 'Squat', rel: last.squat_rel, firstRel: first.squat_rel },
      { name: 'Panca', rel: last.bench_rel, firstRel: first.bench_rel },
      { name: 'Stacco', rel: last.deadlift_rel, firstRel: first.deadlift_rel },
    ].filter(l => l.rel != null)
    if (lifts.length === 0) return "Dati di forza non sufficienti per l'interpretazione."
    const best = lifts.reduce((a, b) => (b.rel! > a.rel! ? b : a))
    let text = `Il punto di forza principale e ${best.name} con una forza relativa di ${best.rel!.toFixed(2)} volte il peso corporeo. `
    if (ms.length > 1) {
      const improved = lifts.filter(l => l.firstRel != null && l.rel! > l.firstRel!)
      if (improved.length > 0) text += `Miglioramento registrato in: ${improved.map(l => l.name).join(', ')}. `
    }
    const lvl = best.rel! >= 2.0 ? 'Avanzato' : best.rel! >= 1.5 ? 'Intermedio' : 'Principiante'
    text += `Livello stimato per il miglior esercizio: ${lvl}.`
    return text
  },

  endurance(ms: EnduranceMeasurement[]): string {
    if (ms.length === 0) return 'Nessuna misurazione disponibile.'
    const last = ms[0], first = ms[ms.length - 1]
    const cat = last.vo2max >= 55 ? 'Eccellente' : last.vo2max >= 45 ? 'Buona' : last.vo2max >= 35 ? 'Nella media' : last.vo2max >= 25 ? 'Sotto la media' : 'Scarsa'
    let text = `VO2max attuale: ${last.vo2max} ml/kg/min - capacita aerobica ${cat}. `
    if (ms.length > 1) {
      const t = trend(first.vo2max, last.vo2max)
      const pct = (((last.vo2max - first.vo2max) / first.vo2max) * 100).toFixed(0)
      text += `Dal ${formatDate(first.date)} ad oggi il VO2max e ${t === 'miglioramento' ? `migliorato del ${pct}%` : t === 'peggioramento' ? `peggiorato del ${Math.abs(Number(pct))}%` : 'rimasto stabile'}. `
    }
    if (last.resting_hr != null) text += `FC a riposo: ${last.resting_hr} bpm.`
    return text
  },

  flexibility(ms: FlexibilityMeasurement[]): string {
    if (ms.length === 0) return 'Nessuna misurazione disponibile.'
    const last = ms[0]
    const parts: string[] = []
    if (last.sit_reach_cm != null) parts.push(`Sit & Reach ${last.sit_reach_cm} cm`)
    if (last.deep_squat_score != null) parts.push(`Deep Squat FMS ${last.deep_squat_score}/3`)
    if (last.straight_leg_raise_deg != null) parts.push(`Straight Leg Raise ${last.straight_leg_raise_deg} gradi`)
    if (ms.length > 1 && last.sit_reach_cm != null && ms[ms.length-1].sit_reach_cm != null) {
      const t = trend(ms[ms.length-1].sit_reach_cm!, last.sit_reach_cm)
      return `Flessibilita ${t === 'miglioramento' ? 'in miglioramento' : t === 'peggioramento' ? 'in calo' : 'stabile'}. Ultima sessione: ${parts.join(', ')}.`
    }
    return `Ultima sessione: ${parts.join(', ') || 'dati parziali'}.`
  },

  speed(ms: SpeedMeasurement[]): string {
    if (ms.length === 0) return 'Nessuna misurazione disponibile.'
    const last = ms[0]
    const parts: string[] = []
    if (last.sprint_10m_s != null) parts.push(`10m: ${last.sprint_10m_s}s`)
    if (last.sprint_30m_s != null) parts.push(`30m: ${last.sprint_30m_s}s`)
    if (last.vertical_jump_cm != null) parts.push(`Salto verticale: ${last.vertical_jump_cm} cm`)
    if (last.watts_estimated != null) parts.push(`Potenza stimata: ${last.watts_estimated} W`)
    if (ms.length > 1 && last.vertical_jump_cm != null && ms[ms.length-1].vertical_jump_cm != null) {
      const t = trend(ms[ms.length-1].vertical_jump_cm!, last.vertical_jump_cm)
      return `Potenza esplosiva ${t === 'miglioramento' ? 'in miglioramento' : t === 'peggioramento' ? 'in calo' : 'stabile'}. Ultima sessione: ${parts.join(', ')}.`
    }
    return `Ultima sessione: ${parts.join(', ') || 'dati parziali'}.`
  },

  running(ms: RunningMeasurement[]): string {
    if (ms.length === 0) return 'Nessuna misurazione disponibile.'
    const last = ms[0], first = ms[ms.length - 1]
    const fmtTime = (s?: number) => {
      if (s == null) return '-'
      const h = Math.floor(s / 3600)
      const m = Math.floor((s % 3600) / 60)
      const sec = Math.round(s % 60)
      if (h > 0) return `${h}:${String(m).padStart(2,'0')}:${String(sec).padStart(2,'0')}`
      return `${m}:${String(sec).padStart(2,'0')}`
    }
    const parts: string[] = []
    if (last.dist_5000m_s != null) parts.push(`5km: ${fmtTime(last.dist_5000m_s)}`)
    if (last.dist_10km_s != null) parts.push(`10km: ${fmtTime(last.dist_10km_s)}`)
    if (last.dist_half_s != null) parts.push(`Mezza: ${fmtTime(last.dist_half_s)}`)
    if (last.dist_marathon_s != null) parts.push(`Maratona: ${fmtTime(last.dist_marathon_s)}`)
    if (ms.length > 1 && last.dist_10km_s != null && first.dist_10km_s != null) {
      const t = trend(first.dist_10km_s, last.dist_10km_s, false)
      return `Performance 10km ${t === 'miglioramento' ? 'in miglioramento' : t === 'peggioramento' ? 'in calo' : 'stabile'} (${fmtTime(first.dist_10km_s)} - ${fmtTime(last.dist_10km_s)}). ${parts.join(', ')}.`
    }
    return `Ultima sessione: ${parts.join(', ') || 'dati parziali'}.`
  },

  anthropometry(ms: AnthropometryMeasurement[]): string {
    if (ms.length === 0) return 'Nessuna misurazione disponibile.'
    const last = ms[0]
    const parts: string[] = []
    if (last.shoulders_cm != null) parts.push(`Spalle: ${last.shoulders_cm} cm`)
    if (last.chest_cm != null) parts.push(`Torace: ${last.chest_cm} cm`)
    if (last.waist_cm != null) parts.push(`Vita: ${last.waist_cm} cm`)
    if (last.hips_cm != null) parts.push(`Fianchi: ${last.hips_cm} cm`)
    if (last.arm_cm != null) parts.push(`Braccio: ${last.arm_cm} cm`)
    if (last.thigh_cm != null) parts.push(`Coscia: ${last.thigh_cm} cm`)
    if (ms.length > 1 && last.waist_cm != null && ms[ms.length-1].waist_cm != null) {
      const d = delta(ms[ms.length-1].waist_cm, last.waist_cm)
      return `Circonferenza vita: ${last.waist_cm} cm (${d || '='} rispetto alla prec.). ${parts.join(', ')}.`
    }
    return `Ultima sessione: ${parts.join(', ') || 'dati parziali'}.`
  },

  wellness(ms: WellnessMeasurement[]): string {
    if (ms.length === 0) return 'Nessuna misurazione disponibile.'
    const last = ms[0]
    const parts: string[] = []
    if (last.hrv_ms != null) parts.push(`HRV: ${last.hrv_ms} ms`)
    if (last.readiness_score != null) parts.push(`Prontezza: ${last.readiness_score}/10`)
    if (last.sleep_quality != null) parts.push(`Qualita sonno: ${last.sleep_quality}/5`)
    if (last.fatigue_score != null) parts.push(`Fatica: ${last.fatigue_score}/10`)
    if (ms.length > 1 && last.readiness_score != null && ms[ms.length-1].readiness_score != null) {
      const t = trend(ms[ms.length-1].readiness_score!, last.readiness_score)
      return `Benessere generale ${t === 'miglioramento' ? 'in miglioramento' : t === 'peggioramento' ? 'in calo' : 'stabile'}. Ultima sessione: ${parts.join(', ')}.`
    }
    return `Ultima sessione: ${parts.join(', ') || 'dati parziali'}.`
  },

  strongfirst(data: {
    sfg1: StrongfirstTestSfg1[], sfg2: StrongfirstTestSfg2[],
    ss: StrongfirstSs[], etk: StrongfirstEtk[], pm: StrongfirstPm[],
  }): string {
    const parts: string[] = []
    if (data.sfg1.length > 0) {
      const last = data.sfg1[0]
      parts.push(`SFG1: ${last.overall_pass ? 'SUPERATO' : 'non superato'} con ${last.kb_weight_kg ?? '?'} kg`)
    }
    if (data.sfg2.length > 0) {
      const last = data.sfg2[0]
      parts.push(`SFG2: ${last.overall_pass ? 'SUPERATO' : 'non superato'}`)
    }
    if (data.ss.length > 0) {
      const last = data.ss[0]
      parts.push(`S&S: ${last.kb_weight_kg ?? '?'} kg`)
    }
    if (parts.length === 0) return 'Nessuna sessione StrongFirst registrata.'
    return parts.join('. ') + '.'
  },

  overall(domainTexts: Record<string, string>): string {
    const domains = Object.keys(domainTexts)
    if (domains.length === 0) return ''
    const improving = domains.filter(d =>
      domainTexts[d].includes('miglioramento') || domainTexts[d].includes('migliorato') ||
      domainTexts[d].includes('aumentata') || domainTexts[d].includes('diminuito')
    )
    const declining = domains.filter(d =>
      domainTexts[d].includes('peggioramento') || domainTexts[d].includes('peggiorato') ||
      domainTexts[d].includes('in calo')
    )
    let text = `Report basato su ${domains.length} domini analizzati. `
    if (improving.length > 0) text += `Tendenza positiva registrata in: ${improving.join(', ')}. `
    if (declining.length > 0) text += `Aree da monitorare: ${declining.join(', ')}. `
    if (improving.length === 0 && declining.length === 0) text += 'I parametri risultano complessivamente stabili.'
    return text
  },
}
