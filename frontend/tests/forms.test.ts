import { describe, it, expect } from 'vitest'
import { ageOn, formatTime, parseTime, readTime, today } from '../src/lib/dateTime'
import { describeApiError } from '../src/lib/apiError'

describe('today', () => {
  it('usa il giorno del computer, non quello di Greenwich', () => {
    expect(today(new Date(2026, 0, 5, 0, 30))).toBe('2026-01-05')
    expect(today(new Date(2026, 11, 31, 23, 59))).toBe('2026-12-31')
  })
})

describe('tempi', () => {
  it.each([['4:05', 245], ['1:02:03', 3723], [' 75:30 ', 4530]])('legge %s', (text, s) => expect(parseTime(text)).toBe(s))
  it('vuoto: nessun valore', () => expect(parseTime('  ')).toBeUndefined())
  it.each(['45', '4:75', '1:60:00', 'abc', '4:', ':30', '4.30', '1:2:3:4', '0:00'])('"%s" non è leggibile', text => {
    expect(parseTime(text)).toBeNull()
  })
  it('un tempo illeggibile ferma il salvataggio e dice quale', () => {
    expect(() => readTime('10 km', '45.30')).toThrow('10 km: scrivi il tempo come minuti:secondi, per esempio 45:30')
    expect(readTime('10 km', '')).toBeUndefined()
    expect(readTime('10 km', '45:30')).toBe(2730)
  })
  it('scrive i tempi, senza mai arrivare a 60 secondi', () => {
    expect(formatTime(2730)).toBe('45:30')
    expect(formatTime(3723)).toBe('1:02:03')
    expect(formatTime(59.7)).toBe('1:00')
    expect(formatTime(null)).toBe('')
  })
})

describe('describeApiError', () => {
  it('nomina in italiano i campi dei test', () => {
    const msg = describeApiError({ formErrors: [], fieldErrors: { test_value: ['x'], date: ['x'], vertical_jump_cm: ['x'] } })
    expect(msg).toBe('Valori da controllare: valore del test, data, salto verticale')
  })
})

describe('ageOn', () => {
  it('compie gli anni il giorno esatto', () => {
    expect(ageOn('2000-05-15', '2026-05-14')).toBe(25)
    expect(ageOn('2000-05-15', '2026-05-15')).toBe(26)
    expect(ageOn('2000-02-29', '2026-02-28')).toBe(25)
  })
  it('senza data di nascita, o nel futuro, nessuna età', () => {
    expect(ageOn(undefined, '2026-05-14')).toBeNull()
    expect(ageOn('2027-01-01', '2026-05-14')).toBeNull()
  })
})
