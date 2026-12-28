import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { api } from '../../api/client'
import SubTabs from '../../components/SubTabs'
import MeasurementHistory, { type Column } from '../../components/MeasurementHistory'
import TrendGrid from '../../components/TrendGrid'
import ErrorNote from '../../components/ErrorNote'
import { today } from '../../lib/dateTime'
import { useMeasurements } from '../../lib/useMeasurements'
import { plain } from '../../lib/format'
import type { StrengthMeasurement, NewStrengthMeasurement } from '@shared/types'

type View = 'insert' | 'history' | 'charts'
const emptyForm = (): NewStrengthMeasurement => ({ date: today(), body_weight_kg: 0 })

const COLS: Column<StrengthMeasurement>[] = [
  { key: 'squat_1rm_kg', label: 'Squat', format: v => `${plain(v)} kg` },
  { key: 'bench_1rm_kg', label: 'Panca', format: v => `${plain(v)} kg` },
  { key: 'deadlift_1rm_kg', label: 'Stacco', format: v => `${plain(v)} kg` },
  { key: 'ohp_1rm_kg', label: 'OHP', format: v => `${plain(v)} kg` },
  { key: 'squat_rel', label: 'Squat rel.', format: v => `${plain(v)}x` },
]

export default function StrengthPage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)
  const [view, setView] = useState<View>('insert')
  const [form, setForm] = useState<NewStrengthMeasurement>(emptyForm)
  const [editId, setEditId] = useState<number | null>(null)
  const { measurements, error, saving, save, remove, clearError } = useMeasurements(api.strength, athleteId)

  const setF = (k: keyof NewStrengthMeasurement) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: k === 'date' || k === 'notes' ? e.target.value : (e.target.value === '' ? undefined : Number(e.target.value)) }))

  async function handleSave() {
    if (!await save(() => form, editId)) return
    setEditId(null)
    setForm(emptyForm())
    setView('history')
  }

  function startEdit(m: StrengthMeasurement) {
    setForm({ date: m.date, body_weight_kg: m.body_weight_kg, squat_1rm_kg: m.squat_1rm_kg, bench_1rm_kg: m.bench_1rm_kg, deadlift_1rm_kg: m.deadlift_1rm_kg, ohp_1rm_kg: m.ohp_1rm_kg, notes: m.notes })
    setEditId(m.id); setView('insert')
  }


  function numField(label: string, k: keyof NewStrengthMeasurement, unit = 'kg') {
    return (
      <label className="field-group" key={k}>
        <span className="field-label">{label} <span style={{ color: 'var(--text-muted)' }}>({unit})</span></span>
        <input type="number" step="0.5" value={form[k] == null || form[k] === 0 ? '' : String(form[k])} onChange={setF(k)} placeholder="—" />
      </label>
    )
  }

  return (
    <div>
      <SubTabs active={view} onChange={setView} />
      {view === 'insert' && (
        <div>
          <div className="form-section">
            <div className="form-section-title">Dati base</div>
            <div className="form-grid">
              <label className="field-group"><span className="field-label">Data</span><input type="date" value={form.date} onChange={setF('date')} /></label>
              {numField('Peso corporeo', 'body_weight_kg')}
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">1RM (kg) — lascia vuoto se non testato</div>
            <div className="form-grid">
              {numField('Squat', 'squat_1rm_kg')}
              {numField('Panca piana', 'bench_1rm_kg')}
              {numField('Stacco da terra', 'deadlift_1rm_kg')}
              {numField('Overhead press', 'ohp_1rm_kg')}
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              <Save size={14} /> {saving ? 'Salvataggio...' : editId ? 'Aggiorna' : 'Salva'}
            </button>
            {editId && <button className="btn btn-ghost" onClick={() => { setEditId(null); setForm(emptyForm()); clearError() }}>Annulla</button>}
          </div>
        </div>
      )}
      {view === 'history' && <MeasurementHistory measurements={measurements} columns={COLS} onEdit={startEdit} onDelete={remove} />}
      {view === 'charts' && (
        <TrendGrid measurements={measurements} metrics={[
          { label: 'Squat', value: m => m.squat_rel, unit: '× peso' },
          { label: 'Panca', value: m => m.bench_rel, unit: '× peso' },
          { label: 'Stacco', value: m => m.deadlift_rel, unit: '× peso' },
          { label: 'Overhead press', value: m => m.ohp_rel, unit: '× peso' },
        ]} />
      )}
      <ErrorNote error={error} />
    </div>
  )
}
