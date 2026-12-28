import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { Line } from 'react-chartjs-2'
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
type ZoneMethod = 'pct_fcmax' | 'karvonen' | 'friel'

const ZONE_METHODS: { id: ZoneMethod; label: string; short: string; needs: string }[] = [
  { id: 'pct_fcmax',  label: '% FC max',         short: '% FCmax',   needs: 'FC max' },
  { id: 'karvonen',   label: 'Karvonen (% FCR)',  short: 'Karvonen',  needs: 'FC max + FC riposo' },
  { id: 'friel',      label: 'Friel LTHR',        short: 'Friel',     needs: 'Soglia anaerobica' },
]

function methodAvailable(id: ZoneMethod, fcMax?: number, fcRest?: number, lthr?: number): boolean {
  if (id === 'pct_fcmax') return !!fcMax
  if (id === 'karvonen')  return !!fcMax && !!fcRest
  if (id === 'friel')     return !!lthr
  return false
}

function calcZonesByMethod(method: ZoneMethod, fcMax?: number, fcRest?: number, lthr?: number): Zone[] | null {
  if (method === 'pct_fcmax') {
    if (!fcMax) return null
    return [
      { name: 'Z1 – Recupero Attivo',   min: Math.round(fcMax * 0.50), max: Math.round(fcMax * 0.60), color: '#4a8fdd' },
      { name: 'Z2 – Base Aerobica',      min: Math.round(fcMax * 0.60), max: Math.round(fcMax * 0.70), color: '#50c860' },
      { name: 'Z3 – Aerobica Sviluppo',  min: Math.round(fcMax * 0.70), max: Math.round(fcMax * 0.80), color: '#f0b040' },
      { name: 'Z4 – Soglia Lattato',     min: Math.round(fcMax * 0.80), max: Math.round(fcMax * 0.90), color: '#e07020' },
      { name: 'Z5 – VO2max',             min: Math.round(fcMax * 0.90), max: fcMax,                    color: '#e05252' },
    ]
  }
  if (method === 'karvonen') {
    if (!fcMax || !fcRest) return null
    const hrr = fcMax - fcRest
    return [
      { name: 'Z1 – Recupero Attivo',   min: Math.round(fcRest + 0.50 * hrr), max: Math.round(fcRest + 0.60 * hrr), color: '#4a8fdd' },
      { name: 'Z2 – Base Aerobica',      min: Math.round(fcRest + 0.60 * hrr), max: Math.round(fcRest + 0.70 * hrr), color: '#50c860' },
      { name: 'Z3 – Aerobica Sviluppo',  min: Math.round(fcRest + 0.70 * hrr), max: Math.round(fcRest + 0.80 * hrr), color: '#f0b040' },
      { name: 'Z4 – Soglia Lattato',     min: Math.round(fcRest + 0.80 * hrr), max: Math.round(fcRest + 0.90 * hrr), color: '#e07020' },
      { name: 'Z5 – VO2max',             min: Math.round(fcRest + 0.90 * hrr), max: fcMax,                           color: '#e05252' },
    ]
  }
  if (method === 'friel') {
    if (!lthr) return null
    return [
      { name: 'Z1 – Recupero Attivo',   min: 0,                        max: Math.round(lthr * 0.84), color: '#4a8fdd' },
      { name: 'Z2 – Base Aerobica',      min: Math.round(lthr * 0.85), max: Math.round(lthr * 0.89), color: '#50c860' },
      { name: 'Z3 – Aerobica Sviluppo',  min: Math.round(lthr * 0.90), max: Math.round(lthr * 0.94), color: '#f0b040' },
      { name: 'Z4 – Soglia Lattato',     min: Math.round(lthr * 0.95), max: Math.round(lthr * 0.99), color: '#e07020' },
      { name: 'Z5 – VO2max',             min: Math.round(lthr * 1.00), max: fcMax ?? Math.round(lthr * 1.06), color: '#e05252' },
    ]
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

function ZonesPanel({ method, onMethodChange, fcMax, fcRest, lthr }: {
  method: ZoneMethod
  onMethodChange: (m: ZoneMethod) => void
  fcMax?: number; fcRest?: number; lthr?: number
}) {
  const zones = calcZonesByMethod(method, fcMax, fcRest, lthr)
  const ref = fcMax ?? (lthr ? Math.round(lthr * 1.06) : 200)
  const hasAnyData = !!fcMax || !!lthr

  return (
    <div>
      {/* Method selector */}
      <div style={{ display: 'flex', gap: 6, marginBottom: 14, flexWrap: 'wrap' }}>
        {ZONE_METHODS.map(m => {
          const avail = methodAvailable(m.id, fcMax, fcRest, lthr)
          const active = method === m.id
          return (
            <button
              key={m.id}
              onClick={() => avail && onMethodChange(m.id)}
              title={avail ? m.label : `Richiede: ${m.needs}`}
              style={{
                padding: '5px 12px', border: 'none', borderRadius: 6,
                fontSize: '0.75rem', fontWeight: 600, cursor: avail ? 'pointer' : 'not-allowed',
                background: active && avail ? 'rgba(240,176,64,0.18)' : 'var(--bg-secondary)',
                color: active && avail ? '#f0b040' : avail ? 'var(--text-secondary)' : 'var(--text-muted)',
                outline: active && avail ? '1px solid rgba(240,176,64,0.5)' : '1px solid var(--border)',
                opacity: avail ? 1 : 0.45,
                transition: 'all 0.15s',
              }}
            >
              {m.short}
            </button>
          )
        })}
      </div>

      {!hasAnyData && (
        <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
          Inserisci FC max o soglia anaerobica per calcolare le zone.
        </div>
      )}

      {hasAnyData && !zones && (
        <div style={{ color: 'var(--text-muted)', fontSize: '0.82rem' }}>
          Dati insufficienti per il metodo selezionato. Richiede: {ZONE_METHODS.find(m => m.id === method)?.needs}.
        </div>
      )}

      {zones && zones.map((z, i) => (
        <div key={i} style={{ marginBottom: 10 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.8rem', marginBottom: 4 }}>
            <span style={{ color: z.color, fontWeight: 600 }}>{z.name}</span>
            <span style={{ color: 'var(--text-secondary)' }}>{z.min}–{z.max} bpm</span>
          </div>
          <div style={{ height: 6, background: 'var(--border)', borderRadius: 3, overflow: 'hidden' }}>
            <div style={{
              marginLeft: `${(z.min / ref) * 100}%`,
              width: `${Math.max(((z.max - z.min) / ref) * 100, 2)}%`,
              height: '100%', background: z.color, borderRadius: 3,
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

// ─── distances chart ─────────────────────────────────────────────────────────

const DIST_SERIES: { key: keyof RunningMeasurement; label: string; color: string }[] = [
  { key: 'dist_5000m_s',    label: '5 km',     color: '#f06292' },
  { key: 'dist_10km_s',     label: '10 km',    color: '#f0b040' },
  { key: 'dist_half_s',     label: 'Mezza',    color: '#4a8fdd' },
  { key: 'dist_marathon_s', label: 'Maratona', color: '#50c860' },
]

function DistancesChart({ measurements }: { measurements: RunningMeasurement[] }) {
  const chrono = [...measurements].reverse()

  const withData = DIST_SERIES.filter(s => chrono.some(m => m[s.key] != null))
  const [active, setActive] = useState<Set<string>>(() => new Set(withData.map(s => s.key)))

  const toggle = (key: string) => setActive(s => {
    const n = new Set(s); n.has(key) ? n.delete(key) : n.add(key); return n
  })

  if (withData.length === 0) return null

  const labels = chrono.map(m =>
    new Date(m.date).toLocaleDateString('it-IT', { day: '2-digit', month: 'short' })
  )

  const datasets = DIST_SERIES
    .filter(s => active.has(s.key) && chrono.some(m => m[s.key] != null))
    .map(s => ({
      label: s.label,
      data: chrono.map(m => (m[s.key] as number | null | undefined) ?? null),
      borderColor: s.color,
      backgroundColor: s.color + '22',
      pointBackgroundColor: s.color,
      tension: 0.3,
      pointRadius: 4,
      spanGaps: false,
    }))

  const chartData = { labels, datasets }

  const options = {
    responsive: true,
    plugins: {
      legend: { labels: { color: '#9090a8', font: { size: 11 } } },
      tooltip: {
        callbacks: {
          label: (ctx: { dataset: { label: string }; raw: unknown }) => {
            const val = ctx.raw
            if (val == null || typeof val !== 'number') return ''
            return `${ctx.dataset.label}: ${formatHMS(val)}`
          },
        },
      },
    },
    scales: {
      x: { ticks: { color: '#5a5a72', font: { size: 10 } }, grid: { color: '#2a2a35' } },
      y: {
        reverse: false,
        ticks: {
          color: '#5a5a72',
          font: { size: 10 },
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          callback: (val: any) => formatHMS(Number(val)) || String(val),
        },
        grid: { color: '#2a2a35' },
        title: { display: true, text: 'Tempo', color: '#5a5a72', font: { size: 10 } },
      },
    },
  }

  return (
    <div style={{
      background: 'var(--bg-card)', border: '1px solid var(--border)',
      borderRadius: 'var(--radius-lg)', padding: 16, marginTop: 20,
    }}>
      <div style={{
        display: 'flex', alignItems: 'center', gap: 12,
        marginBottom: 14, flexWrap: 'wrap',
      }}>
        <span style={{
          fontSize: '0.7rem', fontWeight: 600, textTransform: 'uppercase',
          letterSpacing: '0.1em', color: 'var(--text-muted)', flexShrink: 0,
        }}>
          Tempi gare
        </span>
        <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap' }}>
          {withData.map(s => {
            const on = active.has(s.key)
            return (
              <button
                key={String(s.key)}
                onClick={() => toggle(String(s.key))}
                style={{
                  padding: '4px 12px', border: 'none', borderRadius: 20,
                  fontSize: '0.72rem', fontWeight: 600, cursor: 'pointer',
                  background: on ? s.color + '28' : 'var(--bg-secondary)',
                  color: on ? s.color : 'var(--text-muted)',
                  outline: `1px solid ${on ? s.color + '55' : 'var(--border)'}`,
                  transition: 'all 0.15s',
                }}
              >
                {s.label}
              </button>
            )
          })}
        </div>
      </div>

      {datasets.length === 0 ? (
        <div style={{ textAlign: 'center', padding: '20px 0', color: 'var(--text-muted)', fontSize: '0.82rem' }}>
          Seleziona almeno una distanza.
        </div>
      ) : (
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        <Line data={chartData} options={options as any} />
      )}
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
  const [zoneMethod, setZoneMethod] = useState<ZoneMethod>('pct_fcmax')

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
            <ZonesPanel
              method={zoneMethod}
              onMethodChange={setZoneMethod}
              fcMax={form.fc_max}
              fcRest={form.fc_rest}
              lthr={form.threshold_anaerobic}
            />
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: 20 }}>
          <TrendChart
            dates={dates}
            series={[
              { label: 'FC max',            data: [...measurements].reverse().map(m => m.fc_max ?? 0).filter(Boolean),              color: '#e05252' },
              { label: 'Soglia aerobica',   data: [...measurements].reverse().map(m => m.threshold_aerobic ?? 0).filter(Boolean),  color: '#50c860' },
              { label: 'Soglia anaerobica', data: [...measurements].reverse().map(m => m.threshold_anaerobic ?? 0).filter(Boolean),color: '#f0b040' },
            ]}
          />
          <DistancesChart measurements={measurements} />
        </div>
      )}
    </div>
  )
}
