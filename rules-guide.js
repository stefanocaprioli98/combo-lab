/* Combo Lab — Guida alle regole: Edison (marzo 2010) e moderne (Master Rule 5).
   Le differenze descritte sono quelle che il motore applica davvero nei due formati
   (Edison = Master Rule 1 con le regole TCG; moderno = Master Rule 5). */

const img = id => `https://images.ygoprodeck.com/images/cards_small/${id}.jpg`;
const card = (id, name) => `<span class="rg-card" data-gc="${id}"><img src="${img(id)}" alt="" loading="lazy">${name}</span>`;
const C = {
  yami: card(59197169, 'Yami'), necro: card(47355498, 'Necrovalley'), apophis: card(28649820, 'Embodiment of Apophis'),
  mirror: card(44095762, 'Mirror Force'), mst: card(5318639, 'Mystical Space Typhoon'), vortex: card(69162969, 'Lightning Vortex'),
  dad: card(65192027, 'Dark Armed Dragon'), reborn: card(83764718, 'Monster Reborn'), brionac: card(50321796, 'Brionac, Dragon of the Ice Barrier'),
  rush: card(70046172, 'Rush Recklessly'), sangan: card(26202165, 'Sangan')
};
const ex = (ed, mod) => `<div class="rg-ex"><div class="rg-ed"><b class="rg-lab">Edison</b>${ed}</div><div class="rg-mod"><b class="rg-lab">Moderno</b>${mod}</div></div>`;
const same = html => `<div class="rg-same">${html}</div>`;

const src = (...l) => `<p class="muted small">Fonte: ${l.map(([u, n]) => `<a href="${u}" target="_blank" rel="noopener">${n}</a>`).join(' · ')}</p>`;
const S_BP = ['https://www.edisonformat.com/battle-phase.html', 'Battle Phase in Edison (edisonformat.com)'];
const S_IGN = ['https://edisonformat.net/rules/compendium/ignition-priority', 'Priorità Ignizione (edisonformat.net)'];
const S_OPT = ['https://yugipedia.com/wiki/Hard_once_per_turn', 'Once per turn (Yugipedia)'];
const S_CORE = ['https://github.com/edo9300/ygopro-core', 'motore di EDOPro'];

const ROWS = [
  ['Periodo', 'Regole e carte di marzo 2010 (TCG), prima degli Xyz', 'Regole di oggi (Master Rule 5, dal 2020)'],
  ['Life Points e mano iniziale', '8000 LP, 5 carte', '8000 LP, 5 carte'],
  ['Chi inizia pesca al 1° turno?', '<b class="y">Sì</b>: ha 6 carte nel primo turno', '<b class="n">No</b>: resta con 5'],
  ['Attacco al 1° turno', 'No', 'No'],
  ['Effetto Ignizione dopo un\'evocazione', '<b class="y">Priorità</b>: chi evoca può usarlo subito', '<b class="n">No</b>: prima può rispondere l\'avversario'],
  ['Damage Step', '<b>7</b> tempi', '<b>5</b> tempi'],
  ['Magie Terreno', '<b>Una sola</b> per tutti e due i campi', '<b>Una per giocatore</b>'],
  ['Zone', '5 Mostri, 5 Magie/Trappole, 1 Terreno', 'In più 2 <b>Extra Monster Zone</b> in mezzo; le zone Pendulum sono le Magie/Trappole agli estremi'],
  ['Mostri dall\'Extra Deck', 'Fusion e Synchro in qualsiasi zona Mostri libera', 'Fusion, Synchro e Xyz in qualsiasi Main Monster Zone; Link e Pendulum dall\'Extra Deck solo in Extra Monster Zone o in una zona puntata da un Link'],
  ['Mostri Trappola', 'Occupano anche la loro zona Magie/Trappole', 'Occupano solo la zona Mostri'],
  ['Tipi di mostri', 'Normali, Effetto, Rituali, Fusion, Synchro', 'In più Xyz, Pendulum, Link'],
  ['Testi delle carte', 'Testo "vecchio stile"', 'Testo PSCT (dal 2011): prima dei <b>:</b> quando si attiva, prima del <b>;</b> il costo, dopo l\'effetto'],
  ['Deck, limite di mano', 'Main 40–60, Extra e Side fino a 15; a fine turno massimo 6 carte in mano', 'Uguale']
];

