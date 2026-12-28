# BioFrame 1.1.0: servizio Windows e accesso dal browser

Approvato il 28/12/2026.

## Perché

Con la 1.0.0 BioFrame risponde solo finché la finestra è aperta: chiuderla, o riavviare il PC, scollega chi lavora da telefono e tablet. Il programma deve essere pronto all'accensione del PC, e un'icona deve bastare per aprirlo.

## Obiettivi

- Il server parte con Windows, prima dell'accesso di un utente, e riparte da solo dopo un errore.
- Si usa dal browser. Sul PC del centro l'icona apre `http://localhost:48731` (funziona anche senza internet); gli altri dispositivi usano l'indirizzo HTTPS di Tailscale.
- L'accesso remoto si attiva da una voce del menu Start, senza scrivere comandi.
- L'installer non contiene dati di atleti, centri o utenti.

## Non obiettivi

- Trasferire i dati della 1.0.0: non ne esistono di reali.
- Installare o configurare l'account Tailscale.
- Aggiornamenti automatici, firma digitale, app a schermo intero su iPhone.

## Da evitare

- Pubblicare BioFrame su internet (Tailscale Funnel) o sulla rete locale.
- Sostituire senza avviso un'altra applicazione già pubblicata con Tailscale sullo stesso PC.

## Alternative considerate

| Strada | Pro | Contro |
|---|---|---|
| **Servizio Windows + browser** (scelta) | sempre attivo, nessuna finestra da mantenere, schema già collaudato in altri progetti DevTub | serve un amministratore per installare |
| Finestra Electron con avvio automatico | poco lavoro | dopo un riavvio qualcuno deve entrare in Windows |
| Servizio + finestra Electron | aspetto da programma | due programmi da mantenere |

## Come

- **Pacchetto:** Inno Setup 6, in italiano, richiede l'amministratore. Contiene Node 24.24.0, il backend compilato, il frontend e WinSW 2.12.0. Electron si toglie: `installer/` sostituisce `desktop/`.
- **SQLite:** nel pacchetto better-sqlite3 13.2.0, che richiede Node 22 o successivo. `backend/` resta sulla 9 per lo sviluppo con Node 20; i test si ripetono con le versioni distribuite.
- **Servizio:** `BioFrame`, avvio automatico, account `LocalService` (permessi minimi), ascolto solo su `127.0.0.1:48731`. La porta è fissa: se è occupata il servizio lo scrive nel registro e l'installer lo dice.
- **Dati:** `C:\ProgramData\BioFrame` con `dati`, `copie`, `log`. Accesso solo a servizio, SYSTEM e amministratori. Restano dopo aggiornamento e disinstallazione. Gli operatori scaricano le copie da Impostazioni, scheda Dati.
- **Versione 1.0.0 presente:** l'installer si ferma e chiede di disinstallarla.
- **Accesso remoto:** «Attiva accesso remoto» e «Disattiva accesso remoto» nel menu Start. Attivando si pubblica la porta 443 di Tailscale verso BioFrame, si abilita il funzionamento senza utente collegato e si mostra l'indirizzo. Se la 443 serve già un'altra applicazione, non si tocca nulla.
- **Sicurezza nel browser:** si accettano solo richieste per `localhost`, `127.0.0.1` e nomi `.ts.net`; il cookie è `Secure` quando si arriva in HTTPS.
- **iPhone:** icona di BioFrame per la schermata Home. Si apre in Safari, non come app a sé, per non perdere la gestione dei PDF.
- **Guida:** installazione, accesso remoto, uscita dal programma, cartelle.

## Lasciato a chi realizza

Testi dei messaggi, organizzazione interna degli script, grafica dell'icona a partire da `icon.png`.
