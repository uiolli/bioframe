import { View, Text, Svg, Polygon, Circle } from '@react-pdf/renderer'
import { C, S } from '../pdfStyles'
import { withUnit } from '../pdfFormat'
import { REPORT_TEXTS } from '../reportTexts'
import type { SomatotypeMeasurement } from '@shared/types'
import SilhouettePdf from '../SilhouettePdf'
import { figure, fullBox, type FigureMeasures } from '../../silhouette/geometry'

// Somatochart vertex coords (viewBox 0 0 300 290)
const V = { endo: { x: 57, y: 240 }, meso: { x: 150, y: 30 }, ecto: { x: 243, y: 240 } }

function somatoPoint(endo: number, meso: number, ecto: number) {
  const sum = endo + meso + ecto || 1
  const e = endo / sum, m = meso / sum, ec = ecto / sum
  return {
    x: e * V.endo.x + m * V.meso.x + ec * V.ecto.x,
    y: e * V.endo.y + m * V.meso.y + ec * V.ecto.y,
  }
}

function innerTriPoints(t: number): string {
  return [
    [V.endo.x + (V.meso.x - V.endo.x) * t, V.endo.y + (V.meso.y - V.endo.y) * t],
    [V.meso.x + (V.ecto.x - V.meso.x) * t, V.meso.y + (V.ecto.y - V.meso.y) * t],
    [V.ecto.x + (V.endo.x - V.ecto.x) * t, V.ecto.y + (V.endo.y - V.ecto.y) * t],
  ].map(([x, y]) => `${x},${y}`).join(' ')
}

interface Props { measurement: SomatotypeMeasurement; figure: FigureMeasures }

export default function SomatotypeSection({ measurement: m, figure: fig }: Props) {
  const { endo, meso, ecto, category } = m
  const top = [
    { name: 'la mesomorfia', value: meso, where: 'il vertice in alto' },
    { name: "l'endomorfia", value: endo, where: 'il vertice in basso a sinistra' },
    { name: "l'ectomorfia", value: ecto, where: 'il vertice in basso a destra' },
  ].reduce((a, b) => b.value > a.value ? b : a)
  const pt = somatoPoint(endo, meso, ecto)
  const paths = figure(fig)
  const texts = REPORT_TEXTS.somatotype

  return (
    <View>
      {/* Somatochart + Silhouette row */}
      <View style={S.visualRow}>
        {/* Somatochart box */}
        <View style={S.visualBox}>
          <Text style={S.visualTitle}>Somatochart</Text>
          <Svg width={130} height={130} viewBox="0 0 300 290">
            {/* Outer triangle */}
            <Polygon
              points={`${V.endo.x},${V.endo.y} ${V.meso.x},${V.meso.y} ${V.ecto.x},${V.ecto.y}`}
              fill="#fafafa" stroke="#1a1a2e" strokeWidth={1.5}
            />
            {/* Inner grid */}
            <Polygon points={innerTriPoints(0.33)} fill="none" stroke="#dddddd" strokeWidth={0.6} />
            <Polygon points={innerTriPoints(0.67)} fill="none" stroke="#dddddd" strokeWidth={0.6} />
            {/* Vertex dots */}
            <Circle cx={V.endo.x} cy={V.endo.y} r={5} fill={C.endo} />
            <Circle cx={V.meso.x} cy={V.meso.y} r={5} fill={C.meso} />
            <Circle cx={V.ecto.x} cy={V.ecto.y} r={5} fill={C.ecto} />
            {/* Athlete dot */}
            <Circle cx={pt.x} cy={pt.y} r={6} fill="#1a1a2e" />
            <Circle cx={pt.x} cy={pt.y} r={3} fill="#ffffff" />
          </Svg>
          <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: '#666666', marginTop: 4 }}>
            Categoria: {category}
          </Text>
          <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: C.muted, marginTop: 2 }}>
            Endo {withUnit(endo)}  ·  Meso {withUnit(meso)}  ·  Ecto {withUnit(ecto)}
          </Text>
        </View>

        {/* Silhouette box */}
        <View style={S.visualBox}>
          <Text style={S.visualTitle}>Silhouette corporea</Text>
          <SilhouettePdf id="somatotype" figure={paths} box={fullBox(fig, paths.pose)} width={80} height={128} />
          <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 7, color: C.dark, marginTop: 4 }}>
            {category}
          </Text>
          <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: C.muted }}>
            {withUnit(m.height_cm, ' cm')} / {withUnit(m.weight_kg, ' kg')}
          </Text>
        </View>
      </View>

      {/* Somatochart explanation */}
      <View style={{ border: '1pt solid #e0e0e8', borderRadius: 6, padding: 10, marginBottom: 10 }}>
        <Text style={S.chartTitle}>Come leggere il somatochart</Text>
        <Text style={{ fontFamily: 'Helvetica', fontSize: 8, color: '#555555', lineHeight: 1.6, marginBottom: 8, fontStyle: 'italic' }}>
          {texts.chartGuide}
        </Text>
        <View style={{ flexDirection: 'row', gap: 6, marginBottom: 8 }}>
          {[
            { label: 'Vertice ENDO', bg: '#fdf1eb', border: C.endo, text: texts.zones.endo },
            { label: 'Vertice MESO', bg: '#edf4fb', border: C.meso, text: texts.zones.meso },
            { label: 'Vertice ECTO', bg: '#e9f6f3', border: C.ecto, text: texts.zones.ecto },
          ].map(z => (
            <View key={z.label} style={{ flex: 1, backgroundColor: z.bg, borderWidth: 1, borderColor: z.border, borderRadius: 5, padding: 6 }}>
              <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 7, color: z.border, marginBottom: 3 }}>{z.label}</Text>
              <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: '#555555', lineHeight: 1.5 }}>{z.text}</Text>
            </View>
          ))}
        </View>
        <View style={{ backgroundColor: '#f4f4f8', borderRadius: 5, padding: 8 }}>
          <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 7, color: C.muted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Il tuo posizionamento</Text>
          <Text style={{ fontFamily: 'Helvetica', fontSize: 8, color: '#333333', lineHeight: 1.6 }}>
            {`La componente dominante è ${top.name} (punteggio ${withUnit(top.value)}). Categoria: ${category}. Il pallino si trova verso ${top.where} del triangolo.`}
          </Text>
        </View>
      </View>
    </View>
  )
}
