# StrongFirst Section Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add a full-stack StrongFirst section tracking SFG1/SFG2 certification tests and S&S/ETK/PM training protocols.

**Architecture:** Five SQLite tables, five Express CRUD routes (derived values for snatch_pass/overall_pass computed backend-side), one frontend page with flat sub-tabs (sfg1/sfg2/ss/etk/pm) each with insert/history/charts views.

**Tech Stack:** Express + better-sqlite3 + Zod + Vitest + Supertest (backend), React + TypeScript + Vite + Chart.js (frontend), shared types in `shared/types.ts`.

---

## File Map

| Action | Path |
|--------|------|
| Modify | `shared/types.ts` |
| Modify | `backend/src/db/schema.ts` |
| Create | `backend/src/calculations/strongfirst.ts` |
| Create | `backend/tests/calculations/strongfirst.test.ts` |
| Create | `backend/src/routes/strongfirst-test-sfg1.ts` |
| Create | `backend/src/routes/strongfirst-test-sfg2.ts` |
| Create | `backend/src/routes/strongfirst-ss.ts` |
| Create | `backend/src/routes/strongfirst-etk.ts` |
| Create | `backend/src/routes/strongfirst-pm.ts` |
| Modify | `backend/src/app.ts` |
| Create | `backend/tests/strongfirst.test.ts` |
| Modify | `frontend/src/api/client.ts` |
| Create | `frontend/src/pages/sections/StrongFirstPage.tsx` |
| Modify | `frontend/src/components/SectionTabs.tsx` |
| Modify | `frontend/src/App.tsx` |

---

### Task 1: Shared Types

**Files:**
- Modify: `shared/types.ts`

- [ ] **Step 1: Append the 5 StrongFirst interfaces to `shared/types.ts`**

Add at the end of the file:

```typescript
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
```

- [ ] **Step 2: Commit**

```bash
git add shared/types.ts
git commit -m "feat(types): add StrongFirst SFG1/SFG2/SS/ETK/PM types"
```

---

### Task 2: DB Schema

**Files:**
- Modify: `backend/src/db/schema.ts`

- [ ] **Step 1: Add 5 tables to `SCHEMA_SQL` in `backend/src/db/schema.ts`**

Insert before the closing backtick of `SCHEMA_SQL` (after the `running_measurements` table):

```sql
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
```

- [ ] **Step 2: Commit**

```bash
git add backend/src/db/schema.ts
git commit -m "feat(db): add strongfirst_test_sfg1/sfg2/ss/etk/pm tables"
```

---

### Task 3: Calculation Tests (TDD — write first)

**Files:**
- Create: `backend/tests/calculations/strongfirst.test.ts`

- [ ] **Step 1: Create the test file**

```typescript
// backend/tests/calculations/strongfirst.test.ts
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
```

- [ ] **Step 2: Run tests — expect FAIL**

```bash
cd backend && npx vitest run tests/calculations/strongfirst.test.ts
```

Expected: FAIL with "Cannot find module '../../src/calculations/strongfirst'"

---

### Task 4: Calculations Implementation

**Files:**
- Create: `backend/src/calculations/strongfirst.ts`

- [ ] **Step 1: Create the calculations file**

```typescript
// backend/src/calculations/strongfirst.ts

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
```

- [ ] **Step 2: Run tests — expect PASS**

```bash
cd backend && npx vitest run tests/calculations/strongfirst.test.ts
```

Expected: 8 tests pass.

- [ ] **Step 3: Commit**

```bash
git add backend/src/calculations/strongfirst.ts backend/tests/calculations/strongfirst.test.ts
git commit -m "feat(calc): add StrongFirst SFG1/SFG2 pass derivation functions"
```

---

### Task 5: Integration Tests (TDD — write first)

**Files:**
- Create: `backend/tests/strongfirst.test.ts`

- [ ] **Step 1: Create the integration test file**

```typescript
// backend/tests/strongfirst.test.ts
import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { initDb } from '../src/db/schema'
import { createApp } from '../src/app'
import type Database from 'better-sqlite3'

let db: Database.Database
let app: ReturnType<typeof createApp>
let aid: number

beforeEach(async () => {
  db = initDb(':memory:')
  app = createApp(db)
  const res = await request(app).post('/api/athletes').send({ name: 'KB Athlete' })
  aid = res.body.id
})

// ── SFG1 ────────────────────────────────────────────────────────────────────

describe('GET /strongfirst-test-sfg1', () => {
  it('returns empty array', async () => {
    const res = await request(app).get(`/api/athletes/${aid}/strongfirst-test-sfg1`)
    expect(res.status).toBe(200)
    expect(res.body).toEqual([])
  })
})

describe('POST /strongfirst-test-sfg1', () => {
  it('creates record and derives snatch_pass and overall_pass', async () => {
    const res = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-test-sfg1`)
      .send({ date: '2026-05-24', snatch_reps: 100, snatch_time_s: 295, tgu_pass: 1, press_pass: 1, deadlift_pass: 1 })
    expect(res.status).toBe(201)
    expect(res.body.snatch_pass).toBe(1)
    expect(res.body.overall_pass).toBe(1)
  })

  it('derives snatch_pass=0 when reps < 100', async () => {
    const res = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-test-sfg1`)
      .send({ date: '2026-05-24', snatch_reps: 90, snatch_time_s: 295 })
    expect(res.status).toBe(201)
    expect(res.body.snatch_pass).toBe(0)
    expect(res.body.overall_pass).toBe(0)
  })

  it('returns 400 when date is missing', async () => {
    const res = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-test-sfg1`)
      .send({ snatch_reps: 100 })
    expect(res.status).toBe(400)
  })

  it('creates with only date', async () => {
    const res = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-test-sfg1`)
      .send({ date: '2026-05-24' })
    expect(res.status).toBe(201)
    expect(res.body.snatch_pass).toBeNull()
  })
})

describe('PUT /strongfirst-test-sfg1/:id', () => {
  it('updates record and recomputes derived values', async () => {
    const create = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-test-sfg1`)
      .send({ date: '2026-05-24', snatch_reps: 90, snatch_time_s: 295 })
    const id = create.body.id
    const res = await request(app)
      .put(`/api/athletes/${aid}/strongfirst-test-sfg1/${id}`)
      .send({ date: '2026-05-24', snatch_reps: 100, snatch_time_s: 295, tgu_pass: 1, press_pass: 1, deadlift_pass: 1 })
    expect(res.status).toBe(200)
    expect(res.body.snatch_pass).toBe(1)
    expect(res.body.overall_pass).toBe(1)
  })

  it('returns 404 for unknown id', async () => {
    const res = await request(app)
      .put(`/api/athletes/${aid}/strongfirst-test-sfg1/9999`)
      .send({ date: '2026-05-24' })
    expect(res.status).toBe(404)
  })
})

