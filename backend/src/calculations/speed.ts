function r1(n: number) { return Math.round(n * 10) / 10 }

/** Potenza media del salto verticale in watt, formula di Lewis: √4,9 × peso × √altezza (m) × 9,81. */
export function calcWatts(vertical_jump_cm: number | undefined, body_weight_kg: number | undefined): number | null {
  if (vertical_jump_cm == null || body_weight_kg == null) return null
  return r1(Math.sqrt(4.9) * body_weight_kg * Math.sqrt(vertical_jump_cm / 100) * 9.81)
}
