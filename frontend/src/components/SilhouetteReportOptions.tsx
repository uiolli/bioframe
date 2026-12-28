import { useEffect } from 'react'
import type { AnthropometryMeasurement, SomatotypeMeasurement } from '@shared/types'
import type { DetailKey, Sex } from '../lib/silhouette/geometry'
import type { SilhouetteChoice } from '../lib/pdf/ReportDocument'
import {
  DETAILS, MAX_PDF_DETAILS, compareMeasures, defaultDetails, detailDiffs, formatDay, formatDiff, isSelectable,
  newestFirst, olderThan, resolveMeasures,
} from '../lib/silhouette/measures'

interface Props {
  somatotypes: SomatotypeMeasurement[]
  anthropometry: AnthropometryMeasurement[]
  sex: Sex
  value: SilhouetteChoice | undefined
  onChange: (v: SilhouetteChoice | undefined) => void
}

/** Date e dettagli della pagina «Evoluzione della forma» del report. */
export default function SilhouetteReportOptions({ somatotypes, anthropometry, sex, value, onChange }: Props) {
  const sorted = newestFirst(somatotypes)

  function diffsFor(currentId: number, previousId: number) {
    const get = (id: number) => resolveMeasures(sorted.find(m => m.id === id)!, anthropometry, sex)
    return compareMeasures(get(currentId), get(previousId)).diffs
  }

  /** Nuove date: riparte dai dettagli cambiati di più. */
  function choose(currentId: number, previousId?: number) {
    const older = olderThan(sorted, currentId)
    const prev = older.find(m => m.id === previousId) ?? older[older.length - 1]
    onChange(prev && { currentId, previousId: prev.id, details: defaultDetails(diffsFor(currentId, prev.id)) })
  }

  useEffect(() => {
    if (sorted.length > 1) choose(sorted[0].id)
    else onChange(undefined)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [somatotypes, anthropometry, sex])

  if (!value || !sorted.some(m => m.id === value.currentId)) return null
  const diffs = diffsFor(value.currentId, value.previousId)

  function toggle(key: DetailKey) {
    const details = value!.details.includes(key) ? value!.details.filter(d => d !== key) : [...value!.details, key]
    onChange({ ...value!, details })
  }

  return (
    <div>
      <div className="label" style={{ marginBottom: 10, color: 'var(--text-secondary)' }}>Evoluzione della forma</div>
      <div style={{ display: 'flex', gap: 16, flexWrap: 'wrap', marginBottom: 12 }}>
        <div className="field-group" style={{ width: 150 }}>
          <label htmlFor="rep-current">Data</label>
          <select id="rep-current" value={value.currentId} onChange={e => choose(Number(e.target.value), value.previousId)}>
            {sorted.slice(0, -1).map(m => <option key={m.id} value={m.id}>{formatDay(m.date)}</option>)}
          </select>
        </div>
        <div className="field-group" style={{ width: 150 }}>
          <label htmlFor="rep-previous">Confronta con</label>
          <select id="rep-previous" value={value.previousId} onChange={e => choose(value.currentId, Number(e.target.value))}>
            {olderThan(sorted, value.currentId).map(m => <option key={m.id} value={m.id}>{formatDay(m.date)}</option>)}
          </select>
        </div>
      </div>
      <div style={{ fontSize: '0.75rem', color: 'var(--text-secondary)', marginBottom: 8 }}>
        Dettagli ingranditi, fino a {MAX_PDF_DETAILS}. Sono proposti quelli cambiati di più.
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(260px, 1fr))', gap: 8 }}>
        {DETAILS.map(d => {
          const checked = value.details.includes(d.key)
          const available = isSelectable(d.key, diffs)
          const disabled = !available || (!checked && value.details.length >= MAX_PDF_DETAILS)
          const info = available
            ? detailDiffs(d.key, diffs).map(x => formatDiff(x.diff)).join(' / ')
            : 'non misurato in entrambe le date'
          return (
            <label key={d.key} style={{ display: 'flex', alignItems: 'center', gap: 8, fontSize: '0.85rem', cursor: disabled ? 'default' : 'pointer', opacity: disabled ? 0.55 : 1 }}>
              <input type="checkbox" checked={checked} disabled={disabled} onChange={() => toggle(d.key)}
                style={{ width: 14, height: 14, accentColor: 'var(--accent-meso)' }} />
              {d.label}
              <span style={{ fontSize: '0.75rem', color: 'var(--text-secondary)' }}>{info}</span>
            </label>
          )
        })}
      </div>
    </div>
  )
}
