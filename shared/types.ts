// bioframe/shared/types.ts

/** Il centro che usa BioFrame: compare nell'app e nei PDF. */
export interface Center {
  name: string
  address: string | null
  zip: string | null
  city: string | null
  province: string | null
  phone: string | null
  email: string | null
  website: string | null
  vat_number: string | null
  logo: string | null        // data URL, PNG o JPG
}

export type Role = 'admin' | 'operator'
export interface SessionUser { id: number; username: string; role: Role }
export interface UserAccount extends SessionUser { created_at: string }
export interface AppStatus {
  configured: boolean
  user: SessionUser | null
  center: Pick<Center, 'name' | 'logo'> | null
}

/** Dati di esempio presenti e cartella delle copie automatiche. */
export interface DataInfo {
  demo: number
  backup_dir: string | null
}

export interface Athlete {
  id: number
  name: string
  birth_date?: string        // "YYYY-MM-DD"
  sex?: 'M' | 'F'
  sport?: string
  notes?: string
  demo?: 0 | 1               // 1 = atleta di esempio
  created_at: string
  sections_count?: number    // calcolato, solo in GET lista
}
export type NewAthlete = Omit<Athlete, 'id' | 'demo' | 'created_at' | 'sections_count'>
/** Un testo vuoto cancella il valore salvato. */
export type AthleteChanges = Partial<Omit<NewAthlete, 'sex'>> & { sex?: 'M' | 'F' | '' }

export interface SomatotypeMeasurement {
  id: number
  athlete_id: number
  date: string
  height_cm: number
  weight_kg: number
  triceps_mm: number
  subscapular_mm: number
  suprailiac_mm: number
  calf_mm: number
  humerus_cm: number
  femur_cm: number
  arm_circ_cm: number
  calf_circ_cm: number
  wrist_cm?: number | null       // facoltative: servono alla composizione in 4 parti
  abdominal_mm?: number | null
  thigh_mm?: number | null
  endo: number
  meso: number
  ecto: number
  category: string
  composition: Composition | null         // calcolata a ogni lettura, con il sesso attuale dell'atleta
  composition_missing: CompositionGap[]   // che cosa manca per calcolarla
  notes?: string
}
export type NewSomatotypeMeasurement = Omit<SomatotypeMeasurement, 'id' | 'athlete_id' | 'endo' | 'meso' | 'ecto' | 'category' | 'composition' | 'composition_missing'>

export type CompositionGap = 'sex' | 'wrist_cm' | 'abdominal_mm' | 'thigh_mm'
export interface Composition {
  fat_pct: number
  fat_kg: number
  bone_kg: number
  residual_kg: number
  muscle_kg: number | null   // null se il risultato non è plausibile
}

/** Valori copiati da un referto DEXA: non si confrontano con le ossa stimate dai diametri. */
export interface DexaMeasurement {
  id: number
  athlete_id: number
  date: string
  bmc_kg?: number | null     // contenuto minerale osseo
  bmd_g_cm2?: number | null  // densità minerale ossea
  z_score?: number | null
  t_score?: number | null
  notes?: string
}
export type NewDexaMeasurement = Omit<DexaMeasurement, 'id' | 'athlete_id'>

export interface BodyCompositionMeasurement {
  id: number
  athlete_id: number
  date: string
  height_cm: number
  weight_kg: number
  bmi: number
  body_fat_pct: number
  lean_mass_kg: number
  notes?: string
}
export type NewBodyCompositionMeasurement = Omit<BodyCompositionMeasurement, 'id' | 'athlete_id' | 'bmi' | 'body_fat_pct' | 'lean_mass_kg'>

export interface StrengthMeasurement {
  id: number
  athlete_id: number
  date: string
  body_weight_kg: number
  squat_1rm_kg?: number
  bench_1rm_kg?: number
  deadlift_1rm_kg?: number
  ohp_1rm_kg?: number
  squat_rel?: number
  bench_rel?: number
  deadlift_rel?: number
  ohp_rel?: number
  notes?: string
}
export type NewStrengthMeasurement = Omit<StrengthMeasurement, 'id' | 'athlete_id' | 'squat_rel' | 'bench_rel' | 'deadlift_rel' | 'ohp_rel'>

export interface EnduranceMeasurement {
  id: number
  athlete_id: number
  date: string
  test_type: 'cooper' | 'beep' | 'manual'
  test_value: number
  vo2max: number
  resting_hr?: number
  anaerobic_threshold_hr?: number
  notes?: string
}
export type NewEnduranceMeasurement = Omit<EnduranceMeasurement, 'id' | 'athlete_id' | 'vo2max'>

export interface FlexibilityMeasurement {
  id: number
  athlete_id: number
  date: string
  sit_reach_cm?: number           // Sit and Reach (cm)
  back_scratch_cm?: number        // Back Scratch (cm, + overlap / - gap)
  straight_leg_raise_deg?: number // Straight Leg Raise (°)
  thomas_test_score?: number      // Thomas Test (0–3)
  lunge_test_cm?: number          // Weight-bearing Lunge Test (cm)
  deep_squat_score?: number       // Deep Squat (0–3 FMS)
  hip_mobility?: number           // legacy 1–5
  shoulder_mobility?: number      // legacy 1–5
  notes?: string
}
export type NewFlexibilityMeasurement = Omit<FlexibilityMeasurement, 'id' | 'athlete_id' | 'hip_mobility' | 'shoulder_mobility'>

