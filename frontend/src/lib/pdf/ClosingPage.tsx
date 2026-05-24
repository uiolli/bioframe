import { Page, View, Text } from '@react-pdf/renderer'
import { S, C } from './pdfStyles'
import type { Athlete } from '@shared/types'

const SECTION_LABELS: Record<string, string> = {
  somatotype: 'Somatotipo',
  bodyComposition: 'Composizione corporea',
  strength: 'Forza massimale',
  endurance: 'Resistenza aerobica',
  flexibility: 'Flessibilita',
  speed: 'Velocita e potenza',
  running: 'Running',
  anthropometry: 'Antropometria',
  wellness: 'Wellness',
  strongfirst: 'StrongFirst',
}

function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

interface DomainSummary {
  key: string
  keyValue: string
  trend: 'up' | 'down' | 'stable'
  oneLiner: string
}

interface Props {
  athlete: Athlete
  reportDate: string
  pageNum: number
  domains: DomainSummary[]
  overallText: string
}

export default function ClosingPage({ athlete, reportDate, pageNum, domains, overallText }: Props) {
  const pairs: DomainSummary[][] = []
  for (let i = 0; i < domains.length; i += 2) pairs.push(domains.slice(i, i + 2))

  return (
    <Page size="A4" style={S.page}>
      <View style={S.sectionHeader}>
        <Text style={S.sectionTitle}>Profilo Atletico Complessivo</Text>
        <Text style={S.sectionAthleteLabel}>{athlete.name} · {fmtDate(reportDate)}</Text>
      </View>

      {/* Domain summary grid — 2 columns */}
      {pairs.map((pair, pi) => (
        <View key={pi} style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
          {pair.map(d => (
            <View key={d.key} style={{ flex: 1, border: '1pt solid #dddddd', borderRadius: 6, padding: 10 }}>
              <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: C.muted, textTransform: 'uppercase', marginBottom: 3 }}>
                {SECTION_LABELS[d.key] ?? d.key}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
                <Text style={{ fontFamily: 'Times-Bold', fontSize: 11, color: C.dark }}>{d.keyValue}</Text>
                <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 10, color: d.trend === 'up' ? C.green : d.trend === 'down' ? C.red : C.muted }}>
                  {d.trend === 'up' ? '+' : d.trend === 'down' ? '-' : '='}
                </Text>
              </View>
              <Text style={{ fontFamily: 'Helvetica', fontSize: 7.5, color: '#666666', marginTop: 2, lineHeight: 1.4 }}>{d.oneLiner}</Text>
            </View>
          ))}
          {pair.length === 1 && <View style={{ flex: 1 }} />}
        </View>
      ))}

      {/* Evolutionary synthesis */}
      <View style={[S.interpBox, { marginTop: 8 }]}>
        <Text style={S.interpTitle}>Sintesi evolutiva</Text>
        <Text style={S.interpText}>{overallText}</Text>
      </View>

      {/* Trainer notes area */}
      <View style={{ border: '1pt dashed #cccccc', borderRadius: 6, padding: 12, marginTop: 10 }}>
        <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: C.muted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>
          Note del preparatore
        </Text>
        {[0, 1, 2].map(i => (
          <View key={i} style={{ borderBottomWidth: 1, borderBottomColor: '#eeeeee', marginBottom: 14 }} />
        ))}
      </View>

      <View style={S.footer}>
        <Text style={S.footerText}>BioFrame · {athlete.name} · {fmtDate(reportDate)}</Text>
        <Text style={S.footerText}>Pag. {pageNum} — Fine report</Text>
      </View>
    </Page>
  )
}
