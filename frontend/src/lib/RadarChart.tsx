import { Radar } from 'react-chartjs-2'
import { COLORS } from './palette'
import { Chart as ChartJS, RadialLinearScale, PointElement, LineElement, Filler, Tooltip } from 'chart.js'

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip)

interface Props { endo: number; meso: number; ecto: number }

// Vertex order matches Somatochart: Meso top, Ecto lower-right, Endo lower-left
const VERTEX_COLORS = [COLORS.muscle, COLORS.bone, COLORS.fat] as const

export default function RadarChart({ endo, meso, ecto }: Props) {
  const data = {
    labels: ['MESOMORFIA', 'ECTOMORFIA', 'ENDOMORFIA'],
    datasets: [{
      data: [meso, ecto, endo],
      borderColor: COLORS.trend,
      backgroundColor: COLORS.trend + '1f',
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      pointBackgroundColor: VERTEX_COLORS as any,
      borderWidth: 2,
      pointRadius: 5,
    }],
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const options: any = {
    maintainAspectRatio: false,
    scales: {
      r: {
        min: 0, max: 9,
        ticks: { stepSize: 3, color: COLORS.textMuted, backdropColor: 'transparent' },
        grid: { color: COLORS.grid },
        angleLines: { color: COLORS.grid },
        pointLabels: {
          color: COLORS.textSecondary,
          font: { size: 10, weight: 'bold', family: "'Inter Variable', sans-serif" },
        },
      },
    },
    layout: { padding: 16 },
    plugins: { legend: { display: false } },
  }

  return (
    <div style={{ position: 'relative', height: 300 }}>
      <Radar data={data} options={options} />
    </div>
  )
}
