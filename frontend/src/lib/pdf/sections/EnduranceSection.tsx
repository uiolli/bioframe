import { View, Text, Svg, Rect, Circle } from '@react-pdf/renderer'
import { PRINT_LEVELS, S } from '../pdfStyles'
import type { EnduranceMeasurement } from '@shared/types'

// VO2max classification zones (general)
const VO2_ZONES = [
  { label: 'Molto scarso', max: 25, color: PRINT_LEVELS[0] },
  { label: 'Scarso',       max: 33, color: PRINT_LEVELS[1] },
  { label: 'Nella media',  max: 42, color: PRINT_LEVELS[2] },
  { label: 'Buona',        max: 52, color: PRINT_LEVELS[3] },
  { label: 'Eccellente',   max: 62, color: PRINT_LEVELS[4] },
  { label: 'Elite',        max: 80, color: PRINT_LEVELS[5] },
]

const GAUGE_W = 280
const VO2_MIN = 10
const VO2_MAX = 80

function markerX(vo2: number): number {
  const clamped = Math.max(VO2_MIN, Math.min(VO2_MAX, vo2))
  return ((clamped - VO2_MIN) / (VO2_MAX - VO2_MIN)) * GAUGE_W
}

interface Props { measurement: EnduranceMeasurement }

export default function EnduranceSection({ measurement: m }: Props) {
  const mx = markerX(m.vo2max)
  const zone = VO2_ZONES.find(z => m.vo2max < z.max) ?? VO2_ZONES[VO2_ZONES.length - 1]
  const zoneW = GAUGE_W / VO2_ZONES.length

  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={S.chartTitle}>VO2max — Classificazione capacita aerobica (ml/kg/min)</Text>
      <Svg width={GAUGE_W} height={36} viewBox={`0 0 ${GAUGE_W} 36`}>
        {VO2_ZONES.map((z, i) => (
          <Rect key={i} x={i * zoneW} y={4} width={zoneW} height={18} fill={z.color} />
        ))}
        <Circle cx={mx} cy={13} r={6} fill="#1a1a2e" />
        <Circle cx={mx} cy={13} r={3} fill="#ffffff" />
      </Svg>
      <View style={{ flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
        {VO2_ZONES.map((z, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            <View style={{ width: 8, height: 8, backgroundColor: z.color, borderRadius: 2 }} />
            <Text style={{ fontFamily: 'Helvetica', fontSize: 6.5, color: '#666666' }}>{z.label}</Text>
          </View>
        ))}
      </View>
      <Text style={{ fontFamily: 'Helvetica', fontSize: 8, color: '#555555', marginTop: 4 }}>
        VO2max {m.vo2max} ml/kg/min — {zone.label}
        {m.resting_hr != null ? `  ·  FC riposo: ${m.resting_hr} bpm` : ''}
      </Text>
    </View>
  )
}
