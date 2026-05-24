import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { Activity, Scale, Dumbbell, Heart, Zap, Wind, Ruler, Brain, Timer, Medal, FileText } from 'lucide-react'

const MAIN_SECTIONS = [
  { id: 'somatotype',       label: 'Somatotipo',   icon: Activity, color: '#f0b040' },
  { id: 'body-composition', label: 'Comp. Corp.',  icon: Scale,    color: '#e05252' },
  { id: 'strength',         label: 'Forza',        icon: Dumbbell, color: '#4a8fdd' },
  { id: 'endurance',        label: 'Endurance',    icon: Heart,    color: '#4CAF50' },
  { id: 'flexibility',      label: 'Flessibilità', icon: Zap,      color: '#ab6be0' },
  { id: 'speed',            label: 'Velocità',     icon: Wind,     color: '#ff9800' },
  { id: 'anthropometry',    label: 'Antropometria',icon: Ruler,    color: '#26c6da' },
  { id: 'wellness',         label: 'Wellness',     icon: Brain,    color: '#ef9a9a' },
]

const PROTOCOL_SECTIONS = [
  { id: 'running',     label: 'Corsa',       icon: Timer, color: '#f06292' },
  { id: 'strongfirst', label: 'StrongFirst', icon: Medal, color: '#c0392b' },
]

export default function SectionTabs() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  const renderTab = (s: typeof MAIN_SECTIONS[0], special?: boolean) => {
    const active = pathname.includes(`/${s.id}`)
    const Icon = s.icon
    return (
      <button
        key={s.id}
        onClick={() => navigate(`/athletes/${id}/${s.id}`)}
        style={{
          padding: '10px 14px', border: 'none',
          background: special && active ? s.color + '18' : 'none',
          color: active ? s.color : special ? 'var(--text-secondary)' : 'var(--text-muted)',
          borderBottom: active ? `2px solid ${s.color}` : '2px solid transparent',
          borderTop: special ? `2px solid ${active ? s.color + '66' : 'transparent'}` : 'none',
          fontSize: '0.72rem', fontWeight: special ? 600 : 500, whiteSpace: 'nowrap',
          display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer',
          transition: 'color 0.15s, background 0.15s',
        }}
      >
        <Icon size={13} />
        {s.label}
      </button>
    )
  }

  return (
    <div style={{
      background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)',
      display: 'flex', overflowX: 'auto', gap: 2, padding: '0 4px',
    }}>
      {MAIN_SECTIONS.map(s => renderTab(s))}

      {/* separator */}
      <div style={{ width: 1, background: 'var(--border)', margin: '6px 4px', flexShrink: 0 }} />

      {PROTOCOL_SECTIONS.map(s => renderTab(s, true))}

      {/* separator */}
      <div style={{ width: 1, background: 'var(--border)', margin: '6px 4px', flexShrink: 0 }} />

      {renderTab({ id: 'report', label: 'Report', icon: FileText, color: '#9090a8' })}
    </div>
  )
}
