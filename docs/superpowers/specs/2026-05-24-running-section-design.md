# Design: Running Section + Speed 100m/400m

**Date:** 2026-05-24  
**Status:** Approved

---

## Overview

Two connected additions to BioFrame:

1. **SpeedPage** — add 100m and 400m sprint fields to the existing speed measurement form.
2. **Running section** — new full section ("Corsa") for road/track running: best times per distance, cardiac parameters, and auto-calculated HR training zones 1–5.

---

## 1. Data Model

### `speed_measurements` — 2 new columns

```sql
ALTER TABLE speed_measurements ADD COLUMN sprint_100m_s REAL;
ALTER TABLE speed_measurements ADD COLUMN sprint_400m_s  REAL;
```

Migration strategy: two try/catch `ALTER TABLE` calls in `initDb()` after `db.exec(SCHEMA_SQL)`. SQLite does not support `ADD COLUMN IF NOT EXISTS`, so the try/catch silently skips columns that already exist.

### New table `running_measurements`

```sql
CREATE TABLE IF NOT EXISTS running_measurements (
  id                  INTEGER PRIMARY KEY AUTOINCREMENT,
  athlete_id          INTEGER NOT NULL REFERENCES athletes(id) ON DELETE CASCADE,
  date                TEXT NOT NULL,
  dist_10km_s         REAL,   -- best time 10 km in seconds
  dist_5000m_s        REAL,   -- best time 5000 m in seconds
  dist_half_s         REAL,   -- best time half marathon in seconds
  dist_marathon_s     REAL,   -- best time marathon in seconds
  fc_max              REAL,   -- max heart rate (bpm)
  fc_rest             REAL,   -- resting heart rate (bpm)
  threshold_aerobic   REAL,   -- aerobic threshold FC (bpm)
  threshold_anaerobic REAL,   -- anaerobic threshold LTHR (bpm)
  notes               TEXT
);
```

All fields nullable except `id`, `athlete_id`, `date`. No derived fields stored — HR zones are computed on the frontend.

### `shared/types.ts` additions

```ts
// Updated
export interface SpeedMeasurement {
  // ... existing fields ...
  sprint_100m_s?: number
  sprint_400m_s?: number
}

// New
export interface RunningMeasurement {
  id: number
  athlete_id: number
  date: string
  dist_10km_s?: number
  dist_5000m_s?: number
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

---

## 2. Backend

### `db/schema.ts`
- Add `running_measurements` to `SCHEMA_SQL`.
- After `db.exec(SCHEMA_SQL)`, add migration block:

```ts
for (const col of ['sprint_100m_s', 'sprint_400m_s']) {
  try { db.exec(`ALTER TABLE speed_measurements ADD COLUMN ${col} REAL`) } catch {}
}
```

### `routes/speed.ts`
- Zod schema: add `sprint_100m_s: z.number().positive().optional()` and `sprint_400m_s`.
- INSERT query: add two columns and two bind params.
- UPDATE query: add two SET clauses.

### `routes/running.ts` (new)
Standard CRUD router mounted under `/api/athletes`:

| Method | Path | Action |
|--------|------|--------|
| GET | `/:athleteId/running` | List all, ORDER BY date DESC |
| POST | `/:athleteId/running` | Validate with Zod, INSERT, return row |
| PUT | `/:athleteId/running/:id` | Validate, UPDATE, return row |
| DELETE | `/:athleteId/running/:id` | DELETE, 204 |

Zod schema mirrors `NewRunningMeasurement` — all fields optional except `date`.

### `app.ts`
Register: `app.use('/api/athletes', runningRouter(db))`

---

## 3. Frontend

### `api/client.ts`
Add `running` object mirroring the pattern of other domains:
```ts
running: {
  list: (aid) => req<RunningMeasurement[]>(`/api/athletes/${aid}/running`),
  create: (aid, d) => req<RunningMeasurement>(`/api/athletes/${aid}/running`, { method: 'POST', ... }),
  update: (aid, id, d) => req<RunningMeasurement>(`/api/athletes/${aid}/running/${id}`, { method: 'PUT', ... }),
  delete: (aid, id) => req<void>(`/api/athletes/${aid}/running/${id}`, { method: 'DELETE' }),
}
```

### SpeedPage changes
- New form section "Sprint gara" with fields: **100m (s)** and **400m (s)**, `step="0.01"`.
- `EMPTY` form initializer updated.
- `startEdit()` reads the new fields.
- History `COLS` adds 100m and 400m columns.

### RunningPage (new) — `pages/sections/RunningPage.tsx`

**State:** `View = 'insert' | 'history' | 'charts'`

**Time helpers (module-level pure functions):**
```ts
// "1:23:45" or "23:45" → seconds
function parseHMS(val: string): number | undefined

