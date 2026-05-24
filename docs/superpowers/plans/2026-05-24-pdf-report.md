# PDF Report Atleta — Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aggiungere tab "Report" nel profilo atleta che scarica un PDF professionale multisezione generato con `@react-pdf/renderer`.

**Architecture:** Frontend-only. `ReportPage.tsx` raccoglie i dati da tutte le API esistenti, li passa a `ReportDocument.tsx` (root react-pdf), che compone `CoverPage` + N `SectionPage` + `ClosingPage`. Il download avviene via `pdf().toBlob()` + link simulato. Nessuna modifica al backend.

**Tech Stack:** `@react-pdf/renderer` v3, React 18, TypeScript, API esistenti BioFrame.

---

## File da creare

| File | Responsabilità |
|------|---------------|
| `frontend/src/pages/ReportPage.tsx` | Tab Report: checklist sezioni, data, pulsante genera |
| `frontend/src/lib/pdf/reportTexts.ts` | Testi statici divulgativi per ogni dominio |
| `frontend/src/lib/pdf/interpretations.ts` | Funzioni pure di interpretazione dinamica |
| `frontend/src/lib/pdf/pdfStyles.ts` | StyleSheet react-pdf condiviso |
| `frontend/src/lib/pdf/ReportDocument.tsx` | Root documento react-pdf |
| `frontend/src/lib/pdf/CoverPage.tsx` | Pagina copertina |
| `frontend/src/lib/pdf/SectionPage.tsx` | Template generico sezione |
| `frontend/src/lib/pdf/ClosingPage.tsx` | Pagina profilo complessivo |
| `frontend/src/lib/pdf/sections/SomatotypeSection.tsx` | Somatochart SVG + Silhouette SVG + spiegazione |
| `frontend/src/lib/pdf/sections/BodyCompSection.tsx` | Gauge BMI SVG |
| `frontend/src/lib/pdf/sections/StrengthSection.tsx` | Barre forza relativa SVG |
| `frontend/src/lib/pdf/sections/EnduranceSection.tsx` | Gauge VO₂max SVG |
| `frontend/src/lib/pdf/sections/SimpleSection.tsx` | Sezioni senza visual extra (flex/speed/running/anthro/wellness/strongfirst) |

## File da modificare

| File | Modifica |
|------|---------|
| `frontend/package.json` | Aggiungere `@react-pdf/renderer` |
| `frontend/src/components/SectionTabs.tsx` | Aggiungere tab "Report" |
| `frontend/src/App.tsx` | Aggiungere route `/athletes/:id/report` |

---

## Task 1: Installare @react-pdf/renderer

**Files:** `frontend/package.json`

- [ ] **Step 1: Installare la dipendenza**

```bash
cd frontend
npm install @react-pdf/renderer
```

Expected output: aggiunta `@react-pdf/renderer` in `node_modules` e `package.json`.

- [ ] **Step 2: Verificare che il build TypeScript non si rompa**

```bash
npm run build
```

Expected: nessun errore TypeScript. Se esce un errore sui tipi di `@react-pdf/renderer`, installare i tipi: `npm install --save-dev @types/react-pdf` (potrebbero essere già bundled).

- [ ] **Step 3: Commit**

```bash
cd frontend
git add package.json package-lock.json
git commit -m "chore(frontend): add @react-pdf/renderer dependency"
```

---

## Task 2: Stili condivisi e testi statici

**Files:**
- Create: `frontend/src/lib/pdf/pdfStyles.ts`
- Create: `frontend/src/lib/pdf/reportTexts.ts`

- [ ] **Step 1: Creare `pdfStyles.ts`**

```ts
// frontend/src/lib/pdf/pdfStyles.ts
import { StyleSheet } from '@react-pdf/renderer'

export const C = {
  dark:      '#1a1a2e',
  muted:     '#888888',
  border:    '#e0e0e8',
  bg:        '#f4f4f8',
  endo:      '#e05252',
  meso:      '#f0b040',
  ecto:      '#4a8fdd',
  green:     '#2a8a2a',
  red:       '#c03030',
}

export const S = StyleSheet.create({
  page: {
    fontFamily: 'Times-Roman',
    fontSize: 10,
    color: C.dark,
    paddingTop: 36,
    paddingBottom: 36,
    paddingHorizontal: 44,
    backgroundColor: '#ffffff',
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    borderBottomWidth: 2,
    borderBottomColor: C.dark,
    paddingBottom: 6,
    marginBottom: 12,
  },
  sectionTitle: {
    fontFamily: 'Times-Bold',
    fontSize: 15,
    color: C.dark,
  },
  sectionAthleteLabel: {
    fontFamily: 'Helvetica',
    fontSize: 7,
    color: C.muted,
  },
  introText: {
    fontFamily: 'Times-Italic',
    fontSize: 8.5,
    color: '#444444',
    lineHeight: 1.7,
    borderLeftWidth: 3,
    borderLeftColor: C.dark,
    paddingLeft: 8,
    marginBottom: 12,
  },
  metricsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 12,
  },
  metricCard: {
    flex: 1,
    border: '1pt solid #dddddd',
    borderRadius: 6,
    padding: 8,
    alignItems: 'center',
  },
  metricVal: {
    fontFamily: 'Times-Bold',
    fontSize: 18,
    color: C.dark,
  },
  metricDelta: {
    fontFamily: 'Helvetica',
    fontSize: 8,
    marginTop: 2,
  },
  metricLabel: {
    fontFamily: 'Helvetica',
    fontSize: 7,
    color: C.muted,
    marginTop: 2,
    textTransform: 'uppercase',
  },
  chartArea: {
    border: '1pt solid #e0e0e8',
    borderRadius: 6,
    padding: 10,
    marginBottom: 12,
  },
  chartTitle: {
    fontFamily: 'Helvetica',
    fontSize: 7,
    color: C.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
  },
  table: {
    marginBottom: 12,
  },
  tableHeader: {
    flexDirection: 'row',
    backgroundColor: C.bg,
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#dddddd',
  },
  tableHeaderCell: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 7,
    color: '#444444',
    textTransform: 'uppercase',
    flex: 1,
  },
  tableRow: {
    flexDirection: 'row',
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderBottomWidth: 1,
    borderBottomColor: '#f0f0f0',
  },
  tableCell: {
    fontFamily: 'Helvetica',
    fontSize: 7.5,
    color: '#333333',
    flex: 1,
  },
  interpBox: {
    backgroundColor: C.bg,
    borderRadius: 6,
    padding: 12,
    marginBottom: 12,
  },
  interpTitle: {
    fontFamily: 'Helvetica-Bold',
    fontSize: 7,
    color: C.muted,
    textTransform: 'uppercase',
    letterSpacing: 2,
    marginBottom: 6,
  },
  interpText: {
    fontFamily: 'Helvetica',
    fontSize: 8.5,
    color: '#333333',
    lineHeight: 1.7,
  },
  footer: {
    position: 'absolute',
    bottom: 18,
    left: 44,
    right: 44,
    flexDirection: 'row',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: '#eeeeee',
    paddingTop: 6,
  },
  footerText: {
    fontFamily: 'Helvetica',
    fontSize: 7,
    color: '#bbbbbb',
  },
  visualRow: {
    flexDirection: 'row',
    gap: 12,
    marginBottom: 12,
  },
  visualBox: {
    flex: 1,
    border: '1pt solid #e0e0e8',
    borderRadius: 6,
    padding: 8,
    alignItems: 'center',
    height: 180,
  },
  visualTitle: {
    fontFamily: 'Helvetica',
    fontSize: 7,
    color: C.muted,
    textTransform: 'uppercase',
    letterSpacing: 1,
    marginBottom: 6,
  },
})
```

- [ ] **Step 2: Creare `reportTexts.ts`**

```ts
// frontend/src/lib/pdf/reportTexts.ts
export const REPORT_TEXTS = {
  somatotype: {
    intro: 'Il somatotipo descrive la morfologia corporea attraverso tre componenti: endomorfia (tendenza all\'accumulo di grasso corporeo), mesomorfia (sviluppo muscolo-scheletrico) ed ectomorfia (linearità e leggerezza strutturale). Il metodo Heath-Carter, standard internazionale, assegna un punteggio da 1 a 7 a ciascuna componente.',
    chartGuide: 'Il triangolo rappresenta tutti i possibili tipi fisici. Il pallino indica la tua posizione: più è vicino a un vertice, più quella componente è dominante nel tuo fisico. Un pallino al centro indica equilibrio tra le tre componenti.',
    zones: {
      endo: 'Tendenza ad accumulare grasso corporeo. Struttura tondeggiante, metabolismo tendenzialmente più lento. Risponde bene all\'allenamento aerobico continuato.',
      meso: 'Struttura muscolare e ossea ben sviluppata. Fisico atletico e reattivo. Risponde rapidamente all\'allenamento con i carichi e alla forza.',
      ecto: 'Corporatura lineare e leggera, arti lunghi. Bassa percentuale di grasso e di massa muscolare. Predisposto agli sport di resistenza e alla corsa di lunga distanza.',
    },
  },
  bodyComposition: {
    intro: 'La composizione corporea analizza la distribuzione tra massa grassa e massa magra (muscoli, ossa, organi). L\'Indice di Massa Corporea (BMI) fornisce una stima del peso relativo all\'altezza, classificata dalla WHO in 6 categorie. La percentuale di grasso corporeo e la massa magra in kg offrono un quadro più preciso dello stato di forma.',
  },
  strength: {
    intro: 'La forza massimale viene espressa come 1RM (carico massimo sollevabile in una singola ripetizione) per i principali esercizi multiarticolari: squat, panca piana, stacco da terra e military press. La forza relativa (1RM diviso peso corporeo) permette confronti indipendenti dal peso e indica il livello di efficienza neuro-muscolare.',
  },
  endurance: {
    intro: 'La capacità aerobica è quantificata tramite il VO₂max: il volume massimo di ossigeno che l\'organismo riesce a utilizzare per unità di tempo (ml/kg/min). È il principale indicatore della forma cardiovascolare. Valori più alti indicano un cuore e una rete capillare più efficienti e una maggiore capacità di sostenere sforzi prolungati.',
  },
  flexibility: {
    intro: 'La flessibilità misura l\'ampiezza di movimento disponibile nelle articolazioni. Il Sit and Reach valuta la flessibilità della catena posteriore (lombari e ischio-crurali). Il Back Scratch testa la mobilità della spalla. Lo Straight Leg Raise e il Thomas Test valutano l\'anca. Il Deep Squat (scala FMS 0-3) misura la mobilità globale della catena cinetica.',
  },
  speed: {
    intro: 'La velocità è misurata tramite tempi di sprint su distanze brevi (10m, 30m, 60m, 100m) e sul 400m come indicatore di resistenza alla velocità. Il salto verticale e il salto in lungo valutano la potenza esplosiva degli arti inferiori. La potenza stimata in watt è derivata dall\'altezza del salto verticale.',
  },
  running: {
    intro: 'Le performance di corsa su strada sono espresse come tempi sui classici riferimenti: 5 km, 10 km, mezza maratona e maratona. Le soglie aerobica e anaerobica in FC indicano le zone di intensità ottimali per l\'allenamento. La frequenza cardiaca massima e di riposo completano il profilo cardiovascolare specifico per la corsa.',
  },
  anthropometry: {
    intro: 'L\'antropometria misura le dimensioni corporee: circonferenze (vita, fianchi, braccio, coscia) e diametri ossei (omero, femore). Queste misure descrivono la struttura fisica indipendentemente dal peso e dal grasso, offrendo un riferimento stabile per monitorare le modificazioni morfologiche nel tempo.',
  },
  wellness: {
    intro: 'Il benessere soggettivo influenza direttamente la qualità dell\'adattamento all\'allenamento. L\'HRV (variabilità della frequenza cardiaca) è un indicatore oggettivo di recupero del sistema nervoso autonomo. La qualità del sonno, la RPE (percezione dello sforzo), il punteggio di fatica e di prontezza completano il monitoraggio del carico interno.',
  },
  strongfirst: {
    intro: 'Il protocollo StrongFirst valuta la forza e la tecnica con il kettlebell secondo gli standard di certificazione SFG1 e SFG2. Vengono tracciati anche i protocolli di allenamento Simple & Sinister (S&S), Enter the Kettlebell (ETK) e Program Minimum (PM), con i carichi utilizzati e il volume di lavoro.',
  },
}
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/lib/pdf/pdfStyles.ts frontend/src/lib/pdf/reportTexts.ts
git commit -m "feat(pdf): add shared styles and static report texts"
```

