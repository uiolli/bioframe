import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { api } from '../../api/client'
import SubTabs from '../../components/SubTabs'
import MeasurementHistory, { type Column } from '../../components/MeasurementHistory'
import TrendGrid from '../../components/TrendGrid'
import type { SpeedMeasurement, NewSpeedMeasurement } from '@shared/types'

type View = 'insert' | 'history' | 'charts'

// SpeedMeasurement does not include body_weight_kg in the persisted shape,
// but the backend uses it to derive watts_estimated. Keep it only in the form.
type SpeedForm = NewSpeedMeasurement & { body_weight_kg?: number }

const EMPTY: SpeedForm = {
  date: new Date().toISOString().split('T')[0],
  body_weight_kg: 0,
  sprint_100m_s: undefined,
  sprint_400m_s: undefined,
}

const COLS: Column<SpeedMeasurement>[] = [
  { key: 'sprint_10m_s',  label: '10m',  format: v => v ? `${v}s` : '—' },
  { key: 'sprint_30m_s',  label: '30m',  format: v => v ? `${v}s` : '—' },
  { key: 'sprint_100m_s', label: '100m', format: v => v ? `${v}s` : '—' },
  { key: 'sprint_400m_s', label: '400m', format: v => v ? `${v}s` : '—' },
  { key: 'vertical_jump_cm', label: 'CMJ',  format: v => v ? `${v} cm` : '—' },
  { key: 'watts_estimated',  label: 'Watt', format: v => v ? `${v} W` : '—' },
]

export default function SpeedPage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)
  const [view, setView] = useState<View>('insert')
  const [measurements, setMeasurements] = useState<SpeedMeasurement[]>([])
  const [form, setForm] = useState<SpeedForm>(EMPTY)
  const [editId, setEditId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => { api.speed.list(athleteId).then(setMeasurements) }, [athleteId])

  const setF = (k: keyof SpeedForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: k === 'date' || k === 'notes' ? e.target.value : (e.target.value === '' ? undefined : Number(e.target.value)) }))

  async function handleSave() {
    setSaving(true)
    try {
      if (editId) {
        const u = await api.speed.update(athleteId, editId, form)
        setMeasurements(ms => ms.map(m => m.id === editId ? u : m)); setEditId(null)
      } else {
        const c = await api.speed.create(athleteId, form)
        setMeasurements(ms => [c, ...ms])
      }
      setForm(EMPTY); setView('history')
    } finally { setSaving(false) }
  }

  function startEdit(m: SpeedMeasurement) {
    setForm({
      date: m.date, body_weight_kg: 0,
      sprint_10m_s: m.sprint_10m_s, sprint_30m_s: m.sprint_30m_s,
      sprint_60m_s: m.sprint_60m_s, sprint_100m_s: m.sprint_100m_s,
      sprint_400m_s: m.sprint_400m_s,
      vertical_jump_cm: m.vertical_jump_cm, horizontal_jump_cm: m.horizontal_jump_cm,
      notes: m.notes,
    })
    setEditId(m.id); setView('insert')
  }

  async function handleDelete(measId: number) {
    await api.speed.delete(athleteId, measId)
    setMeasurements(ms => ms.filter(m => m.id !== measId))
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
              <div className="field-group"><label>Peso corporeo (kg)</label><input type="number" step="0.1" value={form.body_weight_kg || ''} onChange={setF('body_weight_kg')} /></div>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Sprint (secondi — meno è meglio)</div>
            <div className="form-grid">
              <div className="field-group"><label>10m (s)</label><input type="number" step="0.01" value={form.sprint_10m_s ?? ''} onChange={setF('sprint_10m_s')} /></div>
              <div className="field-group"><label>30m (s)</label><input type="number" step="0.01" value={form.sprint_30m_s ?? ''} onChange={setF('sprint_30m_s')} /></div>
              <div className="field-group"><label>60m (s)</label><input type="number" step="0.01" value={form.sprint_60m_s ?? ''} onChange={setF('sprint_60m_s')} /></div>
              <div className="field-group"><label>100m (s)</label><input type="number" step="0.01" value={form.sprint_100m_s ?? ''} onChange={setF('sprint_100m_s')} /></div>
              <div className="field-group"><label>400m (s)</label><input type="number" step="0.01" value={form.sprint_400m_s ?? ''} onChange={setF('sprint_400m_s')} /></div>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Salti (cm)</div>
            <div className="form-grid">
              <div className="field-group"><label>Salto verticale CMJ (cm)</label><input type="number" step="0.5" value={form.vertical_jump_cm ?? ''} onChange={setF('vertical_jump_cm')} /></div>
              <div className="field-group"><label>Salto orizzontale (cm)</label><input type="number" step="0.5" value={form.horizontal_jump_cm ?? ''} onChange={setF('horizontal_jump_cm')} /></div>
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
        <TrendGrid measurements={measurements} metrics={[
          { label: 'Salto verticale (CMJ)', value: m => m.vertical_jump_cm, unit: 'cm' },
          { label: 'Salto orizzontale', value: m => m.horizontal_jump_cm, unit: 'cm' },
          { label: 'Potenza stimata', value: m => m.watts_estimated, unit: 'W' },
          { label: '10 m', value: m => m.sprint_10m_s, unit: 's' },
          { label: '30 m', value: m => m.sprint_30m_s, unit: 's' },
          { label: '60 m', value: m => m.sprint_60m_s, unit: 's' },
          { label: '100 m', value: m => m.sprint_100m_s, unit: 's' },
          { label: '400 m', value: m => m.sprint_400m_s, unit: 's' },
        ]} />
      )}
    </div>
  )
}
