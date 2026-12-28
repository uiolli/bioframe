import { describe, it, expect } from 'vitest'
import Database from 'better-sqlite3'
import fs from 'fs'
import os from 'os'
import path from 'path'
import { initDb } from '../src/db/schema'

describe('migrazione di un database esistente', () => {
  it('aggiunge le misure nuove a somatotipo e circonferenze senza perdere i dati', () => {
    const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'bioframe-'))
    const file = path.join(dir, 'old.db')
    try {
      const old = new Database(file)
      old.exec(`
        CREATE TABLE athletes (id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, birth_date TEXT, sex TEXT, sport TEXT, notes TEXT, created_at TEXT, updated_at TEXT);
        CREATE TABLE somatotype_measurements (id INTEGER PRIMARY KEY AUTOINCREMENT, athlete_id INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
          date TEXT NOT NULL, height_cm REAL, weight_kg REAL, triceps_mm REAL, subscapular_mm REAL, suprailiac_mm REAL, calf_mm REAL,
          humerus_cm REAL, femur_cm REAL, arm_circ_cm REAL, calf_circ_cm REAL, endo REAL, meso REAL, ecto REAL, category TEXT, notes TEXT);
        CREATE TABLE anthropometry_measurements (id INTEGER PRIMARY KEY AUTOINCREMENT, athlete_id INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE, date TEXT NOT NULL, waist_cm REAL);
        CREATE TABLE speed_measurements (id INTEGER PRIMARY KEY AUTOINCREMENT, athlete_id INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE, date TEXT NOT NULL, vertical_jump_cm REAL, watts_estimated REAL);
        INSERT INTO athletes (name) VALUES ('Storico');
        INSERT INTO anthropometry_measurements (athlete_id, date, waist_cm) VALUES (1, '2025-01-01', 80);
        INSERT INTO somatotype_measurements (athlete_id, date, height_cm) VALUES (1, '2025-01-01', 180);
        INSERT INTO speed_measurements (athlete_id, date, vertical_jump_cm) VALUES (1, '2025-01-01', 40);`)
      old.close()
      initDb(file).close()
      const db = initDb(file) // una seconda apertura non deve dare errori
      expect(db.prepare('SELECT height_cm, wrist_cm, abdominal_mm, thigh_mm FROM somatotype_measurements').all())
        .toEqual([{ height_cm: 180, wrist_cm: null, abdominal_mm: null, thigh_mm: null }])
      expect(db.prepare('SELECT waist_cm, calf_cm, wrist_cm FROM anthropometry_measurements').all())
        .toEqual([{ waist_cm: 80, calf_cm: null, wrist_cm: null }])
      expect(db.prepare('SELECT vertical_jump_cm, body_weight_kg FROM speed_measurements').all())
        .toEqual([{ vertical_jump_cm: 40, body_weight_kg: null }])
      db.close()
    } finally {
      fs.rmSync(dir, { recursive: true, force: true })
    }
  })
})