---

## Task 3: Funzioni di interpretazione dinamica

**Files:**
- Create: `frontend/src/lib/pdf/interpretations.ts`

- [ ] **Step 1: Creare `interpretations.ts`**

```ts
// frontend/src/lib/pdf/interpretations.ts
import type {
  SomatotypeMeasurement, BodyCompositionMeasurement, StrengthMeasurement,
  EnduranceMeasurement, FlexibilityMeasurement, SpeedMeasurement,
  RunningMeasurement, AnthropometryMeasurement, WellnessMeasurement,
  StrongfirstTestSfg1, StrongfirstTestSfg2, StrongfirstSs, StrongfirstEtk, StrongfirstPm,
} from '@shared/types'

type Trend = 'miglioramento' | 'stabile' | 'peggioramento'

function trend(first: number | undefined, last: number | undefined, higherIsBetter = true): Trend {
  if (first == null || last == null) return 'stabile'
  const diff = last - first
  if (Math.abs(diff) < 0.01) return 'stabile'
  return (higherIsBetter ? diff > 0 : diff < 0) ? 'miglioramento' : 'peggioramento'
}

function delta(prev: number | undefined, curr: number | undefined, digits = 1): string {
  if (prev == null || curr == null) return ''
  const d = curr - prev
  const sign = d > 0 ? '+' : ''
  return `${sign}${d.toFixed(digits)}`
}

function formatDate(d: string): string {
  const [y, m, day] = d.split('-')
  return `${day}/${m}/${y}`
}

export const interpret = {
  somatotype(ms: SomatotypeMeasurement[]): string {
    if (ms.length === 0) return 'Nessuna misurazione disponibile.'
    const last = ms[0], first = ms[ms.length - 1]
    if (ms.length === 1) {
      return `Profilo attuale: categoria ${last.category}. Endomorfia ${last.endo}, Mesomorfia ${last.meso}, Ectomorfia ${last.ecto}.`
    }
    const mesoTrend = trend(first.meso, last.meso)
    const endoTrend = trend(first.endo, last.endo, false)
    const dMeso = delta(ms[1]?.meso, last.meso)
    const dEndo = delta(ms[1]?.endo, last.endo)
    const period = `${formatDate(first.date)} → ${formatDate(last.date)}`
    let text = `Profilo ${mesoTrend === 'miglioramento' ? 'in miglioramento' : mesoTrend === 'peggioramento' ? 'in peggioramento' : 'stabile'} nel periodo ${period}. `
    if (mesoTrend === 'miglioramento') text += `La mesomorfia è aumentata da ${first.meso} a ${last.meso} (${delta(first.meso, last.meso)}), indicando un incremento della massa muscolare. `
    if (endoTrend === 'miglioramento') text += `L'endomorfia è diminuita da ${first.endo} a ${last.endo} (${delta(first.endo, last.endo)}), segnalando una riduzione della componente grassa. `
    if (ms[1]) text += `Rispetto alla misurazione precedente: Meso ${dMeso || '='}, Endo ${dEndo || '='}.`
    text += ` Categoria attuale: ${last.category}.`
    return text
  },

  bodyComposition(ms: BodyCompositionMeasurement[]): string {
    if (ms.length === 0) return 'Nessuna misurazione disponibile.'
    const last = ms[0], first = ms[ms.length - 1]
    const bmiCat = last.bmi < 18.5 ? 'Sottopeso' : last.bmi < 25 ? 'Normopeso' : last.bmi < 30 ? 'Sovrappeso' : 'Obesità'
    if (ms.length === 1) {
      return `BMI attuale ${last.bmi.toFixed(1)} (${bmiCat}). Grasso corporeo ${last.body_fat_pct.toFixed(1)}%, massa magra ${last.lean_mass_kg.toFixed(1)} kg.`
    }
    const fatTrend = trend(first.body_fat_pct, last.body_fat_pct, false)
    const leanTrend = trend(first.lean_mass_kg, last.lean_mass_kg)
    let text = `BMI attuale ${last.bmi.toFixed(1)} (${bmiCat}). `
    text += `Grasso corporeo: ${fatTrend === 'miglioramento' ? 'diminuito' : fatTrend === 'peggioramento' ? 'aumentato' : 'stabile'} dal ${first.body_fat_pct.toFixed(1)}% al ${last.body_fat_pct.toFixed(1)}% (${delta(first.body_fat_pct, last.body_fat_pct)}%). `
    text += `Massa magra: ${leanTrend === 'miglioramento' ? 'aumentata' : leanTrend === 'peggioramento' ? 'diminuita' : 'stabile'} da ${first.lean_mass_kg.toFixed(1)} a ${last.lean_mass_kg.toFixed(1)} kg (${delta(first.lean_mass_kg, last.lean_mass_kg)} kg).`
    return text
  },

  strength(ms: StrengthMeasurement[]): string {
    if (ms.length === 0) return 'Nessuna misurazione disponibile.'
    const last = ms[0], first = ms[ms.length - 1]
    const lifts = [
      { name: 'Squat', rel: last.squat_rel, firstRel: first.squat_rel },
      { name: 'Panca', rel: last.bench_rel, firstRel: first.bench_rel },
      { name: 'Stacco', rel: last.deadlift_rel, firstRel: first.deadlift_rel },
    ].filter(l => l.rel != null)
    if (lifts.length === 0) return 'Dati di forza non sufficienti per l\'interpretazione.'
    const best = lifts.reduce((a, b) => (b.rel! > a.rel! ? b : a))
    let text = `Il punto di forza principale è ${best.name} con una forza relativa di ${best.rel!.toFixed(2)}× il peso corporeo. `
    if (ms.length > 1) {
      const improved = lifts.filter(l => l.firstRel != null && l.rel! > l.firstRel!)
      if (improved.length > 0) text += `Miglioramento registrato in: ${improved.map(l => l.name).join(', ')}. `
    }
    const lvl = best.rel! >= 2.0 ? 'Avanzato' : best.rel! >= 1.5 ? 'Intermedio' : 'Principiante'
    text += `Livello stimato per il miglior esercizio: ${lvl}.`
    return text
  },

  endurance(ms: EnduranceMeasurement[]): string {
    if (ms.length === 0) return 'Nessuna misurazione disponibile.'
    const last = ms[0], first = ms[ms.length - 1]
    const cat = last.vo2max >= 55 ? 'Eccellente' : last.vo2max >= 45 ? 'Buona' : last.vo2max >= 35 ? 'Nella media' : last.vo2max >= 25 ? 'Sotto la media' : 'Scarsa'
    let text = `VO₂max attuale: ${last.vo2max} ml/kg/min — capacità aerobica ${cat}. `
    if (ms.length > 1) {
      const t = trend(first.vo2max, last.vo2max)
      const pct = (((last.vo2max - first.vo2max) / first.vo2max) * 100).toFixed(0)
      text += `Dal ${formatDate(first.date)} ad oggi il VO₂max è ${t === 'miglioramento' ? `migliorato del ${pct}%` : t === 'peggioramento' ? `peggiorato del ${Math.abs(Number(pct))}%` : 'rimasto stabile'}. `
    }
    if (last.resting_hr != null) text += `FC a riposo: ${last.resting_hr} bpm.`
    return text
  },

  flexibility(ms: FlexibilityMeasurement[]): string {
    if (ms.length === 0) return 'Nessuna misurazione disponibile.'
    const last = ms[0]
    const parts: string[] = []
    if (last.sit_reach_cm != null) parts.push(`Sit & Reach ${last.sit_reach_cm} cm`)
    if (last.deep_squat_score != null) parts.push(`Deep Squat FMS ${last.deep_squat_score}/3`)
    if (last.straight_leg_raise_deg != null) parts.push(`Straight Leg Raise ${last.straight_leg_raise_deg}°`)
    if (ms.length > 1 && last.sit_reach_cm != null && ms[ms.length-1].sit_reach_cm != null) {
      const t = trend(ms[ms.length-1].sit_reach_cm!, last.sit_reach_cm)
      return `Flessibilità ${t === 'miglioramento' ? 'in miglioramento' : t === 'peggioramento' ? 'in calo' : 'stabile'}. Ultima sessione: ${parts.join(', ')}.`
    }
    return `Ultima sessione: ${parts.join(', ') || 'dati parziali'}.`
  },

  speed(ms: SpeedMeasurement[]): string {
    if (ms.length === 0) return 'Nessuna misurazione disponibile.'
    const last = ms[0]
    const parts: string[] = []
    if (last.sprint_10m_s != null) parts.push(`10m: ${last.sprint_10m_s}s`)
    if (last.sprint_30m_s != null) parts.push(`30m: ${last.sprint_30m_s}s`)
    if (last.vertical_jump_cm != null) parts.push(`Salto verticale: ${last.vertical_jump_cm} cm`)
    if (last.watts_estimated != null) parts.push(`Potenza stimata: ${last.watts_estimated} W`)
    if (ms.length > 1 && last.vertical_jump_cm != null && ms[ms.length-1].vertical_jump_cm != null) {
      const t = trend(ms[ms.length-1].vertical_jump_cm!, last.vertical_jump_cm)
      return `Potenza esplosiva ${t === 'miglioramento' ? 'in miglioramento' : t === 'peggioramento' ? 'in calo' : 'stabile'}. Ultima sessione: ${parts.join(', ')}.`
    }
    return `Ultima sessione: ${parts.join(', ') || 'dati parziali'}.`
  },

  running(ms: RunningMeasurement[]): string {
    if (ms.length === 0) return 'Nessuna misurazione disponibile.'
    const last = ms[0], first = ms[ms.length - 1]
    const fmtTime = (s?: number) => s == null ? '—' : `${Math.floor(s/60)}'${String(s%60).padStart(2,'0')}`
    const parts: string[] = []
    if (last.dist_5000m_s != null) parts.push(`5km: ${fmtTime(last.dist_5000m_s)}`)
    if (last.dist_10km_s != null) parts.push(`10km: ${fmtTime(last.dist_10km_s)}`)
    if (last.dist_half_s != null) parts.push(`Mezza: ${fmtTime(last.dist_half_s)}`)
    if (ms.length > 1 && last.dist_10km_s != null && first.dist_10km_s != null) {
      const t = trend(first.dist_10km_s, last.dist_10km_s, false)
      return `Performance 10km ${t === 'miglioramento' ? 'in miglioramento' : t === 'peggioramento' ? 'in calo' : 'stabile'} (${fmtTime(first.dist_10km_s)} → ${fmtTime(last.dist_10km_s)}). ${parts.join(', ')}.`
    }
    return `Ultima sessione: ${parts.join(', ') || 'dati parziali'}.`
  },

  anthropometry(ms: AnthropometryMeasurement[]): string {
    if (ms.length === 0) return 'Nessuna misurazione disponibile.'
    const last = ms[0]
    const parts: string[] = []
    if (last.waist_cm != null) parts.push(`Vita: ${last.waist_cm} cm`)
    if (last.hips_cm != null) parts.push(`Fianchi: ${last.hips_cm} cm`)
    if (last.arm_cm != null) parts.push(`Braccio: ${last.arm_cm} cm`)
    if (last.thigh_cm != null) parts.push(`Coscia: ${last.thigh_cm} cm`)
    if (ms.length > 1 && last.waist_cm != null && ms[ms.length-1].waist_cm != null) {
      const d = delta(ms[ms.length-1].waist_cm, last.waist_cm)
      return `Circonferenza vita: ${last.waist_cm} cm (${d || '='} rispetto alla prec.). ${parts.join(', ')}.`
    }
    return `Ultima sessione: ${parts.join(', ') || 'dati parziali'}.`
  },

  wellness(ms: WellnessMeasurement[]): string {
    if (ms.length === 0) return 'Nessuna misurazione disponibile.'
    const last = ms[0]
    const parts: string[] = []
    if (last.hrv_ms != null) parts.push(`HRV: ${last.hrv_ms} ms`)
    if (last.readiness_score != null) parts.push(`Prontezza: ${last.readiness_score}/10`)
    if (last.sleep_quality != null) parts.push(`Qualità sonno: ${last.sleep_quality}/5`)
    if (last.fatigue_score != null) parts.push(`Fatica: ${last.fatigue_score}/10`)
    if (ms.length > 1 && last.readiness_score != null && ms[ms.length-1].readiness_score != null) {
      const t = trend(ms[ms.length-1].readiness_score!, last.readiness_score)
      return `Benessere generale ${t === 'miglioramento' ? 'in miglioramento' : t === 'peggioramento' ? 'in calo' : 'stabile'}. Ultima sessione: ${parts.join(', ')}.`
    }
    return `Ultima sessione: ${parts.join(', ') || 'dati parziali'}.`
  },

  strongfirst(data: {
    sfg1: StrongfirstTestSfg1[], sfg2: StrongfirstTestSfg2[],
    ss: StrongfirstSs[], etk: StrongfirstEtk[], pm: StrongfirstPm[],
  }): string {
    const parts: string[] = []
    if (data.sfg1.length > 0) {
      const last = data.sfg1[0]
      parts.push(`SFG1: ${last.overall_pass ? 'SUPERATO' : 'non superato'} con ${last.kb_weight_kg ?? '?'} kg`)
    }
    if (data.sfg2.length > 0) {
      const last = data.sfg2[0]
      parts.push(`SFG2: ${last.overall_pass ? 'SUPERATO' : 'non superato'}`)
    }
    if (data.ss.length > 0) {
      const last = data.ss[0]
      parts.push(`S&S: ${last.kb_weight_kg ?? '?'} kg`)
    }
    if (parts.length === 0) return 'Nessuna sessione StrongFirst registrata.'
    return parts.join('. ') + '.'
  },

  overall(domainTexts: Record<string, string>): string {
    const domains = Object.keys(domainTexts)
    if (domains.length === 0) return ''
    const improving = domains.filter(d => domainTexts[d].includes('miglioramento') || domainTexts[d].includes('migliorato') || domainTexts[d].includes('aumentata') || domainTexts[d].includes('diminuito'))
    const declining = domains.filter(d => domainTexts[d].includes('peggioramento') || domainTexts[d].includes('peggiorato') || domainTexts[d].includes('in calo'))
    let text = `Report basato su ${domains.length} domini analizzati. `
    if (improving.length > 0) text += `Tendenza positiva registrata in: ${improving.join(', ')}. `
    if (declining.length > 0) text += `Aree da monitorare: ${declining.join(', ')}. `
    if (improving.length === 0 && declining.length === 0) text += 'I parametri risultano complessivamente stabili.'
    return text
  },
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/lib/pdf/interpretations.ts
git commit -m "feat(pdf): add dynamic interpretation functions for all domains"
```

---

## Task 4: CoverPage

**Files:**
- Create: `frontend/src/lib/pdf/CoverPage.tsx`

- [ ] **Step 1: Creare `CoverPage.tsx`**

```tsx
// frontend/src/lib/pdf/CoverPage.tsx
import { Page, View, Text } from '@react-pdf/renderer'
import { S, C } from './pdfStyles'
import type { Athlete } from '@shared/types'

