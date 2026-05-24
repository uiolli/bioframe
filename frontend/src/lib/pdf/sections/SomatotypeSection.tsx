import { View, Text, Svg, Polygon, Circle, Path } from '@react-pdf/renderer'
import { C, S } from '../pdfStyles'
import { REPORT_TEXTS } from '../reportTexts'
import type { SomatotypeMeasurement } from '@shared/types'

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

const MESO_M_PATH = "M 112.0 372.5 L 89.0 372.5 L 85.5 367.0 L 88.5 352.0 L 88.5 334.0 L 85.5 316.0 L 87.5 260.0 L 84.5 249.0 L 83.5 237.0 L 82.0 235.5 L 79.5 239.0 L 78.5 251.0 L 75.5 262.0 L 75.5 281.0 L 77.5 289.0 L 78.5 309.0 L 74.5 336.0 L 74.5 351.0 L 77.5 361.0 L 77.5 369.0 L 74.0 372.5 L 51.0 372.5 L 48.0 371.5 L 45.5 367.0 L 54.5 352.0 L 55.5 346.0 L 55.5 338.0 L 50.5 309.0 L 50.5 256.0 L 45.5 220.0 L 46.5 196.0 L 50.5 179.0 L 54.5 170.0 L 51.5 131.0 L 50.0 129.5 L 48.5 131.0 L 40.5 155.0 L 38.5 172.0 L 27.5 197.0 L 32.5 206.0 L 35.5 217.0 L 34.5 222.0 L 28.5 224.0 L 28.5 234.0 L 27.0 235.5 L 23.0 235.5 L 17.5 230.0 L 11.5 218.0 L 9.5 205.0 L 9.5 186.0 L 12.5 165.0 L 20.5 144.0 L 22.5 122.0 L 27.5 109.0 L 28.5 98.0 L 32.5 91.0 L 39.0 85.5 L 50.0 82.5 L 66.5 73.0 L 66.5 69.0 L 62.5 63.0 L 61.5 58.0 L 55.5 50.0 L 55.5 44.0 L 59.5 39.0 L 59.5 30.0 L 56.5 26.0 L 56.5 20.0 L 60.0 19.5 L 64.0 14.5 L 78.0 9.5 L 92.0 10.5 L 96.0 12.5 L 102.5 20.0 L 104.5 26.0 L 104.5 39.0 L 107.5 44.0 L 107.5 51.0 L 101.5 58.0 L 100.5 64.0 L 96.5 69.0 L 96.5 73.0 L 113.0 82.5 L 117.0 82.5 L 126.0 86.5 L 133.5 95.0 L 135.5 100.0 L 135.5 109.0 L 141.5 126.0 L 143.5 147.0 L 150.5 164.0 L 153.5 184.0 L 153.5 207.0 L 150.5 222.0 L 142.0 234.5 L 137.0 235.5 L 134.5 233.0 L 134.5 224.0 L 130.0 222.5 L 127.5 219.0 L 130.5 206.0 L 135.5 199.0 L 135.5 195.0 L 124.5 170.0 L 122.5 153.0 L 115.5 134.0 L 113.0 130.5 L 111.5 132.0 L 108.5 169.0 L 112.5 178.0 L 117.5 203.0 L 117.5 224.0 L 113.5 250.0 L 113.5 270.0 L 111.5 279.0 L 112.5 312.0 L 108.5 332.0 L 108.5 351.0 L 111.5 358.0 L 116.5 363.0 L 117.5 368.0 L 115.0 371.5 L 112.0 372.5 Z"
const ENDO_M_PATH = "M 103.0 372.5 L 86.0 372.5 L 82.0 371.5 L 79.5 367.0 L 82.5 350.0 L 82.5 332.0 L 78.5 304.0 L 79.5 269.0 L 78.5 258.0 L 77.0 256.5 L 75.5 258.0 L 74.5 267.0 L 75.5 302.0 L 71.5 330.0 L 71.5 351.0 L 74.5 367.0 L 72.0 371.5 L 68.0 372.5 L 50.0 372.5 L 43.5 370.0 L 43.5 364.0 L 48.5 359.0 L 51.5 352.0 L 51.5 335.0 L 44.5 301.0 L 45.5 270.0 L 40.5 218.0 L 40.5 198.0 L 43.5 181.0 L 43.5 142.0 L 42.0 140.5 L 40.5 142.0 L 38.5 148.0 L 34.5 175.0 L 28.5 197.0 L 28.5 201.0 L 33.5 209.0 L 35.5 216.0 L 35.5 222.0 L 30.5 225.0 L 30.5 234.0 L 28.0 236.5 L 25.0 236.5 L 15.5 225.0 L 11.5 215.0 L 9.5 201.0 L 11.5 161.0 L 16.5 144.0 L 18.5 122.0 L 23.5 102.0 L 28.5 93.0 L 37.0 84.5 L 48.0 79.5 L 59.0 77.5 L 61.5 75.0 L 61.5 68.0 L 58.5 66.0 L 54.5 56.0 L 49.5 50.0 L 49.5 44.0 L 53.5 38.0 L 53.5 30.0 L 50.5 26.0 L 50.5 20.0 L 54.0 19.5 L 58.0 14.5 L 73.0 9.5 L 84.0 9.5 L 92.0 12.5 L 97.5 18.0 L 100.5 24.0 L 100.5 39.0 L 104.5 44.0 L 104.5 49.0 L 99.5 56.0 L 97.5 63.0 L 92.5 68.0 L 92.5 75.0 L 95.0 77.5 L 102.0 78.5 L 117.0 84.5 L 127.5 96.0 L 134.5 116.0 L 136.5 140.0 L 141.5 157.0 L 143.5 170.0 L 144.5 199.0 L 141.5 218.0 L 133.5 232.0 L 129.0 236.5 L 126.0 236.5 L 122.5 233.0 L 123.5 225.0 L 120.0 223.5 L 117.5 220.0 L 125.5 197.0 L 119.5 176.0 L 117.5 157.0 L 114.5 145.0 L 112.0 140.5 L 110.5 142.0 L 112.5 229.0 L 108.5 269.0 L 109.5 298.0 L 104.5 329.0 L 102.5 334.0 L 102.5 352.0 L 105.5 359.0 L 110.5 364.0 L 110.5 370.0 L 103.0 372.5 Z"
const ECTO_M_PATH = "M 98.0 368.5 L 76.0 368.5 L 72.5 364.0 L 72.5 360.0 L 75.5 353.0 L 75.5 337.0 L 72.5 315.0 L 73.5 259.0 L 71.5 251.0 L 71.5 240.0 L 69.0 236.5 L 67.5 238.0 L 67.5 249.0 L 65.5 258.0 L 66.5 315.0 L 63.5 336.0 L 63.5 354.0 L 66.5 364.0 L 63.0 368.5 L 41.0 368.5 L 37.5 364.0 L 44.5 352.0 L 47.5 339.0 L 42.5 297.0 L 44.5 275.0 L 40.5 212.0 L 41.5 191.0 L 45.5 167.0 L 44.5 132.0 L 42.0 129.5 L 37.5 139.0 L 33.5 153.0 L 32.5 166.0 L 25.5 189.0 L 25.5 193.0 L 29.5 200.0 L 32.5 212.0 L 32.5 216.0 L 27.5 220.0 L 28.5 226.0 L 25.0 230.5 L 22.0 230.5 L 19.5 228.0 L 12.5 215.0 L 10.5 203.0 L 9.5 184.0 L 11.5 163.0 L 24.5 109.0 L 25.5 98.0 L 28.5 91.0 L 33.0 85.5 L 55.0 75.5 L 57.5 73.0 L 57.5 68.0 L 44.5 51.0 L 44.5 42.0 L 47.5 38.0 L 47.5 30.0 L 44.5 25.0 L 43.5 19.0 L 51.0 13.5 L 63.0 9.5 L 80.0 10.5 L 88.5 18.0 L 90.5 22.0 L 91.5 39.0 L 94.5 43.0 L 94.5 51.0 L 81.5 68.0 L 81.5 74.0 L 104.0 84.5 L 111.5 93.0 L 128.5 172.0 L 128.5 203.0 L 126.5 214.0 L 119.5 228.0 L 117.0 230.5 L 113.0 230.5 L 111.5 229.0 L 111.5 220.0 L 106.5 216.0 L 106.5 212.0 L 108.5 202.0 L 112.5 195.0 L 112.5 185.0 L 106.5 167.0 L 105.5 154.0 L 102.5 142.0 L 98.5 131.0 L 97.0 129.5 L 94.5 132.0 L 93.5 168.0 L 97.5 192.0 L 98.5 211.0 L 94.5 271.0 L 95.5 306.0 L 91.5 329.0 L 91.5 343.0 L 94.5 352.0 L 100.5 361.0 L 100.5 366.0 L 98.0 368.5 Z"

