import React from 'react'
import ReactDOM from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import App from './App'
import './index.css'

function AppShell() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <div style={{ flex: 1 }}>
        <App />
      </div>
      <footer style={{
        borderTop: '1px solid var(--border)',
        background: 'var(--bg-secondary)',
        padding: '12px 20px',
        textAlign: 'center',
        fontSize: '0.68rem',
        color: 'var(--text-muted)',
        lineHeight: 1.6,
      }}>
        BioFrame — Strumento di profilazione atletica
        <span style={{ margin: '0 8px', opacity: 0.4 }}>·</span>
        sviluppato da <span style={{ color: 'var(--text-secondary)' }}>Umberto Iolli</span>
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
