function r2(n: number) { return Math.round(n * 100) / 100 }

export function calcBodyComposition(
  height_cm: number, weight_kg: number,
  age: number | null, sex: 'M' | 'F' | null | undefined
) {
  const bmi = r2(weight_kg / (height_cm / 100) ** 2)
  const sexVal = sex === 'M' ? 1 : 0
  const ageVal = age ?? 25
  const body_fat_pct = r2(Math.max(0, 1.2 * bmi + 0.23 * ageVal - 5.4 - 10.8 * sexVal))
  const lean_mass_kg = r2(weight_kg * (1 - body_fat_pct / 100))
  return { bmi, body_fat_pct, lean_mass_kg }
}

export function ageFromBirthDate(birth_date: string): number {
  const today = new Date()
  const dob = new Date(birth_date)
  let age = today.getFullYear() - dob.getFullYear()
  const m = today.getMonth() - dob.getMonth()
  if (m < 0 || (m === 0 && today.getDate() < dob.getDate())) age--
  return age
}
