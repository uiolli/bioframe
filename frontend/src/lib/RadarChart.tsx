import { Radar } from 'react-chartjs-2'
import { Chart as ChartJS, RadialLinearScale, PointElement, LineElement, Filler, Tooltip } from 'chart.js'

ChartJS.register(RadialLinearScale, PointElement, LineElement, Filler, Tooltip)

interface Props { endo: number; meso: number; ecto: number }

export default function RadarChart({ endo, meso, ecto }: Props) {
  const data = {
    labels: ['Endomorfia', 'Mesomorfia', 'Ectomorfia'],
    datasets: [{
      data: [endo, meso, ecto],
      borderColor: '#f0b040',
      backgroundColor: 'rgba(240,176,64,0.15)',
      pointBackgroundColor: '#f0b040',
      borderWidth: 2,
      pointRadius: 5,
    }],
  }
  const options = {
    scales: {
      r: {
        min: 0, max: 10,
        ticks: { stepSize: 2, color: '#5a5a72', backdropColor: 'transparent' },
        grid: { color: '#2a2a35' },
        angleLines: { color: '#2a2a35' },
        pointLabels: { color: '#9090a8', font: { size: 12 } },
      },
    },
    plugins: { legend: { display: false } },
  }
  return (
    <div style={{ maxWidth: 320, margin: '0 auto' }}>
      <Radar data={data} options={options} />
    </div>
  )
}