describe('DELETE /strongfirst-test-sfg1/:id', () => {
  it('deletes record', async () => {
    const create = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-test-sfg1`)
      .send({ date: '2026-05-24' })
    await request(app).delete(`/api/athletes/${aid}/strongfirst-test-sfg1/${create.body.id}`)
    const list = await request(app).get(`/api/athletes/${aid}/strongfirst-test-sfg1`)
    expect(list.body).toHaveLength(0)
  })
})

// ── SFG2 ────────────────────────────────────────────────────────────────────

describe('POST /strongfirst-test-sfg2', () => {
  it('derives overall_pass=1 when all 7 pass', async () => {
    const res = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-test-sfg2`)
      .send({
        date: '2026-05-24',
        snatch_pass: 1, tgu_pass: 1, press_pass: 1,
        double_press_pass: 1, double_front_squat_pass: 1,
        pistol_squat_pass: 1, double_cj_pass: 1,
      })
    expect(res.status).toBe(201)
    expect(res.body.overall_pass).toBe(1)
  })

  it('derives overall_pass=0 when any pass is missing', async () => {
    const res = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-test-sfg2`)
      .send({ date: '2026-05-24', snatch_pass: 1 })
    expect(res.status).toBe(201)
    expect(res.body.overall_pass).toBe(0)
  })
})

describe('DELETE /strongfirst-test-sfg2/:id', () => {
  it('deletes record', async () => {
    const c = await request(app).post(`/api/athletes/${aid}/strongfirst-test-sfg2`).send({ date: '2026-05-24' })
    await request(app).delete(`/api/athletes/${aid}/strongfirst-test-sfg2/${c.body.id}`)
    const list = await request(app).get(`/api/athletes/${aid}/strongfirst-test-sfg2`)
    expect(list.body).toHaveLength(0)
  })
})

// ── S&S ─────────────────────────────────────────────────────────────────────

describe('POST /strongfirst-ss', () => {
  it('creates S&S session', async () => {
    const res = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-ss`)
      .send({ date: '2026-05-24', kb_weight_kg: 32, swings_sets: 10, swings_reps_per_set: 10, tgu_reps_per_side: 5, time_total_s: 1140 })
    expect(res.status).toBe(201)
    expect(res.body.kb_weight_kg).toBe(32)
    expect(res.body.time_total_s).toBe(1140)
  })

  it('returns 400 when date missing', async () => {
    const res = await request(app).post(`/api/athletes/${aid}/strongfirst-ss`).send({ kb_weight_kg: 32 })
    expect(res.status).toBe(400)
  })
})

describe('PUT /strongfirst-ss/:id', () => {
  it('updates session', async () => {
    const c = await request(app).post(`/api/athletes/${aid}/strongfirst-ss`).send({ date: '2026-05-24', kb_weight_kg: 32 })
    const res = await request(app).put(`/api/athletes/${aid}/strongfirst-ss/${c.body.id}`).send({ date: '2026-05-24', kb_weight_kg: 36 })
    expect(res.status).toBe(200)
    expect(res.body.kb_weight_kg).toBe(36)
  })
})

// ── ETK ─────────────────────────────────────────────────────────────────────

