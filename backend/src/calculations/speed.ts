function r1(n: number) { return Math.round(n * 10) / 10 }

export function calcWatts(vertical_jump_cm: number | undefined, body_weight_kg: number): number | null {
  if (vertical_jump_cm == null) return null
  const h_m = vertical_jump_cm / 100
  return r1(Math.sqrt(4.9 * body_weight_kg) * Math.sqrt(h_m) * 9.81)
}
