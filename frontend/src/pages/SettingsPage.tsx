import { useEffect, useState } from 'react'
import { Plus, Save } from 'lucide-react'
import { api } from '../api/client'
import TopBar from '../components/TopBar'
import { errorText, passwordProblem } from '../lib/password'
import CenterFields from '../session/CenterFields'
import PasswordFields from '../session/PasswordFields'
import RecoveryCode from '../session/RecoveryCode'
import DataTab from './DataTab'
import { useSession } from '../session/SessionContext'
import type { Center, Role, UserAccount } from '@shared/types'

const ROLE: Record<Role, string> = { admin: 'Amministratore', operator: 'Operatore' }
const NO_PW = { password: '', confirm: '' }

function Message({ error, ok }: { error: string; ok?: string }) {
  if (error) return <div role="alert" className="form-error">{error}</div>
  return ok ? <div role="status" className="hint">{ok}</div> : null
}

function CenterTab() {
  const { user, reload } = useSession()
  const [center, setCenter] = useState<Center | null>(null)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const isAdmin = user.role === 'admin'
  useEffect(() => { api.center.get().then(setCenter).catch(e => setError(errorText(e))) }, [])

  async function save(e: React.FormEvent) {
    e.preventDefault()
    setOk('')
    if (!center?.name.trim()) return setError('Scrivi la denominazione del centro')
    setError('')
    try {
      setCenter(await api.center.update(center))
      await reload()
      setOk('Dati del centro salvati')
    } catch (err) { setError(errorText(err)) }
  }

  return (
    <form className="card stack" onSubmit={save}>
      <p className="hint">{isAdmin ? "Compaiono nell'app e a piè di ogni pagina dei report PDF." : 'Solo un amministratore può modificare questi dati.'}</p>
      {center && <CenterFields value={center} disabled={!isAdmin} onChange={c => { setCenter(c); setOk('') }} />}
      <Message error={error} ok={ok} />
      {isAdmin && center && <button className="btn btn-primary" style={{ alignSelf: 'flex-start' }}><Save size={14} /> Salva</button>}
    </form>
  )
}

type Editing = { id: number | null; username: string; role: Role }

function UsersTab() {
  const { user: me, reload } = useSession()
  const [users, setUsers] = useState<UserAccount[]>([])
  const [form, setForm] = useState<Editing | null>(null)
  const [pw, setPw] = useState(NO_PW)
  const [deleting, setDeleting] = useState<number | null>(null)
  const [error, setError] = useState('')
  const load = () => api.users.list().then(setUsers).catch(e => setError(errorText(e)))
  useEffect(() => { load() }, [])

  function open(f: Editing | null) { setForm(f); setPw(NO_PW); setError(''); setDeleting(null) }

  async function save(e: React.FormEvent) {
    e.preventDefault()
    if (!form) return
    const changesPassword = form.id === null || pw.password !== '' || pw.confirm !== ''
    const problem = form.username.trim().length < 3 ? 'Il nome utente deve avere almeno 3 caratteri'
      : changesPassword ? passwordProblem(pw.password, pw.confirm) : null
    if (problem) return setError(problem)
    try {
      if (form.id === null) await api.users.create({ username: form.username, role: form.role, password: pw.password })
      else await api.users.update(form.id, { username: form.username, role: form.role, password: pw.password || undefined })
      open(null)
      await load()
      if (form.id === me.id) await reload()
    } catch (err) { setError(errorText(err)) }
  }

  async function remove(u: UserAccount) {
    setError('')
    try {
      await api.users.delete(u.id)
      setDeleting(null)
      await load()
    } catch (err) { setError(errorText(err)) }
  }

  return (
    <div className="card stack">
      <p className="hint">Gli operatori lavorano su atleti, misurazioni e report. Gli amministratori gestiscono anche centro, utenti ed eliminazione degli atleti.</p>
      {users.map(u => (
        <div key={u.id} style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10, borderTop: '1px solid var(--border)', paddingTop: 12 }}>
          <div style={{ flex: 1, minWidth: 150 }}>
            <div style={{ fontWeight: 600, overflowWrap: 'anywhere' }}>{u.username}{u.id === me.id && ' (tu)'}</div>
            <div className="hint">{ROLE[u.role]}</div>
          </div>
          {deleting === u.id ? (
            <>
              <span className="hint">Eliminare questo accesso?</span>
              <button className="btn btn-danger" onClick={() => remove(u)}>Conferma</button>
              <button className="btn btn-ghost" onClick={() => setDeleting(null)}>Annulla</button>
            </>
          ) : (
            <>
              <button className="btn btn-ghost" onClick={() => open({ id: u.id, username: u.username, role: u.role })}>Modifica</button>
              {u.id !== me.id && <button className="btn btn-danger" onClick={() => { open(null); setDeleting(u.id) }}>Elimina</button>}
            </>
          )}
        </div>
      ))}
      {form ? (
        <form className="stack" onSubmit={save} style={{ borderTop: '1px solid var(--border)', paddingTop: 16 }}>
          <h2 style={{ fontSize: '1rem' }}>{form.id === null ? 'Nuovo utente' : 'Modifica utente'}</h2>
          <div className="field-group"><label htmlFor="user-name">Nome utente</label>
            <input id="user-name" autoFocus autoComplete="off" maxLength={40} value={form.username} onChange={e => setForm({ ...form, username: e.target.value })} /></div>
          <div className="field-group"><label htmlFor="user-role">Ruolo</label>
            <select id="user-role" value={form.role} onChange={e => setForm({ ...form, role: e.target.value as Role })}>
              <option value="operator">Operatore</option><option value="admin">Amministratore</option>
            </select></div>
          {form.id !== null && <p className="hint">Lascia vuota la password per non cambiarla. Se la cambi, l'utente dovrà entrare di nuovo.</p>}
          <PasswordFields {...pw} onChange={(password, confirm) => setPw({ password, confirm })} />
          <Message error={error} />
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-primary"><Save size={14} /> Salva</button>
            <button type="button" className="btn btn-ghost" onClick={() => open(null)}>Annulla</button>
          </div>
        </form>
      ) : (
        <>
          <Message error={error} />
          <button className="btn btn-primary" style={{ alignSelf: 'flex-start' }} onClick={() => open({ id: null, username: '', role: 'operator' })}><Plus size={14} /> Nuovo utente</button>
        </>
      )}
    </div>
  )
}

