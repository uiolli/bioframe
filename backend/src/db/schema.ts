import Database from 'better-sqlite3'
import path from 'path'

const SCHEMA_SQL = `
  PRAGMA foreign_keys = ON;

  CREATE TABLE IF NOT EXISTS athletes (
    id         INTEGER PRIMARY KEY AUTOINCREMENT,
    name       TEXT NOT NULL,
    birth_date TEXT,
    sex        TEXT CHECK(sex IN ('M','F')),
    sport      TEXT,
    notes      TEXT,
    demo       INTEGER NOT NULL DEFAULT 0,
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS center (
    id         INTEGER PRIMARY KEY CHECK(id = 1),
    name       TEXT NOT NULL,
    address    TEXT, zip     TEXT, city       TEXT, province TEXT,
    phone      TEXT, email   TEXT, website    TEXT, vat_number TEXT,
    logo       TEXT
  );

  CREATE TABLE IF NOT EXISTS users (
    id            INTEGER PRIMARY KEY AUTOINCREMENT,
    username      TEXT NOT NULL COLLATE NOCASE UNIQUE,
    password_hash TEXT NOT NULL,
    role          TEXT NOT NULL CHECK(role IN ('admin','operator')),
    created_at    TEXT DEFAULT (datetime('now'))
  );

  CREATE TABLE IF NOT EXISTS sessions (
    token_hash TEXT PRIMARY KEY,
    user_id    INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    last_seen  INTEGER NOT NULL
  );

  CREATE TABLE IF NOT EXISTS settings (
    key   TEXT PRIMARY KEY,
    value TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS somatotype_measurements (
    id               INTEGER PRIMARY KEY AUTOINCREMENT,
    athlete_id       INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    date             TEXT NOT NULL,
    height_cm        REAL, weight_kg       REAL,
    triceps_mm       REAL, subscapular_mm  REAL,
    suprailiac_mm    REAL, calf_mm         REAL,
    humerus_cm       REAL, femur_cm        REAL,
    arm_circ_cm      REAL, calf_circ_cm    REAL,
    wrist_cm         REAL, abdominal_mm    REAL, thigh_mm REAL,
    endo             REAL, meso            REAL, ecto REAL,
    category         TEXT,
    notes            TEXT
  );

  CREATE TABLE IF NOT EXISTS body_composition_measurements (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    athlete_id   INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    date         TEXT NOT NULL,
    height_cm    REAL, weight_kg    REAL,
    bmi          REAL, body_fat_pct REAL, lean_mass_kg REAL,
    notes        TEXT
  );

  CREATE TABLE IF NOT EXISTS dexa_measurements (
    id           INTEGER PRIMARY KEY AUTOINCREMENT,
    athlete_id   INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    date         TEXT NOT NULL,
    bmc_kg       REAL, bmd_g_cm2    REAL,
    z_score      REAL, t_score      REAL,
    notes        TEXT
  );

  CREATE TABLE IF NOT EXISTS strength_measurements (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    athlete_id      INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    date            TEXT NOT NULL,
    body_weight_kg  REAL,
    squat_1rm_kg    REAL, bench_1rm_kg    REAL,
    deadlift_1rm_kg REAL, ohp_1rm_kg      REAL,
    squat_rel       REAL, bench_rel       REAL,
    deadlift_rel    REAL, ohp_rel         REAL,
    notes           TEXT
  );

  CREATE TABLE IF NOT EXISTS endurance_measurements (
    id                     INTEGER PRIMARY KEY AUTOINCREMENT,
    athlete_id             INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    date                   TEXT NOT NULL,
    test_type              TEXT,
    test_value             REAL,
    vo2max                 REAL,
    resting_hr             REAL,
    anaerobic_threshold_hr REAL,
    notes                  TEXT
  );

  CREATE TABLE IF NOT EXISTS flexibility_measurements (
    id                       INTEGER PRIMARY KEY AUTOINCREMENT,
    athlete_id               INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    date                     TEXT NOT NULL,
    sit_reach_cm             REAL,
    back_scratch_cm          REAL,
    straight_leg_raise_deg   REAL,
    thomas_test_score        INTEGER,
    lunge_test_cm            REAL,
    deep_squat_score         INTEGER,
    hip_mobility             INTEGER,
    shoulder_mobility        INTEGER,
    notes                    TEXT
  );

  CREATE TABLE IF NOT EXISTS speed_measurements (
    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
    athlete_id         INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    date               TEXT NOT NULL,
    body_weight_kg     REAL,
    sprint_10m_s       REAL, sprint_30m_s      REAL, sprint_60m_s  REAL,
    sprint_100m_s      REAL, sprint_400m_s     REAL,
    vertical_jump_cm   REAL, horizontal_jump_cm REAL,
    watts_estimated    REAL,
    notes              TEXT
  );

  CREATE TABLE IF NOT EXISTS anthropometry_measurements (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    athlete_id      INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    date            TEXT NOT NULL,
    shoulders_cm    REAL, chest_cm        REAL,
    waist_cm        REAL, hips_cm         REAL,
    arm_cm          REAL, thigh_cm        REAL,
    calf_cm         REAL, wrist_cm        REAL,
    humerus_diam_cm REAL, femur_diam_cm   REAL,
    arm_length_cm   REAL, leg_length_cm   REAL,
    notes           TEXT
  );

  CREATE TABLE IF NOT EXISTS wellness_measurements (
    id              INTEGER PRIMARY KEY AUTOINCREMENT,
    athlete_id      INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    date            TEXT NOT NULL,
    hrv_ms          REAL,
    sleep_quality   INTEGER,
    rpe             INTEGER,
    fatigue_score   INTEGER,
    readiness_score INTEGER,
    notes           TEXT
  );

  CREATE TABLE IF NOT EXISTS running_measurements (
    id                  INTEGER PRIMARY KEY AUTOINCREMENT,
    athlete_id          INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    date                TEXT NOT NULL,
    dist_5000m_s        REAL,
    dist_10km_s         REAL,
    dist_half_s         REAL,
    dist_marathon_s     REAL,
    fc_max              REAL,
    fc_rest             REAL,
    threshold_aerobic   REAL,
    threshold_anaerobic REAL,
    notes               TEXT
  );

  CREATE TABLE IF NOT EXISTS strongfirst_test_sfg1 (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    athlete_id INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    kb_weight_kg REAL, body_weight_kg REAL,
    snatch_reps INTEGER, snatch_time_s INTEGER,
    snatch_pass INTEGER, tgu_pass INTEGER,
    press_pass INTEGER, deadlift_pass INTEGER,
    overall_pass INTEGER, notes TEXT
  );

  CREATE TABLE IF NOT EXISTS strongfirst_test_sfg2 (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    athlete_id INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    kb_weight_kg REAL, double_kb_weight_kg REAL, body_weight_kg REAL,
    snatch_pass INTEGER, tgu_pass INTEGER, press_pass INTEGER,
    double_press_pass INTEGER, double_front_squat_pass INTEGER,
    pistol_squat_pass INTEGER, double_cj_pass INTEGER,
    overall_pass INTEGER, notes TEXT
  );

  CREATE TABLE IF NOT EXISTS strongfirst_ss (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    athlete_id INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    kb_weight_kg REAL, swings_sets INTEGER, swings_reps_per_set INTEGER,
    tgu_reps_per_side INTEGER, time_total_s INTEGER, notes TEXT
  );

  CREATE TABLE IF NOT EXISTS strongfirst_etk (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    athlete_id INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    kb_weight_kg REAL, ladder_rungs INTEGER, ladder_sets INTEGER,
    pullup_sets INTEGER, pullup_reps INTEGER,
    swing_sets INTEGER, swing_reps_per_set INTEGER, notes TEXT
  );

  CREATE TABLE IF NOT EXISTS strongfirst_pm (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    athlete_id INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    date TEXT NOT NULL,
    kb_weight_kg REAL, swing_sets INTEGER,
    swing_reps_per_set INTEGER, tgu_reps_per_side INTEGER, notes TEXT
  );
`

