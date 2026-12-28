// BioFrame per Windows: avvia il server su questo computer e lo mostra in una finestra.
const { app, BrowserWindow, Menu, dialog, session, shell } = require('electron')
const fs = require('fs')
const path = require('path')

// Cartella dati alternativa, per le prove: non tocca quella di chi usa il programma
if (process.env.BIOFRAME_DATA) app.setPath('userData', path.resolve(process.env.BIOFRAME_DATA))
app.commandLine.appendSwitch('lang', 'it')

const PORT = 48731 // fissa, così l'indirizzo resta lo stesso; se è occupata se ne usa una libera
const dataDir = path.join(app.getPath('userData'), 'dati')
const backupDir = path.join(app.getPath('userData'), 'copie')
const icon = path.join(__dirname, 'app/web/icon.png')

let server
let origin = ''
let mainWindow
let guideWindow

const webPreferences = { contextIsolation: true, nodeIntegration: false, sandbox: true, spellcheck: false }

/** Le finestre mostrano solo pagine di BioFrame. */
function lock(win) {
  win.webContents.on('will-navigate', (event, url) => { if (new URL(url).origin !== origin) event.preventDefault() })
  win.webContents.setWindowOpenHandler(({ url }) => {
    if (url === `${origin}/guida.html`) openGuide()
    return { action: 'deny' }
  })
}

function openGuide() {
  if (guideWindow) return guideWindow.focus()
  guideWindow = new BrowserWindow({ width: 980, height: 860, title: 'Guida di BioFrame', icon, webPreferences })
  guideWindow.on('closed', () => { guideWindow = undefined })
  lock(guideWindow)
  guideWindow.loadURL(`${origin}/guida.html`)
}

function openMain() {
  mainWindow = new BrowserWindow({ width: 1280, height: 860, minWidth: 380, minHeight: 500, show: false, backgroundColor: '#0d0d0f', icon, webPreferences })
  mainWindow.once('ready-to-show', () => { mainWindow.maximize(); mainWindow.show() })
  mainWindow.on('closed', () => app.quit())
  lock(mainWindow)
  mainWindow.loadURL(origin)
}

function openBackups() {
  fs.mkdirSync(backupDir, { recursive: true })
  shell.openPath(backupDir)
}

const menu = Menu.buildFromTemplate([
  { label: 'File', submenu: [
    { label: 'Apri la cartella delle copie di sicurezza', click: openBackups },
    { type: 'separator' },
    { label: 'Esci', role: 'quit' },
  ] },
  { label: 'Modifica', submenu: [
    { label: 'Annulla', role: 'undo' }, { label: 'Ripeti', role: 'redo' }, { type: 'separator' },
    { label: 'Taglia', role: 'cut' }, { label: 'Copia', role: 'copy' }, { label: 'Incolla', role: 'paste' }, { label: 'Seleziona tutto', role: 'selectAll' },
  ] },
  { label: 'Visualizza', submenu: [
    { label: 'Aggiorna', role: 'reload' }, { type: 'separator' },
    { label: 'Ingrandisci', role: 'zoomIn', accelerator: 'CmdOrCtrl+Plus' }, { label: 'Riduci', role: 'zoomOut' }, { label: 'Dimensioni normali', role: 'resetZoom' },
    { type: 'separator' }, { label: 'Schermo intero', role: 'togglefullscreen' },
  ] },
  { label: 'Aiuto', submenu: [
    { label: 'Guida', accelerator: 'F1', click: openGuide },
    { label: 'Informazioni su BioFrame', click: () => dialog.showMessageBox(mainWindow, {
      type: 'info', title: 'BioFrame', message: `BioFrame ${app.getVersion()}`, detail: `Sviluppato da DevTub.\n\nI dati sono in:\n${dataDir}`,
    }) },
  ] },
])

async function start() {
  const { startServer } = require('./app/server/backend/src/server.js')
  fs.mkdirSync(dataDir, { recursive: true })
  const options = { dbPath: path.join(dataDir, 'bioframe.db'), backupDir, frontendDir: path.join(__dirname, 'app/web') }
  server = await startServer({ ...options, port: PORT }).catch(err => {
    if (err.code !== 'EADDRINUSE' && err.code !== 'EACCES') throw err
    return startServer({ ...options, port: 0 })
  })
  origin = `http://127.0.0.1:${server.port}`
  // Serve solo copiare testo negli appunti (codice di recupero)
  session.defaultSession.setPermissionRequestHandler((_wc, permission, allow) => allow(permission === 'clipboard-sanitized-write'))
  // Senza questo la finestra di salvataggio mostra l'indirizzo interno del file
  session.defaultSession.on('will-download', (_event, item) => {
    item.setSaveDialogOptions({ title: 'Salva con nome', defaultPath: path.join(app.getPath('downloads'), item.getFilename()) })
  })
  Menu.setApplicationMenu(menu)
  openMain()
}

// Una sola copia aperta: due programmi sullo stesso database si disturbano
if (!app.requestSingleInstanceLock()) app.quit()
else {
  app.on('second-instance', () => {
    if (!mainWindow) return
    if (mainWindow.isMinimized()) mainWindow.restore()
    mainWindow.focus()
  })
  app.on('will-quit', () => server?.close())
  app.whenReady().then(start).catch(err => {
    dialog.showErrorBox('BioFrame non si avvia', `${err.message}\n\nI dati non sono stati modificati. Cartella dei dati:\n${dataDir}`)
    app.exit(1)
  })
}