export interface SpeedMeasurement {
  id: number
  athlete_id: number
  date: string
  body_weight_kg?: number
  sprint_10m_s?: number
  sprint_30m_s?: number
  sprint_60m_s?: number
  sprint_100m_s?: number
  sprint_400m_s?: number
  vertical_jump_cm?: number
  horizontal_jump_cm?: number
  watts_estimated?: number
  notes?: string
}
export type NewSpeedMeasurement = Omit<SpeedMeasurement, 'id' | 'athlete_id' | 'watts_estimated'>

export interface RunningMeasurement {
  id: number
  athlete_id: number
  date: string
  dist_5000m_s?: number
  dist_10km_s?: number
  dist_half_s?: number
  dist_marathon_s?: number
  fc_max?: number
  fc_rest?: number
  threshold_aerobic?: number
  threshold_anaerobic?: number
  notes?: string
}
export type NewRunningMeasurement = Omit<RunningMeasurement, 'id' | 'athlete_id'>

export interface AnthropometryMeasurement {
  id: number
  athlete_id: number
  date: string
  shoulders_cm?: number   // circonferenza spalle, sui deltoidi
  chest_cm?: number       // circonferenza torace
  waist_cm?: number
  hips_cm?: number
  arm_cm?: number
  thigh_cm?: number
  calf_cm?: number
  humerus_diam_cm?: number
  femur_diam_cm?: number
  wrist_cm?: number
  arm_length_cm?: number
  leg_length_cm?: number
  notes?: string
}
export type NewAnthropometryMeasurement = Omit<AnthropometryMeasurement, 'id' | 'athlete_id'>

/** Una sessione di misura: data, statura e peso valgono per tutte le parti. */
export interface NewMeasurementSession {
  date: string
  height_cm?: number
  weight_kg?: number
  notes?: string
  somatotype?: Omit<NewSomatotypeMeasurement, 'date' | 'height_cm' | 'weight_kg' | 'notes'>
  anthropometry?: Omit<NewAnthropometryMeasurement, 'date' | 'notes'>
  strength?: Omit<NewStrengthMeasurement, 'date' | 'body_weight_kg' | 'notes'>
  wellness?: Omit<NewWellnessMeasurement, 'date' | 'notes'>
}
export interface MeasurementSession {
  somatotype?: SomatotypeMeasurement
  body_composition?: BodyCompositionMeasurement   // statura e peso, se manca il somatotipo
  anthropometry?: AnthropometryMeasurement
  strength?: StrengthMeasurement
  wellness?: WellnessMeasurement
}

export interface WellnessMeasurement {
  id: number
  athlete_id: number
  date: string
  hrv_ms?: number
  sleep_quality?: number   // 1–5
  rpe?: number             // 1–10
  fatigue_score?: number   // 1–10
  readiness_score?: number // 1–10
  notes?: string
}
export type NewWellnessMeasurement = Omit<WellnessMeasurement, 'id' | 'athlete_id'>

export interface StrongfirstTestSfg1 {
  id: number; athlete_id: number; date: string;
  kb_weight_kg?: number; body_weight_kg?: number;
  snatch_reps?: number; snatch_time_s?: number;
  snatch_pass?: number; tgu_pass?: number;
  press_pass?: number; deadlift_pass?: number;
  overall_pass?: number; notes?: string;
}
export type NewStrongfirstTestSfg1 = Omit<StrongfirstTestSfg1, 'id' | 'athlete_id' | 'snatch_pass' | 'overall_pass'>

export interface StrongfirstTestSfg2 {
  id: number; athlete_id: number; date: string;
  kb_weight_kg?: number; double_kb_weight_kg?: number; body_weight_kg?: number;
  snatch_pass?: number; tgu_pass?: number; press_pass?: number;
  double_press_pass?: number; double_front_squat_pass?: number;
  pistol_squat_pass?: number; double_cj_pass?: number;
  overall_pass?: number; notes?: string;
}
export type NewStrongfirstTestSfg2 = Omit<StrongfirstTestSfg2, 'id' | 'athlete_id' | 'overall_pass'>

export interface StrongfirstSs {
  id: number; athlete_id: number; date: string;
  kb_weight_kg?: number; swings_sets?: number;
  swings_reps_per_set?: number; tgu_reps_per_side?: number;
  time_total_s?: number; notes?: string;
}
export type NewStrongfirstSs = Omit<StrongfirstSs, 'id' | 'athlete_id'>

export interface StrongfirstEtk {
  id: number; athlete_id: number; date: string;
  kb_weight_kg?: number; ladder_rungs?: number; ladder_sets?: number;
  pullup_sets?: number; pullup_reps?: number;
  swing_sets?: number; swing_reps_per_set?: number; notes?: string;
}
export type NewStrongfirstEtk = Omit<StrongfirstEtk, 'id' | 'athlete_id'>

export interface StrongfirstPm {
  id: number; athlete_id: number; date: string;
  kb_weight_kg?: number; swing_sets?: number;
  swing_reps_per_set?: number; tgu_reps_per_side?: number; notes?: string;
}
export type NewStrongfirstPm = Omit<StrongfirstPm, 'id' | 'athlete_id'>
