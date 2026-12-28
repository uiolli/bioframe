import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { api } from '../../api/client'
import SubTabs from '../../components/SubTabs'
import MeasurementHistory, { type Column } from '../../components/MeasurementHistory'
import TrendGrid, { type Metric } from '../../components/TrendGrid'
import type { FlexibilityMeasurement, NewFlexibilityMeasurement } from '@shared/types'

type View = 'insert' | 'history' | 'charts'

const EMPTY: NewFlexibilityMeasurement = { date: new Date().toISOString().split('T')[0] }

const COLS: Column<FlexibilityMeasurement>[] = [
  { key: 'sit_reach_cm',          label: 'Sit & Reach',  format: v => `${v} cm` },
  { key: 'back_scratch_cm',       label: 'Back Scratch', format: v => `${v} cm` },
  { key: 'straight_leg_raise_deg',label: 'SLR',          format: v => `${v}°`   },
  { key: 'thomas_test_score',     label: 'Thomas',       format: v => `${v}/3`  },
  { key: 'lunge_test_cm',         label: 'Lunge',        format: v => `${v} cm` },
  { key: 'deep_squat_score',      label: 'Deep Squat',   format: v => `${v}/3`  },
]

const METRICS: Metric<FlexibilityMeasurement>[] = [
  { label: 'Sit and Reach', value: m => m.sit_reach_cm, unit: 'cm' },
  { label: 'Back Scratch', value: m => m.back_scratch_cm, unit: 'cm' },
  { label: 'Straight Leg Raise', value: m => m.straight_leg_raise_deg, unit: '°' },
  { label: 'Lunge Test', value: m => m.lunge_test_cm, unit: 'cm' },
  { label: 'Thomas Test (0–3)', value: m => m.thomas_test_score },
  { label: 'Deep Squat (0–3)', value: m => m.deep_squat_score },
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
    setForm({
      date: m.date,
      sit_reach_cm: m.sit_reach_cm,
      back_scratch_cm: m.back_scratch_cm,
      straight_leg_raise_deg: m.straight_leg_raise_deg,
      thomas_test_score: m.thomas_test_score,
      lunge_test_cm: m.lunge_test_cm,
      deep_squat_score: m.deep_squat_score,
      notes: m.notes,
    })
    setEditId(m.id); setView('insert')
  }

  async function handleDelete(measId: number) {
    await api.flexibility.delete(athleteId, measId)
    setMeasurements(ms => ms.filter(m => m.id !== measId))
  }

  function field(label: string, k: keyof NewFlexibilityMeasurement, props?: React.InputHTMLAttributes<HTMLInputElement>) {
    return (
      <div className="field-group" key={k}>
        <label>{label}</label>
        <input type="number" step="0.5" value={(form[k] as number | undefined) ?? ''} onChange={setF(k)} {...props} />
      </div>
    )
  }

  return (
    <div>
      <SubTabs active={view} onChange={setView} />

      {view === 'insert' && (
        <div>
          {editId && <div style={{ marginBottom: 12, fontSize: '0.82rem', color: 'var(--command)' }}>Modifica misurazione del {new Date(form.date).toLocaleDateString('it-IT')}</div>}
          <div className="form-section">
            <div className="form-section-title">Data</div>
            <div className="form-grid">
              <div className="field-group"><label>Data</label><input type="date" value={form.date} onChange={setF('date')} /></div>
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-title">Test di flessibilità</div>
            <div className="form-grid" style={{ alignItems: 'end' }}>
              {field('Sit and Reach (cm)', 'sit_reach_cm')}
              {field('Back Scratch (cm)', 'back_scratch_cm')}
              {field('Straight Leg Raise (°)', 'straight_leg_raise_deg')}
              {field('Lunge Test (cm)', 'lunge_test_cm')}
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-title">Test FMS (punteggio 0–3)</div>
            <div className="form-grid" style={{ alignItems: 'end' }}>
              {field('Thomas Test (0–3)', 'thomas_test_score', { min: 0, max: 3, step: 1 })}
              {field('Deep Squat (0–3)', 'deep_squat_score', { min: 0, max: 3, step: 1 })}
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

      {view === 'history' && (
        <MeasurementHistory measurements={measurements} columns={COLS} onEdit={startEdit} onDelete={handleDelete} />
      )}

      {view === 'charts' && (
        <TrendGrid measurements={measurements} metrics={METRICS} />
      )}
    </div>
  )
}
