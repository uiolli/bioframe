import { useNavigate, useParams, useLocation } from 'react-router-dom'
import { Activity, Scale, Dumbbell, Heart, Zap, Wind, Ruler, Brain, Timer, Sword } from 'lucide-react'

const SECTIONS = [
  { id: 'somatotype',       label: 'Somatotipo',   icon: Activity, color: '#f0b040' },
  { id: 'body-composition', label: 'Comp. Corp.',  icon: Scale,    color: '#e05252' },
  { id: 'strength',         label: 'Forza',        icon: Dumbbell, color: '#4a8fdd' },
  { id: 'endurance',        label: 'Endurance',    icon: Heart,    color: '#4CAF50' },
  { id: 'flexibility',      label: 'Flessibilità', icon: Zap,      color: '#ab6be0' },
  { id: 'speed',            label: 'Velocità',     icon: Wind,     color: '#ff9800' },
  { id: 'running',          label: 'Corsa',        icon: Timer,    color: '#f06292' },
  { id: 'strongfirst',      label: 'StrongFirst',  icon: Sword,    color: '#c0392b' },
  { id: 'anthropometry',    label: 'Antropometria',icon: Ruler,    color: '#26c6da' },
  { id: 'wellness',         label: 'Wellness',     icon: Brain,    color: '#ef9a9a' },
]

export default function SectionTabs() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { pathname } = useLocation()

  return (
    <div style={{
      background: 'var(--bg-secondary)', borderBottom: '1px solid var(--border)',
      display: 'flex', overflowX: 'auto', gap: 2, padding: '0 4px',
    }}>
      {SECTIONS.map(s => {
        const active = pathname.includes(`/${s.id}`)
        const Icon = s.icon
        return (
          <button
            key={s.id}
            onClick={() => navigate(`/athletes/${id}/${s.id}`)}
            style={{
              padding: '10px 14px', border: 'none', background: 'none',
              color: active ? s.color : 'var(--text-muted)',
              borderBottom: active ? `2px solid ${s.color}` : '2px solid transparent',
              fontSize: '0.72rem', fontWeight: 500, whiteSpace: 'nowrap',
              display: 'flex', alignItems: 'center', gap: 5, cursor: 'pointer',
              transition: 'color 0.15s',
            }}
          >
            <Icon size={13} />
            {s.label}
          </button>
        )
      })}
    </div>
  )
}
