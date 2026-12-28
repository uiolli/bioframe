import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { api } from '../../api/client'
import SubTabs from '../../components/SubTabs'
import MeasurementHistory, { type Column } from '../../components/MeasurementHistory'
import TrendGrid from '../../components/TrendGrid'
import ErrorNote from '../../components/ErrorNote'
import { formatTime, parseTime, readTime, today } from '../../lib/dateTime'
import { plain } from '../../lib/format'
import { useMeasurements } from '../../lib/useMeasurements'
import type {
  Athlete,
  StrongfirstTestSfg1, NewStrongfirstTestSfg1,
  StrongfirstTestSfg2, NewStrongfirstTestSfg2,
  StrongfirstSs, NewStrongfirstSs,
  StrongfirstEtk, NewStrongfirstEtk,
  StrongfirstPm, NewStrongfirstPm,
} from '@shared/types'

type Section = 'sfg1' | 'sfg2' | 'ss' | 'etk' | 'pm'
type View = 'insert' | 'history' | 'charts'

// ─── helpers ────────────────────────────────────────────────────────────────

function PassBadge({ pass }: { pass?: number | null }) {
  if (pass == null) return <span style={{ color: 'var(--text-muted)' }}>—</span>
  return (
    <span style={{
      padding: '2px 8px', borderRadius: 10, fontSize: '0.7rem', fontWeight: 700,
      border: '1px solid var(--border)', color: pass === 1 ? 'var(--text-primary)' : 'var(--text-secondary)',
    }}>
      {pass === 1 ? '✓ Superato' : '✗ Non superato'}
    </span>
  )
}

