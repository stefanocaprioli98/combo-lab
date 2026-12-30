# Registro degli aggiornamenti

Tutte le modifiche a Combo Lab, dalla più recente alla più vecchia.
Ogni versione corrisponde a una pubblicazione dell'app (il numero è la versione della cache offline in `sw.js`).

---

## 30 dicembre 2026

### v144 — Sleeve per i deck
- Ogni deck Yu-Gi-Oh! può avere la sua **sleeve**: 16 disegni, più il retro classico.
- Si sceglie dal menu del deck (⋮) o da Duella, toccando il riquadro del deck: vale per il tuo e per quello dell'avversario.
- Tasto **✨ Holo** nella scelta della sleeve: un riflesso arcobaleno scorre sulle carte. Si attiva deck per deck e si vede anche in duello (fermo con la grafica Bassa).
- Nel duello la sleeve si vede su Deck, Extra Deck, carte coperte, mano dell'avversario, pescata e animazioni. Una carta coperta che cambia controllo tiene la sleeve del proprietario.
- La scelta è salvata nel deck: segue account, backup, duplicati e replay. "Prepara per giocare offline" scarica anche le sleeve usate.

## 29 dicembre 2026

### v143 — Amici
- Nuova scheda **Amici** nella home: mostra solo l'elenco degli amici, con ON o OFF. Prima chi è ON.
- L'ingranaggio della scheda contiene tutto il resto: il tuo codice, "Invita un amico" (link da mandare in chat), aggiungi con il codice, il tuo nome, le richieste e la rimozione degli amici. Un numero rosso segnala le richieste da accettare.
- **Status nascosto**: gli amici ti vedono sempre OFF. Vale su tutti i tuoi dispositivi.
- Lo status si vede solo dopo che la richiesta è stata accettata; l'email non viene mai mostrata.
- Serve un account. Le regole di sicurezza sono in `firestore.rules` e vanno pubblicate nella console Firebase.
- `firestore.rules` è il file completo del progetto Firebase: contiene anche le regole di Magic Lab 3D, che usa lo stesso progetto.
- Se il primo ON di un amico appena accettato va perso, l'app ricontrolla dopo 2 secondi.

## 15 dicembre 2026

### v142 — Duella: tutto il tavolo nello schermo del telefono
- Il campo si adatta all'altezza dello schermo: mano, Life Points e fasi si vedono senza scorrere, anche sui telefoni piccoli.
- Lo stato del turno è più corto e leggibile ("Turno 2" e sotto "Tocca a te" o "Avversario", prima andava su 4 righe): la fase si legge nella barra delle fasi.
- I tuoi Life Points sono sulla stessa riga della barra delle fasi.
- Tolto lo spazio vuoto sopra il campo in prospettiva.
- Corretto un errore che rendeva le righe del campo alte quasi il doppio del necessario (le zone vuote prendevano lo spazio dei messaggi "Nessuna combo ancora").
- "Riprendi la scelta" è nella barra sotto la mano e non copre più le carte.

### v141 — Duella: bersaglio nella catena, segni sotto le finestre di scelta
- Il mirino "BERSAGLIO", la freccia e il mirino dell'attacco e i numeri della catena non coprono più la finestra "Vuoi attivare qualcosa…": restano sul campo, sotto la finestra. Con "Guarda il campo" si vedono di nuovo in primo piano.
- Nella riga della catena c'è anche il bersaglio dell'effetto (per esempio "→ Bersaglio: carta coperta tua"), così si sa cosa viene preso di mira anche quando la carta è nascosta dalla finestra. Le carte coperte o in mano dell'avversario restano nascoste.

### v140 — Nuovo nome: Duelist Lab
- L'app si chiama **Duelist Lab**: titolo nella home, scheda del browser, nome dell'app installata, scheda Ruling e file .ydk esportati. Ora fa molto più delle combo (deck, ruling, duelli), quindi il nome è più ampio.
- Le combo, i deck e le impostazioni salvati restano dove sono: i nomi interni dei dati non cambiano. Anche l'indirizzo del sito resta lo stesso.

### v139 — Versione nella home
- Accanto al titolo "Combo Lab" compare la versione pubblicata (per esempio "v139 · 1a2b3c4", con il numero in verde): il numero viene dal sito a ogni apertura, il codice è l'ultimo commit di `main` su GitHub. Così dopo un aggiornamento si vede subito se il sito è nuovo.

### v138 — Ruling: mano rivelata e carte da rivelare
- Nuova voce nella scheda Ruling: con la mano rivelata (Mind Scan, The Eye of Truth) non si possono attivare gli effetti che rivelano una carta dalla mano, come quelli dei nuovi Raviel, Uria e Hamon. Fonte: FAQ Konami 20844.

