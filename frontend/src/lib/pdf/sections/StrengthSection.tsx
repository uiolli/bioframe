import { View, Text, Svg, Rect } from '@react-pdf/renderer'
import { S, C } from '../pdfStyles'
import type { StrengthMeasurement } from '@shared/types'

// Relative strength benchmarks (×BW): [principiante, intermedio, avanzato, elite]
const BENCHMARKS: Record<string, [number, number, number, number]> = {
  squat:    [0.75, 1.25, 1.75, 2.25],
  bench:    [0.5,  0.75, 1.25, 1.5],
  deadlift: [1.0,  1.5,  2.0,  2.5],
  ohp:      [0.35, 0.55, 0.75, 1.0],
}

interface Props { measurement: StrengthMeasurement }

export default function StrengthSection({ measurement: m }: Props) {
  const lifts = [
    { name: 'Squat', rel: m.squat_rel, key: 'squat' },
    { name: 'Panca', rel: m.bench_rel, key: 'bench' },
    { name: 'Stacco', rel: m.deadlift_rel, key: 'deadlift' },
    { name: 'OHP', rel: m.ohp_rel, key: 'ohp' },
  ].filter(l => l.rel != null)

  if (lifts.length === 0) return null

  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={S.chartTitle}>Forza relativa (moltiplicatore del peso corporeo)</Text>
      {lifts.map(l => {
        const [p, i, a, e] = BENCHMARKS[l.key]
        const maxScale = e * 1.1
        const barW = Math.min((l.rel! / maxScale) * 280, 280)
        const level = l.rel! >= e ? 'Elite' : l.rel! >= a ? 'Avanzato' : l.rel! >= i ? 'Intermedio' : 'Principiante'
        return (
          <View key={l.key} style={{ marginBottom: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 }}>
              <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 8, color: C.dark }}>{l.name}</Text>
              <Text style={{ fontFamily: 'Helvetica', fontSize: 8, color: C.muted }}>{l.rel!.toFixed(2)}x BW — {level}</Text>
            </View>
            <Svg width={280} height={14} viewBox="0 0 280 14">
              {/* Background bar */}
              <Rect x={0} y={4} width={280} height={6} fill="#f0f0f0" rx={3} />
              {/* Value bar */}
              <Rect x={0} y={4} width={barW} height={6} fill={C.dark} rx={3} />
              {/* Benchmark markers */}
              {[p, i, a, e].map((bm, bi) => (
                <Rect key={bi} x={(bm / maxScale) * 280 - 0.5} y={2} width={1} height={10} fill="#aaaaaa" />
              ))}
            </Svg>
          </View>
        )
      })}
      <View style={{ flexDirection: 'row', gap: 12, marginTop: 4 }}>
        {['Principiante', 'Intermedio', 'Avanzato', 'Elite'].map(lvl => (
          <View key={lvl} style={{ flexDirection: 'row', alignItems: 'center', gap: 3 }}>
            <View style={{ width: 6, height: 6, backgroundColor: '#aaaaaa', borderRadius: 1 }} />
            <Text style={{ fontFamily: 'Helvetica', fontSize: 6.5, color: '#888888' }}>{lvl}</Text>
          </View>
        ))}
      </View>
    </View>
  )
}