function CheckField({ label, value, onChange }: { label: string; value: number | undefined; onChange: (v: number | undefined) => void }) {
  const checked = value === 1
  return (
    <label style={{
      display: 'flex', alignItems: 'center', gap: 10, cursor: 'pointer',
      padding: '7px 10px',
      background: 'var(--bg-secondary)',
      border: `1px solid ${checked ? 'var(--command)' : 'var(--border)'}`,
      borderRadius: 'var(--radius-sm)',
      fontSize: '0.82rem',
      color: checked ? 'var(--text-primary)' : 'var(--text-secondary)',
      userSelect: 'none',
      transition: 'border-color 0.15s, color 0.15s',
    }}>
      <input
        type="checkbox"
        checked={checked}
        onChange={e => onChange(e.target.checked ? 1 : 0)}
        className="visually-hidden"
      />
      <div style={{
        width: 16, height: 16, flexShrink: 0,
        background: checked ? 'var(--command-soft)' : 'var(--bg-card)',
        border: `1px solid ${checked ? 'var(--command)' : 'var(--text-muted)'}`,
        borderRadius: 4,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {checked && <span style={{ color: 'var(--command)', fontSize: 11, fontWeight: 700, lineHeight: 1 }}>✓</span>}
      </div>
      {label}
    </label>
  )
}

function getSsStandard(sex: 'M' | 'F' | undefined, kgWeight?: number, timeS?: number, sets?: number, repsPerSet?: number, tguPerSide?: number): 'Sinister' | 'Simple' | null {
  if (!kgWeight || !timeS || sets !== 10 || repsPerSet !== 10 || tguPerSide !== 5) return null
  if (timeS > 600) return null
  const simpleKg = sex === 'F' ? 24 : 32
  const sinisterKg = sex === 'F' ? 32 : 48
  if (kgWeight >= sinisterKg) return 'Sinister'
  if (kgWeight >= simpleKg) return 'Simple'
  return null
}

// ─── section nav ─────────────────────────────────────────────────────────────

const SECTIONS: { id: Section; label: string }[] = [
  { id: 'sfg1', label: 'Test SFG1' },
  { id: 'sfg2', label: 'Test SFG2' },
  { id: 'ss',   label: 'Simple & Sinister' },
  { id: 'etk',  label: 'ETK' },
  { id: 'pm',   label: 'Program Minimum' },
]

// ─── form initial states ─────────────────────────────────────────────────────

const emptySfg1 = () => ({
  date: today(), kb_weight_kg: undefined as number | undefined,
  body_weight_kg: undefined as number | undefined,
  snatch_reps: undefined as number | undefined, snatch_time_str: '',
  tgu_pass: undefined as number | undefined, press_pass: undefined as number | undefined,
  deadlift_pass: undefined as number | undefined, notes: '',
})

const emptySfg2 = () => ({
  date: today(), kb_weight_kg: undefined as number | undefined,
  double_kb_weight_kg: undefined as number | undefined,
  body_weight_kg: undefined as number | undefined,
  snatch_pass: undefined as number | undefined, tgu_pass: undefined as number | undefined,
  press_pass: undefined as number | undefined, double_press_pass: undefined as number | undefined,
  double_front_squat_pass: undefined as number | undefined,
  pistol_squat_pass: undefined as number | undefined,
  double_cj_pass: undefined as number | undefined, notes: '',
})

const emptySs = () => ({
  date: today(), kb_weight_kg: undefined as number | undefined,
  swings_sets: undefined as number | undefined,
  swings_reps_per_set: undefined as number | undefined,
  tgu_reps_per_side: undefined as number | undefined,
  time_total_str: '', notes: '',
})

const emptyEtk = () => ({
  date: today(), kb_weight_kg: undefined as number | undefined,
  ladder_rungs: undefined as number | undefined, ladder_sets: undefined as number | undefined,
  pullup_sets: undefined as number | undefined, pullup_reps: undefined as number | undefined,
  swing_sets: undefined as number | undefined, swing_reps_per_set: undefined as number | undefined,
  notes: '',
})

const emptyPm = () => ({
  date: today(), kb_weight_kg: undefined as number | undefined,
  swing_sets: undefined as number | undefined,
  swing_reps_per_set: undefined as number | undefined,
  tgu_reps_per_side: undefined as number | undefined, notes: '',
})

// ─── history columns ─────────────────────────────────────────────────────────

const SFG1_COLS: Column<StrongfirstTestSfg1>[] = [
  { key: 'kb_weight_kg', label: 'KB (kg)',    format: v => v ? `${plain(v)} kg` : '—' },
  { key: 'snatch_reps',  label: 'Snatch rep', format: v => v != null ? String(v) : '—' },
  { key: 'snatch_time_s',label: 'Snatch t.',  format: v => v ? formatTime(v as number) : '—' },
  { key: 'snatch_pass',  label: 'Snatch',     format: v => <PassBadge pass={v as number} /> },
  { key: 'overall_pass', label: 'Risultato',  format: v => <PassBadge pass={v as number} /> },
]

const SFG2_COLS: Column<StrongfirstTestSfg2>[] = [
  { key: 'kb_weight_kg',    label: 'KB (kg)', format: v => v ? `${plain(v)} kg` : '—' },
  { key: 'snatch_pass',     label: 'Snatch',  format: v => <PassBadge pass={v as number} /> },
  { key: 'press_pass',      label: 'Press',   format: v => <PassBadge pass={v as number} /> },
  { key: 'double_cj_pass',  label: 'C&J 2x',  format: v => <PassBadge pass={v as number} /> },
  { key: 'overall_pass',    label: 'Risultato', format: v => <PassBadge pass={v as number} /> },
]

const SS_COLS: Column<StrongfirstSs>[] = [
  { key: 'kb_weight_kg',      label: 'KB (kg)',    format: v => v ? `${plain(v)} kg` : '—' },
  { key: 'swings_sets',       label: 'Swing sets', format: v => v != null ? String(v) : '—' },
  { key: 'tgu_reps_per_side', label: 'TGU/lato',   format: v => v != null ? String(v) : '—' },
  { key: 'time_total_s',      label: 'Tempo tot.',  format: v => v ? formatTime(v as number) : '—' },
]

const ETK_COLS: Column<StrongfirstEtk>[] = [
  { key: 'kb_weight_kg',     label: 'KB (kg)',     format: v => v ? `${plain(v)} kg` : '—' },
  { key: 'ladder_rungs',     label: 'Rungs',       format: v => v != null ? String(v) : '—' },
  { key: 'ladder_sets',      label: 'Sets',        format: v => v != null ? String(v) : '—' },
  { key: 'pullup_reps',      label: 'Pullup reps', format: v => v != null ? String(v) : '—' },
]

const PM_COLS: Column<StrongfirstPm>[] = [
  { key: 'kb_weight_kg',      label: 'KB (kg)',    format: v => v ? `${plain(v)} kg` : '—' },
  { key: 'swing_sets',        label: 'Swing sets', format: v => v != null ? String(v) : '—' },
  { key: 'swing_reps_per_set',label: 'Reps/set',   format: v => v != null ? String(v) : '—' },
  { key: 'tgu_reps_per_side', label: 'TGU/lato',   format: v => v != null ? String(v) : '—' },
]

// ─── main component ──────────────────────────────────────────────────────────

export default function StrongFirstPage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)

  const [section, setSection] = useState<Section>('sfg1')
  const [view, setView] = useState<View>('insert')
  const [athlete, setAthlete] = useState<Athlete | null>(null)

  const sfg1 = useMeasurements(api.strongfirstTestSfg1, athleteId)
  const sfg2 = useMeasurements(api.strongfirstTestSfg2, athleteId)
  const ss = useMeasurements(api.strongfirstSs, athleteId)
  const etk = useMeasurements(api.strongfirstEtk, athleteId)
  const pm = useMeasurements(api.strongfirstPm, athleteId)

  const [sfg1Form, setSfg1Form] = useState(emptySfg1)
  const [sfg2Form, setSfg2Form] = useState(emptySfg2)
  const [ssForm,   setSsForm]   = useState(emptySs)
  const [etkForm,  setEtkForm]  = useState(emptyEtk)
  const [pmForm,   setPmForm]   = useState(emptyPm)

  const [sfg1EditId, setSfg1EditId] = useState<number | null>(null)
  const [sfg2EditId, setSfg2EditId] = useState<number | null>(null)
  const [ssEditId,   setSsEditId]   = useState<number | null>(null)
  const [etkEditId,  setEtkEditId]  = useState<number | null>(null)
  const [pmEditId,   setPmEditId]   = useState<number | null>(null)

  const all = { sfg1, sfg2, ss, etk, pm }
  const { error, saving } = all[section]

  useEffect(() => {
    api.athletes.get(athleteId).then(setAthlete, () => setAthlete(null)) // serve solo per gli standard di carico
  }, [athleteId])

  const setNum = <T extends object>(setter: React.Dispatch<React.SetStateAction<T>>, k: keyof T) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setter(f => ({ ...f, [k]: e.target.value === '' ? undefined : Number(e.target.value) }))

  const setStr = <T extends object>(setter: React.Dispatch<React.SetStateAction<T>>, k: keyof T) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setter(f => ({ ...f, [k]: e.target.value }))

  // ── SFG1 ──

  async function saveSfg1() {
    if (!await sfg1.save(() => ({
      date: sfg1Form.date,
      kb_weight_kg:   sfg1Form.kb_weight_kg,
      body_weight_kg: sfg1Form.body_weight_kg,
      snatch_reps:    sfg1Form.snatch_reps,
      snatch_time_s:  readTime('Tempo snatch', sfg1Form.snatch_time_str),
      tgu_pass:       sfg1Form.tgu_pass,
      press_pass:     sfg1Form.press_pass,
      deadlift_pass:  sfg1Form.deadlift_pass,
      notes: sfg1Form.notes || undefined,
    }), sfg1EditId)) return
    setSfg1EditId(null)
    setSfg1Form(emptySfg1())
    setView('history')
  }

  function startEditSfg1(m: StrongfirstTestSfg1) {
    setSfg1Form({
      date: m.date,
      kb_weight_kg:   m.kb_weight_kg   ?? undefined,
      body_weight_kg: m.body_weight_kg ?? undefined,
      snatch_reps:    m.snatch_reps    ?? undefined,
      snatch_time_str: formatTime(m.snatch_time_s),
      tgu_pass:       m.tgu_pass       ?? undefined,
      press_pass:     m.press_pass     ?? undefined,
      deadlift_pass:  m.deadlift_pass  ?? undefined,
      notes: m.notes ?? '',
    })
    setSfg1EditId(m.id)
    setView('insert')
  }

  // ── SFG2 ──

  async function saveSfg2() {
    if (!await sfg2.save(() => ({
      date: sfg2Form.date,
      kb_weight_kg:            sfg2Form.kb_weight_kg,
      double_kb_weight_kg:     sfg2Form.double_kb_weight_kg,
      body_weight_kg:          sfg2Form.body_weight_kg,
      snatch_pass:             sfg2Form.snatch_pass,
      tgu_pass:                sfg2Form.tgu_pass,
      press_pass:              sfg2Form.press_pass,
      double_press_pass:       sfg2Form.double_press_pass,
      double_front_squat_pass: sfg2Form.double_front_squat_pass,
      pistol_squat_pass:       sfg2Form.pistol_squat_pass,
      double_cj_pass:          sfg2Form.double_cj_pass,
      notes: sfg2Form.notes || undefined,
    }), sfg2EditId)) return
    setSfg2EditId(null)
    setSfg2Form(emptySfg2())
    setView('history')
  }

  function startEditSfg2(m: StrongfirstTestSfg2) {
    setSfg2Form({
      date: m.date,
      kb_weight_kg:            m.kb_weight_kg            ?? undefined,
      double_kb_weight_kg:     m.double_kb_weight_kg     ?? undefined,
      body_weight_kg:          m.body_weight_kg           ?? undefined,
      snatch_pass:             m.snatch_pass             ?? undefined,
      tgu_pass:                m.tgu_pass                ?? undefined,
      press_pass:              m.press_pass              ?? undefined,
      double_press_pass:       m.double_press_pass       ?? undefined,
      double_front_squat_pass: m.double_front_squat_pass ?? undefined,
      pistol_squat_pass:       m.pistol_squat_pass       ?? undefined,
      double_cj_pass:          m.double_cj_pass          ?? undefined,
      notes: m.notes ?? '',
    })
    setSfg2EditId(m.id)
    setView('insert')
  }

  // ── S&S ──

  async function saveSs() {
    if (!await ss.save(() => ({
      date: ssForm.date,
      kb_weight_kg:      ssForm.kb_weight_kg,
      swings_sets:       ssForm.swings_sets,
      swings_reps_per_set: ssForm.swings_reps_per_set,
      tgu_reps_per_side: ssForm.tgu_reps_per_side,
      time_total_s:      readTime('Tempo totale', ssForm.time_total_str),
      notes: ssForm.notes || undefined,
    }), ssEditId)) return
    setSsEditId(null)
    setSsForm(emptySs())
    setView('history')
  }

  function startEditSs(m: StrongfirstSs) {
    setSsForm({
      date: m.date,
      kb_weight_kg:        m.kb_weight_kg        ?? undefined,
      swings_sets:         m.swings_sets         ?? undefined,
      swings_reps_per_set: m.swings_reps_per_set ?? undefined,
      tgu_reps_per_side:   m.tgu_reps_per_side   ?? undefined,
      time_total_str: formatTime(m.time_total_s),
      notes: m.notes ?? '',
    })
    setSsEditId(m.id)
    setView('insert')
  }

  // ── ETK ──

  async function saveEtk() {
    if (!await etk.save(() => ({
      date: etkForm.date,
      kb_weight_kg:    etkForm.kb_weight_kg,
      ladder_rungs:    etkForm.ladder_rungs,
      ladder_sets:     etkForm.ladder_sets,
      pullup_sets:     etkForm.pullup_sets,
      pullup_reps:     etkForm.pullup_reps,
      swing_sets:      etkForm.swing_sets,
      swing_reps_per_set: etkForm.swing_reps_per_set,
      notes: etkForm.notes || undefined,
    }), etkEditId)) return
    setEtkEditId(null)
    setEtkForm(emptyEtk())
    setView('history')
  }

  function startEditEtk(m: StrongfirstEtk) {
    setEtkForm({
      date: m.date,
      kb_weight_kg:       m.kb_weight_kg       ?? undefined,
      ladder_rungs:       m.ladder_rungs       ?? undefined,
      ladder_sets:        m.ladder_sets        ?? undefined,
      pullup_sets:        m.pullup_sets        ?? undefined,
      pullup_reps:        m.pullup_reps        ?? undefined,
      swing_sets:         m.swing_sets         ?? undefined,
      swing_reps_per_set: m.swing_reps_per_set ?? undefined,
      notes: m.notes ?? '',
    })
    setEtkEditId(m.id)
    setView('insert')
  }

  // ── PM ──

  async function savePm() {
    if (!await pm.save(() => ({
      date: pmForm.date,
      kb_weight_kg:      pmForm.kb_weight_kg,
      swing_sets:        pmForm.swing_sets,
      swing_reps_per_set: pmForm.swing_reps_per_set,
      tgu_reps_per_side: pmForm.tgu_reps_per_side,
      notes: pmForm.notes || undefined,
    }), pmEditId)) return
    setPmEditId(null)
    setPmForm(emptyPm())
    setView('history')
  }

  function startEditPm(m: StrongfirstPm) {
    setPmForm({
      date: m.date,
      kb_weight_kg:       m.kb_weight_kg       ?? undefined,
      swing_sets:         m.swing_sets         ?? undefined,
      swing_reps_per_set: m.swing_reps_per_set ?? undefined,
      tgu_reps_per_side:  m.tgu_reps_per_side  ?? undefined,
      notes: m.notes ?? '',
    })
    setPmEditId(m.id)
    setView('insert')
  }

  // ── render ──

  const ssStandard = getSsStandard(
    athlete?.sex,
    ssForm.kb_weight_kg,
    parseTime(ssForm.time_total_str) ?? undefined,
    ssForm.swings_sets,
    ssForm.swings_reps_per_set,
    ssForm.tgu_reps_per_side,
  )

  return (
    <div>
      {/* section nav */}
      <div className="tabs">
        {SECTIONS.map(t => (
          <button key={t.id} aria-current={section === t.id ? 'page' : undefined} onClick={() => { setSection(t.id); setView('insert') }}>{t.label}</button>
        ))}
      </div>

      <SubTabs active={view} onChange={setView} />

      {/* ── SFG1 ── */}
      {section === 'sfg1' && view === 'insert' && (
        <div>
          {sfg1EditId && (
            <div style={{ marginBottom: 12, fontSize: '0.82rem', color: 'var(--command)' }}>
              Modifica test del {new Date(sfg1Form.date).toLocaleDateString('it-IT')}
            </div>
          )}
          <div className="form-section">
            <div className="form-section-title">Dati base</div>
            <div className="form-grid">
              <label className="field-group"><span className="field-label">Data</span><input type="date" value={sfg1Form.date} onChange={setStr(setSfg1Form, 'date')} /></label>
              <label className="field-group"><span className="field-label">Peso KB (kg)</span><input type="number" step="0.5" value={sfg1Form.kb_weight_kg ?? ''} onChange={setNum(setSfg1Form, 'kb_weight_kg')} /></label>
              <label className="field-group"><span className="field-label">Peso atleta (kg)</span><input type="number" step="0.1" value={sfg1Form.body_weight_kg ?? ''} onChange={setNum(setSfg1Form, 'body_weight_kg')} /></label>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Snatch test (100 reps / 5 min)</div>
            <div className="form-grid">
              <label className="field-group"><span className="field-label">Ripetizioni snatch</span><input type="number" value={sfg1Form.snatch_reps ?? ''} onChange={setNum(setSfg1Form, 'snatch_reps')} /></label>
              <label className="field-group">
                <span className="field-label">Tempo (mm:ss)</span>
                <input type="text" placeholder="mm:ss" value={sfg1Form.snatch_time_str} onChange={setStr(setSfg1Form, 'snatch_time_str')} style={{ fontVariantNumeric: 'tabular-nums' }} />
              </label>
            </div>
            {sfg1Form.snatch_reps != null && sfg1Form.snatch_time_str && (() => {
              const t = parseTime(sfg1Form.snatch_time_str)
              const pass = sfg1Form.snatch_reps >= 100 && t != null && t <= 300
              return (
                <div style={{ marginTop: 8, fontSize: '0.82rem' }}>
                  Snatch test: <PassBadge pass={pass ? 1 : 0} />
                  {!pass && <span style={{ color: 'var(--text-muted)', marginLeft: 8 }}>
                    (richiesto ≥100 reps in ≤5:00)
                  </span>}
                </div>
              )
            })()}
          </div>
          <div className="form-section">
            <div className="form-section-title">Prove tecniche</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
              <CheckField label="TGU" value={sfg1Form.tgu_pass} onChange={v => setSfg1Form(f => ({ ...f, tgu_pass: v }))} />
              <CheckField label="Military Press" value={sfg1Form.press_pass} onChange={v => setSfg1Form(f => ({ ...f, press_pass: v }))} />
              <CheckField label="Deadlift" value={sfg1Form.deadlift_pass} onChange={v => setSfg1Form(f => ({ ...f, deadlift_pass: v }))} />
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Note</div>
            <textarea rows={2} value={sfg1Form.notes} onChange={e => setSfg1Form(f => ({ ...f, notes: e.target.value }))} style={{ width: '100%', resize: 'vertical' }} />
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn btn-primary" onClick={saveSfg1} disabled={saving}>
              <Save size={14} /> {saving ? 'Salvataggio...' : sfg1EditId ? 'Aggiorna' : 'Salva'}
            </button>
            {sfg1EditId && (
              <button className="btn btn-ghost" onClick={() => { setSfg1EditId(null); setSfg1Form(emptySfg1()); all[section].clearError() }}>Annulla</button>
            )}
          </div>
        </div>
      )}

      {section === 'sfg1' && view === 'history' && (
        <MeasurementHistory measurements={sfg1.measurements} columns={SFG1_COLS} onEdit={startEditSfg1} onDelete={sfg1.remove} />
      )}

      {section === 'sfg1' && view === 'charts' && (
        <TrendGrid measurements={sfg1.measurements} metrics={[
          { label: 'Kettlebell', unit: 'kg', value: m => m.kb_weight_kg },
          { label: 'Ripetizioni di snatch', value: m => m.snatch_reps },
        ]} />
      )}

      {/* ── SFG2 ── */}
      {section === 'sfg2' && view === 'insert' && (
        <div>
          {sfg2EditId && (
            <div style={{ marginBottom: 12, fontSize: '0.82rem', color: 'var(--command)' }}>
              Modifica test del {new Date(sfg2Form.date).toLocaleDateString('it-IT')}
            </div>
          )}
          <div className="form-section">
            <div className="form-section-title">Dati base</div>
            <div className="form-grid">
              <label className="field-group"><span className="field-label">Data</span><input type="date" value={sfg2Form.date} onChange={setStr(setSfg2Form, 'date')} /></label>
              <label className="field-group"><span className="field-label">Peso KB (kg)</span><input type="number" step="0.5" value={sfg2Form.kb_weight_kg ?? ''} onChange={setNum(setSfg2Form, 'kb_weight_kg')} /></label>
              <label className="field-group"><span className="field-label">Peso KB doppio (kg)</span><input type="number" step="0.5" value={sfg2Form.double_kb_weight_kg ?? ''} onChange={setNum(setSfg2Form, 'double_kb_weight_kg')} /></label>
              <label className="field-group"><span className="field-label">Peso atleta (kg)</span><input type="number" step="0.1" value={sfg2Form.body_weight_kg ?? ''} onChange={setNum(setSfg2Form, 'body_weight_kg')} /></label>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Prove (spunta se superate)</div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16 }}>
              <CheckField label="Snatch (100 reps / 5 min)"      value={sfg2Form.snatch_pass}             onChange={v => setSfg2Form(f => ({ ...f, snatch_pass: v }))} />
              <CheckField label="Turkish Get-Up"                 value={sfg2Form.tgu_pass}                onChange={v => setSfg2Form(f => ({ ...f, tgu_pass: v }))} />
              <CheckField label="Military Press"                 value={sfg2Form.press_pass}              onChange={v => setSfg2Form(f => ({ ...f, press_pass: v }))} />
              <CheckField label="Double Press"                   value={sfg2Form.double_press_pass}       onChange={v => setSfg2Form(f => ({ ...f, double_press_pass: v }))} />
              <CheckField label="Double Front Squat"             value={sfg2Form.double_front_squat_pass} onChange={v => setSfg2Form(f => ({ ...f, double_front_squat_pass: v }))} />
              <CheckField label="Pistol Squat"                   value={sfg2Form.pistol_squat_pass}       onChange={v => setSfg2Form(f => ({ ...f, pistol_squat_pass: v }))} />
              <CheckField label="Double Clean & Jerk"            value={sfg2Form.double_cj_pass}          onChange={v => setSfg2Form(f => ({ ...f, double_cj_pass: v }))} />
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Note</div>
            <textarea rows={2} value={sfg2Form.notes} onChange={e => setSfg2Form(f => ({ ...f, notes: e.target.value }))} style={{ width: '100%', resize: 'vertical' }} />
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn btn-primary" onClick={saveSfg2} disabled={saving}>
              <Save size={14} /> {saving ? 'Salvataggio...' : sfg2EditId ? 'Aggiorna' : 'Salva'}
            </button>
            {sfg2EditId && (
              <button className="btn btn-ghost" onClick={() => { setSfg2EditId(null); setSfg2Form(emptySfg2()); all[section].clearError() }}>Annulla</button>
            )}
          </div>
        </div>
      )}

      {section === 'sfg2' && view === 'history' && (
        <MeasurementHistory measurements={sfg2.measurements} columns={SFG2_COLS} onEdit={startEditSfg2} onDelete={sfg2.remove} />
      )}

      {section === 'sfg2' && view === 'charts' && (
        <TrendGrid measurements={sfg2.measurements} metrics={[
          { label: 'Prove superate su 7', value: m =>
            [m.snatch_pass, m.tgu_pass, m.press_pass, m.double_press_pass, m.double_front_squat_pass, m.pistol_squat_pass, m.double_cj_pass]
              .filter(v => v === 1).length },
        ]} />
      )}

      {/* ── S&S ── */}
      {section === 'ss' && view === 'insert' && (
        <div>
          {ssEditId && (
            <div style={{ marginBottom: 12, fontSize: '0.82rem', color: 'var(--command)' }}>
              Modifica sessione del {new Date(ssForm.date).toLocaleDateString('it-IT')}
            </div>
          )}
          <div className="form-section">
            <div className="form-section-title">Dati sessione</div>
            <div className="form-grid">
              <label className="field-group"><span className="field-label">Data</span><input type="date" value={ssForm.date} onChange={setStr(setSsForm, 'date')} /></label>
              <label className="field-group"><span className="field-label">Peso KB (kg)</span><input type="number" step="0.5" value={ssForm.kb_weight_kg ?? ''} onChange={setNum(setSsForm, 'kb_weight_kg')} /></label>
              <label className="field-group"><span className="field-label">Swing sets</span><input type="number" value={ssForm.swings_sets ?? ''} onChange={setNum(setSsForm, 'swings_sets')} /></label>
              <label className="field-group"><span className="field-label">Reps per set</span><input type="number" value={ssForm.swings_reps_per_set ?? ''} onChange={setNum(setSsForm, 'swings_reps_per_set')} /></label>
              <label className="field-group"><span className="field-label">TGU per lato</span><input type="number" value={ssForm.tgu_reps_per_side ?? ''} onChange={setNum(setSsForm, 'tgu_reps_per_side')} /></label>
              <label className="field-group">
                <span className="field-label">Tempo totale (mm:ss)</span>
                <input type="text" placeholder="mm:ss" value={ssForm.time_total_str} onChange={setStr(setSsForm, 'time_total_str')} style={{ fontVariantNumeric: 'tabular-nums' }} />
              </label>
            </div>
          </div>
          {ssStandard && (
            <div style={{
              padding: '10px 16px', borderRadius: 'var(--radius-md)', marginBottom: 12,
              background: 'var(--bg-card)', border: '1px solid var(--border)',
              fontSize: '0.9rem', fontWeight: 700,
            }}>
              ✓ Standard raggiunto: {ssStandard}
            </div>
          )}
          <div className="form-section">
            <div className="form-section-title">Note</div>
            <textarea rows={2} value={ssForm.notes} onChange={e => setSsForm(f => ({ ...f, notes: e.target.value }))} style={{ width: '100%', resize: 'vertical' }} />
          </div>
          <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', marginBottom: 16 }}>
            Standard Simple: {athlete?.sex === 'F' ? '24' : '32'} kg · Standard Sinister: {athlete?.sex === 'F' ? '32' : '48'} kg · Tempo ≤10:00 · 10×10 swing + 5 TGU/lato
          </div>
          <div style={{ display: 'flex', gap: 10 }}>
            <button className="btn btn-primary" onClick={saveSs} disabled={saving}>
              <Save size={14} /> {saving ? 'Salvataggio...' : ssEditId ? 'Aggiorna' : 'Salva'}
            </button>
            {ssEditId && (
              <button className="btn btn-ghost" onClick={() => { setSsEditId(null); setSsForm(emptySs()); all[section].clearError() }}>Annulla</button>
            )}
          </div>
        </div>
      )}

      {section === 'ss' && view === 'history' && (
        <MeasurementHistory measurements={ss.measurements} columns={SS_COLS} onEdit={startEditSs} onDelete={ss.remove} />
      )}

      {section === 'ss' && view === 'charts' && (
        <TrendGrid measurements={ss.measurements} metrics={[
          { label: 'Kettlebell', unit: 'kg', value: m => m.kb_weight_kg },
          { label: 'Tempo totale', value: m => m.time_total_s, format: formatTime },
        ]} />
      )}

      {/* ── ETK ── */}
      {section === 'etk' && view === 'insert' && (
        <div>
          {etkEditId && (
            <div style={{ marginBottom: 12, fontSize: '0.82rem', color: 'var(--command)' }}>
              Modifica sessione del {new Date(etkForm.date).toLocaleDateString('it-IT')}
            </div>
          )}
          <div className="form-section">
            <div className="form-section-title">Dati sessione</div>
            <div className="form-grid">
              <label className="field-group"><span className="field-label">Data</span><input type="date" value={etkForm.date} onChange={setStr(setEtkForm, 'date')} /></label>
              <label className="field-group"><span className="field-label">Peso KB (kg)</span><input type="number" step="0.5" value={etkForm.kb_weight_kg ?? ''} onChange={setNum(setEtkForm, 'kb_weight_kg')} /></label>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Press ladder</div>
            <div className="form-grid">
              <label className="field-group"><span className="field-label">Rungs (scalini)</span><input type="number" value={etkForm.ladder_rungs ?? ''} onChange={setNum(setEtkForm, 'ladder_rungs')} /></label>
              <label className="field-group"><span className="field-label">Sets (scale)</span><input type="number" value={etkForm.ladder_sets ?? ''} onChange={setNum(setEtkForm, 'ladder_sets')} /></label>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Pull-up</div>
            <div className="form-grid">
              <label className="field-group"><span className="field-label">Sets</span><input type="number" value={etkForm.pullup_sets ?? ''} onChange={setNum(setEtkForm, 'pullup_sets')} /></label>
              <label className="field-group"><span className="field-label">Reps</span><input type="number" value={etkForm.pullup_reps ?? ''} onChange={setNum(setEtkForm, 'pullup_reps')} /></label>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Swing</div>
            <div className="form-grid">
              <label className="field-group"><span className="field-label">Sets</span><input type="number" value={etkForm.swing_sets ?? ''} onChange={setNum(setEtkForm, 'swing_sets')} /></label>
              <label className="field-group"><span className="field-label">Reps per set</span><input type="number" value={etkForm.swing_reps_per_set ?? ''} onChange={setNum(setEtkForm, 'swing_reps_per_set')} /></label>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Note</div>
            <textarea rows={2} value={etkForm.notes} onChange={e => setEtkForm(f => ({ ...f, notes: e.target.value }))} style={{ width: '100%', resize: 'vertical' }} />
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn btn-primary" onClick={saveEtk} disabled={saving}>
              <Save size={14} /> {saving ? 'Salvataggio...' : etkEditId ? 'Aggiorna' : 'Salva'}
            </button>
            {etkEditId && (
              <button className="btn btn-ghost" onClick={() => { setEtkEditId(null); setEtkForm(emptyEtk()); all[section].clearError() }}>Annulla</button>
            )}
          </div>
        </div>
      )}

      {section === 'etk' && view === 'history' && (
        <MeasurementHistory measurements={etk.measurements} columns={ETK_COLS} onEdit={startEditEtk} onDelete={etk.remove} />
      )}

      {section === 'etk' && view === 'charts' && (
        <TrendGrid measurements={etk.measurements} metrics={[
          { label: 'Kettlebell', unit: 'kg', value: m => m.kb_weight_kg },
          { label: 'Gradini della scala', value: m => m.ladder_rungs },
        ]} />
      )}

      {/* ── PM ── */}
      {section === 'pm' && view === 'insert' && (
        <div>
          {pmEditId && (
            <div style={{ marginBottom: 12, fontSize: '0.82rem', color: 'var(--command)' }}>
              Modifica sessione del {new Date(pmForm.date).toLocaleDateString('it-IT')}
            </div>
          )}
          <div className="form-section">
            <div className="form-section-title">Dati sessione</div>
            <div className="form-grid">
              <label className="field-group"><span className="field-label">Data</span><input type="date" value={pmForm.date} onChange={setStr(setPmForm, 'date')} /></label>
              <label className="field-group"><span className="field-label">Peso KB (kg)</span><input type="number" step="0.5" value={pmForm.kb_weight_kg ?? ''} onChange={setNum(setPmForm, 'kb_weight_kg')} /></label>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Swing</div>
            <div className="form-grid">
              <label className="field-group"><span className="field-label">Sets</span><input type="number" value={pmForm.swing_sets ?? ''} onChange={setNum(setPmForm, 'swing_sets')} /></label>
              <label className="field-group"><span className="field-label">Reps per set</span><input type="number" value={pmForm.swing_reps_per_set ?? ''} onChange={setNum(setPmForm, 'swing_reps_per_set')} /></label>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Turkish Get-Up</div>
            <div className="form-grid">
              <label className="field-group"><span className="field-label">Reps per lato</span><input type="number" value={pmForm.tgu_reps_per_side ?? ''} onChange={setNum(setPmForm, 'tgu_reps_per_side')} /></label>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Note</div>
            <textarea rows={2} value={pmForm.notes} onChange={e => setPmForm(f => ({ ...f, notes: e.target.value }))} style={{ width: '100%', resize: 'vertical' }} />
          </div>
          <div style={{ display: 'flex', gap: 10, marginTop: 20 }}>
            <button className="btn btn-primary" onClick={savePm} disabled={saving}>
              <Save size={14} /> {saving ? 'Salvataggio...' : pmEditId ? 'Aggiorna' : 'Salva'}
            </button>
            {pmEditId && (
              <button className="btn btn-ghost" onClick={() => { setPmEditId(null); setPmForm(emptyPm()); all[section].clearError() }}>Annulla</button>
            )}
          </div>
        </div>
      )}

      {section === 'pm' && view === 'history' && (
        <MeasurementHistory measurements={pm.measurements} columns={PM_COLS} onEdit={startEditPm} onDelete={pm.remove} />
      )}

      {section === 'pm' && view === 'charts' && (
        <TrendGrid measurements={pm.measurements} metrics={[
          { label: 'Kettlebell', unit: 'kg', value: m => m.kb_weight_kg },
          { label: 'Serie di swing', value: m => m.swing_sets },
        ]} />
      )}
      <ErrorNote error={error} />
    </div>
  )
}
