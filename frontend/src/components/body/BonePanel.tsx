import { useEffect, useState } from 'react'
import { Plus, Save } from 'lucide-react'
import { api } from '../../api/client'
import MeasurementHistory, { type Column } from '../MeasurementHistory'
import { MissingData } from './CompositionPanel'
import { formatDay } from '../../lib/silhouette/measures'
import { BONE_NOTE, num } from '../../lib/composition'
import { today } from '../../lib/dateTime'
import { errorText } from '../../lib/password'
import type { DexaMeasurement, NewDexaMeasurement, SomatotypeMeasurement } from '@shared/types'

type ValueKey = 'bmc_kg' | 'bmd_g_cm2' | 'z_score' | 't_score'
const VALUES: { key: ValueKey; label: string; short: string; digits: number }[] = [
  { key: 'bmc_kg', label: 'Contenuto minerale (kg)', short: 'Minerale kg', digits: 2 },
  { key: 'bmd_g_cm2', label: 'Densità minerale (g/cm²)', short: 'g/cm²', digits: 3 },
  { key: 'z_score', label: 'Z-score', short: 'Z', digits: 1 },
  { key: 't_score', label: 'T-score', short: 'T', digits: 1 },
]
const COLS: Column<DexaMeasurement>[] = [
  ...VALUES.map(v => ({ key: v.key, label: v.short, format: (x: unknown) => num(x as number, v.digits) })),
  { key: 'notes', label: 'Note' },
]

// I valori restano testo finché si scrive: così si può digitare anche "-0,4".
type Form = Record<ValueKey, string> & { date: string; notes: string }
const emptyForm = (): Form =>
  ({ date: today(), bmc_kg: '', bmd_g_cm2: '', z_score: '', t_score: '', notes: '' })
const note = { fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.55, marginTop: 12 }

export default function BonePanel({ athleteId, somatotypes }: { athleteId: number; somatotypes: SomatotypeMeasurement[] }) {
  const current = somatotypes.find(m => m.composition)
  const [exams, setExams] = useState<DexaMeasurement[]>([])
  const [form, setForm] = useState<Form | null>(null)
  const [editId, setEditId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => { api.dexa.list(athleteId).then(setExams, e => setError(errorText(e))) }, [athleteId])

  function open(exam?: DexaMeasurement) {
    setError('')
    setEditId(exam?.id ?? null)
    setForm(exam ? {
      date: exam.date, notes: exam.notes ?? '',
      ...Object.fromEntries(VALUES.map(v => [v.key, exam[v.key] == null ? '' : String(exam[v.key]).replace('.', ',')])) as Record<ValueKey, string>,
    } : emptyForm())
  }

  async function save() {
    if (!form) return
    const payload: NewDexaMeasurement = { date: form.date, notes: form.notes.trim() || undefined }
    for (const v of VALUES) {
      const text = form[v.key].trim().replace(',', '.').replace('−', '-')
      if (!text) continue
      const value = Number(text)
      if (!Number.isFinite(value)) return setError(`${v.label}: scrivi un numero`)
      payload[v.key] = value
    }
    setSaving(true)
    setError('')
    try {
      if (editId) await api.dexa.update(athleteId, editId, payload)
      else await api.dexa.create(athleteId, payload)
      setExams(await api.dexa.list(athleteId))
      setForm(null)
    } catch (e) {
      setError(errorText(e))
    } finally { setSaving(false) }
  }

  async function remove(id: number) {
    setError('')
    try { await api.dexa.delete(athleteId, id) } catch (e) { return setError(errorText(e)) }
    setExams(xs => xs.filter(x => x.id !== id))
    if (editId === id) setForm(null)
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      {!current && <MissingData latest={somatotypes[0]} hasOlder={false} />}
      {current?.composition && (
        <div className="card">
          <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Massa ossea stimata</h3>
          <div style={{ fontSize: '2.6rem', fontWeight: 700, lineHeight: 1.25 }}>
            {num(current.composition.bone_kg)} <small style={{ fontSize: '1rem', color: 'var(--text-secondary)' }}>kg</small>
          </div>
          <div style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
            {num(current.composition.bone_kg / current.weight_kg * 100)}% del peso, {formatDay(current.date)}
          </div>
          <table className="data-table" style={{ marginTop: 12, maxWidth: 320 }}>
            <thead><tr><th>Diametri</th><th>cm</th></tr></thead>
            <tbody>
              <tr><td>Polso</td><td>{num(current.wrist_cm)}</td></tr>
              <tr><td>Femore</td><td>{num(current.femur_cm)}</td></tr>
            </tbody>
          </table>
          <p style={note}>Formula di Rocha, da statura, polso e femore. {BONE_NOTE} Negli adulti cambia poco: piccole differenze dipendono di solito da come si prende la misura.</p>
        </div>
      )}

      <div className="card">
        <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>
          Esame DEXA <span style={{ fontWeight: 400, fontSize: '0.8rem', color: 'var(--text-secondary)' }}>(facoltativo)</span>
        </h3>
        <p style={{ ...note, marginTop: 6, marginBottom: 14 }}>
          Copia i valori dal referto. Il contenuto minerale è solo una parte del peso dello scheletro, quindi non si confronta con la massa ossea stimata.
        </p>
        {form ? (
          <div>
            <div className="form-grid">
              <div className="field-group"><label htmlFor="dexa-date">Data dell'esame</label>
                <input id="dexa-date" type="date" value={form.date} onChange={e => setForm({ ...form, date: e.target.value })} /></div>
              {VALUES.map(v => (
                <div className="field-group" key={v.key}><label htmlFor={`dexa-${v.key}`}>{v.label}</label>
                  <input id={`dexa-${v.key}`} type="text" autoComplete="off" value={form[v.key]} onChange={e => setForm({ ...form, [v.key]: e.target.value })} /></div>
              ))}
              <div className="field-group"><label htmlFor="dexa-notes">Note</label>
                <input id="dexa-notes" type="text" value={form.notes} onChange={e => setForm({ ...form, notes: e.target.value })} /></div>
            </div>
            {error && <div role="alert" style={{ color: 'var(--danger)', fontSize: '0.85rem', marginTop: 12 }}>{error}</div>}
            <div style={{ display: 'flex', gap: 10, marginTop: 16 }}>
              <button className="btn btn-primary" onClick={save} disabled={saving}><Save size={14} /> {saving ? 'Salvataggio...' : 'Salva referto'}</button>
              <button className="btn btn-ghost" onClick={() => setForm(null)}>Annulla</button>
            </div>
          </div>
        ) : (
          <>
            {exams.length > 0 && <MeasurementHistory measurements={exams} columns={COLS} onEdit={open} onDelete={remove} />}
            <button className="btn btn-ghost" style={{ marginTop: exams.length ? 12 : 0 }} onClick={() => open()}><Plus size={14} /> Aggiungi referto</button>
          </>
        )}
      </div>
    </div>
  )
}
