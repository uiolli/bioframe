import { Fragment, useEffect, useState } from 'react'
import { Link, useParams, useNavigate, Outlet } from 'react-router-dom'
import { FileText, Pencil, Plus, Save, Trash2, X } from 'lucide-react'
import { api } from '../api/client'
import TopBar from '../components/TopBar'
import { useSession } from '../session/SessionContext'
import AthleteNav from '../components/AthleteNav'
import NewSessionDialog from '../components/NewSessionDialog'
import type { Athlete } from '@shared/types'

function ageFromBirth(birth_date?: string) {
  if (!birth_date) return null
  const diff = Date.now() - new Date(birth_date).getTime()
  return Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25))
}

export default function AthleteProfile() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [athlete, setAthlete] = useState<Athlete | null>(null)
  const { user } = useSession()
  const [editing, setEditing] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const [measuring, setMeasuring] = useState(false)
  const [saved, setSaved] = useState(0) // sessioni salvate: al cambio la pagina si rilegge
  const [form, setForm] = useState({ name: '', birth_date: '', sex: '' as 'M' | 'F' | '', sport: '', notes: '' })

  useEffect(() => {
    api.athletes.get(Number(id)).then(a => {
      setAthlete(a)
      setForm({ name: a.name, birth_date: a.birth_date ?? '', sex: a.sex ?? '', sport: a.sport ?? '', notes: a.notes ?? '' })
    })
  }, [id])

  async function saveEdit() {
    if (!athlete) return
    const updated = await api.athletes.update(athlete.id, {
      name: form.name, birth_date: form.birth_date || undefined,
      sex: (form.sex as 'M' | 'F') || undefined,
      sport: form.sport || undefined, notes: form.notes || undefined,
    })
    setAthlete(updated)
    setEditing(false)
  }

  async function remove() {
    if (!athlete) return
    await api.athletes.delete(athlete.id)
    navigate('/', { replace: true })
  }

  if (!athlete) return <div style={{ padding: 40, textAlign: 'center', color: 'var(--text-muted)' }}>Caricamento...</div>

  const ageVal = ageFromBirth(athlete.birth_date)
  const meta = [athlete.sport, ageVal && `${ageVal} anni`, athlete.sex].filter(Boolean).join(' · ')

  return (
    <div>
      <TopBar back="/" />

      <header className="athlete-head"><div className="container">
        {editing ? (
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 10, alignItems: 'flex-end' }}>
            <input value={form.name} onChange={e => setForm(f => ({ ...f, name: e.target.value }))} style={{ width: 200 }} placeholder="Nome" />
            <input type="date" value={form.birth_date} onChange={e => setForm(f => ({ ...f, birth_date: e.target.value }))} style={{ width: 150 }} />
            <select value={form.sex} onChange={e => setForm(f => ({ ...f, sex: e.target.value as 'M' | 'F' | '' }))} style={{ width: 100 }}>
              <option value="">Sesso</option><option value="M">M</option><option value="F">F</option>
            </select>
            <input value={form.sport} onChange={e => setForm(f => ({ ...f, sport: e.target.value }))} style={{ width: 180 }} placeholder="Sport" />
            <button className="btn btn-primary" onClick={saveEdit}><Save size={13} /> Salva</button>
            <button className="btn btn-ghost" aria-label="Annulla" onClick={() => { setEditing(false); setConfirming(false) }}><X size={13} /></button>
            {user.role === 'admin' && !confirming && (
              <button className="btn btn-danger" onClick={() => setConfirming(true)}><Trash2 size={13} /> Elimina atleta</button>
            )}
            {confirming && (
              <div role="alert" style={{ width: '100%', display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, fontSize: '0.88rem' }}>
                Eliminare {athlete.name} e tutte le sue misurazioni? Non si può annullare.
                <button className="btn btn-danger" onClick={remove}>Elimina definitivamente</button>
                <button className="btn btn-ghost" onClick={() => setConfirming(false)}>Annulla</button>
              </div>
            )}
          </div>
        ) : (
          <div className="athlete-row">
            <div style={{ flex: '1 1 220px', minWidth: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                <h1>{athlete.name}</h1>
                <button className="icon-btn" aria-label="Modifica atleta" title="Modifica atleta" onClick={() => setEditing(true)}><Pencil size={15} /></button>
              </div>
              {meta && <div className="hint">{meta}</div>}
            </div>
            <Link className="btn btn-ghost" to="report"><FileText size={15} /> Report PDF</Link>
            <button className="btn btn-primary" onClick={() => setMeasuring(true)}><Plus size={16} /> Nuova misurazione</button>
          </div>
        )}
        <AthleteNav athleteId={athlete.id} />
      </div></header>

      <div className="container" style={{ paddingTop: 24, paddingBottom: 40 }}>
        {saved > 0 && <div role="status" className="saved-note" key={`note-${saved}`}>Sessione salvata.</div>}
        <Fragment key={saved}><Outlet context={athlete} /></Fragment>
      </div>
      <NewSessionDialog athleteId={athlete.id} open={measuring} onClose={() => setMeasuring(false)}
        onSaved={() => { setMeasuring(false); setSaved(n => n + 1); navigate(`/athletes/${athlete.id}`) }} />
    </div>
  )
}
