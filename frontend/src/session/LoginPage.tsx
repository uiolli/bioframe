import { useState } from 'react'
import { api } from '../api/client'
import { errorText, passwordProblem } from '../lib/password'
import PasswordFields from './PasswordFields'
import RecoveryCode from './RecoveryCode'
import type { AppStatus } from '@shared/types'

interface Props { center: AppStatus['center']; expired: boolean; onDone: () => void }

export default function LoginPage({ center, expired, onDone }: Props) {
  const [mode, setMode] = useState<'login' | 'recover'>('login')
  const [username, setUsername] = useState('')
  const [password, setPassword] = useState('')
  const [code, setCode] = useState('')
  const [pw, setPw] = useState({ password: '', confirm: '' })
  const [newCode, setNewCode] = useState('')
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  async function submit(e: React.FormEvent) {
    e.preventDefault()
    if (mode === 'recover') {
      const problem = passwordProblem(pw.password, pw.confirm)
      if (problem) return setError(problem)
    }
    setBusy(true)
    setError('')
    try {
      if (mode === 'login') {
        await api.session.login({ username, password })
        onDone()
      } else {
        setNewCode((await api.session.recover({ code, username, password: pw.password })).recovery_code)
      }
    } catch (err) { setError(errorText(err)) } finally { setBusy(false) }
  }

  function change(to: 'login' | 'recover') { setMode(to); setError(''); setPassword('') }

  return (
    <div className="container" style={{ maxWidth: 440, paddingTop: 64, paddingBottom: 40 }}>
      <div style={{ textAlign: 'center', marginBottom: 22 }}>
        {center?.logo && <img src={center.logo} alt="" style={{ maxHeight: 80, maxWidth: 240, background: '#fff', borderRadius: 10, padding: 8, marginBottom: 12 }} />}
        <h1 style={{ fontSize: '1.3rem', overflowWrap: 'anywhere' }}>{center?.name}</h1>
      </div>
      <div className="card">
        {newCode ? (
          <>
            <h2 style={{ fontSize: '1rem', marginBottom: 10 }}>Password cambiata. Ecco il nuovo codice di recupero</h2>
            <RecoveryCode code={newCode} onDone={onDone} doneLabel="Entra" />
          </>
        ) : (
          <form className="stack" onSubmit={submit}>
            {mode === 'login' && expired && <p role="status" className="hint">La sessione è scaduta. Entra di nuovo per continuare.</p>}
            {mode === 'recover' && <p className="hint">Il codice di recupero cambia la password di un amministratore. Se sei un operatore, chiedi a un amministratore di darti una nuova password.</p>}
            {mode === 'recover' && (
              <div className="field-group">
                <label htmlFor="code">Codice di recupero</label>
                <input id="code" autoFocus autoComplete="off" required value={code} onChange={e => setCode(e.target.value)} />
              </div>
            )}
            <div className="field-group">
              <label htmlFor="username">Nome utente</label>
              <input id="username" autoFocus={mode === 'login'} autoComplete="username" required value={username} onChange={e => setUsername(e.target.value)} />
            </div>
            {mode === 'login' ? (
              <div className="field-group">
                <label htmlFor="password">Password</label>
                <input id="password" type="password" autoComplete="current-password" required value={password} onChange={e => setPassword(e.target.value)} />
              </div>
            ) : <PasswordFields {...pw} label="Nuova password" onChange={(password, confirm) => setPw({ password, confirm })} />}
            {error && <div role="alert" className="form-error">{error}</div>}
            <button className="btn btn-primary" style={{ justifyContent: 'center' }} disabled={busy}>
              {busy ? 'Attendi...' : mode === 'login' ? 'Entra' : 'Cambia password'}
            </button>
            <button type="button" className="link-btn" onClick={() => change(mode === 'login' ? 'recover' : 'login')}>
              {mode === 'login' ? 'Password dimenticata?' : "Torna all'accesso"}
            </button>
          </form>
        )}
      </div>
    </div>
  )
}
