# Composizione ossea, centro e accesso, nuovo layout — Design

Stato: in attesa di approvazione. Tre fasi indipendenti, ognuna utilizzabile da sola.

## Contesto
BioFrame è sviluppata da **DevTub** e usata da un centro di preparazione e benessere. Gira in locale su un PC Windows; l'accesso remoto via Tailscale verrà dopo. L'utente ha approvato il prototipo (Riepilogo, palette, composizione) e le tre misure nuove.

## Fase 1 — Ossa e composizione in 4 parti
- **Misure nuove, facoltative:** diametro del polso, pliche di addome e coscia (nel somatotipo, dove ci sono già le altre).
- **Calcoli sul backend** (P = peso kg, H = statura m, diametri in m, pliche in mm):
  - Grasso %, Yuhasz: uomini `0,1051 × Σ6 + 2,585`; donne `0,1548 × Σ6 + 3,580`. Σ6 = tricipite, sottoscapolare, soprailiaca, addome, coscia, polpaccio.
  - Ossa kg, Rocha: `3,02 × (H² × polso × femore × 400)^0,712`.
  - Residuo kg, Würch: uomini `P × 0,241`; donne `P × 0,209`.
  - Muscolo kg: per differenza. Se il risultato non è plausibile (≤ 0) non viene mostrato.
- Se manca una misura o il sesso, la composizione non si calcola e l'app dice che cosa manca. Il grasso dal BMI resta come ripiego, etichettato «stima dal BMI, poco precisa per chi è muscoloso»; i due metodi non si uniscono mai nello stesso andamento.
- **DEXA:** sezione facoltativa con data, contenuto minerale (kg), densità (g/cm²), Z-score, T-score, note. Mai confrontata con la stima di Rocha.
- Nel PDF: barra delle 4 parti, tabella, metodo usato; DEXA se presente. Testi: stima, non diagnosi.

## Fase 2 — Centro e accesso
### Dati del centro
- Denominazione (obbligatoria), indirizzo, CAP, città, provincia, telefono, email, sito, partita IVA, logo (PNG/JPG, max 1 MB).
- **PDF:** logo e denominazione in copertina; a piè di ogni pagina denominazione, indirizzo e recapiti, con il numero di pagina. «Realizzato con BioFrame» solo nell'ultima pagina.
- **App:** denominazione e logo nella barra in alto e nella pagina di accesso; tutto modificabile in **Impostazioni → Centro**. Piè di pagina: «BioFrame · sviluppato da DevTub».

### Prima configurazione
Procedura guidata al primo avvio, aperta dall'installer a fine installazione: 1) dati del centro, 2) primo amministratore, 3) codice di recupero.
Sta nell'app e non nelle schermate dell'installer: la password non passa dall'installer, gli aggiornamenti non richiedono di nuovo i dati e la procedura si può provare senza reinstallare.

### Utenti
- Più utenti, ognuno con le proprie credenziali. **Amministratore:** tutto, compresi centro, utenti ed eliminazione degli atleti. **Operatore:** atleti, misurazioni e report.
- Password di almeno 10 caratteri, salvate solo come hash (scrypt con sale). Dopo 5 errori, attesa crescente.
- Sessione in cookie `HttpOnly`, `SameSite=Strict`; scade dopo 12 ore senza uso; pulsante Esci.
- Password dimenticata: la reimposta un amministratore; per l'ultimo amministratore serve il codice di recupero, mostrato una sola volta.
- Non si può eliminare o declassare l'ultimo amministratore.
- Tutte le API richiedono l'accesso, tranne stato, prima configurazione e login.

### Rete
- Server in ascolto solo su `127.0.0.1` (già fatto). Frontend e API sullo stesso indirizzo: proxy di Vite in sviluppo, Express in produzione. Elimina CORS e il conflitto sulla porta 5173.

### Limite dichiarato
La password protegge l'app, non il file del database: chi accede al PC può copiarlo. Servono un account Windows protetto e il disco cifrato (BitLocker). Backup ed eventuale cifratura del file si decidono con l'installer. Sono dati relativi alla salute: gli obblighi privacy del centro vanno verificati con un consulente.

## Fase 3 — Layout e palette
- Navigazione: Riepilogo, Corpo, Prestazione, Benessere; Report e «Nuova misurazione» in alto. I vecchi indirizzi rimandano ai nuovi.
- Riepilogo come nel prototipo; con pochi dati mostra che cosa manca.
- «Nuova misurazione»: una sessione, statura e peso una volta sola; salva tutto o niente.
- Il somatochart doppio si unisce a «Sport consigliati». Nessuno scorrimento orizzontale a 390 px.
- Colori: ambra `#f0b040` solo comandi; rosso `#ef6b6b` solo errori ed eliminazione; blu `#338ced` muscolo/meso; arancio `#e76624` grasso/endo; verde acqua `#00a888` ossa/ecto; testi `#f0f0f5`, `#b4b4c8`, `#9090a8`. Gli stessi significati nel PDF, con tonalità per la stampa.

## Approcci valutati
- **Accesso:** una password unica (semplice, ma non si sa chi entra e va cambiata per tutti); **utenti con due ruoli (proposto)**; servizio esterno (richiede internet, escluso).
- **Dati del centro:** nelle schermate dell'installer; **procedura al primo avvio (proposto)**.

## Dopo
Review generale, installer Windows, Tailscale.

## Verifica
Test sulle formule con casi calcolati a mano, sulle API (accesso negato senza sessione, ruoli, ultimo amministratore, attese dopo gli errori), migrazione dei database esistenti; controllo visivo di app e PDF.
