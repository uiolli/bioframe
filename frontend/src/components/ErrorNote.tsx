import { useEffect, useRef } from 'react'

/** Il messaggio di errore di un modulo; si porta da solo in vista. */
export default function ErrorNote({ error }: { error: string }) {
  const ref = useRef<HTMLDivElement>(null)
  useEffect(() => { if (error) ref.current?.scrollIntoView({ block: 'nearest' }) }, [error])
  if (!error) return null
  return <div ref={ref} role="alert" style={{ color: 'var(--danger)', fontSize: '0.88rem', marginTop: 14 }}>{error}</div>
}
