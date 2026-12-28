import { useState } from 'react'
import type { ReactNode } from 'react'
import { Pencil, Trash2, ChevronDown, ChevronUp } from 'lucide-react'
import { plain } from '../lib/format'

export interface Column<T> {
  key: keyof T
  label: string
  format?: (val: unknown) => ReactNode
}

interface Props<T extends { id: number; date: string }> {
  measurements: T[]
  columns: Column<T>[]
  onEdit: (m: T) => void
  onDelete: (id: number) => void
}

const day = (m: { date: string }) => new Date(m.date).toLocaleDateString('it-IT')

export default function MeasurementHistory<T extends { id: number; date: string }>({
  measurements, columns, onEdit, onDelete,
}: Props<T>) {
  const [confirmDelete, setConfirmDelete] = useState<number | null>(null)
  const [sortAsc, setSortAsc] = useState(false)

  const sorted = [...measurements].sort((a, b) =>
    sortAsc ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date) || b.id - a.id
  )

  if (sorted.length === 0) {
    return (
      <div style={{ textAlign: 'center', padding: '40px 0', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
        Nessuna misurazione registrata
      </div>
    )
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
      <div style={{ display: 'flex', justifyContent: 'flex-end', marginBottom: 4 }}>
        <button className="icon-btn" onClick={() => setSortAsc(v => !v)} style={{ fontSize: '0.72rem', gap: 4, display: 'flex', alignItems: 'center' }}>
          {sortAsc ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
          {sortAsc ? 'Meno recente' : 'Più recente'}
        </button>
      </div>

      {sorted.map(m => (
        <div key={m.id} style={{
          background: 'var(--bg-card)', border: '1px solid var(--border)',
          borderRadius: 'var(--radius-md)', padding: '10px 14px',
          display: 'flex', alignItems: 'center', gap: 12,
        }}>
          {/* Date — fixed width */}
          <span style={{ fontSize: '0.78rem', color: 'var(--text-secondary)', flexShrink: 0, width: 90 }}>
            {day(m)}
          </span>

          {/* Data columns — auto-sized columns, nowrap, horizontal scroll if overflow */}
          <div style={{ flex: 1, overflowX: 'auto', minWidth: 0 }}>
            <div style={{
              display: 'grid',
              gridTemplateColumns: `repeat(${columns.length}, auto)`,
              gap: '0 16px',
              whiteSpace: 'nowrap',
            }}>
              {columns.map(col => {
                const val = m[col.key]
                const isEmpty = val == null
                return (
                  <span key={String(col.key)} style={{ fontSize: '0.82rem' }}>
                    <span style={{ color: 'var(--text-muted)', marginRight: 4, fontSize: '0.7rem' }}>
                      {col.label}
                    </span>
                    <span style={{ color: isEmpty ? 'var(--text-muted)' : 'var(--text-primary)', fontWeight: isEmpty ? 400 : 500 }}>
                      {isEmpty ? '—' : (col.format ? col.format(val) : plain(val))}
                    </span>
                  </span>
                )
              })}
            </div>
          </div>

          {/* Actions */}
          <div style={{ display: 'flex', gap: 6, alignItems: 'center', flexShrink: 0 }}>
            {confirmDelete === m.id ? (
              <>
                <button className="btn btn-danger" style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                  onClick={() => { onDelete(m.id); setConfirmDelete(null) }}>
                  Conferma
                </button>
                <button className="btn btn-ghost" style={{ padding: '4px 10px', fontSize: '0.75rem' }}
                  onClick={() => setConfirmDelete(null)}>
                  Annulla
                </button>
              </>
            ) : (
              <>
                <button className="icon-btn" aria-label={`Modifica la misurazione del ${day(m)}`} title="Modifica" onClick={() => onEdit(m)}><Pencil size={14} /></button>
                <button className="icon-btn" aria-label={`Elimina la misurazione del ${day(m)}`} title="Elimina" onClick={() => setConfirmDelete(m.id)} style={{ color: 'var(--danger)' }}>
                  <Trash2 size={14} />
                </button>
              </>
            )}
          </div>
        </div>
      ))}
    </div>
  )
}
