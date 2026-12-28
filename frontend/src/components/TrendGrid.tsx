import { Line } from 'react-chartjs-2'
import { Chart as ChartJS, CategoryScale, LinearScale, PointElement, LineElement, Tooltip } from 'chart.js'
import { COLORS } from '../lib/palette'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip)

export interface Metric<T> {
  label: string
  value: (m: T) => number | null | undefined
  unit?: string
  format?: (v: number) => string
}

/** Al massimo due decimali, solo se servono. */
const plain = (v: number) => String(Math.round(v * 100) / 100).replace('.', ',').replace('-', '−')

/** Un grafico per misura: unità diverse non condividono mai lo stesso asse. */
export default function TrendGrid<T extends { date: string }>({ measurements, metrics }: { measurements: T[]; metrics: Metric<T>[] }) {
  const charts = metrics
    .map(m => ({
      ...m,
      points: measurements
        .flatMap(r => { const v = m.value(r); return v == null ? [] : [{ date: r.date, v }] })
        .sort((a, b) => a.date.localeCompare(b.date)),
    }))
    .filter(c => c.points.length > 0)
  if (!charts.length) return <div className="empty">Nessuna misurazione registrata</div>

  return (
    <div className="chart-grid">
      {charts.map(c => {
        const show = (v: number) => c.format ? c.format(v) : `${plain(v)}${c.unit ? ` ${c.unit}` : ''}`
        return (
          <div key={c.label} className="card" style={{ padding: 16, minWidth: 0 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', gap: 10, marginBottom: 10, fontSize: '0.88rem' }}>
              <span style={{ fontWeight: 600 }}>{c.label}</span>
              <span style={{ color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>{show(c.points[c.points.length - 1].v)}</span>
            </div>
            {c.points.length < 2 ? <div className="empty" style={{ padding: '24px 0' }}>Una sola misura: l'andamento parte dalla seconda.</div> : (
              <div style={{ position: 'relative', height: 170 }}>
                <Line
                  aria-label={`Andamento: ${c.label}`} role="img"
                  data={{
                    labels: c.points.map(p => new Date(p.date).toLocaleDateString('it-IT', { day: '2-digit', month: 'short', year: '2-digit' })),
                    datasets: [{
                      label: c.label, data: c.points.map(p => p.v), borderColor: COLORS.trend, borderWidth: 2,
                      pointBackgroundColor: COLORS.trend, pointRadius: 4, pointHitRadius: 16,
                    }],
                  }}
                  options={{
                    responsive: true, maintainAspectRatio: false,
                    plugins: { legend: { display: false }, tooltip: { displayColors: false, callbacks: { label: ctx => show(ctx.parsed.y ?? 0) } } },
                    scales: {
                      x: { ticks: { color: COLORS.textMuted, font: { size: 11 }, maxTicksLimit: 5, maxRotation: 0 }, grid: { display: false } },
                      y: { grace: '10%', ticks: { color: COLORS.textMuted, font: { size: 11 }, maxTicksLimit: 5, callback: v => c.format ? c.format(Number(v)) : plain(Number(v)) }, grid: { color: COLORS.grid } },
                    },
                  }}
                />
              </div>
            )}
          </div>
        )
      })}
    </div>
  )
}
