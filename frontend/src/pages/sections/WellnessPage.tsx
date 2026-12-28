import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { api } from '../../api/client'
import StatTile from '../../components/StatTile'
import { buildTiles } from '../../lib/summary'
import SubTabs from '../../components/SubTabs'
import MeasurementHistory, { type Column } from '../../components/MeasurementHistory'
import TrendGrid from '../../components/TrendGrid'
import type { WellnessMeasurement, NewWellnessMeasurement } from '@shared/types'

type View = 'insert' | 'history' | 'charts'
const EMPTY: NewWellnessMeasurement = { date: new Date().toISOString().split('T')[0] }

const COLS: Column<WellnessMeasurement>[] = [
  { key: 'hrv_ms', label: 'HRV', format: v => `${v} ms` },
  { key: 'sleep_quality', label: 'Sonno', format: v => `${v}/5` },
  { key: 'rpe', label: 'RPE', format: v => `${v}/10` },
  { key: 'readiness_score', label: 'Prontezza', format: v => `${v}/10` },
]

export default function WellnessPage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)
  const [view, setView] = useState<View>('insert')
  const [measurements, setMeasurements] = useState<WellnessMeasurement[]>([])
  const [form, setForm] = useState<NewWellnessMeasurement>(EMPTY)
  const [editId, setEditId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => { api.wellness.list(athleteId).then(setMeasurements) }, [athleteId])

  const setF = (k: keyof NewWellnessMeasurement) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: k === 'date' || k === 'notes' ? e.target.value : (e.target.value === '' ? undefined : Number(e.target.value)) }))

  async function handleSave() {
    setSaving(true)
    try {
      if (editId) {
        const u = await api.wellness.update(athleteId, editId, form)
        setMeasurements(ms => ms.map(m => m.id === editId ? u : m)); setEditId(null)
      } else {
        const c = await api.wellness.create(athleteId, form)
        setMeasurements(ms => [c, ...ms])
      }
      setForm(EMPTY); setView('history')
    } finally { setSaving(false) }
  }

  function startEdit(m: WellnessMeasurement) {
    setForm({ date: m.date, hrv_ms: m.hrv_ms, sleep_quality: m.sleep_quality, rpe: m.rpe, fatigue_score: m.fatigue_score, readiness_score: m.readiness_score, notes: m.notes })
    setEditId(m.id); setView('insert')
  }

  async function handleDelete(measId: number) {
    await api.wellness.delete(athleteId, measId)
    setMeasurements(ms => ms.filter(m => m.id !== measId))
  }

  function scoreField(label: string, k: keyof NewWellnessMeasurement, max: number) {
    return (
      <div className="field-group" key={k}>
        <label>{label} (1–{max})</label>
        <input type="number" min={1} max={max} value={form[k] ?? ''} onChange={setF(k)} placeholder="—" />
      </div>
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
              <div className="field-group"><label>Data</label><input type="date" value={form.date} onChange={setF('date')} /></div>
              <div className="field-group"><label>HRV (ms)</label><input type="number" step="0.1" value={form.hrv_ms ?? ''} onChange={setF('hrv_ms')} /></div>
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
            {editId && <button className="btn btn-ghost" onClick={() => { setEditId(null); setForm(EMPTY) }}>Annulla</button>}
          </div>
        </div>
      )}
      {view === 'history' && <MeasurementHistory measurements={measurements} columns={COLS} onEdit={startEdit} onDelete={handleDelete} />}
      {view === 'charts' && (
        <TrendGrid measurements={measurements} metrics={[
          { label: 'Variabilità cardiaca', value: m => m.hrv_ms, unit: 'ms' },
          { label: 'Prontezza (1–10)', value: m => m.readiness_score },
          { label: 'Fatica (1–10)', value: m => m.fatigue_score },
          { label: 'Sforzo percepito (1–10)', value: m => m.rpe },
          { label: 'Qualità del sonno (1–5)', value: m => m.sleep_quality },
        ]} />
      )}
    </div>
  )
}
