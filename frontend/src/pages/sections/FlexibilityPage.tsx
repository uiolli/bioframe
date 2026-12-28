import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { Line } from 'react-chartjs-2'
import {
  Chart as ChartJS, CategoryScale, LinearScale, PointElement,
  LineElement, Tooltip, Legend, Filler,
} from 'chart.js'
import { api } from '../../api/client'
import SubTabs from '../../components/SubTabs'
import MeasurementHistory, { type Column } from '../../components/MeasurementHistory'
import type { FlexibilityMeasurement, NewFlexibilityMeasurement } from '@shared/types'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend, Filler)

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

type SeriesDef = { key: keyof FlexibilityMeasurement; label: string; color: string; unit: string }
const SERIES: SeriesDef[] = [
  { key: 'sit_reach_cm',           label: 'Sit and Reach',            color: '#ab6be0', unit: 'cm' },
  { key: 'back_scratch_cm',        label: 'Back Scratch',             color: '#4a8fdd', unit: 'cm' },
  { key: 'straight_leg_raise_deg', label: 'Straight Leg Raise',       color: '#50c860', unit: '°'  },
  { key: 'thomas_test_score',      label: 'Thomas Test',              color: '#f0b040', unit: '/3' },
  { key: 'lunge_test_cm',          label: 'Weight-bearing Lunge Test',color: '#30c8c0', unit: 'cm' },
  { key: 'deep_squat_score',       label: 'Deep Squat Test',          color: '#e05252', unit: '/3' },
]

function FlexibilityChart({ measurements }: { measurements: FlexibilityMeasurement[] }) {
  const sorted = [...measurements].reverse()
  const withAny = SERIES.filter(s => sorted.some(m => m[s.key] != null))
  const [active, setActive] = useState<Set<string>>(() => new Set(withAny.map(s => s.key)))

  if (sorted.length < 2) return (
    <div className="card" style={{ color: 'var(--text-muted)', fontSize: '0.82rem', textAlign: 'center', padding: '32px 0' }}>
      Servono almeno 2 misurazioni per il grafico.
    </div>
  )

  const toggle = (key: string) => setActive(s => {
    const n = new Set(s); n.has(key) ? n.delete(key) : n.add(key); return n
  })
  const allOn = active.size === withAny.length
  const toggleAll = () => setActive(allOn ? new Set() : new Set(withAny.map(s => s.key)))

  const dates = sorted.map(m => m.date)
  const datasets = SERIES.filter(s => withAny.includes(s) && active.has(s.key as string)).map(s => ({
    label: s.label,
    data: sorted.map(m => m[s.key] as number | null ?? null),
    borderColor: s.color,
    backgroundColor: s.color + '22',
    borderWidth: 2,
    pointRadius: 4,
    tension: 0.3,
    spanGaps: false,
  }))

  const options: any = {
    responsive: true,
    scales: {
      x: { ticks: { color: '#7070a0', maxTicksLimit: 8 }, grid: { color: '#2a2a35' } },
      y: { ticks: { color: '#7070a0' }, grid: { color: '#2a2a35' } },
    },
    plugins: {
      legend: { display: false },
      tooltip: {
        callbacks: {
          label: (ctx: any) => {
            const s = SERIES.find(s => s.label === ctx.dataset.label)
            return ` ${ctx.dataset.label}: ${ctx.parsed.y}${s?.unit ?? ''}`
          },
        },
      },
    },
  }

  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
        <div className="label">Andamento test di flessibilità</div>
        <button
          onClick={toggleAll}
          style={{
            background: 'none', border: '1px solid var(--border)',
            borderRadius: 4, padding: '2px 8px',
            fontSize: '0.62rem', color: 'var(--text-muted)', cursor: 'pointer',
          }}
        >
          {allOn ? 'Nessuno' : 'Tutti'}
        </button>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginBottom: 16 }}>
        {withAny.map(s => {
          const on = active.has(s.key as string)
          return (
            <button
              key={s.key as string}
              onClick={() => toggle(s.key as string)}
              style={{
                display: 'flex', alignItems: 'center', gap: 6,
                background: on ? s.color + '18' : 'var(--bg-secondary)',
                border: `1px solid ${on ? s.color + '66' : 'var(--border)'}`,
                borderRadius: 6, padding: '4px 10px',
                cursor: 'pointer', fontSize: '0.72rem', fontWeight: 600,
                color: on ? '#f0f0f5' : 'var(--text-secondary)',
                opacity: on ? 1 : 0.5,
                transition: 'background 0.15s, border-color 0.15s',
              }}
            >
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: s.color, flexShrink: 0 }} />
              {s.label} <span style={{ color: 'var(--text-muted)', fontWeight: 400 }}>({s.unit})</span>
            </button>
          )
        })}
      </div>

      {datasets.length > 0
        ? <Line data={{ labels: dates, datasets }} options={options} />
        : <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem', textAlign: 'center', padding: '24px 0' }}>Nessuna serie selezionata.</div>
      }
    </div>
  )
}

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
          {editId && <div style={{ marginBottom: 12, fontSize: '0.82rem', color: 'var(--accent-meso)' }}>Modifica misurazione del {new Date(form.date).toLocaleDateString('it-IT')}</div>}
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
        <FlexibilityChart measurements={measurements} />
      )}
    </div>
  )
}
