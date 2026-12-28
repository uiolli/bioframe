import { Link } from 'react-router-dom'
import TrendChart from '../TrendChart'
import { trendData } from '../../lib/trendData'
import { formatDay } from '../../lib/silhouette/measures'
import {
  COMPOSITION_NOTE, PARTS, compositionRows, gapText, kgDiff, num, withFullComposition,
} from '../../lib/composition'
import type { SomatotypeMeasurement } from '@shared/types'

const note = { fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.55, marginTop: 12 }

/** Avviso su che cosa manca alla misurazione più recente. */
export function MissingData({ latest, hasOlder }: { latest: SomatotypeMeasurement | undefined; hasOlder: boolean }) {
  if (latest?.composition?.muscle_kg != null) return null
  const text = !latest
    ? 'Serve una misurazione nella sezione Somatotipo con pliche e diametri.'
    : latest.composition
      ? `Nella misurazione del ${formatDay(latest.date)} il muscolo risulta zero o negativo: controlla peso, pliche e diametri.`
      : `Alla misurazione del ${formatDay(latest.date)} manca: ${gapText(latest.composition_missing)}.`
  return (
    <div className="card" role="status" style={{ marginBottom: 16 }}>
      <div style={{ fontWeight: 600, marginBottom: 4 }}>
        {hasOlder ? 'La misurazione più recente non è completa' : 'La composizione in 4 parti non si può ancora calcolare'}
      </div>
      <div style={{ ...note, marginTop: 0 }}>
        {text} {hasOlder && 'Sotto trovi l\'ultima completa.'}
        {latest?.composition_missing.includes('sex') && ' Il sesso si imposta con la matita accanto al nome.'}
      </div>
      <Link to="../somatotype" relative="path" className="btn btn-ghost" style={{ marginTop: 12, textDecoration: 'none' }}>Vai a Somatotipo</Link>
    </div>
  )
}

export function CompositionCard({ current, previous }: { current: SomatotypeMeasurement; previous?: SomatotypeMeasurement }) {
  const rows = compositionRows(current, previous)
  return (
    <div className="card">
      <div style={{ display: 'flex', justifyContent: 'space-between', gap: 12, flexWrap: 'wrap', marginBottom: 14 }}>
        <h3 style={{ fontSize: '1rem', fontWeight: 700 }}>Composizione corporea, {num(current.weight_kg)} kg</h3>
        <span style={{ fontSize: '0.82rem', color: 'var(--text-secondary)' }}>{formatDay(current.date)}</span>
      </div>
      <div role="img" aria-label={rows.map(r => `${r.label} ${num(r.kg)} kg`).join(', ')}
        style={{ display: 'flex', gap: 2, height: 38, borderRadius: 6, overflow: 'hidden' }}>
        {rows.map(r => (
          <div key={r.key} title={`${r.label}: ${num(r.kg)} kg, ${num(r.pct)}%`} style={{
            flex: `${r.kg} 1 0`, background: r.color, color: '#0d0d0f', fontSize: '0.82rem', fontWeight: 700,
            display: 'flex', alignItems: 'center', justifyContent: 'center', minWidth: 0,
            ...(r.key === 'residual_kg' ? { color: '#fff' } : {}),
          }}>{r.pct >= 6 ? `${Math.round(r.pct)}%` : ''}</div>
        ))}
      </div>
      <table className="data-table" style={{ marginTop: 14 }}>
        <thead><tr><th /><th>kg</th><th>% del peso</th>{previous && <th>dal {formatDay(previous.date)}</th>}</tr></thead>
        <tbody>
          {rows.map(r => (
            <tr key={r.key}>
              <td><span aria-hidden style={{ display: 'inline-block', width: 10, height: 10, borderRadius: 3, background: r.color, marginRight: 8 }} />{r.label}</td>
              <td>{num(r.kg)}</td><td>{num(r.pct)}</td>{previous && <td>{kgDiff(r.diff)}</td>}
            </tr>
          ))}
        </tbody>
      </table>
      <p style={note}>{COMPOSITION_NOTE} Metodo: grasso con Yuhasz (6 pliche), ossa con Rocha, residuo con Würch, muscolo per differenza.</p>
    </div>
  )
}

export default function CompositionPanel({ somatotypes }: { somatotypes: SomatotypeMeasurement[] }) {
  const full = withFullComposition(somatotypes)
  const [current, previous] = full

  return (
    <div>
      <MissingData latest={somatotypes[0]} hasOlder={full.length > 0} />
      {current && (
        <>
          <CompositionCard current={current} previous={previous} />
          <h3 style={{ fontSize: '0.95rem', fontWeight: 700, margin: '24px 0 10px' }}>Andamento</h3>
          <TrendChart dates={[...full].reverse().map(m => m.date)} yLabel="kg"
            series={PARTS.filter(p => p.key !== 'residual_kg').map(p => ({
              label: p.label, color: p.color, data: trendData(full, m => m.composition[p.key]),
            }))} />
        </>
      )}
    </div>
  )
}
