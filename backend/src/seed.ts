/**
 * Seed script — popola il DB con 5 atleti e serie storiche realistiche.
 * Uso: cd backend && npm run seed            (solo su un DB senza atleti)
 *      cd backend && npm run seed -- --force (ELIMINA tutti gli atleti esistenti)
 */
import type Database from 'better-sqlite3'
import { calcBodyComposition, ageFromBirthDate } from './calculations/body-composition'
import { calcSomatotype } from './calculations/somatotype'
import { calcStrength } from './calculations/strength'
import { calcVo2max } from './calculations/endurance'
import { calcSfg1Pass, calcSfg1Overall, calcSfg2Overall } from './calculations/strongfirst'

// ─── helpers ──────────────────────────────────────────────────────────────────

function seq(start: string, n: number, step = 28): string[] {
  const d = new Date(start)
  const r: string[] = []
  for (let i = 0; i < n; i++) {
    r.push(d.toISOString().split('T')[0])
    d.setDate(d.getDate() + step)
  }
  return r
}

function dateAdd(start: string, days: number): string {
  const d = new Date(start)
  d.setDate(d.getDate() + days)
  return d.toISOString().split('T')[0]
}

// Linear trend from a → b over n steps with optional ± jitter
function tv(a: number, b: number, i: number, n: number, j = 0): number {
  const t = n <= 1 ? 1 : i / (n - 1)
  const v = a + (b - a) * t + (Math.random() - 0.5) * 2 * j
  return Math.round(v * 10) / 10
}

function r1(v: number): number { return Math.round(v * 10) / 10 }
function ri(v: number): number { return Math.round(v) }
function clamp(v: number, lo: number, hi: number): number { return Math.max(lo, Math.min(hi, v)) }

// ─── wipe & recreate ───────────────────────────────────────────────────────────

export function seedDemo(db: Database.Database, { force = false } = {}): void {
  db.transaction(() => {
    const { n } = db.prepare('SELECT COUNT(*) AS n FROM athletes').get() as { n: number }
    if (n > 0 && !force) {
      throw new Error(`Il database contiene già ${n} atleti. Usa --force per eliminarli e ricreare i dati demo.`)
    }
    db.exec('DELETE FROM athletes')
    insertDemoData(db)
  })()
}

