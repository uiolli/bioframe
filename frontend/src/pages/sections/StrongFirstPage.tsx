import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { Save } from 'lucide-react'
import { Line } from 'react-chartjs-2'
import { api } from '../../api/client'
import SubTabs from '../../components/SubTabs'
import MeasurementHistory, { type Column } from '../../components/MeasurementHistory'
import TrendChart from '../../components/TrendChart'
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

function PassBadge({ pass }: { pass?: number | null }) {
  if (pass == null) return <span style={{ color: 'var(--text-muted)' }}>—</span>
  return (
    <span style={{
      padding: '2px 8px', borderRadius: 10, fontSize: '0.7rem', fontWeight: 700,
      background: pass === 1 ? 'rgba(80,200,96,0.15)' : 'rgba(224,82,82,0.15)',
      color: pass === 1 ? '#50c860' : '#e05252',
    }}>
      {pass === 1 ? 'PASS' : 'FAIL'}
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
      border: `1px solid ${checked ? '#4a8fdd' : 'var(--border)'}`,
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
        style={{ display: 'none' }}
      />
      <div style={{
        width: 16, height: 16, flexShrink: 0,
        background: checked ? 'rgba(74,143,221,0.2)' : 'var(--bg-card)',
        border: `1px solid ${checked ? '#4a8fdd' : 'var(--text-muted)'}`,
        borderRadius: 4,
        display: 'flex', alignItems: 'center', justifyContent: 'center',
      }}>
        {checked && <span style={{ color: '#4a8fdd', fontSize: 11, fontWeight: 700, lineHeight: 1 }}>✓</span>}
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

// ─── dual-axis chart ─────────────────────────────────────────────────────────

interface DualSide {
  label: string
  data: (number | null)[]
  color: string
  tickFmt?: (v: number) => string
}

function DualAxisChart({ dates, left, right }: { dates: string[]; left: DualSide; right: DualSide }) {
  if (dates.length < 2) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
        Inserisci almeno 2 misurazioni per visualizzare il grafico
      </div>
    )
  }

  const labels = dates.map(d => new Date(d).toLocaleDateString('it-IT', { day: '2-digit', month: 'short' }))

  const chartData = {
    labels,
    datasets: [
      {
        label: left.label,
        data: left.data,
        borderColor: left.color,
        backgroundColor: left.color + '22',
        pointBackgroundColor: left.color,
        tension: 0.3, pointRadius: 4, yAxisID: 'y', spanGaps: false,
      },
      {
        label: right.label,
        data: right.data,
        borderColor: right.color,
        backgroundColor: right.color + '22',
        pointBackgroundColor: right.color,
        tension: 0.3, pointRadius: 4, yAxisID: 'y1', spanGaps: false,
      },
    ],
  }

  const options: any = {
    responsive: true,
    interaction: { mode: 'index', intersect: false },
    plugins: {
      legend: { labels: { color: '#9090a8', font: { size: 11 } } },
      tooltip: {
        callbacks: {
          label: (ctx: any) => {
            const fmt = ctx.datasetIndex === 0 ? left.tickFmt : right.tickFmt
            const v = ctx.parsed.y
            return ` ${ctx.dataset.label}: ${fmt ? fmt(v) : v}`
          },
        },
      },
    },
    scales: {
      x: { ticks: { color: '#5a5a72', font: { size: 10 } }, grid: { color: '#2a2a35' } },
      y: {
        type: 'linear', position: 'left',
        ticks: {
          color: left.color, font: { size: 10 },
          ...(left.tickFmt ? { callback: (v: number) => left.tickFmt!(v) } : {}),
        },
        grid: { color: '#2a2a35' },
        title: { display: true, text: left.label, color: left.color, font: { size: 10 } },
      },
      y1: {
        type: 'linear', position: 'right',
        ticks: {
          color: right.color, font: { size: 10 },
          ...(right.tickFmt ? { callback: (v: number) => right.tickFmt!(v) } : {}),
        },
        grid: { drawOnChartArea: false },
        title: { display: true, text: right.label, color: right.color, font: { size: 10 } },
      },
    },
  }

  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 16 }}>
      <Line data={chartData} options={options} />
    </div>
  )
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

