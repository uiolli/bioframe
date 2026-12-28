import { createHash, randomBytes, randomInt, scrypt, timingSafeEqual, type ScryptOptions } from 'crypto'

const COST: ScryptOptions = { N: 2 ** 15, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }
const KEY_LENGTH = 32

const derive = (secret: string, salt: Buffer) => new Promise<Buffer>((resolve, reject) =>
  scrypt(secret.normalize('NFKC'), salt, KEY_LENGTH, COST, (err, key) => err ? reject(err) : resolve(key)))

/** Formato: `scrypt$<sale hex>$<hash hex>`. */
export async function hashSecret(secret: string): Promise<string> {
  const salt = randomBytes(16)
  return `scrypt$${salt.toString('hex')}$${(await derive(secret, salt)).toString('hex')}`
}

/** Senza hash fa comunque il calcolo, così il tempo di risposta non rivela se l'utente esiste. */
export async function verifySecret(secret: string, stored: string | undefined): Promise<boolean> {
  const [scheme, salt, hash] = (stored ?? '').split('$')
  const known = scheme === 'scrypt' && !!salt && hash?.length === KEY_LENGTH * 2
  const key = await derive(secret, known ? Buffer.from(salt, 'hex') : Buffer.alloc(16))
  return known && timingSafeEqual(key, Buffer.from(hash, 'hex'))
}

export const newToken = () => randomBytes(32).toString('base64url')
export const tokenHash = (token: string) => createHash('sha256').update(token).digest('hex')

// Senza 0, 1, I, L, O: il codice va copiato a mano senza equivoci.
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'
export function newRecoveryCode(): string {
  const group = () => Array.from({ length: 5 }, () => ALPHABET[randomInt(ALPHABET.length)]).join('')
  return [group(), group(), group(), group()].join('-')
}
export const normalizeCode = (code: string) => code.toUpperCase().replace(/[^A-Z0-9]/g, '')
