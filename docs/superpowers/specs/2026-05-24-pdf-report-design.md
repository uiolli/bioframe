# PDF Report Atleta — Design Spec

> **For agentic workers:** REQUIRED SUB-SKILL: Use `superpowers:subagent-driven-development` (recommended) or `superpowers:executing-plans` to implement this plan task-by-task.

**Goal:** Aggiungere una tab "Report" nel profilo atleta che generi un PDF professionale multisezione, analitico e divulgativo, da consegnare all'atleta periodicamente.

---

## Decisioni di design approvate

| Domanda | Scelta |
|---------|--------|
| Storico da includere | Tutte le misurazioni disponibili |
| Entry point UI | Tab "Report" dedicata nel profilo atleta |
| Generazione PDF | `@react-pdf/renderer` (frontend-only, no backend) |
| Contenuto testo | Statico (spiegazione parametri) + dinamico (interpretazione valori atleta) |
| Stile grafico | Clinico/medicale — sfondo bianco, Georgia serif, bordi sottili |
| Struttura documento | Report unificato multisezione (un solo PDF) |

---

## 1. Tab "Report" nel profilo atleta

Nuova tab `Report` aggiunta in `SectionTabs` nel profilo atleta, dopo le tab esistenti.

**Contenuto della tab:**

- **Checklist sezioni** — una checkbox per ogni dominio di misurazione. Le sezioni senza alcuna misurazione sono visibili ma disabilitate (testo grigio). Tutte le sezioni con almeno 1 misurazione sono selezionate di default.
- **Campo data report** — precompilato con la data odierna, modificabile dall'utente.
- **Pulsante "Genera PDF"** — disabilitato se nessuna sezione è selezionata. Al click scarica il PDF via `pdf(doc).toBlob()` + `URL.createObjectURL` + click simulato su `<a download>`.

Ordine sezioni nella checklist (stesso ordine nel PDF):
1. Somatotipo
2. Composizione corporea
3. Forza massimale
4. Resistenza aerobica
5. Flessibilità
6. Velocità e potenza
7. Running
8. Antropometria
9. Wellness
10. StrongFirst

---

## 2. Struttura del documento PDF

Il PDF è un documento `@react-pdf/renderer` con queste pagine in sequenza:

### Pagina 1 — Copertina (`CoverPage.tsx`)

- Logo/wordmark "BioFrame" (testo stilizzato)
- Titolo "Report Atletico"
- Box atleta: nome, data di nascita, età calcolata, sport, sesso
- Data del report
- Elenco delle sezioni incluse (pillole/badge)
- Footer: "BioFrame · Report generato il GG/MM/AAAA · Pag. 1"

### Pagine sezione — una per dominio selezionato (`SectionPage.tsx` + componenti specifici)

Ogni sezione segue questo stack verticale fisso:

1. **Header** — titolo sezione (Georgia bold 15pt) + nome atleta e data (Inter 7pt grigio) separati da linea orizzontale doppia
2. **Intro statica** — paragrafo in corsivo con bordo sinistro scuro (da `reportTexts.ts`)
3. **Metriche ultima misurazione** — grid 3 colonne, ogni card mostra: valore principale (bold 18pt), delta rispetto alla misurazione precedente (↑ verde / ↓ rosso / = grigio, 8pt), etichetta (uppercase 7pt grigio)
4. **Visual specifici del dominio** — vedi §3
5. **Grafico trend** — linee temporali su tutte le misurazioni disponibili, assi con date sull'asse X
6. **Tabella storica** — header grigio, righe alternate, tutte le misurazioni ordinate per data DESC; colonne: data + parametri chiave del dominio
7. **Box interpretazione dinamica** — sfondo `#f4f4f8`, titolo "Interpretazione del profilo" (uppercase 7pt), testo generato da `interpretations.ts`
8. **Footer** — "BioFrame · Nome Atleta · Pag. N"

### Pagina finale — Profilo complessivo (`ClosingPage.tsx`)

- Header: "Profilo Atletico Complessivo"
- Grid 2 colonne di card, una per ogni sezione inclusa nel report: nome dominio, valore chiave + trend arrow, frase sintetica (1 riga)
- Box "Sintesi evolutiva": paragrafo generato da `interpretations.overall()` che sintetizza i trend di tutti i domini inclusi
- Area "Note del preparatore": rettangolo tratteggiato con 3 righe vuote per annotazioni manuali
- Footer

---

## 3. Visual specifici per dominio

### Somatotipo

Riga a 2 colonne con box di altezza fissa uniforme (160px):

**Box sinistro — Somatochart** (stile C approvato):
- Triangolo con 3 triangoli interni (griglia)
- Vertici con dot colorati: ENDO rosso (`#e05252`), MESO giallo (`#f0b040`), ECTO blu (`#4a8fdd`)
- Etichette brevi fuori dal triangolo (font Inter bold)
- Pallino posizionato secondo i valori calcolati (punto pesato baricentricamente)
- Legenda numerica su barra grigia in fondo: "Endo 3.2 · Meso 4.8 · Ecto 2.1"
- Footer box: "Categoria: Meso-Endo"