const SECTION_LABELS: Record<string, string> = {
  somatotype: 'Somatotipo',
  bodyComposition: 'Composizione corporea',
  strength: 'Forza massimale',
  endurance: 'Resistenza aerobica',
  flexibility: 'Flessibilità',
  speed: 'Velocità e potenza',
  running: 'Running',
  anthropometry: 'Antropometria',
  wellness: 'Wellness',
  strongfirst: 'StrongFirst',
}

function calcAge(birth_date?: string): string {
  if (!birth_date) return ''
  const diff = Date.now() - new Date(birth_date).getTime()
  return `${Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25))} anni`
}

function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

interface Props {
  athlete: Athlete
  sections: string[]
  reportDate: string
}

export default function CoverPage({ athlete, sections, reportDate }: Props) {
  const meta = [
    athlete.birth_date && `Nato il ${fmtDate(athlete.birth_date)}`,
    athlete.birth_date && calcAge(athlete.birth_date),
    athlete.sport,
    athlete.sex,
  ].filter(Boolean).join('  ·  ')

  return (
    <Page size="A4" style={S.page}>
      {/* Header */}
      <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', borderBottomWidth: 2, borderBottomColor: C.dark, paddingBottom: 10, marginBottom: 24 }}>
        <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 11, letterSpacing: 4, color: C.dark }}>BIOFRAME</Text>
        <Text style={{ fontFamily: 'Helvetica', fontSize: 8, color: C.muted }}>{fmtDate(reportDate)}</Text>
      </View>

      {/* Title */}
      <Text style={{ fontFamily: 'Times-Bold', fontSize: 26, color: C.dark, marginBottom: 4 }}>Report Atletico</Text>
      <Text style={{ fontFamily: 'Helvetica', fontSize: 10, color: C.muted, marginBottom: 28 }}>Analisi delle performance e profilo fisico</Text>

      {/* Athlete box */}
      <View style={{ backgroundColor: C.bg, borderRadius: 8, padding: 16, marginBottom: 28 }}>
        <Text style={{ fontFamily: 'Times-Bold', fontSize: 18, color: C.dark, marginBottom: 6 }}>{athlete.name}</Text>
        <Text style={{ fontFamily: 'Helvetica', fontSize: 9, color: '#666666', lineHeight: 1.8 }}>{meta}</Text>
      </View>

      {/* Sections list */}
      <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 7, color: C.muted, textTransform: 'uppercase', letterSpacing: 2, marginBottom: 10 }}>
        Sezioni incluse in questo report
      </Text>
      <View style={{ borderTopWidth: 1, borderTopColor: C.border, paddingTop: 12, flexDirection: 'row', flexWrap: 'wrap', gap: 6 }}>
        {sections.map(s => (
          <View key={s} style={{ backgroundColor: C.dark, borderRadius: 20, paddingHorizontal: 10, paddingVertical: 3 }}>
            <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: '#ffffff' }}>{SECTION_LABELS[s] ?? s}</Text>
          </View>
        ))}
      </View>

      {/* Footer */}
      <View style={[S.footer]}>
        <Text style={S.footerText}>BioFrame · Report generato il {fmtDate(reportDate)}</Text>
        <Text style={S.footerText}>Pag. 1</Text>
      </View>
    </Page>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/lib/pdf/CoverPage.tsx
git commit -m "feat(pdf): add CoverPage component"
```

---

## Task 5: SectionPage (template generico)

**Files:**
- Create: `frontend/src/lib/pdf/SectionPage.tsx`

- [ ] **Step 1: Creare `SectionPage.tsx`**

```tsx
// frontend/src/lib/pdf/SectionPage.tsx
import { Page, View, Text } from '@react-pdf/renderer'
import { S } from './pdfStyles'

interface MetricDef {
  label: string
  value: string
  delta?: string
  deltaPositive?: boolean | null  // true=verde, false=rosso, null=grigio
}

interface TableCol { header: string; key: string }

interface Props {
  title: string
  athleteName: string
  reportDate: string
  pageNum: number
  introText: string
  metrics: MetricDef[]
  tableData: Record<string, string>[]
  tableCols: TableCol[]
  interpretationText: string
  visual?: React.ReactNode  // componenti react-pdf SVG specifici del dominio
  trendChart?: React.ReactNode
}

function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

