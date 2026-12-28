import { z } from 'zod'

/** Una data esistente nel formato AAAA-MM-GG. */
export function isDate(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false
  const d = new Date(`${text}T00:00:00Z`)
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(text)
}

export const dateField = z.string().refine(isDate, 'Data non valida')

/** Una misura con la sola data (ed eventualmente le note) non dice niente: serve almeno un valore. */
export const withSomeValue = <S extends z.AnyZodObject>(schema: S) => schema.refine(
  d => Object.entries(d).some(([k, v]) => v !== undefined && k !== 'date' && k !== 'notes'),
  { message: 'Inserisci almeno un valore' },
)
