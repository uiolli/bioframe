import { View, Text, Svg, Rect, Circle } from '@react-pdf/renderer'
import { PRINT_LEVELS, S } from '../pdfStyles'
import { bandPosition, type Band } from '../../levels'

const W = 280

/** Scala a fasce larghe uguali con il valore dell'atleta. */
export default function LevelGauge({ title, value, bands, caption }: { title: string; value: number; bands: Band[]; caption: string }) {
  const x = Math.min(Math.max(bandPosition(value, bands) * W, 6), W - 6), w = W / bands.length
  return (
    <View style={{ marginBottom: 12 }} wrap={false}>
      <Text style={S.chartTitle}>{title}</Text>
      <Svg width={W} height={26} viewBox={`0 0 ${W} 26`}>
        {bands.map((b, i) => <Rect key={b.label} x={i * w} y={4} width={w} height={18} fill={PRINT_LEVELS[i]} />)}
        <Circle cx={x} cy={13} r={6} fill="#1a1a2e" stroke="#ffffff" strokeWidth={1} />
        <Circle cx={x} cy={13} r={3} fill="#ffffff" />
      </Svg>
      <View style={{ flexDirection: 'row', width: W, marginTop: 2 }}>
        {bands.map((b, i) => (
          <Text key={b.label} style={{ width: w, textAlign: 'center', fontFamily: 'Helvetica', fontSize: 6.5, color: '#666666' }}>
            {b.label}{'\n'}{b.max === Infinity ? `da ${bands[i - 1].max}` : `sotto ${String(b.max).replace('.', ',')}`}
          </Text>
        ))}
      </View>
      <Text style={{ fontFamily: 'Helvetica', fontSize: 8, color: '#555555', marginTop: 5 }}>{caption}</Text>
    </View>
  )
}