/* esempi con carte dei deck Edison: si mostrano quelli con carte dei tuoi deck Edison (se ne hai) */
const K = (id, name) => ({ id, name });
const X = {
  starlight: K(58120309, 'Starlight Road'), stardust: K(44508094, 'Stardust Dragon'), storm: K(19613556, 'Heavy Storm'),
  dust: K(60082869, 'Dust Tornado'), prison: K(70342110, 'Dimensional Prison'), solemn: K(41420027, 'Solemn Judgment'),
  pwwb: K(63356631, 'Phoenix Wing Wind Blast'), allure: K(1475311, 'Allure of Darkness'), dad: K(65192027, 'Dark Armed Dragon'),
  rftdd: K(27174286, 'Return from the Different Dimension'), relinq: K(64631466, 'Relinquished'), aknight: K(28985331, 'Armageddon Knight'),
  moon: K(14087893, 'Book of Moon'), caius: K(9748752, 'Caius the Shadow Monarch'), trooper: K(85087012, 'Card Trooper'),
  goblin: K(63665875, 'Goblin Zombie'), sangan: K(26202165, 'Sangan'), torrential: K(53582587, 'Torrential Tribute')
};
const k = c => card(c.id, c.name);
const EXAMPLES = [
  { t: 'Starlight Road contro Heavy Storm', cards: [X.starlight, X.storm, X.stardust],
    h: `L'avversario attiva ${k(X.storm)}, che distruggerebbe almeno 2 tue carte (conta anche la stessa Starlight Road).
      Rispondi con ${k(X.starlight)}: Heavy Storm viene annullata e distrutta, non distrugge niente, e puoi Evocare
      ${k(X.stardust)} dall'Extra Deck.` },
  { t: 'Dust Tornado in risposta a Heavy Storm', cards: [X.dust, X.storm],
    h: `Se l'avversario attiva ${k(X.storm)} e la tua ${k(X.dust)} verrebbe distrutta comunque, attivala in risposta: risolve per
      prima e distrugge una sua Magia/Trappola. Attenzione: la carta che poi Setti con Dust Tornado viene distrutta da Heavy
      Storm, che risolve dopo.` },
  { t: 'Distruggere una Trappola Normale non la ferma', cards: [X.prison, X.dust, X.solemn],
    h: `Attacchi e l'avversario attiva ${k(X.prison)}. Se rispondi con ${k(X.dust)} su Dimensional Prison, la distruggi, ma
      Dimensional Prison era già attivata: <b>risolve lo stesso</b> e bandisce il tuo mostro. Per fermarla serve negarne
      l'attivazione, per esempio con ${k(X.solemn)}.` },
  { t: 'I costi restano pagati', cards: [X.solemn, X.pwwb],
    h: `${k(X.solemn)}: dimezzare i LP è il costo. Se l'avversario nega la tua Solemn con un'altra Solemn, i LP li hai persi
      comunque. Lo stesso con ${k(X.pwwb)}: la carta scartata (costo) resta nel Cimitero anche se Phoenix Wing viene negata.` },
  { t: 'Allure of Darkness: bandire non è un costo', cards: [X.allure],
    h: `${k(X.allure)} non ha costo: peschi 2 carte e <b>dopo</b> bandisci 1 mostro OSCURITÀ dalla mano. Se non ne hai,
      mandi al Cimitero tutta la mano. Se Allure viene negata, non peschi e non perdi niente.` },
  { t: 'Dark Armed Dragon e Relinquished: evocati correttamente', cards: [X.dad, X.allure, X.rftdd, X.relinq, X.aknight],
    h: `Se bandisci ${k(X.dad)} dalla mano con ${k(X.allure)}, ${k(X.rftdd)} non può riportarlo in campo: non era mai stato
      evocato col suo effetto. Lo stesso per ${k(X.relinq)} mandato al Cimitero da ${k(X.aknight)}: non è stato Evocato tramite
      Rituale, quindi non si può rianimare.` },
  { t: 'Sangan e Goblin Zombie non perdono il tempismo', cards: [X.sangan, X.goblin, X.aknight],
    h: `${k(X.sangan)} e ${k(X.goblin)} sono <b>obbligatori</b>: se li usi come materiale per una Synchro, o vengono distrutti a metà
      di una catena, cercano sempre. ${k(X.aknight)} invece è facoltativo ("Quando… : puoi"): se l'evocazione non è l'ultima
      cosa successa, per esempio perché l'effetto che lo evoca fa ancora qualcosa dopo, perde il tempismo.` },
  { t: 'Damage Step: Book of Moon, Phoenix Wing, Dust Tornado', cards: [X.moon, X.pwwb, X.dust],
    h: `Nessuna di queste si può attivare nel Damage Step: non modificano ATK/DEF. Se vuoi fermare un attacco con
      ${k(X.moon)} o togliere un mostro con ${k(X.pwwb)}, fallo quando l'attacco viene dichiarato (Battle Step).` },
  { t: 'Torrential Tribute: più effetti insieme (SEGOC)', cards: [X.torrential, X.sangan, X.goblin, X.trooper],
    h: `Nel tuo turno ${k(X.torrential)} distrugge il tuo ${k(X.sangan)}, il tuo ${k(X.goblin)} e il ${k(X.trooper)} dell'avversario.
      Vanno in catena prima i tuoi obbligatori (Sangan e Goblin Zombie, nell'ordine che scegli), poi quello obbligatorio
      dell'avversario (Card Trooper). Si risolve al contrario: prima pesca l'avversario, poi cerchi tu.` },
  { t: 'Caius: effetto obbligatorio, anche su sé stesso', cards: [X.caius],
    h: `L'effetto di ${k(X.caius)} quando viene Evocato tramite Tributo è obbligatorio: deve bandire una carta. Se sul campo
      c'è solo lui, bandisce sé stesso. Nel testo vecchio c'è scritto "rimuovi dal gioco": è lo stesso che "bandisci".` }
];

