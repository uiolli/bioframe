# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Overview

BioFrame is an athlete profiling tool — a monorepo with a REST API backend and a React frontend. It tracks multiple measurement domains per athlete (somatotype, body composition, strength, endurance, flexibility, speed, anthropometry, wellness).

## Commands

### Development (both services together)
```
npm run dev          # starts backend (port 3001) + frontend (port 5174, fixed) concurrently
npm run install:all  # install all dependencies root + backend + frontend
```

### Backend only
```
cd backend
npm run dev          # tsx watch src/index.ts
npm run build        # tsc
npm test             # vitest run (all tests)
npm run test:watch   # vitest in watch mode
npm run seed         # sample data; refuses if athletes exist (-- --force wipes them)
```

### Frontend only
```
cd frontend
npm run dev          # vite dev server
npm run build        # tsc + vite build
npm test             # vitest run (pure functions, tests in frontend/tests/)
```

### Windows installer (`installer/`, needs Inno Setup 6)
```
cd installer
npm test              # service configuration and remote access scripts
npm run dist          # staging/ + output/BioFrame-Setup-<version>.exe
npm run test:backend  # backend tests with the Node and SQLite just packaged in staging/
```

### Running a single test file
```
cd backend
npx vitest run tests/somatotype.test.ts
```

## Architecture

### Monorepo layout
```
backend/     Express + TypeScript + better-sqlite3 (SQLite)
frontend/    React + TypeScript + Vite + Chart.js
shared/      types.ts — the single source of truth for all data shapes
installer/   Windows service + Inno Setup installer
```

The frontend imports shared types via the `@shared` alias (configured in `vite.config.ts` → `../shared`). The backend includes `../shared/**/*` in its `tsconfig.json` includes.

### Backend structure (`backend/src/`)

- `index.ts` — development entry, port 3001; `server.ts` — `startServer()`, shared with `service.ts`, the Windows service entry (127.0.0.1 only, daily backup)
- `app.ts` — creates the Express app, mounts all routers under `/api/athletes`
- `db/schema.ts` — initializes the SQLite database with `initDb()`, accepts an optional path (defaults to `backend/bioframe.db`; tests pass `':memory:'`)
- `routes/<domain>.ts` — one router per measurement domain; validates input with Zod, delegates derived value computation to `calculations/`, then writes to SQLite with prepared statements
- `calculations/<domain>.ts` — pure functions that compute derived values (e.g., `calcSomatotype` → endo/meso/ecto; VO2max from Cooper/Beep tests; relative 1RM from body weight)

### Route pattern

All measurement domains follow the same REST shape mounted under `/api/athletes/:athleteId/<domain>`:
- `GET /:athleteId/<domain>` — list all (ordered by date DESC)
- `POST /:athleteId/<domain>` — validate with Zod, compute derived values, insert, return full row
- `PUT /:athleteId/<domain>/:id` — validate, recompute, update
- `DELETE /:athleteId/<domain>/:id` — delete, 204 on success

**Derived values are always recomputed by the backend on write** — never passed in by the client. The `NewX` types in `shared/types.ts` (e.g., `NewSomatotypeMeasurement`) explicitly omit those fields.

Unknown athlete ids get a 404 in `app.ts` before reaching the domain routers. Use `dateField` and `withSomeValue` from `validation.ts` in every measurement schema: real dates only, and at least one value besides date and notes. New `z` field names need an Italian label in `frontend/src/lib/apiError.ts`.

`POST /:athleteId/session` (`routes/session.ts`) saves one measuring session: shared date, height and weight plus optional parts, all or nothing in a transaction. It reuses the schema and `insertX` function exported by each domain router; without a somatotype, height and weight go to body composition.

The one exception is the 4-part body composition (`calculations/composition.ts`): it depends on the athlete's current sex, so the somatotype route computes it on every read and returns it as `composition` / `composition_missing`. It is not stored.

`null` fields in a request body are dropped in `app.ts` before validation, so edit forms can send back a row as read.

### Access and center

- `auth/` — `secrets.ts` (scrypt hashes, tokens, recovery code), `sessions.ts` (HttpOnly cookie, 12 h idle, `requireLogin`, `requireRole`), `throttle.ts` (growing wait after 5 failures)
- `routes/auth.ts` — `publicAuthRouter` holds the only APIs open without login (`status`, `setup`, `login`, `logout`, `recover`); everything mounted after `requireLogin` in `app.ts` is protected, so new routers go below that line
- Roles: `admin` (center, users, athlete deletion) and `operator`. The last admin cannot be removed or demoted
- `routes/center.ts` — the center using the app (name, contacts, logo), shown in the top bar, login page and PDF footers
- Frontend: `session/SessionContext.tsx` shows the first-run setup, the login page or the app; use `useSession()` for user and center