export default function SectionPage({
  title, athleteName, reportDate, pageNum,
  introText, metrics, tableData, tableCols,
  interpretationText, visual, trendChart,
}: Props) {
  return (
    <Page size="A4" style={S.page}>
      {/* Header */}
      <View style={S.sectionHeader}>
        <Text style={S.sectionTitle}>{title}</Text>
        <Text style={S.sectionAthleteLabel}>{athleteName} · {fmtDate(reportDate)}</Text>
      </View>

      {/* Intro */}
      <Text style={S.introText}>{introText}</Text>

      {/* Metrics row */}
      <View style={S.metricsRow}>
        {metrics.map((m, i) => (
          <View key={i} style={S.metricCard}>
            <Text style={S.metricVal}>{m.value}</Text>
            {m.delta && (
              <Text style={[S.metricDelta, { color: m.deltaPositive === true ? '#2a8a2a' : m.deltaPositive === false ? '#c03030' : '#888888' }]}>
                {m.delta}
              </Text>
            )}
            <Text style={S.metricLabel}>{m.label}</Text>
          </View>
        ))}
      </View>

      {/* Domain-specific visual */}
      {visual}

      {/* Trend chart */}
      {trendChart}

      {/* History table */}
      {tableData.length > 0 && (
        <View style={S.table}>
          <View style={S.tableHeader}>
            {tableCols.map(col => (
              <Text key={col.key} style={S.tableHeaderCell}>{col.header}</Text>
            ))}
          </View>
          {tableData.map((row, i) => (
            <View key={i} style={[S.tableRow, i % 2 === 1 ? { backgroundColor: '#fafafa' } : {}]}>
              {tableCols.map(col => (
                <Text key={col.key} style={S.tableCell}>{row[col.key] ?? '—'}</Text>
              ))}
            </View>
          ))}
        </View>
      )}

      {/* Interpretation */}
      <View style={S.interpBox}>
        <Text style={S.interpTitle}>Interpretazione del profilo</Text>
        <Text style={S.interpText}>{interpretationText}</Text>
      </View>

      {/* Footer */}
      <View style={S.footer}>
        <Text style={S.footerText}>BioFrame · {athleteName}</Text>
        <Text style={S.footerText}>Pag. {pageNum}</Text>
      </View>
    </Page>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/lib/pdf/SectionPage.tsx
git commit -m "feat(pdf): add generic SectionPage template"
```

---

## Task 6: SomatotypeSection (Somatochart + Silhouette SVG)

**Files:**
- Create: `frontend/src/lib/pdf/sections/SomatotypeSection.tsx`

- [ ] **Step 1: Creare `SomatotypeSection.tsx`**

```tsx
// frontend/src/lib/pdf/sections/SomatotypeSection.tsx
import { View, Text, Svg, Polygon, Circle, Rect, G, Line } from '@react-pdf/renderer'
import { C, S } from '../pdfStyles'
import { REPORT_TEXTS } from '../reportTexts'
import type { SomatotypeMeasurement } from '@shared/types'

// Somatochart vertex coords (viewBox 0 0 300 290)
const V = { endo: { x: 57, y: 240 }, meso: { x: 150, y: 30 }, ecto: { x: 243, y: 240 } }

function somatoPoint(endo: number, meso: number, ecto: number) {
  const sum = endo + meso + ecto || 1
  const e = endo / sum, m = meso / sum, ec = ecto / sum
  return {
    x: e * V.endo.x + m * V.meso.x + ec * V.ecto.x,
    y: e * V.endo.y + m * V.meso.y + ec * V.ecto.y,
  }
}

// SVG path data for body silhouette (mesomorfo M — reused from BodySilhouette.tsx)
const MESO_M_PATH = "M 112.0 372.5 L 89.0 372.5 L 85.5 367.0 L 88.5 352.0 L 88.5 334.0 L 85.5 316.0 L 87.5 260.0 L 84.5 249.0 L 83.5 237.0 L 82.0 235.5 L 79.5 239.0 L 78.5 251.0 L 75.5 262.0 L 75.5 281.0 L 77.5 289.0 L 78.5 309.0 L 74.5 336.0 L 74.5 351.0 L 77.5 361.0 L 77.5 369.0 L 74.0 372.5 L 51.0 372.5 L 48.0 371.5 L 45.5 367.0 L 54.5 352.0 L 55.5 346.0 L 55.5 338.0 L 50.5 309.0 L 50.5 256.0 L 45.5 220.0 L 46.5 196.0 L 50.5 179.0 L 54.5 170.0 L 51.5 131.0 L 50.0 129.5 L 48.5 131.0 L 40.5 155.0 L 38.5 172.0 L 27.5 197.0 L 32.5 206.0 L 35.5 217.0 L 34.5 222.0 L 28.5 224.0 L 28.5 234.0 L 27.0 235.5 L 23.0 235.5 L 17.5 230.0 L 11.5 218.0 L 9.5 205.0 L 9.5 186.0 L 12.5 165.0 L 20.5 144.0 L 22.5 122.0 L 27.5 109.0 L 28.5 98.0 L 32.5 91.0 L 39.0 85.5 L 50.0 82.5 L 66.5 73.0 L 66.5 69.0 L 62.5 63.0 L 61.5 58.0 L 55.5 50.0 L 55.5 44.0 L 59.5 39.0 L 59.5 30.0 L 56.5 26.0 L 56.5 20.0 L 60.0 19.5 L 64.0 14.5 L 78.0 9.5 L 92.0 10.5 L 96.0 12.5 L 102.5 20.0 L 104.5 26.0 L 104.5 39.0 L 107.5 44.0 L 107.5 51.0 L 101.5 58.0 L 100.5 64.0 L 96.5 69.0 L 96.5 73.0 L 113.0 82.5 L 117.0 82.5 L 126.0 86.5 L 133.5 95.0 L 135.5 100.0 L 135.5 109.0 L 141.5 126.0 L 143.5 147.0 L 150.5 164.0 L 153.5 184.0 L 153.5 207.0 L 150.5 222.0 L 142.0 234.5 L 137.0 235.5 L 134.5 233.0 L 134.5 224.0 L 130.0 222.5 L 127.5 219.0 L 130.5 206.0 L 135.5 199.0 L 135.5 195.0 L 124.5 170.0 L 122.5 153.0 L 115.5 134.0 L 113.0 130.5 L 111.5 132.0 L 108.5 169.0 L 112.5 178.0 L 117.5 203.0 L 117.5 224.0 L 113.5 250.0 L 113.5 270.0 L 111.5 279.0 L 112.5 312.0 L 108.5 332.0 L 108.5 351.0 L 111.5 358.0 L 116.5 363.0 L 117.5 368.0 L 115.0 371.5 L 112.0 372.5 Z"
const ENDO_M_PATH = "M 103.0 372.5 L 86.0 372.5 L 82.0 371.5 L 79.5 367.0 L 82.5 350.0 L 82.5 332.0 L 78.5 304.0 L 79.5 269.0 L 78.5 258.0 L 77.0 256.5 L 75.5 258.0 L 74.5 267.0 L 75.5 302.0 L 71.5 330.0 L 71.5 351.0 L 74.5 367.0 L 72.0 371.5 L 68.0 372.5 L 50.0 372.5 L 43.5 370.0 L 43.5 364.0 L 48.5 359.0 L 51.5 352.0 L 51.5 335.0 L 44.5 301.0 L 45.5 270.0 L 40.5 218.0 L 40.5 198.0 L 43.5 181.0 L 43.5 142.0 L 42.0 140.5 L 40.5 142.0 L 38.5 148.0 L 34.5 175.0 L 28.5 197.0 L 28.5 201.0 L 33.5 209.0 L 35.5 216.0 L 35.5 222.0 L 30.5 225.0 L 30.5 234.0 L 28.0 236.5 L 25.0 236.5 L 15.5 225.0 L 11.5 215.0 L 9.5 201.0 L 11.5 161.0 L 16.5 144.0 L 18.5 122.0 L 23.5 102.0 L 28.5 93.0 L 37.0 84.5 L 48.0 79.5 L 59.0 77.5 L 61.5 75.0 L 61.5 68.0 L 58.5 66.0 L 54.5 56.0 L 49.5 50.0 L 49.5 44.0 L 53.5 38.0 L 53.5 30.0 L 50.5 26.0 L 50.5 20.0 L 54.0 19.5 L 58.0 14.5 L 73.0 9.5 L 84.0 9.5 L 92.0 12.5 L 97.5 18.0 L 100.5 24.0 L 100.5 39.0 L 104.5 44.0 L 104.5 49.0 L 99.5 56.0 L 97.5 63.0 L 92.5 68.0 L 92.5 75.0 L 95.0 77.5 L 102.0 78.5 L 117.0 84.5 L 127.5 96.0 L 134.5 116.0 L 136.5 140.0 L 141.5 157.0 L 143.5 170.0 L 144.5 199.0 L 141.5 218.0 L 133.5 232.0 L 129.0 236.5 L 126.0 236.5 L 122.5 233.0 L 123.5 225.0 L 120.0 223.5 L 117.5 220.0 L 125.5 197.0 L 119.5 176.0 L 117.5 157.0 L 114.5 145.0 L 112.0 140.5 L 110.5 142.0 L 112.5 229.0 L 108.5 269.0 L 109.5 298.0 L 104.5 329.0 L 102.5 334.0 L 102.5 352.0 L 105.5 359.0 L 110.5 364.0 L 110.5 370.0 L 103.0 372.5 Z"
const ECTO_M_PATH = "M 98.0 368.5 L 76.0 368.5 L 72.5 364.0 L 72.5 360.0 L 75.5 353.0 L 75.5 337.0 L 72.5 315.0 L 73.5 259.0 L 71.5 251.0 L 71.5 240.0 L 69.0 236.5 L 67.5 238.0 L 67.5 249.0 L 65.5 258.0 L 66.5 315.0 L 63.5 336.0 L 63.5 354.0 L 66.5 364.0 L 63.0 368.5 L 41.0 368.5 L 37.5 364.0 L 44.5 352.0 L 47.5 339.0 L 42.5 297.0 L 44.5 275.0 L 40.5 212.0 L 41.5 191.0 L 45.5 167.0 L 44.5 132.0 L 42.0 129.5 L 37.5 139.0 L 33.5 153.0 L 32.5 166.0 L 25.5 189.0 L 25.5 193.0 L 29.5 200.0 L 32.5 212.0 L 32.5 216.0 L 27.5 220.0 L 28.5 226.0 L 25.0 230.5 L 22.0 230.5 L 19.5 228.0 L 12.5 215.0 L 10.5 203.0 L 9.5 184.0 L 11.5 163.0 L 24.5 109.0 L 25.5 98.0 L 28.5 91.0 L 33.0 85.5 L 55.0 75.5 L 57.5 73.0 L 57.5 68.0 L 44.5 51.0 L 44.5 42.0 L 47.5 38.0 L 47.5 30.0 L 44.5 25.0 L 43.5 19.0 L 51.0 13.5 L 63.0 9.5 L 80.0 10.5 L 88.5 18.0 L 90.5 22.0 L 91.5 39.0 L 94.5 43.0 L 94.5 51.0 L 81.5 68.0 L 81.5 74.0 L 104.0 84.5 L 111.5 93.0 L 128.5 172.0 L 128.5 203.0 L 126.5 214.0 L 119.5 228.0 L 117.0 230.5 L 113.0 230.5 L 111.5 229.0 L 111.5 220.0 L 106.5 216.0 L 106.5 212.0 L 108.5 202.0 L 112.5 195.0 L 112.5 185.0 L 106.5 167.0 L 105.5 154.0 L 102.5 142.0 L 98.5 131.0 L 97.0 129.5 L 94.5 132.0 L 93.5 168.0 L 97.5 192.0 L 98.5 211.0 L 94.5 271.0 L 95.5 306.0 L 91.5 329.0 L 91.5 343.0 L 94.5 352.0 L 100.5 361.0 L 100.5 366.0 L 98.0 368.5 Z"

const SILHOUETTE_PATHS: Record<string, string> = {
  meso: MESO_M_PATH, endo: ENDO_M_PATH, ecto: ECTO_M_PATH,
}
const SILHOUETTE_VIEWBOXES: Record<string, string> = {
  meso: '0 0 164 383', endo: '0 0 155 383', ecto: '0 0 139 379',
}
const SILHOUETTE_COLORS: Record<string, string> = {
  meso: C.meso, endo: C.endo, ecto: C.ecto,
}

function getShape(category: string): 'endo' | 'meso' | 'ecto' {
  if (category.toLowerCase().includes('endo')) return 'endo'
  if (category.toLowerCase().includes('ecto')) return 'ecto'
  return 'meso'
}

interface Props { measurement: SomatotypeMeasurement }

export default function SomatotypeSection({ measurement: m }: Props) {
  const { endo, meso, ecto, category } = m
  const pt = somatoPoint(endo, meso, ecto)
  const shape = getShape(category)
  const [vbX, vbY, vbW, vbH] = SILHOUETTE_VIEWBOXES[shape].split(' ').map(Number)
  const silColor = SILHOUETTE_COLORS[shape]
  const texts = REPORT_TEXTS.somatotype

  return (
    <View>
      {/* Somatochart + Silhouette row */}
      <View style={S.visualRow}>
        {/* Somatochart */}
        <View style={S.visualBox}>
          <Text style={S.visualTitle}>Somatochart</Text>
          <Svg width={130} height={130} viewBox="0 0 300 290">
            {/* Outer triangle */}
            <Polygon points={`${V.endo.x},${V.endo.y} ${V.meso.x},${V.meso.y} ${V.ecto.x},${V.ecto.y}`}
              fill="#fafafa" stroke="#1a1a2e" strokeWidth={1.5} />
            {/* Inner grid triangles */}
            {[0.33, 0.67].map(t => (
              <Polygon key={t}
                points={[
                  [V.endo.x+(V.meso.x-V.endo.x)*t, V.endo.y+(V.meso.y-V.endo.y)*t],
                  [V.meso.x+(V.ecto.x-V.meso.x)*t, V.meso.y+(V.ecto.y-V.meso.y)*t],
                  [V.ecto.x+(V.endo.x-V.ecto.x)*t, V.ecto.y+(V.endo.y-V.ecto.y)*t],
                ].map(([x,y]) => `${x},${y}`).join(' ')}
                fill="none" stroke="#dddddd" strokeWidth={0.6} />
            ))}
            {/* Vertex dots */}
            <Circle cx={V.endo.x} cy={V.endo.y} r={5} fill={C.endo} />
            <Circle cx={V.meso.x} cy={V.meso.y} r={5} fill={C.meso} />
            <Circle cx={V.ecto.x} cy={V.ecto.y} r={5} fill={C.ecto} />
            {/* Point */}
            <Circle cx={pt.x} cy={pt.y} r={10} fill={C.meso} fillOpacity={0.2} />
            <Circle cx={pt.x} cy={pt.y} r={6} fill="#1a1a2e" />
            <Circle cx={pt.x} cy={pt.y} r={3} fill="#ffffff" />
          </Svg>
          <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: '#666666', marginTop: 4 }}>
            Categoria: {category}
          </Text>
          <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: '#888888', marginTop: 2 }}>
            Endo {endo}  ·  Meso {meso}  ·  Ecto {ecto}
          </Text>
        </View>

        {/* Silhouette */}
        <View style={S.visualBox}>
          <Text style={S.visualTitle}>Silhouette corporea</Text>
          <Svg width={60} height={140} viewBox={`${vbX} ${vbY} ${vbW} ${vbH}`}>
            <G>
              {/* @react-pdf/renderer Path component */}
              {/* We use a workaround: import Path from renderer */}
            </G>
          </Svg>
          <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 7, color: silColor, marginTop: 4 }}>
            {category}  ·  {m.height_cm} cm / {m.weight_kg} kg
          </Text>
        </View>
      </View>

      {/* Chart guide */}
      <View style={{ marginBottom: 10 }}>
        <Text style={S.chartTitle}>Come leggere il somatochart</Text>
        <Text style={{ fontFamily: 'Helvetica', fontSize: 8, color: '#555555', lineHeight: 1.6, marginBottom: 8 }}>
          {texts.chartGuide}
        </Text>
        <View style={{ flexDirection: 'row', gap: 6 }}>
          {[
            { key: 'endo', label: 'Vertice ENDO', color: '#fff0f0', border: C.endo, text: texts.zones.endo },
            { key: 'meso', label: 'Vertice MESO', color: '#fff8e8', border: C.meso, text: texts.zones.meso },
            { key: 'ecto', label: 'Vertice ECTO', color: '#eef4ff', border: C.ecto, text: texts.zones.ecto },
          ].map(z => (
            <View key={z.key} style={{ flex: 1, backgroundColor: z.color, borderWidth: 1, borderColor: z.border, borderRadius: 5, padding: 6 }}>
              <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 7, color: z.border, marginBottom: 3 }}>{z.label}</Text>
              <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: '#555555', lineHeight: 1.5 }}>{z.text}</Text>
            </View>
          ))}
        </View>
      </View>
    </View>
  )
}
```

> **Nota implementativa:** `@react-pdf/renderer` esporta `Path` come componente SVG. Aggiungere `import { ..., Path } from '@react-pdf/renderer'` e sostituire il blocco `<G>` vuoto con `<Path d={SILHOUETTE_PATHS[shape]} fill={silColor} fillOpacity={0.4} stroke={silColor} strokeWidth={2} />`.

- [ ] **Step 2: Commit**

```bash
git add frontend/src/lib/pdf/sections/SomatotypeSection.tsx
git commit -m "feat(pdf): add SomatotypeSection with Somatochart and Silhouette SVG"
```

---

## Task 7: BodyCompSection (gauge BMI)

**Files:**
- Create: `frontend/src/lib/pdf/sections/BodyCompSection.tsx`

- [ ] **Step 1: Creare `BodyCompSection.tsx`**

```tsx
// frontend/src/lib/pdf/sections/BodyCompSection.tsx
import { View, Text, Svg, Rect, Circle } from '@react-pdf/renderer'
import { S, C } from '../pdfStyles'
import type { BodyCompositionMeasurement } from '@shared/types'

