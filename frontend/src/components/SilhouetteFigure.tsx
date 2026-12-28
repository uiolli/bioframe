import { useId, type ReactNode } from 'react'
import type { Box, FigurePaths } from '../lib/silhouette/geometry'
import { SILHOUETTE_COLORS as SC, SHADE_OPACITY, SHADE_WIDTHS } from '../lib/silhouette/palette'

interface Props {
  figure: FigurePaths
  outline?: FigurePaths   // figura di confronto
  box: Box
  height: number
  label: string
  children?: ReactNode    // elementi SVG sopra la figura
}

export default function SilhouetteFigure({ figure: f, outline, box, height, label, children }: Props) {
  const id = useId().replace(/:/g, '')
  return (
    <svg
      viewBox={`${box.x} ${box.y} ${box.w} ${box.h}`} role="img" aria-label={label}
      style={{ width: '100%', height, display: 'block' }}
    >
      <defs>
        <linearGradient id={`${id}-skin`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={SC.skinLight} />
          <stop offset="100%" stopColor={SC.skinDark} />
        </linearGradient>
        <clipPath id={`${id}-body`}><path d={f.body} /></clipPath>
        <clipPath id={`${id}-head`}><path d={f.head} /></clipPath>
        <clipPath id={`${id}-box`}><rect x={box.x} y={box.y} width={box.w} height={box.h} /></clipPath>
      </defs>
      <g clipPath={`url(#${id}-box)`}>
        {f.bun && <path d={f.bun} fill={SC.hair} />}
        <path d={f.body} fill={`url(#${id}-skin)`} />
        <g clipPath={`url(#${id}-body)`} fill="none" stroke={SC.shade}>
          <path d={f.wear} fill={SC.wear} stroke="none" />
          {SHADE_WIDTHS.map(w => <path key={w} d={f.body} strokeOpacity={SHADE_OPACITY} strokeWidth={w} />)}
          <path d={f.details} strokeOpacity={0.22} strokeWidth={0.55} strokeLinecap="round" />
        </g>
        {outline && (
          <path d={outline.body} fill="none" stroke={SC.outline} strokeWidth={1.8} strokeDasharray="6 4"
            vectorEffect="non-scaling-stroke" />
        )}
        <path d={f.head} fill={SC.skinLight} />
        <g clipPath={`url(#${id}-head)`}><path d={f.hair} fill={SC.hair} /></g>
      </g>
      {children}
    </svg>
  )
}
