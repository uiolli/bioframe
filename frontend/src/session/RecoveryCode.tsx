import { useState } from 'react'
import { Copy } from 'lucide-react'

/** Il codice si vede una volta sola: si prosegue dopo aver confermato di averlo salvato. */
export default function RecoveryCode({ code, onDone, doneLabel }: { code: string; onDone: () => void; doneLabel: string }) {
  const [saved, setSaved] = useState(false)
  const [copied, setCopied] = useState(false)
  return (
    <div className="stack">
      <p>Conserva questo codice fuori dal computer, per esempio stampato. Serve se nessun amministratore ricorda più la password. <strong>Non sarà mostrato di nuovo.</strong></p>
      <div data-testid="recovery-code" style={{
        fontFamily: 'Consolas, monospace', fontSize: '1.15rem', fontWeight: 700, letterSpacing: '0.04em', textAlign: 'center',
        padding: '16px 8px', border: '1px solid var(--border)', borderRadius: 'var(--radius-md)', background: 'var(--bg-primary)', userSelect: 'all',
      }}>{code}</div>
      <button type="button" className="btn btn-ghost" style={{ alignSelf: 'flex-start' }}
        onClick={() => navigator.clipboard.writeText(code).then(() => setCopied(true), () => {})}>
        <Copy size={14} /> {copied ? 'Copiato' : 'Copia'}
      </button>
      <label className="check"><input type="checkbox" checked={saved} onChange={e => setSaved(e.target.checked)} /> Ho salvato il codice</label>
      <button type="button" className="btn btn-primary" style={{ alignSelf: 'flex-start' }} disabled={!saved} onClick={onDone}>{doneLabel}</button>
    </div>
  )
}
