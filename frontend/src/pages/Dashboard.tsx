import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Plus, Search } from 'lucide-react'
import { api } from '../api/client'
import AthleteCard from '../components/AthleteCard'
import type { Athlete } from '@shared/types'

export default function Dashboard() {
  const [athletes, setAthletes] = useState<Athlete[]>([])
  const [query, setQuery] = useState('')
  const [loading, setLoading] = useState(true)
  const navigate = useNavigate()

  useEffect(() => {
    api.athletes.list().then(setAthletes).finally(() => setLoading(false))
  }, [])

  const filtered = athletes.filter(a =>
    a.name.toLowerCase().includes(query.toLowerCase()) ||
    (a.sport ?? '').toLowerCase().includes(query.toLowerCase())
  )

  return (
    <div>
      <div className="topbar">
        <span className="topbar-logo">BIOFRAME</span>
        <span style={{ fontSize: '0.65rem', color: 'var(--text-muted)', fontStyle: 'italic' }}>profilazione atletica</span>
        <span style={{ flex: 1 }} />
      </div>

      <div className="container" style={{ paddingTop: 28, paddingBottom: 40 }}>
        <div style={{
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)', padding: '8px 14px',
          display: 'flex', alignItems: 'center', gap: 10, marginBottom: 20,
        }}>
          <Search size={16} color="var(--text-muted)" />
          <input
            style={{ background: 'none', border: 'none', outline: 'none', flex: 1, padding: 0 }}
            placeholder="Cerca per nome o sport..."
            value={query}
            onChange={e => setQuery(e.target.value)}
          />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 }}>
          <span style={{ fontSize: '0.8rem', color: 'var(--text-muted)' }}>
            {loading ? 'Caricamento...' : `${filtered.length} atleti`}
          </span>
          <button className="btn btn-primary" onClick={() => navigate('/athletes/new')}>
            <Plus size={14} /> Nuovo atleta
          </button>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
          {filtered.map(a => <AthleteCard key={a.id} athlete={a} />)}
          {!loading && filtered.length === 0 && (
            <div style={{ textAlign: 'center', padding: '60px 0', color: 'var(--text-muted)' }}>
              {query ? 'Nessun atleta trovato' : 'Nessun atleta. Crea il primo con "+ Nuovo atleta".'}
            </div>
          )}
        </div>
      </div>
    </div>
  )
}
