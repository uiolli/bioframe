import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { api } from '../../api/client'
import SubTabs from '../../components/SubTabs'
import MeasurementHistory, { type Column } from '../../components/MeasurementHistory'
import TrendChart from '../../components/TrendChart'
import type { FlexibilityMeasurement, NewFlexibilityMeasurement } from '@shared/types'

type View = 'insert' | 'history' | 'charts'
const EMPTY: NewFlexibilityMeasurement = { date: new Date().toISOString().split('T')[0] }

const COLS: Column<FlexibilityMeasurement>[] = [
  { key: 'sit_reach_cm', label: 'Sit & Reach', format: v => `${v} cm` },
  { key: 'hip_mobility', label: 'Mobilità anca', format: v => `${v}/5` },
  { key: 'shoulder_mobility', label: 'Mobilità spalle', format: v => `${v}/5` },
]

export default function FlexibilityPage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)
  const [view, setView] = useState<View>('insert')
  const [measurements, setMeasurements] = useState<FlexibilityMeasurement[]>([])
  const [form, setForm] = useState<NewFlexibilityMeasurement>(EMPTY)
  const [editId, setEditId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => { api.flexibility.list(athleteId).then(setMeasurements) }, [athleteId])

  const setF = (k: keyof NewFlexibilityMeasurement) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: k === 'date' || k === 'notes' ? e.target.value : (e.target.value === '' ? undefined : Number(e.target.value)) }))

  async function handleSave() {
    setSaving(true)
    try {
      if (editId) {
        const u = await api.flexibility.update(athleteId, editId, form)
        setMeasurements(ms => ms.map(m => m.id === editId ? u : m)); setEditId(null)
      } else {
        const c = await api.flexibility.create(athleteId, form)
        setMeasurements(ms => [c, ...ms])
      }
      setForm(EMPTY); setView('history')
    } finally { setSaving(false) }
  }

  function startEdit(m: FlexibilityMeasurement) {
    setForm({ date: m.date, sit_reach_cm: m.sit_reach_cm, hip_mobility: m.hip_mobility, shoulder_mobility: m.shoulder_mobility, notes: m.notes })
    setEditId(m.id); setView('insert')
  }

  async function handleDelete(measId: number) {
    await api.flexibility.delete(athleteId, measId)
    setMeasurements(ms => ms.filter(m => m.id !== measId))
  }

  return (
    <div>
      <SubTabs active={view} onChange={setView} />
      {view === 'insert' && (
        <div>
          <div className="form-section">
            <div className="form-section-title">Test di flessibilità</div>
            <div className="form-grid">
              <div className="field-group"><label>Data</label><input type="date" value={form.date} onChange={setF('date')} /></div>
              <div className="field-group"><label>Sit & Reach (cm)</label><input type="number" step="0.5" value={form.sit_reach_cm ?? ''} onChange={setF('sit_reach_cm')} /></div>
              <div className="field-group">
                <label>Mobilità anca (1–5)</label>
                <input type="number" min={1} max={5} value={form.hip_mobility ?? ''} onChange={setF('hip_mobility')} />
              </div>
              <div className="field-group">
                <label>Mobilità spalle (1–5)</label>
                <input type="number" min={1} max={5} value={form.shoulder_mobility ?? ''} onChange={setF('shoulder_mobility')} />
              </div>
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
        <TrendChart dates={[...measurements].reverse().map(m => m.date)} series={[
          { label: 'Sit & Reach (cm)', data: [...measurements].reverse().map(m => m.sit_reach_cm ?? 0).filter(Boolean), color: '#ab6be0' },
          { label: 'Mobilità anca', data: [...measurements].reverse().map(m => m.hip_mobility ?? 0).filter(Boolean), color: '#4a8fdd' },
          { label: 'Mobilità spalle', data: [...measurements].reverse().map(m => m.shoulder_mobility ?? 0).filter(Boolean), color: '#f0b040' },
        ]} />
      )}
    </div>
  )
}