function insertDemoData(db: Database.Database): void {

// ─── athletes ─────────────────────────────────────────────────────────────────

const insAth = db.prepare('INSERT INTO athletes (name,birth_date,sex,sport) VALUES (?,?,?,?)')
function mkAthlete(name: string, birth: string, sex: 'M'|'F', sport: string): number {
  return Number(insAth.run(name, birth, sex, sport).lastInsertRowid)
}

const START = '2025-05-01'

// ═══════════════════════════════════════════════════════════════════════════════
// 1 · MARCO ROSSI — M, 1998-03-15, Powerlifting
//     Profilo: endo-mesomorfo, in fase di cut 94→88 kg
// ═══════════════════════════════════════════════════════════════════════════════
{
  const id = mkAthlete('Marco Rossi', '1998-03-15', 'M', 'Powerlifting')
  const age = ageFromBirthDate('1998-03-15')
  const H = 178

  // Body composition — mensile
  const bc = db.prepare('INSERT INTO body_composition_measurements (athlete_id,date,height_cm,weight_kg,bmi,body_fat_pct,lean_mass_kg) VALUES (?,?,?,?,?,?,?)')
  seq(START, 12, 30).forEach((d, i) => {
    const w = tv(94, 88, i, 12, 0.3)
    const c = calcBodyComposition(H, w, age, 'M')
    bc.run(id, d, H, w, c.bmi, c.body_fat_pct, c.lean_mass_kg)
  })

  // Forza — ogni 5 settimane
  const st = db.prepare('INSERT INTO strength_measurements (athlete_id,date,body_weight_kg,squat_1rm_kg,bench_1rm_kg,deadlift_1rm_kg,ohp_1rm_kg,squat_rel,bench_rel,deadlift_rel,ohp_rel) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
  seq(START, 10, 35).forEach((d, i) => {
    const bw = tv(94, 88, i, 10, 0.4)
    const sq = tv(185, 215, i, 10, 2), be = tv(132, 152, i, 10, 2)
    const dl = tv(215, 245, i, 10, 2), oh = tv(92, 107, i, 10, 1.5)
    const r = calcStrength({ body_weight_kg: bw, squat_1rm_kg: sq, bench_1rm_kg: be, deadlift_1rm_kg: dl, ohp_1rm_kg: oh })
    st.run(id, d, bw, sq, be, dl, oh, r.squat_rel, r.bench_rel, r.deadlift_rel, r.ohp_rel)
  })

  // Somatotipo
  const sm = db.prepare('INSERT INTO somatotype_measurements (athlete_id,date,height_cm,weight_kg,triceps_mm,subscapular_mm,suprailiac_mm,calf_mm,humerus_cm,femur_cm,arm_circ_cm,calf_circ_cm,wrist_cm,abdominal_mm,thigh_mm,endo,meso,ecto,category) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    const w = tv(94, 88, i, 8, 0.4)
    const tr = tv(12, 9, i, 8, 0.3), su = tv(15, 12, i, 8, 0.3)
    const sp = tv(13, 10, i, 8, 0.3), ca = tv(14, 11, i, 8, 0.3)
    const ac = tv(39, 40.5, i, 8, 0.2)
    const r = calcSomatotype({ height_cm: H, weight_kg: w, triceps_mm: tr, subscapular_mm: su, suprailiac_mm: sp, calf_mm: ca, humerus_cm: 7.5, femur_cm: 10.2, arm_circ_cm: ac, calf_circ_cm: 40 })
    sm.run(id, d, H, w, tr, su, sp, ca, 7.5, 10.2, ac, 40, 5.8, r1(0.36 * (tr + su + sp + ca)), r1(0.31 * (tr + su + sp + ca)), r.endo, r.meso, r.ecto, r.category)
  })

  // Endurance (cooper, limitata)
  const en = db.prepare('INSERT INTO endurance_measurements (athlete_id,date,test_type,test_value,vo2max,resting_hr) VALUES (?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    const dist = tv(2400, 2720, i, 8, 35)
    en.run(id, d, 'cooper', dist, calcVo2max('cooper', dist), tv(63, 58, i, 8, 2))
  })

  // Flessibilità
  const fl = db.prepare('INSERT INTO flexibility_measurements (athlete_id,date,sit_reach_cm,straight_leg_raise_deg,back_scratch_cm,thomas_test_score,lunge_test_cm,deep_squat_score) VALUES (?,?,?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    fl.run(id, d, tv(18, 24, i, 8, 1), ri(tv(62, 70, i, 8, 1)), tv(-12, -7, i, 8, 0.5), clamp(ri(tv(1, 2, i, 8)), 0, 3), tv(7, 9, i, 8, 0.3), clamp(ri(tv(1, 2, i, 8)), 0, 3))
  })

  // Velocità
  const sp = db.prepare('INSERT INTO speed_measurements (athlete_id,date,sprint_10m_s,sprint_30m_s,vertical_jump_cm) VALUES (?,?,?,?,?)')
  seq(START, 7, 52).forEach((d, i) => {
    sp.run(id, d, tv(1.83, 1.77, i, 7, 0.02), tv(4.32, 4.10, i, 7, 0.04), tv(41, 46, i, 7, 1))
  })

  // Antropometria
  const an = db.prepare('INSERT INTO anthropometry_measurements (athlete_id,date,shoulders_cm,chest_cm,waist_cm,hips_cm,arm_cm,thigh_cm) VALUES (?,?,?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    an.run(id, d, tv(126, 128, i, 8, 0.3), tv(110, 107, i, 8, 0.4), tv(95, 87, i, 8, 0.6), tv(108, 103, i, 8, 0.5), tv(39.5, 40.5, i, 8, 0.3), tv(63, 60, i, 8, 0.5))
  })

  // Wellness
  const we = db.prepare('INSERT INTO wellness_measurements (athlete_id,date,hrv_ms,sleep_quality,rpe,fatigue_score,readiness_score) VALUES (?,?,?,?,?,?,?)')
  seq(START, 18, 21).forEach((d, i) => {
    we.run(id, d, tv(44, 59, i, 18, 4), clamp(ri(tv(3, 4, i, 18, 0.4)), 1, 5), clamp(ri(tv(8, 6, i, 18, 1)), 1, 10), clamp(ri(tv(7, 5, i, 18, 1)), 1, 10), clamp(ri(tv(4, 7, i, 18, 1)), 1, 10))
  })

  // Running
  const ru = db.prepare('INSERT INTO running_measurements (athlete_id,date,fc_max,fc_rest,dist_5000m_s,dist_10km_s) VALUES (?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    ru.run(id, d, 188, tv(63, 58, i, 8, 2), tv(1540, 1460, i, 8, 15), tv(3280, 3100, i, 8, 30))
  })

  // StrongFirst PM
  const pm = db.prepare('INSERT INTO strongfirst_pm (athlete_id,date,kb_weight_kg,swing_sets,swing_reps_per_set,tgu_reps_per_side) VALUES (?,?,?,?,?,?)')
  seq(START, 10, 36).forEach((d, i) => {
    pm.run(id, d, i < 4 ? 32 : i < 8 ? 40 : 48, 5, 10, i < 5 ? 3 : 5)
  })

  // SFG1 — 3 tentativi
  const sfg1 = db.prepare('INSERT INTO strongfirst_test_sfg1 (athlete_id,date,kb_weight_kg,body_weight_kg,snatch_reps,snatch_time_s,snatch_pass,tgu_pass,press_pass,deadlift_pass,overall_pass) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
  ;[
    { d: dateAdd(START, 70),  kb: 32, bw: 92, reps: 85,  time: 318, tgu: 0, pr: 1, dl: 1 },
    { d: dateAdd(START, 200), kb: 32, bw: 90, reps: 97,  time: 305, tgu: 1, pr: 1, dl: 1 },
    { d: dateAdd(START, 340), kb: 32, bw: 88, reps: 103, time: 293, tgu: 1, pr: 1, dl: 1 },
  ].forEach(x => {
    const { snatch_pass } = calcSfg1Pass({ snatch_reps: x.reps, snatch_time_s: x.time })
    const { overall_pass } = calcSfg1Overall({ snatch_pass, tgu_pass: x.tgu, press_pass: x.pr, deadlift_pass: x.dl })
    sfg1.run(id, x.d, x.kb, x.bw, x.reps, x.time, snatch_pass, x.tgu, x.pr, x.dl, overall_pass)
  })

  console.log('✓ Marco Rossi')
}

