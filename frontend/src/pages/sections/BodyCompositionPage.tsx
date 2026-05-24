import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { api } from '../../api/client'
import SubTabs from '../../components/SubTabs'
import MeasurementHistory, { type Column } from '../../components/MeasurementHistory'
import TrendChart from '../../components/TrendChart'
import type { BodyCompositionMeasurement, NewBodyCompositionMeasurement } from '@shared/types'

type View = 'insert' | 'history' | 'charts'
const EMPTY: NewBodyCompositionMeasurement = { date: new Date().toISOString().split('T')[0], height_cm: 0, weight_kg: 0 }

const COLS: Column<BodyCompositionMeasurement>[] = [
  { key: 'weight_kg', label: 'Peso', format: v => `${v} kg` },
  { key: 'bmi', label: 'BMI', format: v => String(v) },
  { key: 'body_fat_pct', label: 'BF%', format: v => `${v}%` },
  { key: 'lean_mass_kg', label: 'Massa magra', format: v => `${v} kg` },
]

export default function BodyCompositionPage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)
  const [view, setView] = useState<View>('insert')
  const [measurements, setMeasurements] = useState<BodyCompositionMeasurement[]>([])
  const [form, setForm] = useState<NewBodyCompositionMeasurement>(EMPTY)
  const [editId, setEditId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => { api.bodyComposition.list(athleteId).then(setMeasurements) }, [athleteId])

  const setF = (k: keyof NewBodyCompositionMeasurement) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: k === 'date' || k === 'notes' ? e.target.value : Number(e.target.value) }))

  async function handleSave() {
    setSaving(true)
    try {
      if (editId) {
        const u = await api.bodyComposition.update(athleteId, editId, form)
        setMeasurements(ms => ms.map(m => m.id === editId ? u : m)); setEditId(null)
      } else {
        const c = await api.bodyComposition.create(athleteId, form)
        setMeasurements(ms => [c, ...ms])
      }
      setForm(EMPTY); setView('history')
    } finally { setSaving(false) }
  }

  function startEdit(m: BodyCompositionMeasurement) {
    setForm({ date: m.date, height_cm: m.height_cm, weight_kg: m.weight_kg, notes: m.notes })
    setEditId(m.id); setView('insert')
  }

  async function handleDelete(measId: number) {
    await api.bodyComposition.delete(athleteId, measId)
    setMeasurements(ms => ms.filter(m => m.id !== measId))
  }

  const dates = [...measurements].reverse().map(m => m.date)
  const latest = measurements[0]

  return (
    <div>
      <SubTabs active={view} onChange={setView} />

      {view === 'insert' && (
        <div>
          <div className="form-section">
            <div className="form-section-title">Dati base</div>
            <div className="form-grid">
              <div className="field-group"><label>Data</label><input type="date" value={form.date} onChange={setF('date')} /></div>
              <div className="field-group"><label>Altezza (cm)</label><input type="number" step="0.1" value={form.height_cm || ''} onChange={setF('height_cm')} /></div>
              <div className="field-group"><label>Peso (kg)</label><input type="number" step="0.1" value={form.weight_kg || ''} onChange={setF('weight_kg')} /></div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              <Save size={14} /> {saving ? 'Salvataggio...' : editId ? 'Aggiorna' : 'Calcola & Salva'}
            </button>
            {editId && <button className="btn btn-ghost" onClick={() => { setEditId(null); setForm(EMPTY) }}>Annulla</button>}
          </div>
          {latest && (
            <div style={{ marginTop: 24, display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
              {[['BMI', latest.bmi, '#f0b040'], ['BF%', `${latest.body_fat_pct}%`, '#e05252'], ['Massa magra', `${latest.lean_mass_kg} kg`, '#4a8fdd']].map(([l, v, c]) => (
                <div key={String(l)} className="card" style={{ textAlign: 'center' }}>
                  <div className="label" style={{ color: String(c) }}>{String(l)}</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, color: String(c), marginTop: 4 }}>{String(v)}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {view === 'history' && <MeasurementHistory measurements={measurements} columns={COLS} onEdit={startEdit} onDelete={handleDelete} />}

      {view === 'charts' && (
        <TrendChart dates={dates} series={[
          { label: 'BMI', data: [...measurements].reverse().map(m => m.bmi), color: '#f0b040' },
          { label: 'BF%', data: [...measurements].reverse().map(m => m.body_fat_pct), color: '#e05252' },
          { label: 'Massa magra (kg)', data: [...measurements].reverse().map(m => m.lean_mass_kg), color: '#4a8fdd' },
        ]} />
      )}
    </div>
  )
}
