import { useState } from 'react'
import { MIN_PASSWORD } from '../lib/password'

interface Props {
  password: string
  confirm: string
  onChange: (password: string, confirm: string) => void
  label?: string
}

export default function PasswordFields({ password, confirm, onChange, label = 'Password' }: Props) {
  const [visible, setVisible] = useState(false)
  const type = visible ? 'text' : 'password'
  return (
    <>
      <div className="field-group">
        <label htmlFor="new-password">{label} (almeno {MIN_PASSWORD} caratteri)</label>
        <input id="new-password" type={type} autoComplete="new-password" value={password} onChange={e => onChange(e.target.value, confirm)} />
      </div>
      <div className="field-group">
        <label htmlFor="confirm-password">Ripeti la password</label>
        <input id="confirm-password" type={type} autoComplete="new-password" value={confirm} onChange={e => onChange(password, e.target.value)} />
      </div>
      <label className="check"><input type="checkbox" checked={visible} onChange={e => setVisible(e.target.checked)} /> Mostra le password</label>
    </>
  )
}
