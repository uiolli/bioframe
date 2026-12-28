import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { api } from '../../api/client'
import BmiPanel from '../../components/body/BmiPanel'
import BonePanel from '../../components/body/BonePanel'
import CompositionPanel from '../../components/body/CompositionPanel'
import type { Athlete, SomatotypeMeasurement } from '@shared/types'

function useSomatotypes() {
  const { id, sex } = useOutletContext<Athlete>()
  const [somatotypes, setSomatotypes] = useState<SomatotypeMeasurement[] | null>(null)
  // Dipende anche dal sesso: se cambia nella scheda, le stime vanno rilette.
  useEffect(() => { api.somatotype.list(id).then(setSomatotypes) }, [id, sex])
  return { id, somatotypes }
}

export function BonesPage() {
  const { id, somatotypes } = useSomatotypes()
  return somatotypes && <BonePanel athleteId={id} somatotypes={somatotypes} />
}

export default function CompositionPage() {
  const { id, somatotypes } = useSomatotypes()
  const [bmi, setBmi] = useState(false)
  if (!somatotypes) return null
  return (
    <div>
      <CompositionPanel somatotypes={somatotypes} />
      <details className="more" onToggle={e => setBmi(e.currentTarget.open)}>
        <summary>Senza pliche e diametri: stima dal BMI</summary>
        {bmi && <div style={{ marginTop: 14 }}><BmiPanel athleteId={id} /></div>}
      </details>
    </div>
  )
}
