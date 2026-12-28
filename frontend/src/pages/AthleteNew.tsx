import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Save } from 'lucide-react'
import { api } from '../api/client'
import TopBar from '../components/TopBar'

export default function AthleteNew() {
  const navigate = useNavigate()
  const [form, setForm] = useState({ name: '', birth_date: '', sex: '' as 'M' | 'F' | '', sport: '', notes: '' })
  const [error, setError] = useState('')
  const [saving, setSaving] = useState(false)

  const set = (k: keyof typeof form) => (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) =>
    setForm(f => ({ ...f, [k]: e.target.value }))

  async function save() {
    if (!form.name.trim()) { setError('Il nome è obbligatorio'); return }
    setSaving(true)
    try {
      const a = await api.athletes.create({
        name: form.name.trim(),
        birth_date: form.birth_date || undefined,
        sex: (form.sex as 'M' | 'F') || undefined,
        sport: form.sport || undefined,
        notes: form.notes || undefined,
      })
      navigate(`/athletes/${a.id}`)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
      setSaving(false)
    }
  }

  return (
    <div>
      <TopBar back="/" />
      <div className="container" style={{ paddingTop: 28, maxWidth: 560 }}>
        <h2 style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: 24 }}>Nuovo atleta</h2>

        <div className="card">
          <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
            <label className="field-group">
              <span className="field-label">Nome *</span>
              <input value={form.name} onChange={set('name')} placeholder="Es. Luca Bianchi" autoFocus />
            </label>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 12 }}>
              <label className="field-group">
                <span className="field-label">Data di nascita</span>
                <input type="date" value={form.birth_date} onChange={set('birth_date')} />
              </label>
              <label className="field-group">
                <span className="field-label">Sesso</span>
                <select value={form.sex} onChange={set('sex')}>
                  <option value="">—</option>
                  <option value="M">Maschio</option>
                  <option value="F">Femmina</option>
                </select>
              </label>
            </div>
            <label className="field-group">
              <span className="field-label">Sport / disciplina</span>
              <input value={form.sport} onChange={set('sport')} placeholder="Es. Calcio, Nuoto, Pesistica..." />
            </label>
            <label className="field-group">
              <span className="field-label">Note</span>
              <textarea value={form.notes} onChange={set('notes')} rows={3} style={{ resize: 'vertical' }} />
            </label>
            {error && <div style={{ color: 'var(--danger)', fontSize: '0.82rem' }}>{error}</div>}
            <button className="btn btn-primary" onClick={save} disabled={saving} style={{ alignSelf: 'flex-start' }}>
              <Save size={14} /> {saving ? 'Salvataggio...' : 'Salva atleta'}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