// WHO BMI categories
const BMI_ZONES = [
  { label: 'Sottopeso', max: 18.5, color: '#4a8fdd' },
  { label: 'Normopeso', max: 25,   color: '#2a8a2a' },
  { label: 'Sovrappeso', max: 30,  color: '#f0b040' },
  { label: 'Obese I',   max: 35,   color: '#e07020' },
  { label: 'Obese II',  max: 40,   color: '#e05252' },
  { label: 'Obese III', max: 60,   color: '#a01010' },
]

function bmiMarkerX(bmi: number): number {
  const minBmi = 10, maxBmi = 50, totalWidth = 300
  const clamped = Math.max(minBmi, Math.min(maxBmi, bmi))
  return ((clamped - minBmi) / (maxBmi - minBmi)) * totalWidth
}

interface Props { measurement: BodyCompositionMeasurement }

export default function BodyCompSection({ measurement: m }: Props) {
  const markerX = bmiMarkerX(m.bmi)
  const bmiCat = BMI_ZONES.find(z => m.bmi < z.max)?.label ?? 'Obese III'
  const zoneWidth = 300 / 6  // simplified equal zones for display

  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={S.chartTitle}>Indice di Massa Corporea (BMI) — Classificazione OMS</Text>
      <Svg width={300} height={50} viewBox="0 0 300 50">
        {/* Color zones */}
        {BMI_ZONES.map((z, i) => (
          <Rect key={i} x={i * zoneWidth} y={10} width={zoneWidth} height={20} fill={z.color} fillOpacity={0.7} />
        ))}
        {/* Zone labels */}
        {BMI_ZONES.map((z, i) => (
          <Text key={i} style={{ position: 'absolute' }}>
          </Text>
        ))}
        {/* Marker */}
        <Circle cx={markerX} cy={20} r={6} fill="#1a1a2e" />
        <Circle cx={markerX} cy={20} r={3} fill="#ffffff" />
        {/* BMI value label */}
        <Rect x={markerX - 15} y={32} width={30} height={12} rx={3} fill="#1a1a2e" />
      </Svg>
      <Text style={{ fontFamily: 'Helvetica', fontSize: 8, color: '#555555', marginTop: 4 }}>
        BMI {m.bmi.toFixed(1)} — {bmiCat}  ·  Grasso {m.body_fat_pct.toFixed(1)}%  ·  Massa magra {m.lean_mass_kg.toFixed(1)} kg
      </Text>
    </View>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/lib/pdf/sections/BodyCompSection.tsx
git commit -m "feat(pdf): add BodyCompSection with BMI gauge"
```

---

## Task 8: StrengthSection e EnduranceSection

**Files:**
- Create: `frontend/src/lib/pdf/sections/StrengthSection.tsx`
- Create: `frontend/src/lib/pdf/sections/EnduranceSection.tsx`

- [ ] **Step 1: Creare `StrengthSection.tsx`**

```tsx
// frontend/src/lib/pdf/sections/StrengthSection.tsx
import { View, Text, Svg, Rect } from '@react-pdf/renderer'
import { S, C } from '../pdfStyles'
import type { StrengthMeasurement } from '@shared/types'

// Relative strength benchmarks (×BW): [principiante, intermedio, avanzato, elite]
const BENCHMARKS: Record<string, [number, number, number, number]> = {
  squat:    [0.75, 1.25, 1.75, 2.25],
  bench:    [0.5,  0.75, 1.25, 1.5],
  deadlift: [1.0,  1.5,  2.0,  2.5],
  ohp:      [0.35, 0.55, 0.75, 1.0],
}

interface Props { measurement: StrengthMeasurement }

export default function StrengthSection({ measurement: m }: Props) {
  const lifts = [
    { name: 'Squat', rel: m.squat_rel, key: 'squat' },
    { name: 'Panca', rel: m.bench_rel, key: 'bench' },
    { name: 'Stacco', rel: m.deadlift_rel, key: 'deadlift' },
    { name: 'OHP', rel: m.ohp_rel, key: 'ohp' },
  ].filter(l => l.rel != null)

  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={S.chartTitle}>Forza relativa (× peso corporeo)</Text>
      {lifts.map(l => {
        const [p, i, a, e] = BENCHMARKS[l.key]
        const maxScale = e * 1.1
        const barW = Math.min((l.rel! / maxScale) * 280, 280)
        const level = l.rel! >= e ? 'Elite' : l.rel! >= a ? 'Avanzato' : l.rel! >= i ? 'Intermedio' : 'Principiante'
        return (
          <View key={l.key} style={{ marginBottom: 8 }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between', marginBottom: 2 }}>
              <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 8, color: C.dark }}>{l.name}</Text>
              <Text style={{ fontFamily: 'Helvetica', fontSize: 8, color: C.muted }}>{l.rel!.toFixed(2)}× BW — {level}</Text>
            </View>
            <Svg width={280} height={14} viewBox="0 0 280 14">
              <Rect x={0} y={4} width={280} height={6} fill="#f0f0f0" rx={3} />
              <Rect x={0} y={4} width={barW} height={6} fill={C.dark} rx={3} />
              {/* Benchmark lines */}
              {[p, i, a, e].map((bm, bi) => (
                <Rect key={bi} x={(bm/maxScale)*280 - 0.5} y={2} width={1} height={10} fill="#aaaaaa" />
              ))}
            </Svg>
          </View>
        )
      })}
    </View>
  )
}
```

- [ ] **Step 2: Creare `EnduranceSection.tsx`**

```tsx
// frontend/src/lib/pdf/sections/EnduranceSection.tsx
import { View, Text, Svg, Rect, Circle } from '@react-pdf/renderer'
import { S, C } from '../pdfStyles'
import type { EnduranceMeasurement } from '@shared/types'

// VO2max classification zones (general, male 30-39 as baseline)
const VO2_ZONES = [
  { label: 'Molto scarso', max: 25, color: '#a01010' },
  { label: 'Scarso',       max: 33, color: '#e05252' },
  { label: 'Nella media',  max: 42, color: '#f0b040' },
  { label: 'Buona',        max: 52, color: '#2a8a2a' },
  { label: 'Eccellente',   max: 62, color: '#4a8fdd' },
  { label: 'Elite',        max: 80, color: '#1a1a2e' },
]

function vo2MarkerX(vo2: number): number {
  const clamped = Math.max(10, Math.min(80, vo2))
  return ((clamped - 10) / 70) * 280
}

interface Props { measurement: EnduranceMeasurement }

export default function EnduranceSection({ measurement: m }: Props) {
  const markerX = vo2MarkerX(m.vo2max)
  const zone = VO2_ZONES.find(z => m.vo2max < z.max) ?? VO2_ZONES[VO2_ZONES.length - 1]
  const zoneW = 280 / 6

  return (
    <View style={{ marginBottom: 12 }}>
      <Text style={S.chartTitle}>VO₂max — Classificazione capacità aerobica</Text>
      <Svg width={280} height={40} viewBox="0 0 280 40">
        {VO2_ZONES.map((z, i) => (
          <Rect key={i} x={i * zoneW} y={8} width={zoneW} height={16} fill={z.color} fillOpacity={0.7} />
        ))}
        <Circle cx={markerX} cy={16} r={5} fill="#1a1a2e" />
        <Circle cx={markerX} cy={16} r={2.5} fill="#ffffff" />
      </Svg>
      <Text style={{ fontFamily: 'Helvetica', fontSize: 8, color: '#555555', marginTop: 4 }}>
        VO₂max {m.vo2max} ml/kg/min — {zone.label}
        {m.resting_hr != null ? `  ·  FC riposo: ${m.resting_hr} bpm` : ''}
      </Text>
    </View>
  )
}
```

- [ ] **Step 3: Commit**

```bash
git add frontend/src/lib/pdf/sections/StrengthSection.tsx frontend/src/lib/pdf/sections/EnduranceSection.tsx
git commit -m "feat(pdf): add StrengthSection and EnduranceSection visual components"
```

---

## Task 9: ClosingPage

**Files:**
- Create: `frontend/src/lib/pdf/ClosingPage.tsx`

- [ ] **Step 1: Creare `ClosingPage.tsx`**

```tsx
// frontend/src/lib/pdf/ClosingPage.tsx
import { Page, View, Text } from '@react-pdf/renderer'
import { S, C } from './pdfStyles'
import type { Athlete } from '@shared/types'

const SECTION_LABELS: Record<string, string> = {
  somatotype: 'Somatotipo', bodyComposition: 'Composizione corporea',
  strength: 'Forza massimale', endurance: 'Resistenza aerobica',
  flexibility: 'Flessibilità', speed: 'Velocità e potenza',
  running: 'Running', anthropometry: 'Antropometria',
  wellness: 'Wellness', strongfirst: 'StrongFirst',
}

function fmtDate(iso: string): string {
  const [y, m, d] = iso.split('-')
  return `${d}/${m}/${y}`
}

interface DomainSummary {
  key: string
  keyValue: string
  trend: '↑' | '↓' | '='
  oneLiner: string
}

