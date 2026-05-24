# Running Section + Speed 100m/400m — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Add 100m/400m sprint fields to SpeedPage and create a full "Corsa" section with best times (HH:MM:SS), HR parameters, auto-calculated training zones (Friel/Karvonen/% FC max) and dual VO2max estimation (Uth + VDOT).

**Architecture:** Backend: SQLite migration for `speed_measurements` + new `running_measurements` table, standard CRUD router for running. Frontend: no derived values stored—zones and VO2max computed live on the client from form state.

**Tech Stack:** Express + better-sqlite3 + Zod (backend), React + TypeScript + Vite (frontend), shared types in `shared/types.ts`.

---

## File Map

| Action | Path |
|--------|------|
| Modify | `backend/src/db/schema.ts` |
| Modify | `backend/src/routes/speed.ts` |
| Create | `backend/src/routes/running.ts` |
| Modify | `backend/src/app.ts` |
| Modify | `shared/types.ts` |
| Modify | `frontend/src/api/client.ts` |
| Modify | `frontend/src/pages/sections/SpeedPage.tsx` |
| Modify | `frontend/src/components/SectionTabs.tsx` |
| Modify | `frontend/src/App.tsx` |
| Create | `frontend/src/pages/sections/RunningPage.tsx` |
| Create | `backend/tests/running.test.ts` |

---

## Task 1: DB schema — running table + speed migration

**Files:**
- Modify: `backend/src/db/schema.ts`

- [ ] **Step 1: Add `running_measurements` to SCHEMA_SQL and migration block**

Replace the entire file with:

```typescript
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
    created_at TEXT DEFAULT (datetime('now')),
    updated_at TEXT DEFAULT (datetime('now'))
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
    id                INTEGER PRIMARY KEY AUTOINCREMENT,
    athlete_id        INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    date              TEXT NOT NULL,
    sit_reach_cm      REAL,
    hip_mobility      INTEGER,
    shoulder_mobility INTEGER,
    notes             TEXT
  );

  CREATE TABLE IF NOT EXISTS speed_measurements (
    id                 INTEGER PRIMARY KEY AUTOINCREMENT,
    athlete_id         INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
    date               TEXT NOT NULL,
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
    waist_cm        REAL, hips_cm         REAL,
    arm_cm          REAL, thigh_cm        REAL,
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
`

