import { Radar } from 'react-chartjs-2'
import { Chart as ChartJS, RadialLinearScale, PointElement, LineElement, Filler, Tooltip } from 'chart.js'

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip)

interface Props {
  triceps_mm: number
  subscapular_mm: number
  suprailiac_mm: number
  calf_mm: number
}

// Clockwise from top: Tricipite → Sottoscapolare → Soprailiacale → Polpaccio med.
const VERTEX_COLORS = ['#e05252', '#f0b040', '#4a8fdd', '#ab6be0'] as const

export default function SkinfoldRadar({ triceps_mm, subscapular_mm, suprailiac_mm, calf_mm }: Props) {
  const max = Math.max(Math.ceil(Math.max(triceps_mm, subscapular_mm, suprailiac_mm, calf_mm) / 10) * 10, 20)

  const data = {
    labels: ['TRICIPITE', 'SOTTOSCAPOLARE', 'SOPRAILIACALE', 'POLPACCIO MED.'],
    datasets: [{
      data: [triceps_mm, subscapular_mm, suprailiac_mm, calf_mm],
      borderColor: '#ab6be0',
      backgroundColor: 'rgba(171,107,224,0.12)',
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
        min: 0,
        max,
        ticks: { stepSize: max / 4, color: '#5a5a72', backdropColor: 'transparent' },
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
