function r3(n: number) { return Math.round(n * 1000) / 1000 }

interface StrengthInput {
  body_weight_kg: number
  squat_1rm_kg?: number
  bench_1rm_kg?: number
  deadlift_1rm_kg?: number
  ohp_1rm_kg?: number
}

export function calcStrength(d: StrengthInput) {
  const rel = (v?: number) => v != null ? r3(v / d.body_weight_kg) : null
  return {
    squat_rel: rel(d.squat_1rm_kg),
    bench_rel: rel(d.bench_1rm_kg),
    deadlift_rel: rel(d.deadlift_1rm_kg),
    ohp_rel: rel(d.ohp_1rm_kg),
  }
}
