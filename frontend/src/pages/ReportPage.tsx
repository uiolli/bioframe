import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { FileText } from 'lucide-react'
import { pdf } from '@react-pdf/renderer'
import { api } from '../api/client'
import SilhouetteReportOptions from '../components/SilhouetteReportOptions'
import ReportDocument, { type ReportData, type SilhouetteChoice } from '../lib/pdf/ReportDocument'
import { REPORT_SECTIONS } from '../lib/reportSections'
import { withFullComposition } from '../lib/composition'
import ErrorNote from '../components/ErrorNote'
import { today } from '../lib/dateTime'
import { errorText } from '../lib/password'
import type { Athlete, Center } from '@shared/types'

export default function ReportPage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)

  const [athlete, setAthlete] = useState<Athlete | null>(null)
  const [center, setCenter] = useState<Center | null>(null)
  const [reportDate, setReportDate] = useState(today)
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [available, setAvailable] = useState<Set<string>>(new Set())
  const [silhouette, setSilhouette] = useState<SilhouetteChoice | undefined>()
  const [error, setError] = useState('')
  const [generating, setGenerating] = useState(false)
  const [allData, setAllData] = useState<Omit<ReportData, 'athlete' | 'center' | 'reportDate' | 'sections' | 'silhouette'> | null>(null)

  useEffect(() => {
    const fail = (e: unknown) => setError(errorText(e))
    api.athletes.get(athleteId).then(setAthlete, fail)
    api.center.get().then(setCenter, fail)

    Promise.all([
      api.somatotype.list(athleteId),
      api.bodyComposition.list(athleteId),
      api.dexa.list(athleteId),
      api.strength.list(athleteId),
      api.endurance.list(athleteId),
      api.flexibility.list(athleteId),
      api.speed.list(athleteId),
      api.running.list(athleteId),
      api.anthropometry.list(athleteId),
      api.wellness.list(athleteId),
      api.strongfirstTestSfg1.list(athleteId),
      api.strongfirstTestSfg2.list(athleteId),
      api.strongfirstSs.list(athleteId),
      api.strongfirstEtk.list(athleteId),
      api.strongfirstPm.list(athleteId),
    ]).then(([soma, body, dexa, str, end, flex, spd, run, anthro, well, sfg1, sfg2, ss, etk, pm]) => {
      const data = {
        somatotype: soma,
        bodyComposition: body,
        dexa,
        strength: str,
        endurance: end,
        flexibility: flex,
        speed: spd,
        running: run,
        anthropometry: anthro,
        wellness: well,
        strongfirst: { sfg1, sfg2, ss, etk, pm },
      }
      setAllData(data)

      const avail = new Set<string>()
      if (soma.length > 0) avail.add('somatotype')
      if (body.length > 0 || dexa.length > 0 || withFullComposition(soma).length > 0) avail.add('bodyComposition')
      if (str.length > 0) avail.add('strength')
      if (end.length > 0) avail.add('endurance')
      if (flex.length > 0) avail.add('flexibility')
      if (spd.length > 0) avail.add('speed')
      if (run.length > 0) avail.add('running')
      if (anthro.length > 0) avail.add('anthropometry')
      if (well.length > 0) avail.add('wellness')
      if (sfg1.length > 0 || sfg2.length > 0 || ss.length > 0 || etk.length > 0 || pm.length > 0) avail.add('strongfirst')
      setAvailable(avail)
      setSelected(new Set(avail))
    }).catch(fail)
  }, [athleteId])

  function toggleSection(key: string) {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  async function handleGenerate() {
    if (!athlete || !allData || selected.size === 0) return
    setError('')
    setGenerating(true)
    try {
      const data: ReportData = {
        athlete,
        center,
        reportDate,
        sections: REPORT_SECTIONS.map(s => s.key).filter(k => selected.has(k)),
        ...allData,
        silhouette,
      }
      const blob = await pdf(<ReportDocument data={data} />).toBlob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `bioframe-report-${athlete.name.toLowerCase().replace(/\s+/g, '-')}-${reportDate}.pdf`
      a.click()
      setTimeout(() => URL.revokeObjectURL(url), 60_000) // Safari può leggere il file dopo il clic
    } catch (e) {
      console.error(e)
      setError('Il PDF non è stato creato. Riprova; se succede ancora, prova a togliere qualche sezione.')
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div>
      <div className="form-section">
        <div className="form-section-title">Genera Report PDF</div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 8 }}>
          {/* Date field */}
          <label className="field-group" style={{ maxWidth: 200 }}>
            <span className="field-label">Data report</span>
            <input type="date" value={reportDate} onChange={e => setReportDate(e.target.value)} />
          </label>

          {/* Section checklist */}
          <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>
              Sezioni da includere
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8 }}>
              {REPORT_SECTIONS.map(s => {
                const isAvail = available.has(s.key)
                const isSel = selected.has(s.key)
                return (
                  <label
                    key={s.key}
                    style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: isAvail ? 'pointer' : 'default', opacity: isAvail ? 1 : 0.4 }}
                  >
                    <input
                      type="checkbox"
                      checked={isSel}
                      disabled={!isAvail}
                      onChange={() => toggleSection(s.key)}
                      style={{ width: 14, height: 14, accentColor: 'var(--command)' }}
                    />
                    <span style={{ fontSize: '0.85rem', color: isAvail ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                      {s.label}
                    </span>
                    {!isAvail && (
                      <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>(nessun dato)</span>
                    )}
                  </label>
                )
              })}
            </div>
          </div>

          {allData && selected.has('somatotype') && (
            <SilhouetteReportOptions
              somatotypes={allData.somatotype} anthropometry={allData.anthropometry} sex={athlete?.sex ?? 'M'}
              value={silhouette} onChange={setSilhouette}
            />
          )}

          {/* Generate button */}
          <div>
            <button
              className="btn btn-primary"
              onClick={handleGenerate}
              disabled={generating || selected.size === 0 || !allData || !center}
            >
              <FileText size={14} />
              {generating ? 'Generazione in corso...' : `Genera PDF (${selected.size} ${selected.size === 1 ? 'sezione' : 'sezioni'})`}
            </button>
            <ErrorNote error={error} />
          </div>
        </div>
      </div>
    </div>
  )
}