### v137 — Red Dragon Archfiend e i mostri FLIP
Solo nei duelli Edison:
- **Red Dragon Archfiend** distrugge i mostri in Difesa prima che si attivino i FLIP, in una catena sua: un mostro evocato dal FLIP
  (Super-Nimble Mega Hamster, Gravekeeper's Spy) resta sul Terreno. Prima erano nella stessa catena.
- **Marshmallon** infligge i 1000 danni nello stesso momento di Red Dragon Archfiend e Airknight Parshath, quindi vanno in catena insieme.
- **D.D. Warrior Lady, D.D. Warrior e D.D. Assailant** non si attivano se Red Dragon Archfiend li ha già distrutti.
- I replay salvati prima si rivedono con le regole di allora.

### v136 — Due Soul Exchange nello stesso turno
- **Correzione di un errore della v135**: in Edison, con due Soul Exchange si possono di nuovo offrire insieme i due mostri avversari
  per un mostro di Livello 7 o più. Resta libera la scelta tra i propri mostri e quelli avversari.

### v135 — Carte Edison controllate una per una
Le 116 carte di cinque deck Edison confrontate con i testi e i ruling del 2010. Corrette, solo nei duelli Edison:
- **Soul Exchange**: puoi offrire il mostro avversario ma non sei obbligato; vale anche se il mostro viene coperto.
- **Swap Frog**: ogni copia può riprendere un mostro in mano nello stesso turno (l'evocazione in più resta una sola).
- **Armory Arm**: danno pari all'ATK che il mostro aveva sul Terreno, anche se lascia il Cimitero (la combo con Colossal Fighter ora funziona).
- **Caius**: nessun danno se bandisce Battle Fader o Plaguespreader Zombie evocati dal loro effetto. **Thestalos**: nessun danno se la carta non va nel Cimitero.
- **Ancient Fairy Dragon**: effetti una volta per turno per copia, e può cercare una Magia Terreno con lo stesso nome.
- **Mind Crush**: se la carta dichiarata non c'è, l'avversario mostra la mano. **My Body as a Shield**: non si usa nel Damage Step.
- **Mostri Union** (Machina Gearframe): uno solo per mostro, si staccano in Attacco, non salvano il mostro se un effetto distrugge tutti e due insieme.
- **Guida Ruling**: Dark End e Light End Dragon erano segnati come non riprodotti, ma funzionano già come nel 2010; aggiunti Red Dragon Archfiend
  tra i punti incerti e un limite di Soul Exchange.
- I replay salvati prima di questa versione si rivedono con le regole di allora.

### v134 — Priorità dopo le tue evocazioni e zone bloccate visibili
- **Catene su Auto**: dopo una tua evocazione, se puoi attivare qualcosa, il gioco te lo chiede prima di far rispondere l'avversario
  (prima passava la priorità da solo). Con "Mai" non chiede.
- **Zone bloccate**: una zona vuota che non si può usare ha un lucchetto; toccandola si legge il motivo. In Edison si vede quindi la zona
  Magie/Trappole occupata da un Mostro Trappola.
- **Guida Ruling, voce SEGOC corretta**: in Edison l'ordine dei propri effetti si sceglie solo se si sono innescati nello stesso momento.

### v133 — Ruling controllati sulle fonti, regole Edison molto più fedeli
Regole Edison confrontate con il regolamento Konami 7.0 (2010), i ruling ufficiali 2009-2010 e i siti edisonformat.com ed edisonformat.net.
- **Damage Step Edison a 7 tempi veri**: gli effetti che scattano con il danno (tempo 5) e i FLIP (tempo 6) ora fanno due catene separate;
  dal tempo 4 in poi una sola catena per tempo.
- **Effetti innescati da qualsiasi posto**: se Ehren rimette nel Deck Ryko coperto, il FLIP di Ryko si attiva dal Deck al tempo 6. Nel moderno no.
- **Altre regole Edison**: priorità Ignizione anche dal Cimitero, ordine in catena di chi si innesca prima (Sangan poi Caius), niente costi che portano
  a 0 LP, scarto di fine turno, effetti obbligatori di fase che si riattivano se negati, cambio di posizione di un mostro appena rubato, 0 ATK contro 0 ATK.
- **Correzione di un errore della v132**: Honest e Kalut in Edison si usano ai tempi 1, 3 e 4, non solo al 4.
- **Testi originali automatici in Edison** per 11 carte (Sangan, Ryko, Brionac, Brain Control…). Nel deck si può sempre scegliere il testo di oggi.
- **Duella Enhanced** mostra il **replay dell'attacco** e le battaglie interrotte prima del calcolo dei danni.
- **🎭 Decido io per l'avversario** (Modalità Sperimentale): nel tuo turno scegli tu le risposte dell'avversario, per provare replay e catene particolari.
- **Scheda Ruling riscritta**: solo le differenze complicate tra Edison e moderno, con fonti (ufficiali o community), punti incerti e limiti noti.
- I replay salvati prima di questa versione si rivedono con le regole di allora.

### v132 — Duella Enhanced, nuova Modalità Sperimentale, priorità in Edison
- **⚔️ Duella Enhanced** (interruttore ON/OFF nella Modalità Sperimentale): la Battle Phase si ferma a ogni passo, dallo Start Step
  ai tempi del Damage Step (7 in Edison, 5 nel moderno). A ogni passo si vede cosa succede, cosa si può attivare e i due mostri
  che combattono; se hai carte attivabili si apre la scelta. I passi sono quelli annunciati dal motore, non una simulazione.
- **Modalità Sperimentale rifatta**: si vede tutto il campo, tuo e dell'avversario, e si tocca la zona da riempire.
  Nuova zona **Carte bandite** (scoperte o coperte), ricerca di qualsiasi carta in alto e senza limiti di formato,
  ✕ su ogni carta per toglierla, **Svuota tutto** con possibilità di ripristinare.
- **Edison, priorità degli effetti Ignizione**: ora attiva. Dopo una tua evocazione puoi usare subito l'effetto Ignizione, prima
  della risposta dell'avversario. Prima era disattivata per errore.
- **Edison, Honest e Kalut** si attivano durante il calcolo dei danni, come nel 2010.
- **Guida Ruling corretta**: priorità, tempi del Damage Step, limiti per turno e restrizioni quando viene negata l'attivazione;
  aggiunte le fonti.
- Rivincita e replay di una Modalità Sperimentale ricordano i mostri del Cimitero "non evocati correttamente".
- I replay salvati prima di questa versione si rivedono con le regole di allora.

## 14 dicembre 2026

### v131 — Duella più pulita: grafica nelle Impostazioni, regole nella scheda Ruling
- Le opzioni grafiche del duello (Campo di battaglia, sfondo con la Magia Terreno, Qualità grafica, Vista 3D o piatta)
  ora stanno nelle **Impostazioni** (ingranaggio in alto a destra), nella sezione "⚔️ Duello: grafica e campo".
- Tolto dalla scheda Duella il riquadro delle regole: le regole sono nella scheda **Ruling**.
- La scheda Duella mostra solo i deck e le opzioni di gioco.

### v130 — Duella: grafica e campo dietro l'ingranaggio
- Nella scheda **Duella** le opzioni grafiche (Campo di battaglia, sfondo che cambia con la Magia Terreno, Qualità grafica,
  Vista 3D o piatta) sono ora in un pannello a parte: si apre col pulsante **⚙️ Grafica e campo**, che mostra anche un
  riepilogo delle scelte (per esempio "Campo Vulcano · grafica Alta · vista 3D").
- Le scelte vengono salvate subito. Nella schermata restano solo le opzioni di gioco: CPU, velocità, chi inizia, modalità,
  pescata e catene.

### v129 — Scheda "Ruling" e carte fuori dal deck nella Modalità Sperimentale
- Nuova scheda **Ruling** nella schermata principale (Combo · Deck · Ruling · Duella), divisa in **Edison** e **Moderno**:
  - **Edison**: riepilogo delle differenze, ogni differenza con un esempio (primo turno, Magie Terreno, Mostri Trappola,
    Extra Deck, testi, errata), esempi con i tuoi deck Edison, regole di base che confondono.
  - **Moderno**: regole tipiche (limiti per turno, "Quando" e "Se", negazioni, restrizioni, hand trap), esempi con i tuoi
    deck moderni, regole di base che confondono, e il riepilogo delle differenze con Edison.
  - Si ricorda l'ultima parte aperta. Il pulsante nella scheda Duella apre direttamente la parte del formato del tuo deck;
    quello nelle Impostazioni porta alla scheda.
- **Modalità Sperimentale: carte fuori dal deck.** In fondo alla schermata c'è una ricerca: trovi qualsiasi carta e,
  toccandola, la metti dove stai lavorando (mano, campo o Cimitero, tuo o dell'avversario). Così provi una carta senza
  doverla aggiungere e togliere dal deck. Le carte aggiunte restano nell'elenco (con l'etichetta "fuori deck") per le
  prossime prove con la stessa coppia di deck, e nel duello entrano solo le copie che usi.

### v128 — Guida alle regole: esempi moderni di "Quando" e tempismo
- Due nuovi esempi nel moderno, con le carte dei tuoi deck:
  - **Elder Entity Norden** ("Quando viene Evocata Specialmente: puoi…") perde il tempismo se viene evocato a metà di una
    catena, per esempio con Call of the Haunted in risposta a un effetto avversario; a catena vuota invece funziona.
  - **Sage with Eyes of Blue** di solito funziona (l'Evocazione Normale è l'ultima cosa successa); **Blue-Eyes White Dragon,
    the White Phantom Beast** perde il tempismo se viene aggiunto da un effetto che dopo fa ancora qualcosa, o in un anello
    che non è l'ultimo a risolvere.

### v127 — Guida alle regole: zoom sulle carte degli esempi
- Le miniature delle carte negli esempi ora si **ingrandiscono**: da PC passando sopra col mouse compare l'anteprima grande
  con il testo; da telefono **tieni premuto** (o tocca) la miniatura e si apre la carta con immagine grande, effetto e
  limite in banlist. Così ripassi l'effetto mentre leggi l'esempio.
- Le carte dei tuoi deck usano il testo già salvato (nella tua lingua, anche offline); le altre vengono scaricate dal
  database delle carte.

### v126 — Guida alle regole: il moderno
- In cima alla guida due pulsanti per saltare a **Differenze ed Edison** o al **Moderno**.
- Nuova parte **"Il moderno: regole tipiche"**: i tre tipi di limite per turno (per nome, per copia, "solo 1 per turno"),
  "Quando" e "Se" e il tempismo, negare l'attivazione o l'effetto, le restrizioni "il turno in cui attivi…" che valgono
  anche se la carta viene negata, hand trap ed Effetti Rapidi, le carte a cui non si può rispondere.
- **Esempi con i tuoi deck moderni** (compaiono quelli con carte dei tuoi deck, e in quali deck le hai): Ash Blossom su Pot
  of Prosperity, Called by the Grave contro Ash, Super Polymerization, Effect Veiler, Infinite Impermanence, Ghost Ogre,
  Droll & Lock Bird, Mulcharmy, Triple Tactics Talent, Maiden of White, Dominus, Nibiru, Dimension Shifter, Evenly Matched,
  Link ed Extra Monster Zone.

## 13 dicembre 2026

### v125 — Guida alle regole: esempi con i tuoi deck Edison
- Nuova sezione **"Esempi con i tuoi deck Edison"**: compaiono le situazioni con carte che hai nei tuoi deck Edison, con
  scritto in quali deck le hai. Per esempio: Starlight Road contro Heavy Storm, Dust Tornado in risposta, Dimensional Prison
  che risolve anche se distrutta, i costi di Solemn Judgment e Phoenix Wing Wind Blast, Allure of Darkness, Dark Armed Dragon
  e Relinquished "evocati correttamente", Sangan e Goblin Zombie che non perdono il tempismo, il Damage Step con Book of
  Moon, Torrential Tribute con più effetti insieme, Caius che bandisce anche sé stesso.
- Nuova differenza **"Errata: il testo originale delle carte"**: in Edison Brionac non ha limite per turno, Sangan non ha
  limiti, Brain Control prende anche i Synchro.

### v124 — Guida alle regole: Edison e moderne
- Nuova **guida** che spiega le regole dei due formati, con esempi di carte. Si apre dal riquadro "Regole" nella scheda
  **Duella** e dalle **Impostazioni**.
- **In breve**: tabella Edison / Moderno (primo turno, Magie Terreno, zone, Extra Deck, Mostri Trappola, tipi di
  mostri, testi delle carte).
- **Le differenze con esempi**: si pesca al primo turno; una sola Magia Terreno (Yami contro Necrovalley); i Mostri
  Trappola che occupano due zone (Embodiment of Apophis); Extra Monster Zone e dove va un Synchro (Brionac); testi
  vecchi e PSCT.
- **Regole uguali che confondono**: catena (Mirror Force contro MST), costo ed effetto (Lightning Vortex), evocato
  correttamente (Dark Armed Dragon e Monster Reborn), perdere il tempismo (Sangan), Damage Step (Rush Recklessly), SEGOC.
- Le differenze sono quelle che il motore applica davvero nei due formati.

### v123 — Modalità Sperimentale: mostri "evocati correttamente"
- Prima le carte messe direttamente sul campo o nel Cimitero contavano come **non evocate correttamente**: un Synchro,
  Fusion, Xyz, Link, Rituale (o un mostro che "non può essere Evocato Normalmente") distrutto o messo nel Cimitero non si
  poteva rianimare, ad esempio con Monster Reborn, e gli effetti "se questa carta è stata Synchro Evocata" non valevano.
- Ora di base contano come **evocati correttamente**: si possono rianimare e sul campo risultano Synchro/Fusion/Xyz/Link/
  Rituale Evocati.
- Nelle sezioni **Mostri** e **Cimitero** compare il riquadro **"Evocati correttamente?"** con questi mostri: tocca
  quello che vuoi per passare a **No** (ad esempio un Rituale scartato dalla mano). Sulla carta compare "non evocato".
- I mostri dell'Extra Deck si possono mettere coperti: in un duello vero succede, ad esempio con Libro della Luna.

### v122 — Modalità Sperimentale: mostri coperti più facili
- Nella sezione **Mostri** ci sono tre pulsanti chiari: **Attacco / Difesa / Coperto**. Scegli la posizione e poi tocca
  il mostro: viene messo sul campo così (il mostro coperto è in difesa coperta, di lato).
- Per cambiare la posizione di un mostro già messo: toccalo (si evidenzia) e poi tocca la posizione.
- Stessa cosa per **Magie/Trappole**: Automatica (Trappole e Magie normali coperte, Continue ed Equipaggiamento
  scoperte), Scoperta o Coperta.

## 12 dicembre 2026

### v121 — Nuovo colpo finale "Fendente", freccia d'attacco, attacchi più 3D
- **Colpo finale** (l'attacco che porta i LP a 0) rifatto da zero, al posto delle due sfere che si rincorrevano:
  1. **carica**: il campo si scurisce, bande nere al cinema, il mostro si solleva con un'aura dorata sul tavolo e
     l'energia viene risucchiata a spirale verso di lui; un lampo a stella quando è pronto;
  2. **scatto** e poi **il tempo si ferma**: il mostro resta sospeso davanti al bersaglio, polvere di luce che galleggia,
     suono che si allunga;
  3. **fendente**: una lama di luce attraversa tutto lo schermo in diagonale, con scintille lungo il taglio e un sibilo;
  4. un attimo di silenzio, poi **esplosione** lungo il taglio: lampo, onde d'urto, tempesta di scintille, telecamera che
     dà un colpo in avanti, e i LP che crollano a 0. In tutto circa 4,5 secondi.
- **Freccia d'attacco**: la linea che indica il bersaglio ora è una **freccia dritta luminosa** con energia che scorre
  verso la punta, e un **mirino** che si stringe e ruota sul mostro attaccato (dorata nel colpo finale).
- **Attacchi normali più 3D e particellari**: quando il mostro si alza compare la sua **ombra sul tavolo** con un po' di
  polvere; durante lo scatto lascia una **scia di scintille**; all'impatto scintille che proseguono nella direzione del
  colpo, un anello sul tavolo e schegge che cadono.
- Più fluido del colpo finale di prima: tolto il filtro grigio animato su tutto il campo (misurato: nessun blocco).

### v120 — ATK totale sempre visibile
- Il riquadro **⚔ ATK totale** dei tuoi mostri in Attacco ora si vede in **qualsiasi fase** (anche nel turno
  dell'avversario), non solo in Battle Phase. Fuori dalla Battle Phase ha uno stile tranquillo (dorato), in Battle Phase
  torna rosso.
- Durante la Battle Phase dell'avversario, al suo posto si vede l'ATK totale dell'avversario (è lui che attacca).
- "LETALE" compare solo quando quel giocatore può davvero attaccare in quel turno (mai nel primo turno del duello).

### v119 — Scena dei mostri importanti nitida su PC
- Su schermi grandi (es. 2K) l'illustrazione nella scena del mostro importante era sfocata: le illustrazioni esistono
  al massimo a 624×624 pixel e venivano stirate su tutta la larghezza dello schermo (fino a 5 volte).
- Ora sugli schermi larghi l'illustrazione è mostrata **nitida al centro**, vicina alla sua misura reale, con i bordi che
  sfumano; ai lati c'è la stessa immagine volutamente sfocata e scurita, come fanno i videogiochi. Sul telefono non
  cambia niente.

### v118 — Tolto il Regno delle Ombre
- Rimosso il Regno delle Ombre dei duelli Edison (ingresso, nebbia, occhi, carte possedute, mani d'ombra, suono e
  particelle). Le Magie Terreno tornano a cambiare lo sfondo anche nei duelli Edison lunghi.

### v117 — Particelle WebGL (grafica, fase 3)
- Nuovo livello di **particelle calcolate dalla GPU** (WebGL, scritto da zero: nessuna libreria in più, ~8 KB).
  Le particelle nascono con posizione, velocità, colore e durata e poi è la scheda grafica a muoverle: il telefono non
  fa calcoli per ogni particella, e quando non ce ne sono il disegno si ferma del tutto.
- Dove si vedono:
  - **evocazioni**: scintille del colore del tipo che schizzano sul piano del tavolo e braci che salgono (molte di più
    nello schianto dei mostri importanti);
  - **scena dei mostri importanti**: tempesta di braci dal basso;
  - **attacchi**: esplosione di scintille all'impatto (enorme e viola/rosa nel colpo finale);
  - **carte distrutte**: braci arancioni che salgono (azzurre se bandite);
  - **Magie e Trappole attivate**: luci verdi o viola che salgono a spirale;
  - **negazione**: schegge di ghiaccio quando la carta si congela;
  - **Regno delle Ombre**: particelle viola risucchiate a spirale verso il centro;
  - **danni e recuperi di LP**: scintille rosse o verdi attorno ai Life Points.
- Grafica Alta: tutte le particelle; Media: la metà; Bassa (o movimento ridotto): nessuna. Senza WebGL restano gli
  effetti di prima.
- WebGL si prepara durante il caricamento del duello, non alla prima esplosione. Misurato con processore rallentato 4
  volte: stessa fluidità della versione precedente.

### v116 — Evocazioni, boss e attacchi cinematografici (grafica, fase 2)
- **Evocazioni**: il mostro cade dall'alto sulla sua zona, con l'ombra sul tavolo che si stringe man mano che scende;
  all'impatto si schiaccia un attimo e rimbalza, parte un'onda d'urto a due anelli del colore del tipo (Synchro bianco,
  Xyz viola, Link azzurro, Fusione magenta, Rituale blu, Pendulum verde, gli altri oro), schizza polvere sul tavolo e il
  campo sobbalza con un tonfo. Con grafica Media e Alta (con Alta in più c'è l'effetto del tipo di evocazione).
  Non c'è più il doppio movimento "vola dalla mano e poi appare": la carta arriva cadendo.
- **Mostri importanti** (grafica Alta: Extra Deck, Rituali e mostri con ATK 2800 o più): scena a tutto schermo al posto
  della vecchia striscia. Lo schermo si scurisce, raggi di luce ruotano, una banda diagonale si apre con l'illustrazione
  che scorre in profondità, linee di velocità e un riflesso, braci che salgono, il tipo di evocazione e il nome che arriva
  lettera per lettera, ATK/DEF. Poi la banda si chiude con un lampo e la carta si **schianta** sul tavolo: onda d'urto
  grande, crepe di luce, scossa del campo, la visuale che sobbalza, colpo profondo.
- **Attacchi con la telecamera**: durante lo scatto la visuale si avvicina allo scontro, all'impatto dà un colpo in avanti
  e poi torna indietro (più forte nel colpo finale).
- **Carte dalla mano**: quando posizioni una carta, si inclina in volo come se la lanciassi sul tavolo.
- Nuovi suoni: tonfo dell'evocazione, schianto del mostro importante, energia che sale nella scena.
- Fluido: solo animazioni di posizione/scala/trasparenza; misurato con processore rallentato 4 volte, stessa fluidità
  della versione precedente.

### v115 — Campo 3D (grafica, fase 1)
- Nuova opzione **Vista del campo** nella schermata Duella: **🧊 3D** (predefinita) o **Piatta**.
- In 3D il tavolo è inclinato in prospettiva (16°, prima era 11° e solo con grafica Media/Alta): le carte avversarie sono
  più lontane, le tue più vicine, e la tua fila resta della sua misura così niente esce dallo schermo.
- Le carte in campo e in mano hanno **spessore** (bordo inferiore a strati) e un'**ombra** proiettata sul tavolo.
- "Piatta" toglie del tutto l'inclinazione.
- Nessun costo per l'iPhone: è un'inclinazione fissa, nessuna animazione continua in più (misurato: stessa fluidità).
- Corretto: dopo lo zoom dell'attacco letale il perno del campo restava spostato.

### v114 — "Conferma" sempre visibile quando scegli i bersagli
- Corretto: sul telefono, scegliendo più bersagli sul campo (es. Brionac, Drago della Barriera di Ghiaccio: scarti 3 carte e
  scegli 3 bersagli) il pulsante **Conferma** finiva sotto la mano, fuori dallo schermo, e il duello sembrava bloccato.
  Ora mentre scegli bersagli o zone la barra con Conferma/Lista/Annulla resta fissa in basso, sempre visibile.

### v113 — Regno delle Ombre (Edison)
- Nei duelli **Edison**, una volta per duello e a inizio di un turno casuale tra il 3° e il 6°, si entra nel
  **Regno delle Ombre** e ci si resta fino alla fine del duello.
- **Ingresso**: un vuoto nero si apre al centro del campo e lo inghiotte, anelli viola, il campo trema, lampo viola
  con un rombo sordo e un lamento lontano.
- **Atmosfera**: sfondo blu/viola/nero, nebbia che scorre lenta, bordi dello schermo che si chiudono nel buio, occhi
  (a volte rossi) che si aprono ai lati del campo, sbattono le palpebre e ti guardano.
- **Carte possedute**: le carte in campo hanno un alone d'ombra; un mostro mandato al Cimitero dal campo viene
  afferrato e trascinato giù da **mani d'ombra**.
- Nel Regno delle Ombre le **Magie Terreno non cambiano lo sfondo** del campo (gli effetti funzionano normalmente).
- Leggero sull'iPhone: solo animazioni di posizione e trasparenza; con grafica Bassa niente nebbia, occhi e mani.
  Replay e Annulla rientrano nel Regno nello stesso turno.

### v112 — CPU Difficile: piano del turno intero
- La CPU Difficile non sceglie più una mossa alla volta: nel Worker prova **sequenze di mosse** (ricerca a fascio:
  tiene le 3 strade migliori, le allunga di una mossa alla volta, fino a 5 mosse o circa 3 secondi) e gioca la migliore
  come **piano del turno**, mossa dopo mossa senza ripensarci. Ripianifica solo se rispondi con qualcosa o se il piano
  finisce.
- Nelle prove trova campi finali migliori della strategia Normale (es. Kashtira da 4925 a 8775 punti, Tearlaments da
  8930 a 12675 con Rulkallos in campo) e trova da sola il colpo vincente.
- **Campo finale valutato da giocatore**: contano di più i mostri che negano o interrompono nel tuo turno, le carte
  coperte, gli hand trap tenuti in mano e le carte nel Cimitero con effetti.
- Un piano richiede di solito da 0,1 a 1,5 secondi (intanto vedi "La CPU sta pensando"); al massimo 6 piani per turno.
- Corretto: la CPU Difficile poteva attivare Maxx "C" o Ash nel proprio turno.

### v111 — Duella: la negazione congela la carta negata
- Nuova animazione della negazione: **la carta negata si congela**. Il ghiaccio sale dal basso e la copre, brina e
  cristalli crescono dai bordi, il ghiaccio si incrina con un piccolo scossone, passa un riflesso e poi si scioglie.
- Dura circa **1,5 secondi** (prima 2) e compare **solo sulla carta negata**. Se la carta negata non è sul campo
  (es. un hand trap dalla mano), ne compare una copia nella metà campo di chi l'ha attivata.
- Suono di ghiaccio che si forma e si incrina al posto delle catene.
- Fluida su iPhone: si animano solo trasformazioni e opacità; con grafica Bassa niente cristalli né fiocchi.
- Nei replay segue la velocità scelta (0,5x–2x).

### v110 — Duella: replay delle ultime 20 partite
- Ogni partita viene salvata da sola come **replay**, anche se la interrompi (fino al punto in cui sei arrivato).
  Si tengono le ultime 20.
- **Dove trovarli**: nella schermata Duella, "🎬 Replay delle ultime partite"; a fine duello c'è anche "🎬 Rivedi".
- **Durante la visione**: pausa/play, ⏭ una mossa avanti (in pausa) e velocità **0,5x · 1x · 1,5x · 2x**. La velocità
  vale per tutto: animazioni, fasce delle fasi, pause tra le mosse. Resta quella scelta l'ultima volta.
- Un replay pesa pochi KB (circa 3-5 KB a partita): si salvano solo il mazzo mescolato e le scelte fatte, e la partita
  viene rigiocata dal motore. Prove fatte: la partita rivista è identica all'originale, mossa per mossa.
- Limite: se in futuro cambia lo script di una carta usata nella partita, un replay vecchio potrebbe andare diversamente
  da quel punto.

## 7 dicembre 2026

### v109 — CPU: risposte più intelligenti e staple usate come al tavolo
- **CPU Difficile, risposte simulate**: quando attivi qualcosa e la CPU ha un hand trap o un negate, prova (nel
  Worker, senza bloccare il gioco) sia "lascio risolvere" sia ogni interruzione possibile, e lascia giocare il resto
  del turno a entrambi. Interrompe solo se conviene davvero: ferma lo starter di una combo, ma non spreca Ash su una
  ricerca da poco.
- **Staple riconosciute**: Ash Blossom, Maxx "C", Mulcharmy Purulia e Fuwalos, Effect Veiler, Infinite Impermanence,
  Ghost Ogre, Ghost Belle, Ghost Mourner, D.D. Crow, Called by the Grave, PSY-Framegear Gamma, Crossout Designator,
  Forbidden Droplet, Nibiru e Droll & Lock Bird hanno regole scritte a mano, invece di essere indovinate dal testo.
- **Maxx "C" e Mulcharmy**: in risposta alla tua prima giocata in Main Phase, non più a vuoto in Standby Phase; se c'è
  una giocata importante da fermare, prima l'interruzione.
- **Nibiru e Droll**: usati appena il motore li rende attivabili nel tuo turno.
- **CPU Normale**: gli starter all'inizio del tuo turno (chi cerca o evoca dal Deck) contano di più come bersaglio
  degli hand trap.

### v108 — Duella: niente sfarfallio del campo, inizio turno con calma, sfondo della Magia Terreno al momento giusto
- **Campo che spariva per qualche frame**: a ogni aggiornamento il campo veniva ricostruito da zero e le immagini delle
  carte erano a caricamento "pigro", quindi per un attimo restavano vuote. Ora si aggiorna solo ciò che cambia: le carte
  rimaste uguali (e le loro immagini) restano al loro posto.
- **La CPU rispetta le fasi**: non gioca finché non sono finite le fasce Turno › Draw › Standby › Main Phase 1 e le
  animazioni in corso. Il campo resta com'è durante la Draw e la Standby Phase; le sue mosse arrivano dopo.
- **Sfondo della Magia Terreno**: compare quando la carta si è risolta e dopo la sua animazione, non più appena viene
  attivata.

### v107 — CPU più "moderna", contorno giallo corretto, testo della catena leggibile da telefono
- **CPU**: gli hand trap (Ash Blossom, Maxx "C", Effect Veiler…) restano in mano per il tuo turno: non li evoca, non
  li copre e non li attiva nel proprio turno.
- **CPU**: niente più mostri coperti in Main Phase 1. Se ha qualcosa da coprire passa per la Battle Phase e copre in
  Main Phase 2; Magie e Trappole si coprono a fine turno. Si copre solo un mostro Scoperta o un buon muro (DIF 1500+).
- **CPU**: un mostro senza effetti all'evocazione non viene messo in Attacco se non batte nulla.
- **Contorno giallo**: compare solo se la carta può davvero fare qualcosa (attivare un effetto, evocare, attaccare).
  Prima bastava poter cambiare posizione, così una carta che aveva già usato il suo effetto sembrava ancora attivabile.
  La carta resta comunque toccabile per vedere le altre azioni.
- **Testo durante la catena**: nella finestra di risposta e nella carta ingrandita il testo è più piccolo da telefono e
  va sempre a capo, senza dover scorrere di lato.

### v106 — Duella: negazione sulla carta che nega, fasi dell'avversario rispettate con calma
- L'animazione della negazione (cerchio, catene e sigillo) ora parte **sulla carta che nega** (es. la tua Solemn
  Judgment nella sua zona), non su quella negata. Se la carta che nega non è sul campo (es. un hand trap dalla mano)
  la sua copia compare nella metà campo di chi l'ha usata.
- La barra in alto ("Turno N · fase") e le pastiglie DP › SP › M1 › BP › M2 › EP ora **seguono le fasce delle fasi**:
  prima saltavano subito alla fase in cui il motore era già arrivato (es. "Main Phase 1" mentre passava ancora la
  fascia della Draw Phase), e sembrava che l'avversario giocasse in Draw o Standby Phase.
- Le fasce delle fasi dell'avversario restano un po' di più (1,15 secondi invece di 0,8): ogni fase si vede con calma
  prima che inizi a giocare.

### v105 — Duella: l'effetto che si sta attivando è evidenziato in arancione
- Durante una catena, toccando la carta attivata (anche mentre decidi se rispondere) il suo testo si apre con la
  **parte che si sta attivando evidenziata in arancione** e, sopra, "⚡ Si sta attivando: …" con il nome dell'effetto.
  Utile per gli effetti lunghi: si vede subito se sta cercando, evocando, bandendo dal tuo Cimitero…
- Nella finestra "Vuoi attivare qualcosa in catena?" in alto ci sono le carte già in catena (numero, carta, chi l'ha
  attivata e quale effetto): toccandone una si legge il testo con la parte evidenziata.
- Come si trova la parte giusta: il motore dice quale effetto della carta è stato attivato; il testo viene diviso nei
  suoi effetti (le frasi "condizione: azione", oppure i numeri (1), (2)…) e si sceglie quello corrispondente, aiutandosi
  con le parole chiave dell'effetto. Per le Magie e Trappole la prima parte è l'attivazione della carta.
- Con una carta ingrandita o una finestra grande aperta, i numeri della catena e i mirini non finiscono più sopra.

### v104 — Duella: prestazioni, fase 4 (niente animazioni quando il campo non si vede)
- Quando il campo è coperto (finestra di scelta grande come Cimitero, Extra Deck o carte dal Deck, carta ingrandita,
  effetto letto con il tocco lungo), quando passi a un'altra scheda dell'app o l'app va in background, lo sfondo
  animato si ferma e le animazioni continue del tavolo (bagliori, particelle, riflessi) vanno in pausa: riprendono da
  dove erano appena il campo torna visibile.
- In prova, con il campo coperto il lavoro del processore scende di circa 7 volte; batteria e calore ringraziano.

### v103 — Duella: prestazioni, fase 2 (la CPU Difficile pensa su una corsia separata)
- La CPU Difficile, prima di ogni scelta, gioca dei "duelli ombra" per provare le alternative: prima lo faceva sulla
  stessa corsia dell'interfaccia e ogni prova bloccava lo schermo per un attimo (scatti mentre pensava). Ora le prove
  girano in un **Web Worker** separato con il suo motore, gli stessi database e gli stessi effetti delle carte:
  animazioni e tocchi restano fluidi mentre la CPU pensa.
- In prova (processore rallentato 4 volte) durante un turno della CPU Difficile i blocchi dello schermo sono scesi da
  34 (4,6 secondi in tutto) a 6 (0,4 secondi).
- Il Worker funziona anche offline; se per qualche motivo non parte, la CPU pensa come prima sulla pagina.
- Misurato anche il livello Normale: già senza blocchi, il motore lavora pochissimo.

### v102 — Duella: prestazioni, fase 1 (grafica più leggera, stesso aspetto)
- Gli sfondi animati dei campi (e delle Magie Terreno) si ridisegnano 30 volte al secondo invece che a ogni
  fotogramma, a risoluzione un po' più bassa (sono sfondi morbidi) e senza ricalcolare la posizione del tavolo
  a ogni fotogramma.
- La barra in alto del duello non è più sfocata (la sfocatura veniva ricalcolata di continuo sopra lo sfondo animato):
  ora è scura semitrasparente.
- Bagliori delle carte giocabili, bersagli, zone, fasi, mazzo da cui pescare e tasto pausa: il bagliore è fisso e
  a "respirare" è un livello di luce che cambia solo trasparenza, lavoro che fa la scheda video.
- Luce che corre attorno all'Extra Deck rifatta con una rotazione (prima ridisegnava il bordo a ogni fotogramma con
  due ombre luminose).
- Riflesso del vetro, numeri della catena, attacco in attesa e particelle d'ambiente alleggeriti allo stesso modo.
- In prova, a campo fermo, il lavoro del processore è sceso di circa un terzo.

### v101 — Duella: nuova animazione della negazione (catene e sigillo)
- Quando un effetto viene annullato, sulla carta sul campo si apre un **cerchio magico**, due **catene** la
  incrociano e un **sigillo con la serratura** si stampa al centro con un'onda d'urto; la carta si spegne (grigia)
  e dopo circa 2 secondi le catene si spezzano in frammenti. Tutto avviene sul campo, senza scritte.
- Se la carta negata non è sul campo (es. un hand trap attivato dalla mano) la sua copia compare nella metà del
  campo di chi l'ha attivata e viene sigillata lì.
- Nuovo suono: catene che sferragliano e lucchetto che si chiude.

### v100 — Duella: bersagli scelti in verde, negazione senza scritta
- Quando scegli le carte sul campo (bersagli, tributi, materiali Link…) la carta selezionata diventa **verde con
  una spunta**; quelle ancora da scegliere restano rosse. Anche il mirino delle carte scelte da te è verde.
- La negazione di un effetto non mostra più la scritta "NEGATE" né la riga sotto: resta solo la carta che si congela.

### v99 — Duella: tributi confermati da soli solo se non c'è scelta
- La conferma automatica dei tributi (e delle altre scelte sul campo con più carte) scatta solo quando le carte
  possibili sono esattamente quelle richieste; se ne hai di più (es. 3 mostri per 2 tributi) scegli e premi "Conferma".

### v98 — Duella: bersagli dell'avversario evidenziati, effetti leggibili nelle scelte, tasto Inverti
- Quando l'avversario prende come bersaglio una tua carta, o la sceglie per un effetto (distruggere, bandire,
  rimandare in mano…), sulla carta si aggancia un **mirino rosso** con la scritta "BERSAGLIO". Durante una catena
  il segno resta sulla carta finché quell'anello non si è risolto. Le carte scelte da te hanno un mirino blu, più breve.
