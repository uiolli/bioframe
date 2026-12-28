import { useState } from 'react'
import { ImagePlus, Trash2 } from 'lucide-react'
import { readLogo } from '../lib/center'
import { errorText } from '../lib/password'
import type { Center } from '@shared/types'

export const EMPTY_CENTER: Center = {
  name: '', address: null, zip: null, city: null, province: null, phone: null, email: null, website: null, vat_number: null, logo: null,
}

const FIELDS: { key: Exclude<keyof Center, 'logo'>; label: string; max: number; wide?: boolean; auto?: string }[] = [
  { key: 'name', label: 'Denominazione *', max: 120, wide: true, auto: 'organization' },
  { key: 'address', label: 'Indirizzo', max: 160, wide: true },
  { key: 'zip', label: 'CAP', max: 12 },
  { key: 'city', label: 'Città', max: 80 },
  { key: 'province', label: 'Provincia', max: 40 },
  { key: 'phone', label: 'Telefono', max: 40 },
  { key: 'email', label: 'Email', max: 120 },
  { key: 'website', label: 'Sito web', max: 160 },
  { key: 'vat_number', label: 'Partita IVA', max: 30 },
]

export default function CenterFields({ value, onChange, disabled }: { value: Center; onChange: (c: Center) => void; disabled?: boolean }) {
  const [error, setError] = useState('')

  async function pick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0]
    e.target.value = '' // permette di riscegliere lo stesso file
    if (!file) return
    setError('')
    try { onChange({ ...value, logo: await readLogo(file) }) } catch (err) { setError(errorText(err)) }
  }

  return (
    <div className="stack">
      <div className="form-grid">
        {FIELDS.map(f => (
          <div key={f.key} className="field-group" style={f.wide ? { gridColumn: '1 / -1' } : undefined}>
            <label htmlFor={`center-${f.key}`}>{f.label}</label>
            <input id={`center-${f.key}`} maxLength={f.max} autoComplete={f.auto ?? 'off'} disabled={disabled}
              value={value[f.key] ?? ''} onChange={e => onChange({ ...value, [f.key]: e.target.value })} />
          </div>
        ))}
      </div>
      <div className="field-group">
        <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>Logo (PNG o JPG, massimo 1 MB)</span>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12, flexWrap: 'wrap' }}>
          {value.logo && <img src={value.logo} alt="Logo del centro" style={{ maxHeight: 56, maxWidth: 180, background: '#fff', borderRadius: 6, padding: 6 }} />}
          {!disabled && (
            <label className="btn btn-ghost file-btn">
              <ImagePlus size={14} /> {value.logo ? 'Cambia logo' : 'Scegli logo'}
              <input type="file" accept="image/png,image/jpeg" onChange={pick} />
            </label>
          )}
          {!disabled && value.logo && (
            <button type="button" className="btn btn-ghost" onClick={() => onChange({ ...value, logo: null })}><Trash2 size={14} /> Togli</button>
          )}
        </div>
        {error && <div role="alert" className="form-error">{error}</div>}
      </div>
    </div>
  )
}
