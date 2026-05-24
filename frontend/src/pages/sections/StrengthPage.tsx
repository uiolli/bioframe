import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { api } from '../../api/client'
import SubTabs from '../../components/SubTabs'
import MeasurementHistory, { type Column } from '../../components/MeasurementHistory'
import TrendChart from '../../components/TrendChart'
import type { StrengthMeasurement, NewStrengthMeasurement } from '@shared/types'

type View = 'insert' | 'history' | 'charts'
const EMPTY: NewStrengthMeasurement = { date: new Date().toISOString().split('T')[0], body_weight_kg: 0 }

const COLS: Column<StrengthMeasurement>[] = [
  { key: 'squat_1rm_kg', label: 'Squat', format: v => `${v} kg` },
  { key: 'bench_1rm_kg', label: 'Panca', format: v => `${v} kg` },
  { key: 'deadlift_1rm_kg', label: 'Stacco', format: v => `${v} kg` },
  { key: 'ohp_1rm_kg', label: 'OHP', format: v => `${v} kg` },
  { key: 'squat_rel', label: 'Squat rel.', format: v => `${v}x` },
]

export default function StrengthPage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)
  const [view, setView] = useState<View>('insert')
  const [measurements, setMeasurements] = useState<StrengthMeasurement[]>([])
  const [form, setForm] = useState<NewStrengthMeasurement>(EMPTY)
  const [editId, setEditId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => { api.strength.list(athleteId).then(setMeasurements) }, [athleteId])

  const setF = (k: keyof NewStrengthMeasurement) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: k === 'date' || k === 'notes' ? e.target.value : (e.target.value === '' ? undefined : Number(e.target.value)) }))

  async function handleSave() {
    setSaving(true)
    try {
      if (editId) {
        const u = await api.strength.update(athleteId, editId, form)
        setMeasurements(ms => ms.map(m => m.id === editId ? u : m)); setEditId(null)
      } else {
        const c = await api.strength.create(athleteId, form)
        setMeasurements(ms => [c, ...ms])
      }
      setForm(EMPTY); setView('history')
    } finally { setSaving(false) }
  }

  function startEdit(m: StrengthMeasurement) {
    setForm({ date: m.date, body_weight_kg: m.body_weight_kg, squat_1rm_kg: m.squat_1rm_kg, bench_1rm_kg: m.bench_1rm_kg, deadlift_1rm_kg: m.deadlift_1rm_kg, ohp_1rm_kg: m.ohp_1rm_kg, notes: m.notes })
    setEditId(m.id); setView('insert')
  }

  async function handleDelete(measId: number) {
    await api.strength.delete(athleteId, measId)
    setMeasurements(ms => ms.filter(m => m.id !== measId))
  }

  const dates = [...measurements].reverse().map(m => m.date)

  function numField(label: string, k: keyof NewStrengthMeasurement, unit = 'kg') {
    return (
      <div className="field-group" key={k}>
        <label>{label} <span style={{ color: 'var(--text-muted)' }}>({unit})</span></label>
        <input type="number" step="0.5" value={form[k] == null || form[k] === 0 ? '' : String(form[k])} onChange={setF(k)} placeholder="—" />
      </div>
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
              <div className="field-group"><label>Data</label><input type="date" value={form.date} onChange={setF('date')} /></div>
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
            {editId && <button className="btn btn-ghost" onClick={() => { setEditId(null); setForm(EMPTY) }}>Annulla</button>}
          </div>
        </div>
      )}
      {view === 'history' && <MeasurementHistory measurements={measurements} columns={COLS} onEdit={startEdit} onDelete={handleDelete} />}
      {view === 'charts' && (
        <TrendChart dates={dates} series={[
          { label: 'Squat rel.', data: [...measurements].reverse().map(m => m.squat_rel ?? 0).filter(Boolean), color: '#f0b040' },
          { label: 'Panca rel.', data: [...measurements].reverse().map(m => m.bench_rel ?? 0).filter(Boolean), color: '#4a8fdd' },
          { label: 'Stacco rel.', data: [...measurements].reverse().map(m => m.deadlift_rel ?? 0).filter(Boolean), color: '#e05252' },
        ]} yLabel="kg/BW" />
      )}
    </div>
  )
}