describe('POST /strongfirst-etk', () => {
  it('creates ETK session', async () => {
    const res = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-etk`)
      .send({ date: '2026-05-24', kb_weight_kg: 24, ladder_rungs: 3, ladder_sets: 5 })
    expect(res.status).toBe(201)
    expect(res.body.ladder_rungs).toBe(3)
  })
})

// ── PM ──────────────────────────────────────────────────────────────────────

describe('POST /strongfirst-pm', () => {
  it('creates PM session', async () => {
    const res = await request(app)
      .post(`/api/athletes/${aid}/strongfirst-pm`)
      .send({ date: '2026-05-24', kb_weight_kg: 24, swing_sets: 10, swing_reps_per_set: 10, tgu_reps_per_side: 5 })
    expect(res.status).toBe(201)
    expect(res.body.kb_weight_kg).toBe(24)
  })
})
```

- [ ] **Step 2: Run — expect FAIL**

```bash
cd backend && npx vitest run tests/strongfirst.test.ts
```

Expected: FAIL — routes not registered yet.

---

### Task 6: Backend Routes + App Registration

**Files:**
- Create: `backend/src/routes/strongfirst-test-sfg1.ts`
- Create: `backend/src/routes/strongfirst-test-sfg2.ts`
- Create: `backend/src/routes/strongfirst-ss.ts`
- Create: `backend/src/routes/strongfirst-etk.ts`
- Create: `backend/src/routes/strongfirst-pm.ts`
- Modify: `backend/src/app.ts`

- [ ] **Step 1: Create `backend/src/routes/strongfirst-test-sfg1.ts`**

```typescript
import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { calcSfg1Pass, calcSfg1Overall } from '../calculations/strongfirst'

const schema = z.object({
  date: z.string(),
  kb_weight_kg: z.number().positive().optional(),
  body_weight_kg: z.number().positive().optional(),
  snatch_reps: z.number().int().nonnegative().optional(),
  snatch_time_s: z.number().int().positive().optional(),
  tgu_pass: z.number().int().min(0).max(1).optional(),
  press_pass: z.number().int().min(0).max(1).optional(),
  deadlift_pass: z.number().int().min(0).max(1).optional(),
  notes: z.string().optional(),
})

export default function strongfirstTestSfg1Router(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/strongfirst-test-sfg1', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM strongfirst_test_sfg1 WHERE athlete_id = ? ORDER BY date DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/strongfirst-test-sfg1', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const { snatch_pass } = calcSfg1Pass(d)
    const { overall_pass } = calcSfg1Overall({ snatch_pass, tgu_pass: d.tgu_pass, press_pass: d.press_pass, deadlift_pass: d.deadlift_pass })
    const result = db.prepare(`
      INSERT INTO strongfirst_test_sfg1
        (athlete_id, date, kb_weight_kg, body_weight_kg, snatch_reps, snatch_time_s,
         snatch_pass, tgu_pass, press_pass, deadlift_pass, overall_pass, notes)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(req.params.athleteId, d.date,
      d.kb_weight_kg ?? null, d.body_weight_kg ?? null,
      d.snatch_reps ?? null, d.snatch_time_s ?? null,
      snatch_pass, d.tgu_pass ?? null, d.press_pass ?? null, d.deadlift_pass ?? null,
      overall_pass, d.notes ?? null)
    res.status(201).json(db.prepare('SELECT * FROM strongfirst_test_sfg1 WHERE id = ?').get(result.lastInsertRowid))
  })

  router.put('/:athleteId/strongfirst-test-sfg1/:id', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const { snatch_pass } = calcSfg1Pass(d)
    const { overall_pass } = calcSfg1Overall({ snatch_pass, tgu_pass: d.tgu_pass, press_pass: d.press_pass, deadlift_pass: d.deadlift_pass })
    const result = db.prepare(`
      UPDATE strongfirst_test_sfg1 SET
        date=?, kb_weight_kg=?, body_weight_kg=?, snatch_reps=?, snatch_time_s=?,
        snatch_pass=?, tgu_pass=?, press_pass=?, deadlift_pass=?, overall_pass=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(d.date,
      d.kb_weight_kg ?? null, d.body_weight_kg ?? null,
      d.snatch_reps ?? null, d.snatch_time_s ?? null,
      snatch_pass, d.tgu_pass ?? null, d.press_pass ?? null, d.deadlift_pass ?? null,
      overall_pass, d.notes ?? null,
      req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM strongfirst_test_sfg1 WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/strongfirst-test-sfg1/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM strongfirst_test_sfg1 WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
```

- [ ] **Step 2: Create `backend/src/routes/strongfirst-test-sfg2.ts`**

```typescript
import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { calcSfg2Overall } from '../calculations/strongfirst'

const passField = z.number().int().min(0).max(1).optional()

const schema = z.object({
  date: z.string(),
  kb_weight_kg: z.number().positive().optional(),
  double_kb_weight_kg: z.number().positive().optional(),
  body_weight_kg: z.number().positive().optional(),
  snatch_pass: passField, tgu_pass: passField, press_pass: passField,
  double_press_pass: passField, double_front_squat_pass: passField,
  pistol_squat_pass: passField, double_cj_pass: passField,
  notes: z.string().optional(),
})

export default function strongfirstTestSfg2Router(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/strongfirst-test-sfg2', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM strongfirst_test_sfg2 WHERE athlete_id = ? ORDER BY date DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/strongfirst-test-sfg2', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const { overall_pass } = calcSfg2Overall(d)
    const result = db.prepare(`
      INSERT INTO strongfirst_test_sfg2
        (athlete_id, date, kb_weight_kg, double_kb_weight_kg, body_weight_kg,
         snatch_pass, tgu_pass, press_pass, double_press_pass,
         double_front_squat_pass, pistol_squat_pass, double_cj_pass, overall_pass, notes)
      VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?)
    `).run(req.params.athleteId, d.date,
      d.kb_weight_kg ?? null, d.double_kb_weight_kg ?? null, d.body_weight_kg ?? null,
      d.snatch_pass ?? null, d.tgu_pass ?? null, d.press_pass ?? null, d.double_press_pass ?? null,
      d.double_front_squat_pass ?? null, d.pistol_squat_pass ?? null, d.double_cj_pass ?? null,
      overall_pass, d.notes ?? null)
    res.status(201).json(db.prepare('SELECT * FROM strongfirst_test_sfg2 WHERE id = ?').get(result.lastInsertRowid))
  })

  router.put('/:athleteId/strongfirst-test-sfg2/:id', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const { overall_pass } = calcSfg2Overall(d)
    const result = db.prepare(`
      UPDATE strongfirst_test_sfg2 SET
        date=?, kb_weight_kg=?, double_kb_weight_kg=?, body_weight_kg=?,
        snatch_pass=?, tgu_pass=?, press_pass=?, double_press_pass=?,
        double_front_squat_pass=?, pistol_squat_pass=?, double_cj_pass=?, overall_pass=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(d.date,
      d.kb_weight_kg ?? null, d.double_kb_weight_kg ?? null, d.body_weight_kg ?? null,
      d.snatch_pass ?? null, d.tgu_pass ?? null, d.press_pass ?? null, d.double_press_pass ?? null,
      d.double_front_squat_pass ?? null, d.pistol_squat_pass ?? null, d.double_cj_pass ?? null,
      overall_pass, d.notes ?? null,
      req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM strongfirst_test_sfg2 WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/strongfirst-test-sfg2/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM strongfirst_test_sfg2 WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
```

- [ ] **Step 3: Create `backend/src/routes/strongfirst-ss.ts`**

```typescript
import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'

const schema = z.object({
  date: z.string(),
  kb_weight_kg: z.number().positive().optional(),
  swings_sets: z.number().int().positive().optional(),
  swings_reps_per_set: z.number().int().positive().optional(),
  tgu_reps_per_side: z.number().int().positive().optional(),
  time_total_s: z.number().int().positive().optional(),
  notes: z.string().optional(),
})

export default function strongfirstSsRouter(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/strongfirst-ss', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM strongfirst_ss WHERE athlete_id = ? ORDER BY date DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/strongfirst-ss', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      INSERT INTO strongfirst_ss
        (athlete_id, date, kb_weight_kg, swings_sets, swings_reps_per_set, tgu_reps_per_side, time_total_s, notes)
      VALUES (?,?,?,?,?,?,?,?)
    `).run(req.params.athleteId, d.date,
      d.kb_weight_kg ?? null, d.swings_sets ?? null, d.swings_reps_per_set ?? null,
      d.tgu_reps_per_side ?? null, d.time_total_s ?? null, d.notes ?? null)
    res.status(201).json(db.prepare('SELECT * FROM strongfirst_ss WHERE id = ?').get(result.lastInsertRowid))
  })

  router.put('/:athleteId/strongfirst-ss/:id', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      UPDATE strongfirst_ss SET
        date=?, kb_weight_kg=?, swings_sets=?, swings_reps_per_set=?, tgu_reps_per_side=?, time_total_s=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(d.date,
      d.kb_weight_kg ?? null, d.swings_sets ?? null, d.swings_reps_per_set ?? null,
      d.tgu_reps_per_side ?? null, d.time_total_s ?? null, d.notes ?? null,
      req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM strongfirst_ss WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/strongfirst-ss/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM strongfirst_ss WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
```

- [ ] **Step 4: Create `backend/src/routes/strongfirst-etk.ts`**

```typescript
import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'

const schema = z.object({
  date: z.string(),
  kb_weight_kg: z.number().positive().optional(),
  ladder_rungs: z.number().int().positive().optional(),
  ladder_sets: z.number().int().positive().optional(),
  pullup_sets: z.number().int().positive().optional(),
  pullup_reps: z.number().int().positive().optional(),
  swing_sets: z.number().int().positive().optional(),
  swing_reps_per_set: z.number().int().positive().optional(),
  notes: z.string().optional(),
})

export default function strongfirstEtkRouter(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/strongfirst-etk', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM strongfirst_etk WHERE athlete_id = ? ORDER BY date DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/strongfirst-etk', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      INSERT INTO strongfirst_etk
        (athlete_id, date, kb_weight_kg, ladder_rungs, ladder_sets,
         pullup_sets, pullup_reps, swing_sets, swing_reps_per_set, notes)
      VALUES (?,?,?,?,?,?,?,?,?,?)
    `).run(req.params.athleteId, d.date,
      d.kb_weight_kg ?? null, d.ladder_rungs ?? null, d.ladder_sets ?? null,
      d.pullup_sets ?? null, d.pullup_reps ?? null,
      d.swing_sets ?? null, d.swing_reps_per_set ?? null, d.notes ?? null)
    res.status(201).json(db.prepare('SELECT * FROM strongfirst_etk WHERE id = ?').get(result.lastInsertRowid))
  })

  router.put('/:athleteId/strongfirst-etk/:id', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      UPDATE strongfirst_etk SET
        date=?, kb_weight_kg=?, ladder_rungs=?, ladder_sets=?,
        pullup_sets=?, pullup_reps=?, swing_sets=?, swing_reps_per_set=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(d.date,
      d.kb_weight_kg ?? null, d.ladder_rungs ?? null, d.ladder_sets ?? null,
      d.pullup_sets ?? null, d.pullup_reps ?? null,
      d.swing_sets ?? null, d.swing_reps_per_set ?? null, d.notes ?? null,
      req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM strongfirst_etk WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/strongfirst-etk/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM strongfirst_etk WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
```

- [ ] **Step 5: Create `backend/src/routes/strongfirst-pm.ts`**

```typescript
import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'

const schema = z.object({
  date: z.string(),
  kb_weight_kg: z.number().positive().optional(),
  swing_sets: z.number().int().positive().optional(),
  swing_reps_per_set: z.number().int().positive().optional(),
  tgu_reps_per_side: z.number().int().positive().optional(),
  notes: z.string().optional(),
})

export default function strongfirstPmRouter(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/strongfirst-pm', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM strongfirst_pm WHERE athlete_id = ? ORDER BY date DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/strongfirst-pm', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      INSERT INTO strongfirst_pm
        (athlete_id, date, kb_weight_kg, swing_sets, swing_reps_per_set, tgu_reps_per_side, notes)
      VALUES (?,?,?,?,?,?,?)
    `).run(req.params.athleteId, d.date,
      d.kb_weight_kg ?? null, d.swing_sets ?? null, d.swing_reps_per_set ?? null,
      d.tgu_reps_per_side ?? null, d.notes ?? null)
    res.status(201).json(db.prepare('SELECT * FROM strongfirst_pm WHERE id = ?').get(result.lastInsertRowid))
  })

  router.put('/:athleteId/strongfirst-pm/:id', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      UPDATE strongfirst_pm SET
        date=?, kb_weight_kg=?, swing_sets=?, swing_reps_per_set=?, tgu_reps_per_side=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(d.date,
      d.kb_weight_kg ?? null, d.swing_sets ?? null, d.swing_reps_per_set ?? null,
      d.tgu_reps_per_side ?? null, d.notes ?? null,
      req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM strongfirst_pm WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/strongfirst-pm/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM strongfirst_pm WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
```

- [ ] **Step 6: Register all 5 routers in `backend/src/app.ts`**

Add imports after `import runningRouter from './routes/running'`:

```typescript
import strongfirstTestSfg1Router from './routes/strongfirst-test-sfg1'
import strongfirstTestSfg2Router from './routes/strongfirst-test-sfg2'
import strongfirstSsRouter from './routes/strongfirst-ss'
import strongfirstEtkRouter from './routes/strongfirst-etk'
import strongfirstPmRouter from './routes/strongfirst-pm'
```

Add after `app.use('/api/athletes', runningRouter(db))`:

```typescript
  app.use('/api/athletes', strongfirstTestSfg1Router(db))
  app.use('/api/athletes', strongfirstTestSfg2Router(db))
  app.use('/api/athletes', strongfirstSsRouter(db))
  app.use('/api/athletes', strongfirstEtkRouter(db))
  app.use('/api/athletes', strongfirstPmRouter(db))
```

- [ ] **Step 7: Run all tests — expect PASS**

```bash
cd backend && npm test
```

Expected: all tests pass (previous 34 + new strongfirst tests).

- [ ] **Step 8: Commit**

```bash
git add backend/src/routes/strongfirst-test-sfg1.ts backend/src/routes/strongfirst-test-sfg2.ts backend/src/routes/strongfirst-ss.ts backend/src/routes/strongfirst-etk.ts backend/src/routes/strongfirst-pm.ts backend/src/app.ts backend/tests/strongfirst.test.ts
git commit -m "feat(routes): add 5 StrongFirst CRUD routes with SFG1/SFG2 derivation"
```

---

### Task 7: API Client

**Files:**
- Modify: `frontend/src/api/client.ts`

- [ ] **Step 1: Add imports and 5 API groups to `frontend/src/api/client.ts`**

Add to the import block at the top:

```typescript
  StrongfirstTestSfg1, NewStrongfirstTestSfg1,
  StrongfirstTestSfg2, NewStrongfirstTestSfg2,
  StrongfirstSs, NewStrongfirstSs,
  StrongfirstEtk, NewStrongfirstEtk,
  StrongfirstPm, NewStrongfirstPm,
```

Add after the `running` block inside the `api` export object:

```typescript
  strongfirstTestSfg1: {
    list:   (aid: number) => req<StrongfirstTestSfg1[]>(`/api/athletes/${aid}/strongfirst-test-sfg1`),
    create: (aid: number, d: NewStrongfirstTestSfg1) => req<StrongfirstTestSfg1>(`/api/athletes/${aid}/strongfirst-test-sfg1`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewStrongfirstTestSfg1) => req<StrongfirstTestSfg1>(`/api/athletes/${aid}/strongfirst-test-sfg1/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) => req<void>(`/api/athletes/${aid}/strongfirst-test-sfg1/${id}`, { method: 'DELETE' }),
  },
  strongfirstTestSfg2: {
    list:   (aid: number) => req<StrongfirstTestSfg2[]>(`/api/athletes/${aid}/strongfirst-test-sfg2`),
    create: (aid: number, d: NewStrongfirstTestSfg2) => req<StrongfirstTestSfg2>(`/api/athletes/${aid}/strongfirst-test-sfg2`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewStrongfirstTestSfg2) => req<StrongfirstTestSfg2>(`/api/athletes/${aid}/strongfirst-test-sfg2/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) => req<void>(`/api/athletes/${aid}/strongfirst-test-sfg2/${id}`, { method: 'DELETE' }),
  },
  strongfirstSs: {
    list:   (aid: number) => req<StrongfirstSs[]>(`/api/athletes/${aid}/strongfirst-ss`),
    create: (aid: number, d: NewStrongfirstSs) => req<StrongfirstSs>(`/api/athletes/${aid}/strongfirst-ss`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewStrongfirstSs) => req<StrongfirstSs>(`/api/athletes/${aid}/strongfirst-ss/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) => req<void>(`/api/athletes/${aid}/strongfirst-ss/${id}`, { method: 'DELETE' }),
  },
  strongfirstEtk: {
    list:   (aid: number) => req<StrongfirstEtk[]>(`/api/athletes/${aid}/strongfirst-etk`),
    create: (aid: number, d: NewStrongfirstEtk) => req<StrongfirstEtk>(`/api/athletes/${aid}/strongfirst-etk`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewStrongfirstEtk) => req<StrongfirstEtk>(`/api/athletes/${aid}/strongfirst-etk/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) => req<void>(`/api/athletes/${aid}/strongfirst-etk/${id}`, { method: 'DELETE' }),
  },
  strongfirstPm: {
    list:   (aid: number) => req<StrongfirstPm[]>(`/api/athletes/${aid}/strongfirst-pm`),
    create: (aid: number, d: NewStrongfirstPm) => req<StrongfirstPm>(`/api/athletes/${aid}/strongfirst-pm`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewStrongfirstPm) => req<StrongfirstPm>(`/api/athletes/${aid}/strongfirst-pm/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) => req<void>(`/api/athletes/${aid}/strongfirst-pm/${id}`, { method: 'DELETE' }),
  },
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/api/client.ts
git commit -m "feat(api): add StrongFirst client methods"
```

---

### Task 8: StrongFirstPage

**Files:**
- Create: `frontend/src/pages/sections/StrongFirstPage.tsx`

- [ ] **Step 1: Create the complete page file**

```typescript
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { api } from '../../api/client'
import MeasurementHistory, { type Column } from '../../components/MeasurementHistory'
import TrendChart from '../../components/TrendChart'
import type {
  Athlete,
  StrongfirstTestSfg1, NewStrongfirstTestSfg1,
  StrongfirstTestSfg2, NewStrongfirstTestSfg2,
  StrongfirstSs, NewStrongfirstSs,
  StrongfirstEtk, NewStrongfirstEtk,
  StrongfirstPm, NewStrongfirstPm,
} from '@shared/types'

type SubTab = 'sfg1' | 'sfg2' | 'ss' | 'etk' | 'pm'
type View = 'insert' | 'history' | 'charts'

function parseHMS(val: string): number | undefined {
  const parts = val.trim().split(':').map(Number)
  if (parts.length < 2 || parts.length > 3 || parts.some(isNaN)) return undefined
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2]
  return parts[0] * 60 + parts[1]
}

function formatHMS(secs?: number | null): string {
  if (!secs) return ''
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = Math.round(secs % 60)
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

function checkSsStandard(sex: 'M' | 'F' | undefined, kg?: number, secs?: number) {
  if (!kg || !secs) return { simple: false, sinister: false }
  const simpleKg = sex === 'F' ? 24 : 32
  const sinisterKg = sex === 'F' ? 32 : 48
  return { simple: kg >= simpleKg && secs <= 1800, sinister: kg >= sinisterKg && secs <= 1200 }
}

type Sfg1Form = Omit<NewStrongfirstTestSfg1, 'snatch_time_s'> & { snatch_time_str: string }
type SsForm = Omit<NewStrongfirstSs, 'time_total_s'> & { time_total_str: string }

const today = new Date().toISOString().split('T')[0]
const EMPTY_SFG1: Sfg1Form = { date: today, snatch_time_str: '' }
const EMPTY_SFG2: NewStrongfirstTestSfg2 = { date: today }
const EMPTY_SS: SsForm = { date: today, swings_sets: 10, swings_reps_per_set: 10, tgu_reps_per_side: 5, time_total_str: '' }
const EMPTY_ETK: NewStrongfirstEtk = { date: today, ladder_rungs: 3, ladder_sets: 5 }
const EMPTY_PM: NewStrongfirstPm = { date: today, swing_sets: 10, swing_reps_per_set: 10, tgu_reps_per_side: 5 }

const SFG1_COLS: Column<StrongfirstTestSfg1>[] = [
  { key: 'kb_weight_kg', label: 'KB', format: v => v ? `${v} kg` : '—' },
  { key: 'snatch_reps', label: 'Snatch', format: v => v != null ? `${v} reps` : '—' },
  { key: 'snatch_time_s', label: 'Tempo', format: v => formatHMS(v as number) || '—' },
  { key: 'overall_pass', label: 'Esito', format: v => v === 1 ? '✓ PASS' : '✗ FAIL' },
]
const SFG2_COLS: Column<StrongfirstTestSfg2>[] = [
  { key: 'kb_weight_kg', label: 'KB', format: v => v ? `${v} kg` : '—' },
  { key: 'double_kb_weight_kg', label: 'KB×2', format: v => v ? `${v} kg` : '—' },
  { key: 'overall_pass', label: 'Esito', format: v => v === 1 ? '✓ PASS' : '✗ FAIL' },
]
const SS_COLS: Column<StrongfirstSs>[] = [
  { key: 'kb_weight_kg', label: 'KB', format: v => v ? `${v} kg` : '—' },
  { key: 'time_total_s', label: 'Tempo', format: v => formatHMS(v as number) || '—' },
  { key: 'swings_sets', label: 'Swing sets', format: v => v != null ? `${v}` : '—' },
  { key: 'tgu_reps_per_side', label: 'TGU/lato', format: v => v != null ? `${v}` : '—' },
]
const ETK_COLS: Column<StrongfirstEtk>[] = [
  { key: 'kb_weight_kg', label: 'KB', format: v => v ? `${v} kg` : '—' },
  { key: 'ladder_rungs', label: 'Rungs', format: v => v != null ? `${v}` : '—' },
  { key: 'ladder_sets', label: 'Sets', format: v => v != null ? `${v}` : '—' },
  { key: 'swing_sets', label: 'Swing', format: v => v != null ? `${v} sets` : '—' },
]
const PM_COLS: Column<StrongfirstPm>[] = [
  { key: 'kb_weight_kg', label: 'KB', format: v => v ? `${v} kg` : '—' },
  { key: 'swing_sets', label: 'Swing sets', format: v => v != null ? `${v}` : '—' },
  { key: 'swing_reps_per_set', label: 'Reps/set', format: v => v != null ? `${v}` : '—' },
  { key: 'tgu_reps_per_side', label: 'TGU/lato', format: v => v != null ? `${v}` : '—' },
]

const SUB_TABS: { id: SubTab; label: string }[] = [
  { id: 'sfg1', label: 'Test SFG1' },
  { id: 'sfg2', label: 'Test SFG2' },
  { id: 'ss',   label: 'Simple & Sinister' },
  { id: 'etk',  label: 'ETK' },
  { id: 'pm',   label: 'Program Minimum' },
]
const VIEW_TABS: { id: View; label: string }[] = [
  { id: 'insert',  label: 'Inserisci' },
  { id: 'history', label: 'Storico' },
  { id: 'charts',  label: 'Grafici' },
]

export default function StrongFirstPage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)
  const [athlete, setAthlete] = useState<Athlete | null>(null)
  const [subTab, setSubTab] = useState<SubTab>('sfg1')
  const [view, setView] = useState<View>('insert')
  const [saving, setSaving] = useState(false)

  const [sfg1List, setSfg1List] = useState<StrongfirstTestSfg1[]>([])
  const [sfg2List, setSfg2List] = useState<StrongfirstTestSfg2[]>([])
  const [ssList,   setSsList]   = useState<StrongfirstSs[]>([])
  const [etkList,  setEtkList]  = useState<StrongfirstEtk[]>([])
  const [pmList,   setPmList]   = useState<StrongfirstPm[]>([])

  const [sfg1Form, setSfg1Form] = useState<Sfg1Form>({ ...EMPTY_SFG1 })
  const [sfg2Form, setSfg2Form] = useState<NewStrongfirstTestSfg2>({ ...EMPTY_SFG2 })
  const [ssForm,   setSsForm]   = useState<SsForm>({ ...EMPTY_SS })
  const [etkForm,  setEtkForm]  = useState<NewStrongfirstEtk>({ ...EMPTY_ETK })
  const [pmForm,   setPmForm]   = useState<NewStrongfirstPm>({ ...EMPTY_PM })

  const [sfg1EditId, setSfg1EditId] = useState<number | null>(null)
  const [sfg2EditId, setSfg2EditId] = useState<number | null>(null)
  const [ssEditId,   setSsEditId]   = useState<number | null>(null)
  const [etkEditId,  setEtkEditId]  = useState<number | null>(null)
  const [pmEditId,   setPmEditId]   = useState<number | null>(null)

  useEffect(() => {
    api.athletes.get(athleteId).then(setAthlete)
    api.strongfirstTestSfg1.list(athleteId).then(setSfg1List)
    api.strongfirstTestSfg2.list(athleteId).then(setSfg2List)
    api.strongfirstSs.list(athleteId).then(setSsList)
    api.strongfirstEtk.list(athleteId).then(setEtkList)
    api.strongfirstPm.list(athleteId).then(setPmList)
  }, [athleteId])

  function switchTab(t: SubTab) { setSubTab(t); setView('insert') }

  const nv = (v: number | undefined | null) => v ?? ''

  // ── SFG1 ──
  async function saveSfg1() {
    setSaving(true)
    try {
      const payload: NewStrongfirstTestSfg1 = { ...sfg1Form, snatch_time_s: parseHMS(sfg1Form.snatch_time_str) }
      if (sfg1EditId) {
        const u = await api.strongfirstTestSfg1.update(athleteId, sfg1EditId, payload)
        setSfg1List(ms => ms.map(m => m.id === sfg1EditId ? u : m)); setSfg1EditId(null)
      } else {
        const c = await api.strongfirstTestSfg1.create(athleteId, payload)
        setSfg1List(ms => [c, ...ms])
      }
      setSfg1Form({ ...EMPTY_SFG1 }); setView('history')
    } finally { setSaving(false) }
  }
  function editSfg1(m: StrongfirstTestSfg1) {
    setSfg1Form({ date: m.date, kb_weight_kg: m.kb_weight_kg, body_weight_kg: m.body_weight_kg,
      snatch_reps: m.snatch_reps, snatch_time_str: formatHMS(m.snatch_time_s),
      tgu_pass: m.tgu_pass, press_pass: m.press_pass, deadlift_pass: m.deadlift_pass, notes: m.notes })
    setSfg1EditId(m.id); setView('insert')
  }
  async function delSfg1(mid: number) {
    await api.strongfirstTestSfg1.delete(athleteId, mid)
    setSfg1List(ms => ms.filter(m => m.id !== mid))
  }

  // ── SFG2 ──
  async function saveSfg2() {
    setSaving(true)
    try {
      if (sfg2EditId) {
        const u = await api.strongfirstTestSfg2.update(athleteId, sfg2EditId, sfg2Form)
        setSfg2List(ms => ms.map(m => m.id === sfg2EditId ? u : m)); setSfg2EditId(null)
      } else {
        const c = await api.strongfirstTestSfg2.create(athleteId, sfg2Form)
        setSfg2List(ms => [c, ...ms])
      }
      setSfg2Form({ ...EMPTY_SFG2 }); setView('history')
    } finally { setSaving(false) }
  }
  function editSfg2(m: StrongfirstTestSfg2) {
    setSfg2Form({ date: m.date, kb_weight_kg: m.kb_weight_kg, double_kb_weight_kg: m.double_kb_weight_kg,
      body_weight_kg: m.body_weight_kg, snatch_pass: m.snatch_pass, tgu_pass: m.tgu_pass,
      press_pass: m.press_pass, double_press_pass: m.double_press_pass,
      double_front_squat_pass: m.double_front_squat_pass, pistol_squat_pass: m.pistol_squat_pass,
      double_cj_pass: m.double_cj_pass, notes: m.notes })
    setSfg2EditId(m.id); setView('insert')
  }
  async function delSfg2(mid: number) {
    await api.strongfirstTestSfg2.delete(athleteId, mid)
    setSfg2List(ms => ms.filter(m => m.id !== mid))
  }

  // ── S&S ──
  async function saveSs() {
    setSaving(true)
    try {
      const payload: NewStrongfirstSs = { ...ssForm, time_total_s: parseHMS(ssForm.time_total_str) }
      if (ssEditId) {
        const u = await api.strongfirstSs.update(athleteId, ssEditId, payload)
        setSsList(ms => ms.map(m => m.id === ssEditId ? u : m)); setSsEditId(null)
      } else {
        const c = await api.strongfirstSs.create(athleteId, payload)
        setSsList(ms => [c, ...ms])
      }
      setSsForm({ ...EMPTY_SS }); setView('history')
    } finally { setSaving(false) }
  }
  function editSs(m: StrongfirstSs) {
    setSsForm({ date: m.date, kb_weight_kg: m.kb_weight_kg, swings_sets: m.swings_sets,
      swings_reps_per_set: m.swings_reps_per_set, tgu_reps_per_side: m.tgu_reps_per_side,
      time_total_str: formatHMS(m.time_total_s), notes: m.notes })
    setSsEditId(m.id); setView('insert')
  }
  async function delSs(mid: number) {
    await api.strongfirstSs.delete(athleteId, mid)
    setSsList(ms => ms.filter(m => m.id !== mid))
  }

  // ── ETK ──
  async function saveEtk() {
    setSaving(true)
    try {
      if (etkEditId) {
        const u = await api.strongfirstEtk.update(athleteId, etkEditId, etkForm)
        setEtkList(ms => ms.map(m => m.id === etkEditId ? u : m)); setEtkEditId(null)
      } else {
        const c = await api.strongfirstEtk.create(athleteId, etkForm)
        setEtkList(ms => [c, ...ms])
      }
      setEtkForm({ ...EMPTY_ETK }); setView('history')
    } finally { setSaving(false) }
  }
  function editEtk(m: StrongfirstEtk) {
    setEtkForm({ date: m.date, kb_weight_kg: m.kb_weight_kg, ladder_rungs: m.ladder_rungs,
      ladder_sets: m.ladder_sets, pullup_sets: m.pullup_sets, pullup_reps: m.pullup_reps,
      swing_sets: m.swing_sets, swing_reps_per_set: m.swing_reps_per_set, notes: m.notes })
    setEtkEditId(m.id); setView('insert')
  }
  async function delEtk(mid: number) {
    await api.strongfirstEtk.delete(athleteId, mid)
    setEtkList(ms => ms.filter(m => m.id !== mid))
  }

  // ── PM ──
  async function savePm() {
    setSaving(true)
    try {
      if (pmEditId) {
        const u = await api.strongfirstPm.update(athleteId, pmEditId, pmForm)
        setPmList(ms => ms.map(m => m.id === pmEditId ? u : m)); setPmEditId(null)
      } else {
        const c = await api.strongfirstPm.create(athleteId, pmForm)
        setPmList(ms => [c, ...ms])
      }
      setPmForm({ ...EMPTY_PM }); setView('history')
    } finally { setSaving(false) }
  }
  function editPm(m: StrongfirstPm) {
    setPmForm({ date: m.date, kb_weight_kg: m.kb_weight_kg, swing_sets: m.swing_sets,
      swing_reps_per_set: m.swing_reps_per_set, tgu_reps_per_side: m.tgu_reps_per_side, notes: m.notes })
    setPmEditId(m.id); setView('insert')
  }
  async function delPm(mid: number) {
    await api.strongfirstPm.delete(athleteId, mid)
    setPmList(ms => ms.filter(m => m.id !== mid))
  }

  const tabBtn = (id: SubTab) => ({
    padding: '6px 14px', borderRadius: 'var(--radius-md)', border: 'none',
    fontSize: '0.8rem', fontWeight: 500, cursor: 'pointer',
    background: subTab === id ? 'rgba(232,184,75,0.15)' : 'var(--bg-card)',
    color: subTab === id ? '#e8b84b' : 'var(--text-secondary)',
  } as React.CSSProperties)

  const viewBtn = (id: View) => ({
    padding: '6px 16px', borderRadius: 'var(--radius-md)', border: 'none',
    fontSize: '0.82rem', fontWeight: 500, cursor: 'pointer',
    background: view === id ? 'rgba(240,176,64,0.15)' : 'var(--bg-card)',
    color: view === id ? 'var(--accent-meso)' : 'var(--text-secondary)',
  } as React.CSSProperties)

  const passChk = (checked: boolean, onChange: (v: number) => void, label: string) => (
    <div className="field-group" style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
      <input type="checkbox" checked={checked} onChange={e => onChange(e.target.checked ? 1 : 0)} />
      <label>{label}</label>
    </div>
  )

  const rev = <T,>(arr: T[]) => [...arr].reverse()

  return (
    <div>
      <div style={{ display: 'flex', gap: 4, marginBottom: 16, flexWrap: 'wrap' }}>
        {SUB_TABS.map(t => <button key={t.id} onClick={() => switchTab(t.id)} style={tabBtn(t.id)}>{t.label}</button>)}
      </div>
      <div style={{ display: 'flex', gap: 6, marginBottom: 20 }}>
        {VIEW_TABS.map(t => <button key={t.id} onClick={() => setView(t.id)} style={viewBtn(t.id)}>{t.label}</button>)}
      </div>

      {/* ── SFG1 ── */}
      {subTab === 'sfg1' && view === 'insert' && (
        <div>
          <div className="form-section">
            <div className="form-section-title">Test SFG1</div>
            <div className="form-grid">
              <div className="field-group"><label>Data</label><input type="date" value={sfg1Form.date} onChange={e => setSfg1Form(f => ({ ...f, date: e.target.value }))} /></div>
              <div className="field-group"><label>KB (kg)</label><input type="number" step="0.5" value={nv(sfg1Form.kb_weight_kg)} onChange={e => setSfg1Form(f => ({ ...f, kb_weight_kg: e.target.value === '' ? undefined : +e.target.value }))} /></div>
              <div className="field-group"><label>Peso corporeo (kg)</label><input type="number" step="0.1" value={nv(sfg1Form.body_weight_kg)} onChange={e => setSfg1Form(f => ({ ...f, body_weight_kg: e.target.value === '' ? undefined : +e.target.value }))} /></div>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Snatch Test (100 reps / 5 min)</div>
            <div className="form-grid">
              <div className="field-group"><label>Reps</label><input type="number" step="1" min="0" max="100" value={nv(sfg1Form.snatch_reps)} onChange={e => setSfg1Form(f => ({ ...f, snatch_reps: e.target.value === '' ? undefined : +e.target.value }))} /></div>
              <div className="field-group"><label>Tempo (MM:SS)</label><input type="text" placeholder="5:00" value={sfg1Form.snatch_time_str} onChange={e => setSfg1Form(f => ({ ...f, snatch_time_str: e.target.value }))} /></div>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Skill Tests</div>
            <div className="form-grid">
              {passChk(sfg1Form.tgu_pass === 1, v => setSfg1Form(f => ({ ...f, tgu_pass: v })), 'TGU pass')}
              {passChk(sfg1Form.press_pass === 1, v => setSfg1Form(f => ({ ...f, press_pass: v })), 'Military Press pass')}
              {passChk(sfg1Form.deadlift_pass === 1, v => setSfg1Form(f => ({ ...f, deadlift_pass: v })), 'Deadlift pass')}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn btn-primary" onClick={saveSfg1} disabled={saving}><Save size={14} /> {saving ? 'Salvataggio...' : sfg1EditId ? 'Aggiorna' : 'Salva'}</button>
            {sfg1EditId && <button className="btn btn-ghost" onClick={() => { setSfg1EditId(null); setSfg1Form({ ...EMPTY_SFG1 }) }}>Annulla</button>}
          </div>
        </div>
      )}
      {subTab === 'sfg1' && view === 'history' && <MeasurementHistory measurements={sfg1List} columns={SFG1_COLS} onEdit={editSfg1} onDelete={delSfg1} />}
      {subTab === 'sfg1' && view === 'charts' && (
        <TrendChart dates={rev(sfg1List).map(m => m.date)} series={[{ label: 'Snatch reps', data: rev(sfg1List).map(m => m.snatch_reps ?? 0), color: '#e8b84b' }]} yLabel="reps" />
      )}

      {/* ── SFG2 ── */}
      {subTab === 'sfg2' && view === 'insert' && (
        <div>
          <div className="form-section">
            <div className="form-section-title">Test SFG2</div>
            <div className="form-grid">
              <div className="field-group"><label>Data</label><input type="date" value={sfg2Form.date} onChange={e => setSfg2Form(f => ({ ...f, date: e.target.value }))} /></div>
              <div className="field-group"><label>KB (kg)</label><input type="number" step="0.5" value={nv(sfg2Form.kb_weight_kg)} onChange={e => setSfg2Form(f => ({ ...f, kb_weight_kg: e.target.value === '' ? undefined : +e.target.value }))} /></div>
              <div className="field-group"><label>KB doppio (kg)</label><input type="number" step="0.5" value={nv(sfg2Form.double_kb_weight_kg)} onChange={e => setSfg2Form(f => ({ ...f, double_kb_weight_kg: e.target.value === '' ? undefined : +e.target.value }))} /></div>
              <div className="field-group"><label>Peso corporeo (kg)</label><input type="number" step="0.1" value={nv(sfg2Form.body_weight_kg)} onChange={e => setSfg2Form(f => ({ ...f, body_weight_kg: e.target.value === '' ? undefined : +e.target.value }))} /></div>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Skill Tests</div>
            <div className="form-grid">
              {passChk(sfg2Form.snatch_pass === 1, v => setSfg2Form(f => ({ ...f, snatch_pass: v })), 'Snatch pass')}
              {passChk(sfg2Form.tgu_pass === 1, v => setSfg2Form(f => ({ ...f, tgu_pass: v })), 'TGU pass')}
              {passChk(sfg2Form.press_pass === 1, v => setSfg2Form(f => ({ ...f, press_pass: v })), 'Military Press pass')}
              {passChk(sfg2Form.double_press_pass === 1, v => setSfg2Form(f => ({ ...f, double_press_pass: v })), 'Double Press pass')}
              {passChk(sfg2Form.double_front_squat_pass === 1, v => setSfg2Form(f => ({ ...f, double_front_squat_pass: v })), 'Double Front Squat pass')}
              {passChk(sfg2Form.pistol_squat_pass === 1, v => setSfg2Form(f => ({ ...f, pistol_squat_pass: v })), 'Pistol Squat pass')}
              {passChk(sfg2Form.double_cj_pass === 1, v => setSfg2Form(f => ({ ...f, double_cj_pass: v })), 'Double C&J pass')}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn btn-primary" onClick={saveSfg2} disabled={saving}><Save size={14} /> {saving ? 'Salvataggio...' : sfg2EditId ? 'Aggiorna' : 'Salva'}</button>
            {sfg2EditId && <button className="btn btn-ghost" onClick={() => { setSfg2EditId(null); setSfg2Form({ ...EMPTY_SFG2 }) }}>Annulla</button>}
          </div>
        </div>
      )}
      {subTab === 'sfg2' && view === 'history' && <MeasurementHistory measurements={sfg2List} columns={SFG2_COLS} onEdit={editSfg2} onDelete={delSfg2} />}
      {subTab === 'sfg2' && view === 'charts' && (
        <TrendChart dates={rev(sfg2List).map(m => m.date)} series={[{ label: 'Overall Pass', data: rev(sfg2List).map(m => m.overall_pass ?? 0), color: '#e8b84b' }]} />
      )}

      {/* ── S&S ── */}
      {subTab === 'ss' && view === 'insert' && (
        <div>
          <div className="form-section">
            <div className="form-section-title">Simple & Sinister</div>
            <div className="form-grid">
              <div className="field-group"><label>Data</label><input type="date" value={ssForm.date} onChange={e => setSsForm(f => ({ ...f, date: e.target.value }))} /></div>
              <div className="field-group"><label>KB (kg)</label><input type="number" step="0.5" value={nv(ssForm.kb_weight_kg)} onChange={e => setSsForm(f => ({ ...f, kb_weight_kg: e.target.value === '' ? undefined : +e.target.value }))} /></div>
              <div className="field-group"><label>Tempo totale (MM:SS)</label><input type="text" placeholder="20:00" value={ssForm.time_total_str} onChange={e => setSsForm(f => ({ ...f, time_total_str: e.target.value }))} /></div>
              <div className="field-group"><label>Swing sets</label><input type="number" step="1" value={nv(ssForm.swings_sets)} onChange={e => setSsForm(f => ({ ...f, swings_sets: e.target.value === '' ? undefined : +e.target.value }))} /></div>
              <div className="field-group"><label>Reps/set</label><input type="number" step="1" value={nv(ssForm.swings_reps_per_set)} onChange={e => setSsForm(f => ({ ...f, swings_reps_per_set: e.target.value === '' ? undefined : +e.target.value }))} /></div>
              <div className="field-group"><label>TGU per lato</label><input type="number" step="1" value={nv(ssForm.tgu_reps_per_side)} onChange={e => setSsForm(f => ({ ...f, tgu_reps_per_side: e.target.value === '' ? undefined : +e.target.value }))} /></div>
            </div>
          </div>
          {ssForm.kb_weight_kg && ssForm.time_total_str && (() => {
            const std = checkSsStandard(athlete?.sex, ssForm.kb_weight_kg, parseHMS(ssForm.time_total_str))
            const badge = (label: string, ok: boolean) => (
              <span style={{ padding: '4px 12px', borderRadius: 'var(--radius-md)', fontSize: '0.8rem', fontWeight: 600,
                background: ok ? 'rgba(80,200,96,0.15)' : 'rgba(90,90,114,0.15)', color: ok ? '#50c860' : 'var(--text-muted)' }}>
                {ok ? `✓ ${label}` : `${label} ✗`}
              </span>
            )
            return <div style={{ display: 'flex', gap: 10, marginBottom: 16 }}>{badge('Simple', std.simple)}{badge('Sinister', std.sinister)}</div>
          })()}
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn btn-primary" onClick={saveSs} disabled={saving}><Save size={14} /> {saving ? 'Salvataggio...' : ssEditId ? 'Aggiorna' : 'Salva'}</button>
            {ssEditId && <button className="btn btn-ghost" onClick={() => { setSsEditId(null); setSsForm({ ...EMPTY_SS }) }}>Annulla</button>}
          </div>
        </div>
      )}
      {subTab === 'ss' && view === 'history' && <MeasurementHistory measurements={ssList} columns={SS_COLS} onEdit={editSs} onDelete={delSs} />}
      {subTab === 'ss' && view === 'charts' && (
        <TrendChart dates={rev(ssList).map(m => m.date)} series={[{ label: 'KB (kg)', data: rev(ssList).map(m => m.kb_weight_kg ?? 0), color: '#e8b84b' }]} yLabel="kg" />
      )}

      {/* ── ETK ── */}
      {subTab === 'etk' && view === 'insert' && (
        <div>
          <div className="form-section">
            <div className="form-section-title">Enter the Kettlebell / Rite of Passage</div>
            <div className="form-grid">
              <div className="field-group"><label>Data</label><input type="date" value={etkForm.date} onChange={e => setEtkForm(f => ({ ...f, date: e.target.value }))} /></div>
              <div className="field-group"><label>KB (kg)</label><input type="number" step="0.5" value={nv(etkForm.kb_weight_kg)} onChange={e => setEtkForm(f => ({ ...f, kb_weight_kg: e.target.value === '' ? undefined : +e.target.value }))} /></div>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Press Ladder</div>
            <div className="form-grid">
              <div className="field-group"><label>Rungs</label><input type="number" step="1" min="1" value={nv(etkForm.ladder_rungs)} onChange={e => setEtkForm(f => ({ ...f, ladder_rungs: e.target.value === '' ? undefined : +e.target.value }))} /></div>
              <div className="field-group"><label>Sets</label><input type="number" step="1" min="1" value={nv(etkForm.ladder_sets)} onChange={e => setEtkForm(f => ({ ...f, ladder_sets: e.target.value === '' ? undefined : +e.target.value }))} /></div>
            </div>
            {etkForm.ladder_rungs && etkForm.ladder_sets && (
              <div style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 6 }}>
                Totale press: {Array.from({ length: etkForm.ladder_rungs }, (_, i) => i + 1).reduce((a, b) => a + b, 0) * etkForm.ladder_sets} reps
              </div>
            )}
          </div>
          <div className="form-section">
            <div className="form-section-title">Pull-up</div>
            <div className="form-grid">
              <div className="field-group"><label>Sets</label><input type="number" step="1" value={nv(etkForm.pullup_sets)} onChange={e => setEtkForm(f => ({ ...f, pullup_sets: e.target.value === '' ? undefined : +e.target.value }))} /></div>
              <div className="field-group"><label>Reps</label><input type="number" step="1" value={nv(etkForm.pullup_reps)} onChange={e => setEtkForm(f => ({ ...f, pullup_reps: e.target.value === '' ? undefined : +e.target.value }))} /></div>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Swing</div>
            <div className="form-grid">
              <div className="field-group"><label>Sets</label><input type="number" step="1" value={nv(etkForm.swing_sets)} onChange={e => setEtkForm(f => ({ ...f, swing_sets: e.target.value === '' ? undefined : +e.target.value }))} /></div>
              <div className="field-group"><label>Reps/set</label><input type="number" step="1" value={nv(etkForm.swing_reps_per_set)} onChange={e => setEtkForm(f => ({ ...f, swing_reps_per_set: e.target.value === '' ? undefined : +e.target.value }))} /></div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn btn-primary" onClick={saveEtk} disabled={saving}><Save size={14} /> {saving ? 'Salvataggio...' : etkEditId ? 'Aggiorna' : 'Salva'}</button>
            {etkEditId && <button className="btn btn-ghost" onClick={() => { setEtkEditId(null); setEtkForm({ ...EMPTY_ETK }) }}>Annulla</button>}
          </div>
        </div>
      )}
      {subTab === 'etk' && view === 'history' && <MeasurementHistory measurements={etkList} columns={ETK_COLS} onEdit={editEtk} onDelete={delEtk} />}
      {subTab === 'etk' && view === 'charts' && (
        <TrendChart dates={rev(etkList).map(m => m.date)} series={[{ label: 'KB (kg)', data: rev(etkList).map(m => m.kb_weight_kg ?? 0), color: '#e8b84b' }]} yLabel="kg" />
      )}

      {/* ── PM ── */}
      {subTab === 'pm' && view === 'insert' && (
        <div>
          <div className="form-section">
            <div className="form-section-title">Program Minimum</div>
            <div className="form-grid">
              <div className="field-group"><label>Data</label><input type="date" value={pmForm.date} onChange={e => setPmForm(f => ({ ...f, date: e.target.value }))} /></div>
              <div className="field-group"><label>KB (kg)</label><input type="number" step="0.5" value={nv(pmForm.kb_weight_kg)} onChange={e => setPmForm(f => ({ ...f, kb_weight_kg: e.target.value === '' ? undefined : +e.target.value }))} /></div>
              <div className="field-group"><label>Swing sets</label><input type="number" step="1" value={nv(pmForm.swing_sets)} onChange={e => setPmForm(f => ({ ...f, swing_sets: e.target.value === '' ? undefined : +e.target.value }))} /></div>
              <div className="field-group"><label>Reps/set</label><input type="number" step="1" value={nv(pmForm.swing_reps_per_set)} onChange={e => setPmForm(f => ({ ...f, swing_reps_per_set: e.target.value === '' ? undefined : +e.target.value }))} /></div>
              <div className="field-group"><label>TGU per lato</label><input type="number" step="1" value={nv(pmForm.tgu_reps_per_side)} onChange={e => setPmForm(f => ({ ...f, tgu_reps_per_side: e.target.value === '' ? undefined : +e.target.value }))} /></div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn btn-primary" onClick={savePm} disabled={saving}><Save size={14} /> {saving ? 'Salvataggio...' : pmEditId ? 'Aggiorna' : 'Salva'}</button>
            {pmEditId && <button className="btn btn-ghost" onClick={() => { setPmEditId(null); setPmForm({ ...EMPTY_PM }) }}>Annulla</button>}
          </div>
        </div>
      )}
      {subTab === 'pm' && view === 'history' && <MeasurementHistory measurements={pmList} columns={PM_COLS} onEdit={editPm} onDelete={delPm} />}
      {subTab === 'pm' && view === 'charts' && (
        <TrendChart dates={rev(pmList).map(m => m.date)} series={[{ label: 'KB (kg)', data: rev(pmList).map(m => m.kb_weight_kg ?? 0), color: '#e8b84b' }]} yLabel="kg" />
      )}
    </div>
  )
}
```

- [ ] **Step 2: Run TypeScript check**

```bash
cd frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Commit**

