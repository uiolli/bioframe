# Silhouette basata sulle misure — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** sostituire le silhouette fisse con una figura guidata dalle misure, con confronto tra date, zoom e pagina PDF.

**Architecture:** `measures.ts` (dati → misure risolte e differenze) e `geometry.ts` (misure → tracciati SVG e riquadri) sono puri e testati; un componente per lo schermo e uno per react-pdf disegnano gli stessi tracciati.

**Tech Stack:** TypeScript, React, @react-pdf/renderer, Express, better-sqlite3, vitest.

**Spec:** `docs/superpowers/specs/2026-12-28-silhouette-design.md`

## Global Constraints
- Finestra di abbinamento 30 giorni, campo per campo; a parità vince la data più vecchia.
- Una zona cambia solo se misurata in entrambe le date; altrimenti «—» e stesso valore nelle due figure.
- Mai rosso/ambra/blu nella figura; colori della spec. Nessuna differenza amplificata.
- Massimo 3 dettagli nel PDF. Testi in italiano.

## Review Focus
- Misura digitata male (vita 8 o 800): la figura resta disegnabile, la tabella mostra il valore reale.
- Statura diversa tra le due date: figure allineate a terra.
- Una sola misurazione: nessun confronto, nessuna pagina PDF aggiuntiva.
- Antropometria assente: figura stimata, zone stimate dichiarate.
- Due rilevazioni nella stessa data: confronto per id, non per data.

## Task 1: campi `shoulders_cm` e `chest_cm`
Files: `shared/types.ts`, `backend/src/db/schema.ts`, `backend/src/routes/anthropometry.ts`, `backend/src/seed.ts`, `AnthropometryPage.tsx`, PDF antropometria; test `backend/tests/anthropometry.test.ts`, `seed.test.ts`.
- [ ] Test: POST/PUT/GET conservano i campi; 400 se negativi; un DB con la vecchia tabella viene migrato senza perdere righe; il seed li compila.
- [ ] Implementazione, test verdi, commit.

## Task 2: `frontend/src/lib/silhouette/geometry.ts`
Produces: `FigureMeasures`, `Pose`, `figure(m, opts?: {pose?, floor?})`, `comparePaths(current, previous)`, `detailBox(m, pose, key)`, `halfWidth`, `circumference`.
- [ ] Test: vita maggiore → contorno più largo solo in vita; nessun NaN con valori estremi o assurdi; posa comune; allineamento a terra.
- [ ] Implementazione dal prototipo, commit.

## Task 3: `frontend/src/lib/silhouette/measures.ts`
Produces: `resolveMeasures(soma, anthro, sex)`, `compareMeasures(current, previous)`, `DETAILS`, `defaultDetails(diffs)`, `isSelectable(key, diffs)`.
- [ ] Test: abbinamento, parità, finestra, regola del confronto, zone preselezionate.
- [ ] Implementazione, commit.

## Task 4: PDF
Files: `lib/pdf/SilhouettePdf.tsx`, `lib/pdf/sections/SilhouettePage.tsx`, `SomatotypeSection.tsx`, `ReportDocument.tsx`, `ReportPage.tsx`.
- [ ] Prima: rendere la figura in un PDF reale e controllarla.
- [ ] Integrazione, scelta di date e dettagli in Report, controllo visivo, commit.

## Task 5: schermo
Files: `components/SilhouettePanel.tsx`, `SomatotypePage.tsx`; si elimina `lib/BodySilhouette.tsx`; si aggiorna `CLAUDE.md`.
- [ ] Integrazione, controllo visivo nel browser su un database temporaneo, commit.
