import { useState } from 'react'
import { Save } from 'lucide-react'
import { api } from '../../api/client'
import SubTabs from '../SubTabs'
import MeasurementHistory, { type Column } from '../MeasurementHistory'
import TrendGrid from '../TrendGrid'
import { BMI_BANDS } from '../../lib/levels'
import { LEVELS } from '../../lib/palette'
import { BMI_FAT_NOTE, num } from '../../lib/composition'
import ErrorNote from '../ErrorNote'
import { today } from '../../lib/dateTime'
import { useMeasurements } from '../../lib/useMeasurements'
import { plain } from '../../lib/format'
import type { BodyCompositionMeasurement, NewBodyCompositionMeasurement } from '@shared/types'

type View = 'insert' | 'history' | 'charts'
const emptyForm = (): NewBodyCompositionMeasurement => ({ date: today(), height_cm: 0, weight_kg: 0 })

// ─── BMI gauge ───────────────────────────────────────────────────────────────

const BMI_CATS = BMI_BANDS.map((b, i) => ({ ...b, color: LEVELS[i] }))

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
  { key: 'weight_kg', label: 'Peso', format: v => `${plain(v)} kg` },
  { key: 'bmi', label: 'BMI', format: v => String(v) },
  { key: 'body_fat_pct', label: 'Grasso', format: v => `${plain(v)}%` },
  { key: 'lean_mass_kg', label: 'Massa magra', format: v => `${plain(v)} kg` },
]

export default function BmiPanel({ athleteId }: { athleteId: number }) {
  const [view, setView] = useState<View>('insert')
  const [form, setForm] = useState<NewBodyCompositionMeasurement>(emptyForm)
  const [editId, setEditId] = useState<number | null>(null)
  const { measurements, error, saving, save, remove, clearError } = useMeasurements(api.bodyComposition, athleteId)

  const setF = (k: keyof NewBodyCompositionMeasurement) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: k === 'date' || k === 'notes' ? e.target.value : Number(e.target.value) }))

  async function handleSave() {
    if (!await save(() => form, editId)) return
    setEditId(null)
    setForm(emptyForm())
    setView('history')
  }

  function startEdit(m: BodyCompositionMeasurement) {
    setForm({ date: m.date, height_cm: m.height_cm, weight_kg: m.weight_kg, notes: m.notes })
    setEditId(m.id); setView('insert')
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
              <label className="field-group"><span className="field-label">Data</span><input type="date" value={form.date} onChange={setF('date')} /></label>
              <label className="field-group"><span className="field-label">Altezza (cm)</span><input type="number" step="0.1" value={form.height_cm || ''} onChange={setF('height_cm')} /></label>
              <label className="field-group"><span className="field-label">Peso (kg)</span><input type="number" step="0.1" value={form.weight_kg || ''} onChange={setF('weight_kg')} /></label>
            </div>
          </div>

          {previewBmi !== null && <BmiGauge bmi={previewBmi} />}

          {latest && !previewBmi && (
            <div style={{ marginTop: 24, display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 12 }}>
              {[['Grasso', `${num(latest.body_fat_pct)}%`], ['Massa magra', `${num(latest.lean_mass_kg)} kg`]].map(([l, v]) => (
                <div key={String(l)} className="card" style={{ textAlign: 'center' }}>
                  <div className="label">{String(l)}</div>
                  <div style={{ fontSize: '1.8rem', fontWeight: 800, marginTop: 4 }}>{String(v)}</div>
                </div>
              ))}
            </div>
          )}

          {previewBmi !== null && latest && (
            <div style={{ marginTop: 12, display: 'grid', gridTemplateColumns: 'repeat(2,1fr)', gap: 12 }}>
              {[['Grasso (ultima)', `${num(latest.body_fat_pct)}%`], ['Massa magra (ultima)', `${num(latest.lean_mass_kg)} kg`]].map(([l, v]) => (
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
            {editId && <button className="btn btn-ghost" onClick={() => { setEditId(null); setForm(emptyForm()); clearError() }}>Annulla</button>}
          </div>
        </div>
      )}

      {view === 'history' && <MeasurementHistory measurements={measurements} columns={COLS} onEdit={startEdit} onDelete={remove} />}

      {view === 'charts' && (
        <TrendGrid measurements={measurements} metrics={[
          { label: 'BMI', value: m => m.bmi },
          { label: 'Grasso, stima dal BMI', value: m => m.body_fat_pct, unit: '%' },
          { label: 'Massa magra, stima dal BMI', value: m => m.lean_mass_kg, unit: 'kg' },
        ]} />
      )}
      <ErrorNote error={error} />
    </div>
  )
}
