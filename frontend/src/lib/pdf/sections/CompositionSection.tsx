import { View, Text } from '@react-pdf/renderer'
import { C, S } from '../pdfStyles'
import { compositionRows, kgDiff, num } from '../../composition'
import { formatDay } from '../../silhouette/measures'
import type { SomatotypeMeasurement } from '@shared/types'

interface Props { measurement: SomatotypeMeasurement; previous?: SomatotypeMeasurement }

/** I font standard del PDF non hanno il segno meno tipografico. */
const pdfText = (s: string) => s.replace('−', '-')

export default function CompositionSection({ measurement, previous }: Props) {
  const rows = compositionRows(measurement, previous)
  const lines = [
    { key: 'head', color: '', cells: ['', 'kg', '% del peso', previous ? `dal ${formatDay(previous.date)}` : ''] },
    ...rows.map(r => ({ key: r.key, color: r.print, cells: [r.label, num(r.kg), num(r.pct), previous ? kgDiff(r.diff) : ''] })),
  ]
  return (
    <View style={S.chartArea} wrap={false}>
      <Text style={S.chartTitle}>Le 4 parti del peso — {num(measurement.weight_kg)} kg, {formatDay(measurement.date)}</Text>
      <View style={{ flexDirection: 'row', gap: 1.5, height: 26, marginBottom: 8 }}>
        {rows.map(r => (
          <View key={r.key} style={{ flexGrow: r.kg, flexBasis: 0, backgroundColor: r.print, alignItems: 'center', justifyContent: 'center' }}>
            <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 9, color: r.key === 'residual_kg' ? C.dark : '#ffffff' }}>
              {r.pct >= 6 ? `${Math.round(r.pct)}%` : ''}
            </Text>
          </View>
        ))}
      </View>
      {lines.map(l => (
        <View key={l.key} style={{ flexDirection: 'row', alignItems: 'center', paddingVertical: 4, borderBottomWidth: 0.7, borderBottomColor: C.border }}>
          <View style={{ width: 8, height: 8, borderRadius: 2, marginRight: 6, backgroundColor: l.color || '#ffffff' }} />
          {l.cells.map((t, i) => (
            <Text key={i} style={{
              flex: i === 0 ? 1.4 : 1, textAlign: i === 0 ? 'left' : 'right', fontFamily: 'Helvetica',
              fontSize: l.color ? 9 : 7, color: l.color ? '#333333' : '#666666',
            }}>{pdfText(t)}</Text>
          ))}
        </View>
      ))}
    </View>
  )
}
