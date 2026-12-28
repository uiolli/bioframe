import { useState } from 'react'
import { api } from '../api/client'
import { errorText, passwordProblem } from '../lib/password'
import DemoQuestion from './DemoQuestion'
import CenterFields, { EMPTY_CENTER } from './CenterFields'
import PasswordFields from './PasswordFields'
import RecoveryCode from './RecoveryCode'

const STEPS = ['Il centro', 'Amministratore', 'Codice di recupero', 'Dati di esempio']

export default function SetupPage({ onDone }: { onDone: () => void }) {
  const [step, setStep] = useState(0)
  const [center, setCenter] = useState(EMPTY_CENTER)
  const [username, setUsername] = useState('')
  const [pw, setPw] = useState({ password: '', confirm: '' })
  const [code, setCode] = useState('')
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  async function next(e: React.FormEvent) {
    e.preventDefault()
    if (step === 0) {
      if (!center.name.trim()) return setError('Scrivi la denominazione del centro')
      setError('')
      return setStep(1)
    }
    const problem = username.trim().length < 3 ? 'Il nome utente deve avere almeno 3 caratteri' : passwordProblem(pw.password, pw.confirm)
    if (problem) return setError(problem)
    setSaving(true)
    setError('')
    try {
      setCode((await api.session.setup({ center, admin: { username, password: pw.password } })).recovery_code)
      setStep(2)
    } catch (err) { setError(errorText(err)) } finally { setSaving(false) }
  }

  return (
    <div className="container" style={{ maxWidth: 600, paddingTop: 40, paddingBottom: 40 }}>
      <div className="topbar-logo" style={{ display: 'inline-block' }}>BIOFRAME</div>
      <h1 style={{ fontSize: '1.4rem', margin: '6px 0 4px' }}>Prima configurazione</h1>
      <p style={{ color: 'var(--text-secondary)', fontSize: '0.88rem', marginBottom: 18 }}>Passo {step + 1} di {STEPS.length}: {STEPS[step]}</p>
      <div className="card">
        {step === 3 ? <DemoQuestion onDone={onDone} /> : step === 2 ? <RecoveryCode code={code} onDone={() => setStep(3)} doneLabel="Avanti" /> : (
          <form className="stack" onSubmit={next}>
            {step === 0 ? (
              <>
                <p className="hint">Questi dati compaiono nell'app e nei report PDF. Potrai cambiarli in Impostazioni.</p>
                <CenterFields value={center} onChange={c => { setCenter(c); setError('') }} />
              </>
            ) : (
              <>
                <p className="hint">L'amministratore gestisce i dati del centro e crea gli accessi per i collaboratori.</p>
                <div className="field-group">
                  <label htmlFor="setup-username">Nome utente</label>
                  <input id="setup-username" autoFocus autoComplete="username" maxLength={40} value={username} onChange={e => setUsername(e.target.value)} />
                </div>
                <PasswordFields {...pw} onChange={(password, confirm) => setPw({ password, confirm })} />
              </>
            )}
            {error && <div role="alert" className="form-error">{error}</div>}
            <div style={{ display: 'flex', gap: 10 }}>
              {step === 1 && <button type="button" className="btn btn-ghost" onClick={() => { setStep(0); setError('') }}>Indietro</button>}
              <button className="btn btn-primary" disabled={saving}>{saving ? 'Salvataggio...' : 'Avanti'}</button>
            </div>
          </form>
        )}
      </div>
    </div>
  )
}
