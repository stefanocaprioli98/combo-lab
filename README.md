# Duelist Lab

Web app per studiare le combo di **Yu-Gi-Oh!** con schemi a blocchi, costruire deck e
provare le mani iniziali, con una sezione per il deck building di **Magic: The Gathering**.
Si usa su iPhone (aggiunta alla schermata Home) e su computer.

App non ufficiale, per uso personale. Dati e immagini delle carte da
[YGOPRODeck](https://ygoprodeck.com/api-guide/) (Yu-Gi-Oh!) e [Scryfall](https://scryfall.com/docs/api) (Magic).

Tutte le modifiche sono elencate in [CHANGELOG.md](CHANGELOG.md).

---

## Funzioni

### Combo
- **Schema a blocchi**: ogni carta è un blocco, le frecce indicano l'azione
  (Normal Summon, Cerca dal Deck, Link Summon…) e il numero del passo.
- **Doppio clic / doppio tocco** su un punto vuoto dello schema per aggiungere una carta lì.
- **Piani B**: frecce tratteggiate con una condizione, per le varianti della combo.
- **Board finale**: cosa resta sul terreno, in mano, nel Cimitero e bandito, più le interruzioni.
- **Riproduci**: la combo mostrata un passo alla volta.
- **Starter**: nella home si filtrano le combo per carta di partenza.

### Deck
- Griglia **Main / Extra / Side**, con trascinamento delle carte.
- **Formati**: **Moderno** (banlist TCG aggiornata automaticamente) ed **Edison**
  (carte fino al 2010, banlist del 1° marzo 2010).
- Controllo dei limiti di copie e avvisi per le carte non valide nel formato.
- **Test mano**: 5 carte casuali, con l'elenco delle combo che si possono iniziare.
- Import ed export in formato **`.ydk`**.
- Ricerca rapida per **leggere l'effetto** di una carta.

### Magic: The Gathering
- Si sceglie in alto nella home (**Yu-Gi-Oh! | Magic**).
- Deck building nel formato **Modern**: Main Deck e Sideboard, massimo 4 copie (terre base escluse).
- Avvisi per le carte bandite o non legali in Modern.
- Curva di mana, colori e costo medio; test mano da 7 carte.
- Import incollando una lista (Arena/MTGO) ed export in testo.
- Ricerca carte per nome inglese o italiano.

### Carte
- Ricerca per nome inglese o italiano; spazi, trattini e simboli vengono ignorati.
- Nella ricerca, **tieni premuto** su una carta (tasto destro su computer) per leggerne l'effetto prima di aggiungerla.
- **Filtri** (Yu-Gi-Oh!): Mostri/Magie/Trappole, tipo di mostro, Attributo, Tipo, Livello/Rango/Link, ATK e DEF minimi; nei deck Edison solo carte fino al 2010.
- Testi in inglese (originale TCG); l'italiano è selezionabile nelle impostazioni.
- Su computer, passando il mouse su una carta si vede l'immagine grande con l'effetto.

### Duella (in costruzione)
- Scheda **Duella**: scegli il tuo deck, il deck dell'avversario e chi inizia, poi giochi un duello vero
  con le regole applicate in automatico dal motore di EDOPro.
- Tavolo con zone, mano, Cimitero, carte bandite ed Extra Deck; tocchi una carta illuminata per evocarla,
  attivarla o attaccare; il motore chiede le scelte quando servono (bersagli, catene, zone, posizione).
- Regole automatiche in base al formato del tuo deck: **Moderne** (Master Rule 5) o **Edison** (2010: Damage Step a 7 tempi, priorità degli effetti Ignizione, testi e ruling originali delle carte principali).
- **Annulla** per tornare a prima dell'ultima mossa.
- **Pausa** (⏸) per fermare la CPU durante le sue combo e guardare il campo con calma.
- La CPU **Difficile** prova le sue alternative in un Web Worker separato: il duello resta fluido mentre pensa.
- **Offline**: con "✈️ Prepara per giocare offline" si scarica tutto e si può duellare senza internet (es. in aereo).
- **Qualità grafica** Alta / Media / Bassa: in Alta effetti per ogni tipo di evocazione, striscia con l'illustrazione dei mostri importanti e carte che si spezzano.
- **Bersagli sul campo**: quando un effetto sceglie carte sul campo le tocchi direttamente sul tavolo (mirino rosso).
- **Replay**: le ultime 20 partite si salvano da sole e si possono rivedere con pausa, una mossa avanti e velocità 0,5x–2x.
- **Effetto attivato in arancione**: durante una catena, toccando la carta attivata (o la sua riga nella finestra di risposta) vedi evidenziata la parte del testo che si sta attivando.
- **Campo 3D** (opzione "Vista del campo" nella schermata Duella): il tavolo è in prospettiva, le carte hanno spessore e ombra; "Piatta" lo riporta dritto.
- **Evocazioni e attacchi cinematografici**: i mostri evocati cadono sul tavolo con ombra, onda d'urto e polvere; i mostri importanti (grafica Alta) hanno una scena a tutto schermo prima dello schianto; negli attacchi la visuale si avvicina allo scontro.
- **Particelle WebGL**: scintille, braci e schegge calcolate dalla GPU (evocazioni, impatti, carte distrutte, Magie/Trappole, negazioni, danni ai LP). Piene con grafica Alta, dimezzate con Media, spente con Bassa; se il dispositivo non ha WebGL restano gli effetti normali.
- **Bersagli dell'avversario**: le carte che l'avversario prende di mira o sceglie con un effetto si illuminano con un mirino rosso "BERSAGLIO".
- **Leggi l'effetto** tenendo premuto su una miniatura nelle finestre di scelta (es. carte da aggiungere dal Deck); su computer col tasto destro.
- Tasto **⇄ Inverti** per scambiare il tuo deck con quello dell'avversario.
- **Modalità Test**: scegli le 5 carte della tua mano iniziale e di quella dell'avversario (restano salvate per ogni deck; 🧹 Pulisci le toglie in un colpo).
- **Ruling (Edison e moderno)**: le differenze complicate tra i due formati (tempi del Damage Step, effetti innescati, priorità, ordine in catena, replay…) con esempi, fonti e limiti noti, più le regole uguali che confondono.
- **Modalità Sperimentale**: si vede tutto il campo, tuo e dell'avversario, e si tocca una zona per riempirla: Life Points, mano (fino a 10), mostri, Magie/Trappole, Magia Terreno, Cimitero e carte bandite (scoperte o coperte). Si sceglie la posizione delle carte e se un mostro conta come evocato correttamente; si può cercare e usare qualsiasi carta, anche fuori dal deck.
- **Zone bloccate** segnate con un lucchetto (per esempio da un Mostro Trappola in Edison): toccandole si legge il motivo.
- **Duella Enhanced** (interruttore nella Modalità Sperimentale): la Battle Phase passo per passo, compresi i tempi del Damage Step, con cosa succede e cosa si può attivare in ognuno.
- **Decido io per l'avversario** (interruttore nella Modalità Sperimentale): nel tuo turno scegli tu anche le risposte dell'avversario.
- **Versioni pre-errata**: per 67 carte (Sangan, Witch of the Black Forest, Brionac…) scegli nel deck se nel duello usare l'effetto attuale o quello originale.
- **Campi di battaglia** animati: Vulcano, Abisso, Foresta, Ghiacciaio, Tempesta, Cosmo, Deserto.
- Opzione per far diventare lo sfondo l'illustrazione della **Magia Terreno** attiva (due metà unite da una fascia di nuvole se ce ne sono due); quando lascia il campo si crepa e si frantuma come vetro.
- Chi inizia: tu, l'avversario o **Roll the Dice**; animazioni e suoni (regolabili nelle impostazioni).
- Avversario controllato dalla CPU: **Fermo**, **Facile**, **Normale** o **Difficile** (prova le mosse sul motore prima di sceglierle).

### Amici
- Scheda **Amici**: elenco degli amici con **ON** (app aperta) o **OFF**.
- Ingranaggio della scheda: il tuo codice, link d'invito, aggiungi con il codice, nome, richieste, rimozione e status **nascosto**.
- Serve un account. Se un amico chiude l'app di colpo, passa a OFF entro circa 3 minuti e mezzo.

### Aspetto
- Impostazioni → Temi: **Millennium**, **Arcano** o **Neon**, scelti separatamente per Yu-Gi-Oh! e per Magic.
- Font dei titoli e motivo di sfondo diversi per ogni tema, animazioni leggere.

### Salvataggio e account
- Tutto viene salvato **automaticamente** sul dispositivo; l'app funziona anche offline.
- Con un **account** (email e password) combo e deck si sincronizzano tra i dispositivi.
- Backup manuale: Impostazioni → Esporta / Importa.

---

### Laboratorio (sperimentale)
- `lab/duel-test.html`: prova veloce del motore delle regole di EDOPro ([ocgcore](https://github.com/edo9300/ygopro-core),
  via [ocgcore-wasm](https://github.com/n1xx1/ocgcore-wasm)) nel browser, con i dati e gli script delle carte di
  [Project Ignis](https://github.com/ProjectIgnis). Serve a capire se un simulatore di duello può funzionare sul dispositivo.

## Come si usa

### Su iPhone
1. Apri l'indirizzo dell'app in **Safari**.
2. Condividi → **Aggiungi alla schermata Home**.
3. Apri l'app dall'icona. Gli aggiornamenti arrivano da soli alla riapertura.

### Su computer
Apri lo stesso indirizzo in Chrome o Edge.

### Sincronizzare i dispositivi
Tocca la nuvola in alto nella home e accedi con lo stesso account su ogni dispositivo.

---

## Come è fatta

| Parte | Tecnologia |
|---|---|
| App | HTML, CSS e JavaScript, senza framework (`index.html`, `style.css`, `app.js`) |
| Uso offline | Service worker (`sw.js`) |
| Pubblicazione | GitHub Pages, dal branch `main` |
| Dati delle carte e banlist TCG | API pubblica di YGOPRODeck |
| Carte Magic e legalità | API pubblica di Scryfall |
| Account e sincronizzazione | Firebase Authentication + Cloud Firestore (piano gratuito) |
| Simulatore di duello | `duel.js` (+ `arena.js` per i campi di battaglia) + motore ocgcore di EDOPro in WebAssembly (`engine/`, da [ocgcore-wasm](https://github.com/n1xx1/ocgcore-wasm)); database, script e testi delle carte di [Project Ignis](https://github.com/ProjectIgnis), letti con sql.js |

I dati di ogni utente sono salvati in Firestore sotto `users/<id utente>/` e le regole
di sicurezza permettono a ogni account di leggere e scrivere solo i propri dati.
Gli amici (`friends.js`) usano le raccolte `social`, `codes`, `friendships` e `presence`. Le loro regole sono in
`firestore.rules`: il file non si pubblica da solo, va copiato in Firebase → Firestore Database → Regole.
Il progetto Firebase è condiviso con Magic Lab 3D: il file contiene anche le sue regole (raccolte `mlab…`), da non togliere.
La configurazione Firebase presente nel codice identifica il progetto e non dà accesso ai dati.

### Provarla in locale
```
python -m http.server 8765
```
poi apri http://localhost:8765

### Quando si modifica l'app
Aumentare `VERSION` in `sw.js`, così i dispositivi scaricano la nuova versione,
e aggiungere una voce in `CHANGELOG.md`.
