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
import type { EnduranceMeasurement, NewEnduranceMeasurement } from '@shared/types'

type View = 'insert' | 'history' | 'charts'
const emptyForm = (): NewEnduranceMeasurement => ({ date: today(), test_type: 'cooper', test_value: 0 })

const TEST_NAMES: Record<string, string> = { cooper: 'Cooper', beep: 'Beep test', manual: 'Valore inserito' }

const COLS: Column<EnduranceMeasurement>[] = [
  { key: 'test_type', label: 'Test', format: v => TEST_NAMES[String(v)] ?? String(v) },
  { key: 'test_value', label: 'Valore', format: plain },
  { key: 'vo2max', label: 'VO₂max', format: v => `${plain(v)} ml/kg/min` },
  { key: 'resting_hr', label: 'FC riposo', format: v => `${plain(v)} bpm` },
]

export default function EndurancePage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)
  const [view, setView] = useState<View>('insert')
  const [form, setForm] = useState<NewEnduranceMeasurement>(emptyForm)
  const [editId, setEditId] = useState<number | null>(null)
  const { measurements, error, saving, save, remove, clearError } = useMeasurements(api.endurance, athleteId)

  const setF = (k: keyof NewEnduranceMeasurement) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) =>
    setForm(f => ({ ...f, [k]: k === 'date' || k === 'test_type' || k === 'notes' ? e.target.value : (e.target.value === '' ? undefined : Number(e.target.value)) }))

  async function handleSave() {
    if (!await save(() => form, editId)) return
    setEditId(null)
    setForm(emptyForm())
    setView('history')
  }

  function startEdit(m: EnduranceMeasurement) {
    setForm({ date: m.date, test_type: m.test_type, test_value: m.test_value, resting_hr: m.resting_hr, anaerobic_threshold_hr: m.anaerobic_threshold_hr, notes: m.notes })
    setEditId(m.id); setView('insert')
  }

  const testLabels: Record<string, string> = { cooper: 'Distanza 12 min (m)', beep: 'Livello raggiunto (es. 8,5)', manual: 'VO₂max (ml/kg/min)' }

  return (
    <div>
      <SubTabs active={view} onChange={setView} />
      {view === 'insert' && (
        <div>
          <div className="form-section">
            <div className="form-section-title">Test aerobico</div>
            <div className="form-grid">
              <label className="field-group"><span className="field-label">Data</span><input type="date" value={form.date} onChange={setF('date')} /></label>
              <label className="field-group" style={{ gridColumn: 'span 2' }}>
                <span className="field-label">Tipo di test</span>
                <select value={form.test_type} onChange={setF('test_type')}>
                  <option value="cooper">Cooper (12 min)</option>
                  <option value="beep">Beep test</option>
                  <option value="manual">Inserimento diretto VO₂max</option>
                </select>
              </label>
              <label className="field-group">
                <span className="field-label">{testLabels[form.test_type] ?? 'Valore'}</span>
                <input type="number" step="0.1" value={form.test_value || ''} onChange={setF('test_value')} />
              </label>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Frequenza cardiaca</div>
            <div className="form-grid">
              <label className="field-group"><span className="field-label">FC a riposo (bpm)</span><input type="number" value={form.resting_hr ?? ''} onChange={setF('resting_hr')} /></label>
              <label className="field-group"><span className="field-label">Soglia anaerobica (bpm)</span><input type="number" value={form.anaerobic_threshold_hr ?? ''} onChange={setF('anaerobic_threshold_hr')} /></label>
            </div>
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              <Save size={14} /> {saving ? 'Salvataggio...' : editId ? 'Aggiorna' : 'Calcola & Salva'}
            </button>
            {editId && <button className="btn btn-ghost" onClick={() => { setEditId(null); setForm(emptyForm()); clearError() }}>Annulla</button>}
          </div>
        </div>
      )}
      {view === 'history' && <MeasurementHistory measurements={measurements} columns={COLS} onEdit={startEdit} onDelete={remove} />}
      {view === 'charts' && (
        <TrendGrid measurements={measurements} metrics={[
          { label: 'VO₂max', value: m => m.vo2max, unit: 'ml/kg/min' },
          { label: 'Frequenza a riposo', value: m => m.resting_hr, unit: 'bpm' },
          { label: 'Soglia anaerobica', value: m => m.anaerobic_threshold_hr, unit: 'bpm' },
        ]} />
      )}
      <ErrorNote error={error} />
    </div>
  )
}
