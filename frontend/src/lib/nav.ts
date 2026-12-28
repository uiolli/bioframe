export interface NavItem { path: string; label: string; children?: { path: string; label: string }[] }

/** Navigazione della scheda atleta. I percorsi sono relativi a /athletes/:id. */
export const NAV: NavItem[] = [
  { path: '', label: 'Riepilogo' },
  { path: 'body', label: 'Corpo', children: [
    { path: 'composition', label: 'Composizione' },
    { path: 'bones', label: 'Ossa' },
    { path: 'somatotype', label: 'Somatotipo' },
    { path: 'circumferences', label: 'Circonferenze' },
    { path: 'shape', label: 'Forma' },
  ] },
  { path: 'performance', label: 'Prestazione', children: [
    { path: 'all', label: 'Tutto' },
    { path: 'strength', label: 'Forza' },
    { path: 'speed', label: 'Velocità' },
    { path: 'endurance', label: 'Resistenza' },
    { path: 'running', label: 'Corsa' },
    { path: 'flexibility', label: 'Flessibilità' },
    { path: 'strongfirst', label: 'StrongFirst' },
  ] },
  { path: 'wellness', label: 'Benessere' },
]

/** Indirizzi della vecchia navigazione, per i segnalibri già salvati. */
export const OLD_PATHS: Record<string, string> = {
  somatotype: 'body/somatotype',
  'body-composition': 'body/composition',
  anthropometry: 'body/circumferences',
  strength: 'performance/strength',
  speed: 'performance/speed',
  endurance: 'performance/endurance',
  running: 'performance/running',
  flexibility: 'performance/flexibility',
  strongfirst: 'performance/strongfirst',
}
