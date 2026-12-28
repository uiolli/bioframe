import { useEffect, useState } from 'react'
import { Link, useOutletContext } from 'react-router-dom'
import SilhouetteFigure from '../components/SilhouetteFigure'
import StatTile from '../components/StatTile'
import { CompositionCard } from '../components/body/CompositionPanel'
import { withFullComposition } from '../lib/composition'
import { comparePaths, figure, fullBox } from '../lib/silhouette/geometry'
import { compareMeasures, formatDay, newestFirst, resolveMeasures, toFigure } from '../lib/silhouette/measures'
import { buildTiles, missingData, type Baseline } from '../lib/summary'
import { useAthleteData } from '../lib/useAthleteData'
import { api } from '../api/client'
import type { AnthropometryMeasurement, Athlete, SomatotypeMeasurement } from '@shared/types'

/** La misurazione di confronto in un elenco dal più recente: la più vecchia o la penultima. */
function baselineOf<T>(newest: T[], baseline: Baseline): T | undefined {
  return newest.length < 2 ? undefined : newest[baseline === 'first' ? newest.length - 1 : 1]
}

function ShapeCard({ athlete, somatotypes, baseline }: { athlete: Athlete; somatotypes: SomatotypeMeasurement[]; baseline: Baseline }) {
  const [anthropometry, setAnthropometry] = useState<AnthropometryMeasurement[] | null>(null)
  useEffect(() => { api.anthropometry.list(athlete.id).then(setAnthropometry, () => setAnthropometry([])) }, [athlete.id])
  if (!anthropometry) return <div className="card shape-card" />

  const sorted = newestFirst(somatotypes)
  const before = baselineOf(sorted, baseline)
  const sex = athlete.sex ?? 'M'
  const current = resolveMeasures(sorted[0], anthropometry, sex)
  const comparison = before && compareMeasures(current, resolveMeasures(before, anthropometry, sex))
  const now = comparison?.current ?? toFigure(current)
  const paths = comparison ? comparePaths(comparison.current, comparison.previous) : { current: figure(now), previous: undefined }
  return (
    <div className="card shape-card">
      <h2 className="card-title">Forma</h2>
      <SilhouetteFigure figure={paths.current} outline={paths.previous} box={fullBox(now, paths.current.pose)} height={440}
        label={`Figura del ${formatDay(sorted[0].date)}${before ? ` a confronto con il ${formatDay(before.date)}` : ''}`} />
      <p className="hint" style={{ textAlign: 'center' }}>
        Piena: {formatDay(sorted[0].date)}{before && `. Tratteggio: ${formatDay(before.date)}`}
      </p>
      <Link to="body/shape" className="text-link">Dettagli e zoom</Link>
    </div>
  )
}

export default function SummaryPage() {
  const athlete = useOutletContext<Athlete>()
  const { data, error } = useAthleteData(athlete.id, athlete.sex)
  const [baseline, setBaseline] = useState<Baseline>('first')
  if (error) return <div role="alert" className="form-error">{error}</div>
  if (!data) return <div className="empty">Caricamento…</div>

  const tiles = buildTiles(data)
  const measured = tiles.filter(t => t.points.length > 0 && t.key !== 'fatigue')
  const missing = missingData(tiles)
  const full = withFullComposition(data.somatotypes)

  return (
    <div>
      <div className="page-head">
        <h2>Come sta oggi</h2>
        {measured.some(t => t.points.length > 1) && (
          <label className="inline-field">Confronta con
            <select value={baseline} onChange={e => setBaseline(e.target.value as Baseline)}>
              <option value="first">prima misurazione</option>
              <option value="previous">misurazione precedente</option>
            </select>
          </label>
        )}
      </div>

      {!measured.length && (
        <div className="card" style={{ marginBottom: 16 }}>
          <h2 className="card-title">Nessuna misurazione, per ora</h2>
          <p className="hint">Premi «Nuova misurazione» in alto: bastano statura e peso per cominciare.</p>
        </div>
      )}

      <div className={data.somatotypes.length ? 'summary-grid' : undefined}>
        {data.somatotypes.length > 0 && <ShapeCard athlete={athlete} somatotypes={data.somatotypes} baseline={baseline} />}
        <div style={{ minWidth: 0 }}>
          <div className="tiles">
            {measured.map(t => <StatTile key={t.key} tile={t} baseline={baseline} athleteId={athlete.id} />)}
          </div>
          {full.length > 0 && <div style={{ marginTop: 16 }}><CompositionCard current={full[0]} previous={baselineOf(full, baseline)} /></div>}
          {missing.length > 0 && (
            <div className="card" style={{ marginTop: 16 }}>
              <h2 className="card-title">Che cosa manca</h2>
              <ul className="missing">
                {missing.map(m => <li key={m.to}><span>{m.text}</span><Link to={m.to} className="text-link">Inserisci</Link></li>)}
              </ul>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
