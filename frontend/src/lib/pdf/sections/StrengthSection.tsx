import { View, Text, Svg, Rect } from '@react-pdf/renderer'
import { S, C } from '../pdfStyles'
import { fixed } from '../pdfFormat'
import { STRENGTH_STEPS, strengthLevel, type Lift } from '../../levels'
import type { StrengthMeasurement } from '@shared/types'

const W = 280

export default function StrengthSection({ measurement: m }: { measurement: StrengthMeasurement }) {
  const all: { name: string; lift: Lift; rel?: number | null }[] = [
    { name: 'Squat', lift: 'squat', rel: m.squat_rel }, { name: 'Panca', lift: 'bench', rel: m.bench_rel },
    { name: 'Stacco', lift: 'deadlift', rel: m.deadlift_rel }, { name: 'Lento avanti', lift: 'ohp', rel: m.ohp_rel },
  ]
  const lifts = all.flatMap(l => l.rel == null ? [] : [{ ...l, rel: l.rel }])
  if (lifts.length === 0) return null

  return (
    <View style={{ marginBottom: 12 }} wrap={false}>
      <Text style={S.chartTitle}>Forza relativa (massimale diviso peso corporeo)</Text>
      {lifts.map(({ name, lift, rel }) => {
        const steps = STRENGTH_STEPS[lift], scale = W / (steps[2] * 1.2)
        return (
          <View key={lift} style={{ marginBottom: 8, width: W }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 }}>
              <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 8, color: C.dark }}>{name}</Text>
              <Text style={{ fontFamily: 'Helvetica', fontSize: 8, color: C.muted }}>{fixed(rel, 2)} volte il peso — {strengthLevel(lift, rel)}</Text>
            </View>
            <Svg width={W} height={14} viewBox={`0 0 ${W} 14`}>
              <Rect x={0} y={4} width={W} height={6} fill="#ececf0" rx={3} />
              <Rect x={0} y={4} width={Math.min(rel * scale, W)} height={6} fill={C.dark} rx={3} />
              {steps.map(s => <Rect key={s} x={s * scale - 0.75} y={1} width={1.5} height={12} fill="#82829a" />)}
            </Svg>
          </View>
        )
      })}
      <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: C.muted }}>
        Le tre tacche segnano l'inizio dei livelli intermedio, avanzato ed élite. Soglie orientative, uguali per tutti.
      </Text>
    </View>
  )
}
