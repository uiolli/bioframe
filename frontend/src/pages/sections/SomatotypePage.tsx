import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Calculator } from 'lucide-react'
import { api } from '../../api/client'
import SubTabs from '../../components/SubTabs'
import MeasurementHistory, { type Column } from '../../components/MeasurementHistory'
import TrendChart from '../../components/TrendChart'
import RadarChart from '../../lib/RadarChart'
import SkinfoldRadar from '../../lib/SkinfoldRadar'
import Somatochart from '../../lib/Somatochart'
import SilhouettePanel from '../../components/SilhouettePanel'
import SomatochartSports from '../../lib/SomatochartSports'
import type { AnthropometryMeasurement, SomatotypeMeasurement, NewSomatotypeMeasurement } from '@shared/types'

type View = 'insert' | 'history' | 'charts'
type Sex = 'M' | 'F' | null

const EMPTY_FORM: NewSomatotypeMeasurement = {
  date: new Date().toISOString().split('T')[0],
  height_cm: 0, weight_kg: 0,
  triceps_mm: 0, subscapular_mm: 0, suprailiac_mm: 0, calf_mm: 0,
  humerus_cm: 0, femur_cm: 0, arm_circ_cm: 0, calf_circ_cm: 0,
}

/** Facoltativi: un campo vuoto non si invia, invece di valere zero. */
const OPTIONAL: (keyof NewSomatotypeMeasurement)[] = ['wrist_cm', 'abdominal_mm', 'thigh_mm']

const HISTORY_COLS: Column<SomatotypeMeasurement>[] = [
  { key: 'endo', label: 'Endo', format: v => String(v) },
  { key: 'meso', label: 'Meso', format: v => String(v) },
  { key: 'ecto', label: 'Ecto', format: v => String(v) },
  { key: 'category', label: 'Tipo' },
]