// seconds → "1:23:45" or "23:45"
function formatHMS(secs?: number): string
```

**Form sections:**

1. **Tempi personali** — four text inputs (`type="text"`, placeholder `"hh:mm:ss"`):
   - 10 km, 5000m, Mezza maratona, Maratona.
   - Form state holds raw string for each; on save, parsed to seconds via `parseHMS`.
   - Live preview of formatted time shown next to each input if parseable.

2. **Parametri cardiaci** — four `type="number"` inputs: FC max, FC a riposo, Soglia aerobica (bpm), Soglia anaerobica LTHR (bpm).

3. **Zone di allenamento** (read-only, auto-calculated panel, visible while on insert tab) — computed from current form values, updates live:
   - Priority: if `threshold_anaerobic` is set → Friel LTHR method; else if `fc_max` → % FC max; else show hint.
   - Shows label showing which method is active.

**Zone calculation — priority (first match wins):**

1. `threshold_anaerobic` valorizzato → **Friel LTHR**
2. `fc_max` + `fc_rest` entrambi valorizzati → **Karvonen HRR**
3. Solo `fc_max` → **% FC max semplice**

Il pannello zone mostra un'etichetta che indica quale metodo è attivo.

---

**Metodo 1 — Friel LTHR:**

| Zone | Name | Range |
|------|------|-------|
| Z1 | Recupero Attivo | < 85% LTHR |
| Z2 | Base Aerobica | 85–89% LTHR |
| Z3 | Aerobica Sviluppo | 90–94% LTHR |
| Z4 | Soglia Lattato | 95–99% LTHR |
| Z5 | VO2max / Anaerobica | ≥ 100% LTHR |

---

**Metodo 2 — Karvonen (Heart Rate Reserve):**

Formula: `HR_zona = FC_rest + (% × (FC_max − FC_rest))`

| Zone | Name | % HRR |
|------|------|-------|
| Z1 | Recupero Attivo | 50–60% |
| Z2 | Base Aerobica | 60–70% |
| Z3 | Aerobica Sviluppo | 70–80% |
| Z4 | Soglia Lattato | 80–90% |
| Z5 | VO2max / Anaerobica | 90–100% |

---

**Metodo 3 — % FC max (fallback):**

| Zone | Name | % FC max |
|------|------|---------|
| Z1 | Recupero Attivo | 50–60% |
| Z2 | Base Aerobica | 60–70% |
| Z3 | Aerobica Sviluppo | 70–80% |
| Z4 | Soglia Lattato | 80–90% |
| Z5 | VO2max / Anaerobica | 90–100% |

---

Zone display: colored row per zone with name, bpm range (e.g., "142–149 bpm"), horizontal bar proportional to the range width relative to fc_max.

---

**VO2max — entrambi i metodi mostrati in parallelo (computed frontend, non salvato):**

**Metodo 1 — Uth (da FC):**
```
VO2max = 15 × (FC_max / FC_rest)
```
Richiede: `fc_max` e `fc_rest`. Precisione moderata, utile anche senza dati di gara.

**Metodo 2 — Jack Daniels VDOT (da tempo di gara):**
```
v     = distance_m / time_min          (m/min)
VO2   = -4.60 + 0.182258×v + 0.000104×v²
%VO2  = 0.8 + 0.1894393×e^(-0.012778×t) + 0.2989558×e^(-0.1932605×t)
VO2max = VO2 / %VO2
```
Dove `t` è il tempo in minuti. Distanza preferita: 5000m; fallback: 10km.

**Display:** pannello card sotto le zone, con due righe:
- `VO2max (Uth):       48.2 ml/kg/min`  — visibile solo se fc_max e fc_rest disponibili
- `VO2max (VDOT 5km):  50.1 ml/kg/min`  — visibile solo se tempo 5000m o 10km disponibile

Entrambe le stime mostrate simultaneamente quando i dati lo permettono, ciascuna con etichetta del metodo.

**History columns:** date, FC max, Soglia an., 10km, Maratona (formatted HH:MM:SS).

**Charts tab:** TrendChart with FC max, soglia aerobica, soglia anaerobica over time.

### Navigation

**`SectionTabs.tsx`:** new entry:
```ts
{ id: 'running', label: 'Corsa', icon: Timer, color: '#f06292' }
```

**`App.tsx`:** new nested route inside `/athletes/:id`:
```tsx
<Route path="running" element={<RunningPage />} />
```

---

## 4. Out of Scope

- Pace calculations from best times.
- Heart rate variability trend in running section (already in Wellness).
- Running zones stored in DB.
