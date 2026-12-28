import { useMemo, useState } from 'react'

const ENDO = { x: 60,  y: 420 }
const MESO = { x: 340, y: 30  }
const ECTO = { x: 620, y: 420 }

type Pt = { x: number; y: number }

type Sport = {
  eLo: number; eHi: number; mLo: number; mHi: number; ecLo: number; ecHi: number
  col: string; label: string; sub: string
}

const SPORTS: Sport[] = [
  { eLo:1.5, eHi:3,   mLo:6.5, mHi:9,   ecLo:1,   ecHi:2.5, col:'#f0b040', label:'Velocità / Sprint',    sub:'100-400m · salto in lungo/alto · lanci brevi' },
  { eLo:3,   eHi:5.5, mLo:7,   mHi:9,   ecLo:1,   ecHi:2,   col:'#e07020', label:'Forza / Lancio',        sub:'pesistica olimpica · lancio peso/disco/martello' },
  { eLo:1,   eHi:2.5, mLo:3,   mHi:5.5, ecLo:3.5, ecHi:6.5, col:'#4a8fdd', label:'Endurance',             sub:'maratona · ciclismo · triathlon · sci nordico' },
  { eLo:2,   eHi:4,   mLo:4.5, mHi:6.5, ecLo:2,   ecHi:4,   col:'#30c8c0', label:'Nuoto',                 sub:'nuoto 50-400m · pallanuoto · sincronizzato' },
  { eLo:2,   eHi:4,   mLo:4,   mHi:6,   ecLo:2,   ecHi:3.5, col:'#50c860', label:'Sport di Squadra',      sub:'calcio · rugby · basket · pallamano · hockey' },
  { eLo:3,   eHi:5.5, mLo:5.5, mHi:7.5, ecLo:1,   ecHi:2.5, col:'#c050a0', label:'Combat',                sub:'lotta · judo · pugilato · MMA · taekwondo' },
  { eLo:1.5, eHi:3,   mLo:5,   mHi:7.5, ecLo:2,   ecHi:4,   col:'#a060e8', label:'Ginnastica',            sub:'artistica · ritmica · trampolino · aerobica' },
]

const ACCENT: Record<string, string> = {
  Endomorfo: '#e05252', Mesomorfo: '#f0b040', Ectomorfo: '#4a8fdd',
  'Endo-Mesomorfo': '#e07a30', 'Meso-Endomorfo': '#d4a020',
  'Ecto-Mesomorfo': '#30b8a0', 'Meso-Ectomorfo': '#40c870',
  'Endo-Ectomorfo': '#c050a0', 'Ecto-Endomorfo': '#8848c8',
  'Bilanciato Centrale': '#9090a8',
}

function b2s(e: number, m: number, ec: number): Pt {
  const s = e + m + ec
  return { x: (e/s)*ENDO.x + (m/s)*MESO.x + (ec/s)*ECTO.x,
           y: (e/s)*ENDO.y + (m/s)*MESO.y + (ec/s)*ECTO.y }
}

function cross(o: Pt, a: Pt, b: Pt) {
  return (a.x - o.x) * (b.y - o.y) - (a.y - o.y) * (b.x - o.x)
}

function convexHull(pts: Pt[]): Pt[] {
  pts = pts.slice().sort((a, b) => a.x - b.x || a.y - b.y)
  const lo: Pt[] = [], hi: Pt[] = []
  for (const p of pts) {
    while (lo.length >= 2 && cross(lo[lo.length-2], lo[lo.length-1], p) <= 0) lo.pop()
    lo.push(p)
  }
  for (const p of [...pts].reverse()) {
    while (hi.length >= 2 && cross(hi[hi.length-2], hi[hi.length-1], p) <= 0) hi.pop()
    hi.push(p)
  }
  hi.pop(); lo.pop()
  return [...lo, ...hi]
}

