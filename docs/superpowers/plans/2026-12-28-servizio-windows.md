# Servizio Windows Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** BioFrame 1.1.0 runs as a Windows service from boot and is used from the browser, locally and through Tailscale.

**Architecture:** A new backend entry (`service.ts`) starts the existing `startServer` with paths from the environment. An Inno Setup package ships portable Node, the compiled app and WinSW, and registers the service. A small Node script publishes the port with Tailscale Serve.

**Tech Stack:** Express 4, better-sqlite3, Node 24, WinSW, Inno Setup 6, vitest, node:test.

**Spec:** `docs/superpowers/specs/2026-12-28-servizio-windows-design.md`

## Global Constraints

- Version `1.1.0`; port `48731`, fixed; listen on `127.0.0.1` only.
- Package: Node `24.24.0`, better-sqlite3 `13.2.0`, WinSW `2.12.0`. Downloads are pinned by SHA-256.
- Data in `C:\ProgramData\BioFrame\{dati,copie,log}`; never deleted by update or uninstall.
- Service id `BioFrame`, account `NT AUTHORITY\LocalService`, automatic start, restart on failure after 10 s.
- Never use Tailscale Funnel. Never replace another app's Serve configuration.
- No athlete, center or user data in the package. UI and messages in Italian.
- Do not touch the real development database (`backend/bioframe.db`).

## Review Focus

- Port 48731 busy (1.0.0 still open): the service must exit with a clear log line, not pick another port → Task 1.
- Request with a foreign `Host` name: refused, while `localhost` and `.ts.net` work → Task 1.
- Tailscale already serving another app on 443: configuration left untouched, explained to the user → Task 3.
- Tailscale missing or logged out: plain message, no stack trace → Task 3.
- Update over an existing 1.1.0: service stopped, files replaced, data intact → Task 5.

---

### Task 1: Service entry and browser protections

**Files:**
- Create: `backend/src/service.ts`, `backend/src/auth/hosts.ts`, `backend/tests/service.test.ts`
- Modify: `backend/src/app.ts` (host check before everything), `backend/src/auth/sessions.ts`, `backend/src/routes/auth.ts` (cookie calls)

**Interfaces:**
- Produces: `isAllowedHost(host: string | undefined): boolean`; `serviceOptions(env: NodeJS.ProcessEnv): ServerOptions`, reading `BIOFRAME_DATA` (required), `BIOFRAME_WEB` (required), `BIOFRAME_PORT` (default 48731). `service.js` starts only when run as main module, exits 1 on failure, closes the server on SIGINT/SIGTERM.
- `setSessionCookie(req, res, token)` and `clearSessionCookie(req, res)`: `Secure` when `X-Forwarded-Proto` is `https`.

- [ ] **Step 1: Write the failing tests**

```ts
it.each(['localhost:48731', '127.0.0.1:48731', 'pc.tail1234.ts.net'])('accepts %s', h => expect(isAllowedHost(h)).toBe(true))
it.each([undefined, '', 'evil.example', 'ts.net.evil.example', 'localhost.evil.example'])('refuses %s', h => expect(isAllowedHost(h)).toBe(false))
// GET /api/status with Host: evil.example → 403
// login with X-Forwarded-Proto: https → Set-Cookie contains "Secure"; without it → does not
// serviceOptions({ BIOFRAME_DATA: 'C:/d', BIOFRAME_WEB: 'C:/w' }) → port 48731, dbPath C:/d/dati/bioframe.db, backupDir C:/d/copie
// serviceOptions({}) throws, naming BIOFRAME_DATA
// startServer on a busy port rejects with code EADDRINUSE
```

- [ ] **Step 2:** `cd backend && npx vitest run tests/service.test.ts` → FAIL, modules missing
- [ ] **Step 3:** Implement the interfaces above. Busy port logs `La porta 48731 è già usata da un altro programma`.
- [ ] **Step 4:** `npm test` and `npx tsc --noEmit` in `backend` → all pass
- [ ] **Step 5:** Commit `feat(service): add service entry, host check and secure cookie`

### Task 2: iPhone icon, PDF download and wording

**Files:**
- Create: `frontend/public/apple-touch-icon.png` (180×180, opaque background, from `icon.png`)
- Modify: `frontend/index.html`, `frontend/src/pages/ReportPage.tsx:103-109`, any UI text that says to close or reopen the program

- [ ] **Step 1:** Add `<link rel="apple-touch-icon" href="/apple-touch-icon.png">` and `<meta name="apple-mobile-web-app-title" content="BioFrame">`. No web manifest.
- [ ] **Step 2:** Release the PDF object URL 60 s after the click: Safari can still be reading it.
- [ ] **Step 3:** Replace outdated wording; "BioFrame non risponde" suggests waiting a minute, then restarting the PC.
- [ ] **Step 4:** `npm test`, `npx tsc --noEmit`, `npx vite build` in `frontend` → pass; in the browser at 390 px the icon loads and a PDF downloads.
- [ ] **Step 5:** Commit `feat(frontend): add iPhone icon and browser wording`

### Task 3: Remote access script

