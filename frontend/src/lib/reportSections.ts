/** Le sezioni del report, con gli stessi nomi dell'app. */
export const REPORT_SECTIONS = [
  { key: 'somatotype', label: 'Somatotipo' },
  { key: 'bodyComposition', label: 'Composizione corporea' },
  { key: 'strength', label: 'Forza massimale' },
  { key: 'endurance', label: 'Resistenza aerobica' },
  { key: 'flexibility', label: 'Flessibilità' },
  { key: 'speed', label: 'Velocità e potenza' },
  { key: 'running', label: 'Corsa' },
  { key: 'anthropometry', label: 'Circonferenze e diametri' },
  { key: 'wellness', label: 'Benessere' },
  { key: 'strongfirst', label: 'StrongFirst' },
]
export const sectionLabel = (key: string): string => REPORT_SECTIONS.find(s => s.key === key)?.label ?? key
