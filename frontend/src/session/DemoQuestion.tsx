import { useState } from 'react'
import { api } from '../api/client'
import { errorText } from '../lib/password'

/** Ultimo passo della prima configurazione: provare con dati inventati o partire da zero. */
export default function DemoQuestion({ onDone }: { onDone: () => void }) {
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  async function load() {
    setBusy(true)
    setError('')
    try {
      await api.data.loadDemo()
      onDone()
    } catch (err) { setError(errorText(err)); setBusy(false) }
  }

  return (
    <div className="stack">
      <h2 style={{ fontSize: '1.05rem' }}>Vuoi caricare dei dati di esempio?</h2>
      <p>Sono cinque atleti inventati, con un anno di misure in ogni sezione. Servono a provare grafici e report prima di inserire persone reali.</p>
      <p className="hint">Nell'elenco hanno la scritta "Esempio". Puoi toglierli tutti insieme quando vuoi da Impostazioni, scheda Dati: gli atleti che avrai inserito tu restano.</p>
      {error && <div role="alert" className="form-error">{error}</div>}
      <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap' }}>
        <button type="button" className="btn btn-primary" disabled={busy} onClick={load}>{busy ? 'Caricamento...' : 'Sì, carica gli esempi'}</button>
        <button type="button" className="btn btn-ghost" disabled={busy} onClick={onDone}>No, parti da zero</button>
      </div>
    </div>
  )
}