```bash
git add frontend/src/pages/sections/StrongFirstPage.tsx
git commit -m "feat(frontend): add StrongFirstPage with SFG1/SFG2/SS/ETK/PM sub-tabs"
```

---

### Task 9: Navigation

**Files:**
- Modify: `frontend/src/components/SectionTabs.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Add StrongFirst tab to `SectionTabs.tsx`**

Add `Sword` to the lucide-react import:

```typescript
import { Activity, Scale, Dumbbell, Heart, Zap, Wind, Ruler, Brain, Timer, Sword } from 'lucide-react'
```

Add entry to `SECTIONS` array after the `running` entry:

```typescript
  { id: 'strongfirst', label: 'StrongFirst', icon: Sword, color: '#e8b84b' },
```

- [ ] **Step 2: Add route to `App.tsx`**

Add import after `RunningPage` import:

```typescript
import StrongFirstPage from './pages/sections/StrongFirstPage'
```

Add route inside the athletes nested routes after `<Route path="running" element={<RunningPage />} />`:

```typescript
        <Route path="strongfirst" element={<StrongFirstPage />} />
```

- [ ] **Step 3: Run TypeScript check**

```bash
cd frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 4: Run all backend tests**

```bash
cd backend && npm test
```

Expected: all tests pass.

- [ ] **Step 5: Commit**

```bash
git add frontend/src/components/SectionTabs.tsx frontend/src/App.tsx
git commit -m "feat(nav): add StrongFirst tab and route"
```