// ═══════════════════════════════════════════════════════════════════════════════
// 2 · SOFIA BIANCHI — F, 2001-06-20, Atletica / Corsa
//     Profilo: ecto-meso, peso stabile, VO2max in crescita
// ═══════════════════════════════════════════════════════════════════════════════
{
  const id = mkAthlete('Sofia Bianchi', '2001-06-20', 'F', 'Atletica Leggera')
  const age = ageFromBirthDate('2001-06-20')
  const H = 164

  const bc = db.prepare('INSERT INTO body_composition_measurements (athlete_id,date,height_cm,weight_kg,bmi,body_fat_pct,lean_mass_kg) VALUES (?,?,?,?,?,?,?)')
  seq(START, 12, 30).forEach((d, i) => {
    const w = tv(56.5, 54.0, i, 12, 0.3)
    const c = calcBodyComposition(H, w, age, 'F')
    bc.run(id, d, H, w, c.bmi, c.body_fat_pct, c.lean_mass_kg)
  })

  const st = db.prepare('INSERT INTO strength_measurements (athlete_id,date,body_weight_kg,squat_1rm_kg,bench_1rm_kg,deadlift_1rm_kg,ohp_1rm_kg,squat_rel,bench_rel,deadlift_rel,ohp_rel) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
  seq(START, 10, 35).forEach((d, i) => {
    const bw = tv(56.5, 54, i, 10, 0.3)
    const sq = tv(70, 82, i, 10, 1.5), be = tv(42, 50, i, 10, 1.5)
    const dl = tv(85, 100, i, 10, 1.5), oh = tv(32, 40, i, 10, 1)
    const r = calcStrength({ body_weight_kg: bw, squat_1rm_kg: sq, bench_1rm_kg: be, deadlift_1rm_kg: dl, ohp_1rm_kg: oh })
    st.run(id, d, bw, sq, be, dl, oh, r.squat_rel, r.bench_rel, r.deadlift_rel, r.ohp_rel)
  })

  const sm = db.prepare('INSERT INTO somatotype_measurements (athlete_id,date,height_cm,weight_kg,triceps_mm,subscapular_mm,suprailiac_mm,calf_mm,humerus_cm,femur_cm,arm_circ_cm,calf_circ_cm,wrist_cm,abdominal_mm,thigh_mm,endo,meso,ecto,category) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    const w = tv(56.5, 54, i, 8, 0.3)
    const tr = tv(11, 9, i, 8, 0.3), su = tv(9, 7, i, 8, 0.2)
    const sp = tv(8, 7, i, 8, 0.2), ca = tv(9, 7, i, 8, 0.2)
    const ac = tv(25.5, 26, i, 8, 0.2)
    const r = calcSomatotype({ height_cm: H, weight_kg: w, triceps_mm: tr, subscapular_mm: su, suprailiac_mm: sp, calf_mm: ca, humerus_cm: 5.8, femur_cm: 8.2, arm_circ_cm: ac, calf_circ_cm: 34 })
    sm.run(id, d, H, w, tr, su, sp, ca, 5.8, 8.2, ac, 34, 4.5, r1(0.36 * (tr + su + sp + ca)), r1(0.31 * (tr + su + sp + ca)), r.endo, r.meso, r.ecto, r.category)
  })

  const en = db.prepare('INSERT INTO endurance_measurements (athlete_id,date,test_type,test_value,vo2max,resting_hr) VALUES (?,?,?,?,?,?)')
  seq(START, 10, 37).forEach((d, i) => {
    const dist = tv(3100, 3580, i, 10, 30)
    en.run(id, d, 'cooper', dist, calcVo2max('cooper', dist), tv(52, 46, i, 10, 2))
  })

  const fl = db.prepare('INSERT INTO flexibility_measurements (athlete_id,date,sit_reach_cm,straight_leg_raise_deg,back_scratch_cm,thomas_test_score,lunge_test_cm,deep_squat_score) VALUES (?,?,?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    fl.run(id, d, tv(38, 44, i, 8, 1), ri(tv(92, 98, i, 8, 1)), tv(4, 7, i, 8, 0.5), clamp(ri(tv(3, 3, i, 8)), 0, 3), tv(13, 15, i, 8, 0.3), clamp(ri(tv(3, 3, i, 8)), 0, 3))
  })

  const spd = db.prepare('INSERT INTO speed_measurements (athlete_id,date,sprint_10m_s,sprint_30m_s,sprint_60m_s,vertical_jump_cm) VALUES (?,?,?,?,?,?)')
  seq(START, 7, 52).forEach((d, i) => {
    spd.run(id, d, tv(1.75, 1.70, i, 7, 0.02), tv(4.05, 3.90, i, 7, 0.04), tv(8.45, 8.15, i, 7, 0.06), tv(36, 40, i, 7, 1))
  })

  const an = db.prepare('INSERT INTO anthropometry_measurements (athlete_id,date,shoulders_cm,chest_cm,waist_cm,hips_cm,arm_cm,thigh_cm) VALUES (?,?,?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    an.run(id, d, tv(96, 96.5, i, 8, 0.3), tv(83, 82, i, 8, 0.4), tv(66, 63, i, 8, 0.4), tv(90, 88, i, 8, 0.4), tv(26, 26.5, i, 8, 0.2), tv(52, 51, i, 8, 0.4))
  })

  const we = db.prepare('INSERT INTO wellness_measurements (athlete_id,date,hrv_ms,sleep_quality,rpe,fatigue_score,readiness_score) VALUES (?,?,?,?,?,?,?)')
  seq(START, 18, 21).forEach((d, i) => {
    we.run(id, d, tv(62, 75, i, 18, 5), clamp(ri(tv(4, 5, i, 18, 0.4)), 1, 5), clamp(ri(tv(6, 7, i, 18, 1)), 1, 10), clamp(ri(tv(5, 4, i, 18, 1)), 1, 10), clamp(ri(tv(6, 8, i, 18, 1)), 1, 10))
  })

  const ru = db.prepare('INSERT INTO running_measurements (athlete_id,date,fc_max,fc_rest,dist_5000m_s,dist_10km_s,dist_half_s) VALUES (?,?,?,?,?,?,?)')
  seq(START, 10, 37).forEach((d, i) => {
    ru.run(id, d, 196, tv(52, 46, i, 10, 2), tv(1340, 1250, i, 10, 12), tv(2830, 2620, i, 10, 25), tv(6200, 5750, i, 10, 50))
  })

  // S&S — Simple standard in progress (16→20kg)
  const ss = db.prepare('INSERT INTO strongfirst_ss (athlete_id,date,kb_weight_kg,swings_sets,swings_reps_per_set,tgu_reps_per_side,time_total_s) VALUES (?,?,?,?,?,?,?)')
  seq(START, 12, 31).forEach((d, i) => {
    const kb = i < 4 ? 12 : i < 8 ? 16 : 20
    const t = Math.round(tv(720, 570, i, 12, 20))
    ss.run(id, d, kb, 10, 10, 5, t)
  })

  console.log('✓ Sofia Bianchi')
}