**Box destro — Silhouette corporea**:
- SVG path del body shape corrispondente alla categoria (endo/meso/ecto) e al sesso (M/F)
- Gradiente colore coerente con la categoria dominante
- Footer box: "Mesomorfo · M"

**Sotto i box — sezione "Come leggere il somatochart"**:
- Testo introduttivo (statico): spiega che il pallino indica la posizione nel triangolo e cosa significa stare vicino a ciascun vertice
- Grid 3 card colorate (rossa/gialla/blu): una per vertice, con nome e descrizione della tipologia fisica
- Box "Il tuo posizionamento" (sfondo grigio): testo dinamico che spiega in linguaggio semplice dove si trova il pallino dell'atleta e cosa implica

### Composizione corporea
Visual: gauge BMI con marker e fascia colorata con 6 categorie OMS (stesso schema già presente nell'app nel commit `59a8144`). Nel PDF è reso come SVG statico con `<Svg>` react-pdf — nessun animation, solo posizione del marker calcolata dal valore BMI.

### Forza massimale
Visual: barre orizzontali forza relativa (es. squat 1.8× BW) con linea di riferimento per categoria (Principiante / Intermedio / Avanzato / Elite).

### Resistenza aerobica
Visual: gauge VO₂max con fascia colorata (Molto scarso → Elite) con riferimento per età e sesso.

### Flessibilità, Velocità, Running, Antropometria, Wellness, StrongFirst
Nessun visual extra specifico — solo le metriche, il grafico trend e la tabella storica standard.

---

## 4. Sistema testi

### `frontend/src/lib/pdf/reportTexts.ts`

Oggetto con una chiave per dominio. Ogni voce contiene:
- `intro`: paragrafo divulgativo sul dominio (2-4 righe)
- `chartGuide` (solo somatotipo): spiegazione del somatochart
- `zones` (solo somatotipo): descrizione dei 3 vertici

### `frontend/src/lib/pdf/interpretations.ts`

Funzioni pure esportate, una per dominio + una complessiva:

```ts
interpret.somatotype(measurements: SomatotypeMeasurement[]): string
interpret.bodyComposition(measurements: BodyCompositionMeasurement[]): string
interpret.strength(measurements: StrengthMeasurement[]): string
interpret.endurance(measurements: EnduranceMeasurement[]): string
interpret.flexibility(measurements: FlexibilityMeasurement[]): string
interpret.speed(measurements: SpeedMeasurement[]): string
interpret.running(measurements: RunningMeasurement[]): string
interpret.anthropometry(measurements: AnthropometryMeasurement[]): string
interpret.wellness(measurements: WellnessMeasurement[]): string
interpret.strongfirst(data: {
  sfg1: StrongfirstTestSfg1[],
  sfg2: StrongfirstTestSfg2[],
  ss: StrongfirstSs[],
  etk: StrongfirstEtk[],
  pm: StrongfirstPm[]
}): string
interpret.overall(allDomainData): string  // sintesi pagina finale
```

Ogni funzione analizza: valore più recente, delta con la misurazione precedente (↑↓=), tendenza globale confrontando l'ultimo valore con il primo disponibile nella serie (miglioramento / stabile / peggioramento), classificazione per norma dove applicabile.

---

## 5. Struttura file

```
frontend/src/
├── pages/
│   └── ReportPage.tsx               ← tab Report (checklist + genera)
├── lib/
│   └── pdf/
│       ├── ReportDocument.tsx       ← root documento react-pdf
│       ├── CoverPage.tsx
│       ├── SectionPage.tsx          ← template generico sezione
│       ├── ClosingPage.tsx
│       ├── sections/
│       │   ├── SomatotypeSection.tsx  ← somatochart SVG + silhouette SVG + spiegazione
│       │   ├── BodyCompSection.tsx    ← gauge BMI
│       │   ├── StrengthSection.tsx    ← barre forza relativa
│       │   ├── EnduranceSection.tsx   ← gauge VO₂max
│       │   ├── FlexibilitySection.tsx
│       │   ├── SpeedSection.tsx
│       │   ├── RunningSection.tsx
│       │   ├── AnthropometrySection.tsx
│       │   ├── WellnessSection.tsx
│       │   └── StrongFirstSection.tsx
│       ├── reportTexts.ts
│       └── interpretations.ts
```

I componenti SVG esistenti (`Somatochart.tsx`, `BodySilhouette.tsx`) **non vengono riutilizzati**: i loro equivalenti per PDF vengono riscritti come componenti react-pdf usando `<Svg><Polygon><Path><Circle>` di `@react-pdf/renderer` dentro `SomatotypeSection.tsx`.

---

## 6. Dipendenze

- `@react-pdf/renderer` — aggiunto a `frontend/package.json`
- Nessuna modifica al backend
- Nessuna nuova rotta API (tutti i dati già disponibili tramite le API esistenti)

---

## 7. Fuori scope

- Salvataggio del PDF sul server
- Invio email del report
- Template multipli o temi colore alternativi
- Internazionalizzazione (solo italiano)
- Anteprima PDF inline nella tab (si usa direttamente il download)
