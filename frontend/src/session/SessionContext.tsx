import { createContext, useCallback, useContext, useEffect, useState, type ReactNode } from 'react'
import { SESSION_EXPIRED, api } from '../api/client'
import LoginPage from './LoginPage'
import SetupPage from './SetupPage'
import type { AppStatus, SessionUser } from '@shared/types'

interface Session {
  user: SessionUser
  center: AppStatus['center']
  reload: () => Promise<void>
  logout: () => Promise<void>
}

const SessionContext = createContext<Session | null>(null)

export function useSession(): Session {
  const session = useContext(SessionContext)
  if (!session) throw new Error('useSession va usato dentro SessionProvider')
  return session
}

/** Mostra l'app solo a chi è entrato; altrimenti prima configurazione o accesso. */
export default function SessionProvider({ children }: { children: ReactNode }) {
  const [status, setStatus] = useState<AppStatus | null>(null)
  const [offline, setOffline] = useState(false)
  const [expired, setExpired] = useState(false)

  const reload = useCallback(async () => {
    try {
      const next = await api.session.status()
      setStatus(next)
      setOffline(false)
      if (next.user) setExpired(false)
    } catch { setOffline(true) }
  }, [])

  useEffect(() => { reload() }, [reload])
  useEffect(() => {
    const onExpired = () => { setExpired(true); setStatus(s => s && { ...s, user: null }) }
    window.addEventListener(SESSION_EXPIRED, onExpired)
    return () => window.removeEventListener(SESSION_EXPIRED, onExpired)
  }, [])

  const logout = useCallback(async () => {
    await api.session.logout()
    await reload()
  }, [reload])

  if (offline && !status) {
    return (
      <div className="container" style={{ paddingTop: 80, textAlign: 'center' }}>
        <p style={{ marginBottom: 16 }}>BioFrame non risponde. Riprova tra un minuto; se continua, controlla che il computer del centro sia acceso o riavvialo.</p>
        <button className="btn btn-primary" onClick={reload}>Riprova</button>
      </div>
    )
  }
  if (!status) return null
  if (!status.configured) return <SetupPage onDone={reload} />
  if (!status.user) return <LoginPage center={status.center} expired={expired} onDone={reload} />
  return (
    <SessionContext.Provider value={{ user: status.user, center: status.center, reload, logout }}>
      {children}
    </SessionContext.Provider>
  )
}
