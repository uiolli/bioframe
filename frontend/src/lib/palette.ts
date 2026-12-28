/**
 * I colori hanno un solo significato in tutta l'app. L'ambra è riservata ai comandi e il rosso agli
 * errori (vedi index.css): nei grafici non si usano. Le tonalità per la stampa sono in pdf/pdfStyles.ts.
 */
export const COLORS = {
  muscle: '#338ced',   // muscolo, mesomorfia
  fat: '#e76624',      // grasso, endomorfia
  bone: '#00a888',     // ossa, ectomorfia
  residual: '#6b6b80',
  trend: '#b4b4c8',    // andamento di una misura sola
  text: '#f0f0f5',
  textSecondary: '#b4b4c8',
  textMuted: '#9090a8',
  grid: '#363644',
  surface: '#1e1e24',
}

/** Livelli ordinati (zone cardiache, fasce del BMI): una sola tinta, dal meno al più intenso. */
export const LEVELS = ['#4c4c5e', '#6a6a7e', '#8b8b9f', '#aeaec1', '#d3d3e0', '#f0f0f5']