**Files:**
- Create: `installer/runtime/remoto.mjs`, `installer/runtime/accesso-remoto.cmd`, `installer/test/remoto.test.mjs`

**Interfaces:**
- Produces: `serveState(json: object, port: number): 'free' | 'ours' | 'other'`, from `tailscale serve status --json`; CLI `remoto.mjs --attiva | --disattiva`; `accesso-remoto.cmd` takes the same argument, asks for elevation and waits for a key.
- Tailscale is looked up in `%ProgramFiles%\Tailscale\tailscale.exe`, then in PATH.

- [ ] **Step 1: Write the failing tests**

```js
const web = target => ({ Web: { 'pc.tail1234.ts.net:443': { Handlers: { '/': { Proxy: target } } } } })
assert.equal(serveState({}, 48731), 'free')
assert.equal(serveState(web('http://127.0.0.1:48731'), 48731), 'ours')
assert.equal(serveState(web('http://127.0.0.1:3000'), 48731), 'other')
```

- [ ] **Step 2:** `node --test installer/test/` → FAIL
- [ ] **Step 3:** Implement. `--attiva`: state `other` → explain and exit 1; otherwise `serve --bg 48731`, `set --unattended=true`, print the address and the reminder to disable key expiry in the Tailscale panel. `--disattiva`: only when `ours`, `serve --https=443 off`. Check the JSON shape against a real `serve status --json` or the Tailscale source before relying on it.
- [ ] **Step 4:** Tests pass; with Tailscale missing the script prints one Italian sentence and exits 1
- [ ] **Step 5:** Commit `feat(installer): add remote access script`

### Task 4: Installer

**Files:**
- Create: `installer/package.json` (version 1.1.0, exact dependencies `better-sqlite3` 13.2.0, `express`, `zod`), `installer/build.mjs`, `installer/bioframe.iss`, `installer/bioframe.ico`, `installer/runtime/servizio.mjs`, `installer/runtime/attendi.mjs`, `installer/test-backend.mjs`, `installer/vitest.backend.config.mjs`, `installer/test/servizio.test.mjs`
- Modify: `.gitignore` (`installer/{cache,staging,output}/`)
- Delete: `desktop/`

**Interfaces:**
- Consumes: `service.js` and its environment (Task 1), `accesso-remoto.cmd` (Task 3).
- Produces: `serviceXml({ app, data }): string` for WinSW; `attendi.mjs` exits 0 when `/api/status` answers within 60 s; commands `npm run test:backend`, `npm run dist` → `installer/output/BioFrame-Setup-1.1.0.exe`.

- [ ] **Step 1: Write the failing test** for `serviceXml`: escapes `&` in paths; contains `<startmode>Automatic</startmode>`, `NT AUTHORITY\LocalService`, the three environment variables and the log folder.
- [ ] **Step 2:** `node --test installer/test/` → FAIL, then implement `servizio.mjs` → PASS
- [ ] **Step 3:** `build.mjs`: download and verify Node and WinSW, compile backend and frontend, install production dependencies with the packaged Node, then stop if staging holds any `.db`, `.env` or development entry (`index.js`, `seed-cli.js`), then run ISCC.
- [ ] **Step 4:** `test-backend.mjs`: run the backend suite with packaged Node and better-sqlite3 13.2.0 → all pass
- [ ] **Step 5:** `bioframe.iss`: admin, x64, Italian. Before copying: stop if 1.0.0 is installed; stop and remove an existing service. After copying: create data folders, reset and set permissions (SYSTEM, Administrators: full; LocalService: modify; nobody else), install and start the service, wait for it, report failures with the log path. Shortcuts: `BioFrame` on desktop and Start menu → `http://localhost:48731`; Start menu also `Guida`, `Attiva accesso remoto`, `Disattiva accesso remoto`. Uninstall: remove our Serve entry, stop and remove the service, keep the data and say where it is.
- [ ] **Step 6:** Delete `desktop/`, run `npm run dist` → setup created
- [ ] **Step 7:** Commit `feat(installer): replace desktop app with Windows service`

### Task 5: Real installation, guide and delivery

**Files:**
- Modify: `frontend/public/guida.html`, `README.md`, `CLAUDE.md`

- [ ] **Step 1:** Update the guide: installing as administrator, opening from the icon, remote access and iPhone icon (turn off "Apri come app web"), always logging out because closing the browser may not end the session, new data folder, daily copies made even on unused days, troubleshooting. Remove F1 and File menu.
- [ ] **Step 2:** Rebuild and install on the development PC (the user confirms the Windows prompt). Check: service running as LocalService; first setup, sample data, PDF, backup and restore in the browser; a standard user cannot read the data folder; killing the process restarts it; port reachable only on 127.0.0.1.
- [ ] **Step 3:** Install again over it → data intact. Uninstall → service gone, data kept. Remove only the test data created here.
- [ ] **Step 4:** Copy setup and guide PDF to `E:\BioFrame-installer`, compare hashes. Commit and push.
- [ ] **Step 5:** At the center, with the user: uninstall 1.0.0, install 1.1.0, activate remote access, restart the PC and, **without logging in to Windows**, open BioFrame from the phone.
