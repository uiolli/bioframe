import { useOutletContext } from 'react-router-dom'
import { buildTiles, type Area } from '../lib/summary'
import { useAthleteData } from '../lib/useAthleteData'
import StatTile from './StatTile'
import type { Athlete } from '@shared/types'

/** I riquadri di una sola area, con la variazione dalla prima misurazione. */
export default function AreaTiles({ area, whenEmpty }: { area: Area; whenEmpty?: string }) {
  const athlete = useOutletContext<Athlete>()
  const { data, error } = useAthleteData(athlete.id, athlete.sex)
  if (error) return <div role="alert" className="form-error">{error}</div>
  if (!data) return null
  const tiles = buildTiles(data).filter(t => t.area === area && t.points.length > 0)
  if (!tiles.length) return whenEmpty ? <div className="empty">{whenEmpty}</div> : null
  return <div className="tiles" style={{ marginBottom: 24 }}>{tiles.map(t => <StatTile key={t.key} tile={t} baseline="first" athleteId={athlete.id} />)}</div>
}
