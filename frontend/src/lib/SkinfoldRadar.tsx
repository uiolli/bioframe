import { Radar } from 'react-chartjs-2'
import { COLORS } from './palette'
import { Chart as ChartJS, RadialLinearScale, PointElement, LineElement, Filler, Tooltip } from 'chart.js'

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip)

interface Props {
  triceps_mm: number
  subscapular_mm: number
  suprailiac_mm: number
  calf_mm: number
}

export default function SkinfoldRadar({ triceps_mm, subscapular_mm, suprailiac_mm, calf_mm }: Props) {
  const max = Math.max(Math.ceil(Math.max(triceps_mm, subscapular_mm, suprailiac_mm, calf_mm) / 10) * 10, 20)

  const data = {
    labels: ['TRICIPITE', 'SOTTOSCAPOLARE', 'SOPRAILIACALE', 'POLPACCIO MED.'],
    datasets: [{
      data: [triceps_mm, subscapular_mm, suprailiac_mm, calf_mm],
      borderColor: COLORS.fat,
      backgroundColor: COLORS.fat + '1f',
      pointBackgroundColor: COLORS.fat,
      borderWidth: 2,
      pointRadius: 5,
    }],
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const options: any = {
    maintainAspectRatio: false,
    scales: {
      r: {
        min: 0,
        max,
        ticks: { stepSize: max / 4, color: COLORS.textMuted, backdropColor: 'transparent' },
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
