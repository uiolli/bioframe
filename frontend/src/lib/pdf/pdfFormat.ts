import { formatTime } from '../dateTime'
import { plain } from '../format'
import { formatDay } from '../silhouette/measures'

// I font standard del PDF non hanno il segno meno tipografico né i numeri in pedice: qui si usa «-».

/** Un valore con la sua unità, o «-» se manca. */
export const withUnit = (v: number | null | undefined, unit = ''): string => v == null ? '-' : `${plain(v)}${unit}`

/** Un valore con un numero fisso di decimali. */
export const fixed = (v: number | null | undefined, digits: number, unit = ''): string =>
  v == null ? '-' : `${v.toFixed(digits).replace('.', ',')}${unit}`

export const time = (s: number | null | undefined): string => formatTime(s) || '-'

type Maybe = number | null | undefined

/** Quanto è cambiato un valore da una certa data, per esempio «-1,5 dal 5 gen 2026». */
export function changeText(prev: Maybe, curr: Maybe, since: string | undefined, digits = 1): string {
  if (prev == null || curr == null || !since) return ''
  const d = Number((curr - prev).toFixed(digits))
  return `${d === 0 ? 'invariato' : `${d > 0 ? '+' : ''}${fixed(d, digits)}`} dal ${formatDay(since)}`
}

export function timeChangeText(prev: Maybe, curr: Maybe, since: string | undefined): string {
  if (prev == null || curr == null || !since) return ''
  const d = Math.round(curr - prev), abs = Math.abs(d)
  const text = d === 0 ? 'invariato' : `${d > 0 ? '+' : '-'}${Math.floor(abs / 60)}'${String(abs % 60).padStart(2, '0')}`
  return `${text} dal ${formatDay(since)}`
}
