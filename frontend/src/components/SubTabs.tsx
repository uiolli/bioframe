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
    <div className="pills">
      {TABS.map(t => <button key={t.id} type="button" aria-pressed={active === t.id} onClick={() => onChange(t.id)}>{t.label}</button>)}
    </div>
  )
}
