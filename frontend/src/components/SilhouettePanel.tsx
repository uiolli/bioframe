import { useState } from 'react'
import type { AnthropometryMeasurement, SomatotypeMeasurement } from '@shared/types'
import { comparePaths, detailBox, figure, fullBox, type DetailKey, type Sex } from '../lib/silhouette/geometry'
import {
  DETAILS, ZONES, compareMeasures, detailDiffs, formatCm, formatDay, formatDiff, newestFirst, olderThan,
  resolveMeasures, toFigure,
} from '../lib/silhouette/measures'
import { SILHOUETTE_COLORS as SC } from '../lib/silhouette/palette'
import SilhouetteFigure from './SilhouetteFigure'

interface Props {
  somatotypes: SomatotypeMeasurement[]
  anthropometry: AnthropometryMeasurement[]
  sex: Sex | null
}

const FIGURE_HEIGHT = 520

function Toggle({ active, onClick, children }: { active: boolean; onClick: () => void; children: string }) {
  return (
    <button type="button" aria-pressed={active} onClick={onClick} style={{
      padding: '5px 12px', borderRadius: 6, fontSize: '0.75rem', fontWeight: 600,
      background: active ? 'rgba(240,176,64,0.18)' : 'var(--bg-secondary)',
      color: active ? 'var(--accent-meso)' : 'var(--text-secondary)',
      border: `1px solid ${active ? 'rgba(240,176,64,0.5)' : 'var(--border)'}`,
    }}>{children}</button>
  )
}

