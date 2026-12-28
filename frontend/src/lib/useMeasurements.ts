import { useEffect, useState } from 'react'
import { errorText } from './password'

interface Client<T, N> {
  list: (athleteId: number) => Promise<T[]>
  create: (athleteId: number, d: N) => Promise<T>
  update: (athleteId: number, id: number, d: N) => Promise<T>
  delete: (athleteId: number, id: number) => Promise<void>
}

/** Le misure di un tipo: lettura, salvataggio ed eliminazione, con l'errore da mostrare. */
export function useMeasurements<T, N>(client: Client<T, N>, athleteId: number) {
  const [measurements, setMeasurements] = useState<T[]>([])
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let current = true
    client.list(athleteId).then(
      ms => { if (current) setMeasurements(ms) },
      e => { if (current) setError(errorText(e)) },
    )
    return () => { current = false }
  }, [client, athleteId])

  // Dopo ogni modifica l'elenco si rilegge: l'ordine per data lo decide il server
  async function run(action: () => Promise<unknown>): Promise<boolean> {
    setError('')
    setSaving(true)
    try {
      await action()
      setMeasurements(await client.list(athleteId))
      return true
    } catch (e) {
      setError(errorText(e))
      return false
    } finally { setSaving(false) }
  }

  return {
    measurements, error, saving,
    clearError: () => setError(''),
    /** `payload` può lanciare un errore da mostrare. `true` se ha salvato. */
    save: (payload: () => N, id: number | null) =>
      run(async () => { const d = payload(); await (id ? client.update(athleteId, id, d) : client.create(athleteId, d)) }),
    remove: (id: number) => run(() => client.delete(athleteId, id)),
  }
}
