import { StyleSheet } from '@react-pdf/renderer'

export const C = {
  dark:  '#1a1a2e',
  muted: '#6b6b7a',
  border: '#e0e0e8',
  bg:    '#f4f4f8',
  // Stessi significati dell'app (lib/palette.ts), in tonalità leggibili sul bianco
  endo:  '#d9540f',
  meso:  '#2272c3',
  ecto:  '#00876d',
}

/** Fasce ordinate (BMI, VO2max): una sola tinta, dalla più chiara alla più scura. */
export const PRINT_LEVELS = ['#e0e0e8', '#c4c4d0', '#a4a4b4', '#82829a', '#5c5c74', '#1a1a2e']

export const S = StyleSheet.create({
  page: {
    fontFamily: 'Times-Roman',
    fontSize: 10,
    color: C.dark,
    paddingTop: 36,
    paddingBottom: 60, // lascia posto al piè di pagina su tre righe
    paddingHorizontal: 44,
    backgroundColor: '#ffffff',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    borderBottomWidth: 2,
    borderBottomColor: C.dark,
    paddingBottom: 6,
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: 'Times-Bold',
    fontSize: 15,
    color: C.dark,
  },
  sectionAthleteLabel: {
    fontFamily: 'Helvetica',
    fontSize: 7,
    color: C.muted,
  },
  introText: {
    fontFamily: 'Times-Italic',
    fontSize: 8.5,
    color: '#444444',
    lineHeight: 1.7,
    borderLeftWidth: 3,
    borderLeftColor: C.dark,
    paddingLeft: 8,
    marginBottom: 12,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  metricCard: {
    flex: 1,
    border: '1pt solid #dddddd',
    borderRadius: 6,
    padding: 8,
    alignItems: 'center',
  },
  metricVal: {
    fontFamily: 'Times-Bold',
    fontSize: 18,
    color: C.dark,
  },
  metricDelta: {
    fontFamily: 'Helvetica',
    fontSize: 8,
    marginTop: 2,
  },
  metricLabel: {
    fontFamily: 'Helvetica',
    fontSize: 7,
    color: C.muted,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  chartArea: {
    border: '1pt solid #e0e0e8',
    borderRadius: 6,
    padding: 10,
    marginBottom: 12,
  },
  chartTitle: {
    fontFamily: 'Helvetica',
    fontSize: 7,
    color: C.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
  },
  table: {
    marginBottom: 12,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: C.bg,
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#dddddd',
  },
  tableHeaderCell: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 7,
    color: '#444444',
    textTransform: 'uppercase',
    flex: 1,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  tableCell: {
    fontFamily: 'Helvetica',
    fontSize: 7.5,
    color: '#333333',
    flex: 1,
  },
  interpBox: {
    backgroundColor: C.bg,
    borderRadius: 6,
    padding: 12,
    marginBottom: 12,
  },
  interpTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 7,
    color: C.muted,
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 6,
  },
  interpText: {
    fontFamily: 'Helvetica',
    fontSize: 8.5,
    color: '#333333',
    lineHeight: 1.7,
  },
  footer: {
    position: 'absolute',
    bottom: 18,
    left: 44,
    right: 44,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#eeeeee',
    paddingTop: 6,
  },
  footerText: {
    fontFamily: 'Helvetica',
    fontSize: 7,
    // Niente lineHeight: con il numero di pagina dinamico react-pdf non disegna più il piè di pagina
    color: '#6b6b7a',
    marginBottom: 2,
  },
  visualRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  visualBox: {
    flex: 1,
    border: '1pt solid #e0e0e8',
    borderRadius: 6,
    padding: 8,
    alignItems: 'center',
    height: 180,
  },
  visualTitle: {
    fontFamily: 'Helvetica',
    fontSize: 7,
    color: C.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
  },
})