interface Props {
  athlete: Athlete
  reportDate: string
  pageNum: number
  domains: DomainSummary[]
  overallText: string
}

export default function ClosingPage({ athlete, reportDate, pageNum, domains, overallText }: Props) {
  const pairs: DomainSummary[][] = []
  for (let i = 0; i < domains.length; i += 2) pairs.push(domains.slice(i, i + 2))

  return (
    <Page size="A4" style={S.page}>
      <View style={S.sectionHeader}>
        <Text style={S.sectionTitle}>Profilo Atletico Complessivo</Text>
        <Text style={S.sectionAthleteLabel}>{athlete.name} · {fmtDate(reportDate)}</Text>
      </View>

      {/* Domain summary grid */}
      {pairs.map((pair, pi) => (
        <View key={pi} style={{ flexDirection: 'row', gap: 8, marginBottom: 8 }}>
          {pair.map(d => (
            <View key={d.key} style={{ flex: 1, border: '1pt solid #dddddd', borderRadius: 6, padding: 10 }}>
              <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: C.muted, textTransform: 'uppercase', marginBottom: 3 }}>
                {SECTION_LABELS[d.key] ?? d.key}
              </Text>
              <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 4 }}>
                <Text style={{ fontFamily: 'Times-Bold', fontSize: 11, color: C.dark }}>{d.keyValue}</Text>
                <Text style={{ fontFamily: 'Helvetica-Bold', fontSize: 10, color: d.trend === '↑' ? C.green : d.trend === '↓' ? C.red : C.muted }}>
                  {d.trend}
                </Text>
              </View>
              <Text style={{ fontFamily: 'Helvetica', fontSize: 7.5, color: '#666666', marginTop: 2, lineHeight: 1.4 }}>{d.oneLiner}</Text>
            </View>
          ))}
          {pair.length === 1 && <View style={{ flex: 1 }} />}
        </View>
      ))}

      {/* Evolutionary synthesis */}
      <View style={[S.interpBox, { marginTop: 8 }]}>
        <Text style={S.interpTitle}>Sintesi evolutiva</Text>
        <Text style={S.interpText}>{overallText}</Text>
      </View>

      {/* Trainer notes */}
      <View style={{ border: '1pt dashed #cccccc', borderRadius: 6, padding: 12, marginTop: 10 }}>
        <Text style={{ fontFamily: 'Helvetica', fontSize: 7, color: C.muted, textTransform: 'uppercase', letterSpacing: 1, marginBottom: 12 }}>
          Note del preparatore
        </Text>
        {[0, 1, 2].map(i => (
          <View key={i} style={{ borderBottomWidth: 1, borderBottomColor: '#eeeeee', marginBottom: 14 }} />
        ))}
      </View>

      <View style={S.footer}>
        <Text style={S.footerText}>BioFrame · {athlete.name} · {fmtDate(reportDate)}</Text>
        <Text style={S.footerText}>Pag. {pageNum} — Fine report</Text>
      </View>
    </Page>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/lib/pdf/ClosingPage.tsx
git commit -m "feat(pdf): add ClosingPage with domain summary grid and trainer notes"
```

---

## Task 10: ReportDocument (root react-pdf)

**Files:**
- Create: `frontend/src/lib/pdf/ReportDocument.tsx`

- [ ] **Step 1: Creare `ReportDocument.tsx`**

```tsx
// frontend/src/lib/pdf/ReportDocument.tsx
import { Document } from '@react-pdf/renderer'
import CoverPage from './CoverPage'
import SectionPage from './SectionPage'
import ClosingPage from './ClosingPage'
import SomatotypeSection from './sections/SomatotypeSection'
import BodyCompSection from './sections/BodyCompSection'
import StrengthSection from './sections/StrengthSection'
import EnduranceSection from './sections/EnduranceSection'
import { REPORT_TEXTS } from './reportTexts'
import { interpret } from './interpretations'
import type { Athlete, SomatotypeMeasurement, BodyCompositionMeasurement,
  StrengthMeasurement, EnduranceMeasurement, FlexibilityMeasurement,
  SpeedMeasurement, RunningMeasurement, AnthropometryMeasurement,
  WellnessMeasurement, StrongfirstTestSfg1, StrongfirstTestSfg2,
  StrongfirstSs, StrongfirstEtk, StrongfirstPm } from '@shared/types'

export interface ReportData {
  athlete: Athlete
  reportDate: string
  sections: string[]
  somatotype: SomatotypeMeasurement[]
  bodyComposition: BodyCompositionMeasurement[]
  strength: StrengthMeasurement[]
  endurance: EnduranceMeasurement[]
  flexibility: FlexibilityMeasurement[]
  speed: SpeedMeasurement[]
  running: RunningMeasurement[]
  anthropometry: AnthropometryMeasurement[]
  wellness: WellnessMeasurement[]
  strongfirst: { sfg1: StrongfirstTestSfg1[], sfg2: StrongfirstTestSfg2[], ss: StrongfirstSs[], etk: StrongfirstEtk[], pm: StrongfirstPm[] }
}

function fmtDate(iso: string) {
  const [y, m, d] = iso.split('-'); return `${d}/${m}/${y}`
}

function deltaStr(prev: number | undefined, curr: number | undefined, digits = 1): string {
  if (prev == null || curr == null) return ''
  const d = curr - prev
  return `${d > 0 ? '+' : ''}${d.toFixed(digits)} dalla prec.`
}

function deltaPos(prev: number | undefined, curr: number | undefined, higherBetter = true): boolean | null {
  if (prev == null || curr == null) return null
  const d = curr - prev
  if (Math.abs(d) < 0.001) return null
  return higherBetter ? d > 0 : d < 0
}