export function initDb(dbPath?: string): Database.Database {
  const resolvedPath = dbPath ?? path.join(process.cwd(), 'bioframe.db')
  const db = new Database(resolvedPath)
  db.pragma('journal_mode = WAL')
  db.pragma('foreign_keys = ON')
  db.exec(SCHEMA_SQL)
  // Migrate existing speed_measurements tables that pre-date the 100m/400m columns
  for (const col of ['sprint_100m_s', 'sprint_400m_s']) {
    try { db.exec(`ALTER TABLE speed_measurements ADD COLUMN ${col} REAL`) } catch {}
  }
  return db
}
```

- [ ] **Step 2: Commit**

```bash
git add backend/src/db/schema.ts
git commit -m "feat(db): add running_measurements table and speed 100m/400m columns"
```

---

## Task 2: Shared types

**Files:**
- Modify: `shared/types.ts`

- [ ] **Step 1: Add `sprint_100m_s`, `sprint_400m_s` to SpeedMeasurement and add RunningMeasurement**

In `shared/types.ts`, replace the `SpeedMeasurement` block and add the new type at the end:

```typescript
export interface SpeedMeasurement {
  id: number
  athlete_id: number
  date: string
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
```

- [ ] **Step 2: Commit**

```bash
git add shared/types.ts
git commit -m "feat(types): add sprint_100m/400m to SpeedMeasurement, add RunningMeasurement"
```

---

## Task 3: Backend — speed route update (100m + 400m)

**Files:**
- Modify: `backend/src/routes/speed.ts`

- [ ] **Step 1: Update Zod schema, INSERT and UPDATE queries**

Replace the entire file:

```typescript
import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'
import { calcWatts } from '../calculations/speed'

const schema = z.object({
  date: z.string(),
  body_weight_kg: z.number().positive(),
  sprint_10m_s: z.number().positive().optional(),
  sprint_30m_s: z.number().positive().optional(),
  sprint_60m_s: z.number().positive().optional(),
  sprint_100m_s: z.number().positive().optional(),
  sprint_400m_s: z.number().positive().optional(),
  vertical_jump_cm: z.number().positive().optional(),
  horizontal_jump_cm: z.number().positive().optional(),
  notes: z.string().optional(),
})

export default function speedRouter(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/speed', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM speed_measurements WHERE athlete_id = ? ORDER BY date DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/speed', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const watts_estimated = calcWatts(d.vertical_jump_cm, d.body_weight_kg)
    const result = db.prepare(`
      INSERT INTO speed_measurements
        (athlete_id, date, sprint_10m_s, sprint_30m_s, sprint_60m_s, sprint_100m_s, sprint_400m_s,
         vertical_jump_cm, horizontal_jump_cm, watts_estimated, notes)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      req.params.athleteId, d.date,
      d.sprint_10m_s ?? null, d.sprint_30m_s ?? null, d.sprint_60m_s ?? null,
      d.sprint_100m_s ?? null, d.sprint_400m_s ?? null,
      d.vertical_jump_cm ?? null, d.horizontal_jump_cm ?? null,
      watts_estimated, d.notes ?? null
    )
    res.status(201).json(db.prepare('SELECT * FROM speed_measurements WHERE id = ?').get(result.lastInsertRowid))
  })

  router.put('/:athleteId/speed/:id', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const watts_estimated = calcWatts(d.vertical_jump_cm, d.body_weight_kg)
    const result = db.prepare(`
      UPDATE speed_measurements SET
        date=?, sprint_10m_s=?, sprint_30m_s=?, sprint_60m_s=?, sprint_100m_s=?, sprint_400m_s=?,
        vertical_jump_cm=?, horizontal_jump_cm=?, watts_estimated=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(
      d.date,
      d.sprint_10m_s ?? null, d.sprint_30m_s ?? null, d.sprint_60m_s ?? null,
      d.sprint_100m_s ?? null, d.sprint_400m_s ?? null,
      d.vertical_jump_cm ?? null, d.horizontal_jump_cm ?? null,
      watts_estimated, d.notes ?? null,
      req.params.id, req.params.athleteId
    )
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM speed_measurements WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/speed/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM speed_measurements WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
```

- [ ] **Step 2: Commit**

```bash
git add backend/src/routes/speed.ts
git commit -m "feat(speed): add 100m and 400m sprint fields"
```

---

## Task 4: Backend — running route (new)

**Files:**
- Create: `backend/src/routes/running.ts`

- [ ] **Step 1: Write the failing test first** (see Task 6 — do Task 6 before this step's implementation)

Skip to Task 6, write the test, run it to confirm it fails, then come back here.

- [ ] **Step 2: Create `backend/src/routes/running.ts`**

```typescript
import { Router } from 'express'
import { z } from 'zod'
import type Database from 'better-sqlite3'

const schema = z.object({
  date: z.string(),
  dist_5000m_s: z.number().positive().optional(),
  dist_10km_s: z.number().positive().optional(),
  dist_half_s: z.number().positive().optional(),
  dist_marathon_s: z.number().positive().optional(),
  fc_max: z.number().positive().optional(),
  fc_rest: z.number().positive().optional(),
  threshold_aerobic: z.number().positive().optional(),
  threshold_anaerobic: z.number().positive().optional(),
  notes: z.string().optional(),
})

export default function runningRouter(db: Database.Database): Router {
  const router = Router()

  router.get('/:athleteId/running', (req, res) => {
    res.json(db.prepare(
      'SELECT * FROM running_measurements WHERE athlete_id = ? ORDER BY date DESC'
    ).all(req.params.athleteId))
  })

  router.post('/:athleteId/running', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      INSERT INTO running_measurements
        (athlete_id, date, dist_5000m_s, dist_10km_s, dist_half_s, dist_marathon_s,
         fc_max, fc_rest, threshold_aerobic, threshold_anaerobic, notes)
      VALUES (?,?,?,?,?,?,?,?,?,?,?)
    `).run(
      req.params.athleteId, d.date,
      d.dist_5000m_s ?? null, d.dist_10km_s ?? null,
      d.dist_half_s ?? null, d.dist_marathon_s ?? null,
      d.fc_max ?? null, d.fc_rest ?? null,
      d.threshold_aerobic ?? null, d.threshold_anaerobic ?? null,
      d.notes ?? null
    )
    res.status(201).json(
      db.prepare('SELECT * FROM running_measurements WHERE id = ?').get(result.lastInsertRowid)
    )
  })

  router.put('/:athleteId/running/:id', (req, res) => {
    const parse = schema.safeParse(req.body)
    if (!parse.success) return res.status(400).json({ error: parse.error.flatten() })
    const d = parse.data
    const result = db.prepare(`
      UPDATE running_measurements SET
        date=?, dist_5000m_s=?, dist_10km_s=?, dist_half_s=?, dist_marathon_s=?,
        fc_max=?, fc_rest=?, threshold_aerobic=?, threshold_anaerobic=?, notes=?
      WHERE id=? AND athlete_id=?
    `).run(
      d.date,
      d.dist_5000m_s ?? null, d.dist_10km_s ?? null,
      d.dist_half_s ?? null, d.dist_marathon_s ?? null,
      d.fc_max ?? null, d.fc_rest ?? null,
      d.threshold_aerobic ?? null, d.threshold_anaerobic ?? null,
      d.notes ?? null,
      req.params.id, req.params.athleteId
    )
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.json(db.prepare('SELECT * FROM running_measurements WHERE id = ?').get(req.params.id))
  })

  router.delete('/:athleteId/running/:id', (req, res) => {
    const result = db.prepare(
      'DELETE FROM running_measurements WHERE id = ? AND athlete_id = ?'
    ).run(req.params.id, req.params.athleteId)
    if (result.changes === 0) return res.status(404).json({ error: 'Non trovato' })
    res.status(204).send()
  })

  return router
}
```

- [ ] **Step 3: Commit**

```bash
git add backend/src/routes/running.ts
git commit -m "feat(running): add CRUD route for running measurements"
```

---

## Task 5: Backend — register running router in app.ts

**Files:**
- Modify: `backend/src/app.ts`

- [ ] **Step 1: Import and register the router**

Add to `backend/src/app.ts`:

```typescript
import runningRouter from './routes/running'
```

And inside `createApp`, after `wellnessRouter`:

```typescript
app.use('/api/athletes', runningRouter(db))
```

- [ ] **Step 2: Commit**

```bash
git add backend/src/app.ts
git commit -m "feat(app): register running router"
```

---

## Task 6: Backend tests — running CRUD

**Files:**
- Create: `backend/tests/running.test.ts`

- [ ] **Step 1: Write the test file**

```typescript
import { describe, it, expect, beforeEach } from 'vitest'
import request from 'supertest'
import { initDb } from '../src/db/schema'
import { createApp } from '../src/app'
import type Database from 'better-sqlite3'

let db: Database.Database
let app: ReturnType<typeof createApp>
let athleteId: number

beforeEach(async () => {
  db = initDb(':memory:')
  app = createApp(db)
  const res = await request(app).post('/api/athletes').send({ name: 'Test Runner' })
  athleteId = res.body.id
})

describe('GET /api/athletes/:id/running', () => {
  it('returns empty array initially', async () => {
    const res = await request(app).get(`/api/athletes/${athleteId}/running`)
    expect(res.status).toBe(200)
    expect(res.body).toEqual([])
  })
})

describe('POST /api/athletes/:id/running', () => {
  it('creates a running measurement with all fields', async () => {
    const res = await request(app)
      .post(`/api/athletes/${athleteId}/running`)
      .send({
        date: '2026-05-24',
        fc_max: 185,
        fc_rest: 52,
        threshold_anaerobic: 172,
        dist_5000m_s: 1200,
        dist_10km_s: 2580,
      })
    expect(res.status).toBe(201)
    expect(res.body.fc_max).toBe(185)
    expect(res.body.dist_5000m_s).toBe(1200)
    expect(res.body.threshold_anaerobic).toBe(172)
  })

  it('returns 400 when date is missing', async () => {
    const res = await request(app)
      .post(`/api/athletes/${athleteId}/running`)
      .send({ fc_max: 185 })
    expect(res.status).toBe(400)
  })

  it('creates measurement with only date (all optional fields)', async () => {
    const res = await request(app)
      .post(`/api/athletes/${athleteId}/running`)
      .send({ date: '2026-05-24' })
    expect(res.status).toBe(201)
    expect(res.body.fc_max).toBeNull()
  })
})

describe('PUT /api/athletes/:id/running/:measId', () => {
  it('updates fc_max', async () => {
    const create = await request(app)
      .post(`/api/athletes/${athleteId}/running`)
      .send({ date: '2026-05-24', fc_max: 185 })
    const measId = create.body.id
    const res = await request(app)
      .put(`/api/athletes/${athleteId}/running/${measId}`)
      .send({ date: '2026-05-24', fc_max: 190 })
    expect(res.status).toBe(200)
    expect(res.body.fc_max).toBe(190)
  })

  it('returns 404 for unknown id', async () => {
    const res = await request(app)
      .put(`/api/athletes/${athleteId}/running/9999`)
      .send({ date: '2026-05-24' })
    expect(res.status).toBe(404)
  })
})

describe('DELETE /api/athletes/:id/running/:measId', () => {
  it('deletes the measurement', async () => {
    const create = await request(app)
      .post(`/api/athletes/${athleteId}/running`)
      .send({ date: '2026-05-24', fc_max: 185 })
    const measId = create.body.id
    const del = await request(app).delete(`/api/athletes/${athleteId}/running/${measId}`)
    expect(del.status).toBe(204)
    const get = await request(app).get(`/api/athletes/${athleteId}/running`)
    expect(get.body).toHaveLength(0)
  })
})
```

- [ ] **Step 2: Run tests (expect failure before Task 4 route is created)**

```bash
cd backend && npm test -- running.test.ts
```

Expected: FAIL — `Cannot find module '../src/routes/running'` or 404 responses.

- [ ] **Step 3: After completing Tasks 4 and 5, run tests again**

```bash
cd backend && npm test -- running.test.ts
```

Expected: all tests PASS.

- [ ] **Step 4: Run full test suite to check no regressions**

```bash
cd backend && npm test
```

Expected: all tests PASS.

- [ ] **Step 5: Commit**

```bash
git add backend/tests/running.test.ts
git commit -m "test(running): add CRUD integration tests"
```

---

## Task 7: Frontend — api/client.ts

**Files:**
- Modify: `frontend/src/api/client.ts`

- [ ] **Step 1: Add RunningMeasurement import and running API object**

At the top of `frontend/src/api/client.ts`, add `RunningMeasurement, NewRunningMeasurement` to the existing import:

```typescript
import type {
  Athlete, NewAthlete,
  SomatotypeMeasurement, NewSomatotypeMeasurement,
  BodyCompositionMeasurement, NewBodyCompositionMeasurement,
  StrengthMeasurement, NewStrengthMeasurement,
  EnduranceMeasurement, NewEnduranceMeasurement,
  FlexibilityMeasurement, NewFlexibilityMeasurement,
  SpeedMeasurement, NewSpeedMeasurement,
  AnthropometryMeasurement, NewAnthropometryMeasurement,
  WellnessMeasurement, NewWellnessMeasurement,
  RunningMeasurement, NewRunningMeasurement,
} from '@shared/types'
```

Then add the `running` object at the end of the `api` export (after `wellness`):

```typescript
  running: {
    list:   (aid: number) => req<RunningMeasurement[]>(`/api/athletes/${aid}/running`),
    create: (aid: number, d: NewRunningMeasurement) =>
      req<RunningMeasurement>(`/api/athletes/${aid}/running`, { method: 'POST', body: JSON.stringify(d) }),
    update: (aid: number, id: number, d: NewRunningMeasurement) =>
      req<RunningMeasurement>(`/api/athletes/${aid}/running/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
    delete: (aid: number, id: number) =>
      req<void>(`/api/athletes/${aid}/running/${id}`, { method: 'DELETE' }),
  },
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/api/client.ts
git commit -m "feat(api): add running client methods"
```

---

## Task 8: Frontend — SpeedPage update (100m + 400m)

**Files:**
- Modify: `frontend/src/pages/sections/SpeedPage.tsx`

- [ ] **Step 1: Update EMPTY form, COLS, form section, and startEdit**

Make these targeted changes to `SpeedPage.tsx`:

**1a. Update `EMPTY`:**
```typescript
const EMPTY: SpeedForm = {
  date: new Date().toISOString().split('T')[0],
  body_weight_kg: 0,
  sprint_100m_s: undefined,
  sprint_400m_s: undefined,
}
```

**1b. Update `COLS` (replace existing):**
```typescript
const COLS: Column<SpeedMeasurement>[] = [
  { key: 'sprint_10m_s',  label: '10m',  format: v => v ? `${v}s` : '—' },
  { key: 'sprint_30m_s',  label: '30m',  format: v => v ? `${v}s` : '—' },
  { key: 'sprint_100m_s', label: '100m', format: v => v ? `${v}s` : '—' },
  { key: 'sprint_400m_s', label: '400m', format: v => v ? `${v}s` : '—' },
  { key: 'vertical_jump_cm', label: 'CMJ', format: v => v ? `${v} cm` : '—' },
  { key: 'watts_estimated',  label: 'Watt', format: v => v ? `${v} W` : '—' },
]
```

**1c. Update `startEdit` to include new fields:**
```typescript
function startEdit(m: SpeedMeasurement) {
  setForm({
    date: m.date, body_weight_kg: 0,
    sprint_10m_s: m.sprint_10m_s, sprint_30m_s: m.sprint_30m_s,
    sprint_60m_s: m.sprint_60m_s, sprint_100m_s: m.sprint_100m_s,
    sprint_400m_s: m.sprint_400m_s,
    vertical_jump_cm: m.vertical_jump_cm, horizontal_jump_cm: m.horizontal_jump_cm,
    notes: m.notes,
  })
  setEditId(m.id); setView('insert')
}
```

**1d. Add 100m and 400m inputs inside the existing "Sprint" `form-section`, after the 60m field:**
```tsx
<div className="field-group"><label>100m (s)</label><input type="number" step="0.01" value={form.sprint_100m_s ?? ''} onChange={setF('sprint_100m_s')} /></div>
<div className="field-group"><label>400m (s)</label><input type="number" step="0.01" value={form.sprint_400m_s ?? ''} onChange={setF('sprint_400m_s')} /></div>
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/pages/sections/SpeedPage.tsx
git commit -m "feat(speed): add 100m and 400m sprint fields to form and history"
```

---

## Task 9: Frontend — navigation (SectionTabs + App route)

**Files:**
- Modify: `frontend/src/components/SectionTabs.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Add Timer icon import and Corsa tab to SectionTabs**

In `SectionTabs.tsx`, add `Timer` to the lucide-react import:
```typescript
import { Activity, Scale, Dumbbell, Heart, Zap, Wind, Ruler, Brain, Timer } from 'lucide-react'
```

Add to the `SECTIONS` array (after `wellness`):
```typescript
{ id: 'running', label: 'Corsa', icon: Timer, color: '#f06292' },
```

- [ ] **Step 2: Add route to App.tsx**

In `App.tsx`, add import:
```typescript
import RunningPage from './pages/sections/RunningPage'
```

Add nested route inside `<Route path="/athletes/:id">` after the wellness route:
```tsx
<Route path="running" element={<RunningPage />} />
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/components/SectionTabs.tsx frontend/src/App.tsx
git commit -m "feat(nav): add Corsa tab and running route"
```

---

## Task 10: Frontend — RunningPage

**Files:**
- Create: `frontend/src/pages/sections/RunningPage.tsx`

- [ ] **Step 1: Create the full RunningPage component**

```typescript
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { api } from '../../api/client'
import SubTabs from '../../components/SubTabs'
import MeasurementHistory, { type Column } from '../../components/MeasurementHistory'
import TrendChart from '../../components/TrendChart'
import type { RunningMeasurement, NewRunningMeasurement } from '@shared/types'

type View = 'insert' | 'history' | 'charts'

// ─── helpers ────────────────────────────────────────────────────────────────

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

// ─── zone calculation ────────────────────────────────────────────────────────

type Zone = { name: string; min: number; max: number; color: string }
type ZoneResult = { zones: Zone[]; method: string }

function calcZones(fcMax?: number, fcRest?: number, lthr?: number): ZoneResult | null {
  if (lthr) {
    return {
      method: 'Friel LTHR',
      zones: [
        { name: 'Z1 – Recupero Attivo',   min: 0,                        max: Math.round(lthr * 0.84), color: '#4a8fdd' },
        { name: 'Z2 – Base Aerobica',      min: Math.round(lthr * 0.85), max: Math.round(lthr * 0.89), color: '#50c860' },
        { name: 'Z3 – Aerobica Sviluppo',  min: Math.round(lthr * 0.90), max: Math.round(lthr * 0.94), color: '#f0b040' },
        { name: 'Z4 – Soglia Lattato',     min: Math.round(lthr * 0.95), max: Math.round(lthr * 0.99), color: '#e07020' },
        { name: 'Z5 – VO2max',             min: Math.round(lthr * 1.00), max: fcMax ?? Math.round(lthr * 1.06), color: '#e05252' },
      ],
    }
  }
  if (fcMax && fcRest) {
    const hrr = fcMax - fcRest
    return {
      method: 'Karvonen (HRR)',
      zones: [
        { name: 'Z1 – Recupero Attivo',   min: Math.round(fcRest + 0.50 * hrr), max: Math.round(fcRest + 0.60 * hrr), color: '#4a8fdd' },
        { name: 'Z2 – Base Aerobica',      min: Math.round(fcRest + 0.60 * hrr), max: Math.round(fcRest + 0.70 * hrr), color: '#50c860' },
        { name: 'Z3 – Aerobica Sviluppo',  min: Math.round(fcRest + 0.70 * hrr), max: Math.round(fcRest + 0.80 * hrr), color: '#f0b040' },
        { name: 'Z4 – Soglia Lattato',     min: Math.round(fcRest + 0.80 * hrr), max: Math.round(fcRest + 0.90 * hrr), color: '#e07020' },
        { name: 'Z5 – VO2max',             min: Math.round(fcRest + 0.90 * hrr), max: fcMax,                           color: '#e05252' },
      ],
    }
  }
  if (fcMax) {
    return {
      method: '% FC max',
      zones: [
        { name: 'Z1 – Recupero Attivo',   min: Math.round(fcMax * 0.50), max: Math.round(fcMax * 0.60), color: '#4a8fdd' },
        { name: 'Z2 – Base Aerobica',      min: Math.round(fcMax * 0.60), max: Math.round(fcMax * 0.70), color: '#50c860' },
        { name: 'Z3 – Aerobica Sviluppo',  min: Math.round(fcMax * 0.70), max: Math.round(fcMax * 0.80), color: '#f0b040' },
        { name: 'Z4 – Soglia Lattato',     min: Math.round(fcMax * 0.80), max: Math.round(fcMax * 0.90), color: '#e07020' },
        { name: 'Z5 – VO2max',             min: Math.round(fcMax * 0.90), max: fcMax,                    color: '#e05252' },
      ],
    }
  }
  return null
}

// ─── VO2max ──────────────────────────────────────────────────────────────────

function calcVo2Uth(fcMax?: number, fcRest?: number): number | null {
  if (!fcMax || !fcRest || fcRest === 0) return null
  return Math.round(15 * (fcMax / fcRest) * 10) / 10
}

function calcVo2VDOT(distanceM: number, timeSecs?: number): number | null {
  if (!timeSecs || timeSecs <= 0) return null
  const t = timeSecs / 60
  const v = distanceM / t
  const vo2 = -4.60 + 0.182258 * v + 0.000104 * v * v
  const pct = 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t)
  if (pct <= 0) return null
  return Math.round((vo2 / pct) * 10) / 10
}

// ─── subcomponents ───────────────────────────────────────────────────────────

function ZonesPanel({ fcMax, fcRest, lthr }: { fcMax?: number; fcRest?: number; lthr?: number }) {
  const result = calcZones(fcMax, fcRest, lthr)
  if (!result) {
    return (
      <div style={{ padding: '8px 0', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
        Inserisci FC max o soglia anaerobica per calcolare le zone.
      </div>
    )
  }
  const ref = fcMax ?? (lthr ? Math.round(lthr * 1.06) : 200)
  return (
    <div>
      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 12, letterSpacing: '0.08em' }}>
        METODO: {result.method}
      </div>
      {result.zones.map((z, i) => (
        <div key={i} style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 4 }}>
            <span style={{ color: z.color, fontWeight: 600 }}>{z.name}</span>
            <span style={{ color: 'var(--text-secondary)' }}>{z.min}–{z.max} bpm</span>
          </div>
          <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{
              marginLeft: `${(z.min / ref) * 100}%`,
              width: `${Math.max(((z.max - z.min) / ref) * 100, 2)}%`,
              height: '100%',
              background: z.color,
              borderRadius: 3,
            }} />
          </div>
        </div>
      ))}
    </div>
  )
}

function Vo2Panel({ fcMax, fcRest, dist5000s, dist10kms }: {
  fcMax?: number; fcRest?: number; dist5000s?: number; dist10kms?: number
}) {
  const uth = calcVo2Uth(fcMax, fcRest)
  const vdot5k = calcVo2VDOT(5000, dist5000s)
  const vdot10k = calcVo2VDOT(10000, dist10kms)
  const vdot = vdot5k ?? vdot10k
  if (uth === null && vdot === null) return null
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div className="label" style={{ marginBottom: 12 }}>VO2max stimato</div>
      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
        {uth !== null && (
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 4 }}>Uth (FC max / FC riposo)</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#4a8fdd', lineHeight: 1.1 }}>{uth}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>ml/kg/min</div>
          </div>
        )}
        {vdot !== null && (
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 4 }}>
              VDOT Jack Daniels ({vdot5k !== null ? '5000m' : '10 km'})
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#50c860', lineHeight: 1.1 }}>{vdot}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>ml/kg/min</div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── form state ──────────────────────────────────────────────────────────────

interface RunningForm {
  date: string
  t_5000m: string
  t_10km: string
  t_half: string
  t_marathon: string
  fc_max: number | undefined
  fc_rest: number | undefined
  threshold_aerobic: number | undefined
  threshold_anaerobic: number | undefined
  notes: string
}

const EMPTY_FORM: RunningForm = {
  date: new Date().toISOString().split('T')[0],
  t_5000m: '', t_10km: '', t_half: '', t_marathon: '',
  fc_max: undefined, fc_rest: undefined,
  threshold_aerobic: undefined, threshold_anaerobic: undefined,
  notes: '',
}

const HISTORY_COLS: Column<RunningMeasurement>[] = [
  { key: 'fc_max',              label: 'FC max',     format: v => v ? `${v} bpm` : '—' },
  { key: 'threshold_anaerobic', label: 'Soglia an.', format: v => v ? `${v} bpm` : '—' },
  { key: 'dist_5000m_s',        label: '5000m',      format: v => v ? formatHMS(v as number) : '—' },
  { key: 'dist_10km_s',         label: '10 km',      format: v => v ? formatHMS(v as number) : '—' },
  { key: 'dist_marathon_s',     label: 'Maratona',   format: v => v ? formatHMS(v as number) : '—' },
]

// ─── main component ──────────────────────────────────────────────────────────

export default function RunningPage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)
  const [view, setView] = useState<View>('insert')
  const [measurements, setMeasurements] = useState<RunningMeasurement[]>([])
  const [form, setForm] = useState<RunningForm>(EMPTY_FORM)
  const [editId, setEditId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => { api.running.list(athleteId).then(setMeasurements) }, [athleteId])

  const setNum = (k: keyof RunningForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value === '' ? undefined : Number(e.target.value) }))

  const setStr = (k: keyof RunningForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  async function handleSave() {
    setSaving(true)
    try {
      const payload: NewRunningMeasurement = {
        date: form.date,
        dist_5000m_s:    parseHMS(form.t_5000m),
        dist_10km_s:     parseHMS(form.t_10km),
        dist_half_s:     parseHMS(form.t_half),
        dist_marathon_s: parseHMS(form.t_marathon),
        fc_max:              form.fc_max,
        fc_rest:             form.fc_rest,
        threshold_aerobic:   form.threshold_aerobic,
        threshold_anaerobic: form.threshold_anaerobic,
        notes: form.notes || undefined,
      }
      if (editId) {
        const u = await api.running.update(athleteId, editId, payload)
        setMeasurements(ms => ms.map(m => m.id === editId ? u : m))
        setEditId(null)
      } else {
        const c = await api.running.create(athleteId, payload)
        setMeasurements(ms => [c, ...ms])
      }
      setForm(EMPTY_FORM)
      setView('history')
    } finally { setSaving(false) }
  }

  function startEdit(m: RunningMeasurement) {
    setForm({
      date: m.date,
      t_5000m:    formatHMS(m.dist_5000m_s),
      t_10km:     formatHMS(m.dist_10km_s),
      t_half:     formatHMS(m.dist_half_s),
      t_marathon: formatHMS(m.dist_marathon_s),
      fc_max:              m.fc_max              ?? undefined,
      fc_rest:             m.fc_rest             ?? undefined,
      threshold_aerobic:   m.threshold_aerobic   ?? undefined,
      threshold_anaerobic: m.threshold_anaerobic ?? undefined,
      notes: m.notes ?? '',
    })
    setEditId(m.id)
    setView('insert')
  }

  async function handleDelete(measId: number) {
    await api.running.delete(athleteId, measId)
    setMeasurements(ms => ms.filter(m => m.id !== measId))
  }

  const dist5000s = parseHMS(form.t_5000m)
  const dist10kms = parseHMS(form.t_10km)
  const dates = [...measurements].reverse().map(m => m.date)

  return (
    <div>
      <SubTabs active={view} onChange={setView} />

      {view === 'insert' && (
        <div>
          {editId && (
            <div style={{ marginBottom: 12, fontSize: '0.82rem', color: 'var(--accent-meso)' }}>
              Modifica misurazione del {new Date(form.date).toLocaleDateString('it-IT')}
            </div>
          )}

          <div className="form-section">
            <div className="form-section-title">Dati base</div>
            <div className="form-grid">
              <div className="field-group">
                <label>Data</label>
                <input type="date" value={form.date} onChange={setStr('date')} />
              </div>
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-title">Tempi personali (hh:mm:ss)</div>
            <div className="form-grid">
              {([ ['5000 m', 't_5000m'], ['10 km', 't_10km'], ['Mezza maratona', 't_half'], ['Maratona', 't_marathon'] ] as [string, keyof RunningForm][]).map(([label, key]) => (
                <div className="field-group" key={key}>
                  <label>{label}</label>
                  <input
                    type="text"
                    placeholder="hh:mm:ss"
                    value={form[key] as string}
                    onChange={setStr(key)}
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-title">Parametri cardiaci (bpm)</div>
            <div className="form-grid">
              <div className="field-group"><label>FC max</label><input type="number" value={form.fc_max ?? ''} onChange={setNum('fc_max')} /></div>
              <div className="field-group"><label>FC a riposo</label><input type="number" value={form.fc_rest ?? ''} onChange={setNum('fc_rest')} /></div>
              <div className="field-group"><label>Soglia aerobica</label><input type="number" value={form.threshold_aerobic ?? ''} onChange={setNum('threshold_aerobic')} /></div>
              <div className="field-group"><label>Soglia anaerobica (LTHR)</label><input type="number" value={form.threshold_anaerobic ?? ''} onChange={setNum('threshold_anaerobic')} /></div>
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-title">Zone di allenamento</div>
            <ZonesPanel fcMax={form.fc_max} fcRest={form.fc_rest} lthr={form.threshold_anaerobic} />
          </div>

          <Vo2Panel fcMax={form.fc_max} fcRest={form.fc_rest} dist5000s={dist5000s} dist10kms={dist10kms} />

          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              <Save size={14} /> {saving ? 'Salvataggio...' : editId ? 'Aggiorna' : 'Salva'}
            </button>
            {editId && (
              <button className="btn btn-ghost" onClick={() => { setEditId(null); setForm(EMPTY_FORM) }}>
                Annulla
              </button>
            )}
          </div>
        </div>
      )}

      {view === 'history' && (
        <MeasurementHistory
          measurements={measurements}
          columns={HISTORY_COLS}
          onEdit={startEdit}
          onDelete={handleDelete}
        />
      )}

      {view === 'charts' && (
        <TrendChart
          dates={dates}
          series={[
            { label: 'FC max',           data: [...measurements].reverse().map(m => m.fc_max ?? 0).filter(Boolean),              color: '#e05252' },
            { label: 'Soglia aerobica',  data: [...measurements].reverse().map(m => m.threshold_aerobic ?? 0).filter(Boolean),  color: '#50c860' },
            { label: 'Soglia anaerobica',data: [...measurements].reverse().map(m => m.threshold_anaerobic ?? 0).filter(Boolean),color: '#f0b040' },
          ]}
        />
      )}
    </div>
  )
}
```

- [ ] **Step 2: Verify TypeScript compiles**

```bash
cd frontend && npx tsc --noEmit
```

Expected: no errors.

- [ ] **Step 3: Run backend tests one final time**

```bash
cd backend && npm test
```

Expected: all PASS.

- [ ] **Step 4: Commit**

```bash
git add frontend/src/pages/sections/RunningPage.tsx
git commit -m "feat(running): add RunningPage with zones, VO2max, and time inputs"
```

---

## Self-Review Checklist

**Spec coverage:**
- [x] `speed_measurements` 100m/400m columns → Task 1 (migration) + Task 3 (route)
- [x] `running_measurements` table → Task 1
- [x] `RunningMeasurement` shared type → Task 2
- [x] Running CRUD backend → Task 4 + 5
- [x] Backend tests → Task 6
- [x] Frontend API client → Task 7
- [x] SpeedPage 100m/400m form → Task 8
- [x] Corsa tab + route → Task 9
- [x] RunningPage with HH:MM:SS inputs → Task 10
- [x] Zone calculation (Friel/Karvonen/% FC max) → Task 10 `calcZones`
- [x] VO2max Uth + VDOT → Task 10 `calcVo2Uth` / `calcVo2VDOT`

**Type consistency:**
- `RunningMeasurement.dist_5000m_s` used consistently across Task 2, 4, 7, 10
- `parseHMS` / `formatHMS` defined in Task 10, used only within RunningPage
- `calcZones` returns `ZoneResult | null`, consumed by `ZonesPanel` — consistent
- `calcVo2VDOT(5000, dist5000s)` — `dist5000s` comes from `parseHMS(form.t_5000m)` — consistent