function zonePts(s: Sport): string {
  const { eLo, eHi, mLo, mHi, ecLo, ecHi } = s
  return convexHull([
    b2s(eLo,mLo,ecLo), b2s(eLo,mLo,ecHi), b2s(eLo,mHi,ecLo), b2s(eLo,mHi,ecHi),
    b2s(eHi,mLo,ecLo), b2s(eHi,mLo,ecHi), b2s(eHi,mHi,ecLo), b2s(eHi,mHi,ecHi),
  ]).map(p => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ')
}

interface Props { endo: number; meso: number; ecto: number; category: string }

export default function SomatochartSports({ endo, meso, ecto, category }: Props) {
  const [active, setActive] = useState<Set<number>>(() => new Set(SPORTS.map((_, i) => i)))

  const toggle = (i: number) => setActive(s => {
    const n = new Set(s)
    n.has(i) ? n.delete(i) : n.add(i)
    return n
  })
  const allOn = active.size === SPORTS.length
  const toggleAll = () => setActive(allOn ? new Set() : new Set(SPORTS.map((_, i) => i)))

  const triPts = `${ENDO.x},${ENDO.y} ${MESO.x},${MESO.y} ${ECTO.x},${ECTO.y}`
  const accentCol = ACCENT[category] ?? '#f0b040'

  const { px, py } = useMemo(() => {
    const sum = endo + meso + ecto || 1
    return {
      px: (endo/sum)*ENDO.x + (meso/sum)*MESO.x + (ecto/sum)*ECTO.x,
      py: (endo/sum)*ENDO.y + (meso/sum)*MESO.y + (ecto/sum)*ECTO.y,
    }
  }, [endo, meso, ecto])

  const zones = useMemo(() => SPORTS.map(s => ({ pts: zonePts(s), col: s.col })), [])

  return (
    <div style={{ display: 'flex', gap: 20, alignItems: 'flex-start' }}>

      {/* Triangle SVG — width capped so triangle base (y=420/460) aligns with last legend toggle */}
      <div style={{ flex: '0 1 545px', minWidth: 0 }}>
        <div className="label" style={{ marginBottom: 12 }}>Sport consigliati</div>
        <svg viewBox="0 0 680 460" style={{ width: '100%' }}>
          <defs>
            <clipPath id="spt-clip2">
              <polygon points={triPts} />
            </clipPath>
          </defs>

          <polygon points={triPts} fill="#1e1e24" stroke="none" />

          {/* Grid lines */}
          {[2, 4, 6, 8].map(i => {
            const t = i / 10
            const pA1 = { x: ENDO.x*(1-t)+MESO.x*t, y: ENDO.y*(1-t)+MESO.y*t }
            const pA2 = { x: ENDO.x*(1-t)+ECTO.x*t, y: ENDO.y*(1-t)+ECTO.y*t }
            const pB1 = { x: MESO.x*(1-t)+ENDO.x*t, y: MESO.y*(1-t)+ENDO.y*t }
            const pB2 = { x: MESO.x*(1-t)+ECTO.x*t, y: MESO.y*(1-t)+ECTO.y*t }
            const pC1 = { x: ECTO.x*(1-t)+ENDO.x*t, y: ECTO.y*(1-t)+ENDO.y*t }
            const pC2 = { x: ECTO.x*(1-t)+MESO.x*t, y: ECTO.y*(1-t)+MESO.y*t }
            return (
              <g key={i} stroke="#2a2a35" strokeWidth={0.8}>
                <line x1={pA1.x} y1={pA1.y} x2={pA2.x} y2={pA2.y} />
                <line x1={pB1.x} y1={pB1.y} x2={pB2.x} y2={pB2.y} />
                <line x1={pC1.x} y1={pC1.y} x2={pC2.x} y2={pC2.y} />
              </g>
            )
          })}

          {/* Sport zones — filtered by toggle */}
          <g clipPath="url(#spt-clip2)">
            {zones.map(({ pts, col }, i) => active.has(i) && (
              <g key={i}>
                <polygon points={pts} fill={col} opacity={0.32} stroke="none" />
                <polygon points={pts} fill="none" stroke={col} strokeWidth={1.5} strokeOpacity={0.65} />
              </g>
            ))}
          </g>

          <polygon points={triPts} fill="none" stroke="#3a3a4a" strokeWidth={2} />
          <text x={ENDO.x} y={ENDO.y + 22} textAnchor="middle" style={{ fontSize: 13, fontWeight: 700, fill: '#e05252', letterSpacing: '0.08em', fontFamily: 'Inter, sans-serif' }}>ENDOMORFIA</text>
          <text x={MESO.x} y={MESO.y - 10} textAnchor="middle" style={{ fontSize: 13, fontWeight: 700, fill: '#f0b040', letterSpacing: '0.08em', fontFamily: 'Inter, sans-serif' }}>MESOMORFIA</text>
          <text x={ECTO.x} y={ECTO.y + 22} textAnchor="middle" style={{ fontSize: 13, fontWeight: 700, fill: '#4a8fdd', letterSpacing: '0.08em', fontFamily: 'Inter, sans-serif' }}>ECTOMORFIA</text>

          <circle cx={px} cy={py} r={18} fill={accentCol} opacity={0.15} />
          <circle cx={px} cy={py} r={11} fill={accentCol} opacity={0.45} />
          <circle cx={px} cy={py} r={6}  fill="#f0f0f5" />
        </svg>
      </div>

      {/* Legend with toggles */}
      <div style={{ flex: '1 1 190px' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 }}>
          <span style={{ fontSize: '0.62rem', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.1em', color: 'var(--text-muted)' }}>
            DISCIPLINE
          </span>
          <button
            onClick={toggleAll}
            style={{
              background: 'none', border: '1px solid var(--border)',
              borderRadius: 4, padding: '2px 8px',
              fontSize: '0.62rem', color: 'var(--text-muted)', cursor: 'pointer',
            }}
          >
            {allOn ? 'Nessuno' : 'Tutti'}
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
          {SPORTS.map((s, i) => {
            const on = active.has(i)
            return (
              <button
                key={i}
                onClick={() => toggle(i)}
                style={{
                  display: 'flex', alignItems: 'flex-start', gap: 8,
                  background: on ? s.col + '18' : 'var(--bg-secondary)',
                  border: `1px solid ${on ? s.col + '66' : 'var(--border)'}`,
                  borderRadius: 6, padding: '6px 8px',
                  cursor: 'pointer', textAlign: 'left',
                  transition: 'background 0.15s, border-color 0.15s',
                  opacity: on ? 1 : 0.45,
                  width: '100%',
                }}
              >
                <div style={{
                  width: 10, height: 10, borderRadius: '50%',
                  background: s.col, flexShrink: 0, marginTop: 3,
                }} />
                <div>
                  <div style={{ fontSize: '0.75rem', fontWeight: 600, color: on ? '#f0f0f5' : 'var(--text-secondary)', lineHeight: 1.3 }}>
                    {s.label}
                  </div>
                  <div style={{ fontSize: '0.62rem', color: 'var(--text-muted)', lineHeight: 1.4, marginTop: 2 }}>
                    {s.sub}
                  </div>
                </div>
              </button>
            )
          })}
        </div>
      </div>
    </div>
  )
}
