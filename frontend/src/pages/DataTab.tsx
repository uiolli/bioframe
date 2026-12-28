import { useEffect, useRef, useState } from 'react'
import { Download, Upload } from 'lucide-react'
import { api } from '../api/client'
import { errorText } from '../lib/password'
import { useSession } from '../session/SessionContext'
import type { DataInfo } from '@shared/types'

/** Copie di sicurezza e dati di esempio: solo amministratori. */
export default function DataTab() {
  const { reload } = useSession()
  const [info, setInfo] = useState<DataInfo | null>(null)
  const [file, setFile] = useState<File | null>(null)
  const [removing, setRemoving] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [ok, setOk] = useState('')
  const picker = useRef<HTMLInputElement>(null)
  const load = () => api.data.info().then(setInfo)
  useEffect(() => { load().catch(e => setError(errorText(e))) }, [])

  async function run(action: () => Promise<unknown>, done: string) {
    setBusy(true)
    setError('')
    setOk('')
    try {
      await action()
      setOk(done)
    } catch (err) { setError(errorText(err)) } finally { setBusy(false) }
  }

  function choose(f: File | null) { setFile(f); setError(''); setOk(''); if (picker.current) picker.current.value = '' }

  return (
    <div className="stack">
      {error && <div role="alert" className="form-error">{error}</div>}
      {ok && <div role="status" className="hint">{ok}</div>}

      <section className="card stack">
        <h2 style={{ fontSize: '1rem' }}>Copia di sicurezza</h2>
        <p className="hint">Un solo file con centro, utenti, atleti e misure. Conservalo fuori da questo computer, per esempio su una chiavetta tenuta al sicuro: contiene dati personali e non è protetto da password.</p>
        {info?.backup_dir && <p className="hint" style={{ overflowWrap: 'anywhere' }}>BioFrame ne fa anche una al giorno da solo e tiene le ultime 30, in questa cartella: {info.backup_dir}</p>}
        <a className="btn btn-primary" style={{ alignSelf: 'flex-start' }} href="/api/data/backup" download><Download size={14} /> Scarica una copia</a>
      </section>

      <section className="card stack">
        <h2 style={{ fontSize: '1rem' }}>Ripristina una copia</h2>
        <p className="hint">I dati di adesso vengono sostituiti da quelli della copia, utenti e password compresi. Poi dovrai entrare di nuovo, con un utente della copia.</p>
        <input ref={picker} type="file" accept=".db" hidden aria-label="File della copia" onChange={e => choose(e.target.files?.[0] ?? null)} />
        {file ? (
          <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
            <span style={{ flex: '1 1 200px', overflowWrap: 'anywhere' }}>Sostituire tutti i dati con <strong>{file.name}</strong>?</span>
            <button className="btn btn-danger" disabled={busy} onClick={() => run(async () => { await api.data.restore(file); await reload() }, 'Copia ripristinata')}>{busy ? 'Ripristino...' : 'Sostituisci'}</button>
            <button className="btn btn-ghost" disabled={busy} onClick={() => choose(null)}>Annulla</button>
          </div>
        ) : (
          <button className="btn btn-ghost" style={{ alignSelf: 'flex-start' }} onClick={() => picker.current?.click()}><Upload size={14} /> Scegli il file</button>
        )}
      </section>

      {info && (
        <section className="card stack">
          <h2 style={{ fontSize: '1rem' }}>Dati di esempio</h2>
          {info.demo === 0 ? (
            <>
              <p className="hint">Cinque atleti inventati, con un anno di misure in ogni sezione, per provare il programma. Gli altri atleti non cambiano.</p>
              <button className="btn btn-ghost" style={{ alignSelf: 'flex-start' }} disabled={busy} onClick={() => run(async () => { await api.data.loadDemo(); await load() }, 'Dati di esempio caricati')}>Carica i dati di esempio</button>
            </>
          ) : removing ? (
            <div style={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: 10 }}>
              <span style={{ flex: '1 1 200px' }}>Eliminare {info.demo === 1 ? "l'atleta di esempio" : `i ${info.demo} atleti di esempio`} e tutte le loro misure?</span>
              <button className="btn btn-danger" disabled={busy} onClick={() => run(async () => { await api.data.removeDemo(); setRemoving(false); await load() }, 'Dati di esempio eliminati')}>Conferma</button>
              <button className="btn btn-ghost" onClick={() => setRemoving(false)}>Annulla</button>
            </div>
          ) : (
            <>
              <p className="hint">Atleti di esempio presenti: {info.demo}. Gli altri atleti restano dove sono.</p>
              <button className="btn btn-danger" style={{ alignSelf: 'flex-start' }} onClick={() => setRemoving(true)}>Elimina i dati di esempio</button>
            </>
          )}
        </section>
      )}
    </div>
  )
}
