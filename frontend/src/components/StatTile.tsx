import { Link } from 'react-router-dom'
import { num } from '../lib/composition'
import { formatDay } from '../lib/silhouette/measures'
import { changeText, tileChange, type Baseline, type Point, type Tile } from '../lib/summary'

function Sparkline({ points }: { points: Point[] }) {
  const values = points.map(p => p.value)
  const min = Math.min(...values), span = Math.max(...values) - min
  const xy = values.map((v, i) => [4 + i / (values.length - 1) * 112, span ? 27 - (v - min) / span * 22 : 16])
  const [x, y] = xy[xy.length - 1]
  return (
    <svg viewBox="0 0 120 32" className="sparkline" aria-hidden>
      <polyline points={xy.map(p => p.join(',')).join(' ')} fill="none" stroke="var(--trend-line)" strokeWidth={2} strokeLinejoin="round" strokeLinecap="round" />
      <circle cx={x} cy={y} r={3.5} fill="var(--text-secondary)" />
    </svg>
  )
}

/** Ultimo valore, variazione e andamento di una misura; porta alla sezione di dettaglio. */
export default function StatTile({ tile, baseline, athleteId }: { tile: Tile; baseline: Baseline; athleteId: number }) {
  const last = tile.points[tile.points.length - 1]
  if (!last) return null
  const change = tileChange(tile, baseline)
  return (
    <Link to={`/athletes/${athleteId}/${tile.to}`} className="card tile">
      <span className="tile-label">{tile.label}</span>
      <span className="tile-value">{num(last.value, tile.digits)} <small>{tile.unit}</small></span>
      <span className="tile-change">{change ? changeText(change, tile.digits) : `misurato il ${formatDay(last.date)}`}</span>
      {tile.points.length > 1 && <Sparkline points={tile.points} />}
    </Link>
  )
}