- Nelle finestre di scelta (es. carte da aggiungere dal Deck alla mano, Cimitero, risposte in catena) **tenendo
  premuto su una miniatura** si apre la carta con il suo effetto; su computer basta il tasto destro. Il tocco
  normale continua a sceglierla.
- Tributi e scelte sul campo con un numero fisso di carte (es. i 2 tributi di "Blue-Eyes Toon Dragon"): se le carte
  possibili sono proprio quelle che servono, appena le hai toccate la scelta si **conferma da sola**; se ce ne sono
  di più (es. 3 mostri per 2 tributi) resta il tasto "Conferma".
- Nuovo tasto **⇄ Inverti** tra i due deck nella schermata Duella: scambia il tuo deck con quello dell'avversario.
- Le due voci precedenti (offline) erano numerate per errore v91 e v92: sono state rinumerate v97.1 e v97.2.

## 3 dicembre 2026

### v97.2 — Duella: tasto per rimuovere i dati offline
- Accanto a "Prepara per giocare offline", quando i dati sono stati scaricati, c'è il tasto **🗑 Rimuovi**: dopo
  una conferma cancella il database e gli effetti delle carte del simulatore e le immagini grandi e le illustrazioni
  scaricate per il duello. Deck, combo e miniature delle carte non vengono toccati; il prossimo duello online
  riscarica solo quello che serve.

