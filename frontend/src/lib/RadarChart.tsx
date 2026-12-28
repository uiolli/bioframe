import { Radar } from 'react-chartjs-2'
import { Chart as ChartJS, RadialLinearScale, PointElement, LineElement, Filler, Tooltip } from 'chart.js'

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip)

interface Props { endo: number; meso: number; ecto: number }

// Vertex order matches Somatochart: Meso top, Ecto lower-right, Endo lower-left
const VERTEX_COLORS = ['#f0b040', '#4a8fdd', '#e05252'] as const

export default function RadarChart({ endo, meso, ecto }: Props) {
  const data = {
    labels: ['MESOMORFIA', 'ECTOMORFIA', 'ENDOMORFIA'],
    datasets: [{
      data: [meso, ecto, endo],
      borderColor: '#f0b040',
      backgroundColor: 'rgba(240,176,64,0.12)',
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      pointBackgroundColor: VERTEX_COLORS as any,
      borderWidth: 2,
      pointRadius: 5,
    }],
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const options: any = {
    scales: {
      r: {
        min: 0, max: 9,
        ticks: { stepSize: 3, color: '#5a5a72', backdropColor: 'transparent' },
        grid: { color: '#2a2a35' },
        angleLines: { color: '#2a2a35' },
        pointLabels: {
          color: (ctx: { index: number }) => VERTEX_COLORS[ctx.index] ?? '#9090a8',
          font: { size: 10, weight: 'bold', family: "'Inter', sans-serif" },
        },
      },
    },
    layout: { padding: 16 },
    plugins: { legend: { display: false } },
  }

  return (
    <div style={{ width: '100%' }}>
      <Radar data={data} options={options} />
    </div>
  )
}
