import { useEffect, useRef, useState, type FormEvent } from 'react'
import { api } from '../api/client'
import { formatDay } from '../lib/silhouette/measures'
import { SESSION_GROUPS, buildSession, type GroupKey, type SessionForm } from '../lib/session'

interface Props { athleteId: number; open: boolean; onClose: () => void; onSaved: () => void }

const today = () => new Date().toLocaleDateString('sv-SE') // AAAA-MM-GG, nel fuso del PC
const empty = (height = ''): SessionForm =>
  ({ date: today(), height, weight: '', notes: '', groups: ['skinfolds', 'girths', 'bones'], values: {} })
const text = (v: number) => String(v).replace('.', ',')

interface Previous { height?: { date: string; value: string }; bones?: { date: string; values: Record<string, string> } }

export default function NewSessionDialog({ athleteId, open, onClose, onSaved }: Props) {
  const ref = useRef<HTMLDialogElement>(null)
  const [form, setForm] = useState<SessionForm>(() => empty())
  const [previous, setPrevious] = useState<Previous>({})
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    const dialog = ref.current
    if (open && !dialog?.open) dialog?.showModal()
    if (!open && dialog?.open) dialog.close()
  }, [open])

  // Statura e diametri cambiano poco: si propongono dall'ultima misurazione
  useEffect(() => {
    if (!open) return
    let current = true
    Promise.all([api.somatotype.list(athleteId), api.bodyComposition.list(athleteId)]).then(([soma, body]) => {
      if (!current) return
      const last = [...soma, ...body].sort((a, b) => b.date.localeCompare(a.date))[0]
      const height = last && { date: last.date, value: text(last.height_cm) }
      const bones = soma[0] && { date: soma[0].date, values: {
        humerus_cm: text(soma[0].humerus_cm), femur_cm: text(soma[0].femur_cm),
        ...(soma[0].wrist_cm ? { wrist_cm: text(soma[0].wrist_cm) } : {}),
      } }
      setPrevious({ height, bones })
      if (height) setForm(f => f.height ? f : { ...f, height: height.value })
    }).catch(() => {}) // senza proposte il modulo funziona lo stesso
    return () => { current = false }
  }, [open, athleteId])

  const set = (patch: Partial<SessionForm>) => { setError(''); setForm(f => ({ ...f, ...patch })) }
  const setValue = (key: string, value: string) => { setError(''); setForm(f => ({ ...f, values: { ...f.values, [key]: value } })) }
  const toggle = (key: GroupKey) =>
    set({ groups: form.groups.includes(key) ? form.groups.filter(g => g !== key) : [...form.groups, key] })

  async function save(e: FormEvent) {
    e.preventDefault()
    const result = buildSession(form)
    if ('error' in result) return setError(result.error)
    setSaving(true)
    try {
      await api.measurementSession.create(athleteId, result.payload)
      setForm(empty(form.height))
      onSaved()
    } catch (err) { setError(err instanceof Error ? err.message : String(err)) }
    setSaving(false)
  }

  return (
    // Chiudendo con Esc i valori restano: li cancella solo «Annulla»
    <dialog ref={ref} className="dialog" aria-labelledby="session-title" onClose={onClose}>
      <form onSubmit={save} noValidate>
        <h2 id="session-title">Nuova misurazione</h2>
        <p className="hint">Una sola sessione: statura e peso si inseriscono una volta e valgono per tutte le sezioni.</p>

        <div className="form-grid" style={{ marginTop: 16 }}>
          <div className="field-group"><label htmlFor="s-date">Data</label>
            <input id="s-date" type="date" value={form.date} onChange={e => set({ date: e.target.value })} /></div>
          <div className="field-group"><label htmlFor="s-height">Statura (cm)</label>
            <input id="s-height" inputMode="decimal" value={form.height} onChange={e => set({ height: e.target.value })} />
            {previous.height && form.height === previous.height.value && <span className="field-note">dal {formatDay(previous.height.date)}</span>}</div>
          <div className="field-group"><label htmlFor="s-weight">Peso (kg)</label>
            <input id="s-weight" inputMode="decimal" value={form.weight} onChange={e => set({ weight: e.target.value })} /></div>
        </div>

        <fieldset className="choices">
          <legend>Cosa misuri oggi?</legend>
          {SESSION_GROUPS.map(g => (
            <label key={g.key} className="check">
              <input type="checkbox" checked={form.groups.includes(g.key)} onChange={() => toggle(g.key)} />{g.label}
            </label>
          ))}
        </fieldset>

        {SESSION_GROUPS.filter(g => form.groups.includes(g.key)).map(g => (
          <fieldset key={g.key} className="session-group">
            <legend>{g.label}{g.unit && ` (${g.unit})`}</legend>
            {g.key === 'bones' && previous.bones && (
              <button type="button" className="link-btn" style={{ marginBottom: 8, padding: 0 }}
                onClick={() => { setError(''); setForm(f => ({ ...f, values: { ...f.values, ...previous.bones!.values } })) }}>
                Riprendi i diametri del {formatDay(previous.bones.date)}
              </button>
            )}
            <div className="form-grid">
              {g.fields.map(f => (
                <div key={f.key} className="field-group">
                  <label htmlFor={`s-${f.key}`}>{f.label}</label>
                  <input id={`s-${f.key}`} inputMode="decimal" value={form.values[f.key] ?? ''} onChange={e => setValue(f.key, e.target.value)} />
                </div>
              ))}
            </div>
          </fieldset>
        ))}

        <div className="field-group" style={{ marginTop: 18 }}><label htmlFor="s-notes">Note</label>
          <textarea id="s-notes" rows={2} value={form.notes} onChange={e => set({ notes: e.target.value })} /></div>

        <div className="dialog-actions">
          {error && <div role="alert" className="form-error" style={{ flex: '1 1 100%' }}>{error}</div>}
          <button type="button" className="btn btn-ghost" onClick={() => { setForm(empty(previous.height?.value)); setError(''); onClose() }}>Annulla</button>
          <button className="btn btn-primary" disabled={saving}>{saving ? 'Salvataggio…' : 'Salva sessione'}</button>
        </div>
      </form>
    </dialog>
  )
}