/* ---------- moderno: regole tipiche ed esempi con carte dei deck moderni ---------- */
const M = {
  ash: K(14558127, 'Ash Blossom & Joyous Spring'), called: K(24224830, 'Called by the Grave'), veiler: K(97268402, 'Effect Veiler'),
  imperm: K(10045474, 'Infinite Impermanence'), ogre: K(59438930, 'Ghost Ogre & Snow Rabbit'), droll: K(94145021, 'Droll & Lock Bird'),
  fuwalos: K(42141493, 'Mulcharmy Fuwalos'), purulia: K(84192580, 'Mulcharmy Purulia'), prosperity: K(84211599, 'Pot of Prosperity'),
  superpoly: K(48130397, 'Super Polymerization'), ttt: K(25311006, 'Triple Tactics Talent'), maiden: K(17947697, 'Maiden of White'),
  bewd: K(89631139, 'Blue-Eyes White Dragon'), purge: K(97045737, 'Dominus Purge'), impulse: K(40366667, 'Dominus Impulse'),
  nibiru: K(27204311, 'Nibiru, the Primal Being'), shifter: K(91800273, 'Dimension Shifter'), evenly: K(15693423, 'Evenly Matched'),
  little: K(29301450, 'S:P Little Knight'), terra: K(73628505, 'Terraforming'),
  norden: K(17412721, 'Elder Entity Norden'), phantom: K(30397786, 'Blue-Eyes White Dragon, the White Phantom Beast'),
  sage: K(8240199, 'Sage with Eyes of Blue'), call: K(97077563, 'Call of the Haunted')
};
const MOD_EXAMPLES = [
  { t: 'Ash Blossom su Pot of Prosperity', cards: [M.ash, M.prosperity],
    h: `Attivi ${k(M.prosperity)} e l'avversario risponde con ${k(M.ash)} (aggiungere una carta dal Deck alla mano). Prosperity non ti
      dà niente, ma: le carte bandite dall'Extra Deck restano bandite (costo), hai già usato la tua Prosperity del turno, e
      non puoi pescare con effetti per tutto il turno (quella regola vale dal momento in cui la attivi).` },
  { t: 'Called by the Grave contro Ash Blossom', cards: [M.called, M.ash, M.terra],
    h: `Attivi ${k(M.terra)}, l'avversario risponde con ${k(M.ash)}. Ash è già nel Cimitero (scartarla è il costo), quindi rispondi
      con ${k(M.called)}: risolve per prima, bandisce Ash e ne nega l'effetto. Terraforming risolve normalmente. In più, fino alla
      fine del prossimo turno, le altre Ash dell'avversario hanno gli effetti negati.` },
  { t: 'Super Polymerization: nessuno può rispondere', cards: [M.superpoly, M.ash, M.called],
    h: `In risposta all'attivazione di ${k(M.superpoly)} <b>nessun giocatore</b> può attivare carte o effetti: niente hand trap,
      niente ${k(M.called)}. Ci si può rispondere solo dopo che la Fusion è stata evocata.` },
  { t: 'Effect Veiler: solo nella Main Phase avversaria', cards: [M.veiler],
    h: `Con il testo attuale ${k(M.veiler)} si usa solo durante la Main Phase dell'avversario. Se la usi in risposta a un effetto
      che un mostro attiva <b>sul campo</b>, e quel mostro è ancora scoperto sul campo, l'effetto viene negato. Non funziona
      sugli effetti attivati dalla mano o dal Cimitero: lì non c'è un mostro scoperto da scegliere.` },
  { t: 'Infinite Impermanence: dalla mano o Settata', cards: [M.imperm],
    h: `Dalla mano puoi attivare ${k(M.imperm)} solo se non controlli nessuna carta. Se invece era Settata ed è ancora sul campo
      quando risolve, nega in più le Magie/Trappole nella sua colonna per il resto del turno.` },
  { t: 'Ghost Ogre distrugge, non nega', cards: [M.ogre],
    h: `${k(M.ogre)} distrugge la carta che ha attivato l'effetto, ma <b>non nega l'effetto</b>: se il mostro ha già attivato
      l'effetto, quello risolve lo stesso. Serve a togliere la carta dal campo, non a fermare l'effetto.` },
  { t: 'Droll & Lock Bird: la prima ricerca passa', cards: [M.droll],
    h: `${k(M.droll)} si attiva <b>dopo</b> che l'avversario ha aggiunto una carta dal Deck alla mano (fuori dalla Draw Phase):
      quella carta la tiene. Da lì in poi, per tutto il turno, <b>nessuno dei due</b> può aggiungere carte dal Main Deck alla mano,
      nemmeno tu.` },
  { t: 'Mulcharmy: condizioni e mano a fine turno', cards: [M.fuwalos, M.purulia],
    h: `${k(M.fuwalos)} e ${k(M.purulia)} si attivano solo se non controlli carte, e nello stesso turno puoi attivare un solo altro
      Mulcharmy. Peschi a ogni Evocazione Speciale dal Deck/Extra Deck (Fuwalos) o a ogni evocazione dalla mano (Purulia), ma
      nella End Phase, se hai più carte delle carte dell'avversario + 6, rimetti nel Deck a caso quelle in eccesso.` },
  { t: 'Triple Tactics Talent si accende con le hand trap', cards: [M.ttt, M.ash, M.veiler],
    h: `Se nel tuo turno l'avversario attiva un effetto di un mostro durante la tua Main Phase, per esempio ${k(M.ash)} o
      ${k(M.veiler)}, puoi attivare ${k(M.ttt)}: peschi 2, prendi un suo mostro fino alla End Phase, oppure guardi la sua mano e
      gliene rimetti una nel Deck.` },
  { t: '"Quando": Elder Entity Norden perde il tempismo', cards: [M.norden, M.call],
    h: `${k(M.norden)} dice "<b>Quando</b> questa carta viene Evocata Specialmente: puoi…". Se viene evocato <b>a metà di una
      catena</b> perde il tempismo. Esempio: l'avversario attiva un effetto (anello 1); tu rispondi con ${k(M.call)} su Norden nel
      Cimitero (anello 2). Call risolve per prima ed evoca Norden, ma dopo risolve ancora l'anello 1: l'evocazione non è più
      l'ultima cosa successa e l'effetto di Norden non si attiva. Se invece lo evochi con una Fusion a catena vuota, funziona.` },
  { t: '"Quando": Sage with Eyes of Blue e White Phantom Beast', cards: [M.sage, M.phantom],
    h: `${k(M.sage)} ("Quando questa carta viene Evocata Normalmente: puoi…") di solito funziona: l'Evocazione Normale è l'ultima
      cosa successa, quindi Sage va subito in catena (l'avversario può rispondere, ma Sage si è già attivato). ${k(M.phantom)} ("Quando questa carta viene
      aggiunta dal Deck alla mano: puoi…") invece la perde se viene aggiunta da un effetto che <b>dopo fa ancora qualcosa</b>
      ("…, poi …"), o se la ricerca avviene in un anello che non è l'ultimo a risolvere.` },
  { t: '"Se" non perde il tempismo: Maiden of White', cards: [M.maiden, M.bewd],
    h: `${k(M.maiden)} dice "<b>Se</b> Evochi Specialmente Blue-Eyes White Dragon mentre questa carta è nel Cimitero: puoi…".
      Con "Se" non perde mai il tempismo: anche se ${k(M.bewd)} viene evocato a metà di una catena, Maiden si può attivare dopo.` },
  { t: 'Dominus: dalla mano, ma con un prezzo per tutto il duello', cards: [M.purge, M.impulse],
    h: `${k(M.purge)} (ricerche dal Deck) e ${k(M.impulse)} (Evocazioni Speciali) si attivano anche dalla mano se l'avversario
      controlla una carta. Negano l'effetto, non l'attivazione, e distruggono la carta solo se hai una Trappola nel Cimitero.
      Se le attivi dalla mano, <b>per il resto del duello</b> non puoi attivare effetti di mostri di certi Attributi.` },
  { t: 'Nibiru: si sacrificano anche i tuoi mostri', cards: [M.nibiru],
    h: `${k(M.nibiru)} si attiva quando l'avversario ha evocato 5 o più mostri nel turno. Tributa <b>tutti</b> i mostri scoperti sul
      campo, anche quelli di chi lo usa, poi dà all'avversario un Token con l'ATK/DEF sommati dei mostri tributati.` },
  { t: 'Dimension Shifter: tutto bandito, per tutti', cards: [M.shifter],
    h: `${k(M.shifter)} si attiva solo se il tuo Cimitero è vuoto. Fino alla fine del prossimo turno ogni carta che andrebbe al
      Cimitero viene bandita, <b>per tutti e due i giocatori</b>.` },
  { t: 'Evenly Matched: decide l\'avversario cosa tenere', cards: [M.evenly],
    h: `Alla fine della Battle Phase ${k(M.evenly)} fa bandire coperte all'avversario carte del suo campo finché ne ha quante te.
      <b>È lui a scegliere</b> quali tenere. Dalla mano si attiva solo se non controlli carte.` },
  { t: 'Link ed Extra Monster Zone', cards: [M.little, M.superpoly],
    h: `${k(M.little)} è un Link: dall'Extra Deck va solo in una Extra Monster Zone o in una zona puntata da un tuo Link. Una Fusion
      evocata con ${k(M.superpoly)} invece può andare in qualsiasi zona Mostri normale.` }
];

