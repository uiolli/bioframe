const two = (n: number) => String(n).padStart(2, '0')

/** Il giorno di oggi secondo l'orologio del computer (AAAA-MM-GG). */
export function today(now = new Date()): string {
  return `${now.getFullYear()}-${two(now.getMonth() + 1)}-${two(now.getDate())}`
}

/** Secondi da "min:sec" o "ore:min:sec". `undefined` se vuoto, `null` se non si legge. */
export function parseTime(text: string): number | undefined | null {
  if (!text.trim()) return undefined
  const m = /^(?:(\d+):([0-5]?\d)|(\d+)):([0-5]\d)$/.exec(text.trim())
  if (!m) return null
  const seconds = Number(m[1] ?? 0) * 3600 + Number(m[2] ?? m[3]) * 60 + Number(m[4])
  return seconds || null
}

/** Come parseTime, ma un tempo illeggibile è un errore da mostrare. */
export function readTime(label: string, text: string): number | undefined {
  const seconds = parseTime(text)
  if (seconds === null) throw new Error(`${label}: scrivi il tempo come minuti:secondi, per esempio 45:30`)
  return seconds
}

export function formatTime(secs?: number | null): string {
  if (!secs) return ''
  const total = Math.round(secs)
  const h = Math.floor(total / 3600), m = Math.floor((total % 3600) / 60), s = total % 60
  return h > 0 ? `${h}:${two(m)}:${two(s)}` : `${m}:${two(s)}`
}

/** Anni compiuti in un certo giorno (date AAAA-MM-GG). */
export function ageOn(birth: string | null | undefined, day: string): number | null {
  if (!birth || birth > day) return null
  return Number(day.slice(0, 4)) - Number(birth.slice(0, 4)) - (day.slice(5) < birth.slice(5) ? 1 : 0)
}
