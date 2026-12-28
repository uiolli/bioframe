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
import type { AnthropometryMeasurement, NewAnthropometryMeasurement } from '@shared/types'

type View = 'insert' | 'history' | 'charts'
const emptyForm = (): NewAnthropometryMeasurement => ({ date: today() })

const COLS: Column<AnthropometryMeasurement>[] = [
  { key: 'shoulders_cm', label: 'Spalle', format: v => `${plain(v)} cm` },
  { key: 'chest_cm', label: 'Torace', format: v => `${plain(v)} cm` },
  { key: 'waist_cm', label: 'Vita', format: v => `${plain(v)} cm` },
  { key: 'hips_cm', label: 'Fianchi', format: v => `${plain(v)} cm` },
  { key: 'arm_cm', label: 'Braccio', format: v => `${plain(v)} cm` },
  { key: 'thigh_cm', label: 'Coscia', format: v => `${plain(v)} cm` },
  { key: 'calf_cm', label: 'Polpaccio', format: v => `${plain(v)} cm` },
]

export default function AnthropometryPage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)
  const [view, setView] = useState<View>('insert')
  const [form, setForm] = useState<NewAnthropometryMeasurement>(emptyForm)
  const [editId, setEditId] = useState<number | null>(null)
  const { measurements, error, saving, save, remove, clearError } = useMeasurements(api.anthropometry, athleteId)

  const setF = (k: keyof NewAnthropometryMeasurement) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: k === 'date' || k === 'notes' ? e.target.value : (e.target.value === '' ? undefined : Number(e.target.value)) }))

  async function handleSave() {
    if (!await save(() => form, editId)) return
    setEditId(null)
    setForm(emptyForm())
    setView('history')
  }

  function startEdit(m: AnthropometryMeasurement) {
    setForm({ date: m.date, shoulders_cm: m.shoulders_cm, chest_cm: m.chest_cm, waist_cm: m.waist_cm, hips_cm: m.hips_cm, arm_cm: m.arm_cm, thigh_cm: m.thigh_cm, calf_cm: m.calf_cm, wrist_cm: m.wrist_cm, humerus_diam_cm: m.humerus_diam_cm, femur_diam_cm: m.femur_diam_cm, arm_length_cm: m.arm_length_cm, leg_length_cm: m.leg_length_cm, notes: m.notes })
    setEditId(m.id); setView('insert')
  }

  function numField(label: string, k: keyof NewAnthropometryMeasurement) {
    return (
      <label className="field-group" key={k}>
        <span className="field-label">{label} (cm)</span>
        <input type="number" step="0.1" value={form[k] ?? ''} onChange={setF(k)} placeholder="—" />
      </label>
    )
  }

  return (
    <div>
      <SubTabs active={view} onChange={setView} />
      {view === 'insert' && (
        <div>
          <div className="form-section">
            <div className="form-section-title">Circonferenze (cm)</div>
            <div className="form-grid">
              <label className="field-group"><span className="field-label">Data</span><input type="date" value={form.date} onChange={setF('date')} /></label>
              {numField('Spalle', 'shoulders_cm')}
              {numField('Torace', 'chest_cm')}
              {numField('Vita', 'waist_cm')}
              {numField('Fianchi', 'hips_cm')}
              {numField('Braccio', 'arm_cm')}
              {numField('Coscia', 'thigh_cm')}
              {numField('Polpaccio', 'calf_cm')}
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Diametri ossei (cm)</div>
            <div className="form-grid">
              {numField('Diam. omero', 'humerus_diam_cm')}
              {numField('Diam. femore', 'femur_diam_cm')}
              {numField('Diam. polso', 'wrist_cm')}
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Lunghezze segmentali (cm)</div>
            <div className="form-grid">
              {numField('Lunghezza braccio', 'arm_length_cm')}
              {numField('Lunghezza gamba', 'leg_length_cm')}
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
          { label: 'Spalle', value: m => m.shoulders_cm, unit: 'cm' },
          { label: 'Torace', value: m => m.chest_cm, unit: 'cm' },
          { label: 'Vita', value: m => m.waist_cm, unit: 'cm' },
          { label: 'Fianchi', value: m => m.hips_cm, unit: 'cm' },
          { label: 'Braccio', value: m => m.arm_cm, unit: 'cm' },
          { label: 'Coscia', value: m => m.thigh_cm, unit: 'cm' },
          { label: 'Polpaccio', value: m => m.calf_cm, unit: 'cm' },
        ]} />
      )}
      <ErrorNote error={error} />
    </div>
  )
}
