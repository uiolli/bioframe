import { useState } from 'react'
import { useParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { api } from '../../api/client'
import SubTabs from '../../components/SubTabs'
import MeasurementHistory, { type Column } from '../../components/MeasurementHistory'
import TrendGrid, { type Metric } from '../../components/TrendGrid'
import { LEVELS } from '../../lib/palette'
import ErrorNote from '../../components/ErrorNote'
import { today, formatTime, parseTime, readTime } from '../../lib/dateTime'
import { useMeasurements } from '../../lib/useMeasurements'
import { plain } from '../../lib/format'
import type { RunningMeasurement, NewRunningMeasurement } from '@shared/types'

type View = 'insert' | 'history' | 'charts'

// ─── helpers ────────────────────────────────────────────────────────────────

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
      { name: 'Z1 – Recupero Attivo',   min: Math.round(fcMax * 0.50), max: Math.round(fcMax * 0.60), color: LEVELS[0] },
      { name: 'Z2 – Base Aerobica',      min: Math.round(fcMax * 0.60), max: Math.round(fcMax * 0.70), color: LEVELS[1] },
      { name: 'Z3 – Aerobica Sviluppo',  min: Math.round(fcMax * 0.70), max: Math.round(fcMax * 0.80), color: LEVELS[2] },
      { name: 'Z4 – Soglia Lattato',     min: Math.round(fcMax * 0.80), max: Math.round(fcMax * 0.90), color: LEVELS[3] },
      { name: 'Z5 – VO2max',             min: Math.round(fcMax * 0.90), max: fcMax,                    color: LEVELS[4] },
    ]
  }
  if (method === 'karvonen') {
    if (!fcMax || !fcRest) return null
    const hrr = fcMax - fcRest
    return [
      { name: 'Z1 – Recupero Attivo',   min: Math.round(fcRest + 0.50 * hrr), max: Math.round(fcRest + 0.60 * hrr), color: LEVELS[0] },
      { name: 'Z2 – Base Aerobica',      min: Math.round(fcRest + 0.60 * hrr), max: Math.round(fcRest + 0.70 * hrr), color: LEVELS[1] },
      { name: 'Z3 – Aerobica Sviluppo',  min: Math.round(fcRest + 0.70 * hrr), max: Math.round(fcRest + 0.80 * hrr), color: LEVELS[2] },
      { name: 'Z4 – Soglia Lattato',     min: Math.round(fcRest + 0.80 * hrr), max: Math.round(fcRest + 0.90 * hrr), color: LEVELS[3] },
      { name: 'Z5 – VO2max',             min: Math.round(fcRest + 0.90 * hrr), max: fcMax,                           color: LEVELS[4] },
    ]
  }
  if (method === 'friel') {
    if (!lthr) return null
    return [
      { name: 'Z1 – Recupero Attivo',   min: 0,                        max: Math.round(lthr * 0.84), color: LEVELS[0] },
      { name: 'Z2 – Base Aerobica',      min: Math.round(lthr * 0.85), max: Math.round(lthr * 0.89), color: LEVELS[1] },
      { name: 'Z3 – Aerobica Sviluppo',  min: Math.round(lthr * 0.90), max: Math.round(lthr * 0.94), color: LEVELS[2] },
      { name: 'Z4 – Soglia Lattato',     min: Math.round(lthr * 0.95), max: Math.round(lthr * 0.99), color: LEVELS[3] },
      { name: 'Z5 – VO2max',             min: Math.round(lthr * 1.00), max: fcMax ?? Math.round(lthr * 1.06), color: LEVELS[4] },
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
                background: active && avail ? 'var(--command-soft)' : 'var(--bg-secondary)',
                color: active && avail ? 'var(--command)' : avail ? 'var(--text-secondary)' : 'var(--text-muted)',
                outline: active && avail ? '1px solid var(--command)' : '1px solid var(--border)',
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
            <span style={{ fontWeight: 600 }}>{z.name}</span>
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
            <div style={{ fontSize: '1.8rem', fontWeight: 700, lineHeight: 1.1 }}>{uth}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>ml/kg/min</div>
          </div>
        )}
        {vdot !== null && (
          <div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)', marginBottom: 4 }}>
              VDOT Jack Daniels ({vdot5k !== null ? '5000m' : '10 km'})
            </div>
            <div style={{ fontSize: '1.8rem', fontWeight: 700, lineHeight: 1.1 }}>{vdot}</div>
            <div style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>ml/kg/min</div>
          </div>
        )}
      </div>
    </div>
  )
}

const METRICS: Metric<RunningMeasurement>[] = [
  { label: '5 km', value: m => m.dist_5000m_s, format: formatTime },
  { label: '10 km', value: m => m.dist_10km_s, format: formatTime },
  { label: 'Mezza maratona', value: m => m.dist_half_s, format: formatTime },
  { label: 'Maratona', value: m => m.dist_marathon_s, format: formatTime },
  { label: 'Frequenza massima', value: m => m.fc_max, unit: 'bpm' },
  { label: 'Frequenza a riposo', value: m => m.fc_rest, unit: 'bpm' },
  { label: 'Soglia aerobica', value: m => m.threshold_aerobic, unit: 'bpm' },
  { label: 'Soglia anaerobica', value: m => m.threshold_anaerobic, unit: 'bpm' },
]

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

