import { useNavigate } from 'react-router-dom'
import type { Athlete } from '@shared/types'

const SECTION_COLORS = ['#e05252','#f0b040','#4a8fdd','#4CAF50','#ab6be0','#ff9800','#26c6da','#ef9a9a']

function avatarColor(id: number) {
  const colors = ['#e05252','#f0b040','#4a8fdd','#ab6be0','#4CAF50','#26c6da']
  return colors[id % colors.length]
}

function initials(name: string) {
  return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
}

function ageFromBirth(birth_date?: string) {
  if (!birth_date) return null
  const diff = Date.now() - new Date(birth_date).getTime()
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25))
}

interface Props { athlete: Athlete; lastSomatotype?: { category: string } | null }

export default function AthleteCard({ athlete, lastSomatotype }: Props) {
  const navigate = useNavigate()
  const count = athlete.sections_count ?? 0
  const color = avatarColor(athlete.id)
  const ageVal = ageFromBirth(athlete.birth_date)

  return (
    <div
      onClick={() => navigate(`/athletes/${athlete.id}/somatotype`)}
      style={{
        background: 'var(--bg-card)', border: '1px solid var(--border)',
        borderRadius: 'var(--radius-lg)', padding: '12px 16px',
        display: 'flex', alignItems: 'center', gap: 12, cursor: 'pointer',
        transition: 'border-color 0.15s',
      }}
      onMouseEnter={e => (e.currentTarget.style.borderColor = color + '66')}
      onMouseLeave={e => (e.currentTarget.style.borderColor = 'var(--border)')}
    >
      <div style={{
        width: 36, height: 36, borderRadius: '50%', flexShrink: 0,
        background: color + '33', color, display: 'flex', alignItems: 'center',
        justifyContent: 'center', fontWeight: 700, fontSize: '0.8rem',
      }}>
        {initials(athlete.name)}
      </div>

      <div style={{ flex: 1, minWidth: 0 }}>
        <div style={{ fontWeight: 600, fontSize: '0.9rem', marginBottom: 2 }}>{athlete.name}</div>
        <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
          {[athlete.sport, ageVal && `${ageVal} anni`, athlete.sex].filter(Boolean).join(' · ')}
        </div>
        <div style={{ display: 'flex', gap: 3, marginTop: 5, alignItems: 'center' }}>
          {Array.from({ length: 8 }).map((_, i) => (
            <div key={i} style={{
              height: 3, width: 18, borderRadius: 2,
              background: i < count ? SECTION_COLORS[i] : 'var(--border)',
            }} />
          ))}
          <span style={{ fontSize: '0.6rem', color: 'var(--text-muted)', marginLeft: 4 }}>{count}/8</span>
        </div>
      </div>

      {lastSomatotype && (
        <div style={{
          background: color + '22', color, borderRadius: 20,
          padding: '3px 10px', fontSize: '0.65rem', fontWeight: 700,
          letterSpacing: '0.06em', flexShrink: 0,
        }}>
          {lastSomatotype.category}
        </div>
      )}
    </div>
  )
}