export function initDb(dbPath?: string): Database.Database {
  const resolvedPath = dbPath ?? path.join(process.cwd(), 'bioframe.db')
  const db = new Database(resolvedPath)
  try { return prepareDb(db) } catch (err) {
    db.close() // altrimenti il file resta bloccato
    throw err
  }
}

function prepareDb(db: Database.Database): Database.Database {
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.exec(SCHEMA_SQL)
  // Migrate existing speed_measurements tables that pre-date the 100m/400m columns
  for (const col of ['sprint_100m_s', 'sprint_400m_s']) {
    try { db.exec(`ALTER TABLE speed_measurements ADD COLUMN ${col} REAL`) } catch {}
  }
  try { db.exec('ALTER TABLE speed_measurements ADD COLUMN body_weight_kg REAL') } catch {}
  // Migrate flexibility_measurements with new named tests
  for (const [col, type] of [
    ['back_scratch_cm', 'REAL'], ['straight_leg_raise_deg', 'REAL'],
    ['thomas_test_score', 'INTEGER'], ['lunge_test_cm', 'REAL'], ['deep_squat_score', 'INTEGER'],
  ] as [string, string][]) {
    try { db.exec(`ALTER TABLE flexibility_measurements ADD COLUMN ${col} ${type}`) } catch {}
  }
  for (const col of ['shoulders_cm', 'chest_cm', 'calf_cm', 'wrist_cm']) {
    try { db.exec(`ALTER TABLE anthropometry_measurements ADD COLUMN ${col} REAL`) } catch {}
  }
  for (const col of ['wrist_cm', 'abdominal_mm', 'thigh_mm']) {
    try { db.exec(`ALTER TABLE somatotype_measurements ADD COLUMN ${col} REAL`) } catch {}
  }
  // 1 = atleta di esempio: si può togliere tutto insieme dalle Impostazioni
  try { db.exec('ALTER TABLE athletes ADD COLUMN demo INTEGER NOT NULL DEFAULT 0') } catch {}
  return db
}
