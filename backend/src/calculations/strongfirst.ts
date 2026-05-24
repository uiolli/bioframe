export function calcSfg1Pass(d: { snatch_reps?: number; snatch_time_s?: number }) {
  const snatch_pass = d.snatch_reps != null && d.snatch_time_s != null
    ? (d.snatch_reps >= 100 && d.snatch_time_s <= 300 ? 1 : 0)
    : null
  return { snatch_pass }
}

export function calcSfg1Overall(d: {
  snatch_pass: number | null; tgu_pass?: number;
  press_pass?: number; deadlift_pass?: number
}) {
  const all = [d.snatch_pass, d.tgu_pass, d.press_pass, d.deadlift_pass]
  const overall_pass = all.every(v => v === 1) ? 1 : 0
  return { overall_pass }
}

export function calcSfg2Overall(d: {
  snatch_pass?: number; tgu_pass?: number; press_pass?: number;
  double_press_pass?: number; double_front_squat_pass?: number;
  pistol_squat_pass?: number; double_cj_pass?: number
}) {
  const all = [
    d.snatch_pass, d.tgu_pass, d.press_pass,
    d.double_press_pass, d.double_front_squat_pass,
    d.pistol_squat_pass, d.double_cj_pass,
  ]
  const overall_pass = all.every(v => v === 1) ? 1 : 0
  return { overall_pass }
}
