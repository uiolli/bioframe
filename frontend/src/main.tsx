import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import SessionProvider from './session/SessionContext'
import '@fontsource-variable/inter'
import './index.css'
import { Chart } from 'chart.js'

Chart.defaults.animation = false // i valori si leggono subito, senza attendere il disegno

function AppShell() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <div style={{ flex: 1 }}>
        <SessionProvider><App /></SessionProvider>
      </div>
      <footer style={{
        borderTop: '1px solid var(--border)',
        background: 'var(--bg-secondary)',
        padding: '12px 20px',
        textAlign: 'center',
        fontSize: '0.68rem',
        color: 'var(--text-secondary)',
        lineHeight: 1.6,
      }}>
        BioFrame · sviluppato da <span style={{ color: 'var(--text-secondary)' }}>DevTub</span>
      </footer>
    </div>
  )
}

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppShell />
    </BrowserRouter>
  </React.StrictMode>
)
