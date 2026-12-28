import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { api } from '../../api/client'
import SubTabs from '../../components/SubTabs'
import MeasurementHistory, { type Column } from '../../components/MeasurementHistory'
import TrendGrid, { type Metric } from '../../components/TrendGrid'
import ErrorNote from '../../components/ErrorNote'
import { today } from '../../lib/dateTime'
import { useMeasurements } from '../../lib/useMeasurements'
import { plain } from '../../lib/format'
import type { FlexibilityMeasurement, NewFlexibilityMeasurement } from '@shared/types'

type View = 'insert' | 'history' | 'charts'

const emptyForm = (): NewFlexibilityMeasurement => ({ date: today() })

const COLS: Column<FlexibilityMeasurement>[] = [
  { key: 'sit_reach_cm',          label: 'Sit & Reach',  format: v => `${plain(v)} cm` },
  { key: 'back_scratch_cm',       label: 'Back Scratch', format: v => `${plain(v)} cm` },
  { key: 'straight_leg_raise_deg',label: 'SLR',          format: v => `${plain(v)}°`   },
  { key: 'thomas_test_score',     label: 'Thomas',       format: v => `${plain(v)}/3`  },
  { key: 'lunge_test_cm',         label: 'Lunge',        format: v => `${plain(v)} cm` },
  { key: 'deep_squat_score',      label: 'Deep Squat',   format: v => `${plain(v)}/3`  },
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
  const [form, setForm] = useState<NewFlexibilityMeasurement>(emptyForm)
  const [editId, setEditId] = useState<number | null>(null)
  const { measurements, error, saving, save, remove, clearError } = useMeasurements(api.flexibility, athleteId)

  const setF = (k: keyof NewFlexibilityMeasurement) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: k === 'date' || k === 'notes' ? e.target.value : (e.target.value === '' ? undefined : Number(e.target.value)) }))

  async function handleSave() {
    if (!await save(() => form, editId)) return
    setEditId(null)
    setForm(emptyForm())
    setView('history')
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

  function field(label: string, k: keyof NewFlexibilityMeasurement, props?: React.InputHTMLAttributes<HTMLInputElement>) {
    return (
      <label className="field-group" key={k}>
        <span className="field-label">{label}</span>
        <input type="number" step="0.5" value={(form[k] as number | undefined) ?? ''} onChange={setF(k)} {...props} />
      </label>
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
              <label className="field-group"><span className="field-label">Data</span><input type="date" value={form.date} onChange={setF('date')} /></label>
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
            {editId && <button className="btn btn-ghost" onClick={() => { setEditId(null); setForm(emptyForm()); clearError() }}>Annulla</button>}
          </div>
        </div>
      )}

      {view === 'history' && (
        <MeasurementHistory measurements={measurements} columns={COLS} onEdit={startEdit} onDelete={remove} />
      )}

      {view === 'charts' && (
        <TrendGrid measurements={measurements} metrics={METRICS} />
      )}
      <ErrorNote error={error} />
    </div>
  )
}
