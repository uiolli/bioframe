import { View, Text } from '@react-pdf/renderer'
import { S } from './pdfStyles'
import { centerAddress, centerContacts } from '../center'
import type { Center } from '@shared/types'

/** Ripetuto su ogni pagina reale, anche quando una sezione ne occupa più di una. */
export default function PdfFooter({ center, last }: { center: Center | null; last?: boolean }) {
  const lines = center ? [[center.name, centerAddress(center)].filter(Boolean).join(' · '), centerContacts(center)].filter(Boolean) : []
  return (
    <View style={S.footer} fixed>
      <View style={{ flex: 1, paddingRight: 16 }}>
        {lines.map((t, i) => <Text key={i} style={S.footerText}>{t}</Text>)}
        {last ? <Text style={S.footerText}>Realizzato con BioFrame</Text> : null}
      </View>
      <Text style={S.footerText} render={({ pageNumber, totalPages }) => `Pag. ${pageNumber} di ${totalPages}`} />
    </View>
  )
}
