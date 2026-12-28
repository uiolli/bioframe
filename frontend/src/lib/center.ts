import type { Center } from '@shared/types'

export function centerAddress(c: Center): string {
  const town = [c.zip, c.city, c.province && `(${c.province})`].filter(Boolean).join(' ')
  return [c.address, town].filter(Boolean).join(', ')
}

export function centerContacts(c: Center): string {
  return [c.phone && `Tel. ${c.phone}`, c.email, c.website, c.vat_number && `P. IVA ${c.vat_number}`].filter(Boolean).join(' · ')
}

const MAX_BYTES = 1024 * 1024
const MAX_SIDE = 600

/**
 * Prepara il logo per app e PDF: PNG, lato massimo 600 px.
 * Ridisegnarlo scarta i file rovinati, che bloccherebbero la creazione del PDF.
 */
export async function readLogo(file: File): Promise<string> {
  if (!['image/png', 'image/jpeg'].includes(file.type)) throw new Error('Il logo deve essere un file PNG o JPG')
  if (file.size > MAX_BYTES) throw new Error('Il logo può pesare al massimo 1 MB')
  const image = await createImageBitmap(file).catch(() => { throw new Error('Il file del logo non si apre: provane un altro') })
  const scale = Math.min(1, MAX_SIDE / Math.max(image.width, image.height))
  const canvas = document.createElement('canvas')
  canvas.width = Math.max(1, Math.round(image.width * scale))
  canvas.height = Math.max(1, Math.round(image.height * scale))
  canvas.getContext('2d')!.drawImage(image, 0, 0, canvas.width, canvas.height)
  return canvas.toDataURL('image/png')
}