export default function ReportDocument({ data }: { data: ReportData }) {
  const { athlete, reportDate, sections } = data
  let pageNum = 2

  const domainSummaries: { key: string; keyValue: string; trend: '↑'|'↓'|'='; oneLiner: string }[] = []
  const interpTexts: Record<string, string> = {}

  // Build section pages
  const sectionPages: React.ReactNode[] = []

  if (sections.includes('somatotype') && data.somatotype.length > 0) {
    const ms = data.somatotype
    const last = ms[0], prev = ms[1]
    const interp = interpret.somatotype(ms)
    interpTexts['Somatotipo'] = interp
    domainSummaries.push({ key: 'somatotype', keyValue: last.category, trend: last.meso > (prev?.meso ?? last.meso) ? '↑' : '=', oneLiner: `Meso ${last.meso} · Endo ${last.endo} · Ecto ${last.ecto}` })
    sectionPages.push(
      <SectionPage key="somatotype"
        title="Somatotipo" athleteName={athlete.name} reportDate={reportDate} pageNum={pageNum++}
        introText={REPORT_TEXTS.somatotype.intro}
        metrics={[
          { label: 'Endomorfia', value: String(last.endo), delta: deltaStr(prev?.endo, last.endo, 1), deltaPositive: deltaPos(prev?.endo, last.endo, false) },
          { label: 'Mesomorfia', value: String(last.meso), delta: deltaStr(prev?.meso, last.meso, 1), deltaPositive: deltaPos(prev?.meso, last.meso, true) },
          { label: 'Ectomorfia', value: String(last.ecto), delta: deltaStr(prev?.ecto, last.ecto, 1), deltaPositive: null },
        ]}
        tableData={ms.map(m => ({ Data: fmtDate(m.date), Endo: String(m.endo), Meso: String(m.meso), Ecto: String(m.ecto), Categoria: m.category }))}
        tableCols={[{ header: 'Data', key: 'Data' }, { header: 'Endo', key: 'Endo' }, { header: 'Meso', key: 'Meso' }, { header: 'Ecto', key: 'Ecto' }, { header: 'Categoria', key: 'Categoria' }]}
        interpretationText={interp}
        visual={<SomatotypeSection measurement={last} />}
      />
    )
  }

  if (sections.includes('bodyComposition') && data.bodyComposition.length > 0) {
    const ms = data.bodyComposition
    const last = ms[0], prev = ms[1]
    const interp = interpret.bodyComposition(ms)
    interpTexts['Composizione corporea'] = interp
    domainSummaries.push({ key: 'bodyComposition', keyValue: `${last.body_fat_pct.toFixed(1)}% BF`, trend: last.body_fat_pct < (prev?.body_fat_pct ?? last.body_fat_pct) ? '↑' : '=', oneLiner: `BMI ${last.bmi.toFixed(1)} · Massa magra ${last.lean_mass_kg.toFixed(1)} kg` })
    sectionPages.push(
      <SectionPage key="bodyComp"
        title="Composizione Corporea" athleteName={athlete.name} reportDate={reportDate} pageNum={pageNum++}
        introText={REPORT_TEXTS.bodyComposition.intro}
        metrics={[
          { label: 'BMI', value: last.bmi.toFixed(1), delta: deltaStr(prev?.bmi, last.bmi), deltaPositive: deltaPos(prev?.bmi, last.bmi, false) },
          { label: 'Grasso corporeo', value: `${last.body_fat_pct.toFixed(1)}%`, delta: deltaStr(prev?.body_fat_pct, last.body_fat_pct), deltaPositive: deltaPos(prev?.body_fat_pct, last.body_fat_pct, false) },
          { label: 'Massa magra', value: `${last.lean_mass_kg.toFixed(1)} kg`, delta: deltaStr(prev?.lean_mass_kg, last.lean_mass_kg), deltaPositive: deltaPos(prev?.lean_mass_kg, last.lean_mass_kg, true) },
        ]}
        tableData={ms.map(m => ({ Data: fmtDate(m.date), BMI: m.bmi.toFixed(1), 'Grasso %': m.body_fat_pct.toFixed(1), 'Massa magra': `${m.lean_mass_kg.toFixed(1)} kg`, Peso: `${m.weight_kg} kg` }))}
        tableCols={[{ header: 'Data', key: 'Data' }, { header: 'BMI', key: 'BMI' }, { header: 'Grasso %', key: 'Grasso %' }, { header: 'Massa magra', key: 'Massa magra' }, { header: 'Peso', key: 'Peso' }]}
        interpretationText={interp}
        visual={<BodyCompSection measurement={last} />}
      />
    )
  }

  if (sections.includes('strength') && data.strength.length > 0) {
    const ms = data.strength
    const last = ms[0], prev = ms[1]
    const interp = interpret.strength(ms)
    interpTexts['Forza'] = interp
    domainSummaries.push({ key: 'strength', keyValue: last.squat_rel ? `${last.squat_rel.toFixed(2)}× BW` : '—', trend: (last.squat_rel ?? 0) > (prev?.squat_rel ?? 0) ? '↑' : '=', oneLiner: `Squat ${last.squat_1rm_kg ?? '—'} kg · Stacco ${last.deadlift_1rm_kg ?? '—'} kg` })
    sectionPages.push(
      <SectionPage key="strength"
        title="Forza Massimale" athleteName={athlete.name} reportDate={reportDate} pageNum={pageNum++}
        introText={REPORT_TEXTS.strength.intro}
        metrics={[
          { label: 'Squat 1RM', value: last.squat_1rm_kg ? `${last.squat_1rm_kg} kg` : '—', delta: deltaStr(prev?.squat_1rm_kg, last.squat_1rm_kg, 0), deltaPositive: deltaPos(prev?.squat_1rm_kg, last.squat_1rm_kg) },
          { label: 'Panca 1RM', value: last.bench_1rm_kg ? `${last.bench_1rm_kg} kg` : '—', delta: deltaStr(prev?.bench_1rm_kg, last.bench_1rm_kg, 0), deltaPositive: deltaPos(prev?.bench_1rm_kg, last.bench_1rm_kg) },
          { label: 'Stacco 1RM', value: last.deadlift_1rm_kg ? `${last.deadlift_1rm_kg} kg` : '—', delta: deltaStr(prev?.deadlift_1rm_kg, last.deadlift_1rm_kg, 0), deltaPositive: deltaPos(prev?.deadlift_1rm_kg, last.deadlift_1rm_kg) },
        ]}
        tableData={ms.map(m => ({ Data: fmtDate(m.date), 'Squat': m.squat_1rm_kg ? `${m.squat_1rm_kg} kg` : '—', 'Panca': m.bench_1rm_kg ? `${m.bench_1rm_kg} kg` : '—', 'Stacco': m.deadlift_1rm_kg ? `${m.deadlift_1rm_kg} kg` : '—', 'BW': `${m.body_weight_kg} kg` }))}
        tableCols={[{ header: 'Data', key: 'Data' }, { header: 'Squat', key: 'Squat' }, { header: 'Panca', key: 'Panca' }, { header: 'Stacco', key: 'Stacco' }, { header: 'Peso corp.', key: 'BW' }]}
        interpretationText={interp}
        visual={<StrengthSection measurement={last} />}
      />
    )
  }

  if (sections.includes('endurance') && data.endurance.length > 0) {
    const ms = data.endurance
    const last = ms[0], prev = ms[1]
    const interp = interpret.endurance(ms)
    interpTexts['Resistenza'] = interp
    domainSummaries.push({ key: 'endurance', keyValue: `VO₂max ${last.vo2max}`, trend: last.vo2max > (prev?.vo2max ?? last.vo2max) ? '↑' : last.vo2max < (prev?.vo2max ?? last.vo2max) ? '↓' : '=', oneLiner: `ml/kg/min` })
    sectionPages.push(
      <SectionPage key="endurance"
        title="Resistenza Aerobica" athleteName={athlete.name} reportDate={reportDate} pageNum={pageNum++}
        introText={REPORT_TEXTS.endurance.intro}
        metrics={[
          { label: 'VO₂max', value: String(last.vo2max), delta: deltaStr(prev?.vo2max, last.vo2max), deltaPositive: deltaPos(prev?.vo2max, last.vo2max) },
          { label: 'FC riposo', value: last.resting_hr ? `${last.resting_hr} bpm` : '—', delta: deltaStr(prev?.resting_hr, last.resting_hr, 0), deltaPositive: deltaPos(prev?.resting_hr, last.resting_hr, false) },
          { label: 'Soglia anaerobica', value: last.anaerobic_threshold_hr ? `${last.anaerobic_threshold_hr} bpm` : '—', delta: '', deltaPositive: null },
        ]}
        tableData={ms.map(m => ({ Data: fmtDate(m.date), Test: m.test_type, Valore: String(m.test_value), VO2max: String(m.vo2max), 'FC rip.': m.resting_hr ? String(m.resting_hr) : '—' }))}
        tableCols={[{ header: 'Data', key: 'Data' }, { header: 'Test', key: 'Test' }, { header: 'Valore', key: 'Valore' }, { header: 'VO₂max', key: 'VO2max' }, { header: 'FC rip.', key: 'FC rip.' }]}
        interpretationText={interp}
        visual={<EnduranceSection measurement={last} />}
      />
    )
  }

  // Remaining sections use the generic layout (no custom visual)
  const simpleConfigs: Array<{ key: string; title: string; textKey: keyof typeof REPORT_TEXTS; interpFn: () => string; metrics: any[]; tableCols: any[]; tableDataFn: (ms: any[]) => any[] }> = [
    {
      key: 'flexibility', title: 'Flessibilità', textKey: 'flexibility',
      interpFn: () => interpret.flexibility(data.flexibility),
      metrics: data.flexibility[0] ? [
        { label: 'Sit & Reach', value: data.flexibility[0].sit_reach_cm != null ? `${data.flexibility[0].sit_reach_cm} cm` : '—', delta: '', deltaPositive: null },
        { label: 'Deep Squat FMS', value: data.flexibility[0].deep_squat_score != null ? `${data.flexibility[0].deep_squat_score}/3` : '—', delta: '', deltaPositive: null },
        { label: 'SLR', value: data.flexibility[0].straight_leg_raise_deg != null ? `${data.flexibility[0].straight_leg_raise_deg}°` : '—', delta: '', deltaPositive: null },
      ] : [],
      tableCols: [{ header: 'Data', key: 'Data' }, { header: 'Sit&Reach', key: 'Sit&Reach' }, { header: 'Deep Squat', key: 'Deep Squat' }, { header: 'SLR', key: 'SLR' }],
      tableDataFn: (ms: typeof data.flexibility) => ms.map(m => ({ Data: fmtDate(m.date), 'Sit&Reach': m.sit_reach_cm != null ? `${m.sit_reach_cm} cm` : '—', 'Deep Squat': m.deep_squat_score != null ? `${m.deep_squat_score}/3` : '—', SLR: m.straight_leg_raise_deg != null ? `${m.straight_leg_raise_deg}°` : '—' })),
    },
    {
      key: 'speed', title: 'Velocità e Potenza', textKey: 'speed',
      interpFn: () => interpret.speed(data.speed),
      metrics: data.speed[0] ? [
        { label: '10m sprint', value: data.speed[0].sprint_10m_s != null ? `${data.speed[0].sprint_10m_s}s` : '—', delta: '', deltaPositive: null },
        { label: 'Salto verticale', value: data.speed[0].vertical_jump_cm != null ? `${data.speed[0].vertical_jump_cm} cm` : '—', delta: '', deltaPositive: null },
        { label: 'Potenza stimata', value: data.speed[0].watts_estimated != null ? `${data.speed[0].watts_estimated} W` : '—', delta: '', deltaPositive: null },
      ] : [],
      tableCols: [{ header: 'Data', key: 'Data' }, { header: '10m', key: '10m' }, { header: '30m', key: '30m' }, { header: 'Salto vert.', key: 'Salto vert.' }],
      tableDataFn: (ms: typeof data.speed) => ms.map(m => ({ Data: fmtDate(m.date), '10m': m.sprint_10m_s != null ? `${m.sprint_10m_s}s` : '—', '30m': m.sprint_30m_s != null ? `${m.sprint_30m_s}s` : '—', 'Salto vert.': m.vertical_jump_cm != null ? `${m.vertical_jump_cm} cm` : '—' })),
    },
    {
      key: 'running', title: 'Running', textKey: 'running',
      interpFn: () => interpret.running(data.running),
      metrics: data.running[0] ? [
        { label: '5 km', value: data.running[0].dist_5000m_s != null ? `${Math.floor(data.running[0].dist_5000m_s/60)}'${String(data.running[0].dist_5000m_s%60).padStart(2,'0')}"` : '—', delta: '', deltaPositive: null },
        { label: '10 km', value: data.running[0].dist_10km_s != null ? `${Math.floor(data.running[0].dist_10km_s/60)}'${String(data.running[0].dist_10km_s%60).padStart(2,'0')}"` : '—', delta: '', deltaPositive: null },
        { label: 'FC max', value: data.running[0].fc_max != null ? `${data.running[0].fc_max} bpm` : '—', delta: '', deltaPositive: null },
      ] : [],
      tableCols: [{ header: 'Data', key: 'Data' }, { header: '5 km', key: '5 km' }, { header: '10 km', key: '10 km' }, { header: 'Mezza', key: 'Mezza' }],
      tableDataFn: (ms: typeof data.running) => ms.map(m => {
        const fmt = (s?: number) => s == null ? '—' : `${Math.floor(s/60)}'${String(s%60).padStart(2,'0')}`
        return { Data: fmtDate(m.date), '5 km': fmt(m.dist_5000m_s), '10 km': fmt(m.dist_10km_s), Mezza: fmt(m.dist_half_s) }
      }),
    },
    {
      key: 'anthropometry', title: 'Antropometria', textKey: 'anthropometry',
      interpFn: () => interpret.anthropometry(data.anthropometry),
      metrics: data.anthropometry[0] ? [
        { label: 'Vita', value: data.anthropometry[0].waist_cm != null ? `${data.anthropometry[0].waist_cm} cm` : '—', delta: '', deltaPositive: null },
        { label: 'Fianchi', value: data.anthropometry[0].hips_cm != null ? `${data.anthropometry[0].hips_cm} cm` : '—', delta: '', deltaPositive: null },
        { label: 'Braccio', value: data.anthropometry[0].arm_cm != null ? `${data.anthropometry[0].arm_cm} cm` : '—', delta: '', deltaPositive: null },
      ] : [],
      tableCols: [{ header: 'Data', key: 'Data' }, { header: 'Vita', key: 'Vita' }, { header: 'Fianchi', key: 'Fianchi' }, { header: 'Braccio', key: 'Braccio' }, { header: 'Coscia', key: 'Coscia' }],
      tableDataFn: (ms: typeof data.anthropometry) => ms.map(m => ({ Data: fmtDate(m.date), Vita: m.waist_cm != null ? `${m.waist_cm} cm` : '—', Fianchi: m.hips_cm != null ? `${m.hips_cm} cm` : '—', Braccio: m.arm_cm != null ? `${m.arm_cm} cm` : '—', Coscia: m.thigh_cm != null ? `${m.thigh_cm} cm` : '—' })),
    },
    {
      key: 'wellness', title: 'Wellness', textKey: 'wellness',
      interpFn: () => interpret.wellness(data.wellness),
      metrics: data.wellness[0] ? [
        { label: 'HRV', value: data.wellness[0].hrv_ms != null ? `${data.wellness[0].hrv_ms} ms` : '—', delta: '', deltaPositive: null },
        { label: 'Prontezza', value: data.wellness[0].readiness_score != null ? `${data.wellness[0].readiness_score}/10` : '—', delta: '', deltaPositive: null },
        { label: 'Qualità sonno', value: data.wellness[0].sleep_quality != null ? `${data.wellness[0].sleep_quality}/5` : '—', delta: '', deltaPositive: null },
      ] : [],
      tableCols: [{ header: 'Data', key: 'Data' }, { header: 'HRV', key: 'HRV' }, { header: 'Prontezza', key: 'Prontezza' }, { header: 'Sonno', key: 'Sonno' }, { header: 'RPE', key: 'RPE' }],
      tableDataFn: (ms: typeof data.wellness) => ms.map(m => ({ Data: fmtDate(m.date), HRV: m.hrv_ms != null ? `${m.hrv_ms} ms` : '—', Prontezza: m.readiness_score != null ? `${m.readiness_score}/10` : '—', Sonno: m.sleep_quality != null ? `${m.sleep_quality}/5` : '—', RPE: m.rpe != null ? String(m.rpe) : '—' })),
    },
  ]

  for (const cfg of simpleConfigs) {
    const rawData = data[cfg.key as keyof ReportData] as any[]
    if (sections.includes(cfg.key) && rawData.length > 0) {
      const interp = cfg.interpFn()
      interpTexts[cfg.title] = interp
      const last = rawData[0], prev = rawData[1]
      const trendArrow = cfg.metrics[0]?.value !== '—' && prev ? '↑' : '='
      domainSummaries.push({ key: cfg.key, keyValue: cfg.metrics[0]?.value ?? '—', trend: trendArrow as '↑'|'↓'|'=', oneLiner: interp.substring(0, 60) + '…' })
      sectionPages.push(
        <SectionPage key={cfg.key}
          title={cfg.title} athleteName={athlete.name} reportDate={reportDate} pageNum={pageNum++}
          introText={REPORT_TEXTS[cfg.textKey].intro}
          metrics={cfg.metrics}
          tableData={cfg.tableDataFn(rawData)}
          tableCols={cfg.tableCols}
          interpretationText={interp}
        />
      )
    }
  }

  // StrongFirst
  if (sections.includes('strongfirst') && (data.strongfirst.sfg1.length > 0 || data.strongfirst.ss.length > 0)) {
    const interp = interpret.strongfirst(data.strongfirst)
    interpTexts['StrongFirst'] = interp
    const lastSfg1 = data.strongfirst.sfg1[0]
    domainSummaries.push({ key: 'strongfirst', keyValue: lastSfg1 ? `SFG1 ${lastSfg1.overall_pass ? '✓' : '✗'}` : 'S&S', trend: '=', oneLiner: interp.substring(0, 60) + '…' })
    sectionPages.push(
      <SectionPage key="strongfirst"
        title="StrongFirst" athleteName={athlete.name} reportDate={reportDate} pageNum={pageNum++}
        introText={REPORT_TEXTS.strongfirst.intro}
        metrics={lastSfg1 ? [
          { label: 'Kettlebell', value: `${lastSfg1.kb_weight_kg ?? '?'} kg`, delta: '', deltaPositive: null },
          { label: 'SFG1', value: lastSfg1.overall_pass ? 'SUPERATO' : 'Non superato', delta: '', deltaPositive: lastSfg1.overall_pass ? true : false },
          { label: 'Snatch', value: lastSfg1.snatch_pass ? 'OK' : '—', delta: '', deltaPositive: null },
        ] : [{ label: 'Sessioni S&S', value: String(data.strongfirst.ss.length), delta: '', deltaPositive: null }, { label: 'Sessioni ETK', value: String(data.strongfirst.etk.length), delta: '', deltaPositive: null }, { label: 'Sessioni PM', value: String(data.strongfirst.pm.length), delta: '', deltaPositive: null }]}
        tableData={data.strongfirst.sfg1.map(m => ({ Data: fmtDate(m.date), KB: `${m.kb_weight_kg ?? '?'} kg`, SFG1: m.overall_pass ? 'PASS' : 'FAIL', Snatch: m.snatch_pass ? '✓' : '✗', TGU: m.tgu_pass ? '✓' : '✗' }))}
        tableCols={[{ header: 'Data', key: 'Data' }, { header: 'KB', key: 'KB' }, { header: 'SFG1', key: 'SFG1' }, { header: 'Snatch', key: 'Snatch' }, { header: 'TGU', key: 'TGU' }]}
        interpretationText={interp}
      />
    )
  }

  const overallText = interpret.overall(interpTexts)

  return (
    <Document title={`Report Atletico — ${athlete.name}`} author="BioFrame">
      <CoverPage athlete={athlete} sections={sections} reportDate={reportDate} />
      {sectionPages}
      <ClosingPage athlete={athlete} reportDate={reportDate} pageNum={pageNum} domains={domainSummaries} overallText={overallText} />
    </Document>
  )
}
```

- [ ] **Step 2: Commit**

```bash
git add frontend/src/lib/pdf/ReportDocument.tsx
git commit -m "feat(pdf): add ReportDocument root component"
```

---

## Task 11: ReportPage (tab UI)

**Files:**
- Create: `frontend/src/pages/ReportPage.tsx`
- Modify: `frontend/src/components/SectionTabs.tsx`
- Modify: `frontend/src/App.tsx`

- [ ] **Step 1: Creare `ReportPage.tsx`**

```tsx
// frontend/src/pages/ReportPage.tsx
import { useEffect, useState } from 'react'
import { useParams } from 'react-router-dom'
import { FileText } from 'lucide-react'
import { pdf } from '@react-pdf/renderer'
import { api } from '../api/client'
import ReportDocument, { type ReportData } from '../lib/pdf/ReportDocument'
import type { Athlete } from '@shared/types'

