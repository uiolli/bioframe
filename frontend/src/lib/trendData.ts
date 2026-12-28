/**
 * Serie per i grafici di andamento: un punto per misurazione, dalla più vecchia
 * alla più recente. I valori mancanti restano `null`, così ogni punto resta
 * allineato alla propria data.
 */
export function trendData<T>(newestFirst: T[], value: (m: T) => number | null | undefined): (number | null)[] {
  return [...newestFirst].reverse().map(m => value(m) ?? null)
}
