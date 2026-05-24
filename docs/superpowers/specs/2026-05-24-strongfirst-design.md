# StrongFirst Section Implementation Design

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Add a StrongFirst section to BioFrame that tracks SFG1/SFG2 certification test results and training sessions for Simple & Sinister, Enter the Kettlebell, and Program Minimum protocols.

---

## Architecture

Single nav tab "StrongFirst" with flat sub-tabs (Test SFG1 | Test SFG2 | Simple & Sinister | ETK | Program Minimum). Each sub-tab follows the existing insert/history/charts pattern used throughout the app. Five independent backend routes, five SQLite tables, one frontend page file.

**Tech stack:** Express + better-sqlite3 + Zod (backend), React + TypeScript (frontend), shared types in `shared/types.ts`.

---

## Data Model

### Table: `strongfirst_test_sfg1`

Tracks SFG1 certification test attempts.

```sql
CREATE TABLE IF NOT EXISTS strongfirst_test_sfg1 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  athlete_id INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  kb_weight_kg REAL,
  body_weight_kg REAL,
  snatch_reps INTEGER,
  snatch_time_s INTEGER,
  snatch_pass INTEGER,       -- derived: reps >= 100 AND time <= 300
  tgu_pass INTEGER,
  press_pass INTEGER,
  deadlift_pass INTEGER,
  overall_pass INTEGER,      -- derived: all 4 pass = 1
  notes TEXT
)
```

**SFG1 snatch test standard:** 100 reps in 5 minutes (300 seconds). KB weight per bodyweight class is recorded as entered — the user selects the appropriate weight for their category.

### Table: `strongfirst_test_sfg2`

Tracks SFG2 certification test attempts.

```sql
CREATE TABLE IF NOT EXISTS strongfirst_test_sfg2 (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  athlete_id INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  kb_weight_kg REAL,
  double_kb_weight_kg REAL,
  body_weight_kg REAL,
  snatch_pass INTEGER,
  tgu_pass INTEGER,
  press_pass INTEGER,
  double_press_pass INTEGER,
  double_front_squat_pass INTEGER,
  pistol_squat_pass INTEGER,
  double_cj_pass INTEGER,
  overall_pass INTEGER,      -- derived: all 7 pass = 1
  notes TEXT
)
```

### Table: `strongfirst_ss`

Simple & Sinister training sessions.

```sql
CREATE TABLE IF NOT EXISTS strongfirst_ss (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  athlete_id INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  kb_weight_kg REAL,
  swings_sets INTEGER,
  swings_reps_per_set INTEGER,
  tgu_reps_per_side INTEGER,
  time_total_s INTEGER,
  notes TEXT
)
```

Simple/Sinister achieved status is computed on the frontend using `athlete.sex` and the official standards:
- **Simple (M):** 32kg, time ≤ 1800s — **Simple (F):** 24kg, time ≤ 1800s
- **Sinister (M):** 48kg, time ≤ 1200s — **Sinister (F):** 32kg, time ≤ 1200s

### Table: `strongfirst_etk`

Enter the Kettlebell / Rite of Passage sessions.

```sql
CREATE TABLE IF NOT EXISTS strongfirst_etk (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  athlete_id INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  kb_weight_kg REAL,
  ladder_rungs INTEGER,
  ladder_sets INTEGER,
  pullup_sets INTEGER,
  pullup_reps INTEGER,
  swing_sets INTEGER,
  swing_reps_per_set INTEGER,
  notes TEXT
)
```

Total press reps = `sum of 1..ladder_rungs * ladder_sets` — computed on frontend for display only.

### Table: `strongfirst_pm`

Program Minimum sessions.

```sql
CREATE TABLE IF NOT EXISTS strongfirst_pm (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  athlete_id INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
  date TEXT NOT NULL,
  kb_weight_kg REAL,
  swing_sets INTEGER,
  swing_reps_per_set INTEGER,
  tgu_reps_per_side INTEGER,
  notes TEXT
)
```

---

## Backend

### Files created

- `backend/src/routes/strongfirst-test-sfg1.ts`
- `backend/src/routes/strongfirst-test-sfg2.ts`
- `backend/src/routes/strongfirst-ss.ts`
- `backend/src/routes/strongfirst-etk.ts`
- `backend/src/routes/strongfirst-pm.ts`
- `backend/src/calculations/strongfirst.ts`

### Files modified

- `backend/src/db/schema.ts` — add 5 `CREATE TABLE IF NOT EXISTS` blocks
- `backend/src/app.ts` — register 5 routers

### Route pattern

All 5 routes follow the standard pattern: `GET /:athleteId/<domain>`, `POST`, `PUT /:id`, `DELETE /:id`. Validated with Zod, derived values computed server-side by `calcStrongfirstSfg1()` / `calcStrongfirstSfg2()`.

### Derived values (backend only)

`backend/src/calculations/strongfirst.ts`:

```typescript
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
  const all = [d.snatch_pass, d.tgu_pass, d.press_pass,
    d.double_press_pass, d.double_front_squat_pass,
    d.pistol_squat_pass, d.double_cj_pass]
  const overall_pass = all.every(v => v === 1) ? 1 : 0
  return { overall_pass }
}
```

### Tests

`backend/tests/strongfirst.test.ts` — single suite with integration tests against in-memory DB:
- GET empty list for each of the 5 endpoints
- POST valid record, verify derived fields (snatch_pass, overall_pass)
- POST missing date → 400
- POST date-only → 201
- PUT update record
- PUT non-existent → 404
- DELETE record

---

## Shared Types

Added to `shared/types.ts`:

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

---

## Frontend

### Files created

- `frontend/src/pages/sections/StrongFirstPage.tsx`

### Files modified

- `frontend/src/components/SectionTabs.tsx` — add StrongFirst tab
- `frontend/src/App.tsx` — add `/strongfirst` nested route
- `frontend/src/api/client.ts` — add 5 API method groups

### Navigation

`SectionTabs.tsx`: add `{ id: 'strongfirst', label: 'StrongFirst', icon: Sword, color: '#e8b84b' }` after `running`, before `anthropometry`. Import `Sword` from lucide-react.

### StrongFirstPage structure

Single file with 5 sub-tabs using a string union type:

```typescript
type SubTab = 'sfg1' | 'sfg2' | 'ss' | 'etk' | 'pm'
type View = 'insert' | 'history' | 'charts'
```

Each sub-tab renders its own insert form + `MeasurementHistory` + `TrendChart` — same pattern as all other section pages.

#### Test SFG1 form fields
- Date, KB weight (kg), Body weight (kg)
- Snatch reps, Snatch time (HH:MM:SS — stored as seconds, reuses `parseHMS`/`formatHMS` from RunningPage)
- Checkboxes: TGU pass, Press pass, Deadlift pass
- Badge: overall_pass shown after save

#### Test SFG2 form fields
- Date, KB weight (kg), Double KB weight (kg), Body weight (kg)
- Checkboxes: Snatch, TGU, Press, Double Press, Double Front Squat, Pistol Squat, Double C&J
- Badge: overall_pass shown after save

#### Simple & Sinister form fields
- Date, KB weight (kg), Time (HH:MM:SS → stored as seconds, reuses `parseHMS`/`formatHMS`)
- Swings sets + reps/set (default 10×10), TGU reps/side (default 5)
- Frontend computes and displays: Simple achieved ✓/✗, Sinister achieved ✓/✗ based on athlete.sex

#### ETK form fields
- Date, KB weight (kg)
- Ladder rungs, Ladder sets
- Pull-up sets + reps
- Swing sets + reps/set
- Displays: total press reps = `(1+2+...+rungs) * sets`

#### Program Minimum form fields
- Date, KB weight (kg)
- Swing sets + reps/set, TGU reps/side

### Charts

- **SFG1/SFG2**: bar chart — overall_pass per session (0/1), trend of snatch_reps over time
- **S&S**: line chart — KB weight trend over time (progress toward Simple/Sinister targets)
- **ETK**: line chart — KB weight trend over time
- **PM**: line chart — KB weight trend over time

### S&S Standard computation (frontend)

```typescript
function checkSsStandard(sex: 'M' | 'F' | undefined, kgWeight?: number, timeSecs?: number) {
  if (!kgWeight || !timeSecs) return { simple: false, sinister: false }
  const simpleKg = sex === 'F' ? 24 : 32
  const sinisterKg = sex === 'F' ? 32 : 48
  return {
    simple: kgWeight >= simpleKg && timeSecs <= 1800,
    sinister: kgWeight >= sinisterKg && timeSecs <= 1200,
  }
}
```

---

## API Client additions (`api/client.ts`)

```typescript
strongfirstTestSfg1: {
  list: (aid) => req<StrongfirstTestSfg1[]>(`/api/athletes/${aid}/strongfirst-test-sfg1`),
  create: (aid, d) => req<StrongfirstTestSfg1>(`/api/athletes/${aid}/strongfirst-test-sfg1`, { method: 'POST', body: JSON.stringify(d) }),
  update: (aid, id, d) => req<StrongfirstTestSfg1>(`/api/athletes/${aid}/strongfirst-test-sfg1/${id}`, { method: 'PUT', body: JSON.stringify(d) }),
  delete: (aid, id) => req<void>(`/api/athletes/${aid}/strongfirst-test-sfg1/${id}`, { method: 'DELETE' }),
},
// ... same pattern for strongfirstTestSfg2, strongfirstSs, strongfirstEtk, strongfirstPm
```

---

## Implementation Order

1. Shared types (`shared/types.ts`)
2. DB schema (`backend/src/db/schema.ts`)
3. Calculations (`backend/src/calculations/strongfirst.ts`)
4. Backend routes (5 files) + register in `app.ts`
5. Integration tests (`backend/tests/strongfirst.test.ts`)
6. API client (`frontend/src/api/client.ts`)
7. `StrongFirstPage.tsx`
8. Navigation (`SectionTabs.tsx` + `App.tsx`)
