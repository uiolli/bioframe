import { Link } from 'react-router-dom'
import type { Athlete } from '@shared/types'

function initials(name: string) {
  return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
}

function ageFromBirth(birth_date?: string) {
  if (!birth_date) return null
  const diff = Date.now() - new Date(birth_date).getTime()
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25))
}

export default function AthleteCard({ athlete }: { athlete: Athlete }) {
  const ageVal = ageFromBirth(athlete.birth_date)
  return (
    <Link to={`/athletes/${athlete.id}`} className="card athlete-card">
      <span className="avatar" aria-hidden>{initials(athlete.name)}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontWeight: 600 }}>{athlete.name}</span>
        <span className="hint">{[athlete.sport, ageVal && `${ageVal} anni`, athlete.sex].filter(Boolean).join(' · ')}</span>
      </span>
      <span className="hint" style={{ textAlign: 'right' }}>{athlete.sections_count ?? 0} sezioni su 8</span>
    </Link>
  )
}
