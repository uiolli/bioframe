import { Svg, Path, G, Defs, ClipPath, LinearGradient, Stop } from '@react-pdf/renderer'
import type { Box, FigurePaths } from '../silhouette/geometry'
import { SILHOUETTE_COLORS as SC, SHADE_OPACITY, SHADE_WIDTHS } from '../silhouette/palette'

interface Props {
  id: string               // univoco nel documento
  figure: FigurePaths
  outline?: FigurePaths    // figura di confronto
  box: Box
  width: number
  height: number
}

export default function SilhouettePdf({ id, figure: f, outline, box, width, height }: Props) {
  const scale = Math.min(width / box.w, height / box.h)   // pt per cm: il contorno resta sottile anche ingrandito
  return (
    <Svg width={width} height={height} viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`}>
      <Defs>
        <LinearGradient id={`${id}-skin`} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0%" stopColor={SC.skinLight} />
          <Stop offset="100%" stopColor={SC.skinDark} />
        </LinearGradient>
        <ClipPath id={`${id}-body`}><Path d={f.body} /></ClipPath>
        <ClipPath id={`${id}-head`}><Path d={f.head} /></ClipPath>
      </Defs>
      {f.bun ? <Path d={f.bun} fill={SC.hair} /> : null}
      <Path d={f.body} fill={`url(#${id}-skin)`} />
      <G clipPath={`url(#${id}-body)`}>
        <Path d={f.wear} fill={SC.wear} />
        {SHADE_WIDTHS.map(w => (
          <Path key={w} d={f.body} fill="none" stroke={SC.shade} strokeOpacity={SHADE_OPACITY} strokeWidth={w} />
        ))}
        <Path d={f.details} fill="none" stroke={SC.shade} strokeOpacity={0.22} strokeWidth={0.55} />
      </G>
      {outline ? (
        <Path d={outline.body} fill="none" stroke={SC.outlinePrint}
          strokeWidth={1 / scale} strokeDasharray={`${3 / scale} ${2 / scale}`} />
      ) : null}
      <Path d={f.head} fill={SC.skinLight} />
      <G clipPath={`url(#${id}-head)`}><Path d={f.hair} fill={SC.hair} /></G>
    </Svg>
  )
}
