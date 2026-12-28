export const REPORT_TEXTS = {
  somatotype: {
    intro: "Il somatotipo descrive la morfologia corporea attraverso tre componenti: endomorfia (tendenza all'accumulo di grasso corporeo), mesomorfia (sviluppo muscolo-scheletrico) ed ectomorfia (linearità e leggerezza strutturale). Il metodo Heath-Carter, standard internazionale, assegna un punteggio da 1 a 7 a ciascuna componente.",
    chartGuide: "Il triangolo rappresenta tutti i possibili tipi fisici. Il pallino indica la tua posizione: più è vicino a un vertice, più quella componente è dominante nel tuo fisico. Un pallino al centro indica equilibrio tra le tre componenti.",
    zones: {
      endo: "Tendenza ad accumulare grasso corporeo. Struttura tondeggiante, metabolismo tendenzialmente più lento. Risponde bene all'allenamento aerobico continuato.",
      meso: "Struttura muscolare e ossea ben sviluppata. Fisico atletico e reattivo. Risponde rapidamente all'allenamento con i carichi e alla forza.",
      ecto: "Corporatura lineare e leggera, arti lunghi. Bassa percentuale di grasso e di massa muscolare. Predisposto agli sport di resistenza e alla corsa di lunga distanza.",
    },
  },
  bodyComposition: {
    intro: "La composizione corporea analizza la distribuzione tra massa grassa e massa magra (muscoli, ossa, organi). L'Indice di Massa Corporea (BMI) fornisce una stima del peso relativo all'altezza, classificata dalla WHO in 6 categorie. La percentuale di grasso e la massa magra sono qui stimate dal BMI: sono poco precise per chi è muscoloso.",
  },
  composition: {
    intro: "Il peso è diviso in quattro parti: muscolo, grasso, ossa e residuo (organi, pelle e sangue). I valori sono stime ricavate da pliche, diametri e statura, non una diagnosi. Metodo: grasso con Yuhasz (6 pliche), ossa con Rocha, residuo con Würch come quota fissa del peso, muscolo per differenza.",
  },
  dexa: {
    intro: "La DEXA è un esame strumentale che misura la densità minerale delle ossa. I valori qui sotto sono copiati dal referto.",
    reading: "Il contenuto minerale è solo una parte del peso dello scheletro, quindi non si confronta con la massa ossea stimata da polso e femore. La valutazione dell'esame spetta al medico.",
  },
  strength: {
    intro: "La forza massimale viene espressa come 1RM (carico massimo sollevabile in una singola ripetizione) per i principali esercizi multiarticolari: squat, panca piana, stacco da terra e military press. La forza relativa (1RM diviso peso corporeo) permette confronti indipendenti dal peso e indica il livello di efficienza neuro-muscolare.",
  },
  endurance: {
    intro: "La capacità aerobica è quantificata tramite il VO₂max: il volume massimo di ossigeno che l'organismo riesce a utilizzare per unità di tempo (ml/kg/min). È il principale indicatore della forma cardiovascolare. Valori più alti indicano un cuore e una rete capillare più efficienti e una maggiore capacità di sostenere sforzi prolungati.",
  },
  flexibility: {
    intro: "La flessibilità misura l'ampiezza di movimento disponibile nelle articolazioni. Il Sit and Reach valuta la flessibilità della catena posteriore (lombari e ischio-crurali). Il Back Scratch testa la mobilità della spalla. Lo Straight Leg Raise e il Thomas Test valutano l'anca. Il Deep Squat (scala FMS 0-3) misura la mobilità globale della catena cinetica.",
  },
  speed: {
    intro: "La velocità è misurata tramite tempi di sprint su distanze brevi (10m, 30m, 60m, 100m) e sul 400m come indicatore di resistenza alla velocità. Il salto verticale e il salto in lungo valutano la potenza esplosiva degli arti inferiori. La potenza stimata in watt è derivata dall'altezza del salto verticale.",
  },
  running: {
    intro: "Le performance di corsa su strada sono espresse come tempi sui classici riferimenti: 5 km, 10 km, mezza maratona e maratona. Le soglie aerobica e anaerobica in FC indicano le zone di intensità ottimali per l'allenamento. La frequenza cardiaca massima e di riposo completano il profilo cardiovascolare specifico per la corsa.",
  },
  anthropometry: {
    intro: "L'antropometria misura le dimensioni corporee: circonferenze (vita, fianchi, braccio, coscia) e diametri ossei (omero, femore). Queste misure descrivono la struttura fisica indipendentemente dal peso e dal grasso, offrendo un riferimento stabile per monitorare le modificazioni morfologiche nel tempo.",
  },
  wellness: {
    intro: "Il benessere soggettivo influenza direttamente la qualità dell'adattamento all'allenamento. L'HRV (variabilità della frequenza cardiaca) è un indicatore oggettivo di recupero del sistema nervoso autonomo. La qualità del sonno, la RPE (percezione dello sforzo), il punteggio di fatica e di prontezza completano il monitoraggio del carico interno.",
  },
  strongfirst: {
    intro: "Il protocollo StrongFirst valuta la forza e la tecnica con il kettlebell secondo gli standard di certificazione SFG1 e SFG2. Vengono tracciati anche i protocolli di allenamento Simple & Sinister (S&S), Enter the Kettlebell (ETK) e Program Minimum (PM), con i carichi utilizzati e il volume di lavoro.",
  },
}
