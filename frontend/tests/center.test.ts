import { describe, it, expect } from 'vitest'
import { centerAddress, centerContacts } from '../src/lib/center'
import { passwordProblem } from '../src/lib/password'
import type { Center } from '@shared/types'

const EMPTY: Center = { name: 'Centro', address: null, zip: null, city: null, province: null, phone: null, email: null, website: null, vat_number: null, logo: null }

describe('indirizzo e recapiti del centro', () => {
  it('compone le righe complete', () => {
    const c = { ...EMPTY, address: 'Via Roma 1', zip: '00100', city: 'Roma', province: 'RM', phone: '06 123', email: 'a@b.it', website: 'b.it', vat_number: '0123' }
    expect(centerAddress(c)).toBe('Via Roma 1, 00100 Roma (RM)')
    expect(centerContacts(c)).toBe('Tel. 06 123 · a@b.it · b.it · P. IVA 0123')
  })
  it('salta i campi vuoti senza lasciare separatori', () => {
    expect(centerAddress(EMPTY)).toBe('')
    expect(centerContacts(EMPTY)).toBe('')
    expect(centerAddress({ ...EMPTY, province: 'RM' })).toBe('(RM)')
    expect(centerAddress({ ...EMPTY, city: 'Roma' })).toBe('Roma')
    expect(centerContacts({ ...EMPTY, email: 'a@b.it' })).toBe('a@b.it')
  })
})

describe('passwordProblem', () => {
  it('chiede almeno 10 caratteri e la conferma uguale', () => {
    expect(passwordProblem('corta', 'corta')).toMatch(/10 caratteri/)
    expect(passwordProblem('abbastanza-lunga', 'diversa')).toMatch(/non coincidono/)
    expect(passwordProblem('abbastanza-lunga', 'abbastanza-lunga')).toBeNull()
  })
})
