import { describe, it, expect } from 'vitest'
import { calcSfg1Pass, calcSfg1Overall, calcSfg2Overall } from '../../src/calculations/strongfirst'

describe('calcSfg1Pass', () => {
  it('returns snatch_pass=1 when reps>=100 and time<=300', () => {
    expect(calcSfg1Pass({ snatch_reps: 100, snatch_time_s: 300 }).snatch_pass).toBe(1)
    expect(calcSfg1Pass({ snatch_reps: 102, snatch_time_s: 280 }).snatch_pass).toBe(1)
  })
  it('returns snatch_pass=0 when reps<100', () => {
    expect(calcSfg1Pass({ snatch_reps: 99, snatch_time_s: 290 }).snatch_pass).toBe(0)
  })
  it('returns snatch_pass=0 when time>300', () => {
    expect(calcSfg1Pass({ snatch_reps: 100, snatch_time_s: 301 }).snatch_pass).toBe(0)
  })
  it('returns snatch_pass=null when fields are missing', () => {
    expect(calcSfg1Pass({}).snatch_pass).toBeNull()
    expect(calcSfg1Pass({ snatch_reps: 100 }).snatch_pass).toBeNull()
  })
})

describe('calcSfg1Overall', () => {
  it('returns overall_pass=1 when all 4 pass', () => {
    expect(calcSfg1Overall({ snatch_pass: 1, tgu_pass: 1, press_pass: 1, deadlift_pass: 1 }).overall_pass).toBe(1)
  })
  it('returns overall_pass=0 when any is missing or 0', () => {
    expect(calcSfg1Overall({ snatch_pass: 1, tgu_pass: 1, press_pass: 1, deadlift_pass: 0 }).overall_pass).toBe(0)
    expect(calcSfg1Overall({ snatch_pass: null, tgu_pass: 1, press_pass: 1, deadlift_pass: 1 }).overall_pass).toBe(0)
    expect(calcSfg1Overall({ snatch_pass: 1, tgu_pass: undefined, press_pass: 1, deadlift_pass: 1 }).overall_pass).toBe(0)
  })
})

describe('calcSfg2Overall', () => {
  it('returns overall_pass=1 when all 7 pass', () => {
    expect(calcSfg2Overall({
      snatch_pass: 1, tgu_pass: 1, press_pass: 1,
      double_press_pass: 1, double_front_squat_pass: 1,
      pistol_squat_pass: 1, double_cj_pass: 1,
    }).overall_pass).toBe(1)
  })
  it('returns overall_pass=0 when any is missing', () => {
    expect(calcSfg2Overall({
      snatch_pass: 1, tgu_pass: 1, press_pass: 1,
      double_press_pass: 1, double_front_squat_pass: 0,
      pistol_squat_pass: 1, double_cj_pass: 1,
    }).overall_pass).toBe(0)
  })
})