/* part: 'edison' o 'modern' (scheda Ruling) */
export function rulesGuideHTML(myDecks = [], modDecks = [], part = 'edison') {
  const breve = () => `
  <details open><summary>In breve</summary>
    <div class="rg-table">
      <div class="rg-h"><span></span><b class="ed">Edison</b><b class="mod">Moderno</b></div>
      ${ROWS.map(([k, a, b]) => `<div class="rg-r"><span>${k}</span><div>${a}</div><div>${b}</div></div>`).join('')}
    </div>
  </details>

`;
  const diffs = () => `
  <h3>Le differenze, con esempi</h3>

  <details><summary>1 · Il primo turno: chi inizia pesca?</summary>
    <p>In Edison chi inizia ha la sua Draw Phase normale e pesca: gioca il primo turno con 6 carte.
    Nel moderno chi inizia salta la pescata e gioca con 5. In tutti e due nessuno può attaccare al primo turno.</p>
    ${ex('Inizi tu: peschi e hai 6 carte. L\'avversario al suo primo turno pesca e ne ha 6 anche lui.',
      'Inizi tu: non peschi, hai 5 carte. L\'avversario al suo turno pesca e ne ha 6.')}
    <p class="muted small">In pratica in Edison andare per primi conviene ancora di più: prepari il campo con una carta in più.</p>
  </details>

  <details><summary>2 · Magie Terreno: una per tutto il campo</summary>
    <p>In Edison sul campo può esserci <b>una sola Magia Terreno scoperta in totale</b>. Se ne viene attivata un'altra,
    di chiunque sia, quella di prima viene distrutta. Nel moderno ogni giocatore ha la sua zona Terreno: ce ne possono
    essere due, una per parte.</p>
    ${ex(`Tu hai ${C.yami}. L'avversario attiva ${C.necro}: la tua Yami viene distrutta e resta solo Necrovalley.`,
      `Tu hai ${C.yami}. L'avversario attiva ${C.necro} nella sua zona: restano attive tutte e due. Se tu attivassi un'altra tua Magia Terreno, Yami andrebbe al Cimitero.`)}
    <p class="muted small">Nel duello lo vedi anche dallo sfondo: in Edison c'è una sola Magia Terreno; nel moderno lo schermo si divide in due.</p>
  </details>

  <details><summary>3 · Mostri Trappola: occupano due zone</summary>
    <p>Un Mostro Trappola è una Trappola che, quando si risolve, diventa un mostro. In Edison continua a occupare anche la
    sua zona Magie/Trappole finché resta sul campo come mostro. Nel moderno occupa solo la zona Mostri.</p>
    ${ex(`Attivi ${C.apophis}: diventa un mostro. Occupa una zona Mostri <b>e</b> la zona Magie/Trappole da cui è stata attivata: hai una zona Magie/Trappole in meno finché resta in campo.`,
      `Attivi ${C.apophis}: diventa un mostro e occupa solo una zona Mostri. La sua zona Magie/Trappole torna subito libera.`)}
  </details>

  <details><summary>4 · Extra Deck e zone dei mostri</summary>
    <p>In Edison non esistono le Extra Monster Zone: un Fusion o un Synchro va in qualsiasi zona Mostri libera.
    Nel moderno ci sono 2 Extra Monster Zone al centro, condivise: puoi usarne una sola alla volta.
    Fusion, Synchro e Xyz possono andare anche nelle zone normali; i Link (e i Pendulum scoperti che escono dall'Extra
    Deck) solo in una Extra Monster Zone o in una zona puntata da un Link.</p>
    ${ex(`Synchro Evochi ${C.brionac}: va in qualsiasi zona Mostri libera. Puoi riempire tutte e 5 le zone di Synchro.`,
      `Synchro Evochi ${C.brionac}: puoi metterlo in una zona normale o nella Extra Monster Zone. Un Link invece andrebbe per forza nella Extra Monster Zone o dove punta un altro Link.`)}
    <p class="muted small">Curiosità: dal 2017 al 2020 (Master Rule 4) anche Fusion e Synchro dovevano andare nella Extra Monster Zone. Dal 2020 non più.</p>
  </details>

  <details><summary>5 · Priorità: l'effetto Ignizione dopo un'evocazione</summary>
    <p>Un effetto <b>Ignizione</b> è un effetto di mostro che usi nella tua Main Phase, senza scritto "Effetto Rapido". In Edison,
    se evochi un mostro e l'evocazione non fa partire una catena, puoi attivare <b>subito</b> un effetto Ignizione, prima che
    l'avversario risponda all'evocazione. Nel moderno questa priorità non c'è più.</p>
    ${ex(`Evochi ${card(9596126, 'Chaos Sorcerer')} e attivi subito il suo effetto. L'avversario può rispondere con ${card(29401950, 'Bottomless Trap Hole')},
      ma l'effetto è già in catena e risolve lo stesso.`,
      `Evochi Chaos Sorcerer: l'avversario può attivare subito Bottomless Trap Hole, prima che tu possa usare l'effetto.`)}
    <p>Se invece l'evocazione fa partire un effetto a trigger (per esempio ${C.sangan} usato come materiale Synchro), non puoi mettere
    l'effetto Ignizione in quella catena.</p>
    ${src(S_IGN)}
  </details>

  <details><summary>6 · Damage Step: 7 tempi in Edison, 5 nel moderno</summary>
    <p><b>Edison:</b> 1 inizio · 2 si scopre il mostro coperto · 3 prima del calcolo · 4 calcolo dei danni · 5 dopo il calcolo
    (effetti che scattano con il danno) · 6 effetti FLIP e altri trigger · 7 fine, i mostri distrutti vanno al Cimitero.</p>
    <p><b>Moderno:</b> 1 inizio · 2 prima del calcolo (si scopre il mostro) · 3 calcolo · 4 dopo il calcolo (anche i FLIP) · 5 fine.</p>
    ${same(`${card(26593852, 'Ally of Justice Catastor')} attacca ${card(21502796, 'Ryko, Lightsworn Hunter')} coperto. L'effetto di Catastor si attiva solo
      all'inizio del Damage Step, quando Ryko è ancora coperto: <b>non si attiva</b>. Ryko viene scoperto, si calcolano i danni e
      Ryko perde la battaglia. Solo dopo si attiva il suo effetto FLIP, che può distruggere Catastor.`)}
    ${ex(`${card(37742478, 'Honest')} e ${card(85215458, 'Blackwing - Kalut the Moon Shadow')} si attivano durante il calcolo dei danni (4), quando ${card(55713623, 'Shrink')} non si può più usare.`,
      `Honest e Kalut si attivano prima del calcolo dei danni (1 o 2), come Shrink.`)}
    <p class="muted small">Per vederlo passo per passo accendi <b>⚔️ Duella Enhanced</b> nella Modalità Sperimentale (scheda Duella).</p>
    ${src(S_BP, ['https://yugipedia.com/wiki/Card_Rulings:Ally_of_Justice_Catastor', 'Ruling di Catastor (Yugipedia)'])}
  </details>

  <details><summary>7 · Testi vecchi e testi PSCT</summary>
    <p>Le carte Edison sono state stampate con testi "vecchio stile", spesso ambigui (per esempio "Quando" usato anche per
    effetti che in realtà non perdono il tempismo). Dal 2011 i testi seguono il PSCT: <b>":"</b> separa la condizione,
    <b>";"</b> separa il costo dall'effetto, <b>"Quando…: puoi"</b> e <b>"Se…"</b> hanno significati precisi.
    Le regole sono le stesse: il PSCT le rende solo leggibili. Combo Lab mostra i testi PSCT anche per le carte Edison.</p>
  </details>

  <details><summary>8 · Errata: il testo originale delle carte</summary>
    <p>Negli anni Konami ha cambiato il testo di alcune carte (errata). In Edison si gioca di solito il <b>testo originale</b>
    del 2010. In Combo Lab, nel deck, puoi scegliere per ogni carta la versione Attuale o Originale.</p>
    ${ex(`${C.brionac}: <b>nessun limite</b>, puoi usare l'effetto più volte nello stesso turno (scartando ogni volta).<br>
      ${card(26202165, 'Sangan')}: cerca e basta, <b>nessun limite</b> né divieto sulla carta presa.<br>
      ${card(87910978, 'Brain Control')}: prende <b>qualsiasi</b> mostro scoperto, anche un Synchro.`,
      `Brionac: <b>una volta per turno</b>.<br>Sangan: una volta per turno, e quel turno non puoi attivare la carta che hai preso.<br>
      Brain Control: solo mostri che si possono Evocare Normalmente; niente Synchro né Dark Armed Dragon.`)}
  </details>