### Sample data and backups

- `athletes.demo = 1` marks sample athletes. `demo.ts`: `loadDemo` (series from `seed.ts`, shifted to end a few days ago), `completeDemo` (fills only empty fields), `removeDemo`. When a domain gets a new field, fill it in `completeDemo` too
- `backup.ts`: one copy a day (last 30), download, restore (all or nothing, current data set aside first, copies from newer versions refused). A new table is copied automatically
- `routes/data.ts` exposes both under `/api/data`, admin only; UI in `pages/DataTab.tsx` and `session/DemoQuestion.tsx` (last step of the first setup)

### Windows service (`installer/`, `backend/src/service.ts`)

The setup registers a `BioFrame` service (WinSW, account LocalService) that runs the compiled backend with its own Node on 127.0.0.1:48731; users open it in the browser. The port is fixed because the desktop icon and Tailscale point to it. Data in `C:/ProgramData/BioFrame` (`dati`, `copie`, `log`), readable only by the service and administrators, kept on update and uninstall. `runtime/remoto.mjs` publishes it with Tailscale Serve (never Funnel) and refuses to replace another program. `auth/hosts.ts` accepts only localhost and `*.ts.net` names; the session cookie is `Secure` over HTTPS. The package ships better-sqlite3 13 (Node 22+), while `backend/` stays on 9 for Node 20: run `test:backend` before a release. The user guide is `frontend/public/guida.html`: update it when the UI changes.

### Frontend structure (`frontend/src/`)

- `App.tsx` — React Router routes; athlete profile at `/athletes/:id` (summary) with nested `body/*`, `performance/*`, `wellness`, `report`
- `lib/nav.ts` — navigation tree and redirects from the old addresses
- `api/client.ts` — typed `api` object with methods for every domain, wrapping `fetch`. Paths are relative: Vite proxies `/api` to port 3001 in development, Express serves both in production
- `pages/sections/<Domain>Page.tsx` — one page per measurement domain: form (create/edit), history list, chart
- `components/` — shared UI: `AthleteNav`, `SubTabs`, `StatTile`, `TrendGrid` (one chart per measure), `TrendChart` (several series, same unit), `MeasurementHistory`, `NewSessionDialog`
- `lib/summary.ts` (summary tiles, changes, missing data) and `lib/session.ts` (new-session form → payload) are pure and tested
- Colors have one meaning each: amber `--command` for commands and selection, red `--danger` for errors and deletion (`index.css`); muscle/meso, fat/endo, bone/ecto in `lib/palette.ts`; print tones in `lib/pdf/pdfStyles.ts`. Any other single measure is drawn in grey
- `lib/useMeasurements.ts` — list, save, delete and error state for one domain; every section page uses it with `components/ErrorNote`. `lib/dateTime.ts` holds local dates, ages and times (never `toISOString()` for today)
- `lib/levels.ts` — BMI, VO2max and strength thresholds, shared by screen, PDF charts and PDF texts
- `lib/pdf/interpretations.ts` — report texts; each returns `{ text, trend }` and the final summary uses only `trend`. Descriptive domains (somatotype, composition, girths) are `neutral`: no better or worse
- `lib/` — SVG-based visual components: `SomatochartSports`
- `lib/silhouette/` — measurement-driven figure: `measures.ts` (matching by date, estimates, comparison) and `geometry.ts` (SVG paths, zoom boxes) are pure and tested; rendered by `components/SilhouettePanel` (screen) and `lib/pdf/SilhouettePdf` (PDF)

### Adding a new measurement domain

1. Add types to `shared/types.ts` (full interface + `NewX` omitting computed fields)
2. Add table to `db/schema.ts` SQL block
3. Add `calculations/<domain>.ts` for any derived values
4. Add `routes/<domain>.ts` following the existing pattern
5. Register the router in `app.ts`
6. Add API methods to `api/client.ts`
7. Add `<Domain>Page.tsx` in `frontend/src/pages/sections/`
8. Add the route in `App.tsx` and the entry in `lib/nav.ts`

### Testing

Tests live in `backend/tests/`. They use `supertest` against `appAs(initDb(':memory:'))` (`tests/helpers.ts`: the real app with a logged-in user, `'admin'` by default) to get full integration coverage against a fresh in-memory DB per test suite. No mocking of the database layer.