### v97.1 — Duella: si può giocare offline
- Nuovo tasto **✈️ Prepara per giocare offline** nella scheda Duella: scarica una volta tutto quello che serve
  (motore, database delle carte, effetti di tutte le carte dei tuoi deck e di quelle che i loro effetti richiamano,
  immagini piccole, grandi e illustrazioni) e lo tiene sul dispositivo. Sotto il tasto è indicato da quando è pronto,
  per quanti deck e quante carte; se aggiungi deck o carte, ripetilo.
- I file del simulatore fanno ora parte dell'app installata, così sono disponibili anche senza rete dopo ogni
  aggiornamento; l'elenco dei database delle carte nuove viene ricordato per l'uso offline.

## 1 dicembre 2026

### v97 — Duella: Colpo Finale "Sfera del Vuoto", esagerato
- Nuovo Colpo Finale (circa 5 secondi):
  1. il campo si spegne quasi in bianco e nero; ai lati del mostro compaiono una **sfera blu** che risucchia
     particelle e una **sfera rossa** che le spara fuori;
  2. le due sfere girano una attorno all'altra sempre più veloci e si **fondono in una sfera viola**, con lampo,
     onda d'urto e scossone;
  3. all'attacco la sfera viola vola sul bersaglio ingrandendosi e lascia un **solco viola-nero** lungo la strada;
  4. all'impatto una **cupola viola** esplode e riempie lo schermo, poi onde d'urto, scintille e scossone forte;
  5. i LP di chi perde scendono grandi al centro fino a 0.
- Tutto il resto del Colpo Finale (bagliore della carta, lampo, scintille) passa dall'oro al viola.

### v96 — Duella: Colpo Finale senza effetti anime
- Tolte dal Colpo Finale la **fascia obliqua con l'illustrazione** e le **linee di velocità**. Restano la carica
  dorata con il campo scurito, lo scatto, il lampo d'impatto e i LP che scendono a 0. La carica dura un po' meno (1,5 s).

### v95 — Duella: scritta "Suoni attivi / Suoni spenti" su PC
- Su schermi larghi (PC) il pulsante dei suoni nella barra del duello mostra anche la scritta, oltre all'altoparlante.

### v94 — Duella: pulsante per disattivare i suoni dal campo
- Nella barra in alto del duello c'è un **altoparlante**: toccalo per disattivare o riattivare i suoni senza uscire
  dalla partita. È la stessa impostazione di "Suoni del duello" nelle Impostazioni, e resta salvata.

### v93 — Duella: campo in prospettiva, particelle d'ambiente, ATK animato, carte che bruciano
- **Campo in prospettiva**: il tavolo è leggermente inclinato in 3D, come visto da seduti, con le ombre sotto le carte.
- **Particelle d'ambiente**: piccole luci dorate galleggiano lente sul campo e brillano piano.
- **ATK/DEF che cambiano**: il numero scorre fino al nuovo valore, la carta si illumina e sopra compare
  **▲ +500** in verde o **▼ −1000** in rosso.
- **Distruzione per effetto** (non in battaglia): la carta **brucia** a partire da un punto, con il bordo
  incandescente che si allarga, la parte rimasta che si annerisce, braci che salgono e cenere che cade.
- Con la grafica Bassa campo piatto e niente particelle, fiamme o scritte dell'ATK.

### v92 — Duella: carte che si girano in 3D, attivazioni colorate, tributi che si sciolgono in luce
- **Carte coperte che si scoprono** (Evocazione di Scoperta, Trappola attivata, mostro girato da un effetto): la
  carta si solleva e **ruota in 3D**, dal dorso al fronte, con un riflesso di luce che la attraversa.
- **Attivazione di Magie e Trappole**: la carta si solleva con un bagliore, sotto compare un **cerchio runico**
  che gira, sale una colonna di luce con particelle. **Verde** per le Magie, **viola** per le Trappole; anche la
  carta grande della catena al centro prende lo stesso colore.
- **Tributi e materiali** (Evocazione Tributo, Synchro, Xyz, Link, Fusione…): il mostro usato si **dissolve in
  luce dorata** dal basso verso l'alto e le particelle volano verso il mostro appena evocato, che si illumina.
- Con la grafica Bassa questi effetti non compaiono.

