import { Page, View, Text } from '@react-pdf/renderer'
import { C, S } from '../pdfStyles'
import SilhouettePdf from '../SilhouettePdf'
import { comparePaths, detailBox, fullBox, type DetailKey } from '../../silhouette/geometry'
import {
  DETAILS, ZONES, compareMeasures, detailDiffs, formatCm, formatDay, formatDiff, isSelectable, type ResolvedMeasures,
} from '../../silhouette/measures'

interface Props {
  athleteName: string
  reportDate: string
  pageNum: number
  current: ResolvedMeasures
  previous: ResolvedMeasures
  details: DetailKey[]
}

/** I font standard del PDF non hanno il segno meno tipografico. */
const pdfDiff = (d: number | null) => formatDiff(d).replace('−', '-')

export default function SilhouettePage({ athleteName, reportDate, pageNum, current, previous, details }: Props) {
  const { current: now, previous: before, diffs } = compareMeasures(current, previous)
  const paths = comparePaths(now, before)
  const shown = DETAILS.filter(d => details.includes(d.key) && isSelectable(d.key, diffs))
  const missing = ZONES.filter(z => diffs.find(d => d.zone === z.key)!.diff == null).map(z => z.label.toLowerCase())
  const cell = { fontFamily: 'Helvetica', fontSize: 8.5, color: '#333333', textAlign: 'right' as const }

  return (
    <Page size="A4" style={S.page}>
      <View style={S.sectionHeader}>
        <Text style={S.sectionTitle}>Evoluzione della forma</Text>
        <Text style={S.sectionAthleteLabel}>{athleteName} · {formatDay(reportDate)}</Text>
      </View>
      <Text style={S.introText}>
        La figura è costruita in scala reale a partire dalle misure rilevate. La figura piena mostra la data più recente,
        il contorno tratteggiato quella di confronto. È un'illustrazione proporzionata, non un ritratto.
      </Text>

      <View style={{ flexDirection: 'row', gap: 20, marginBottom: 14 }}>
        <View style={{ width: 200, alignItems: 'center' }}>
          <SilhouettePdf id="full" figure={paths.current} outline={paths.previous}
            box={fullBox(now, paths.current.pose)} width={190} height={370} />
        </View>

        <View style={{ flex: 1, justifyContent: 'center' }}>
          <View style={{ flexDirection: 'row', gap: 14, marginBottom: 12 }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <View style={{ width: 14, height: 8, backgroundColor: '#9090a8', borderRadius: 2 }} />
              <Text style={{ fontFamily: 'Helvetica', fontSize: 8.5 }}>{formatDay(current.date)}</Text>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: 5 }}>
              <View style={{ width: 14, borderBottomWidth: 1.2, borderBottomColor: '#0e7c8b', borderStyle: 'dashed' }} />
              <Text style={{ fontFamily: 'Helvetica', fontSize: 8.5 }}>{formatDay(previous.date)}</Text>
            </View>
          </View>

          {[{ label: 'Circonferenza (cm)', before: formatDay(previous.date), after: formatDay(current.date), diff: 'Differenza', head: true },
            ...diffs.map(d => ({ label: d.label, before: formatCm(d.before), after: formatCm(d.after), diff: pdfDiff(d.diff), head: false })),
          ].map(r => (
            <View key={r.label} style={{ flexDirection: 'row', paddingVertical: 5, borderBottomWidth: 0.7, borderBottomColor: C.border }}>
              {[r.label, r.before, r.after, r.diff].map((t, i) => (
                <Text key={i} style={{
                  ...cell, flex: i === 0 ? 1.5 : 1, textAlign: i === 0 ? 'left' : 'right',
                  ...(r.head ? { fontSize: 7, color: '#666666' } : {}),
                  ...(!r.head && i === 3 ? { fontFamily: 'Helvetica-Bold' } : {}),
                }}>{t}</Text>
              ))}
            </View>
          ))}
          {missing.length > 0 ? (
            <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: '#666666', marginTop: 8, lineHeight: 1.5 }}>
              Senza misura in entrambe le date, quindi senza confronto: {missing.join(', ')}.
            </Text>
          ) : null}
        </View>
      </View>

      {shown.length > 0 ? (
        <View wrap={false}>
          <Text style={S.chartTitle}>Dettagli ingranditi</Text>
          <View style={{ flexDirection: 'row', gap: 10 }}>
            {shown.map(d => (
              <View key={d.key} style={{ width: 162, borderWidth: 1, borderColor: C.border, borderRadius: 6, padding: 7 }}>
                <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 8.5, marginBottom: 5 }}>{d.label}</Text>
                <SilhouettePdf id={d.key} figure={paths.current} outline={paths.previous}
                  box={detailBox(now, paths.current.pose, d.key)} width={146} height={130} />
                <View style={{ marginTop: 6 }}>
                  {detailDiffs(d.key, diffs).map(x => (
                    <Text key={x.zone} style={{ fontFamily: 'Helvetica', fontSize: 8.5, marginTop: 2 }}>
                      {x.label}: {pdfDiff(x.diff)}
                    </Text>
                  ))}
                </View>
              </View>
            ))}
          </View>
        </View>
      ) : null}

      <View style={S.footer}>
        <Text style={S.footerText}>BioFrame · {athleteName}</Text>
        <Text style={S.footerText}>Pag. {pageNum}</Text>
      </View>
    </Page>
  )
}
