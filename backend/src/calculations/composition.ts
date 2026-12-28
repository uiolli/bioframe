import type { Composition, CompositionGap } from '../../../shared/types'

interface CompositionInput {
  height_cm: number; weight_kg: number
  triceps_mm: number; subscapular_mm: number; suprailiac_mm: number; calf_mm: number
  femur_cm: number
  wrist_cm?: number | null; abdominal_mm?: number | null; thigh_mm?: number | null
}

function r2(n: number) { return Math.round(n * 100) / 100 }

/** Quota fissa del peso per organi, pelle e sangue (Würch). */
const RESIDUAL = { M: 0.241, F: 0.209 }

/**
 * Composizione in 4 parti: grasso (Yuhasz, 6 pliche), ossa (Rocha), residuo (Würch),
 * muscolo per differenza. Se manca un dato non stima nulla e restituisce l'elenco dei mancanti.
 */
export function calcComposition(
  d: CompositionInput, sex: 'M' | 'F' | null | undefined,
): { composition: Composition | null; missing: CompositionGap[] } {
  const missing: CompositionGap[] = []
  if (!sex) missing.push('sex')
  for (const k of ['wrist_cm', 'abdominal_mm', 'thigh_mm'] as const) if (d[k] == null) missing.push(k)
  if (!sex || missing.length > 0) return { composition: null, missing }

  const sum6 = d.triceps_mm + d.subscapular_mm + d.suprailiac_mm + d.calf_mm + d.abdominal_mm! + d.thigh_mm!
  const fatPct = sex === 'M' ? 0.1051 * sum6 + 2.585 : 0.1548 * sum6 + 3.580
  const fat = d.weight_kg * fatPct / 100
  const bone = 3.02 * ((d.height_cm / 100) ** 2 * (d.wrist_cm! / 100) * (d.femur_cm / 100) * 400) ** 0.712
  const residual = d.weight_kg * RESIDUAL[sex]
  const muscle = d.weight_kg - fat - bone - residual
  return {
    composition: {
      fat_pct: r2(fatPct), fat_kg: r2(fat), bone_kg: r2(bone), residual_kg: r2(residual),
      muscle_kg: muscle > 0 ? r2(muscle) : null,
    },
    missing,
  }
}
