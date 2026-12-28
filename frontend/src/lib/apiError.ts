const FIELDS: Record<string, string> = {
  center: 'dati del centro', admin: 'nome utente e password', username: 'nome utente', password: 'password', role: 'ruolo',
  name: 'nome', email: 'email', phone: 'telefono', website: 'sito web', vat_number: 'partita IVA', logo: 'logo (PNG o JPG, massimo 1 MB)',
  date: 'data', height_cm: 'altezza', weight_kg: 'peso', body_weight_kg: 'peso',
  triceps_mm: 'plica tricipite', subscapular_mm: 'plica sottoscapolare', suprailiac_mm: 'plica soprailiaca',
  calf_mm: 'plica polpaccio', abdominal_mm: 'plica addome', thigh_mm: 'plica coscia',
  humerus_cm: 'diametro omero', femur_cm: 'diametro femore', wrist_cm: 'diametro polso',
  arm_circ_cm: 'circonferenza braccio', calf_circ_cm: 'circonferenza polpaccio',
  bmc_kg: 'contenuto minerale', bmd_g_cm2: 'densità minerale', z_score: 'Z-score', t_score: 'T-score',
}

/** Trasforma l'errore dell'API (testo o elenco di campi non validi) in una frase leggibile. */
export function describeApiError(error: unknown): string {
  if (typeof error === 'string') return error
  const e = error as { formErrors?: string[]; fieldErrors?: Record<string, unknown> } | null
  if (e?.formErrors?.length) return e.formErrors.join('. ')
  const fields = Object.keys(e?.fieldErrors ?? {})
  return fields.length ? `Valori da controllare: ${fields.map(f => FIELDS[f] ?? f).join(', ')}` : 'Dati non validi'
}
