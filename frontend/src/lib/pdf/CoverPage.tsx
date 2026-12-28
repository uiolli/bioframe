import { Page, View, Text, Image } from '@react-pdf/renderer'
import PdfFooter from './PdfFooter'
import { S, C } from './pdfStyles'
import { ageOn } from '../dateTime'
import { sectionLabel } from '../reportSections'
import { formatDay } from '../silhouette/measures'
import type { Athlete, Center } from '@shared/types'

interface Props {
  athlete: Athlete
  sections: string[]
  reportDate: string
  center: Center | null
}

export default function CoverPage({ athlete, sections, reportDate, center }: Props) {
  const age = ageOn(athlete.birth_date, reportDate)
  const born = athlete.sex === 'M' ? 'Nato il' : athlete.sex === 'F' ? 'Nata il' : 'Data di nascita'
  const meta = [
    athlete.birth_date && `${born} ${formatDay(athlete.birth_date)}`,
    age !== null && `${age} anni`,
    athlete.sport,
  ].filter(Boolean).join('  ·  ')

  return (
    <Page size="A4" style={S.page}>
      {/* Header */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', borderBottomWidth: 2, borderBottomColor: C.dark, paddingBottom: 10, marginBottom: 24 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12, flex: 1, paddingRight: 16 }}>
          {center?.logo ? <Image src={center.logo} style={{ height: 48, maxWidth: 150, objectFit: 'contain', objectPosition: 'left' }} /> : null}
          <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 13, color: C.dark, flex: 1 }}>{center?.name ?? ''}</Text>
        </View>
        <Text style={{ fontFamily: 'Helvetica', fontSize: 8, color: C.muted }}>{formatDay(reportDate)}</Text>
      </View>

      {/* Title */}
      <Text style={{ fontFamily: 'Times-Bold', fontSize: 26, color: C.dark, marginBottom: 4 }}>Report Atletico</Text>
      <Text style={{ fontFamily: 'Helvetica', fontSize: 10, color: C.muted, marginBottom: 28 }}>Analisi delle performance e profilo fisico</Text>

      {/* Athlete box */}
      <View style={{ backgroundColor: C.bg, borderRadius: 8, padding: 16, marginBottom: 28 }}>
        <Text style={{ fontFamily: 'Times-Bold', fontSize: 18, color: C.dark, marginBottom: 6 }}>{athlete.name}</Text>
        <Text style={{ fontFamily: 'Helvetica', fontSize: 9, color: '#666666', lineHeight: 1.8 }}>{meta}</Text>
      </View>

      {/* Sections list */}
      <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 7, color: C.muted, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 10 }}>
        Sezioni incluse in questo report
      </Text>
      <View style={{ borderTopWidth: 1, borderTopColor: C.border, paddingTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {sections.map(s => (
          <View key={s} style={{ backgroundColor: C.dark, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 }}>
            <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: '#ffffff' }}>{sectionLabel(s)}</Text>
          </View>
        ))}
      </View>

      {/* Footer */}
      <PdfFooter center={center} />
    </Page>
  )
}
