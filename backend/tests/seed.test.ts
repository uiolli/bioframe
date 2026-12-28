import { describe, it, expect } from 'vitest'
import { initDb } from '../src/db/schema'
import { seedDemo } from '../src/seed'

const names = (db: ReturnType<typeof initDb>) =>
  (db.prepare('SELECT name FROM athletes').all() as { name: string }[]).map(a => a.name)

describe('seedDemo', () => {
  it('fills every named flexibility test for all demo athletes', () => {
    const db = initDb(':memory:')
    seedDemo(db)
    const row = db.prepare(`
      SELECT COUNT(DISTINCT athlete_id) AS athletes, COUNT(*) AS total,
        COUNT(sit_reach_cm) AS a, COUNT(back_scratch_cm) AS b, COUNT(straight_leg_raise_deg) AS c,
        COUNT(thomas_test_score) AS d, COUNT(lunge_test_cm) AS e, COUNT(deep_squat_score) AS f
      FROM flexibility_measurements`).get() as Record<string, number>
    expect(row.athletes).toBe(5)
    for (const k of ['a', 'b', 'c', 'd', 'e', 'f']) expect(row[k]).toBe(row.total)
  })

  it('fills shoulders and chest for all demo athletes', () => {
    const db = initDb(':memory:')
    seedDemo(db)
    const row = db.prepare('SELECT COUNT(*) AS n, COUNT(shoulders_cm) AS s, COUNT(chest_cm) AS c FROM anthropometry_measurements').get()
    expect(row).toEqual({ n: 40, s: 40, c: 40 })
  })

  it('fills wrist, abdominal and thigh in every demo somatotype', () => {
    const db = initDb(':memory:')
    seedDemo(db)
    const r = db.prepare('SELECT COUNT(*) AS n, COUNT(wrist_cm) AS w, COUNT(abdominal_mm) AS a, COUNT(thigh_mm) AS t FROM somatotype_measurements').get() as Record<string, number>
    expect(r.n).toBeGreaterThan(0)
    expect([r.w, r.a, r.t]).toEqual([r.n, r.n, r.n])
  })

  it('refuses to touch a database that already has athletes', () => {
    const db = initDb(':memory:')
    db.prepare('INSERT INTO athletes (name) VALUES (?)').run('Atleta reale')
    expect(() => seedDemo(db)).toThrow(/--force/)
    expect(names(db)).toEqual(['Atleta reale'])
  })

  it('replaces existing athletes only when forced', () => {
    const db = initDb(':memory:')
    db.prepare('INSERT INTO athletes (name) VALUES (?)').run('Atleta reale')
    seedDemo(db, { force: true })
    expect(names(db)).toHaveLength(5)
    expect(names(db)).not.toContain('Atleta reale')
  })
})
