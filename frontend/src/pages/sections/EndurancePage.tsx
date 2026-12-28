import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { api } from '../../api/client'
import SubTabs from '../../components/SubTabs'
import MeasurementHistory, { type Column } from '../../components/MeasurementHistory'
import TrendChart from '../../components/TrendChart'
import { trendData } from '../../lib/trendData'
import type { EnduranceMeasurement, NewEnduranceMeasurement } from '@shared/types'

type View = 'insert' | 'history' | 'charts'
const EMPTY: NewEnduranceMeasurement = { date: new Date().toISOString().split('T')[0], test_type: 'cooper', test_value: 0 }

const COLS: Column<EnduranceMeasurement>[] = [
  { key: 'test_type', label: 'Test' },
  { key: 'test_value', label: 'Valore', format: v => String(v) },
  { key: 'vo2max', label: 'VO₂max', format: v => `${v} ml/kg/min` },
  { key: 'resting_hr', label: 'FC riposo', format: v => `${v} bpm` },
]

export default function EndurancePage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)
  const [view, setView] = useState<View>('insert')
  const [measurements, setMeasurements] = useState<EnduranceMeasurement[]>([])
  const [form, setForm] = useState<NewEnduranceMeasurement>(EMPTY)
  const [editId, setEditId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => { api.endurance.list(athleteId).then(setMeasurements) }, [athleteId])

  const setF = (k: keyof NewEnduranceMeasurement) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: k === 'date' || k === 'test_type' || k === 'notes' ? e.target.value : (e.target.value === '' ? undefined : Number(e.target.value)) }))

  async function handleSave() {
    setSaving(true)
    try {
      if (editId) {
        const u = await api.endurance.update(athleteId, editId, form)
        setMeasurements(ms => ms.map(m => m.id === editId ? u : m)); setEditId(null)
      } else {
        const c = await api.endurance.create(athleteId, form)
        setMeasurements(ms => [c, ...ms])
      }
      setForm(EMPTY); setView('history')
    } finally { setSaving(false) }
  }

  function startEdit(m: EnduranceMeasurement) {
    setForm({ date: m.date, test_type: m.test_type, test_value: m.test_value, resting_hr: m.resting_hr, anaerobic_threshold_hr: m.anaerobic_threshold_hr, notes: m.notes })
    setEditId(m.id); setView('insert')
  }

  async function handleDelete(measId: number) {
    await api.endurance.delete(athleteId, measId)
    setMeasurements(ms => ms.filter(m => m.id !== measId))
  }

  const testLabels: Record<string, string> = { cooper: 'Distanza 12 min (m)', beep: 'Livello Beep test', manual: 'VO₂max (ml/kg/min)' }

  return (
    <div>
      <SubTabs active={view} onChange={setView} />
      {view === 'insert' && (
        <div>
          <div className="form-section">
            <div className="form-section-title">Test aerobico</div>
            <div className="form-grid">
              <div className="field-group"><label>Data</label><input type="date" value={form.date} onChange={setF('date')} /></div>
              <div className="field-group" style={{ gridColumn: 'span 2' }}>
                <label>Tipo di test</label>
                <select value={form.test_type} onChange={setF('test_type')}>
                  <option value="cooper">Cooper (12 min)</option>
                  <option value="beep">Beep test</option>
                  <option value="manual">Inserimento diretto VO₂max</option>
                </select>
              </div>
              <div className="field-group">
                <label>{testLabels[form.test_type] ?? 'Valore'}</label>
                <input type="number" step="0.1" value={form.test_value || ''} onChange={setF('test_value')} />
              </div>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Frequenza cardiaca</div>
            <div className="form-grid">
              <div className="field-group"><label>FC a riposo (bpm)</label><input type="number" value={form.resting_hr ?? ''} onChange={setF('resting_hr')} /></div>
              <div className="field-group"><label>Soglia anaerobica (bpm)</label><input type="number" value={form.anaerobic_threshold_hr ?? ''} onChange={setF('anaerobic_threshold_hr')} /></div>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              <Save size={14} /> {saving ? 'Salvataggio...' : editId ? 'Aggiorna' : 'Calcola & Salva'}
            </button>
            {editId && <button className="btn btn-ghost" onClick={() => { setEditId(null); setForm(EMPTY) }}>Annulla</button>}
          </div>
        </div>
      )}
      {view === 'history' && <MeasurementHistory measurements={measurements} columns={COLS} onEdit={startEdit} onDelete={handleDelete} />}
      {view === 'charts' && (
        <TrendChart dates={[...measurements].reverse().map(m => m.date)} series={[
          { label: 'VO₂max', data: [...measurements].reverse().map(m => m.vo2max), color: '#4CAF50' },
          { label: 'FC riposo', data: trendData(measurements, m => m.resting_hr), color: '#e05252' },
        ]} yLabel="ml/kg/min / bpm" />
      )}
    </div>
  )
}
