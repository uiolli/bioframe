/** Un valore com'è salvato, con la virgola dei decimali italiana. */
export const plain = (v: unknown): string => typeof v === 'number' ? String(v).replace('.', ',') : String(v)