const SILHOUETTE: Record<string, { path: string; viewBox: string; color: string }> = {
  meso: { path: MESO_M_PATH, viewBox: '0 0 164 383', color: C.meso },
  endo: { path: ENDO_M_PATH, viewBox: '0 0 155 383', color: C.endo },
  ecto: { path: ECTO_M_PATH, viewBox: '0 0 139 379', color: C.ecto },
}

function getShape(category: string): 'endo' | 'meso' | 'ecto' {
  const cat = category.toLowerCase()
  if (cat.includes('endo')) return 'endo'
  if (cat.includes('ecto')) return 'ecto'
  return 'meso'
}

interface Props { measurement: SomatotypeMeasurement }

export default function SomatotypeSection({ measurement: m }: Props) {
  const { endo, meso, ecto, category } = m
  const pt = somatoPoint(endo, meso, ecto)
  const shape = getShape(category)
  const sil = SILHOUETTE[shape]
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
            <Circle cx={pt.x} cy={pt.y} r={10} fill={C.meso} fillOpacity={0.2} />
            <Circle cx={pt.x} cy={pt.y} r={6} fill="#1a1a2e" />
            <Circle cx={pt.x} cy={pt.y} r={3} fill="#ffffff" />
          </Svg>
          <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: '#666666', marginTop: 4 }}>
            Categoria: {category}
          </Text>
          <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: '#888888', marginTop: 2 }}>
            Endo {endo}  ·  Meso {meso}  ·  Ecto {ecto}
          </Text>
        </View>

        {/* Silhouette box */}
        <View style={S.visualBox}>
          <Text style={S.visualTitle}>Silhouette corporea</Text>
          <Svg width={55} height={128} viewBox={sil.viewBox}>
            <Path d={sil.path} fill={sil.color} fillOpacity={0.4} stroke={sil.color} strokeWidth={2} />
          </Svg>
          <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 7, color: sil.color, marginTop: 4 }}>
            {category}
          </Text>
          <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: '#888888' }}>
            {m.height_cm} cm / {m.weight_kg} kg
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
            { label: 'Vertice ENDO', bg: '#fff0f0', border: C.endo, text: texts.zones.endo },
            { label: 'Vertice MESO', bg: '#fff8e8', border: C.meso, text: texts.zones.meso },
            { label: 'Vertice ECTO', bg: '#eef4ff', border: C.ecto, text: texts.zones.ecto },
          ].map(z => (
            <View key={z.label} style={{ flex: 1, backgroundColor: z.bg, borderWidth: 1, borderColor: z.border, borderRadius: 5, padding: 6 }}>
              <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 7, color: z.border, marginBottom: 3 }}>{z.label}</Text>
              <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: '#555555', lineHeight: 1.5 }}>{z.text}</Text>
            </View>
          ))}
        </View>
        <View style={{ backgroundColor: '#f4f4f8', borderRadius: 5, padding: 8 }}>
          <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 7, color: '#888888', textTransform: 'uppercase', letterSpacing: 1, marginBottom: 4 }}>Il tuo posizionamento</Text>
          <Text style={{ fontFamily: 'Helvetica', fontSize: 8, color: '#333333', lineHeight: 1.6 }}>
            {`La componente dominante e la ${meso >= endo && meso >= ecto ? 'Mesomorfia' : endo >= meso && endo >= ecto ? 'Endomorfia' : 'Ectomorfia'} (punteggio ${meso >= endo && meso >= ecto ? meso : endo >= meso && endo >= ecto ? endo : ecto}). Categoria: ${category}. Il pallino si trova nella zona ${meso >= endo && meso >= ecto ? 'superiore-centrale' : endo >= meso && endo >= ecto ? 'inferiore-sinistra' : 'inferiore-destra'} del triangolo.`}
          </Text>
        </View>
      </View>
    </View>
  )
}
