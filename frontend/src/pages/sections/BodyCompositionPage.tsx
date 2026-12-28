import { useEffect, useState } from 'react'
import { useOutletContext, useParams } from 'react-router-dom'
import { api } from '../../api/client'
import BmiPanel from '../../components/body/BmiPanel'
import BonePanel from '../../components/body/BonePanel'
import CompositionPanel from '../../components/body/CompositionPanel'
import type { Athlete, SomatotypeMeasurement } from '@shared/types'

type Tab = 'composition' | 'bones' | 'bmi'
const TABS: { id: Tab; label: string }[] = [
  { id: 'composition', label: 'Composizione' },
  { id: 'bones', label: 'Ossa' },
  { id: 'bmi', label: 'Stima dal BMI' },
]

export default function BodyCompositionPage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)
  const { sex } = useOutletContext<Athlete>()
  const [tab, setTab] = useState<Tab>('composition')
  const [somatotypes, setSomatotypes] = useState<SomatotypeMeasurement[] | null>(null)

  // Dipende anche dal sesso: se cambia nella scheda, le stime vanno rilette.
  useEffect(() => { api.somatotype.list(athleteId).then(setSomatotypes) }, [athleteId, sex])

  return (
    <div>
      <div style={{ display: 'flex', gap: 4, marginBottom: 20, borderBottom: '1px solid var(--border)' }}>
        {TABS.map(t => (
          <button key={t.id} aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)} style={{
            padding: '9px 14px', background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.88rem', fontWeight: 600,
            color: tab === t.id ? 'var(--text-primary)' : 'var(--text-secondary)',
            borderBottom: `2px solid ${tab === t.id ? 'var(--accent-meso)' : 'transparent'}`,
          }}>{t.label}</button>
        ))}
      </div>
      {tab === 'composition' && somatotypes && <CompositionPanel somatotypes={somatotypes} />}
      {tab === 'bones' && somatotypes && <BonePanel athleteId={athleteId} somatotypes={somatotypes} />}
      {tab === 'bmi' && <BmiPanel athleteId={athleteId} />}
    </div>
  )
}