`;
  const common = () => `
  <h3>Regole uguali che confondono</h3>

  <details><summary>Catena: l'ultima carta attivata risolve per prima</summary>
    <p>Le carte in catena si risolvono al contrario: l'ultimo anello per primo. Una Magia o Trappola <b>Normale</b> già
    attivata risolve anche se nel frattempo viene distrutta; una <b>Continua</b> o un <b>Equipaggiamento</b> invece no,
    perché devono restare sul campo.</p>
    ${same(`Attacchi. L'avversario attiva ${C.mirror} (anello 1). Tu rispondi con ${C.mst} su Mirror Force (anello 2).
      MST risolve per prima e distrugge Mirror Force, ma <b>Mirror Force risolve lo stesso</b>: i tuoi mostri in Posizione
      d'Attacco vengono distrutti. Per fermarla devi <b>negarne l'attivazione</b>, non distruggerla.`)}
  </details>

  <details><summary>Costo ed effetto</summary>
    <p>Il costo (nel PSCT prima del ";") si paga quando attivi la carta, e resta pagato anche se la carta viene negata.</p>
    ${same(`Attivi ${C.vortex}: scarti 1 carta (costo). Se l'avversario nega l'attivazione, la carta scartata resta nel
      Cimitero e i suoi mostri restano sul campo.`)}
  </details>

  <details><summary>"Evocato correttamente" e rianimare</summary>
    <p>I mostri che si possono evocare solo in un modo speciale (Fusion, Synchro, Rituali, o con "Non può essere Evocato
    Normalmente") possono essere rianimati dal Cimitero solo se prima erano stati <b>evocati correttamente</b>.</p>
    ${same(`${C.dad} si evoca solo con il suo effetto (esattamente 3 mostri OSCURITÀ nel Cimitero). Se lo scarti dalla mano,
      ${C.reborn} non può riportarlo in campo. Se invece era stato evocato col suo effetto e poi distrutto, sì.`)}
    <p class="muted small">Nella Modalità Sperimentale puoi scegliere per ogni mostro se conta come evocato correttamente.</p>
  </details>

  <details><summary>Perdere il tempismo</summary>
    <p>Un effetto facoltativo scritto <b>"Quando… : puoi"</b> si attiva solo se quell'evento è <b>l'ultima cosa successa</b>.
    Se l'evento avviene a metà della risoluzione di una catena, o come costo con altre cose dopo, l'effetto perde il
    tempismo. Gli effetti obbligatori e quelli scritti <b>"Se…"</b> non lo perdono mai.</p>
    ${same(`${C.sangan} dice "Se questa carta viene mandata dal Terreno al Cimitero: aggiungi…". È obbligatorio: si attiva
      sempre, anche se va al Cimitero durante una catena o come materiale per una Synchro.`)}
  </details>

  <details><summary>Damage Step: cosa si può attivare</summary>
    <p>Nel Damage Step si possono attivare solo le Trappole Contro, le carte che modificano direttamente ATK/DEF (fino a prima del
    calcolo dei danni), gli effetti <b>di mostro</b> che negano un'attivazione, e gli effetti che si attivano proprio in quel momento
    (trigger, FLIP, "durante il calcolo dei danni").</p>
    ${same(`${C.rush} (+700 ATK) si può attivare nel Damage Step, ma solo prima del calcolo dei danni. ${C.mst} invece no: se vuoi
      togliere una carta, fallo prima, nel Battle Step.`)}
  </details>

  <details><summary>Effetti che si attivano insieme (SEGOC)</summary>
    <p>Quando più effetti a trigger si attivano nello stesso momento, si mettono in catena in questo ordine:
    1) gli obbligatori del giocatore di turno, 2) gli obbligatori dell'avversario, 3) i facoltativi del giocatore di turno,
    4) i facoltativi dell'avversario. Ognuno sceglie l'ordine dei propri.</p>
  </details>