### v91 — Duella: nuovo Colpo Finale, pulito e solenne (oro e bianco)
- Rifatto da zero il Colpo Finale, con pochi effetti uno dopo l'altro invece che tutti insieme:
  1. **carica** (1 s): il campo si scurisce, bande da cinema, la carta si solleva avvolta da luce dorata;
  2. **fascia obliqua dorata** con l'illustrazione del mostro, nitida, che attraversa lo schermo;
  3. **scatto** verso il bersaglio con una scia di luce;
  4. **impatto**: un solo lampo bianco che sfuma nell'oro, onda d'urto dorata, poche scintille, breve scossone;
  5. i **LP di chi perde compaiono grandi al centro** e scendono lentamente fino a **0**, che diventa rosso.
- Tolti vignette manga, iper raggio bianco e nero, rallentatore blu e lampi in negativo.
- Uguale sia quando vinci sia quando perdi. Con la grafica Bassa la fascia non compare.

## 30 novembre 2026

### v90 — Duella: vignette più nitide e iper raggio bianco e nero
- Colpo Finale: le tre vignette manga stanno ora in un **riquadro al centro** (più piccolo, con bordo blu
  luminoso e il campo scurito intorno), così l'illustrazione resta **nitida** invece che ingrandita e sfocata.
- Nuovo **iper raggio stile anime**: allo scatto parte dal mostro un enorme fascio bianco con i bordi neri e
  righe che scorrono fino al bersaglio; all'impatto si allarga. Allo scatto e all'impatto lo schermo diventa per
  un istante un **negativo in bianco e nero** ad alto contrasto con linee di velocità (gli "impact frame" degli
  anime).

### v89 — Duella: Colpo Finale in stile anime, blu elettrico
- Nuovo Colpo Finale (circa 5 secondi, senza scritte):
  1. **tre vignette manga** inclinate entrano da lati opposti con i dettagli dell'illustrazione del mostro
     (volto, corpo, figura intera), linee di velocità e **fulmini blu** che corrono nei tagli, poi un lampo;
  2. il mostro si carica avvolto da energia **blu elettrico**, bande da cinema e bordi blu scuri;
  3. scatta e, a un passo dal bersaglio, **rallentatore**: colori spenti, tinta blu e righe da schermo, il
     mostro quasi fermo…
  4. **boom**: lampo bianco-blu, raggi azzurri, quattro onde d'urto, pioggia di scintille elettriche,
     scossone forte;
  5. i Life Points dell'avversario **crollano lentamente fino a 0** (circa 2 secondi).
- Con la grafica Bassa le vignette non compaiono.

### v88 — Duella: ATK totale in Battle Phase
- In Battle Phase, sopra la barra delle fasi a destra compare un piccolo indicatore **⚔ ATK totale** dei mostri in
  Attacco di chi sta attaccando (rosso per te, rosa scuro per l'avversario). Si aggiorna quando i mostri cambiano
  (boost, distruzioni…).
- Se l'avversario non ha mostri e l'ATK totale basta a portare i suoi Life Points a 0, compare anche la targhetta
  dorata **LETALE**.

### v87 — Duella: luce dell'Extra Deck più lenta
- La luce che corre sul bordo dell'Extra Deck fa ora un giro ogni 3,2 secondi (prima 1,6).

### v86 — Duella: il cambio di fase aspetta il danno
- Corretto: dopo un attacco il danno (per esempio −1500) a volte compariva dopo la scritta della fase successiva
  (End Phase, Main Phase 2…), perché veniva messo in coda per ultimo. Ora il danno compare all'impatto e la
  fase successiva arriva solo 1,5 secondi dopo, quando hai visto il numero e i Life Points sono scesi.

### v85 — Duella: catene numerate che si risolvono con calma
- Mentre si forma una catena, ogni carta attivata riceve un **numero** (1, 2, 3…) sopra di sé: blu le tue, rosse
  quelle dell'avversario, e restano lì finché quell'anello non si risolve.
- Quando la catena ha 2 o più anelli, si risolve **lentamente, dall'ultimo al primo**: per circa 2 secondi a
  anello compaiono al centro il numero grande "**Catena 5**", "**Catena 4**"… con la carta, chi l'ha attivata e
  "Si risolve · 1 di 5"; il numero sulla carta pulsa e la carta si illumina; poi il numero sparisce e si passa
  all'anello precedente.

### v84 — Duella: luce che corre sul bordo dell'Extra Deck
- Quando puoi evocare dall'Extra Deck, sul bordo della pila **corrono due luci** (una viola-blu con la scia e una
  bianco-lilla a metà giro), come le lucine di un'insegna, al posto del bagliore che pulsava. Restano le scintille.

### v83 — Duella: Colpo Finale più epico, Extra Deck che scintilla
- **Colpo Finale** ancora più epico (sempre senza scritta): mentre il mostro carica, il campo si avvicina
  leggermente a lui e si scurisce, e particelle di energia dorata convergono sull'attaccante; all'impatto un
  istante sospeso in bianco e nero, poi lampo bianco → oro → rosso, **raggi di luce** che ruotano dal punto
  d'impatto, **quattro onde d'urto** una dopo l'altra, una **pioggia di braci** che esplodono e ricadono e i Life
  Points di chi perde che tremano e diventano rossi.
- **Extra Deck**: quando puoi evocare qualcosa dall'Extra Deck, la pila ha un **bagliore viola-blu che pulsa**,
  un riflesso di luce che la attraversa e **scintille** che salgono.

### v82 — Duella: congelamento della carta negata più lungo, con particelle di ghiaccio
- La carta negata resta congelata **circa 3 secondi** (prima uno).
- **Particelle di ghiaccio**: al momento del congelamento schizzano via 16 schegge di ghiaccio; per tutta la durata
  girano intorno alla carta fiocchi di neve, brillano stelline di ghiaccio e sale vapore gelido; quando si
  scioglie, cadono polvere e pezzetti di ghiaccio.

### v81 — Duella: Extra Deck violaceo
- L'Extra Deck (tuo e dell'avversario) ha ora un colore viola: sfondo, bordo e un leggero bagliore, con il retro
  delle carte e il contatore in tinta, così si distingue al volo dal Deck.

### v80 — Duella: portale delle carte bandite più grande e più effettato
- Il portale è circa il **60% più grande** (anche quello d'uscita sulla zona delle carte bandite) e ha molti più
  effetti: una **colonna di energia** viola che sale, un **cerchio di rune** che gira al contrario, **fulmini**
  che scattano dal bordo, il doppio delle **scintille** risucchiate a spirale, un **lampo viola** che scurisce lo
  schermo mentre la carta viene inghiottita e un'**onda d'urto** quando il portale si richiude.
- La carta, mentre viene risucchiata, **si allunga e si deforma** girando, poi sparisce in un lampo.

### v79 — Duella: congelamento della negazione senza righe
- Tolte le righe (il reticolo di cristalli e le crepe) sia dalla carta grande del NEGATE sia dalla carta
  congelata sul tavolo: ora è solo **brina granulosa**, come ghiaccio vero.
- Nuova animazione di congelamento della carta negata: un **soffio di gelo** si allarga intorno, la **brina
  avanza dai bordi verso il centro** in mezzo secondo, compaiono **stelline di ghiaccio** che brillano e passa un
  **riflesso**; alla fine la brina si ritira e cade un po' di **polvere di ghiaccio**.

### v78 — Duella: tasto "No, continua" arancione
- Nella finestra "Vuoi attivare qualcosa in catena?" il tasto **No, continua** è ora arancione, così si trova al volo.

### v77 — Duella: attacco in attesa delle risposte, danno immediato, negazione che congela
- **Attacco in due tempi**, come in Master Duel: alla dichiarazione il mostro si solleva, si gira e la traccia
  rossa punta il bersaglio, e **resta così in attesa** finché l'avversario risponde (o no). Il colpo parte solo
  quando il duello entra davvero nel Damage Step. Se l'attacco viene fermato (per esempio con Forza Specchio,
  o se l'attaccante viene distrutto o l'attacco annullato) il mostro **non colpisce**: torna giù oppure viene
  distrutto, e la traccia sparisce.
- **Danno senza attese**: il numero grande (per esempio −2000) compare esattamente nell'istante dell'impatto,
  e i Life Points scendono subito dopo.
- **Negazione**: la carta negata sul tavolo (o in mano) **si congela al volo** — brina, cristalli e un riflesso
  in 0,2 secondi — poi si incrina e torna normale; la sequenza NEGATE al centro è più rapida (1,3 secondi
  invece di 2).

### v76 — Duella: danno all'impatto
- Quando un mostro colpisce, il danno compare **subito, all'impatto** (il numero grande in rosso, per esempio
  −2000) e un attimo dopo (0,3 s) i Life Points iniziano a scendere.
- Poi una pausa di 1,5 secondi e attacca il mostro successivo, e così via.

### v75 — Duella: portale dimensionale per le carte bandite
- Quando una carta viene bandita, sotto di lei si apre un **portale dimensionale** viola e azzurro (a terra, in
  prospettiva, con un vortice che gira e scintille risucchiate): la carta trema, viene risucchiata ruotando e
  il portale si richiude; poi un **secondo portale** si apre sulla zona delle carte bandite, la carta ne esce
  ruotando e si posa (in orizzontale, come la zona), e il portale svanisce. Con un suono di risucchio.
- Vale per le carte bandite dal campo, dalla mano, dal Cimitero o dal Deck, con grafica Alta e Media; con la
  grafica Bassa la carta si sposta semplicemente.
- Più carte bandite insieme partono una dopo l'altra.

### v74 — Deck e Duella: versioni originali (pre-errata) delle carte
- 67 carte hanno ora anche la **versione originale, precedente alle errata** (per esempio Sangan, Witch of the
  Black Forest, Brionac, Dark Magician of Chaos, Crush Card Virus, Necrovalley, Ring of Destruction, Imperial
  Order, Catapult Turtle, Rescue Cat, Gilasaurus, Recycle, Ryko, Wulf, Sinister Serpent…).
- Nel deck, toccando una di queste carte compare **"Versione dell'effetto nel duello"**: *Attuale* oppure
  *Originale (pre-errata)*, con il testo originale (in inglese) da leggere prima di scegliere. Nei deck Edison
  c'è un promemoria che nel 2010 valeva di solito il testo originale.
- Le carte con la versione originale hanno il segno **PRE** nel deck e nel duello usano davvero l'effetto
  originale (dati ed effetti della comunità EDOPro, scaricati solo se il deck li usa).
- Duelli: ora viene caricato anche il file di supporto `proc_unofficial.lua` richiesto dal motore, che prima
  mancava.

### v73 — Duella: Modalità Sperimentale
- Nuova modalità **🔬 Sperimentale** nella preparazione del duello (accanto a Normale e Test): prepari la situazione
  di partenza per te e per l'avversario:
  - **Life Points** iniziali (scritti a mano o con i tasti rapidi 8000 / 4000 / 2000 / 1000 / 500 / 100);
  - **mano** esatta, fino a 10 carte (se non scegli niente se ne pescano 5 a caso);
  - **mostri sul campo** nelle 5 zone, anche dall'Extra Deck, in Attacco, Difesa o coperti;
  - **Magie e Trappole** nelle 5 zone, scoperte o coperte, e la **Magia Terreno** nella sua zona;
  - carte nel **Cimitero** (fino a 20).
- Le carte vengono dai due deck (con il numero di copie disponibili) e quelle messe in campo o nel Cimitero
  vengono tolte dal Deck. Le carte già in campo applicano subito i loro effetti continui (per esempio una Magia
  Terreno che potenzia i mostri). Tutto resta salvato per la coppia di deck; 🧹 Pulisci svuota il lato scelto.

