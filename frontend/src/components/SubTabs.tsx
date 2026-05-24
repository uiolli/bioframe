type View = 'insert' | 'history' | 'charts'

interface Props {
  active: View
  onChange: (v: View) => void
}

const TABS: { id: View; label: string }[] = [
  { id: 'insert', label: 'Inserisci' },
  { id: 'history', label: 'Storico' },
  { id: 'charts', label: 'Grafici' },
]

export default function SubTabs({ active, onChange }: Props) {
  return (
    <div style={{ display: 'flex', gap: 6, marginBottom: 20 }}>
      {TABS.map(t => (
        <button
          key={t.id}
          onClick={() => onChange(t.id)}
          style={{
            padding: '6px 16px',
            borderRadius: 'var(--radius-md)',
            border: 'none',
            fontSize: '0.82rem',
            fontWeight: 500,
            background: active === t.id ? 'rgba(240,176,64,0.15)' : 'var(--bg-card)',
            color: active === t.id ? 'var(--accent-meso)' : 'var(--text-secondary)',
            cursor: 'pointer',
            transition: 'all 0.15s',
          }}
        >
          {t.label}
        </button>
      ))}
    </div>
  )
}