`;
  const modern = () => `
  <h3>Il moderno: regole tipiche</h3>
  <p class="muted small">Le regole qui sotto esistono anche in Edison, ma nel moderno contano molto di più: hand trap, limiti
  per turno, negazioni e restrizioni sono ovunque.</p>

  <details><summary>Tre tipi di limite per turno</summary>
    <p><b>"Puoi usare questo effetto di X una sola volta per turno"</b> (hard once per turn): vale per il <b>nome</b>. Se usi
    l'effetto di una copia, le altre copie quel turno non possono. Conta anche se l'effetto viene negato.</p>
    <p><b>"Una volta per turno"</b> (soft once per turn): vale per <b>quella copia</b>. Un'altra copia può usarlo; e se la carta
    lascia il campo e ci ritorna, è considerata una carta nuova e può usarlo di nuovo.</p>
    <p><b>"Puoi attivare solo 1 X per turno"</b>: limita l'attivazione della carta stessa (per esempio una Magia), per nome. Se viene
    negata l'<b>attivazione</b>, non conta come attivata: puoi attivarne un'altra. Se viene negato solo l'<b>effetto</b>, il limite è usato.</p>
    ${same(`${k(M.ash)} dice "puoi usare questo effetto una sola volta per turno": se la tua prima Ash viene negata, quel turno non
      puoi usare la seconda.`)}
    ${src(S_OPT)}
  </details>

  <details><summary>"Quando" e "Se": il tempismo</summary>
    <p>Un effetto facoltativo scritto <b>"Quando … : puoi"</b> si attiva solo se quell'evento è stato l'ultima cosa successa;
    se dopo è successo altro (per esempio l'evento era a metà di un effetto o di una catena), <b>perde il tempismo</b>.</p>
    <p>Un effetto scritto <b>"Se … : puoi"</b>, e qualsiasi effetto obbligatorio, <b>non perde mai il tempismo</b>: si attiva
    appena finisce la catena in corso.</p>
    ${same(`"Quando questa carta viene Evocata Normalmente: puoi…" di solito funziona, perché l'evocazione è l'ultima cosa successa.
      Ma un "Quando questa carta viene mandata al Cimitero: puoi…" mandata al Cimitero come costo di un anello che non è l'ultimo
      a risolvere perde il tempismo.`)}
  </details>

  <details><summary>Negare l'attivazione o negare l'effetto</summary>
    <p><b>Negare l'attivazione</b> (es. Solemn Judgment): la carta non risolve e di solito viene distrutta. <b>Negare l'effetto</b>
    (es. Ash Blossom, Dominus): la carta è stata attivata ma non fa niente. In tutti e due i casi il costo resta pagato.</p>
    <p>Il limite per turno invece dipende dal testo. "Puoi <b>usare</b> questo effetto una volta per turno": è usato in tutti e due i
    casi. "Puoi <b>attivare</b> solo 1 X per turno": se è stata negata l'attivazione puoi attivarne un'altra, se è stato negato solo
    l'effetto no.</p>
    ${src(S_OPT)}
  </details>

  <details><summary>Restrizioni: "il turno in cui attivi…"</summary>
    <p>Molte carte moderne hanno frasi come "Non puoi Evocare Specialmente, tranne…, il turno in cui attivi questa carta". Sono
    condizioni dell'attivazione: valgono <b>anche se l'effetto viene negato</b>. Se invece viene negata l'<b>attivazione</b>, la carta non
    conta come attivata e la restrizione non vale. Quelle scritte dentro l'effetto ("…, poi per il resto
    del turno non puoi…") invece non valgono se l'effetto viene negato.</p>
    ${same(`${k(M.prosperity)}: "non puoi pescare carte con effetti il turno in cui attivi questa carta" vale anche se ${k(M.ash)} ne nega
      l'effetto. Se Solemn Judgment ne nega l'attivazione, no.`)}
    ${src(S_CORE)}
  </details>

  <details><summary>Hand trap ed Effetti Rapidi</summary>
    <p>Le hand trap si attivano dalla mano anche nel turno avversario perché sono <b>Effetti Rapidi</b> ("Quick Effect") e lo dicono
    nel testo. Un effetto di mostro normale (Ignizione) si usa solo nella tua Main Phase, a catena vuota,
    e dopo un'evocazione l'avversario può rispondere prima che tu lo attivi.</p>
    <p>Alcune carte non si possono "rispondere": se il testo dice che nessuno può attivare carte o effetti in risposta, niente
    hand trap in quella finestra.</p>
  </details>

`;
  const howto = () => `
  <h3>Come funziona in Combo Lab</h3>
  <p>Le regole le applica il motore di EDOPro. Per un deck <b>Edison</b> si usano le regole del 2010 (Master Rule 1
  con priorità degli effetti Ignizione, pescata al primo turno, una sola Magia Terreno, Mostri Trappola su due zone, niente Extra
  Monster Zone né Pendulum). Per un deck <b>moderno</b>, la Master Rule 5.</p>
  <p class="muted small">Le singole carte usano gli script di oggi, quindi seguono i ruling attuali: in qualche caso sono diversi da
  come si giocava nel 2010. Honest e Kalut in Edison sono corretti per attivarsi durante il calcolo dei danni. Resta una differenza:
  il motore unisce i tempi 5 e 6 del Damage Step in uno solo, quindi un effetto che scatta con il danno e un FLIP finiscono nella stessa
  catena, mentre nel 2010 facevano due catene separate. Inoltre nei tempi 4-7 il motore permette più catene di fila, nel 2010 di norma una.</p>
  <p class="muted small">Questa guida non è un testo ufficiale Konami: le spiegazioni si basano sul motore e su siti della community. In torneo
  decide il judge. Se i due deck hanno formati diversi, valgono le regole del tuo deck.</p>
`;
  if (part === 'modern') return `<div class="rguide">
  <p class="muted small" style="margin-top:0">Le regole di oggi (Master Rule 5). Prima le regole tipiche del moderno, poi gli esempi
  con le carte dei tuoi deck moderni, poi le regole di base che confondono di più.</p>
  ${modern()}
  ${examplesHTML(MOD_EXAMPLES, modDecks, 'moderni')}
  ${common()}
  <h3>Differenze con Edison</h3>
  ${breve().replace('<details open>', '<details>')}
  ${howto()}
  </div>`;
  return `<div class="rguide">
  <p class="muted small" style="margin-top:0">Le regole di marzo 2010. Le regole di base (fasi, catene, costi) sono uguali al
  moderno; cambiano la priorità, i tempi del Damage Step, alcune regole del campo e il primo turno. Qui trovi il riepilogo, ogni differenza con un esempio, gli esempi
  con le carte dei tuoi deck Edison e le regole di base che confondono di più.</p>
  ${breve()}
  ${diffs()}
  ${examplesHTML(EXAMPLES, myDecks, 'Edison')}
  ${common()}
  ${howto()}
  </div>`;
}

function examplesHTML(all, myDecks, fmt) {
  const decksWith = c => myDecks.filter(d => d.ids.has(c.id)).map(d => d.name);
  let list = all.map(e => ({ ...e, decks: [...new Set(e.cards.flatMap(decksWith))] }));
  const mine = myDecks.length ? list.filter(e => e.decks.length) : [];
  if (mine.length) list = mine;
  const ed = fmt === 'Edison';
  return `<h3>${mine.length ? `Esempi con i tuoi deck ${fmt}` : `Esempi con carte ${ed ? 'Edison' : 'moderne'}`}</h3>
  <p class="muted small">${mine.length ? `Situazioni che possono capitare con le carte dei tuoi deck ${fmt}.` : `Situazioni tipiche del formato ${ed ? 'Edison' : 'moderno'}.`}${ed ? ' Le regole valgono uguali anche nel moderno.' : ''}</p>
  ${list.map(e => `<details><summary>${e.t}</summary>${same(e.h)}${e.decks.length ? `<p class="rg-decks">Nei tuoi deck: ${e.decks.map(n => `<b>${n.replace(/[<>&"]/g, '')}</b>`).join(', ')}</p>` : ''}</details>`).join('')}`;
}