export default function SomatotypePage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)
  const [view, setView] = useState<View>('insert')
  const [measurements, setMeasurements] = useState<SomatotypeMeasurement[]>([])
  const [anthropometry, setAnthropometry] = useState<AnthropometryMeasurement[]>([])
  const [sex, setSex] = useState<Sex>(null)
  const [form, setForm] = useState<NewSomatotypeMeasurement>(EMPTY_FORM)
  const [editId, setEditId] = useState<number | null>(null)
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    api.somatotype.list(athleteId).then(setMeasurements)
    api.anthropometry.list(athleteId).then(setAnthropometry)
    api.athletes.get(athleteId).then(a => setSex((a.sex as Sex) ?? null))
  }, [athleteId])

  const setF = (k: keyof NewSomatotypeMeasurement) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setForm(f => ({ ...f, [k]: k === 'date' ? e.target.value : e.target.value === '' && OPTIONAL.includes(k) ? undefined : Number(e.target.value) }))

  async function handleSave() {
    setError('')
    setSaving(true)
    try {
      if (editId) {
        const updated = await api.somatotype.update(athleteId, editId, form)
        setMeasurements(ms => ms.map(m => m.id === editId ? updated : m))
        setEditId(null)
      } else {
        const created = await api.somatotype.create(athleteId, form)
        setMeasurements(ms => [created, ...ms])
      }
      setForm(EMPTY_FORM)
      setView('history')
    } catch (e) { setError(e instanceof Error ? e.message : String(e)) }
    setSaving(false)
  }

  function startEdit(m: SomatotypeMeasurement) {
    setForm({ date: m.date, height_cm: m.height_cm, weight_kg: m.weight_kg, triceps_mm: m.triceps_mm, subscapular_mm: m.subscapular_mm, suprailiac_mm: m.suprailiac_mm, calf_mm: m.calf_mm, humerus_cm: m.humerus_cm, femur_cm: m.femur_cm, arm_circ_cm: m.arm_circ_cm, calf_circ_cm: m.calf_circ_cm, wrist_cm: m.wrist_cm, abdominal_mm: m.abdominal_mm, thigh_mm: m.thigh_mm, notes: m.notes })
    setEditId(m.id)
    setView('insert')
  }

  async function handleDelete(measId: number) {
    await api.somatotype.delete(athleteId, measId)
    setMeasurements(ms => ms.filter(m => m.id !== measId))
  }

  const latest = measurements[0]
  const dates = [...measurements].reverse().map(m => m.date)

  function field(label: string, key: keyof NewSomatotypeMeasurement, unit: string) {
    return (
      <div className="field-group" key={key}>
        <label>{label} <span style={{ color: 'var(--text-muted)' }}>({unit})</span></label>
        <input type="number" step="0.1" value={form[key] ? String(form[key]) : ''} onChange={setF(key)} placeholder="0" />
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
            <div className="form-section-title">Dati base</div>
            <div className="form-grid">
              <div className="field-group"><label>Data</label><input type="date" value={form.date} onChange={setF('date')} /></div>
              {field('Altezza', 'height_cm', 'cm')}
              {field('Peso', 'weight_kg', 'kg')}
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Pliche cutanee (mm)</div>
            <div className="form-grid">
              {field('Tricipite', 'triceps_mm', 'mm')}
              {field('Sottoscapolare', 'subscapular_mm', 'mm')}
              {field('Soprailiacale', 'suprailiac_mm', 'mm')}
              {field('Polpaccio med.', 'calf_mm', 'mm')}
              {field('Addome *', 'abdominal_mm', 'mm')}
              {field('Coscia *', 'thigh_mm', 'mm')}
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Diametri ossei (cm)</div>
            <div className="form-grid">
              {field('Diam. omero', 'humerus_cm', 'cm')}
              {field('Diam. femore', 'femur_cm', 'cm')}
              {field('Diam. polso *', 'wrist_cm', 'cm')}
            </div>
            <div style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', marginTop: 10 }}>
              * Facoltativi: servono a stimare grasso, ossa e muscolo in Composizione corporea.
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Circonferenze (cm)</div>
            <div className="form-grid">
              {field('Braccio contratto', 'arm_circ_cm', 'cm')}
              {field('Polpaccio max', 'calf_circ_cm', 'cm')}
            </div>
          </div>
          {error && <div style={{ color: 'var(--accent-endo)', fontSize: '0.82rem', marginTop: 12 }}>{error}</div>}
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn btn-primary" onClick={handleSave} disabled={saving}>
              <Calculator size={14} /> {saving ? 'Calcolo...' : editId ? 'Aggiorna' : 'Calcola & Salva'}
            </button>
            {editId && <button className="btn btn-ghost" onClick={() => { setEditId(null); setForm(EMPTY_FORM) }}>Annulla</button>}
          </div>

          {latest && (
            <div style={{ marginTop: 28, display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 12 }}>
              {[['Endomorfia', latest.endo, 'var(--accent-endo)'], ['Mesomorfia', latest.meso, 'var(--accent-meso)'], ['Ectomorfia', latest.ecto, 'var(--accent-ecto)']].map(([label, val, color]) => (
                <div key={String(label)} className="card" style={{ textAlign: 'center' }}>
                  <div className="label" style={{ color: String(color) }}>{String(label)}</div>
                  <div style={{ fontSize: '2.4rem', fontWeight: 800, color: String(color), lineHeight: 1.1, marginTop: 4 }}>{String(val)}</div>
                </div>
              ))}
              <div className="card" style={{ gridColumn: '1/-1', textAlign: 'center' }}>
                <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginRight: 8 }}>Categoria:</span>
                <span style={{ fontWeight: 700, color: 'var(--accent-meso)' }}>{latest.category}</span>
              </div>
            </div>
          )}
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
        <div style={{ display: 'flex', flexDirection: 'column', gap: 24 }}>

          {/* 1 — Andamento temporale Endo / Meso / Ecto */}
          <TrendChart
            dates={dates}
            series={[
              { label: 'Endomorfia', data: [...measurements].reverse().map(m => m.endo), color: '#e05252' },
              { label: 'Mesomorfia', data: [...measurements].reverse().map(m => m.meso), color: '#f0b040' },
              { label: 'Ectomorfia', data: [...measurements].reverse().map(m => m.ecto), color: '#4a8fdd' },
            ]}
          />

          {latest && (
            <>
              {/* 2 — Due radar chart sulla stessa riga */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20 }}>
                <div className="card">
                  <div className="label" style={{ marginBottom: 12 }}>Radar Somatotipo</div>
                  <RadarChart endo={latest.endo} meso={latest.meso} ecto={latest.ecto} />
                </div>
                <div className="card">
                  <div className="label" style={{ marginBottom: 12 }}>Radar Pliche Cutanee (mm)</div>
                  <SkinfoldRadar
                    triceps_mm={latest.triceps_mm}
                    subscapular_mm={latest.subscapular_mm}
                    suprailiac_mm={latest.suprailiac_mm}
                    calf_mm={latest.calf_mm}
                  />
                </div>
              </div>

              {/* 3 — Andamento temporale circonferenze braccio e polpaccio */}
              {(() => {
                const limb = [...measurements].reverse().filter(
                  m => (m.arm_circ_cm ?? 0) > 0 || (m.calf_circ_cm ?? 0) > 0
                )
                if (limb.length < 2) return null
                return (
                  <TrendChart
                    dates={limb.map(m => m.date)}
                    series={[
                      { label: 'Braccio (cm)',   data: limb.map(m => m.arm_circ_cm  ?? 0), color: '#f0b040' },
                      { label: 'Polpaccio (cm)', data: limb.map(m => m.calf_circ_cm ?? 0), color: '#4a8fdd' },
                    ]}
                    yLabel="cm"
                  />
                )
              })()}

              {/* 4 — Silhouette dalle misure, con confronto e zoom */}
              <SilhouettePanel somatotypes={measurements} anthropometry={anthropometry} sex={sex} />

              {/* 5 — Somatochart */}
              <div className="card">
                <div className="label" style={{ marginBottom: 12 }}>Somatochart</div>
                <div style={{ maxWidth: 440, margin: '0 auto' }}>
                  <Somatochart endo={latest.endo} meso={latest.meso} ecto={latest.ecto} />
                </div>
              </div>

              {/* 6 — Sport consigliati */}
              <div className="card">
                <SomatochartSports endo={latest.endo} meso={latest.meso} ecto={latest.ecto} category={latest.category} />
              </div>
            </>
          )}
        </div>
      )}
    </div>
  )
}
