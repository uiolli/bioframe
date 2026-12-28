import { useEffect, useState } from 'react'
import { api } from '../api/client'
import type { AthleteData } from './summary'

/** Le misure che alimentano i riquadri. `sex`: se cambia, le stime del backend vanno rilette. */
export function useAthleteData(athleteId: number, sex?: string | null): { data: AthleteData | null; error: string } {
  const [data, setData] = useState<AthleteData | null>(null)
  const [error, setError] = useState('')
  useEffect(() => {
    let current = true
    Promise.all([
      api.somatotype.list(athleteId), api.bodyComposition.list(athleteId), api.strength.list(athleteId),
      api.endurance.list(athleteId), api.speed.list(athleteId), api.wellness.list(athleteId),
    ]).then(([somatotypes, bodyComposition, strength, endurance, speed, wellness]) => {
      if (current) setData({ somatotypes, bodyComposition, strength, endurance, speed, wellness })
    }).catch(e => { if (current) setError(e instanceof Error ? e.message : String(e)) })
    return () => { current = false }
  }, [athleteId, sex])
  return { data, error }
}
