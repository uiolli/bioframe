import { useState } from 'react'
import { COLORS } from './palette'
import { ECTO, ENDO, MESO, SPORTS, position, sportsFor, zone } from './sports'

interface Props { endo: number; meso: number; ecto: number; category: string }

const at = (pts: { x: number; y: number }[]) => pts.map(p => `${p.x},${p.y}`).join(' ')
const TRIANGLE = at([ENDO, MESO, ECTO])
const mix = (a: typeof ENDO, b: typeof ENDO, t: number) => ({ x: a.x + (b.x - a.x) * t, y: a.y + (b.y - a.y) * t })

/** Il somatotipo nel triangolo, con le zone tipiche degli sport. */
export default function SomatochartSports({ endo, meso, ecto, category }: Props) {
  const near = sportsFor(endo, meso, ecto)
  const [chosen, setChosen] = useState<string | null>(null)
  const selected = SPORTS.find(s => s.label === chosen) ?? near[0]
  const p = position(endo, meso, ecto)
  const ordered = [...near, ...SPORTS.filter(s => !near.includes(s))]

  return (
    <div>
      <h2 className="card-title">Somatochart e sport vicini</h2>
      <div className="split">
        <svg viewBox="0 0 680 460" role="img" style={{ width: '100%', display: 'block' }}
          aria-label={`Somatotipo ${category}: endomorfia ${endo}, mesomorfia ${meso}, ectomorfia ${ecto}${selected ? `. Evidenziata la zona ${selected.label}` : ''}`}>
          <polygon points={TRIANGLE} fill="var(--bg-secondary)" stroke={COLORS.residual} strokeWidth={1.5} />
          {[0.2, 0.4, 0.6, 0.8].map(t => (
            <g key={t} stroke={COLORS.grid} strokeWidth={1}>
              {[[ENDO, MESO, ECTO], [MESO, ENDO, ECTO], [ECTO, ENDO, MESO]].map(([v, a, b], i) => {
                const from = mix(v, a, t), to = mix(v, b, t)
                return <line key={i} x1={from.x} y1={from.y} x2={to.x} y2={to.y} />
              })}
            </g>
          ))}
          {SPORTS.filter(s => s !== selected).map(s => <polygon key={s.label} points={at(zone(s))} fill="none" stroke={COLORS.residual} strokeOpacity={0.6} strokeWidth={1.2} />)}
          {selected && <polygon points={at(zone(selected))} fill={COLORS.trend} fillOpacity={0.2} stroke={COLORS.trend} strokeWidth={2} />}
          {[{ v: ENDO, c: COLORS.fat }, { v: MESO, c: COLORS.muscle }, { v: ECTO, c: COLORS.bone }].map(({ v, c }) => <circle key={c} cx={v.x} cy={v.y} r={8} fill={c} />)}
          <g fill={COLORS.textSecondary} fontSize={19} fontWeight={600}>
            <text x={20} y={452}>Endomorfia</text>
            <text x={360} y={30}>Mesomorfia</text>
            <text x={660} y={452} textAnchor="end">Ectomorfia</text>
          </g>
          <circle cx={p.x} cy={p.y} r={10} fill={COLORS.text} stroke={COLORS.surface} strokeWidth={3} />
        </svg>
        <div>
          <p className="hint" style={{ marginBottom: 10 }}>
            {near.length ? 'Il punto chiaro è l\'atleta: cade nelle zone indicate per prime.' : 'Il punto chiaro è l\'atleta: non cade in nessuna delle zone tipiche.'} Sono riferimenti indicativi, non un limite alla scelta.
          </p>
          <div className="sport-list">
            {ordered.map(s => (
              <button key={s.label} type="button" aria-pressed={s === selected} onClick={() => setChosen(s.label)}>
                <span>{s.label}{near.includes(s) && <em>nella zona</em>}</span>
                <small>{s.sub}</small>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
