import { Link } from 'react-router-dom'
import { ageOn, today } from '../lib/dateTime'
import type { Athlete } from '@shared/types'

function initials(name: string) {
  return name.split(' ').map(w => w[0]).slice(0, 2).join('').toUpperCase()
}

export default function AthleteCard({ athlete }: { athlete: Athlete }) {
  const ageVal = ageOn(athlete.birth_date, today())
  return (
    <Link to={`/athletes/${athlete.id}`} className="card athlete-card">
      <span className="avatar" aria-hidden>{initials(athlete.name)}</span>
      <span style={{ flex: 1, minWidth: 0 }}>
        <span style={{ display: 'block', fontWeight: 600 }}>{athlete.name}{athlete.demo === 1 && <span className="demo-tag">Esempio</span>}</span>
        <span className="hint">{[athlete.sport, ageVal !== null && `${ageVal} anni`, athlete.sex].filter(Boolean).join(' · ')}</span>
      </span>
      <span className="hint" style={{ textAlign: 'right' }}>{athlete.sections_count ?? 0} sezioni su 10</span>
    </Link>
  )
}
