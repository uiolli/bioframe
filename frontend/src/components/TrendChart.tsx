import { Line } from 'react-chartjs-2'
import { COLORS } from '../lib/palette'
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  PointElement, LineElement, Tooltip, Legend,
} from 'chart.js'

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Tooltip, Legend)

export interface Series {
  label: string
  data: (number | null)[]
  color: string
}

interface Props {
  dates: string[]
  series: Series[]
  yLabel?: string
}

export default function TrendChart({ dates, series, yLabel }: Props) {
  const labels = dates.map(d => new Date(d).toLocaleDateString('it-IT', { day: '2-digit', month: 'short' }))

  const data = {
    labels,
    datasets: series.map(s => ({
      label: s.label,
      data: s.data,
      borderColor: s.color,
      backgroundColor: s.color + '22',
      pointBackgroundColor: s.color,
      borderWidth: 2,
      pointRadius: 4,
      spanGaps: true, // unisce i punti oltre le misurazioni senza valore
    })),
  }

  const options = {
    responsive: true,
    maintainAspectRatio: false,
    plugins: {
      legend: { labels: { color: COLORS.textSecondary, font: { size: 12 }, usePointStyle: true, pointStyle: 'circle' as const, boxHeight: 8 } },
    },
    scales: {
      x: { ticks: { color: COLORS.textMuted, font: { size: 11 } }, grid: { display: false } },
      y: {
        ticks: { color: COLORS.textMuted, font: { size: 11 } },
        grid: { color: COLORS.grid },
        title: yLabel ? { display: true, text: yLabel, color: COLORS.textMuted, font: { size: 11 } } : undefined,
      },
    },
  }

  if (dates.length < 2) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-secondary)', fontSize: '0.85rem' }}>
        Inserisci almeno 2 misurazioni per visualizzare il grafico di andamento
      </div>
    )
  }

  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 16 }}>
      <div style={{ position: 'relative', height: 300 }}><Line data={data} options={options} /></div>
    </div>
  )
}