const today = new Date().toISOString().split('T')[0]

const EMPTY_SFG1 = {
  date: today, kb_weight_kg: undefined as number | undefined,
  body_weight_kg: undefined as number | undefined,
  snatch_reps: undefined as number | undefined, snatch_time_str: '',
  tgu_pass: undefined as number | undefined, press_pass: undefined as number | undefined,
  deadlift_pass: undefined as number | undefined, notes: '',
}

const EMPTY_SFG2 = {
  date: today, kb_weight_kg: undefined as number | undefined,
  double_kb_weight_kg: undefined as number | undefined,
  body_weight_kg: undefined as number | undefined,
  snatch_pass: undefined as number | undefined, tgu_pass: undefined as number | undefined,
  press_pass: undefined as number | undefined, double_press_pass: undefined as number | undefined,
  double_front_squat_pass: undefined as number | undefined,
  pistol_squat_pass: undefined as number | undefined,
  double_cj_pass: undefined as number | undefined, notes: '',
}

const EMPTY_SS = {
  date: today, kb_weight_kg: undefined as number | undefined,
  swings_sets: undefined as number | undefined,
  swings_reps_per_set: undefined as number | undefined,
  tgu_reps_per_side: undefined as number | undefined,
  time_total_str: '', notes: '',
}

const EMPTY_ETK = {
  date: today, kb_weight_kg: undefined as number | undefined,
  ladder_rungs: undefined as number | undefined, ladder_sets: undefined as number | undefined,
  pullup_sets: undefined as number | undefined, pullup_reps: undefined as number | undefined,
  swing_sets: undefined as number | undefined, swing_reps_per_set: undefined as number | undefined,
  notes: '',
}

const EMPTY_PM = {
  date: today, kb_weight_kg: undefined as number | undefined,
  swing_sets: undefined as number | undefined,
  swing_reps_per_set: undefined as number | undefined,
  tgu_reps_per_side: undefined as number | undefined, notes: '',
}

// ─── history columns ─────────────────────────────────────────────────────────

const SFG1_COLS: Column<StrongfirstTestSfg1>[] = [
  { key: 'kb_weight_kg', label: 'KB (kg)',    format: v => v ? `${v} kg` : '—' },
  { key: 'snatch_reps',  label: 'Snatch rep', format: v => v != null ? String(v) : '—' },
  { key: 'snatch_time_s',label: 'Snatch t.',  format: v => v ? formatHMS(v as number) : '—' },
  { key: 'snatch_pass',  label: 'Snatch',     format: v => <PassBadge pass={v as number} /> },
  { key: 'overall_pass', label: 'Risultato',  format: v => <PassBadge pass={v as number} /> },
]

const SFG2_COLS: Column<StrongfirstTestSfg2>[] = [
  { key: 'kb_weight_kg',    label: 'KB (kg)', format: v => v ? `${v} kg` : '—' },
  { key: 'snatch_pass',     label: 'Snatch',  format: v => <PassBadge pass={v as number} /> },
  { key: 'press_pass',      label: 'Press',   format: v => <PassBadge pass={v as number} /> },
  { key: 'double_cj_pass',  label: 'C&J 2x',  format: v => <PassBadge pass={v as number} /> },
  { key: 'overall_pass',    label: 'Risultato', format: v => <PassBadge pass={v as number} /> },
]

const SS_COLS: Column<StrongfirstSs>[] = [
  { key: 'kb_weight_kg',      label: 'KB (kg)',    format: v => v ? `${v} kg` : '—' },
  { key: 'swings_sets',       label: 'Swing sets', format: v => v != null ? String(v) : '—' },
  { key: 'tgu_reps_per_side', label: 'TGU/lato',   format: v => v != null ? String(v) : '—' },
  { key: 'time_total_s',      label: 'Tempo tot.',  format: v => v ? formatHMS(v as number) : '—' },
]

