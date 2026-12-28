import { useEffect, useState } from 'react'
import { useOutletContext } from 'react-router-dom'
import { api } from '../../api/client'
import SilhouettePanel from '../../components/SilhouettePanel'
import type { AnthropometryMeasurement, Athlete, SomatotypeMeasurement } from '@shared/types'

export default function ShapePage() {
  const { id, sex } = useOutletContext<Athlete>()
  const [data, setData] = useState<{ soma: SomatotypeMeasurement[]; anthropometry: AnthropometryMeasurement[] } | null>(null)
  useEffect(() => {
    Promise.all([api.somatotype.list(id), api.anthropometry.list(id)]).then(([soma, anthropometry]) => setData({ soma, anthropometry }))
  }, [id])
  if (!data) return null
  if (!data.soma.length) return <div className="empty">Serve una misurazione completa di pliche, diametri e circonferenze di braccio e polpaccio.</div>
  return <SilhouettePanel somatotypes={data.soma} anthropometry={data.anthropometry} sex={sex ?? null} />
}
