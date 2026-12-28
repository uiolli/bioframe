const FREE_ATTEMPTS = 5
const FIRST_WAIT_MS = 30_000
const MAX_WAIT_MS = 15 * 60_000
const MAX_KEYS = 1000

/** Dopo 5 errori di fila impone un'attesa che raddoppia a ogni nuovo errore, fino a 15 minuti. */
export class Throttle {
  private tries = new Map<string, { failures: number; until: number }>()

  /**
   * Registra il tentativo prima della verifica, così richieste simultanee non aggirano il limite.
   * Restituisce i secondi da aspettare, o 0 se si può procedere.
   */
  attempt(key: string): number {
    const t = this.tries.get(key) ?? { failures: 0, until: 0 }
    const left = t.until - Date.now()
    if (left > 0) return Math.ceil(left / 1000)
    t.failures++
    if (t.failures >= FREE_ATTEMPTS) {
      t.until = Date.now() + Math.min(FIRST_WAIT_MS * 2 ** (t.failures - FREE_ATTEMPTS), MAX_WAIT_MS)
    }
    this.tries.delete(key) // reinserito in coda: si scartano le chiavi più vecchie
    this.tries.set(key, t)
    if (this.tries.size > MAX_KEYS) this.tries.delete(this.tries.keys().next().value!)
    return 0
  }

  success(key: string) { this.tries.delete(key) }
}