const ETK_COLS: Column<StrongfirstEtk>[] = [
  { key: 'kb_weight_kg',     label: 'KB (kg)',     format: v => v ? `${v} kg` : '—' },
  { key: 'ladder_rungs',     label: 'Rungs',       format: v => v != null ? String(v) : '—' },
  { key: 'ladder_sets',      label: 'Sets',        format: v => v != null ? String(v) : '—' },
  { key: 'pullup_reps',      label: 'Pullup reps', format: v => v != null ? String(v) : '—' },
]

const PM_COLS: Column<StrongfirstPm>[] = [
  { key: 'kb_weight_kg',      label: 'KB (kg)',    format: v => v ? `${v} kg` : '—' },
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

  const [sfg1List, setSfg1List] = useState<StrongfirstTestSfg1[]>([])
  const [sfg2List, setSfg2List] = useState<StrongfirstTestSfg2[]>([])
  const [ssList,   setSsList]   = useState<StrongfirstSs[]>([])
  const [etkList,  setEtkList]  = useState<StrongfirstEtk[]>([])
  const [pmList,   setPmList]   = useState<StrongfirstPm[]>([])

  const [sfg1Form, setSfg1Form] = useState({ ...EMPTY_SFG1 })
  const [sfg2Form, setSfg2Form] = useState({ ...EMPTY_SFG2 })
  const [ssForm,   setSsForm]   = useState({ ...EMPTY_SS })
  const [etkForm,  setEtkForm]  = useState({ ...EMPTY_ETK })
  const [pmForm,   setPmForm]   = useState({ ...EMPTY_PM })

  const [sfg1EditId, setSfg1EditId] = useState<number | null>(null)
  const [sfg2EditId, setSfg2EditId] = useState<number | null>(null)
  const [ssEditId,   setSsEditId]   = useState<number | null>(null)
  const [etkEditId,  setEtkEditId]  = useState<number | null>(null)
  const [pmEditId,   setPmEditId]   = useState<number | null>(null)

  const [saving, setSaving] = useState(false)

  useEffect(() => {
    api.athletes.get(athleteId).then(setAthlete)
    api.strongfirstTestSfg1.list(athleteId).then(setSfg1List)
    api.strongfirstTestSfg2.list(athleteId).then(setSfg2List)
    api.strongfirstSs.list(athleteId).then(setSsList)
    api.strongfirstEtk.list(athleteId).then(setEtkList)
    api.strongfirstPm.list(athleteId).then(setPmList)
  }, [athleteId])

  const setNum = <T extends object>(setter: React.Dispatch<React.SetStateAction<T>>, k: keyof T) =>
    (e: React.ChangeEvent<HTMLInputElement>) =>
      setter(f => ({ ...f, [k]: e.target.value === '' ? undefined : Number(e.target.value) }))

  const setStr = <T extends object>(setter: React.Dispatch<React.SetStateAction<T>>, k: keyof T) =>
    (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
      setter(f => ({ ...f, [k]: e.target.value }))

  // ── SFG1 ──

  async function saveSfg1() {
    setSaving(true)
    try {
      const payload: NewStrongfirstTestSfg1 = {
        date: sfg1Form.date,
        kb_weight_kg:   sfg1Form.kb_weight_kg,
        body_weight_kg: sfg1Form.body_weight_kg,
        snatch_reps:    sfg1Form.snatch_reps,
        snatch_time_s:  parseHMS(sfg1Form.snatch_time_str),
        tgu_pass:       sfg1Form.tgu_pass,
        press_pass:     sfg1Form.press_pass,
        deadlift_pass:  sfg1Form.deadlift_pass,
        notes: sfg1Form.notes || undefined,
      }
      if (sfg1EditId) {
        const u = await api.strongfirstTestSfg1.update(athleteId, sfg1EditId, payload)
        setSfg1List(ms => ms.map(m => m.id === sfg1EditId ? u : m))
        setSfg1EditId(null)
      } else {
        const c = await api.strongfirstTestSfg1.create(athleteId, payload)
        setSfg1List(ms => [c, ...ms])
      }
      setSfg1Form({ ...EMPTY_SFG1 })
      setView('history')
    } finally { setSaving(false) }
  }

  function startEditSfg1(m: StrongfirstTestSfg1) {
    setSfg1Form({
      date: m.date,
      kb_weight_kg:   m.kb_weight_kg   ?? undefined,
      body_weight_kg: m.body_weight_kg ?? undefined,
      snatch_reps:    m.snatch_reps    ?? undefined,
      snatch_time_str: formatHMS(m.snatch_time_s),
      tgu_pass:       m.tgu_pass       ?? undefined,
      press_pass:     m.press_pass     ?? undefined,
      deadlift_pass:  m.deadlift_pass  ?? undefined,
      notes: m.notes ?? '',
    })
    setSfg1EditId(m.id)
    setView('insert')
  }

  async function deleteSfg1(mid: number) {
    await api.strongfirstTestSfg1.delete(athleteId, mid)
    setSfg1List(ms => ms.filter(m => m.id !== mid))
  }

  // ── SFG2 ──

  async function saveSfg2() {
    setSaving(true)
    try {
      const payload: NewStrongfirstTestSfg2 = {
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
      }
      if (sfg2EditId) {
        const u = await api.strongfirstTestSfg2.update(athleteId, sfg2EditId, payload)
        setSfg2List(ms => ms.map(m => m.id === sfg2EditId ? u : m))
        setSfg2EditId(null)
      } else {
        const c = await api.strongfirstTestSfg2.create(athleteId, payload)
        setSfg2List(ms => [c, ...ms])
      }
      setSfg2Form({ ...EMPTY_SFG2 })
      setView('history')
    } finally { setSaving(false) }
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

  async function deleteSfg2(mid: number) {
    await api.strongfirstTestSfg2.delete(athleteId, mid)
    setSfg2List(ms => ms.filter(m => m.id !== mid))
  }

  // ── S&S ──

  async function saveSs() {
    setSaving(true)
    try {
      const payload: NewStrongfirstSs = {
        date: ssForm.date,
        kb_weight_kg:      ssForm.kb_weight_kg,
        swings_sets:       ssForm.swings_sets,
        swings_reps_per_set: ssForm.swings_reps_per_set,
        tgu_reps_per_side: ssForm.tgu_reps_per_side,
        time_total_s:      parseHMS(ssForm.time_total_str),
        notes: ssForm.notes || undefined,
      }
      if (ssEditId) {
        const u = await api.strongfirstSs.update(athleteId, ssEditId, payload)
        setSsList(ms => ms.map(m => m.id === ssEditId ? u : m))
        setSsEditId(null)
      } else {
        const c = await api.strongfirstSs.create(athleteId, payload)
        setSsList(ms => [c, ...ms])
      }
      setSsForm({ ...EMPTY_SS })
      setView('history')
    } finally { setSaving(false) }
  }

  function startEditSs(m: StrongfirstSs) {
    setSsForm({
      date: m.date,
      kb_weight_kg:        m.kb_weight_kg        ?? undefined,
      swings_sets:         m.swings_sets         ?? undefined,
      swings_reps_per_set: m.swings_reps_per_set ?? undefined,
      tgu_reps_per_side:   m.tgu_reps_per_side   ?? undefined,
      time_total_str: formatHMS(m.time_total_s),
      notes: m.notes ?? '',
    })
    setSsEditId(m.id)
    setView('insert')
  }

  async function deleteSs(mid: number) {
    await api.strongfirstSs.delete(athleteId, mid)
    setSsList(ms => ms.filter(m => m.id !== mid))
  }

  // ── ETK ──

  async function saveEtk() {
    setSaving(true)
    try {
      const payload: NewStrongfirstEtk = {
        date: etkForm.date,
        kb_weight_kg:    etkForm.kb_weight_kg,
        ladder_rungs:    etkForm.ladder_rungs,
        ladder_sets:     etkForm.ladder_sets,
        pullup_sets:     etkForm.pullup_sets,
        pullup_reps:     etkForm.pullup_reps,
        swing_sets:      etkForm.swing_sets,
        swing_reps_per_set: etkForm.swing_reps_per_set,
        notes: etkForm.notes || undefined,
      }
      if (etkEditId) {
        const u = await api.strongfirstEtk.update(athleteId, etkEditId, payload)
        setEtkList(ms => ms.map(m => m.id === etkEditId ? u : m))
        setEtkEditId(null)
      } else {
        const c = await api.strongfirstEtk.create(athleteId, payload)
        setEtkList(ms => [c, ...ms])
      }
      setEtkForm({ ...EMPTY_ETK })
      setView('history')
    } finally { setSaving(false) }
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

  async function deleteEtk(mid: number) {
    await api.strongfirstEtk.delete(athleteId, mid)
    setEtkList(ms => ms.filter(m => m.id !== mid))
  }

  // ── PM ──

  async function savePm() {
    setSaving(true)
    try {
      const payload: NewStrongfirstPm = {
        date: pmForm.date,
        kb_weight_kg:      pmForm.kb_weight_kg,
        swing_sets:        pmForm.swing_sets,
        swing_reps_per_set: pmForm.swing_reps_per_set,
        tgu_reps_per_side: pmForm.tgu_reps_per_side,
        notes: pmForm.notes || undefined,
      }
      if (pmEditId) {
        const u = await api.strongfirstPm.update(athleteId, pmEditId, payload)
        setPmList(ms => ms.map(m => m.id === pmEditId ? u : m))
        setPmEditId(null)
      } else {
        const c = await api.strongfirstPm.create(athleteId, payload)
        setPmList(ms => [c, ...ms])
      }
      setPmForm({ ...EMPTY_PM })
      setView('history')
    } finally { setSaving(false) }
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

  async function deletePm(mid: number) {
    await api.strongfirstPm.delete(athleteId, mid)
    setPmList(ms => ms.filter(m => m.id !== mid))
  }

  // ── render ──

  const ssStandard = getSsStandard(
    athlete?.sex,
    ssForm.kb_weight_kg,
    parseHMS(ssForm.time_total_str),
    ssForm.swings_sets,
    ssForm.swings_reps_per_set,
    ssForm.tgu_reps_per_side,
  )

  return (
    <div>
      {/* section nav */}
      <div style={{
        display: 'flex', gap: 4, marginBottom: 20, flexWrap: 'wrap',
        borderBottom: '1px solid var(--border)', paddingBottom: 12,
      }}>
        {SECTIONS.map(s => (
          <button
            key={s.id}
            onClick={() => { setSection(s.id); setView('insert') }}
            style={{
              padding: '6px 14px', borderRadius: 'var(--radius-md)', border: 'none',
              fontSize: '0.8rem', fontWeight: 500, cursor: 'pointer',
              background: section === s.id ? 'rgba(74,143,221,0.15)' : 'var(--bg-card)',
              color: section === s.id ? '#4a8fdd' : 'var(--text-secondary)',
              transition: 'all 0.15s',
            }}
          >
            {s.label}
          </button>
        ))}
      </div>

      <SubTabs active={view} onChange={setView} />

      {/* ── SFG1 ── */}
      {section === 'sfg1' && view === 'insert' && (
        <div>
          {sfg1EditId && (
            <div style={{ marginBottom: 12, fontSize: '0.82rem', color: 'var(--accent-meso)' }}>
              Modifica test del {new Date(sfg1Form.date).toLocaleDateString('it-IT')}
            </div>
          )}
          <div className="form-section">
            <div className="form-section-title">Dati base</div>
            <div className="form-grid">
              <div className="field-group"><label>Data</label><input type="date" value={sfg1Form.date} onChange={setStr(setSfg1Form, 'date')} /></div>
              <div className="field-group"><label>Peso KB (kg)</label><input type="number" step="0.5" value={sfg1Form.kb_weight_kg ?? ''} onChange={setNum(setSfg1Form, 'kb_weight_kg')} /></div>
              <div className="field-group"><label>Peso atleta (kg)</label><input type="number" step="0.1" value={sfg1Form.body_weight_kg ?? ''} onChange={setNum(setSfg1Form, 'body_weight_kg')} /></div>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Snatch test (100 reps / 5 min)</div>
            <div className="form-grid">
              <div className="field-group"><label>Ripetizioni snatch</label><input type="number" value={sfg1Form.snatch_reps ?? ''} onChange={setNum(setSfg1Form, 'snatch_reps')} /></div>
              <div className="field-group">
                <label>Tempo (mm:ss)</label>
                <input type="text" placeholder="mm:ss" value={sfg1Form.snatch_time_str} onChange={setStr(setSfg1Form, 'snatch_time_str')} style={{ fontVariantNumeric: 'tabular-nums' }} />
              </div>
            </div>
            {sfg1Form.snatch_reps != null && sfg1Form.snatch_time_str && (() => {
              const t = parseHMS(sfg1Form.snatch_time_str)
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
              <button className="btn btn-ghost" onClick={() => { setSfg1EditId(null); setSfg1Form({ ...EMPTY_SFG1 }) }}>Annulla</button>
            )}
          </div>
        </div>
      )}

      {section === 'sfg1' && view === 'history' && (
        <MeasurementHistory measurements={sfg1List} columns={SFG1_COLS} onEdit={startEditSfg1} onDelete={deleteSfg1} />
      )}

      {section === 'sfg1' && view === 'charts' && (
        <DualAxisChart
          dates={[...sfg1List].reverse().map(m => m.date)}
          left={{ label: 'KB (kg)', data: [...sfg1List].reverse().map(m => m.kb_weight_kg ?? null), color: '#f0b040' }}
          right={{ label: 'Snatch reps', data: [...sfg1List].reverse().map(m => m.snatch_reps ?? null), color: '#4a8fdd' }}
        />
      )}

      {/* ── SFG2 ── */}
      {section === 'sfg2' && view === 'insert' && (
        <div>
          {sfg2EditId && (
            <div style={{ marginBottom: 12, fontSize: '0.82rem', color: 'var(--accent-meso)' }}>
              Modifica test del {new Date(sfg2Form.date).toLocaleDateString('it-IT')}
            </div>
          )}
          <div className="form-section">
            <div className="form-section-title">Dati base</div>
            <div className="form-grid">
              <div className="field-group"><label>Data</label><input type="date" value={sfg2Form.date} onChange={setStr(setSfg2Form, 'date')} /></div>
              <div className="field-group"><label>Peso KB (kg)</label><input type="number" step="0.5" value={sfg2Form.kb_weight_kg ?? ''} onChange={setNum(setSfg2Form, 'kb_weight_kg')} /></div>
              <div className="field-group"><label>Peso KB doppio (kg)</label><input type="number" step="0.5" value={sfg2Form.double_kb_weight_kg ?? ''} onChange={setNum(setSfg2Form, 'double_kb_weight_kg')} /></div>
              <div className="field-group"><label>Peso atleta (kg)</label><input type="number" step="0.1" value={sfg2Form.body_weight_kg ?? ''} onChange={setNum(setSfg2Form, 'body_weight_kg')} /></div>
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
              <button className="btn btn-ghost" onClick={() => { setSfg2EditId(null); setSfg2Form({ ...EMPTY_SFG2 }) }}>Annulla</button>
            )}
          </div>
        </div>
      )}

      {section === 'sfg2' && view === 'history' && (
        <MeasurementHistory measurements={sfg2List} columns={SFG2_COLS} onEdit={startEditSfg2} onDelete={deleteSfg2} />
      )}

      {section === 'sfg2' && view === 'charts' && (
        <TrendChart
          dates={[...sfg2List].reverse().map(m => m.date)}
          series={[
            { label: 'Prove superate', data: [...sfg2List].reverse().map(m =>
              [m.snatch_pass, m.tgu_pass, m.press_pass, m.double_press_pass, m.double_front_squat_pass, m.pistol_squat_pass, m.double_cj_pass]
                .filter(v => v === 1).length
            ), color: '#4a8fdd' },
          ]}
        />
      )}

      {/* ── S&S ── */}
      {section === 'ss' && view === 'insert' && (
        <div>
          {ssEditId && (
            <div style={{ marginBottom: 12, fontSize: '0.82rem', color: 'var(--accent-meso)' }}>
              Modifica sessione del {new Date(ssForm.date).toLocaleDateString('it-IT')}
            </div>
          )}
          <div className="form-section">
            <div className="form-section-title">Dati sessione</div>
            <div className="form-grid">
              <div className="field-group"><label>Data</label><input type="date" value={ssForm.date} onChange={setStr(setSsForm, 'date')} /></div>
              <div className="field-group"><label>Peso KB (kg)</label><input type="number" step="0.5" value={ssForm.kb_weight_kg ?? ''} onChange={setNum(setSsForm, 'kb_weight_kg')} /></div>
              <div className="field-group"><label>Swing sets</label><input type="number" value={ssForm.swings_sets ?? ''} onChange={setNum(setSsForm, 'swings_sets')} /></div>
              <div className="field-group"><label>Reps per set</label><input type="number" value={ssForm.swings_reps_per_set ?? ''} onChange={setNum(setSsForm, 'swings_reps_per_set')} /></div>
              <div className="field-group"><label>TGU per lato</label><input type="number" value={ssForm.tgu_reps_per_side ?? ''} onChange={setNum(setSsForm, 'tgu_reps_per_side')} /></div>
              <div className="field-group">
                <label>Tempo totale (mm:ss)</label>
                <input type="text" placeholder="mm:ss" value={ssForm.time_total_str} onChange={setStr(setSsForm, 'time_total_str')} style={{ fontVariantNumeric: 'tabular-nums' }} />
              </div>
            </div>
          </div>
          {ssStandard && (
            <div style={{
              padding: '10px 16px', borderRadius: 'var(--radius-md)', marginBottom: 12,
              background: ssStandard === 'Sinister' ? 'rgba(224,82,82,0.1)' : 'rgba(80,200,96,0.1)',
              border: `1px solid ${ssStandard === 'Sinister' ? '#e05252' : '#50c860'}`,
              color: ssStandard === 'Sinister' ? '#e05252' : '#50c860',
              fontSize: '0.9rem', fontWeight: 700,
            }}>
              Standard raggiunto: {ssStandard}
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
              <button className="btn btn-ghost" onClick={() => { setSsEditId(null); setSsForm({ ...EMPTY_SS }) }}>Annulla</button>
            )}
          </div>
        </div>
      )}

      {section === 'ss' && view === 'history' && (
        <MeasurementHistory measurements={ssList} columns={SS_COLS} onEdit={startEditSs} onDelete={deleteSs} />
      )}

      {section === 'ss' && view === 'charts' && (
        <DualAxisChart
          dates={[...ssList].reverse().map(m => m.date)}
          left={{ label: 'KB (kg)', data: [...ssList].reverse().map(m => m.kb_weight_kg ?? null), color: '#f0b040' }}
          right={{ label: 'Tempo totale', data: [...ssList].reverse().map(m => m.time_total_s ?? null), color: '#4a8fdd', tickFmt: v => formatHMS(v) }}
        />
      )}

      {/* ── ETK ── */}
      {section === 'etk' && view === 'insert' && (
        <div>
          {etkEditId && (
            <div style={{ marginBottom: 12, fontSize: '0.82rem', color: 'var(--accent-meso)' }}>
              Modifica sessione del {new Date(etkForm.date).toLocaleDateString('it-IT')}
            </div>
          )}
          <div className="form-section">
            <div className="form-section-title">Dati sessione</div>
            <div className="form-grid">
              <div className="field-group"><label>Data</label><input type="date" value={etkForm.date} onChange={setStr(setEtkForm, 'date')} /></div>
              <div className="field-group"><label>Peso KB (kg)</label><input type="number" step="0.5" value={etkForm.kb_weight_kg ?? ''} onChange={setNum(setEtkForm, 'kb_weight_kg')} /></div>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Press ladder</div>
            <div className="form-grid">
              <div className="field-group"><label>Rungs (scalini)</label><input type="number" value={etkForm.ladder_rungs ?? ''} onChange={setNum(setEtkForm, 'ladder_rungs')} /></div>
              <div className="field-group"><label>Sets (scale)</label><input type="number" value={etkForm.ladder_sets ?? ''} onChange={setNum(setEtkForm, 'ladder_sets')} /></div>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Pull-up</div>
            <div className="form-grid">
              <div className="field-group"><label>Sets</label><input type="number" value={etkForm.pullup_sets ?? ''} onChange={setNum(setEtkForm, 'pullup_sets')} /></div>
              <div className="field-group"><label>Reps</label><input type="number" value={etkForm.pullup_reps ?? ''} onChange={setNum(setEtkForm, 'pullup_reps')} /></div>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Swing</div>
            <div className="form-grid">
              <div className="field-group"><label>Sets</label><input type="number" value={etkForm.swing_sets ?? ''} onChange={setNum(setEtkForm, 'swing_sets')} /></div>
              <div className="field-group"><label>Reps per set</label><input type="number" value={etkForm.swing_reps_per_set ?? ''} onChange={setNum(setEtkForm, 'swing_reps_per_set')} /></div>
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
              <button className="btn btn-ghost" onClick={() => { setEtkEditId(null); setEtkForm({ ...EMPTY_ETK }) }}>Annulla</button>
            )}
          </div>
        </div>
      )}

      {section === 'etk' && view === 'history' && (
        <MeasurementHistory measurements={etkList} columns={ETK_COLS} onEdit={startEditEtk} onDelete={deleteEtk} />
      )}

      {section === 'etk' && view === 'charts' && (
        <DualAxisChart
          dates={[...etkList].reverse().map(m => m.date)}
          left={{ label: 'KB (kg)', data: [...etkList].reverse().map(m => m.kb_weight_kg ?? null), color: '#f0b040' }}
          right={{ label: 'Ladder rungs', data: [...etkList].reverse().map(m => m.ladder_rungs ?? null), color: '#4a8fdd' }}
        />
      )}

      {/* ── PM ── */}
      {section === 'pm' && view === 'insert' && (
        <div>
          {pmEditId && (
            <div style={{ marginBottom: 12, fontSize: '0.82rem', color: 'var(--accent-meso)' }}>
              Modifica sessione del {new Date(pmForm.date).toLocaleDateString('it-IT')}
            </div>
          )}
          <div className="form-section">
            <div className="form-section-title">Dati sessione</div>
            <div className="form-grid">
              <div className="field-group"><label>Data</label><input type="date" value={pmForm.date} onChange={setStr(setPmForm, 'date')} /></div>
              <div className="field-group"><label>Peso KB (kg)</label><input type="number" step="0.5" value={pmForm.kb_weight_kg ?? ''} onChange={setNum(setPmForm, 'kb_weight_kg')} /></div>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Swing</div>
            <div className="form-grid">
              <div className="field-group"><label>Sets</label><input type="number" value={pmForm.swing_sets ?? ''} onChange={setNum(setPmForm, 'swing_sets')} /></div>
              <div className="field-group"><label>Reps per set</label><input type="number" value={pmForm.swing_reps_per_set ?? ''} onChange={setNum(setPmForm, 'swing_reps_per_set')} /></div>
            </div>
          </div>
          <div className="form-section">
            <div className="form-section-title">Turkish Get-Up</div>
            <div className="form-grid">
              <div className="field-group"><label>Reps per lato</label><input type="number" value={pmForm.tgu_reps_per_side ?? ''} onChange={setNum(setPmForm, 'tgu_reps_per_side')} /></div>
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
              <button className="btn btn-ghost" onClick={() => { setPmEditId(null); setPmForm({ ...EMPTY_PM }) }}>Annulla</button>
            )}
          </div>
        </div>
      )}

      {section === 'pm' && view === 'history' && (
        <MeasurementHistory measurements={pmList} columns={PM_COLS} onEdit={startEditPm} onDelete={deletePm} />
      )}

      {section === 'pm' && view === 'charts' && (
        <DualAxisChart
          dates={[...pmList].reverse().map(m => m.date)}
          left={{ label: 'KB (kg)', data: [...pmList].reverse().map(m => m.kb_weight_kg ?? null), color: '#f0b040' }}
          right={{ label: 'Swing sets', data: [...pmList].reverse().map(m => m.swing_sets ?? null), color: '#4a8fdd' }}
        />
      )}
    </div>
  )
}
