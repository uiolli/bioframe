import { Page, View, Text } from '@react-pdf/renderer'
import { TREND_LABELS, type Trend } from './interpretations'
import PdfFooter from './PdfFooter'
import { S, C } from './pdfStyles'
import { sectionLabel } from '../reportSections'
import { formatDay } from '../silhouette/measures'
import type { Athlete, Center } from '@shared/types'

export interface DomainSummary { key: string; keyValue: string; trend: Trend; oneLiner: string }

interface Props {
  athlete: Athlete
  reportDate: string
  center: Center | null
  domains: DomainSummary[]
  overallText: string
}

export default function ClosingPage({ athlete, reportDate, center, domains, overallText }: Props) {
  const pairs: DomainSummary[][] = []
  for (let i = 0; i < domains.length; i += 2) pairs.push(domains.slice(i, i + 2))

  return (
    <Page size="A4" style={S.page}>
      <View style={S.sectionHeader}>
        <Text style={S.sectionTitle}>Profilo Atletico Complessivo</Text>
        <Text style={S.sectionAthleteLabel}>{athlete.name} · {formatDay(reportDate)}</Text>
      </View>

      {/* Domain summary grid — 2 columns */}
      {pairs.map((pair, pi) => (
        <View key={pi} wrap={false} style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
          {pair.map(d => (
            <View key={d.key} style={{ flex: 1, border: '1pt solid #dddddd', borderRadius: 6, padding: 10 }}>
              <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: C.muted, textTransform: 'uppercase', marginBottom: 3 }}>
                {sectionLabel(d.key)}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
                <Text style={{ fontFamily: 'Times-Bold', fontSize: 11, color: C.dark }}>{d.keyValue}</Text>
                <Text style={{ fontFamily: 'Helvetica', fontSize: 7.5, color: C.muted }}>{TREND_LABELS[d.trend]}</Text>
              </View>
              <Text style={{ fontFamily: 'Helvetica', fontSize: 7.5, color: '#666666', marginTop: 2, lineHeight: 1.4 }}>{d.oneLiner}</Text>
            </View>
          ))}
          {pair.length === 1 && <View style={{ flex: 1 }} />}
        </View>
      ))}

      {/* Evolutionary synthesis */}
      <View style={[S.interpBox, { marginTop: 8 }]} wrap={false}>
        <Text style={S.interpTitle}>Sintesi evolutiva</Text>
        <Text style={S.interpText}>{overallText}</Text>
      </View>

      {/* Trainer notes area */}
      <View style={{ border: '1pt dashed #cccccc', borderRadius: 6, padding: 12, marginTop: 10 }} wrap={false}>
        <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: C.muted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>
          Note del preparatore
        </Text>
        {[0, 1, 2].map(i => (
          <View key={i} style={{ borderBottomWidth: 1, borderBottomColor: '#eeeeee', marginBottom: 14 }} />
        ))}
      </View>

      <PdfFooter center={center} last />
    </Page>
  )
}
