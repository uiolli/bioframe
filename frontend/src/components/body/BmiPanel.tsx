import { useEffect, useState } from 'react'
import { Save } from 'lucide-react'
import { api } from '../../api/client'
import SubTabs from '../SubTabs'
import MeasurementHistory, { type Column } from '../MeasurementHistory'
import TrendGrid from '../TrendGrid'
import { LEVELS } from '../../lib/palette'
import { BMI_FAT_NOTE, num } from '../../lib/composition'
import type { BodyCompositionMeasurement, NewBodyCompositionMeasurement } from '@shared/types'

type View = 'insert' | 'history' | 'charts'
const EMPTY: NewBodyCompositionMeasurement = { date: new Date().toISOString().split('T')[0], height_cm: 0, weight_kg: 0 }

// ─── BMI gauge ───────────────────────────────────────────────────────────────

const BMI_CATS = [
  { max: 18.5, label: 'Sottopeso',        color: LEVELS[0] },
  { max: 25.0, label: 'Normopeso',        color: LEVELS[1] },
  { max: 30.0, label: 'Sovrappeso',       color: LEVELS[2] },
  { max: 35.0, label: 'Obesità I',        color: LEVELS[3] },
  { max: 40.0, label: 'Obesità II',       color: LEVELS[4] },
  { max: Infinity, label: 'Obesità III',  color: LEVELS[5] },
]

/** Fasce del BMI sulla scala 10–45. */
const GAUGE = `linear-gradient(to right, ${BMI_CATS.map((c, i) => {
  const from = i ? bmiPct(BMI_CATS[i - 1].max) : 0, to = c.max === Infinity ? 100 : bmiPct(c.max)
  return `${c.color} ${from}%, ${c.color} ${to}%`
}).join(', ')})`

function bmiPct(bmi: number) { return Math.min(Math.max((bmi - 10) / 35 * 100, 1), 99) }
function bmiCategory(bmi: number) { return BMI_CATS.find(c => bmi < c.max)! }

function BmiGauge({ bmi }: { bmi: number }) {
  const cat = bmiCategory(bmi)
  const pct = bmiPct(bmi)
  return (
    <div className="card" style={{ marginTop: 20 }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 16, marginBottom: 20, flexWrap: 'wrap' }}>
        <div>
          <div style={{ fontSize: '0.95rem', fontWeight: 700, marginBottom: 4 }}>Indice di Massa Corporea (BMI)</div>
          <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Rapporto peso/altezza² — riferimento OMS</div>
        </div>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', gap: 6, flexShrink: 0 }}>
          <div style={{ fontSize: '2.4rem', fontWeight: 800, lineHeight: 1 }}>{num(bmi)}</div>
          <span style={{
            padding: '3px 12px', borderRadius: 999, fontSize: '0.72rem', fontWeight: 700,
            letterSpacing: '0.06em', textTransform: 'uppercase',
            color: 'var(--text-primary)', border: '1px solid var(--border)',
          }}>
            {cat.label}
          </span>
        </div>
      </div>

      {/* gauge track */}
      <div style={{ position: 'relative', height: 14, marginBottom: 10 }}>
        <div style={{
          position: 'absolute', inset: 0, borderRadius: 7, opacity: 0.85,
          background: GAUGE,
        }} />
        {/* marker */}
        <div style={{
          position: 'absolute', top: '50%', left: `${pct}%`,
          transform: 'translate(-50%, -50%)',
          display: 'flex', flexDirection: 'column', alignItems: 'center',
          zIndex: 2,
        }}>
          {/* tooltip sopra */}
          <div style={{
            position: 'absolute', bottom: 20,
            background: 'var(--bg-secondary)', border: '1px solid var(--border)',
            borderRadius: 'var(--radius-sm)', padding: '2px 7px',
            fontSize: '0.7rem', fontWeight: 700, whiteSpace: 'nowrap',
          }}>
            {num(bmi)}
          </div>
          {/* dot */}
          <div style={{
            width: 18, height: 18, borderRadius: '50%',
            background: 'var(--text-primary)',
            border: '3px solid var(--bg-card)',
          }} />
        </div>
      </div>

      {/* labels */}
      <div style={{
        display: 'flex', justifyContent: 'space-between',
        fontSize: '0.67rem', color: 'var(--text-muted)', lineHeight: 1.3, textAlign: 'center',
      }}>
        <span style={{ opacity: 0.7 }}>Sottopeso<br /><small>&lt;18.5</small></span>
        <span>Normopeso<br /><small>18.5–25</small></span>
        <span>Sovrappeso<br /><small>25–30</small></span>
        <span>Obesità I<br /><small>30–35</small></span>
        <span>Obesità II<br /><small>35–40</small></span>
        <span style={{ opacity: 0.7 }}>Obesità III<br /><small>&gt;40</small></span>
      </div>

      <div style={{ marginTop: 14, fontSize: '0.75rem', color: 'var(--text-muted)', lineHeight: 1.5, borderTop: '1px solid var(--border)', paddingTop: 10 }}>
        <strong style={{ color: 'var(--text-secondary)' }}>Nota:</strong> il BMI non distingue massa grassa da massa muscolare. Un atleta mesomorfo può avere BMI elevato pur avendo bassa adiposità.
      </div>
    </div>
  )
}