### v72 — Duella: qualità grafica Alta / Media / Bassa
- Nella preparazione del duello si sceglie la **qualità grafica**.
- **Alta** (nuova):
  - ogni evocazione ha l'effetto del suo tipo: **Synchro** anelli bianco-verdi che salgono lungo un raggio,
    **Xyz** galassia che gira con stelle, **Link** esagono azzurro con le frecce che partono, **Fusione** vortice
    viola e arancio che si richiude, **Rituale** anello di fiamme blu, **Pendulum** arcobaleno, le altre una
    colonna di luce dorata con un anello;
  - per i mostri importanti (Extra Deck, Rituali, ATK da 2800 in su) una **striscia con l'illustrazione** attraversa
    lo schermo con nome, tipo di evocazione e ATK/DEF, come in Master Duel, con il suo suono;
  - le carte che lasciano il campo per il Cimitero o bandite **si spezzano in frammenti** (con la loro immagine)
    che volano verso la pila, con un lampo arancio (azzurro se bandite);
  - scie dell'attacco più lunghe.
- **Media**: la grafica di prima.
- **Bassa**: sfondi fermi, bagliori fissi, niente sfocature, niente scie né aura nel Colpo Finale: più leggera
  per la batteria, con tutte le informazioni.

### v71 — Duella: CPU più intelligente
- La CPU ora "legge" le carte: capisce dal testo quali cercano, evocano, pescano, negano o sono hand trap.
- **Normale**: gioca prima i searcher e le carte che fanno partire la combo (Magie Terreno incluse), non spreca
  gli hand trap come evocazioni nel suo turno, quando cerca dal Deck prende le carte utili e non già in mano,
  manda al Cimitero o usa come costo/materiale le carte che hanno effetti dal Cimitero, sceglie Attacco o Difesa
  in base ai tuoi mostri, va subito in battaglia se ha il danno per vincere e copre trappole e Magie Rapide prima
  di passare. Può fare fino a 70 mosse per turno (prima 30: si fermava a metà combo).
