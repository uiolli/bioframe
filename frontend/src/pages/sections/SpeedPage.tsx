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
import type { SpeedMeasurement, NewSpeedMeasurement } from '@shared/types'

type View = 'insert' | 'history' | 'charts'

const emptyForm = (): NewSpeedMeasurement => ({ date: today() })

const COLS: Column<SpeedMeasurement>[] = [
  { key: 'sprint_10m_s',  label: '10m',  format: v => v ? `${plain(v)}s` : '—' },
  { key: 'sprint_30m_s',  label: '30m',  format: v => v ? `${plain(v)}s` : '—' },
  { key: 'sprint_100m_s', label: '100m', format: v => v ? `${plain(v)}s` : '—' },
  { key: 'sprint_400m_s', label: '400m', format: v => v ? `${plain(v)}s` : '—' },
  { key: 'vertical_jump_cm', label: 'CMJ',  format: v => v ? `${plain(v)} cm` : '—' },
  { key: 'watts_estimated',  label: 'Watt', format: v => v ? `${plain(v)} W` : '—' },
]

export default function SpeedPage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)
  const [view, setView] = useState<View>('insert')
  const [form, setForm] = useState<NewSpeedMeasurement>(emptyForm)
  const [editId, setEditId] = useState<number | null>(null)
  const { measurements, error, saving, save, remove, clearError } = useMeasurements(api.speed, athleteId)

  const setF = (k: keyof NewSpeedMeasurement) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: k === 'date' || k === 'notes' ? e.target.value : (e.target.value === '' ? undefined : Number(e.target.value)) }))

  async function handleSave() {
    if (!await save(() => form, editId)) return
    setEditId(null)
    setForm(emptyForm())
    setView('history')
  }

  function startEdit(m: SpeedMeasurement) {
    setForm({
      date: m.date, body_weight_kg: m.body_weight_kg,
      sprint_10m_s: m.sprint_10m_s, sprint_30m_s: m.sprint_30m_s,
      sprint_60m_s: m.sprint_60m_s, sprint_100m_s: m.sprint_100m_s,
      sprint_400m_s: m.sprint_400m_s,
      vertical_jump_cm: m.vertical_jump_cm, horizontal_jump_cm: m.horizontal_jump_cm,
      notes: m.notes,
    })
    setEditId(m.id); setView('insert')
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
              <label className="field-group"><span className="field-label">Peso (kg), serve per la potenza</span><input type="number" step="0.1" value={form.body_weight_kg ?? ''} onChange={setF('body_weight_kg')} /></label>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Sprint (secondi — meno è meglio)</div>
            <div className="form-grid">
              <label className="field-group"><span className="field-label">10m (s)</span><input type="number" step="0.01" value={form.sprint_10m_s ?? ''} onChange={setF('sprint_10m_s')} /></label>
              <label className="field-group"><span className="field-label">30m (s)</span><input type="number" step="0.01" value={form.sprint_30m_s ?? ''} onChange={setF('sprint_30m_s')} /></label>
              <label className="field-group"><span className="field-label">60m (s)</span><input type="number" step="0.01" value={form.sprint_60m_s ?? ''} onChange={setF('sprint_60m_s')} /></label>
              <label className="field-group"><span className="field-label">100m (s)</span><input type="number" step="0.01" value={form.sprint_100m_s ?? ''} onChange={setF('sprint_100m_s')} /></label>
              <label className="field-group"><span className="field-label">400m (s)</span><input type="number" step="0.01" value={form.sprint_400m_s ?? ''} onChange={setF('sprint_400m_s')} /></label>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Salti (cm)</div>
            <div className="form-grid">
              <label className="field-group"><span className="field-label">Salto verticale CMJ (cm)</span><input type="number" step="0.5" value={form.vertical_jump_cm ?? ''} onChange={setF('vertical_jump_cm')} /></label>
              <label className="field-group"><span className="field-label">Salto orizzontale (cm)</span><input type="number" step="0.5" value={form.horizontal_jump_cm ?? ''} onChange={setF('horizontal_jump_cm')} /></label>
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
      <ErrorNote error={error} />
    </div>
  )
}
