/* Duelist Lab — Guida alle regole: Edison (marzo 2010) e moderne (Master Rule 5).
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
const N = 'https://edisonformat.net/rules/compendium/';
const S_RULE = ['https://edisonformat.net/data/pdf/RULE.pdf', 'Regolamento 7.0, 2010 (ufficiale Konami)'];
const S_RB10 = ['https://img.yugioh-card.com/en/downloads/rulebook/SD_RuleBook_EN_10.pdf', 'Regolamento 10 (ufficiale Konami)'];
const S_KDS = ['https://www.yugioh-card.com/eu/play/damage-step-rules/', 'Damage Step di oggi (ufficiale Konami)'];
const S_BP = ['https://www.edisonformat.com/battle-phase.html', 'Battle Phase (edisonformat.com, community)'];
const S_DIFF = ['https://www.edisonformat.com/edison-rule-differences.html', 'Differenze Edison (edisonformat.com, community)'];
const S_ERR = ['https://www.edisonformat.com/functional-errata.html', 'Errata (edisonformat.com, community)'];
const net = (p, n) => [N + p, `${n} (edisonformat.net, community)`];
const S_IGN = net('Ignition-Priority', 'Priorità Ignizione'), S_TRIG = net('Trigger-Locations', 'Trigger Locations'), S_SUB = net('Damage-Substeps', 'Tempi del Damage Step'),
  S_SEGOC = net('SEGOC-And-Early-Trigger', 'Ordine dei trigger'), S_PHASE = net('Phase-Triggers', 'Effetti di fase'), S_DISC = net('End-of-Turn-Discard', 'Scarto di fine turno'),
  S_LP = net('Paying-Life-Points', 'Pagare Life Points'), S_CTRL = net('Changing-Control', 'Cambio di controllo'), S_ZERO = net('Zero-ATK-monsters', 'Mostri con 0 ATK'),
  S_BPN = net('Battle-Phase', 'Battle Phase');
const TIMES = [
  ['Inizio', '<b>1</b> · Catastor si attiva qui', '<b>1</b> · uguale'],
  ['Si scopre il mostro', '<b>2</b> · il FLIP non parte ancora', '<b>2</b>'],
  ['Prima del calcolo', '<b>3</b> · Ehren; ultime Magie/Trappole che cambiano ATK/DEF', '<b>2</b> · Ehren; ultimi effetti che cambiano ATK/DEF, anche Honest'],
  ['Calcolo dei danni', '<b>4</b> · ancora Honest e Kalut', '<b>3</b> · solo effetti che dicono "durante il calcolo dei danni"'],
  ['Danno inflitto', '<b>5</b> · Airknight, Don Zaloog, Tragoedia', '<b>4</b> · uguale'],
  ['FLIP e "dopo il calcolo"', '<b>6</b> · Ryko, D.D. Warrior Lady', '<b>4</b> · insieme agli effetti del danno'],
  ['Fine', '<b>7</b> · i mostri distrutti vanno al Cimitero', '<b>5</b> · uguale']
];
const S_OPT = ['https://yugipedia.com/wiki/Hard_once_per_turn', 'Once per turn (Yugipedia)'];
const S_CORE = ['https://github.com/edo9300/ygopro-core', 'motore di EDOPro'];
const S_FAQ_REVEAL = ['https://www.db.yugioh-card.com/yugiohdb/faq_search.action?ope=5&fid=20844&request_locale=ja', 'FAQ 20844 (ufficiale Konami, database OCG giapponese)'];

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
  const diffs = () => `
  <h3>Edison e moderno: le differenze che contano</h3>
  <p class="muted small">Solo le regole complicate. Accanto a ogni fonte trovi se è <b>ufficiale Konami</b> o della <b>community</b>:
  molte regole del 2010 non sono scritte nel regolamento e le conosciamo dai ruling raccolti dai siti Edison.</p>

  <details open><summary>Il mostro FLIP che non è più sul campo (Ehren e Ryko)</summary>
    <p>In Edison un effetto che si è innescato si attiva <b>anche se la carta ha già cambiato posto</b>. Nel moderno un mostro scoperto in
    battaglia non attiva il suo effetto se ha lasciato la Zona Mostri prima della fine del calcolo dei danni.</p>
    ${ex(`${card(44178886, 'Ehren, Lightsworn Monk')} attacca ${card(21502796, 'Ryko, Lightsworn Hunter')} coperto. Tempo 2: Ryko viene scoperto. Tempo 3: Ehren lo
      rimette nel Deck. Tempo 6: il FLIP di Ryko <b>si attiva dal Deck</b>, può distruggere una carta e manda 3 carte al Cimitero.`,
      `Ehren rimette Ryko nel Deck prima del calcolo dei danni: il FLIP <b>non si attiva</b>.`)}
    ${src(S_TRIG, ['https://yugipedia.com/wiki/Damage_Step', 'Damage Step (Yugipedia, community)'])}
  </details>

  <details><summary>Damage Step: 7 tempi contro 5</summary>
    <div class="rg-table">
      <div class="rg-h"><span></span><b class="ed">Edison</b><b class="mod">Moderno</b></div>
      ${TIMES.map(([k, a, b]) => `<div class="rg-r"><span>${k}</span><div>${a}</div><div>${b}</div></div>`).join('')}
    </div>
    <p><b>Danno e FLIP sono separati.</b> In Edison gli effetti che scattano con il danno si attivano al tempo 5, i FLIP e quelli "dopo il
    calcolo dei danni" al 6: sono <b>due catene diverse</b>. Nel moderno si attivano tutti nello stesso momento.</p>
    ${ex(`${card(18036057, 'Airknight Parshath')} attacca Ryko coperto: prima peschi (tempo 5), poi, in un'altra catena, si attiva Ryko (tempo 6).`,
      `La pescata di Airknight e il FLIP di Ryko vanno nella stessa catena.`)}
    <p><b>Una catena sola.</b> In Edison, dal tempo 4 in poi, si può costruire di norma <b>una sola catena per tempo</b>.</p>
    ${src(S_BP, S_SUB, S_KDS)}
  </details>

  <details><summary>Honest e Kalut: anche durante il calcolo dei danni</summary>
    <p>Magie e Trappole che cambiano ATK/DEF si usano solo fino a prima del calcolo dei danni, in tutti e due i formati. Cambia la regola
    per gli Effetti Rapidi dei mostri.</p>
    ${ex(`${card(37742478, 'Honest')} e ${card(85215458, 'Blackwing - Kalut the Moon Shadow')} si possono usare ai tempi 1 e 3 <b>e anche al 4</b>, quando
      l'avversario non può più rispondere con ${card(55713623, 'Shrink')}.`,
      `Solo prima del calcolo dei danni: l'avversario può sempre rispondere con Shrink.`)}
    ${src(S_BP, ['https://yugipedia.com/wiki/Card_Rulings:Honest', 'Ruling di Honest (Yugipedia, community)'])}
  </details>

  <details><summary>Priorità: effetto Ignizione subito dopo un'evocazione</summary>
    <p>In Edison, se la tua evocazione non fa partire una catena, puoi attivare un effetto Ignizione <b>prima che l'avversario risponda</b>.
    Vale per qualsiasi tuo effetto Ignizione, <b>anche dal Cimitero</b>, non solo per quello del mostro evocato.</p>
    ${ex(`Evochi ${card(9596126, 'Chaos Sorcerer')} e attivi subito il suo effetto: ${card(29401950, 'Bottomless Trap Hole')} può solo rispondere in catena.
      Oppure evochi un mostro e attivi ${card(33420078, 'Plaguespreader Zombie')} dal Cimitero prima di ${card(53582587, 'Torrential Tribute')}.`,
      `L'avversario può rispondere all'evocazione prima che tu possa usare un effetto Ignizione.`)}
    <p>Se l'evocazione innesca un effetto (per esempio ${C.sangan} usato come materiale Synchro), niente priorità.</p>
    <p class="rg-warn"><b>Fonti in disaccordo:</b> se il mostro evocato ha un suo effetto <b>facoltativo</b> (${card(28985331, 'Armageddon Knight')}), per edisonformat.com
    non hai la priorità; per edisonformat.net puoi rinunciare a quell'effetto e usare un Ignizione. Duelist Lab segue la seconda: in torneo chiedi al judge.</p>
    ${src(S_RULE, S_IGN, S_DIFF)}
  </details>

  <details><summary>Ordine in catena: chi si innesca prima va prima</summary>
    <p>Se due tuoi effetti obbligatori si attivano insieme ma si sono innescati in momenti diversi, in Edison <b>non scegli l'ordine</b>: prima va quello
    innescato prima. Lo stesso per i facoltativi.</p>
    ${ex(`Tributi ${C.sangan} per ${card(9748752, 'Caius the Shadow Monarch')}: Sangan è per forza l'anello 1 e Caius l'anello 2.`,
      `Scegli tu quale dei due è l'anello 1.`)}
    ${src(S_DIFF, S_SEGOC)}
  </details>

  <details><summary>Effetti innescati: non importa dove finisce la carta</summary>
    <p>È la stessa regola di Ryko, ma vale ovunque: in Edison l'effetto parte anche se la carta viene bandita, torna in mano o nel Deck prima di attivarsi.</p>
    ${ex(`Scarti ${card(15341821, 'Dandylion')} per ${card(74848038, 'Monster Reincarnation')} e te la riprendi in mano: <b>i 2 Token arrivano lo stesso</b>. E se
      ${card(24508238, 'D.D. Crow')} bandisce ${C.sangan} prima che si attivi, Sangan cerca comunque.`,
      `Dandylion non è più nel Cimitero: niente Token.`)}
    ${src(S_TRIG, S_DIFF)}
  </details>

  <details><summary>Effetti obbligatori di fase: se li neghi, si riattivano</summary>
    <p>Vale per gli effetti obbligatori di una fase, come quelli di fine turno dei Lightsworn e degli Spirit. In Edison, se viene negata l'<b>attivazione</b>,
    l'effetto si attiva di nuovo, finché non si risolve. Se viene negato solo l'<b>effetto</b> (${card(82732705, 'Skill Drain')}), no.</p>
    ${ex(`${card(47297616, 'Light and Darkness Dragon')} nega ${card(95503687, 'Lumina, Lightsworn Summoner')} più volte, perdendo ogni volta 500 ATK e DEF,
      finché non può più negare. Alla fine Lumina si risolve.`,
      `Light and Darkness Dragon nega Lumina una volta e finisce lì.`)}
    ${src(S_DIFF, S_PHASE)}
  </details>

  <details><summary>Scarto di fine turno: quasi nessuno può rispondere</summary>
    <p>In Edison scartare fino a 6 carte è l'<b>ultima azione del turno</b>. Si attivano solo gli effetti obbligatori; in catena a quelli si possono usare solo
    Trappole Contro ed effetti che negano.</p>
    ${ex(`Scarti ${card(52624755, 'Peten the Dark Clown')}: è facoltativo, <b>non si attiva</b>. Scarti ${card(79814787, 'The White Stone of Legend')}: è
      obbligatorio, cerca ${card(89631139, 'Blue-Eyes White Dragon')}.`,
      `Si attivano tutti e due.`)}
    ${src(S_DISC, S_DIFF)}
  </details>

  <details><summary>Life Points: non puoi pagare fino a 0</summary>
    ${ex(`Con 800 LP <b>non puoi</b> attivare ${card(87910978, 'Brain Control')}: il costo ti porterebbe a 0.`,
      `Puoi pagare gli ultimi 800 LP (e perdi il duello).`)}
    ${src(S_LP, S_DIFF)}
  </details>

  <details><summary>Cambiare posizione a un mostro appena rubato</summary>
    <p>Non puoi cambiare posizione a un mostro evocato in questo turno. In Edison questo vale solo per i mostri che hai evocato <b>tu</b>.</p>
    ${ex(`Nel tuo turno l'avversario evoca un mostro con ${card(97077563, 'Call of the Haunted')}. Lo prendi con Brain Control: <b>puoi</b> cambiargli posizione.`,
      `Non puoi: è stato evocato in questo turno, non importa da chi.`)}
    ${src(S_CTRL)}
  </details>

  <details><summary>0 ATK contro 0 ATK</summary>
    ${ex(`Due mostri in Attacco con 0 ATK <b>si distruggono a vicenda</b>.`, `Non succede niente: un mostro con 0 ATK non distrugge in battaglia.`)}
    ${src(S_DIFF, S_ZERO)}
  </details>

  <details><summary>Mostri Trappola: bloccano due zone</summary>
    ${ex(`${C.apophis} occupa una zona Mostri <b>e</b> una zona Magie/Trappole. Per prenderne il controllo servono libere tutte e due.`,
      `Occupa solo la zona Mostri: la zona Magie/Trappole torna libera.`)}
    ${src(S_DIFF)}
  </details>

  <details><summary>Testi originali: carte che cambiano davvero</summary>
    <p>Nei duelli Edison Duelist Lab usa da solo il testo originale di queste carte: Brain Control, Brionac, Catapult Turtle, Darkness Approaches, Future Fusion,
    Goyo Guardian, Necrovalley, Rescue Cat, Ryko, Sangan, Ultimate Offering. Se vuoi quello di oggi, lo scegli nella scheda della carta dentro al deck.</p>
    ${ex(`${C.brionac}: <b>nessun limite</b> per turno.<br>${C.sangan}: puoi usare subito la carta cercata.<br>
      ${card(87910978, 'Brain Control')}: prende anche un Synchro.`,
      `Brionac: una volta per turno.<br>Sangan: in quel turno non puoi attivare la carta cercata.<br>Brain Control: solo mostri che si possono Evocare Normalmente.`)}
    ${src(S_ERR)}
  </details>

  <h3>Replay dell'attacco (uguale nei due formati)</h3>
  <details><summary>Quando cambia il bersaglio</summary>
    <p>Se dopo la dichiarazione d'attacco, ma <b>prima del Damage Step</b>, cambia il numero di mostri dell'avversario, c'è un <b>replay</b>. Puoi:
    attaccare di nuovo con lo stesso mostro (anche un bersaglio diverso), attaccare con un altro mostro, oppure non attaccare.</p>
    ${same(`Attacchi con ${card(89631139, 'Blue-Eyes White Dragon')} e l'avversario attiva ${card(73915051, 'Scapegoat')}: ora ha altri 4 mostri, quindi scegli di nuovo.
      Se rinunci, Blue-Eyes ha comunque <b>già dichiarato</b> il suo attacco: in quel turno non può più attaccare.`)}
    <p>Dopo un replay l'attacco <b>non è una nuova dichiarazione</b>: ${C.mirror} e ${card(70342110, 'Dimensional Prison')} non si possono più usare.</p>
    <p>Nel Damage Step non c'è replay: se il bersaglio sparisce, l'attacco finisce lì.</p>
    ${src(S_RULE, S_RB10, S_BPN)}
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

  <details><summary>Effetti che si attivano insieme (SEGOC): quasi uguale</summary>
    <p>Quando più effetti a trigger si attivano nello stesso momento, si mettono in catena in questo ordine:
    1) gli obbligatori del giocatore di turno, 2) gli obbligatori dell'avversario, 3) i facoltativi del giocatore di turno,
    4) i facoltativi dell'avversario.</p>
    <p>Dentro ogni gruppo, nel <b>moderno</b> ognuno sceglie l'ordine dei propri effetti. In <b>Edison</b> lo scegli solo se si sono innescati
    nello stesso momento: altrimenti va prima quello che si è innescato prima.</p>
    ${same(`Edison: ${C.sangan} e ${card(63665875, 'Goblin Zombie')} distrutti insieme: scegli tu. Sangan Tributato per ${card(9748752, 'Caius the Shadow Monarch')}:
      Sangan è sempre l'anello 1.`)}
    ${src(S_DIFF, S_SEGOC)}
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

  <details><summary>Mano rivelata: niente effetti che rivelano una carta dalla mano</summary>
    <p>Se la tua mano è <b>rivelata</b> per un effetto dell'avversario, per esempio ${card(34298391, 'Mind Scan')} o
    ${card(34694160, 'The Eye of Truth')}, <b>non puoi attivare</b> gli effetti che si attivano mostrando una carta dalla mano
    ("Puoi rivelare questa carta nella tua mano; …").</p>
    <p>Succede per esempio con i Sacred Beasts nuovi: ${card(96345184, 'Infinity of the Sacred Beasts - Raviel, Lord of Phantasms')},
    ${card(23856331, 'Inferno of the Sacred Beasts - Uria, Lord of Searing Flames')} e
    ${card(50251045, 'Calamity of the Sacred Beasts - Hamon, Lord of Striking Thunder')} non possono usare l'effetto che le rivela
    per aggiungere una carta dal Deck alla mano.</p>
    <p>Mind Scan tiene rivelata la mano dell'avversario solo finché chi la controlla ha una carta "Toon" sul campo o nel Cimitero.
    Duelist Lab applica già questa regola: con la mano rivelata, questi effetti non si possono attivare.</p>
    ${src(S_FAQ_REVEAL)}
  </details>

`;
  const howto = () => `
  <h3>Quanto è preciso Duelist Lab</h3>
  <p>Le regole le applica il motore di EDOPro. Per un deck <b>Edison</b> Duelist Lab accende le regole del 2010 descritte qui sopra; per un deck <b>moderno</b>
  la Master Rule 5. Per provarle passo per passo usa la Modalità Sperimentale con <b>⚔️ Duella Enhanced</b> e <b>🎭 Decido io per l'avversario</b>.</p>
  <details><summary>Cosa non è ancora garantito</summary>
    <p><b>Non lo sappiamo con certezza:</b> ${card(44178886, 'Ehren, Lightsworn Monk')} contro ${card(91133740, 'Snowman Eater')} coperto in Edison. Non ho trovato un ruling del
    2010: Duelist Lab lo fa attivare, come succede con ${card(81306586, 'Nightmare Penguin')}. Nel moderno il ruling dice che non si attiva.</p>
    <p>${card(70902743, 'Red Dragon Archfiend')} in Edison distrugge i mostri in Difesa <b>prima</b> che si attivino i FLIP (ruling UDE, edisonformat.com, Format Library);
    il FLIP del mostro attaccato si attiva lo stesso, in una catena nuova. Yugipedia segnala una revisione successiva del Damage Step che li mette insieme, ma senza data.
    Non ho trovato un ruling su Snowman Eater distrutto così: Duelist Lab lo fa attivare come un FLIP.</p>
    <p><b>Non riprodotto in Edison:</b></p>
    <ul>
      <li>i testi originali di altre carte, per esempio Quickdraw Synchron, Mausoleum of the Emperor, Urgent Tuning, Mark of the Rose,
      Cyber Phoenix, D.D. Survivor, Fortune Lady Light, Black Garden;</li>
      <li>due ${card(68005187, 'Soul Exchange')} nello stesso turno per offrire <b>insieme</b> due mostri avversari come costo di un solo effetto (per un'Evocazione per Tributo si può);</li>
      <li>il divieto di creare di proposito un ciclo infinito.</li>
    </ul>
    <p>Le singole carte usano gli script di oggi: qualche altro ruling del 2010 può essere diverso. Se trovi un caso strano, segnamelo.</p>
  </details>
  <p class="muted small">Questa guida non è un testo ufficiale Konami: in torneo decide il judge. Se i due deck hanno formati diversi, valgono le regole del tuo deck.</p>
`;
  if (part === 'modern') return `<div class="rguide">
  <p class="muted small" style="margin-top:0">Le regole di oggi (Master Rule 5), gli esempi con i tuoi deck moderni e le differenze complicate con Edison.</p>
  ${modern()}
  ${examplesHTML(MOD_EXAMPLES, modDecks, 'moderni')}
  ${common()}
  ${diffs().replace('<details open>', '<details>')}
  ${howto()}
  </div>`;
  return `<div class="rguide">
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
