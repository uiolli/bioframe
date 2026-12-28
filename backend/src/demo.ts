import type Database from 'better-sqlite3'
import { calcWatts } from './calculations/speed'
import { insertDemoData } from './seed'

/** Durata delle serie di esempio: la prima misura cade questi giorni prima di oggi. */
const SPAN_DAYS = 372

type Row = Record<string, number | string | null> & { id: number; date: string }
interface DemoAthlete { id: number; sex: 'M' | 'F' | null; sport: string | null }

const round = (v: number, digits = 1) => Math.round(v * 10 ** digits) / 10 ** digits
const num = (v: unknown) => typeof v === 'number' ? v : null
/** Il calcolo, oppure null se manca il dato di partenza. */
const from = (v: unknown, f: (n: number) => number) => { const n = num(v); return n === null ? null : f(n) }

export const countDemo = (db: Database.Database) =>
  (db.prepare('SELECT COUNT(*) AS n FROM athletes WHERE demo = 1').get() as { n: number }).n

/** Aggiunge gli atleti di esempio, con le ultime misure di pochi giorni fa. Gli altri atleti non cambiano. */
export function loadDemo(db: Database.Database, today = new Date()): void {
  db.transaction(() => {
    const start = new Date(today)
    start.setUTCDate(start.getUTCDate() - SPAN_DAYS)
    insertDemoData(db, start.toISOString().slice(0, 10))
    completeDemo(db)
  })()
}

export function removeDemo(db: Database.Database): void {
  db.prepare('DELETE FROM athletes WHERE demo = 1').run()
}

/** Riempie solo i campi vuoti degli atleti di esempio: i valori presenti restano come sono. */
export function completeDemo(db: Database.Database): void {
  db.transaction(() => {
    db.prepare("UPDATE athletes SET notes = 'Atleta di esempio: dati inventati.' WHERE demo = 1 AND notes IS NULL").run()
    for (const a of db.prepare('SELECT id, sex, sport FROM athletes WHERE demo = 1').all() as DemoAthlete[]) completeAthlete(db, a)
  })()
}

function completeAthlete(db: Database.Database, athlete: DemoAthlete): void {
  const rows = (table: string) => db.prepare(`SELECT * FROM ${table} WHERE athlete_id = ? ORDER BY date`).all(athlete.id) as Row[]
  const body = rows('body_composition_measurements')
  const soma = rows('somatotype_measurements')
  const running = rows('running_measurements')
  const nearest = (list: Row[], date: string): Partial<Row> => {
    const far = (r: Row) => Math.abs(Date.parse(r.date) - Date.parse(date))
    return list.reduce<Row | null>((best, r) => best && far(best) <= far(r) ? best : r, null) ?? {}
  }
  const fill = (table: string, values: (r: Row) => Record<string, number | null>) => {
    for (const r of rows(table)) {
      for (const [col, v] of Object.entries(values(r))) {
        if (r[col] === null && v !== null) db.prepare(`UPDATE ${table} SET ${col} = ? WHERE id = ?`).run(v, r.id)
      }
    }
  }

  fill('speed_measurements', r => {
    const s60 = num(r.sprint_60m_s) ?? from(r.sprint_30m_s, v => round(v * 2, 2))
    const s100 = num(r.sprint_100m_s) ?? from(s60, v => round(v * 1.48, 2))
    const weight = num(r.body_weight_kg) ?? num(nearest(body, r.date).weight_kg)
    return {
      body_weight_kg: weight,
      sprint_60m_s: s60,
      sprint_100m_s: s100,
      sprint_400m_s: from(s100, v => round(v * 4.7)),
      horizontal_jump_cm: from(r.vertical_jump_cm, v => Math.round(v * 3.75)),
      watts_estimated: calcWatts(num(r.vertical_jump_cm) ?? undefined, weight ?? undefined),
    }
  })
  fill('anthropometry_measurements', r => {
    const s = nearest(soma, r.date)
    return {
      calf_cm: num(s.calf_circ_cm), wrist_cm: num(s.wrist_cm), humerus_diam_cm: num(s.humerus_cm), femur_diam_cm: num(s.femur_cm),
      arm_length_cm: from(s.height_cm, h => round(h * 0.44)), leg_length_cm: from(s.height_cm, h => round(h * 0.52)),
    }
  })
  const threshold = (share: number) => (max: number) => Math.round(max * share)
  fill('endurance_measurements', r => ({ anaerobic_threshold_hr: from(nearest(running, r.date).fc_max, threshold(0.88)) }))
  // Tempi sulle distanze più lunghe con la formula di Riegel
  const longer = (ratio: number) => (s: number) => Math.round(s * ratio ** 1.06)
  fill('running_measurements', r => {
    const half = num(r.dist_half_s) ?? from(r.dist_10km_s, longer(2.10975))
    return {
      threshold_aerobic: from(r.fc_max, threshold(0.78)), threshold_anaerobic: from(r.fc_max, threshold(0.88)),
      dist_half_s: half,
      dist_marathon_s: athlete.sport === 'Atletica Leggera' ? from(half, longer(2)) : null,
    }
  })

  if (body.length > 0 && rows('dexa_measurements').length === 0) {
    const male = athlete.sex !== 'F'
    const insert = db.prepare('INSERT INTO dexa_measurements (athlete_id, date, bmc_kg, bmd_g_cm2, z_score, t_score) VALUES (?,?,?,?,?,?)')
    const exams = [...new Set([0, Math.floor((body.length - 1) / 2), body.length - 1])]
    exams.forEach((at, i) => {
      const weight = num(body[at].weight_kg) ?? 70
      const bmd = (male ? 1.1 + weight * 0.002 : 0.98 + weight * 0.003) + i * 0.008
      const t = (bmd - (male ? 1.2 : 1.12)) / 0.12
      insert.run(athlete.id, body[at].date, round(weight * (male ? 0.041 : 0.042) + i * 0.02, 2), round(bmd, 3), round(t + 0.1), round(t))
    })
  }
}
