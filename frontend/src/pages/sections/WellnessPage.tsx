import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { api } from '../../api/client'
import StatTile from '../../components/StatTile'
import { buildTiles } from '../../lib/summary'
import SubTabs from '../../components/SubTabs'
import MeasurementHistory, { type Column } from '../../components/MeasurementHistory'
import TrendGrid from '../../components/TrendGrid'
import ErrorNote from '../../components/ErrorNote'
import { today } from '../../lib/dateTime'
import { useMeasurements } from '../../lib/useMeasurements'
import { plain } from '../../lib/format'
import type { WellnessMeasurement, NewWellnessMeasurement } from '@shared/types'

type View = 'insert' | 'history' | 'charts'
const emptyForm = (): NewWellnessMeasurement => ({ date: today() })

const COLS: Column<WellnessMeasurement>[] = [
  { key: 'hrv_ms', label: 'HRV', format: v => `${plain(v)} ms` },
  { key: 'sleep_quality', label: 'Sonno', format: v => `${plain(v)}/5` },
  { key: 'rpe', label: 'RPE', format: v => `${plain(v)}/10` },
  { key: 'readiness_score', label: 'Prontezza', format: v => `${plain(v)}/10` },
]

export default function WellnessPage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)
  const [view, setView] = useState<View>('insert')
  const [form, setForm] = useState<NewWellnessMeasurement>(emptyForm)
  const [editId, setEditId] = useState<number | null>(null)
  const { measurements, error, saving, save, remove, clearError } = useMeasurements(api.wellness, athleteId)

  const setF = (k: keyof NewWellnessMeasurement) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: k === 'date' || k === 'notes' ? e.target.value : (e.target.value === '' ? undefined : Number(e.target.value)) }))

  async function handleSave() {
    if (!await save(() => form, editId)) return
    setEditId(null)
    setForm(emptyForm())
    setView('history')
  }

  function startEdit(m: WellnessMeasurement) {
    setForm({ date: m.date, hrv_ms: m.hrv_ms, sleep_quality: m.sleep_quality, rpe: m.rpe, fatigue_score: m.fatigue_score, readiness_score: m.readiness_score, notes: m.notes })
    setEditId(m.id); setView('insert')
  }

  function scoreField(label: string, k: keyof NewWellnessMeasurement, max: number) {
    return (
      <label className="field-group" key={k}>
        <span className="field-label">{label} (1–{max})</span>
        <input type="number" min={1} max={max} value={form[k] ?? ''} onChange={setF(k)} placeholder="—" />
      </label>
    )
  }

  const tiles = buildTiles({ somatotypes: [], bodyComposition: [], strength: [], endurance: [], speed: [], wellness: measurements })
    .filter(t => t.points.length > 0)

  return (
    <div>
      {tiles.length > 0 && (
        <div className="tiles" style={{ marginBottom: 24 }}>
          {tiles.map(t => <StatTile key={t.key} tile={t} baseline="first" athleteId={athleteId} />)}
        </div>
      )}
      <SubTabs active={view} onChange={setView} />
      {view === 'insert' && (
        <div>
          <div className="form-section">
            <div className="form-section-title">Parametri fisiologici</div>
            <div className="form-grid">
              <label className="field-group"><span className="field-label">Data</span><input type="date" value={form.date} onChange={setF('date')} /></label>
              <label className="field-group"><span className="field-label">HRV (ms)</span><input type="number" step="0.1" value={form.hrv_ms ?? ''} onChange={setF('hrv_ms')} /></label>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Punteggi soggettivi</div>
            <div className="form-grid">
              {scoreField('Qualità sonno', 'sleep_quality', 5)}
              {scoreField('RPE (sforzo percepito)', 'rpe', 10)}
              {scoreField('Fatica', 'fatigue_score', 10)}
              {scoreField('Prontezza allenamento', 'readiness_score', 10)}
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
          { label: 'Variabilità cardiaca', value: m => m.hrv_ms, unit: 'ms' },
          { label: 'Prontezza (1–10)', value: m => m.readiness_score },
          { label: 'Fatica (1–10)', value: m => m.fatigue_score },
          { label: 'Sforzo percepito (1–10)', value: m => m.rpe },
          { label: 'Qualità del sonno (1–5)', value: m => m.sleep_quality },
        ]} />
      )}
      <ErrorNote error={error} />
    </div>
  )
}
