import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { api } from '../../api/client'
import SubTabs from '../../components/SubTabs'
import MeasurementHistory, { type Column } from '../../components/MeasurementHistory'
import TrendChart from '../../components/TrendChart'
import type { RunningMeasurement, NewRunningMeasurement } from '@shared/types'

type View = 'insert' | 'history' | 'charts'

// ─── helpers ────────────────────────────────────────────────────────────────

function parseHMS(val: string): number | undefined {
  const parts = val.trim().split(':').map(Number)
  if (parts.length < 2 || parts.length > 3 || parts.some(isNaN)) return undefined
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2]
  return parts[0] * 60 + parts[1]
}

function formatHMS(secs?: number | null): string {
  if (!secs) return ''
  const h = Math.floor(secs / 3600)
  const m = Math.floor((secs % 3600) / 60)
  const s = Math.round(secs % 60)
  if (h > 0) return `${h}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  return `${m}:${String(s).padStart(2, '0')}`
}

// ─── zone calculation ────────────────────────────────────────────────────────

type Zone = { name: string; min: number; max: number; color: string }
type ZoneResult = { zones: Zone[]; method: string }

function calcZones(fcMax?: number, fcRest?: number, lthr?: number): ZoneResult | null {
  if (lthr) {
    return {
      method: 'Friel LTHR',
      zones: [
        { name: 'Z1 – Recupero Attivo',   min: 0,                        max: Math.round(lthr * 0.84), color: '#4a8fdd' },
        { name: 'Z2 – Base Aerobica',      min: Math.round(lthr * 0.85), max: Math.round(lthr * 0.89), color: '#50c860' },
        { name: 'Z3 – Aerobica Sviluppo',  min: Math.round(lthr * 0.90), max: Math.round(lthr * 0.94), color: '#f0b040' },
        { name: 'Z4 – Soglia Lattato',     min: Math.round(lthr * 0.95), max: Math.round(lthr * 0.99), color: '#e07020' },
        { name: 'Z5 – VO2max',             min: Math.round(lthr * 1.00), max: fcMax ?? Math.round(lthr * 1.06), color: '#e05252' },
      ],
    }
  }
  if (fcMax && fcRest) {
    const hrr = fcMax - fcRest
    return {
      method: 'Karvonen (HRR)',
      zones: [
        { name: 'Z1 – Recupero Attivo',   min: Math.round(fcRest + 0.50 * hrr), max: Math.round(fcRest + 0.60 * hrr), color: '#4a8fdd' },
        { name: 'Z2 – Base Aerobica',      min: Math.round(fcRest + 0.60 * hrr), max: Math.round(fcRest + 0.70 * hrr), color: '#50c860' },
        { name: 'Z3 – Aerobica Sviluppo',  min: Math.round(fcRest + 0.70 * hrr), max: Math.round(fcRest + 0.80 * hrr), color: '#f0b040' },
        { name: 'Z4 – Soglia Lattato',     min: Math.round(fcRest + 0.80 * hrr), max: Math.round(fcRest + 0.90 * hrr), color: '#e07020' },
        { name: 'Z5 – VO2max',             min: Math.round(fcRest + 0.90 * hrr), max: fcMax,                           color: '#e05252' },
      ],
    }
  }
  if (fcMax) {
    return {
      method: '% FC max',
      zones: [
        { name: 'Z1 – Recupero Attivo',   min: Math.round(fcMax * 0.50), max: Math.round(fcMax * 0.60), color: '#4a8fdd' },
        { name: 'Z2 – Base Aerobica',      min: Math.round(fcMax * 0.60), max: Math.round(fcMax * 0.70), color: '#50c860' },
        { name: 'Z3 – Aerobica Sviluppo',  min: Math.round(fcMax * 0.70), max: Math.round(fcMax * 0.80), color: '#f0b040' },
        { name: 'Z4 – Soglia Lattato',     min: Math.round(fcMax * 0.80), max: Math.round(fcMax * 0.90), color: '#e07020' },
        { name: 'Z5 – VO2max',             min: Math.round(fcMax * 0.90), max: fcMax,                    color: '#e05252' },
      ],
    }
  }
  return null
}

// ─── VO2max ──────────────────────────────────────────────────────────────────

function calcVo2Uth(fcMax?: number, fcRest?: number): number | null {
  if (!fcMax || !fcRest || fcRest === 0) return null
  return Math.round(15 * (fcMax / fcRest) * 10) / 10
}

function calcVo2VDOT(distanceM: number, timeSecs?: number): number | null {
  if (!timeSecs || timeSecs <= 0) return null
  const t = timeSecs / 60
  const v = distanceM / t
  const vo2 = -4.60 + 0.182258 * v + 0.000104 * v * v
  const pct = 0.8 + 0.1894393 * Math.exp(-0.012778 * t) + 0.2989558 * Math.exp(-0.1932605 * t)
  if (pct <= 0) return null
  return Math.round((vo2 / pct) * 10) / 10
}

// ─── subcomponents ───────────────────────────────────────────────────────────

function ZonesPanel({ fcMax, fcRest, lthr }: { fcMax?: number; fcRest?: number; lthr?: number }) {
  const result = calcZones(fcMax, fcRest, lthr)
  if (!result) {
    return (
      <div style={{ padding: '8px 0', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
        Inserisci FC max o soglia anaerobica per calcolare le zone.
      </div>
    )
  }
  const ref = fcMax ?? (lthr ? Math.round(lthr * 1.06) : 200)
  return (
    <div>
      <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 12, letterSpacing: '0.08em' }}>
        METODO: {result.method}
      </div>
      {result.zones.map((z, i) => (
        <div key={i} style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 4 }}>
            <span style={{ color: z.color, fontWeight: 600 }}>{z.name}</span>
            <span style={{ color: 'var(--text-secondary)' }}>{z.min}–{z.max} bpm</span>
          </div>
          <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{
              marginLeft: `${(z.min / ref) * 100}%`,
              width: `${Math.max(((z.max - z.min) / ref) * 100, 2)}%`,
              height: '100%',
              background: z.color,
              borderRadius: 3,
            }} />
          </div>
        </div>
      ))}
    </div>
  )
}

function Vo2Panel({ fcMax, fcRest, dist5000s, dist10kms }: {
  fcMax?: number; fcRest?: number; dist5000s?: number; dist10kms?: number
}) {
  const uth = calcVo2Uth(fcMax, fcRest)
  const vdot5k = calcVo2VDOT(5000, dist5000s)
  const vdot10k = calcVo2VDOT(10000, dist10kms)
  const vdot = vdot5k ?? vdot10k
  if (uth === null && vdot === null) return null
  return (
    <div className="card" style={{ marginTop: 16 }}>
      <div className="label" style={{ marginBottom: 12 }}>VO2max stimato</div>
      <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap' }}>
        {uth !== null && (
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 4 }}>Uth (FC max / FC riposo)</div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#4a8fdd', lineHeight: 1.1 }}>{uth}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>ml/kg/min</div>
          </div>
        )}
        {vdot !== null && (
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 4 }}>
              VDOT Jack Daniels ({vdot5k !== null ? '5000m' : '10 km'})
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 800, color: '#50c860', lineHeight: 1.1 }}>{vdot}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>ml/kg/min</div>
          </div>
        )}
      </div>
    </div>
  )
}

// ─── form state ──────────────────────────────────────────────────────────────

interface RunningForm {
  date: string
  t_5000m: string
  t_10km: string
  t_half: string
  t_marathon: string
  fc_max: number | undefined
  fc_rest: number | undefined
  threshold_aerobic: number | undefined
  threshold_anaerobic: number | undefined
  notes: string
}

const EMPTY_FORM: RunningForm = {
  date: new Date().toISOString().split('T')[0],
  t_5000m: '', t_10km: '', t_half: '', t_marathon: '',
  fc_max: undefined, fc_rest: undefined,
  threshold_aerobic: undefined, threshold_anaerobic: undefined,
  notes: '',
}

const HISTORY_COLS: Column<RunningMeasurement>[] = [
  { key: 'fc_max',              label: 'FC max',     format: v => v ? `${v} bpm` : '—' },
  { key: 'threshold_anaerobic', label: 'Soglia an.', format: v => v ? `${v} bpm` : '—' },
  { key: 'dist_5000m_s',        label: '5000m',      format: v => v ? formatHMS(v as number) : '—' },
  { key: 'dist_10km_s',         label: '10 km',      format: v => v ? formatHMS(v as number) : '—' },
  { key: 'dist_marathon_s',     label: 'Maratona',   format: v => v ? formatHMS(v as number) : '—' },
]

// ─── main component ──────────────────────────────────────────────────────────

export default function RunningPage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)
  const [view, setView] = useState<View>('insert')
  const [measurements, setMeasurements] = useState<RunningMeasurement[]>([])
  const [form, setForm] = useState<RunningForm>(EMPTY_FORM)
  const [editId, setEditId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)

  useEffect(() => { api.running.list(athleteId).then(setMeasurements) }, [athleteId])

  const setNum = (k: keyof RunningForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value === '' ? undefined : Number(e.target.value) }))

  const setStr = (k: keyof RunningForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  async function handleSave() {
    setSaving(true)
    try {
      const payload: NewRunningMeasurement = {
        date: form.date,
        dist_5000m_s:    parseHMS(form.t_5000m),
        dist_10km_s:     parseHMS(form.t_10km),
        dist_half_s:     parseHMS(form.t_half),
        dist_marathon_s: parseHMS(form.t_marathon),
        fc_max:              form.fc_max,
        fc_rest:             form.fc_rest,
        threshold_aerobic:   form.threshold_aerobic,
        threshold_anaerobic: form.threshold_anaerobic,
        notes: form.notes || undefined,
      }
      if (editId) {
        const u = await api.running.update(athleteId, editId, payload)
        setMeasurements(ms => ms.map(m => m.id === editId ? u : m))
        setEditId(null)
      } else {
        const c = await api.running.create(athleteId, payload)
        setMeasurements(ms => [c, ...ms])
      }
      setForm(EMPTY_FORM)
      setView('history')
    } finally { setSaving(false) }
  }

  function startEdit(m: RunningMeasurement) {
    setForm({
      date: m.date,
      t_5000m:    formatHMS(m.dist_5000m_s),
      t_10km:     formatHMS(m.dist_10km_s),
      t_half:     formatHMS(m.dist_half_s),
      t_marathon: formatHMS(m.dist_marathon_s),
      fc_max:              m.fc_max              ?? undefined,
      fc_rest:             m.fc_rest             ?? undefined,
      threshold_aerobic:   m.threshold_aerobic   ?? undefined,
      threshold_anaerobic: m.threshold_anaerobic ?? undefined,
      notes: m.notes ?? '',
    })
    setEditId(m.id)
    setView('insert')
  }

  async function handleDelete(measId: number) {
    await api.running.delete(athleteId, measId)
    setMeasurements(ms => ms.filter(m => m.id !== measId))
  }

  const dist5000s = parseHMS(form.t_5000m)
  const dist10kms = parseHMS(form.t_10km)
  const dates = [...measurements].reverse().map(m => m.date)

  return (
    <div>
      <SubTabs active={view} onChange={setView} />

      {view === 'insert' && (
        <div>
          {editId && (
            <div style={{ marginBottom: 12, fontSize: '0.82rem', color: 'var(--accent-meso)' }}>
              Modifica misurazione del {new Date(form.date).toLocaleDateString('it-IT')}
            </div>
          )}

          <div className="form-section">
            <div className="form-section-title">Dati base</div>
            <div className="form-grid">
              <div className="field-group">
                <label>Data</label>
                <input type="date" value={form.date} onChange={setStr('date')} />
              </div>
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-title">Tempi personali (hh:mm:ss)</div>
            <div className="form-grid">
              {([ ['5000 m', 't_5000m'], ['10 km', 't_10km'], ['Mezza maratona', 't_half'], ['Maratona', 't_marathon'] ] as [string, keyof RunningForm][]).map(([label, key]) => (
                <div className="field-group" key={key}>
                  <label>{label}</label>
                  <input
                    type="text"
                    placeholder="hh:mm:ss"
                    value={form[key] as string}
                    onChange={setStr(key)}
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  />
                </div>
              ))}
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-title">Parametri cardiaci (bpm)</div>
            <div className="form-grid">
              <div className="field-group"><label>FC max</label><input type="number" value={form.fc_max ?? ''} onChange={setNum('fc_max')} /></div>
              <div className="field-group"><label>FC a riposo</label><input type="number" value={form.fc_rest ?? ''} onChange={setNum('fc_rest')} /></div>
              <div className="field-group"><label>Soglia aerobica</label><input type="number" value={form.threshold_aerobic ?? ''} onChange={setNum('threshold_aerobic')} /></div>
              <div className="field-group"><label>Soglia anaerobica (LTHR)</label><input type="number" value={form.threshold_anaerobic ?? ''} onChange={setNum('threshold_anaerobic')} /></div>
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-title">Zone di allenamento</div>
            <ZonesPanel fcMax={form.fc_max} fcRest={form.fc_rest} lthr={form.threshold_anaerobic} />
          </div>

          <Vo2Panel fcMax={form.fc_max} fcRest={form.fc_rest} dist5000s={dist5000s} dist10kms={dist10kms} />

          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              <Save size={14} /> {saving ? 'Salvataggio...' : editId ? 'Aggiorna' : 'Salva'}
            </button>
            {editId && (
              <button className="btn btn-ghost" onClick={() => { setEditId(null); setForm(EMPTY_FORM) }}>
                Annulla
              </button>
            )}
          </div>
        </div>
      )}

      {view === 'history' && (
        <MeasurementHistory
          measurements={measurements}
          columns={HISTORY_COLS}
          onEdit={startEdit}
          onDelete={handleDelete}
        />
      )}

      {view === 'charts' && (
        <TrendChart
          dates={dates}
          series={[
            { label: 'FC max',            data: [...measurements].reverse().map(m => m.fc_max ?? 0).filter(Boolean),              color: '#e05252' },
            { label: 'Soglia aerobica',   data: [...measurements].reverse().map(m => m.threshold_aerobic ?? 0).filter(Boolean),  color: '#50c860' },
            { label: 'Soglia anaerobica', data: [...measurements].reverse().map(m => m.threshold_anaerobic ?? 0).filter(Boolean),color: '#f0b040' },
          ]}
        />
      )}
    </div>
  )
}