- Hand trap e negazioni li usa solo sulle tue giocate importanti (searcher, evocazioni dal Deck, rimozioni,
  mostri dell'Extra Deck), non sulla prima cosa che fai.
- **Difficile**: prova sul motore anche quale carta cercare, quale effetto scegliere e se attivare gli effetti
  facoltativi, oltre alle mosse; valuta meglio il campo (mostri che negano, hand trap in mano, carte coperte) e
  pensa al massimo 2,5 secondi per mossa. Nei test chiude combo complete al primo turno.

### v70 — Duella: tempi della battaglia e Colpo Finale senza scritta
- Il danno di un attacco arriva **0,5 secondi dopo l'impatto** (numero grande e contatore dei Life Points).
- L'attacco successivo (secondo, terzo mostro…) parte **1,5 secondi dopo il danno**, anche quando il mostro
  attaccato viene distrutto o non ci sono danni; per la CPU non si aggiunge più la pausa della velocità scelta
  tra un attacco e l'altro.
- Colpo Finale: tolta la scritta "COLPO FINALE"; restano bande da cinema, bordi rossi, carica di energia,
  linee di velocità e impatto.

### v69 — Duella: animazione del Colpo Finale
- Quando un attacco porta a 0 i Life Points di un giocatore (per esempio l'avversario ha 2000 LP e attacchi
  direttamente con 2100 ATK) parte una sequenza speciale di circa 3,5 secondi:
  bande nere da cinema e bordi rossi, scritta **COLPO FINALE** che entra con un lampo, il mostro si solleva
  avvolto da anelli di energia (con un suono che sale), scatto con una lunga scia e linee di velocità che
  convergono sul bersaglio, poi impatto enorme: lampo bianco che vira al rosso su tutto lo schermo, tre onde
  d'urto, pioggia di scintille, scossone forte e un botto profondo.
- Vale per gli attacchi diretti e per quelli contro un mostro in Attacco quando la differenza basta a chiudere
  il duello; il Colpo Finale viene riconosciuto anche quando il danno a 0 arriva nella stessa sequenza.
- La schermata "Hai vinto / Hai perso" aspetta la fine dell'animazione e del contatore dei Life Points.

### v68 — Duella: i Life Points scorrono come un contatore
- Quando un giocatore perde o guadagna Life Points, il numero accanto al nome non cambia più di colpo:
  scorre fino al nuovo valore (da 0,7 a 1,5 secondi in base a quanto è grande la variazione), rallentando
  verso la fine, con un leggero ticchettio. Parte insieme al numero grande del danno.

### v67 — Duella: battaglie meno frettolose
- Dopo l'impatto di un attacco c'è un attimo in più prima di distruzione e danni.
- Il danno subito (o inflitto) resta in vista circa un secondo e mezzo prima che si vada avanti, e dopo ogni
  battaglia c'è un'ulteriore piccola pausa: l'attacco successivo (tuo o della CPU) non parte più subito.
- Fuori dalla battaglia (per esempio quando si pagano Life Points) la pausa dopo il numero è più breve.

### v66 — Duella: niente selezione del testo tenendo premuto
- Durante il duello, tenendo premuto su carte, campo o finestre di scelta non si seleziona più il testo e non
  compare il menu dell'immagine (salva/condividi) del telefono.

### v65 — Deck: tocco lungo senza selezione del testo (correzione)
- Su iPhone la selezione partiva sulla carta appena aperta sotto il dito. Ora, finché tieni premuto, nessun testo
  della pagina si può selezionare e un'eventuale selezione viene cancellata subito; tutto torna normale poco dopo
  aver alzato il dito.

### v64 — Deck: il tocco lungo non seleziona più il testo
- Tenendo premuto su una carta della ricerca, il telefono non evidenzia più il testo della pagina (nomi delle
  carte, scritte intorno): si apre solo la carta.

### v63 — Deck: tieni premuto su una carta per leggerla
- Nella ricerca delle carte, **tenendo premuto** su una carta (su computer: tasto destro) si apre sopra la ricerca
  con immagine grande, tipo, statistiche, limitazioni della banlist ed effetto completo.
- Da lì puoi premere **Aggiungi** (mostra quante copie hai già nel deck e resta aperta, così puoi aggiungerne
  altre) oppure **Chiudi** per tornare ai risultati. Il tocco normale aggiunge la carta come prima.
- Il tocco lungo non apre più il menu di sistema dell'immagine (salva/condividi) su iPhone.

### v62 — Deck: ricerca carte con i filtri
- Nella ricerca delle carte (Yu-Gi-Oh!) c'è il nuovo tasto **Filtri**: Tutte / Mostri / Magie / Trappole e poi,
  per i mostri, tipo di mostro (Normale, Effetto, Rituale, Fusione, Synchro, Xyz, Link, Pendulum), Attributo,
  Tipo (Drago, Guerriero…), Livello/Rango o valore Link, ATK e DEF minimi; per Magie e Trappole il loro tipo
  (Terreno, Rapida, Continua, Contro-Trappola…).
- I filtri funzionano anche senza scrivere il nome (risultati in ordine alfabetico, con "Mostra altre carte")
  oppure insieme al nome. Restano impostati finché non premi "Azzera".
- Nei deck **Edison** la ricerca, anche con i filtri, mostra solo le carte uscite fino al 2010; nei deck moderni
  tutte le carte.

### v61 — Duella: bersagli da toccare sul campo, attacco diretto verso il centro
- Quando un effetto chiede di scegliere carte che stanno sul campo (per esempio il bersaglio di
  Tifone Spaziale Mistico), ora le tocchi **direttamente sul tavolo**: le carte sceglibili hanno un **mirino
  rosso** che gira e pulsa. Se ne serve una sola, il tocco conferma subito; se ne servono di più, le tocchi
  una per una e premi Conferma. Il tasto **Lista** in basso apre comunque l'elenco classico.
- Attacco diretto: lo scatto e l'impatto ora puntano al **centro della metà campo dell'avversario** (non più
  verso la scritta dei Life Points); contro un mostro l'attacco resta diretto verso quel mostro.

### v60 — Duella: attacchi più lenti e in stile Master Duel
- L'attacco ora dura circa 2 secondi ed è diviso in fasi: il mostro **si solleva** illuminandosi di rosso e si
  gira verso il bersaglio mentre una **traccia** lo punta, **carica** all'indietro, **scatta** in avanti lasciando
  una scia, poi **impatto** con lampo, onda d'urto e scintille; il bersaglio trema, il campo sobbalza
  (di più con un attacco diretto) e il mostro torna lentamente al suo posto.
- Distruzioni e perdita di Life Points arrivano dopo l'impatto, non più durante lo scatto.

### v59 — Duella: pausa più discreta, bagliore delle carte in mano non più tagliato
- In pausa non compare più l'avviso al centro dello schermo: basta il tasto in alto, che diventa **arancione**
  (con una leggera pulsazione) finché la CPU è ferma.
- Su telefono il bagliore delle carte in mano veniva tagliato in alto: la fila della mano ha ora lo spazio per
  mostrarlo intero, senza cambiare la disposizione del campo.

### v58 — Duella: le mani della Modalità Test restano salvate
- Le carte scelte in "Scegli le mani" vengono ricordate per ogni deck (la tua mano e quella dell'avversario
  separatamente): alla volta successiva le ritrovi già pronte. Se nel frattempo hai tolto una carta dal deck,
  quella non viene riproposta.
- Il tasto "Svuota" diventa **🧹 Pulisci**: toglie in un colpo tutte le carte della mano che stai guardando
  (la tua o quella dell'avversario).

### v57 — Duella: tasto Pausa e nuvole tra le due Magie Terreno
- Nuovo tasto **Pausa** (⏸) in alto: ferma la CPU prima della sua mossa successiva, così puoi prenderti tutto
  il tempo per guardare il campo e leggere le carte durante le sue combo. Al centro compare l'avviso
  "In pausa"; toccandolo (o toccando ▶) la CPU riprende da dove si era fermata.
- Regole moderne con due Magie Terreno: la linea di energia al centro è stata tolta; ora le due illustrazioni
  sono unite da una fascia di **nuvole** dei due colori che scorrono in versi opposti, con un velo di colore che
  sfuma una metà nell'altra.

### v56 — Duella: rottura della Magia Terreno rifatta e giunzione tra due Magie Terreno
- La rottura ora avviene in due tempi: il vetro **si crepa** (primo colpo, poi un secondo colpo che allarga
  le crepe, con scossa e suono di incrinatura) e poi **si spacca lungo le crepe**; i pezzi cadono ruotando
  anche in profondità, con riflessi di luce.
- Disegnata su un solo canvas invece di oltre cento livelli sfocati: animazione molto più fluida, anche su iPhone.
- Regole moderne con due Magie Terreno: nella zona centrale dove le due illustrazioni si fondono ora c'è una
  **linea di energia ondulata a due colori** con scintille, avvolta da una nebbiolina che unisce le due artwork.

### v55 — Duella: la Magia Terreno si frantuma
- Quando una Magia Terreno lascia il campo, dal punto d'impatto partono crepe con un lampo bianco, poi
  l'illustrazione si spacca in frammenti di vetro che volano via e cadono girando; sotto ricompare il
  campo di partenza (o la nuova Magia Terreno, se l'ha sostituita). Suono di vetro che si rompe.
- Con due Magie Terreno (regole moderne) si frantuma solo la metà di quella che ha lasciato il campo.

### v54 — Duella: sfondo della Magia Terreno più nitido e dinamico
- Meno sfocatura sull'illustrazione della Magia Terreno.
- Entrata con una piccola scossa, poi l'illustrazione ondeggia lentamente.
- Effetto vetro: riflesso fisso, un lampo di luce che attraversa lo schermo ogni tanto e un leggero tremolio periodico.

### v53 — Duella: lo sfondo cambia con la Magia Terreno
- Nuova opzione sotto i campi di battaglia: **Campo scelto** (sfondo fisso) oppure **🏞 Cambia con la Magia Terreno**.
- Con la seconda, quando una Magia Terreno è attiva lo sfondo diventa la sua **illustrazione** (sfocata e scurita),
  con particelle scelte in base alla carta: sabbia (es. Necrovalley), bolle (Umi), braci, neve, pioggia,
  foglie, nebbia oscura o scintille di luce. Il cerchio sotto il tavolo prende il colore della carta.
- Regole **Edison**: una sola Magia Terreno, quindi un solo sfondo. Regole **moderne**: se ce ne sono due,
  lo schermo si divide (in alto quella dell'avversario, in basso la tua); se ce n'è una sola, occupa tutto.
- Quando le Magie Terreno lasciano il campo si torna al campo di battaglia scelto.

### v52 — Duella: campi di battaglia illustrati
- I campi di battaglia sono ora scene a strati disegnate in tempo reale (nuovo file `arena.js`):
  - 🌋 **Vulcano**: vulcano con cratere che pulsa e colate di lava, fiume di lava, braci, cenere ed eruzioni;
  - 🌊 **Abisso**: raggi di luce e riflessi, alghe che ondeggiano, banchi di pesci, bolle, fondale con rocce;
  - 🌲 **Foresta**: luna, abeti su tre livelli di profondità, raggi di luna, nebbia, lucciole e foglie che cadono;
  - ❄️ **Ghiacciaio**: cielo stellato, montagne innevate, lago ghiacciato e aurora boreale, neve su due livelli;
  - ⛈️ **Tempesta**: città in rovina e scogliere, nuvole che scorrono e si illuminano, pioggia, fulmini ramificati;
  - 🌌 **Cosmo**: nebulose, galassia a spirale, pianeta con anelli, stelle che brillano e stelle cadenti;
  - 🏜️ **Deserto**: tramonto con sole, piramidi, dune su tre livelli, folate di sabbia e aria tremolante.
- Cerchio luminoso sotto il tavolo, come sui tappetini da gioco, e ombra in basso per leggere bene la mano.

### v51 — Duella: zona bandite grande come una carta
- La zona delle carte bandite ha la stessa grandezza di una carta girata di lato (come un mostro in difesa),
  e sporge nello spazio vuoto verso il centro.

### v50 — Duella: carte bandite orizzontali, stessa larghezza delle altre zone
- La zona delle carte bandite ha la stessa larghezza delle altre zone ma è orizzontale (l'ultima carta bandita
  è girata di lato); al posto della versione su due colonne della v49, troppo grande.

### v49 — Duella: carte bandite in orizzontale
- La zona delle carte bandite è ora orizzontale: occupa due colonne ai lati della riga delle Extra Monster Zone,
  con l'ultima carta bandita girata di lato.

### v48 — Duella: Modalità Test (scegli le mani)
- Nella schermata di inizio, **Modalità: Normale / 🧪 Test**. In Test, prima del duello si scelgono fino a 5
  carte della **tua mano iniziale** e fino a 5 di quella **dell'avversario**, prese dai rispettivi Main Deck
  (con le copie rimaste); quelle non scelte vengono pescate a caso.
- Le carte scelte vengono messe in cima al Deck, quindi il resto della partita (pescate, Annulla) funziona normalmente.

### v47 — Duella: immagini delle carte nuove
- Le carte appena uscite (es. Angelechy Endgame Problem), che il motore conosce con un numero provvisorio
  "pre-release", ora mostrano l'artwork: per l'immagine si usa il numero ufficiale della carta del deck.

### v46 — Duella: pescata dal Deck, NEGATE "congelato", CPU più lenta
- Pescata manuale: niente più schermo scurito; si illumina solo il **Deck** (con la scritta "Pesca")
  e si pesca **toccando il Deck**. La carta esce con un leggero zoom, si gira e va in mano.
- Negazione in stile Master Duel: la carta si **congela** (ghiaccio che si allarga, crepe, schegge)
  e compare la scritta **NEGATE**; nuovo suono di ghiaccio che si incrina.
- CPU più lenta: pausa dopo ogni mossa di circa 2,6 s (Lenta), 1,5 s (Normale), 0,7 s (Veloce);
  le carte attivate restano al centro più a lungo.

### v45 — Duella: pescata manuale
- Nella tua Draw Phase il duello si ferma: il Deck si illumina e compare **"Tocca per pescare"**.
  Toccando, la carta esce dal Deck, arriva al centro dello schermo, si gira mostrando cosa hai pescato
  e vola nella mano.
- Nella schermata di inizio si può scegliere **Pescata nella Draw Phase**: "Tocca per pescare" (predefinita) o "Automatica".

### v44 — Duella: ATK e DEF modificati colorati
- Sul campo, l'ATK e la DEF dei mostri diventano **verdi** se aumentati da un effetto e **rossi** se diminuiti.
- Nella carta ingrandita e nell'anteprima su PC compare anche il valore originale, es. "ATK 3000 (orig. 2500)".

### v43 — Duella: modalità Manuale come in Master Duel
- La modalità delle catene "Sempre" si chiama ora **Manuale**, come in Master Duel: ti fermi a ogni occasione
  in cui puoi rispondere (attivazioni, anche le tue, evocazioni, attacchi, cambi di fase).
- Le modalità **Auto / Manuale / Mai** si scelgono anche nella schermata di inizio duello, con la spiegazione;
  durante il duello si cambiano col pulsante ⛓ in alto.

### v42 — Duella: regole Edison più fedeli al TCG
- Le regole Edison usavano la "Master Rule 1" di EDOPro, che include una regola valida solo in Giappone (OCG).
  Edison è un formato TCG, quindi quella regola è stata tolta; le altre restano uguali.

### v41 — Duella: campi di battaglia
- Nella schermata di inizio si sceglie il **campo di battaglia**, con sfondo e particelle animate:
  Classico, 🌋 Vulcano (braci che salgono), 🌊 Abisso (bolle), 🌲 Foresta (lucciole), ❄️ Ghiacciaio (neve),
  ⛈️ Tempesta (pioggia e lampi), 🌌 Cosmo (stelle che brillano e stelle cadenti), 🏜️ Deserto (sabbia nel vento),
  oppure 🎲 Casuale.
- Zone del tavolo semitrasparenti e bordi colorati in tinta con il campo scelto.
- Con "Riduci movimento" attivo sul dispositivo le particelle restano ferme.

### v40 — Duella: CPU Difficile
- Nuovo livello **Difficile**: prima di ogni mossa del suo turno (e quando deve scegliere quale carta
  cercare, evocare o posizionare) la CPU prova ogni alternativa su un duello "ombra" identico a quello vero,
  gioca il resto del turno e sceglie la mossa che a fine turno le lascia il campo migliore
  (mostri, carte coperte, mano e Life Points, suoi contro i tuoi).
- Mentre ragiona compare "La CPU sta pensando"; di solito ci mette meno di un secondo per mossa.
- Per il resto (hand trap, bersagli, attacchi) gioca come il livello Normale.

### v39 — Duella: negazioni animate, Annulla, regole Edison
- Quando un'attivazione o un effetto viene negato, la carta compare al centro, si spegne e le cade sopra
  un sigillo rosso ✕ ("Effetto annullato" / "Attivazione annullata"), con un suono dedicato; anche la
  carta sul campo lampeggia di rosso. La cronologia dice quale carta è stata negata.
- **↶ Annulla** (in alto, e nelle finestre di scelta durante il tuo turno): torna a prima della tua
  ultima mossa, anche a metà di un'attivazione partita per sbaglio. La partita viene rigiocata da capo
  in un istante con le stesse scelte, quindi lo stato è esattamente quello di prima.
- **Regole in base al formato del deck**: con un deck Edison il duello usa le regole del 2010 (Master
  Rule 1): si pesca anche al primo turno, una sola Magia Terreno per tutti e due i campi, niente Extra
  Monster Zone né Zone Pendulum. Con i deck Moderni restano le regole attuali (Master Rule 5).
  La schermata di inizio mostra quali regole verranno usate.

### v38 — Duella: fasi in sovraimpressione e cambio turno più lento
- A ogni cambio di fase compare una fascia in sovraimpressione (DRAW PHASE, STANDBY PHASE, MAIN PHASE 1,
  BATTLE PHASE, MAIN PHASE 2, END PHASE): dorata nel tuo turno, rossa in quello dell'avversario.
- A inizio turno compare "TURNO N · Tocca a te / Turno dell'avversario", con una breve pausa prima.
- Fasce, attivazioni, spostamenti ed evocazioni vengono mostrati uno dopo l'altro nell'ordine in cui
  succedono; la CPU aspetta la fine prima della mossa successiva.

### v37 — Duella: schermata di inizio rinnovata
- I due deck sono mostrati come riquadri con immagine, uno contro l'altro (**VS**): il tuo bordato d'oro,
  quello dell'avversario di rosso, con il nome e il conteggio **Main-Extra-Side** (es. 40-15-15).
- Toccando un riquadro si sceglie il deck da un elenco con miniature, formato e conteggi.
- L'immagine del deck è il mostro principale (quello con più copie); si può cambiare con "Cambia l'immagine".
- Su PC la schermata resta centrata invece di occupare tutta la larghezza.

### v36 — Duella: trattino per ridurre le finestre
- Accanto alla X delle finestre di scelta c'è un **–** che riduce la finestra (come "Guarda il campo").

### v35 — Duella: "Guarda il campo" sotto "Conferma"
- Il pulsante **Guarda il campo** è ora in fondo a ogni finestra di scelta, sotto "Conferma", largo e di colore azzurro.

### v34 — Duella: carte appena uscite, CPU più lenta
- Le carte più nuove (es. parte delle Angelechy), che EDOPro tiene in database "pre-release" con un numero
  provvisorio, vengono riconosciute per nome: niente più "carte non trovate nel database del motore".
- **Velocità della CPU** scelta prima del duello: **Lenta** (predefinita), Normale, Veloce.
- In alto compare l'ultima mossa della CPU (es. "CPU · Evocazione Speciale di …") per seguirne le combo.

## 29 novembre 2026

### v33 — Duella: scelta dopo il dado, finestre riducibili, catene in Auto
- Roll the Dice: se vinci il lancio scegli **Inizio io** o **Passo**; se vince la CPU decide lei.
- Ogni finestra di scelta ha **Guarda il campo**: la finestra si riduce per vedere il terreno, poi si riprende
  col pulsante **Riprendi la scelta** in basso.
- Modalità delle catene (pulsante ⛓ in alto): **Auto** (predefinita) chiede di attivare carte come
  Infinite Impermanence solo quando l'avversario evoca, attiva un effetto o attacca, oppure per gli effetti
  innescati; **Sempre** chiede a ogni occasione; **Mai** non chiede.

### v32 — Duella: IA dell'avversario (Facile e Normale)
- All'inizio del duello si sceglie l'avversario: **Fermo** (pesca e passa), **Facile** o **Normale**.
- **Facile**: evoca, attiva gli effetti, posiziona trappole e attacca, con scelte semplici e un po' di casualità.
- **Normale**: attiva prima le Magie Terreno, evoca il mostro più forte (o lo posiziona se è debole),
  sceglie i bersagli migliori (distrugge le tue carte più forti, paga i costi con le carte meno utili),
  ti interrompe con hand trap e trappole quando attivi effetti o attacchi, attacca solo se vince lo scontro.
- Le mosse della CPU sono distanziate, così si vedono tutte le animazioni.

### v31 — Duella: versione grande per PC
- Su schermi larghi (PC) il duello usa tutto lo schermo: campo grande al centro, a sinistra la carta
  sotto il mouse (immagine grande ed effetto), a destra la cronologia sempre visibile.
- Life Points e fasi sulla stessa riga, mano centrata con carte più grandi; carta ingrandita, catene
  e numeri dei LP più grandi.
- Su iPhone non cambia nulla: la disposizione si adatta da sola alla larghezza dello schermo.

### v30 — Duella: Roll the Dice, suoni, attacchi animati
- "Chi inizia": **Tu**, **Avversario** o **Roll the Dice** (si lanciano due dadi, chi fa di più inizia; se pari si rilancia).
- **Suoni** sintetizzati (pescata, spostamento, evocazione, attivazione, attacco, danni, cure, cambio fase/turno,
  vittoria, sconfitta, dadi). Impostazioni → **Suoni del duello**: attivi/disattivati e volume.
- Attacco: il mostro si gira verso il bersaglio (o verso l'avversario se è diretto), carica, scatta in avanti,
  colpisce (il bersaglio lampeggia e trema) e torna al suo posto.
- Le carte coperte alternano retro e fronte circa ogni secondo.

### v29 — Duella: fasi, bagliori colorati, carta al centro
- **Barra delle fasi** sopra la mano: DP → SP → M1 → BP → M2 → EP. La fase attuale è evidenziata
  (oro nel tuo turno, rossa in quello dell'avversario); si toccano le fasi a cui si può passare.
  Draw e Standby Phase restano automatiche (si fermano solo se c'è un effetto da scegliere).
- Bagliore **giallo** sulle carte con un effetto attivabile, **azzurro** su quelle che si possono evocare
  o posizionare come mostro, **rosso** sui mostri che possono attaccare. Nessun bagliore se una
  Magia/Trappola si può solo posizionare (la carta resta comunque toccabile).
- Le carte coperte sul terreno alternano lentamente il retro e il fronte; retro della carta più realistico.
- Toccando una carta, si ingrandisce al centro dello schermo partendo dalla sua posizione, con il campo
  sfocato dietro; sotto ci sono l'effetto e le azioni.
- Quando cambiano i Life Points compare un numero grande al centro: in basso per i tuoi, in alto per
  quelli dell'avversario (rosso se si perdono, verde se si guadagnano).

### v28 — Duella: carte che si spostano
- Quando una carta cambia posto (mano → terreno, terreno → Cimitero, Cimitero → bandite, Deck → mano,
  Extra Deck → terreno, ecc.) si vede volare dal punto di partenza a quello di arrivo.
- Le carte nascoste dell'avversario (mano, Deck, carte coperte) volano a faccia in giù.
- Le finestre di scelta si aprono dopo la fine degli spostamenti.
- La cronologia registra le carte mandate al Cimitero o bandite.

### v27 — Duella più dinamico
- Le carte attivate brillano e compaiono ingrandite al centro dello schermo con il numero della catena
  (bagliore azzurro per le tue, rosso per quelle dell'avversario).
- Animazioni per evocazioni, attacchi (il mostro che attacca si sposta, il bersaglio trema),
  carte pescate e carte che arrivano sul campo.
- I Life Points tremano quando si subiscono danni, con il numero che sale (−1000, +500).
- Le carte giocabili hanno un bagliore che "respira"; toccando una carta fa uno zoom prima di aprirsi.
- Le finestre di scelta aspettano la fine dell'animazione della carta attivata.
- Domande e suggerimenti del motore in italiano (es. "Scegli le carte da mandare al Cimitero"),
  senza più segnaposto come "[%ls]".

### v26 — Duella: carte dell'avversario rivelate
- Se un effetto rende pubbliche le carte dell'avversario (es. **Mind Scan**), la sua mano si vede in alto
  e le sue carte coperte mostrano l'immagine; toccandole si legge l'effetto.

### v25 — Duella: primo step del simulatore
- Nuova scheda **Duella** nella home Yu-Gi-Oh!: scegli il tuo deck, quello dell'avversario e chi inizia.
- Duello con le regole applicate dal motore di EDOPro: Draw, Main, Battle ed End Phase, catene,
  evocazioni (anche Fusion, Synchro, Xyz, Link, Pendulum), effetti e Life Points.
- Tavolo con zone, Extra Monster Zone, mano, Cimitero, bandite ed Extra Deck; le carte giocabili sono illuminate.
- Finestre di scelta per bersagli, catene, zone, posizione, effetti, dichiarazioni; la scelta si può
  ridurre per guardare il tavolo e riaprire.
- Cronologia del duello (menu in alto a destra), schermata di fine duello con "Rigioca".
- Avversario fermo (pesca e passa) in questa prima versione.
- Il motore, il database e gli effetti delle carte (circa 10 MB) si scaricano solo al primo duello e restano in cache.

### v24 — Prova del motore di duello (sperimentale)
- Nuova pagina di prova `lab/duel-test.html`: verifica se il motore delle regole di EDOPro
  (ocgcore compilato in WebAssembly) funziona sul dispositivo.
- Usa i deck salvati in Combo Lab; due bot giocano qualche turno a caso per controllare regole e script.
- Non cambia nulla nell'app.

## 19 novembre 2026

### v23 — Temi grafici e nuova icona
- Impostazioni → **Temi**: un tema per Yu-Gi-Oh! e uno per Magic, che cambia insieme al gioco scelto.
- Tre temi: **Millennium** (nero e oro), **Arcano** (viola e blu notte), **Neon** (stile Duel Disk).
- Ogni tema ha il suo font per i titoli e un motivo di sfondo leggero.
- Animazioni: ingresso delle schermate, comparsa degli elenchi e delle nuove carte nello schema, pulsanti che rispondono al tocco
  (disattivate se il dispositivo chiede di ridurre il movimento).
- Nuova icona dell'app.

### v22 — Magic: ricerca anche per nome italiano
- Le carte Magic si possono cercare anche col nome italiano (es. "fulmine" trova Lightning Bolt).
- La carta viene salvata in inglese (testo Oracle), con il nome italiano come nome secondario.

## 18 novembre 2026

### v21 — Miniatura delle combo "ad anello"
- Se in una combo ogni carta riceve una freccia (la combo torna su una carta iniziale),
  come carta di partenza si usa quella da cui parte il passo 1: la miniatura e gli Starter ora compaiono.
- Se l'artwork di una miniatura non si carica, viene usata l'immagine piccola della carta.

### v20 — Etichette delle frecce non più tagliate
- Il testo dell'azione e della nota sulle frecce si vede per intero: se è lungo va a capo invece di finire con "…".

### v19 — Doppio clic per aggiungere una carta alla combo
- Nello schema delle combo Yu-Gi-Oh!, doppio clic (computer) o doppio tocco (telefono)
  in un punto vuoto apre la ricerca e mette la carta scelta proprio in quel punto.

### v18 — Sezione Magic: The Gathering (Modern)
- In alto nella home si sceglie il gioco: **Yu-Gi-Oh!** o **Magic**.
- Magic: deck building nel formato **Modern**, con dati e immagini da Scryfall.
- Main Deck (60+) e Sideboard (fino a 15); massimo 4 copie per carta, terre base senza limite.
- Carte bandite o non legali in Modern segnalate (legalità aggiornata ogni 3 giorni).
- Curva di mana, colori e costo medio del Main Deck.
- Test mano da 7 carte con "Mulligan / nuova mano" e "Pesca 1".
- Import incollando una lista (formato Arena/MTGO, es. "4 Lightning Bolt") ed export in testo.
- Ricerca per leggere una carta Magic; trascinamento, anteprima col mouse e sincronizzazione come per Yu-Gi-Oh!.

### v17 — Indicatore "Salvato"
- Dentro ogni combo e ogni deck, in alto a destra, compare lo stato del salvataggio:
  **Salvataggio…**, **✓ Salvato**, **Offline**, **Non sincronizzato**.
- Toccandolo si apre l'account; in caso di errore riprova la sincronizzazione.
- Il salvataggio resta automatico e istantaneo.

### v16 — Formati Moderno ed Edison, ricerca nella scheda Deck
- Ogni deck ha un **formato**: **Moderno** (banlist TCG aggiornata) o **Edison**.
- **Edison**: la ricerca mostra solo le carte del formato; banlist del 1° marzo 2010
  (43 Proibite, 70 Limitate, 19 Semi-Limitate); avviso per le carte uscite dopo il 2010.
- Il formato si sceglie alla creazione e all'import `.ydk`, e si può cambiare dal deck.
- Nella scheda **Deck** della home: barra per cercare una carta e leggerne l'effetto;
  i deck sono raggruppati per formato.

### v15 — Pulsante "Nuova combo" più in basso su iPhone
- Ridotto lo spazio sopra la barra Home di iOS; su computer nessun cambiamento.

### v14 — Ricerca carte più tollerante
- Spazi, trattini e simboli vengono ignorati: "blue eyes" trova "Blue-Eyes…",
  "ash blossom joyous" trova "Ash Blossom & Joyous Spring".
- Vale per il database, per le carte del deck e per la ricerca delle combo.

### v13 — Lente per consultare una carta
- Nella pagina del deck, la lente apre una ricerca in sola lettura: si legge l'effetto
  e con "Indietro" si torna ai risultati.

### v12 — Carte in inglese
- Nomi ed effetti delle carte in inglese (testo originale TCG), disponibile per tutte le carte.
- Le carte già salvate vengono convertite; il nome italiano resta come nome secondario.
- La ricerca accetta anche i nomi italiani.
- L'italiano resta selezionabile dalle impostazioni.

### v11 — Anteprima della carta al passaggio del mouse (computer)
- Immagine grande, statistiche, stato in banlist ed effetto completo.
- Attiva su deck, ricerca, test mano, board e schema delle combo.

### v10 — Carte più grandi su computer
- Solo con schermo largo e mouse: griglia del deck più grande ed effetto al passaggio del mouse.

### v9 — Conferma della password
- Schermate separate "Accedi" e "Crea account"; in registrazione la password va ripetuta.
- Pulsante "Mostra/Nascondi" password.

### v8 — Account e sincronizzazione
- Accesso con email e password.
- Combo e deck sincronizzati tra iPhone e PC; al primo accesso vengono caricati quelli
  già presenti sul dispositivo.
- Funziona anche offline: le modifiche vengono inviate al ritorno della connessione.
- Icona a nuvola nella home con lo stato della sincronizzazione.

### v7 — Banlist TCG
- Banlist TCG scaricata da YGOPRODeck e aggiornata ogni 3 giorni.
- Limite di copie secondo la banlist (Proibita, Limitata, Semi-Limitata); badge sulle carte.
- Avviso per le carte oltre il limite, anche dopo un import.

### v6 — Test mano
- Pesca 5 carte casuali dal Main Deck; "Nuova mano" e "Pesca 1".
- Elenco delle combo che si possono iniziare con la mano pescata.

### v5 — Pulsante X
- Ogni finestra a scomparsa ha una X per chiuderla.

### v4 — Trascinamento delle carte nel deck
- Pressione lunga (o trascinamento col mouse) per riordinare o spostare una copia
  tra Main, Extra e Side; cestino per togliere una copia.

### v3 — Deck building
- Nuova scheda **Deck** con griglia Main / Extra / Side.
- Fusion, Synchro, Xyz e Link vanno da sole nell'Extra Deck; massimo 3 copie per carta.
- Import ed export `.ydk`; backup `.json` con combo e deck.
- Le combo possono essere collegate a un deck: le sue carte compaiono per prime nella ricerca.

### v2 — Piani B, board finale, Riproduci
- Frecce "Piano B" tratteggiate con una condizione (es. "se l'avversario usa Ash Blossom").
- Board finale per ogni combo: terreno, mano, Cimitero, bandite e note sulle interruzioni.
- Modalità **Riproduci**: la combo passo per passo.

### v1 — Prima versione
- Web app installabile su iPhone dalla schermata Home.
- Ricerca carte dal database YGOPRODeck con immagini.
- Schema a blocchi delle combo: carte collegate da frecce con l'azione e il numero del passo.
- Salvataggio sul dispositivo, uso offline, export/import di backup.
