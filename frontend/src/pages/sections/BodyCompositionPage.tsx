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
      <div className="tabs">
        {TABS.map(t => (
          <button key={t.id} aria-current={tab === t.id ? 'page' : undefined} onClick={() => setTab(t.id)}>{t.label}</button>
        ))}
      </div>
      {tab === 'composition' && somatotypes && <CompositionPanel somatotypes={somatotypes} />}
      {tab === 'bones' && somatotypes && <BonePanel athleteId={athleteId} somatotypes={somatotypes} />}
      {tab === 'bmi' && <BmiPanel athleteId={athleteId} />}
    </div>
  )
}