// ═══════════════════════════════════════════════════════════════════════════════
// 3 · LUCA FERRARI — M, 1989-11-08, StrongFirst / CrossFit
//     Profilo: mesomorfo classico, SFG1 passato, punta SFG2
// ═══════════════════════════════════════════════════════════════════════════════
{
  const id = mkAthlete('Luca Ferrari', '1989-11-08', 'M', 'StrongFirst / CrossFit')
  const age = ageFromBirthDate('1989-11-08')
  const H = 182

  const bc = db.prepare('INSERT INTO body_composition_measurements (athlete_id,date,height_cm,weight_kg,bmi,body_fat_pct,lean_mass_kg) VALUES (?,?,?,?,?,?,?)')
  seq(START, 12, 30).forEach((d, i) => {
    const w = tv(82, 85, i, 12, 0.3)
    const c = calcBodyComposition(H, w, age, 'M')
    bc.run(id, d, H, w, c.bmi, c.body_fat_pct, c.lean_mass_kg)
  })

  const st = db.prepare('INSERT INTO strength_measurements (athlete_id,date,body_weight_kg,squat_1rm_kg,bench_1rm_kg,deadlift_1rm_kg,ohp_1rm_kg,squat_rel,bench_rel,deadlift_rel,ohp_rel) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
  seq(START, 10, 35).forEach((d, i) => {
    const bw = tv(82, 85, i, 10, 0.3)
    const sq = tv(130, 148, i, 10, 2), be = tv(100, 115, i, 10, 2)
    const dl = tv(165, 185, i, 10, 2), oh = tv(75, 88, i, 10, 1.5)
    const r = calcStrength({ body_weight_kg: bw, squat_1rm_kg: sq, bench_1rm_kg: be, deadlift_1rm_kg: dl, ohp_1rm_kg: oh })
    st.run(id, d, bw, sq, be, dl, oh, r.squat_rel, r.bench_rel, r.deadlift_rel, r.ohp_rel)
  })

  const sm = db.prepare('INSERT INTO somatotype_measurements (athlete_id,date,height_cm,weight_kg,triceps_mm,subscapular_mm,suprailiac_mm,calf_mm,humerus_cm,femur_cm,arm_circ_cm,calf_circ_cm,wrist_cm,abdominal_mm,thigh_mm,endo,meso,ecto,category) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    const w = tv(82, 85, i, 8, 0.3)
    const tr = tv(9, 8, i, 8, 0.2), su = tv(11, 10, i, 8, 0.2)
    const sp = tv(9, 8, i, 8, 0.2), ca = tv(9, 8, i, 8, 0.2)
    const ac = tv(36, 37.5, i, 8, 0.2)
    const r = calcSomatotype({ height_cm: H, weight_kg: w, triceps_mm: tr, subscapular_mm: su, suprailiac_mm: sp, calf_mm: ca, humerus_cm: 7.2, femur_cm: 9.8, arm_circ_cm: ac, calf_circ_cm: 38 })
    sm.run(id, d, H, w, tr, su, sp, ca, 7.2, 9.8, ac, 38, 5.6, r1(0.36 * (tr + su + sp + ca)), r1(0.31 * (tr + su + sp + ca)), r.endo, r.meso, r.ecto, r.category)
  })

  const en = db.prepare('INSERT INTO endurance_measurements (athlete_id,date,test_type,test_value,vo2max,resting_hr) VALUES (?,?,?,?,?,?)')
  seq(START, 9, 40).forEach((d, i) => {
    const dist = tv(2900, 3200, i, 9, 35)
    en.run(id, d, 'cooper', dist, calcVo2max('cooper', dist), tv(54, 50, i, 9, 2))
  })

  const fl = db.prepare('INSERT INTO flexibility_measurements (athlete_id,date,sit_reach_cm,straight_leg_raise_deg,back_scratch_cm,thomas_test_score,lunge_test_cm,deep_squat_score) VALUES (?,?,?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    fl.run(id, d, tv(28, 33, i, 8, 1), ri(tv(76, 83, i, 8, 1)), tv(-3, 1, i, 8, 0.5), clamp(ri(tv(2, 3, i, 8)), 0, 3), tv(11, 13, i, 8, 0.3), clamp(ri(tv(2, 3, i, 8)), 0, 3))
  })

  const spd = db.prepare('INSERT INTO speed_measurements (athlete_id,date,sprint_10m_s,sprint_30m_s,vertical_jump_cm) VALUES (?,?,?,?,?)')
  seq(START, 7, 52).forEach((d, i) => {
    spd.run(id, d, tv(1.74, 1.70, i, 7, 0.02), tv(4.10, 3.95, i, 7, 0.04), tv(50, 54, i, 7, 1))
  })

  const an = db.prepare('INSERT INTO anthropometry_measurements (athlete_id,date,shoulders_cm,chest_cm,waist_cm,hips_cm,arm_cm,thigh_cm) VALUES (?,?,?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    an.run(id, d, tv(118, 120.5, i, 8, 0.3), tv(102, 104, i, 8, 0.4), tv(83, 84, i, 8, 0.4), tv(97, 98, i, 8, 0.3), tv(36, 37.5, i, 8, 0.2), tv(58, 59.5, i, 8, 0.4))
  })

  const we = db.prepare('INSERT INTO wellness_measurements (athlete_id,date,hrv_ms,sleep_quality,rpe,fatigue_score,readiness_score) VALUES (?,?,?,?,?,?,?)')
  seq(START, 18, 21).forEach((d, i) => {
    we.run(id, d, tv(55, 68, i, 18, 5), clamp(ri(tv(4, 5, i, 18, 0.3)), 1, 5), clamp(ri(tv(7, 6, i, 18, 1)), 1, 10), clamp(ri(tv(6, 5, i, 18, 1)), 1, 10), clamp(ri(tv(5, 7, i, 18, 1)), 1, 10))
  })

  const ru = db.prepare('INSERT INTO running_measurements (athlete_id,date,fc_max,fc_rest,dist_5000m_s,dist_10km_s) VALUES (?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    ru.run(id, d, 186, tv(54, 50, i, 8, 2), tv(1390, 1320, i, 8, 15), tv(2950, 2780, i, 8, 30))
  })

  // S&S — Sinister standard in progress (32→40kg)
  const ss = db.prepare('INSERT INTO strongfirst_ss (athlete_id,date,kb_weight_kg,swings_sets,swings_reps_per_set,tgu_reps_per_side,time_total_s) VALUES (?,?,?,?,?,?,?)')
  seq(START, 12, 31).forEach((d, i) => {
    const kb = i < 3 ? 32 : i < 7 ? 40 : 48
    const t = Math.round(tv(650, 540, i, 12, 20))
    ss.run(id, d, kb, 10, 10, 5, t)
  })

  // ETK
  const etk = db.prepare('INSERT INTO strongfirst_etk (athlete_id,date,kb_weight_kg,ladder_rungs,ladder_sets,pullup_sets,pullup_reps,swing_sets,swing_reps_per_set) VALUES (?,?,?,?,?,?,?,?,?)')
  seq(START, 10, 37).forEach((d, i) => {
    const kb = i < 5 ? 24 : 32
    etk.run(id, d, kb, clamp(ri(tv(3, 5, i, 10, 0.3)), 1, 5), clamp(ri(tv(3, 5, i, 10, 0.3)), 1, 5), clamp(ri(tv(3, 5, i, 10, 0.3)), 1, 5), clamp(ri(tv(5, 8, i, 10, 0.5)), 1, 15), 5, 10)
  })

  // SFG1 — già passato (storico)
  const sfg1 = db.prepare('INSERT INTO strongfirst_test_sfg1 (athlete_id,date,kb_weight_kg,body_weight_kg,snatch_reps,snatch_time_s,snatch_pass,tgu_pass,press_pass,deadlift_pass,overall_pass) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
  ;[
    { d: dateAdd(START, 0),  kb: 32, bw: 82, reps: 103, time: 291, tgu: 1, pr: 1, dl: 1 },
    { d: dateAdd(START, 180), kb: 36, bw: 83, reps: 106, time: 285, tgu: 1, pr: 1, dl: 1 },
  ].forEach(x => {
    const { snatch_pass } = calcSfg1Pass({ snatch_reps: x.reps, snatch_time_s: x.time })
    const { overall_pass } = calcSfg1Overall({ snatch_pass, tgu_pass: x.tgu, press_pass: x.pr, deadlift_pass: x.dl })
    sfg1.run(id, x.d, x.kb, x.bw, x.reps, x.time, snatch_pass, x.tgu, x.pr, x.dl, overall_pass)
  })

  // SFG2 — in progress
  const sfg2 = db.prepare('INSERT INTO strongfirst_test_sfg2 (athlete_id,date,kb_weight_kg,double_kb_weight_kg,body_weight_kg,snatch_pass,tgu_pass,press_pass,double_press_pass,double_front_squat_pass,pistol_squat_pass,double_cj_pass,overall_pass) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?)')
  ;[
    { d: dateAdd(START, 90),  kb: 32, dkb: 24, bw: 82, sn: 1, tgu: 1, pr: 1, dpr: 0, dfs: 0, pist: 0, dcj: 0 },
    { d: dateAdd(START, 250), kb: 32, dkb: 28, bw: 84, sn: 1, tgu: 1, pr: 1, dpr: 1, dfs: 1, pist: 0, dcj: 0 },
    { d: dateAdd(START, 370), kb: 36, dkb: 28, bw: 85, sn: 1, tgu: 1, pr: 1, dpr: 1, dfs: 1, pist: 1, dcj: 0 },
  ].forEach(x => {
    const { overall_pass } = calcSfg2Overall({ snatch_pass: x.sn, tgu_pass: x.tgu, press_pass: x.pr, double_press_pass: x.dpr, double_front_squat_pass: x.dfs, pistol_squat_pass: x.pist, double_cj_pass: x.dcj })
    sfg2.run(id, x.d, x.kb, x.dkb, x.bw, x.sn, x.tgu, x.pr, x.dpr, x.dfs, x.pist, x.dcj, overall_pass)
  })

  console.log('✓ Luca Ferrari')
}

