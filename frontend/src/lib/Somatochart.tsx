interface Props { endo: number; meso: number; ecto: number }

export default function Somatochart({ endo, meso, ecto }: Props) {
  const W = 400, H = 360, PAD = 40
  const TRI = {
    endo: { x: PAD, y: H - PAD },
    meso: { x: W / 2, y: PAD },
    ecto: { x: W - PAD, y: H - PAD },
  }

  const sum = endo + meso + ecto || 1
  const e = endo / sum, m = meso / sum, ec = ecto / sum

  const px = e * TRI.endo.x + m * TRI.meso.x + ec * TRI.ecto.x
  const py = e * TRI.endo.y + m * TRI.meso.y + ec * TRI.ecto.y

  return (
    <svg viewBox={`0 0 ${W} ${H}`} style={{ width: '100%', maxWidth: 400 }}>
      <polygon
        points={`${TRI.endo.x},${TRI.endo.y} ${TRI.meso.x},${TRI.meso.y} ${TRI.ecto.x},${TRI.ecto.y}`}
        fill="none" stroke="#2a2a35" strokeWidth={1.5}
      />
      {[0.25, 0.5, 0.75].map(t => (
        <polygon key={t}
          points={[
            [TRI.endo.x + (TRI.meso.x - TRI.endo.x) * t, TRI.endo.y + (TRI.meso.y - TRI.endo.y) * t],
            [TRI.meso.x + (TRI.ecto.x - TRI.meso.x) * t, TRI.meso.y + (TRI.ecto.y - TRI.meso.y) * t],
            [TRI.ecto.x + (TRI.endo.x - TRI.ecto.x) * t, TRI.ecto.y + (TRI.endo.y - TRI.ecto.y) * t],
          ].map(([x, y]) => `${x},${y}`).join(' ')}
          fill="none" stroke="#2a2a35" strokeWidth={0.5}
        />
      ))}
      <text x={TRI.endo.x - 8} y={TRI.endo.y + 18} textAnchor="end" fill="#e05252" fontSize={13} fontWeight={600}>ENDOMORFIA</text>
      <text x={TRI.meso.x} y={TRI.meso.y - 12} textAnchor="middle" fill="#f0b040" fontSize={13} fontWeight={600}>MESOMORFIA</text>
      <text x={TRI.ecto.x + 8} y={TRI.ecto.y + 18} textAnchor="start" fill="#4a8fdd" fontSize={13} fontWeight={600}>ECTOMORFIA</text>
      <circle cx={px} cy={py} r={7} fill="#f0b040" />
      <circle cx={px} cy={py} r={4} fill="#fff" />
    </svg>
  )
}