const COLS: Column<BodyCompositionMeasurement>[] = [
  { key: 'weight_kg', label: 'Peso', format: v => `${v} kg` },
  { key: 'bmi', label: 'BMI', format: v => String(v) },
  { key: 'body_fat_pct', label: 'BF%', format: v => `${v}%` },
  { key: 'lean_mass_kg', label: 'Massa magra', format: v => `${v} kg` },
]

export default function BmiPanel({ athleteId }: { athleteId: number }) {
  const [view, setView] = useState<View>('insert')
  const [measurements, setMeasurements] = useState<BodyCompositionMeasurement[]>([])
  const [form, setForm] = useState<NewBodyCompositionMeasurement>(EMPTY)
  const [editId, setEditId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => { api.bodyComposition.list(athleteId).then(setMeasurements) }, [athleteId])

  const setF = (k: keyof NewBodyCompositionMeasurement) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: k === 'date' || k === 'notes' ? e.target.value : Number(e.target.value) }))

  async function handleSave() {
    setSaving(true)
    try {
      if (editId) {
        const u = await api.bodyComposition.update(athleteId, editId, form)
        setMeasurements(ms => ms.map(m => m.id === editId ? u : m)); setEditId(null)
      } else {
        const c = await api.bodyComposition.create(athleteId, form)
        setMeasurements(ms => [c, ...ms])
      }
      setForm(EMPTY); setView('history')
    } finally { setSaving(false) }
  }

  function startEdit(m: BodyCompositionMeasurement) {
    setForm({ date: m.date, height_cm: m.height_cm, weight_kg: m.weight_kg, notes: m.notes })
    setEditId(m.id); setView('insert')
  }

  async function handleDelete(measId: number) {
    await api.bodyComposition.delete(athleteId, measId)
    setMeasurements(ms => ms.filter(m => m.id !== measId))
  }

  const latest = measurements[0]
  const previewBmi = form.height_cm > 0 && form.weight_kg > 0
    ? form.weight_kg / Math.pow(form.height_cm / 100, 2)
    : null

  return (
    <div>
      <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: 14, lineHeight: 1.5 }}>
        {BMI_FAT_NOTE} Usala quando non hai pliche e diametri: è un metodo diverso, i valori non si confrontano con quelli della scheda Composizione.
      </p>
      <SubTabs active={view} onChange={setView} />

      {view === 'insert' && (
        <div>
          <div className="form-section">
            <div className="form-section-title">Dati base</div>
            <div className="form-grid">
              <div className="field-group"><label>Data</label><input type="date" value={form.date} onChange={setF('date')} /></div>
              <div className="field-group"><label>Altezza (cm)</label><input type="number" step="0.1" value={form.height_cm || ''} onChange={setF('height_cm')} /></div>
              <div className="field-group"><label>Peso (kg)</label><input type="number" step="0.1" value={form.weight_kg || ''} onChange={setF('weight_kg')} /></div>
            </div>
          </div>

          {previewBmi !== null && <BmiGauge bmi={previewBmi} />}

          {latest && !previewBmi && (
            <div style={{ marginTop: 24, display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 12 }}>
              {[['BF%', `${latest.body_fat_pct}%`], ['Massa magra', `${latest.lean_mass_kg} kg`]].map(([l, v]) => (
                <div key={String(l)} className="card" style={{ textAlign: 'center' }}>
                  <div className="label">{String(l)}</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, marginTop: 4 }}>{String(v)}</div>
                </div>
              ))}
            </div>
          )}

          {previewBmi !== null && latest && (
            <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 12 }}>
              {[['BF% (ultima)', `${latest.body_fat_pct}%`], ['Massa magra (ultima)', `${latest.lean_mass_kg} kg`]].map(([l, v]) => (
                <div key={String(l)} className="card" style={{ textAlign: 'center' }}>
                  <div className="label">{String(l)}</div>
                  <div style={{ fontSize: '1.6rem', fontWeight: 800, marginTop: 4 }}>{String(v)}</div>
                </div>
              ))}
            </div>
          )}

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
        <TrendGrid measurements={measurements} metrics={[
          { label: 'BMI', value: m => m.bmi },
          { label: 'Grasso, stima dal BMI', value: m => m.body_fat_pct, unit: '%' },
          { label: 'Massa magra, stima dal BMI', value: m => m.lean_mass_kg, unit: 'kg' },
        ]} />
      )}
    </div>
  )
}
