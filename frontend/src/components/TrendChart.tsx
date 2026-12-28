import { Line } from 'react-chartjs-2'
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
      tension: 0.3,
      pointRadius: 4,
      spanGaps: true, // unisce i punti oltre le misurazioni senza valore
    })),
  }

  const options = {
    responsive: true,
    plugins: {
      legend: { labels: { color: '#9090a8', font: { size: 11 } } },
    },
    scales: {
      x: { ticks: { color: '#5a5a72', font: { size: 10 } }, grid: { color: '#2a2a35' } },
      y: {
        ticks: { color: '#5a5a72', font: { size: 10 } },
        grid: { color: '#2a2a35' },
        title: yLabel ? { display: true, text: yLabel, color: '#5a5a72', font: { size: 10 } } : undefined,
      },
    },
  }

  if (dates.length < 2) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
        Inserisci almeno 2 misurazioni per visualizzare il grafico di andamento
      </div>
    )
  }

  return (
    <div style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', borderRadius: 'var(--radius-lg)', padding: 16 }}>
      <Line data={data} options={options} />
    </div>
  )
}
