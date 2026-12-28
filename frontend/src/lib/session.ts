import type { NewMeasurementSession } from '@shared/types'

export type GroupKey = 'skinfolds' | 'girths' | 'bones' | 'strength' | 'wellness'
interface Field { key: string; label: string; name: string }  // name: come si chiama in un messaggio

export const SESSION_GROUPS: { key: GroupKey; label: string; unit: string; fields: Field[] }[] = [
  { key: 'skinfolds', label: 'Pliche', unit: 'mm', fields: [
    { key: 'triceps_mm', label: 'Tricipite', name: 'plica del tricipite' },
    { key: 'subscapular_mm', label: 'Sottoscapolare', name: 'plica sottoscapolare' },
    { key: 'suprailiac_mm', label: 'Soprailiaca', name: 'plica soprailiaca' },
    { key: 'abdominal_mm', label: 'Addome', name: "plica dell'addome" },
    { key: 'thigh_mm', label: 'Coscia', name: 'plica della coscia' },
    { key: 'calf_mm', label: 'Polpaccio', name: 'plica del polpaccio' },
  ] },
  { key: 'girths', label: 'Circonferenze', unit: 'cm', fields: [
    { key: 'shoulders_cm', label: 'Spalle', name: 'circonferenza delle spalle' },
    { key: 'chest_cm', label: 'Torace', name: 'circonferenza del torace' },
    { key: 'arm_cm', label: 'Braccio contratto', name: 'circonferenza del braccio' },
    { key: 'waist_cm', label: 'Vita', name: 'circonferenza della vita' },
    { key: 'hips_cm', label: 'Fianchi', name: 'circonferenza dei fianchi' },
    { key: 'thigh_cm', label: 'Coscia', name: 'circonferenza della coscia' },
    { key: 'calf_cm', label: 'Polpaccio', name: 'circonferenza del polpaccio' },
  ] },
  { key: 'bones', label: 'Diametri ossei', unit: 'cm', fields: [
    { key: 'wrist_cm', label: 'Polso', name: 'diametro del polso' },
    { key: 'humerus_cm', label: 'Omero', name: "diametro dell'omero" },
    { key: 'femur_cm', label: 'Femore', name: 'diametro del femore' },
  ] },
  { key: 'strength', label: 'Forza (massimali)', unit: 'kg', fields: [
    { key: 'squat_1rm_kg', label: 'Squat', name: 'squat' },
    { key: 'bench_1rm_kg', label: 'Panca', name: 'panca' },
    { key: 'deadlift_1rm_kg', label: 'Stacco', name: 'stacco' },
  ] },
  { key: 'wellness', label: 'Benessere', unit: '', fields: [
    { key: 'hrv_ms', label: 'Variabilità cardiaca (ms)', name: 'variabilità cardiaca' },
    { key: 'readiness_score', label: 'Prontezza (1–10)', name: 'prontezza' },
    { key: 'fatigue_score', label: 'Fatica (1–10)', name: 'fatica' },
  ] },
]

const NAMES = Object.fromEntries(SESSION_GROUPS.flatMap(g => g.fields.map(f => [f.key, f.name])))
/** Senza queste misure il somatotipo non si calcola: addome, coscia e polso restano facoltativi. */
const SOMATOTYPE_NEEDS = ['triceps_mm', 'subscapular_mm', 'suprailiac_mm', 'calf_mm', 'humerus_cm', 'femur_cm', 'arm_cm', 'calf_cm']

export interface SessionForm {
  date: string
  height: string
  weight: string
  notes: string
  groups: GroupKey[]
  values: Record<string, string>
}

const parse = (s: string | undefined): number | undefined => s?.trim() ? Number(s.trim().replace(',', '.')) : undefined
const valid = (n: number | undefined) => n === undefined || (Number.isFinite(n) && n > 0)

/** Toglie i campi vuoti; `undefined` se non resta nulla. */
function filled<T extends object>(o: T): T | undefined {
  const entries = Object.entries(o).filter(([, v]) => v !== undefined)
  return entries.length ? Object.fromEntries(entries) as T : undefined
}

/** Prepara l'invio di una sessione. Un valore inserito viene salvato o segnalato, mai scartato in silenzio. */
export function buildSession(form: SessionForm): { payload: NewMeasurementSession } | { error: string } {
  if (!form.date) return { error: 'Indica la data della misurazione.' }
  const height = parse(form.height), weight = parse(form.weight)
  const inGroup = (key: GroupKey) => {
    const fields = form.groups.includes(key) ? SESSION_GROUPS.find(g => g.key === key)!.fields : []
    return Object.fromEntries(fields.map(f => [f.key, parse(form.values[f.key])]))
  }
  const skinfolds = inGroup('skinfolds'), girths = inGroup('girths'), bones = inGroup('bones')
  const strength = inGroup('strength'), wellness = inGroup('wellness')
  const body: Record<string, number | undefined> = { ...skinfolds, ...girths, ...bones }

  const wrong = [
    ...(valid(height) ? [] : ['statura']), ...(valid(weight) ? [] : ['peso']),
    ...Object.entries({ ...body, ...strength, ...wellness }).filter(([, v]) => !valid(v)).map(([k]) => NAMES[k]),
  ]
  if (wrong.length) return { error: `Valori da controllare: ${wrong.join(', ')}.` }

  const hasSkinfolds = !!filled(skinfolds)
  if (hasSkinfolds) {
    const missing = [
      ...(height ? [] : ['statura']), ...(weight ? [] : ['peso']),
      ...SOMATOTYPE_NEEDS.filter(k => body[k] === undefined).map(k => NAMES[k]),
    ]
    if (missing.length) return { error: `Con le pliche servono anche: ${missing.join(', ')}.` }
  }
  if (filled(strength) && !weight) return { error: 'Con la forza serve anche il peso.' }
  if (weight && !height) return { error: 'Con il peso serve anche la statura.' }

  const parts = filled({
    somatotype: hasSkinfolds ? filled({
      ...skinfolds, ...bones, arm_circ_cm: girths.arm_cm, calf_circ_cm: girths.calf_cm,
    }) as unknown as NewMeasurementSession['somatotype'] : undefined,
    anthropometry: filled({ ...girths, wrist_cm: bones.wrist_cm, humerus_diam_cm: bones.humerus_cm, femur_diam_cm: bones.femur_cm }),
    strength: filled(strength),
    wellness: filled(wellness),
  })
  if (!parts && !weight) return { error: 'Inserisci almeno una misura.' }
  return { payload: {
    date: form.date,
    ...(weight ? { height_cm: height, weight_kg: weight } : {}),
    ...(form.notes.trim() ? { notes: form.notes.trim() } : {}),
    ...parts,
  } }
}