export default function SilhouettePanel({ somatotypes, anthropometry, sex }: Props) {
  const sorted = newestFirst(somatotypes)
  const [currentId, setCurrentId] = useState<number | null>(null)
  // undefined = scelta automatica (la più vecchia), null = nessun confronto
  const [previousId, setPreviousId] = useState<number | null | undefined>(undefined)
  const [sideBySide, setSideBySide] = useState(false)
  const [zoom, setZoom] = useState<DetailKey | null>(null)

  if (sorted.length === 0) return null

  const currentSoma = sorted.find(m => m.id === currentId) ?? sorted[0]
  const candidates = olderThan(sorted, currentSoma.id)
  const previousSoma = previousId === null
    ? undefined
    : candidates.find(m => m.id === previousId) ?? candidates[candidates.length - 1]

  const figureSex: Sex = sex ?? 'M'
  const current = resolveMeasures(currentSoma, anthropometry, figureSex)
  const previous = previousSoma && resolveMeasures(previousSoma, anthropometry, figureSex)
  const comparison = previous && compareMeasures(current, previous)

  const now = comparison?.current ?? toFigure(current)
  const paths = comparison ? comparePaths(comparison.current, comparison.previous) : { current: figure(now), previous: undefined }
  const box = zoom ? detailBox(now, paths.current.pose, zoom) : fullBox(now, paths.current.pose)
  const estimated = ZONES.filter(z => !current.measured[z.key]).map(z => z.label.toLowerCase()).concat('collo')

  // Zone cliccabili sulla figura intera
  const hotspots = !zoom && DETAILS.map(d => {
    const b = detailBox(now, paths.current.pose, d.key)
    return (
      <rect key={d.key} x={b.x} y={b.y} width={b.w} height={b.h} fill="transparent" style={{ cursor: 'zoom-in' }}
        onClick={() => setZoom(d.key)}>
        <title>Ingrandisci: {d.label}</title>
      </rect>
    )
  })

  const zoomLabel = zoom ? DETAILS.find(d => d.key === zoom)!.label : 'Figura intera'
  const split = sideBySide && previous && paths.previous
  const cell = { padding: '7px 8px', borderBottom: '1px solid var(--border)', textAlign: 'right' as const, fontVariantNumeric: 'tabular-nums' as const }
  const highlighted = (zone: string) => zoom != null && DETAILS.find(d => d.key === zoom)!.zones.some(z => z === zone)

  return (
    <div className="card">
      <div className="label" style={{ marginBottom: 14 }}>Silhouette</div>

      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: 12 }}>
        <div className="field-group" style={{ width: 150 }}>
          <label htmlFor="sil-current">Data</label>
          <select id="sil-current" value={currentSoma.id} onChange={e => setCurrentId(Number(e.target.value))}>
            {sorted.map(m => <option key={m.id} value={m.id}>{formatDay(m.date)}</option>)}
          </select>
        </div>
        {candidates.length > 0 && (
          <div className="field-group" style={{ width: 150 }}>
            <label htmlFor="sil-previous">Confronta con</label>
            <select id="sil-previous" value={previousSoma?.id ?? ''}
              onChange={e => setPreviousId(e.target.value === '' ? null : Number(e.target.value))}>
              <option value="">nessuna</option>
              {candidates.map(m => <option key={m.id} value={m.id}>{formatDay(m.date)}</option>)}
            </select>
          </div>
        )}
        {previous && (
          <div style={{ display: 'flex', gap: 6, paddingBottom: 4 }}>
            <Toggle active={!sideBySide} onClick={() => setSideBySide(false)}>Sovrapposte</Toggle>
            <Toggle active={sideBySide} onClick={() => setSideBySide(true)}>Affiancate</Toggle>
          </div>
        )}
      </div>

      <div style={{ display: 'flex', gap: 6, flexWrap: 'wrap', marginBottom: 16 }} role="group" aria-label="Zoom">
        <Toggle active={zoom === null} onClick={() => setZoom(null)}>Intera</Toggle>
        {DETAILS.map(d => <Toggle key={d.key} active={zoom === d.key} onClick={() => setZoom(d.key)}>{d.label}</Toggle>)}
      </div>

      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'center' }}>
        <div style={{ flex: '1 1 420px', minWidth: 0 }}>
          {split && paths.previous ? (
            <div style={{ display: 'flex', gap: 12 }}>
              {[{ s: previousSoma!, p: paths.previous }, { s: currentSoma, p: paths.current }].map(({ s, p }) => (
                <div key={s.id} style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ textAlign: 'center', fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 6 }}>{formatDay(s.date)}</div>
                  <SilhouetteFigure figure={p} box={box} height={zoom ? 340 : FIGURE_HEIGHT} label={`${zoomLabel}, ${formatDay(s.date)}`}>{hotspots}</SilhouetteFigure>
                </div>
              ))}
            </div>
          ) : (
            <SilhouetteFigure figure={paths.current} outline={paths.previous} box={box} height={zoom ? 400 : FIGURE_HEIGHT}
              label={`${zoomLabel}, ${formatDay(currentSoma.date)}${previousSoma ? ` a confronto con ${formatDay(previousSoma.date)}` : ''}`}>
              {hotspots}
            </SilhouetteFigure>
          )}
          {zoom && comparison && (
            <div style={{ textAlign: 'center', marginTop: 10, fontSize: '0.95rem', fontWeight: 600 }}>
              {detailDiffs(zoom, comparison.diffs).map(d => `${d.label} ${formatDiff(d.diff)}`).join('  ·  ')
                || 'Nessuna misura in entrambe le date'}
            </div>
          )}
        </div>

        <div style={{ flex: '1 1 300px', minWidth: 0 }}>
          {previousSoma && !split && (
            <div style={{ display: 'flex', gap: 18, fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: 10 }}>
              <span><span style={{ display: 'inline-block', width: 14, height: 10, borderRadius: 3, background: SC.skinDark, marginRight: 6 }} />{formatDay(currentSoma.date)}</span>
              <span><span style={{ display: 'inline-block', width: 18, borderTop: `2px dashed ${SC.outline}`, verticalAlign: 'middle', marginRight: 6 }} />{formatDay(previousSoma.date)}</span>
            </div>
          )}
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: '0.85rem' }}>
            <thead>
              <tr style={{ color: 'var(--text-secondary)', fontSize: '0.75rem' }}>
                <th style={{ ...cell, textAlign: 'left', fontWeight: 400 }}>cm</th>
                {previousSoma && <th style={{ ...cell, fontWeight: 400 }}>{formatDay(previousSoma.date)}</th>}
                <th style={{ ...cell, fontWeight: 400 }}>{formatDay(currentSoma.date)}</th>
                {previousSoma && <th style={{ ...cell, fontWeight: 400 }}>Differenza</th>}
              </tr>
            </thead>
            <tbody>
              {ZONES.map(z => {
                const d = comparison?.diffs.find(x => x.zone === z.key)
                return (
                  <tr key={z.key} style={highlighted(z.key) ? { background: 'var(--bg-secondary)' } : undefined}>
                    <td style={{ ...cell, textAlign: 'left' }}>{z.label}</td>
                    {d && <td style={cell}>{formatCm(d.before)}</td>}
                    <td style={cell}>{formatCm(current.measured[z.key] ? current.values[z.key] : null)}</td>
                    {d && <td style={{ ...cell, fontWeight: 600 }}>{formatDiff(d.diff)}</td>}
                  </tr>
                )
              })}
            </tbody>
          </table>
          <p style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginTop: 12 }}>
            Scala reale, senza amplificare le differenze. Zone stimate: {estimated.join(', ')}.
            {comparison && comparison.diffs.some(d => d.diff == null)
              && ' Senza misura in entrambe le date una zona resta uguale nelle due figure.'}
            {!sex && ' Sesso non indicato nel profilo: è mostrata la figura maschile.'}
          </p>
        </div>
      </div>
    </div>
  )
}
