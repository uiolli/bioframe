import { useNavigate } from 'react-router-dom'
import { ArrowLeft, BookOpen, LogOut, Settings } from 'lucide-react'
import { useSession } from '../session/SessionContext'

export default function TopBar({ back }: { back?: string }) {
  const navigate = useNavigate()
  const { center, user, logout } = useSession()
  return (
    <div className="topbar">
      {back && <button className="icon-btn" aria-label="Indietro" onClick={() => navigate(back)}><ArrowLeft size={18} /></button>}
      {center?.logo && <img src={center.logo} alt="" style={{ height: 32, maxWidth: 90, objectFit: 'contain', background: '#fff', borderRadius: 5, padding: 3 }} />}
      <span style={{ flex: 1, minWidth: 0, fontWeight: 700, fontSize: '0.92rem', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{center?.name}</span>
      <span className="topbar-user">{user.username}</span>
      <a className="icon-btn" aria-label="Guida" title="Guida" href="/guida.html" target="_blank" rel="noopener"><BookOpen size={18} /></a>
      <button className="icon-btn" aria-label="Impostazioni" title="Impostazioni" onClick={() => navigate('/settings')}><Settings size={18} /></button>
      <button className="icon-btn" aria-label="Esci" title="Esci" onClick={logout}><LogOut size={18} /></button>
    </div>
  )
}