const emptyForm = (): RunningForm => ({
  date: today(),
  t_5000m: '', t_10km: '', t_half: '', t_marathon: '',
  fc_max: undefined, fc_rest: undefined,
  threshold_aerobic: undefined, threshold_anaerobic: undefined,
  notes: '',
})

const HISTORY_COLS: Column<RunningMeasurement>[] = [
  { key: 'fc_max',              label: 'FC max',     format: v => v ? `${plain(v)} bpm` : '—' },
  { key: 'threshold_anaerobic', label: 'Soglia an.', format: v => v ? `${plain(v)} bpm` : '—' },
  { key: 'dist_5000m_s',        label: '5000m',      format: v => v ? formatTime(v as number) : '—' },
  { key: 'dist_10km_s',         label: '10 km',      format: v => v ? formatTime(v as number) : '—' },
  { key: 'dist_marathon_s',     label: 'Maratona',   format: v => v ? formatTime(v as number) : '—' },
]

// ─── main component ──────────────────────────────────────────────────────────

export default function RunningPage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)
  const [view, setView] = useState<View>('insert')
  const [form, setForm] = useState<RunningForm>(emptyForm)
  const [editId, setEditId] = useState<number | null>(null)
  const { measurements, error, saving, save, remove, clearError } = useMeasurements(api.running, athleteId)
  const [zoneMethod, setZoneMethod] = useState<ZoneMethod>('pct_fcmax')

  const setNum = (k: keyof RunningForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value === '' ? undefined : Number(e.target.value) }))

  const setStr = (k: keyof RunningForm) => (e: React.ChangeEvent<HTMLInputElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  async function handleSave() {
    if (!await save(() => ({
      date: form.date,
      dist_5000m_s:    readTime('5000 m', form.t_5000m),
      dist_10km_s:     readTime('10 km', form.t_10km),
      dist_half_s:     readTime('Mezza maratona', form.t_half),
      dist_marathon_s: readTime('Maratona', form.t_marathon),
      fc_max:              form.fc_max,
      fc_rest:             form.fc_rest,
      threshold_aerobic:   form.threshold_aerobic,
      threshold_anaerobic: form.threshold_anaerobic,
      notes: form.notes || undefined,
    }), editId)) return
    setEditId(null)
    setForm(emptyForm())
    setView('history')
  }

  function startEdit(m: RunningMeasurement) {
    setForm({
      date: m.date,
      t_5000m:    formatTime(m.dist_5000m_s),
      t_10km:     formatTime(m.dist_10km_s),
      t_half:     formatTime(m.dist_half_s),
      t_marathon: formatTime(m.dist_marathon_s),
      fc_max:              m.fc_max              ?? undefined,
      fc_rest:             m.fc_rest             ?? undefined,
      threshold_aerobic:   m.threshold_aerobic   ?? undefined,
      threshold_anaerobic: m.threshold_anaerobic ?? undefined,
      notes: m.notes ?? '',
    })
    setEditId(m.id)
    setView('insert')
  }

  const dist5000s = parseTime(form.t_5000m) ?? undefined
  const dist10kms = parseTime(form.t_10km) ?? undefined

  return (
    <div>
      <SubTabs active={view} onChange={setView} />

      {view === 'insert' && (
        <div>
          {editId && (
            <div style={{ marginBottom: 12, fontSize: '0.82rem', color: 'var(--command)' }}>
              Modifica misurazione del {new Date(form.date).toLocaleDateString('it-IT')}
            </div>
          )}

          <div className="form-section">
            <div className="form-section-title">Dati base</div>
            <div className="form-grid">
              <label className="field-group">
                <span className="field-label">Data</span>
                <input type="date" value={form.date} onChange={setStr('date')} />
              </label>
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-title">Tempi personali (hh:mm:ss)</div>
            <div className="form-grid">
              {([ ['5000 m', 't_5000m'], ['10 km', 't_10km'], ['Mezza maratona', 't_half'], ['Maratona', 't_marathon'] ] as [string, keyof RunningForm][]).map(([label, key]) => (
                <label className="field-group" key={key}>
                  <span className="field-label">{label}</span>
                  <input
                    type="text"
                    placeholder="hh:mm:ss"
                    value={form[key] as string}
                    onChange={setStr(key)}
                    style={{ fontVariantNumeric: 'tabular-nums' }}
                  />
                </label>
              ))}
            </div>
          </div>

          <div className="form-section">
            <div className="form-section-title">Parametri cardiaci (bpm)</div>
            <div className="form-grid">
              <label className="field-group"><span className="field-label">FC max</span><input type="number" value={form.fc_max ?? ''} onChange={setNum('fc_max')} /></label>
              <label className="field-group"><span className="field-label">FC a riposo</span><input type="number" value={form.fc_rest ?? ''} onChange={setNum('fc_rest')} /></label>
              <label className="field-group"><span className="field-label">Soglia aerobica</span><input type="number" value={form.threshold_aerobic ?? ''} onChange={setNum('threshold_aerobic')} /></label>
              <label className="field-group"><span className="field-label">Soglia anaerobica (LTHR)</span><input type="number" value={form.threshold_anaerobic ?? ''} onChange={setNum('threshold_anaerobic')} /></label>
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
              <button className="btn btn-ghost" onClick={() => { setEditId(null); setForm(emptyForm()); clearError() }}>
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
          onDelete={remove}
        />
      )}

      {view === 'charts' && <TrendGrid measurements={measurements} metrics={METRICS} />}
      <ErrorNote error={error} />
    </div>
  )
}
