interface SomatoInput {
  height_cm: number; weight_kg: number
  triceps_mm: number; subscapular_mm: number; suprailiac_mm: number; calf_mm: number
  humerus_cm: number; femur_cm: number; arm_circ_cm: number; calf_circ_cm: number
}

function r1(n: number): number { return Math.round(n * 10) / 10 }

export function calcSomatotype(d: SomatoInput) {
  const X = (d.triceps_mm + d.subscapular_mm + d.suprailiac_mm) * (170.18 / d.height_cm)
  const endo = r1(-0.7182 + 0.1451 * X - 0.00068 * X ** 2 + 0.0000014 * X ** 3)

  const armCorr = d.arm_circ_cm - d.triceps_mm / 10
  const calfCorr = d.calf_circ_cm - d.calf_mm / 10
  const meso = r1(
    (0.858 * d.humerus_cm + 0.601 * d.femur_cm + 0.188 * armCorr + 0.161 * calfCorr)
    - 0.131 * d.height_cm + 4.50
  )

  const ipp = d.weight_kg / (d.height_cm / 100) ** 3
  const ecto = ipp >= 40.75 ? r1(0.732 * ipp - 28.58)
    : ipp > 38.25 ? r1(0.463 * ipp - 17.63)
    : 0.1

  return { endo, meso, ecto, category: classifySomatotype(endo, meso, ecto) }
}

export function classifySomatotype(endo: number, meso: number, ecto: number): string {
  const spread = Math.max(endo, meso, ecto) - Math.min(endo, meso, ecto)
  if (spread <= 1) return 'BILANCIATO'

  if (endo > meso && endo > ecto) {
    if (Math.abs(endo - meso) < 1) return 'ENDO-MESOMORFO'
    if (Math.abs(endo - ecto) < 1) return 'ENDO-ECTOMORFO'
    return 'ENDOMORFO'
  }
  if (meso > endo && meso > ecto) {
    if (Math.abs(meso - endo) < 1) return 'MESO-ENDOMORFO'
    if (Math.abs(meso - ecto) < 1) return 'MESO-ECTOMORFO'
    return 'MESOMORFO'
  }
  if (Math.abs(ecto - endo) < 1) return 'ECTO-ENDOMORFO'
  if (Math.abs(ecto - meso) < 1) return 'ECTO-MESOMORFO'
  return 'ECTOMORFO'
}