// ═══════════════════════════════════════════════════════════════════════════════
// 4 · ELENA MARINO — F, 1994-04-12, Pallavolo
//     Profilo: meso-ecto, buona velocità/salto, flessibilità elevata
// ═══════════════════════════════════════════════════════════════════════════════
{
  const id = mkAthlete('Elena Marino', '1994-04-12', 'F', 'Pallavolo')
  const age = ageFromBirthDate('1994-04-12')
  const H = 172

  const bc = db.prepare('INSERT INTO body_composition_measurements (athlete_id,date,height_cm,weight_kg,bmi,body_fat_pct,lean_mass_kg) VALUES (?,?,?,?,?,?,?)')
  seq(START, 12, 30).forEach((d, i) => {
    const w = tv(65, 63, i, 12, 0.3)
    const c = calcBodyComposition(H, w, age, 'F')
    bc.run(id, d, H, w, c.bmi, c.body_fat_pct, c.lean_mass_kg)
  })

  const st = db.prepare('INSERT INTO strength_measurements (athlete_id,date,body_weight_kg,squat_1rm_kg,bench_1rm_kg,deadlift_1rm_kg,ohp_1rm_kg,squat_rel,bench_rel,deadlift_rel,ohp_rel) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
  seq(START, 10, 35).forEach((d, i) => {
    const bw = tv(65, 63, i, 10, 0.3)
    const sq = tv(82, 95, i, 10, 1.5), be = tv(50, 60, i, 10, 1.5)
    const dl = tv(95, 112, i, 10, 1.5), oh = tv(38, 47, i, 10, 1)
    const r = calcStrength({ body_weight_kg: bw, squat_1rm_kg: sq, bench_1rm_kg: be, deadlift_1rm_kg: dl, ohp_1rm_kg: oh })
    st.run(id, d, bw, sq, be, dl, oh, r.squat_rel, r.bench_rel, r.deadlift_rel, r.ohp_rel)
  })

  const sm = db.prepare('INSERT INTO somatotype_measurements (athlete_id,date,height_cm,weight_kg,triceps_mm,subscapular_mm,suprailiac_mm,calf_mm,humerus_cm,femur_cm,arm_circ_cm,calf_circ_cm,wrist_cm,abdominal_mm,thigh_mm,endo,meso,ecto,category) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    const w = tv(65, 63, i, 8, 0.3)
    const tr = tv(13, 11, i, 8, 0.3), su = tv(11, 9, i, 8, 0.2)
    const sp = tv(10, 8, i, 8, 0.2), ca = tv(11, 9, i, 8, 0.2)
    const ac = tv(27, 27.5, i, 8, 0.2)
    const r = calcSomatotype({ height_cm: H, weight_kg: w, triceps_mm: tr, subscapular_mm: su, suprailiac_mm: sp, calf_mm: ca, humerus_cm: 6.0, femur_cm: 8.8, arm_circ_cm: ac, calf_circ_cm: 36 })
    sm.run(id, d, H, w, tr, su, sp, ca, 6.0, 8.8, ac, 36, 4.7, r1(0.36 * (tr + su + sp + ca)), r1(0.31 * (tr + su + sp + ca)), r.endo, r.meso, r.ecto, r.category)
  })

  const en = db.prepare('INSERT INTO endurance_measurements (athlete_id,date,test_type,test_value,vo2max,resting_hr) VALUES (?,?,?,?,?,?)')
  seq(START, 9, 40).forEach((d, i) => {
    const dist = tv(2750, 3050, i, 9, 30)
    en.run(id, d, 'cooper', dist, calcVo2max('cooper', dist), tv(56, 52, i, 9, 2))
  })

  const fl = db.prepare('INSERT INTO flexibility_measurements (athlete_id,date,sit_reach_cm,straight_leg_raise_deg,back_scratch_cm,thomas_test_score,lunge_test_cm,deep_squat_score) VALUES (?,?,?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    fl.run(id, d, tv(42, 48, i, 8, 1), ri(tv(94, 102, i, 8, 1)), tv(5, 8, i, 8, 0.5), clamp(ri(tv(3, 3, i, 8)), 0, 3), tv(12, 14, i, 8, 0.3), clamp(ri(tv(3, 3, i, 8)), 0, 3))
  })

  const spd = db.prepare('INSERT INTO speed_measurements (athlete_id,date,sprint_10m_s,sprint_30m_s,sprint_60m_s,vertical_jump_cm,horizontal_jump_cm) VALUES (?,?,?,?,?,?,?)')
  seq(START, 7, 52).forEach((d, i) => {
    spd.run(id, d, tv(1.72, 1.67, i, 7, 0.02), tv(4.00, 3.83, i, 7, 0.04), tv(8.30, 8.00, i, 7, 0.06), tv(52, 58, i, 7, 1.5), tv(195, 210, i, 7, 3))
  })

  const an = db.prepare('INSERT INTO anthropometry_measurements (athlete_id,date,shoulders_cm,chest_cm,waist_cm,hips_cm,arm_cm,thigh_cm) VALUES (?,?,?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    an.run(id, d, tv(101, 101.5, i, 8, 0.3), tv(87, 86, i, 8, 0.4), tv(69, 67, i, 8, 0.4), tv(93, 91, i, 8, 0.4), tv(27.5, 28, i, 8, 0.2), tv(55, 54, i, 8, 0.4))
  })

  const we = db.prepare('INSERT INTO wellness_measurements (athlete_id,date,hrv_ms,sleep_quality,rpe,fatigue_score,readiness_score) VALUES (?,?,?,?,?,?,?)')
  seq(START, 18, 21).forEach((d, i) => {
    we.run(id, d, tv(58, 70, i, 18, 5), clamp(ri(tv(4, 5, i, 18, 0.3)), 1, 5), clamp(ri(tv(6, 6, i, 18, 1)), 1, 10), clamp(ri(tv(5, 5, i, 18, 1)), 1, 10), clamp(ri(tv(6, 7, i, 18, 1)), 1, 10))
  })

  const ru = db.prepare('INSERT INTO running_measurements (athlete_id,date,fc_max,fc_rest,dist_5000m_s,dist_10km_s) VALUES (?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    ru.run(id, d, 194, tv(56, 52, i, 8, 2), tv(1400, 1320, i, 8, 15), tv(2970, 2790, i, 8, 30))
  })

  // S&S per atletismo generale
  const ss = db.prepare('INSERT INTO strongfirst_ss (athlete_id,date,kb_weight_kg,swings_sets,swings_reps_per_set,tgu_reps_per_side,time_total_s) VALUES (?,?,?,?,?,?,?)')
  seq(START, 10, 37).forEach((d, i) => {
    const kb = i < 5 ? 16 : 20
    const t = Math.round(tv(680, 595, i, 10, 20))
    ss.run(id, d, kb, 10, 10, 5, t)
  })

  console.log('✓ Elena Marino')
}

