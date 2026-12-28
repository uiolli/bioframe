import { View, Text, Svg, Rect, Circle } from '@react-pdf/renderer'
import { PRINT_LEVELS, S } from '../pdfStyles'
import type { BodyCompositionMeasurement } from '@shared/types'

// WHO BMI 6 categories
const BMI_ZONES = [
  { label: 'Sottopeso', max: 18.5, color: PRINT_LEVELS[0] },
  { label: 'Normopeso', max: 25,   color: PRINT_LEVELS[1] },
  { label: 'Sovrappeso', max: 30,  color: PRINT_LEVELS[2] },
  { label: 'Obeso I',   max: 35,   color: PRINT_LEVELS[3] },
  { label: 'Obeso II',  max: 40,   color: PRINT_LEVELS[4] },
  { label: 'Obeso III', max: 60,   color: PRINT_LEVELS[5] },
]

const GAUGE_W = 280
const BMI_MIN = 10
const BMI_MAX = 50

function markerX(bmi: number): number {
  const clamped = Math.max(BMI_MIN, Math.min(BMI_MAX, bmi))
  return ((clamped - BMI_MIN) / (BMI_MAX - BMI_MIN)) * GAUGE_W
}

interface Props { measurement: BodyCompositionMeasurement }

export default function BodyCompSection({ measurement: m }: Props) {
  const mx = markerX(m.bmi)
  const bmiCat = BMI_ZONES.find(z => m.bmi < z.max)?.label ?? 'Obeso III'
  const zoneW = GAUGE_W / BMI_ZONES.length

  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={S.chartTitle}>Indice di Massa Corporea (BMI) — Classificazione OMS</Text>
      <Svg width={GAUGE_W} height={44} viewBox={`0 0 ${GAUGE_W} 44`}>
        {/* Color bands */}
        {BMI_ZONES.map((z, i) => (
          <Rect key={i} x={i * zoneW} y={8} width={zoneW} height={20} fill={z.color} />
        ))}
        {/* Marker */}
        <Circle cx={mx} cy={18} r={6} fill="#1a1a2e" />
        <Circle cx={mx} cy={18} r={3} fill="#ffffff" />
        {/* Value label background */}
        <Rect x={Math.max(0, Math.min(mx - 14, GAUGE_W - 28))} y={30} width={28} height={11} rx={3} fill="#1a1a2e" />
      </Svg>
      <View style={{ flexDirection: 'row', gap: 6, marginTop: 4, flexWrap: 'wrap' }}>
        {BMI_ZONES.map((z, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            <View style={{ width: 8, height: 8, backgroundColor: z.color, borderRadius: 2 }} />
            <Text style={{ fontFamily: 'Helvetica', fontSize: 6.5, color: '#666666' }}>
              {z.label}
            </Text>
          </View>
        ))}
      </View>
      <Text style={{ fontFamily: 'Helvetica', fontSize: 8, color: '#555555', marginTop: 4 }}>
        BMI {m.bmi.toFixed(1)} — {bmiCat}  ·  Grasso {m.body_fat_pct.toFixed(1)}%  ·  Massa magra {m.lean_mass_kg.toFixed(1)} kg
      </Text>
    </View>
  )
}
