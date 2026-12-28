# Silhouette basata sulle misure — Design

Stato: in attesa di approvazione

## Intento
Mostrare all'atleta come cambia il suo corpo nel tempo, con una figura gradevole e il più possibile fedele alle misure inserite. Sostituisce le 3 figure fisse per sesso scelte in base alla categoria.

## Obiettivi
- La figura segue le misure reali; due atleti diversi vedono figure diverse.
- Confronto tra due date, in scala reale, con zoom sulle zone.
- Stessa figura a schermo e nel PDF.

**Fuori ambito:** vista laterale, figura 3D, foto, animazioni.

**Da evitare:** effetto manichino; colori o testi che giudicano il corpo; differenze amplificate; cambiamenti mostrati dove manca una misura.

## Approcci valutati
1. Sfumare tra le 3 figure in base a endo/meso/ecto: semplice, ma riflette il somatotipo e non le misure.
2. **Figura base deformata dalle misure (scelto dall'utente).** Le figure esistenti non sono adatte (gambe fuse, versione PDF femminile inaccettabile), quindi la base è nuova: quella del prototipo, approvata nell'aspetto.
3. Figura costruita senza una base illustrata: rischio di effetto manichino.

## Dati
| Zona | Fonte | Se manca |
|---|---|---|
| Statura, braccio, polpaccio | somatotipo | sempre presenti |
| Vita, fianchi, coscia | antropometria | stimati da peso, statura e sesso |
| Spalle, torace | antropometria, **nuovi campi facoltativi** `shoulders_cm`, `chest_cm` | stimati da statura, braccio e vita |
| Collo | — | sempre stimato |

- Ogni somatotipo usa l'antropometria con la data più vicina, entro 30 giorni. I campi si cercano uno per uno: se la rilevazione più vicina non ha la vita, si usa la successiva che la contiene, sempre entro 30 giorni. A parità di distanza vale la più vecchia.
- **Regola del confronto:** una zona può differire solo se è misurata in entrambe le date. Altrimenti si usa lo stesso valore in entrambe le figure (quello misurato, se c'è) e nella tabella compare «—». Così una stima non sembra mai un cambiamento.
- Le zone stimate sono elencate sotto la figura.
- I nuovi campi richiedono tipi condivisi, tabella con migrazione, route, form, storico, PDF e dati demo.

## A schermo (pagina Somatotipo)
- Figura piena per la data scelta (predefinita: ultima) e contorno tratteggiato per il confronto (predefinito: prima). Con una sola misurazione: solo figura, senza confronto.
- Due modalità: sovrapposte (predefinita) e affiancate.
- Tabella con valori in cm e differenza per zona. Differenze in colore neutro.
- **Zoom:** pulsanti `Intera · Spalle e torace · Braccio · Vita e fianchi · Coscia · Polpaccio`, oppure clic sulla zona. Il ritaglio si ingrandisce circa 3–4 volte e mostra la differenza in cm. L'ingrandimento è uniforme: nessuna proporzione viene alterata. Lo spessore del contorno resta costante, per non coprire le differenze.
- Funziona anche in modalità affiancata: stesso ritaglio su entrambe le figure.
- Le braccia e i piedi hanno la stessa posizione nelle due date, così si vede solo il cambiamento di forma.
- Sesso non indicato: figura maschile, come oggi, con invito a completare il profilo.

## Nel PDF
- La sezione Somatotipo usa la nuova figura al posto di quella attuale.
- Se ci sono almeno due misurazioni, si aggiunge la pagina «Evoluzione della forma»: figura intera sovrapposta, tabella delle differenze, fino a 3 riquadri zoomati con zona e cm.
- **Scelta delle zone:** nella scheda Report, quando Somatotipo è selezionato, compaiono le due date e le caselle delle zone. Sono preselezionate le 3 zone misurate con la variazione percentuale maggiore; si possono cambiare, fino a un massimo di 3, o togliere tutte.
- Sono selezionabili solo le zone misurate in entrambe le date. Il ritaglio «Vita e fianchi» richiede almeno una delle due misure, lo stesso vale per «Spalle e torace».
- Su sfondo chiaro la figura usa la stessa geometria, con colori adatti alla stampa.

## Colori
Verificati nel prototipo sullo sfondo delle schede e su bianco.

| Elemento | Schermo | PDF |
|---|---|---|
| Corpo (sfumatura) | `#cfcfde` → `#9090a8` (`--text-secondary`) | uguale |
| Capelli | `#5a5a72` (`--text-muted`) | uguale |
| Abbigliamento | `#4a4a60` | uguale |
| Contorno di confronto | `#26c6da`, già usato nei grafici | `#0e7c8b` |

Rosso, ambra e blu restano riservati a endo, meso ed ecto: la figura non li usa mai. L'ambra resta l'accento dei controlli dell'interfaccia (pulsanti attivi), come nel resto dell'app.

## Struttura del codice
- `frontend/src/lib/silhouette/geometry.ts`: funzioni pure, misure → contorni e ritagli delle zone. Nessuna dipendenza da React.
- `frontend/src/lib/silhouette/measures.ts`: abbinamento per data, stime, regola del confronto, zone preselezionate.
- Un componente per lo schermo e uno per il PDF, entrambi basati sugli stessi contorni.
- Si eliminano `BodySilhouette.tsx` e i tracciati in `SomatotypeSection.tsx`.

## Verifica
- Test su: monotonia (vita maggiore → contorno più largo), nessun valore non valido con corporature estreme, abbinamento per data, regola del confronto, zone preselezionate, API dei nuovi campi e migrazione.
- Controllo visivo di schermo e PDF per i 5 atleti demo e 4 corporature estreme. Il rendering nel PDF è il rischio principale e va verificato per primo.

## Scelte proposte, non richieste esplicitamente dall'utente
Finestra di 30 giorni, massimo 3 zone nel PDF, pagina PDF dedicata, abbigliamento sportivo e capelli della figura (visti nel prototipo).
