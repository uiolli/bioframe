import { Page, View, Text } from '@react-pdf/renderer'
import type { ReactNode } from 'react'
import { S } from './pdfStyles'

interface MetricDef {
  label: string
  value: string
  delta?: string
  deltaPositive?: boolean | null  // true=verde, false=rosso, null=grigio
}

interface TableCol { header: string; key: string }

interface Props {
  title: string
  athleteName: string
  reportDate: string
  pageNum: number
  introText: string
  metrics: MetricDef[]
  tableData: Record<string, string>[]
  tableCols: TableCol[]
  interpretationTitle?: string
  interpretationText: string
  visual?: ReactNode
  trendChart?: ReactNode
}

function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

export default function SectionPage({
  title, athleteName, reportDate, pageNum,
  introText, metrics, tableData, tableCols,
  interpretationTitle = 'Interpretazione del profilo', interpretationText, visual, trendChart,
}: Props) {
  return (
    <Page size="A4" style={S.page}>
      {/* Header */}
      <View style={S.sectionHeader}>
        <Text style={S.sectionTitle}>{title}</Text>
        <Text style={S.sectionAthleteLabel}>{athleteName} · {fmtDate(reportDate)}</Text>
      </View>

      {/* Intro */}
      <Text style={S.introText}>{introText}</Text>

      {/* Metrics row */}
      {metrics.length > 0 && (
        <View style={S.metricsRow}>
          {metrics.map((m, i) => (
            <View key={i} style={S.metricCard}>
              <Text style={S.metricVal}>{m.value}</Text>
              {m.delta ? (
                <Text style={[S.metricDelta, { color: m.deltaPositive === true ? '#2a8a2a' : m.deltaPositive === false ? '#c03030' : '#888888' }]}>
                  {m.delta}
                </Text>
              ) : null}
              <Text style={S.metricLabel}>{m.label}</Text>
            </View>
          ))}
        </View>
      )}

      {/* Domain-specific visual */}
      {visual}

      {/* Trend chart placeholder */}
      {trendChart}

      {/* History table */}
      {tableData.length > 0 && (
        <View style={S.table}>
          <View style={S.tableHeader}>
            {tableCols.map(col => (
              <Text key={col.key} style={S.tableHeaderCell}>{col.header}</Text>
            ))}
          </View>
          {tableData.map((row, i) => (
            <View key={i} style={[S.tableRow, i % 2 === 1 ? { backgroundColor: '#fafafa' } : {}]}>
              {tableCols.map(col => (
                <Text key={col.key} style={S.tableCell}>{row[col.key] ?? '-'}</Text>
              ))}
            </View>
          ))}
        </View>
      )}

      {/* Interpretation */}
      <View style={S.interpBox}>
        <Text style={S.interpTitle}>{interpretationTitle}</Text>
        <Text style={S.interpText}>{interpretationText}</Text>
      </View>

      {/* Footer */}
      <View style={S.footer}>
        <Text style={S.footerText}>BioFrame · {athleteName}</Text>
        <Text style={S.footerText}>Pag. {pageNum}</Text>
      </View>
    </Page>
  )
}