const SECTION_DEFS: { key: string; label: string }[] = [
  { key: 'somatotype',      label: 'Somatotipo' },
  { key: 'bodyComposition', label: 'Composizione corporea' },
  { key: 'strength',        label: 'Forza massimale' },
  { key: 'endurance',       label: 'Resistenza aerobica' },
  { key: 'flexibility',     label: 'Flessibilità' },
  { key: 'speed',           label: 'Velocità e potenza' },
  { key: 'running',         label: 'Running' },
  { key: 'anthropometry',   label: 'Antropometria' },
  { key: 'wellness',        label: 'Wellness' },
  { key: 'strongfirst',     label: 'StrongFirst' },
]

export default function ReportPage() {
  const { id } = useParams<{ id: string }>()
  const athleteId = Number(id)

  const [athlete, setAthlete] = useState<Athlete | null>(null)
  const [reportDate, setReportDate] = useState(new Date().toISOString().split('T')[0])
  const [selected, setSelected] = useState<Set<string>>(new Set())
  const [available, setAvailable] = useState<Set<string>>(new Set())
  const [generating, setGenerating] = useState(false)
  const [allData, setAllData] = useState<Omit<ReportData, 'athlete' | 'reportDate' | 'sections'> | null>(null)

  useEffect(() => {
    api.athletes.get(athleteId).then(setAthlete)

    Promise.all([
      api.somatotype.list(athleteId),
      api.bodyComposition.list(athleteId),
      api.strength.list(athleteId),
      api.endurance.list(athleteId),
      api.flexibility.list(athleteId),
      api.speed.list(athleteId),
      api.running.list(athleteId),
      api.anthropometry.list(athleteId),
      api.wellness.list(athleteId),
      api.strongfirstTestSfg1.list(athleteId),
      api.strongfirstTestSfg2.list(athleteId),
      api.strongfirstSs.list(athleteId),
      api.strongfirstEtk.list(athleteId),
      api.strongfirstPm.list(athleteId),
    ]).then(([soma, body, str, end, flex, spd, run, anthro, well, sfg1, sfg2, ss, etk, pm]) => {
      const data = {
        somatotype: soma, bodyComposition: body, strength: str,
        endurance: end, flexibility: flex, speed: spd, running: run,
        anthropometry: anthro, wellness: well,
        strongfirst: { sfg1, sfg2, ss, etk, pm },
      }
      setAllData(data)
      const avail = new Set<string>()
      if (soma.length > 0) avail.add('somatotype')
      if (body.length > 0) avail.add('bodyComposition')
      if (str.length > 0) avail.add('strength')
      if (end.length > 0) avail.add('endurance')
      if (flex.length > 0) avail.add('flexibility')
      if (spd.length > 0) avail.add('speed')
      if (run.length > 0) avail.add('running')
      if (anthro.length > 0) avail.add('anthropometry')
      if (well.length > 0) avail.add('wellness')
      if (sfg1.length > 0 || sfg2.length > 0 || ss.length > 0 || etk.length > 0 || pm.length > 0) avail.add('strongfirst')
      setAvailable(avail)
      setSelected(new Set(avail))
    })
  }, [athleteId])

  function toggleSection(key: string) {
    setSelected(prev => {
      const next = new Set(prev)
      next.has(key) ? next.delete(key) : next.add(key)
      return next
    })
  }

  async function handleGenerate() {
    if (!athlete || !allData || selected.size === 0) return
    setGenerating(true)
    try {
      const data: ReportData = {
        athlete, reportDate,
        sections: SECTION_DEFS.map(s => s.key).filter(k => selected.has(k)),
        ...allData,
      }
      const blob = await pdf(<ReportDocument data={data} />).toBlob()
      const url = URL.createObjectURL(blob)
      const a = document.createElement('a')
      a.href = url
      a.download = `bioframe-report-${athlete.name.toLowerCase().replace(/\s+/g, '-')}-${reportDate}.pdf`
      a.click()
      URL.revokeObjectURL(url)
    } finally {
      setGenerating(false)
    }
  }

  return (
    <div>
      <div className="form-section">
        <div className="form-section-title">Genera Report PDF</div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, marginTop: 8 }}>
          {/* Date */}
          <div className="field-group" style={{ maxWidth: 200 }}>
            <label>Data report</label>
            <input type="date" value={reportDate} onChange={e => setReportDate(e.target.value)} />
          </div>

          {/* Section checklist */}
          <div>
            <div style={{ fontSize: '0.72rem', color: 'var(--text-muted)', textTransform: 'uppercase', letterSpacing: '0.08em', marginBottom: 10 }}>
              Sezioni da includere
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(200px, 1fr))', gap: 8 }}>
              {SECTION_DEFS.map(s => {
                const isAvail = available.has(s.key)
                const isSel = selected.has(s.key)
                return (
                  <label key={s.key} style={{ display: 'flex', alignItems: 'center', gap: 8, cursor: isAvail ? 'pointer' : 'default', opacity: isAvail ? 1 : 0.4 }}>
                    <input
                      type="checkbox"
                      checked={isSel}
                      disabled={!isAvail}
                      onChange={() => toggleSection(s.key)}
                      style={{ width: 14, height: 14, accentColor: 'var(--accent-meso)' }}
                    />
                    <span style={{ fontSize: '0.85rem', color: isAvail ? 'var(--text-primary)' : 'var(--text-muted)' }}>
                      {s.label}
                    </span>
                    {!isAvail && <span style={{ fontSize: '0.7rem', color: 'var(--text-muted)' }}>(nessun dato)</span>}
                  </label>
                )
              })}
            </div>
          </div>

          {/* Generate button */}
          <div>
            <button
              className="btn btn-primary"
              onClick={handleGenerate}
              disabled={generating || selected.size === 0 || !allData}
            >
              <FileText size={14} />
              {generating ? 'Generazione in corso...' : `Genera PDF (${selected.size} sezioni)`}
            </button>
          </div>
        </div>
      </div>
    </div>
  )
}
```

- [ ] **Step 2: Aggiungere tab "Report" in `SectionTabs.tsx`**

In [frontend/src/components/SectionTabs.tsx](frontend/src/components/SectionTabs.tsx), aggiungere:

```ts
import { Activity, Scale, Dumbbell, Heart, Zap, Wind, Ruler, Brain, Timer, Medal, FileText } from 'lucide-react'
```

E aggiungere al fondo del componente, dopo `{PROTOCOL_SECTIONS.map(s => renderTab(s, true))}`:

```tsx
{/* separator */}
<div style={{ width: 1, background: 'var(--border)', margin: '6px 4px', flexShrink: 0 }} />

{renderTab({ id: 'report', label: 'Report', icon: FileText, color: '#9090a8' })}
```

- [ ] **Step 3: Aggiungere route in `App.tsx`**

In [frontend/src/App.tsx](frontend/src/App.tsx), aggiungere l'import e la route:

```tsx
import ReportPage from './pages/ReportPage'
// ...dentro <Route path="/athletes/:id">:
<Route path="report" element={<ReportPage />} />
```

- [ ] **Step 4: Commit**

```bash
git add frontend/src/pages/ReportPage.tsx frontend/src/components/SectionTabs.tsx frontend/src/App.tsx
git commit -m "feat(pdf): add Report tab with section checklist and PDF download"
```

---

## Task 12: Test manuale e verifica

- [ ] **Step 1: Avviare l'app**

```bash
cd c:/Users/u.iolli/Desktop/BioFrame
npm run dev
```

- [ ] **Step 2: Verificare la tab Report**

1. Aprire `http://localhost:5173`
2. Aprire il profilo di un atleta con dati in più sezioni
3. Cliccare la tab **Report**
4. Verificare che le sezioni con dati siano selezionate e quelle vuote siano grigie/disabilitate
5. Modificare la data report
6. Deselezionare una sezione

- [ ] **Step 3: Generare il PDF**

1. Cliccare "Genera PDF"
2. Verificare che il download parta (file `bioframe-report-<nome>-<data>.pdf`)
3. Aprire il PDF e verificare: copertina con dati atleta, sezioni selezionate, tabelle storiche, interpretazione, pagina conclusiva

- [ ] **Step 4: Verificare casi edge**

- Atleta con una sola misurazione per dominio → testi dinamici senza confronto precedente
- Atleta senza dati in nessuna sezione → tutte le checkbox disabilitate, pulsante genera disabilitato

- [ ] **Step 5: Commit finale**

```bash
git add -A
git commit -m "feat(pdf): complete PDF report feature — tab, document, all sections"
```