function AccessTab() {
  const { user } = useSession()
  const [current, setCurrent] = useState('')
  const [pw, setPw] = useState(NO_PW)
  const [msg, setMsg] = useState({ error: '', ok: '' })
  const [confirm, setConfirm] = useState('')
  const [code, setCode] = useState('')
  const [codeError, setCodeError] = useState('')

  async function change(e: React.FormEvent) {
    e.preventDefault()
    const problem = passwordProblem(pw.password, pw.confirm)
    if (problem) return setMsg({ error: problem, ok: '' })
    try {
      await api.session.changePassword({ current, password: pw.password })
      setCurrent('')
      setPw(NO_PW)
      setMsg({ error: '', ok: 'Password cambiata. Gli altri dispositivi dovranno entrare di nuovo.' })
    } catch (err) { setMsg({ error: errorText(err), ok: '' }) }
  }

  async function regenerate(e: React.FormEvent) {
    e.preventDefault()
    setCodeError('')
    try {
      setCode((await api.session.newRecoveryCode(confirm)).recovery_code)
      setConfirm('')
    } catch (err) { setCodeError(errorText(err)) }
  }

  return (
    <div className="stack">
      <form className="card stack" onSubmit={change}>
        <h2 style={{ fontSize: '1rem' }}>Cambia la tua password</h2>
        <div className="field-group"><label htmlFor="current-password">Password attuale</label>
          <input id="current-password" type="password" autoComplete="current-password" required value={current} onChange={e => setCurrent(e.target.value)} /></div>
        <PasswordFields {...pw} label="Nuova password" onChange={(password, c) => setPw({ password, confirm: c })} />
        <Message {...msg} />
        <button className="btn btn-primary" style={{ alignSelf: 'flex-start' }}>Cambia password</button>
      </form>
      {user.role === 'admin' && (
        <div className="card">
          <h2 style={{ fontSize: '1rem', marginBottom: 10 }}>Codice di recupero</h2>
          {code ? <RecoveryCode code={code} onDone={() => setCode('')} doneLabel="Fatto" /> : (
            <form className="stack" onSubmit={regenerate}>
              <p className="hint">Se hai perso il codice puoi crearne uno nuovo. Quello vecchio smette di funzionare.</p>
              <div className="field-group"><label htmlFor="code-password">La tua password</label>
                <input id="code-password" type="password" autoComplete="current-password" required value={confirm} onChange={e => setConfirm(e.target.value)} /></div>
              <Message error={codeError} />
              <button className="btn btn-ghost" style={{ alignSelf: 'flex-start' }}>Crea un nuovo codice</button>
            </form>
          )}
        </div>
      )}
    </div>
  )
}

export default function SettingsPage() {
  const { user } = useSession()
  const [tab, setTab] = useState('center')
  const tabs = [['center', 'Centro'], ...(user.role === 'admin' ? [['users', 'Utenti'], ['data', 'Dati']] : []), ['access', 'Il mio accesso']]
  return (
    <div>
      <TopBar back="/" />
      <div className="container" style={{ maxWidth: 680, paddingTop: 28, paddingBottom: 40 }}>
        <h1 style={{ fontSize: '1.3rem', marginBottom: 14 }}>Impostazioni</h1>
        <div className="tabs">
          {tabs.map(([id, label]) => (
            <button key={id} aria-current={tab === id ? 'page' : undefined} onClick={() => setTab(id)}>{label}</button>
          ))}
        </div>
        {tab === 'center' && <CenterTab />}
        {tab === 'users' && user.role === 'admin' && <UsersTab />}
        {tab === 'data' && user.role === 'admin' && <DataTab />}
        {tab === 'access' && <AccessTab />}
      </div>
    </div>
  )
}
