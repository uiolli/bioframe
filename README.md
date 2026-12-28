# BioFrame

Strumento di profilazione atleti — monorepo con API REST (backend) e interfaccia React (frontend). Traccia più ambiti di misurazione per atleta (somatotipo, composizione corporea, forza, resistenza, velocità, corsa, flessibilità, circonferenze, StrongFirst, benessere) e crea il report PDF.

---

## Requisiti di sistema

- **Node.js 18 o superiore** — https://nodejs.org
- **npm** (incluso con Node.js)

```bash
node --version
npm --version
```

---

## Setup (una volta sola)

Dalla cartella del progetto:

```bash
npm run install:all
```

Installa le dipendenze di root, `backend/` e `frontend/`. Su Windows basta un doppio clic su `setup.bat`.

---

## Avvio (sviluppo)

```bash
npm run dev
```

Su Windows basta un doppio clic su `start.bat`. Avvia contemporaneamente:
- Backend (Express) su `http://localhost:3001`
- Frontend (Vite) su `http://localhost:5174`

Apri il browser su **http://localhost:5174**. Al primo avvio una procedura guidata chiede i dati del centro e crea il primo amministratore.

Per usare un solo indirizzo, senza Vite: `npm run build` in `frontend/`, poi avvia il backend e apri `http://localhost:3001`.

---

## Database

Il database SQLite (`backend/bioframe.db`) viene creato automaticamente al primo avvio del backend — non serve alcuna inizializzazione manuale. È escluso da git (`.gitignore`), insieme ai file `-wal`/`-shm` generati da SQLite in modalità WAL.

---

## Test

```bash
cd backend
npm test          # vitest run — test API contro DB in-memory
npm run test:watch
```

```bash
cd frontend
npm test          # vitest run — funzioni pure del frontend
```

---

## Dati demo

```bash
cd backend
npm run seed              # crea 5 atleti demo, solo se il database non contiene atleti
npm run seed -- --force   # ELIMINA tutti gli atleti esistenti e ricrea i dati demo
```

---

## Struttura del progetto

```
backend/     Express + TypeScript + better-sqlite3 (SQLite)
frontend/    React + TypeScript + Vite + Chart.js
shared/      types.ts — tipi condivisi tra backend e frontend
```

Per i dettagli architetturali (pattern delle route, calcoli derivati, struttura frontend) vedi [CLAUDE.md](CLAUDE.md).