// ═══════════════════════════════════════════════════════════════════════════════
// 5 · ANDREA CONTI — M, 2004-09-25, Calcio
//     Profilo: giovane mesomorfo, sviluppo costante, focus su velocità
// ═══════════════════════════════════════════════════════════════════════════════
{
  const id = mkAthlete('Andrea Conti', '2004-09-25', 'M', 'Calcio')
  const age = ageFromBirthDate('2004-09-25')
  const H = 176

  const bc = db.prepare('INSERT INTO body_composition_measurements (athlete_id,date,height_cm,weight_kg,bmi,body_fat_pct,lean_mass_kg) VALUES (?,?,?,?,?,?,?)')
  seq(START, 12, 30).forEach((d, i) => {
    const w = tv(68, 74, i, 12, 0.3)
    const c = calcBodyComposition(H, w, age, 'M')
    bc.run(id, d, H, w, c.bmi, c.body_fat_pct, c.lean_mass_kg)
  })

  const st = db.prepare('INSERT INTO strength_measurements (athlete_id,date,body_weight_kg,squat_1rm_kg,bench_1rm_kg,deadlift_1rm_kg,ohp_1rm_kg,squat_rel,bench_rel,deadlift_rel,ohp_rel) VALUES (?,?,?,?,?,?,?,?,?,?,?)')
  seq(START, 10, 35).forEach((d, i) => {
    const bw = tv(68, 74, i, 10, 0.3)
    const sq = tv(90, 120, i, 10, 2), be = tv(70, 92, i, 10, 2)
    const dl = tv(110, 145, i, 10, 2), oh = tv(52, 68, i, 10, 1.5)
    const r = calcStrength({ body_weight_kg: bw, squat_1rm_kg: sq, bench_1rm_kg: be, deadlift_1rm_kg: dl, ohp_1rm_kg: oh })
    st.run(id, d, bw, sq, be, dl, oh, r.squat_rel, r.bench_rel, r.deadlift_rel, r.ohp_rel)
  })

  const sm = db.prepare('INSERT INTO somatotype_measurements (athlete_id,date,height_cm,weight_kg,triceps_mm,subscapular_mm,suprailiac_mm,calf_mm,humerus_cm,femur_cm,arm_circ_cm,calf_circ_cm,wrist_cm,abdominal_mm,thigh_mm,endo,meso,ecto,category) VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    const w = tv(68, 74, i, 8, 0.3)
    const tr = tv(10, 8, i, 8, 0.2), su = tv(9, 8, i, 8, 0.2)
    const sp = tv(8, 7, i, 8, 0.2), ca = tv(9, 7, i, 8, 0.2)
    const ac = tv(30, 33, i, 8, 0.3)
    const r = calcSomatotype({ height_cm: H, weight_kg: w, triceps_mm: tr, subscapular_mm: su, suprailiac_mm: sp, calf_mm: ca, humerus_cm: 6.8, femur_cm: 9.4, arm_circ_cm: ac, calf_circ_cm: 36 })
    sm.run(id, d, H, w, tr, su, sp, ca, 6.8, 9.4, ac, 36, 5.3, r1(0.36 * (tr + su + sp + ca)), r1(0.31 * (tr + su + sp + ca)), r.endo, r.meso, r.ecto, r.category)
  })

  const en = db.prepare('INSERT INTO endurance_measurements (athlete_id,date,test_type,test_value,vo2max,resting_hr) VALUES (?,?,?,?,?,?)')
  seq(START, 9, 40).forEach((d, i) => {
    const dist = tv(2800, 3100, i, 9, 30)
    en.run(id, d, 'cooper', dist, calcVo2max('cooper', dist), tv(58, 54, i, 9, 2))
  })

  const fl = db.prepare('INSERT INTO flexibility_measurements (athlete_id,date,sit_reach_cm,straight_leg_raise_deg,back_scratch_cm,thomas_test_score,lunge_test_cm,deep_squat_score) VALUES (?,?,?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    fl.run(id, d, tv(30, 36, i, 8, 1), ri(tv(74, 80, i, 8, 1)), tv(0, 3, i, 8, 0.5), clamp(ri(tv(1, 2, i, 8)), 0, 3), tv(9, 11, i, 8, 0.3), clamp(ri(tv(2, 2, i, 8)), 0, 3))
  })

  const spd = db.prepare('INSERT INTO speed_measurements (athlete_id,date,sprint_10m_s,sprint_30m_s,sprint_60m_s,sprint_100m_s,vertical_jump_cm,horizontal_jump_cm) VALUES (?,?,?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    spd.run(id, d, tv(1.73, 1.67, i, 8, 0.02), tv(3.98, 3.80, i, 8, 0.04), tv(7.95, 7.60, i, 8, 0.06), tv(11.8, 11.2, i, 8, 0.1), tv(55, 62, i, 8, 1.5), tv(210, 228, i, 8, 3))
  })

  const an = db.prepare('INSERT INTO anthropometry_measurements (athlete_id,date,shoulders_cm,chest_cm,waist_cm,hips_cm,arm_cm,thigh_cm) VALUES (?,?,?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    an.run(id, d, tv(109, 113, i, 8, 0.3), tv(92, 96, i, 8, 0.4), tv(76, 79, i, 8, 0.4), tv(94, 97, i, 8, 0.4), tv(30.5, 33, i, 8, 0.3), tv(54, 57, i, 8, 0.5))
  })

  const we = db.prepare('INSERT INTO wellness_measurements (athlete_id,date,hrv_ms,sleep_quality,rpe,fatigue_score,readiness_score) VALUES (?,?,?,?,?,?,?)')
  seq(START, 18, 21).forEach((d, i) => {
    we.run(id, d, tv(60, 72, i, 18, 5), clamp(ri(tv(4, 5, i, 18, 0.4)), 1, 5), clamp(ri(tv(7, 6, i, 18, 1)), 1, 10), clamp(ri(tv(6, 5, i, 18, 1)), 1, 10), clamp(ri(tv(5, 7, i, 18, 1)), 1, 10))
  })

  const ru = db.prepare('INSERT INTO running_measurements (athlete_id,date,fc_max,fc_rest,dist_5000m_s,dist_10km_s) VALUES (?,?,?,?,?,?)')
  seq(START, 8, 46).forEach((d, i) => {
    ru.run(id, d, 200, tv(58, 54, i, 8, 2), tv(1360, 1280, i, 8, 15), tv(2890, 2710, i, 8, 30))
  })

  // PM — protocollo base
  const pm = db.prepare('INSERT INTO strongfirst_pm (athlete_id,date,kb_weight_kg,swing_sets,swing_reps_per_set,tgu_reps_per_side) VALUES (?,?,?,?,?,?)')
  seq(START, 10, 36).forEach((d, i) => {
    pm.run(id, d, i < 5 ? 16 : 20, 5, 10, i < 4 ? 2 : 3)
  })

  console.log('✓ Andrea Conti')
}

// ─── riepilogo ─────────────────────────────────────────────────────────────────
const counts = db.prepare('SELECT COUNT(*) as n FROM athletes').get() as { n: number }
console.log(`\nSeed completato — ${counts.n} atleti inseriti.`)
const tables = ['body_composition_measurements','strength_measurements','somatotype_measurements','endurance_measurements','flexibility_measurements','speed_measurements','anthropometry_measurements','wellness_measurements','running_measurements','strongfirst_pm','strongfirst_ss','strongfirst_etk','strongfirst_test_sfg1','strongfirst_test_sfg2']
tables.forEach(t => {
  const row = db.prepare(`SELECT COUNT(*) as n FROM ${t}`).get() as { n: number }
  console.log(`  ${t}: ${row.n} righe`)
})
}
