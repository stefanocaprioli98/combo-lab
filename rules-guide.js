/* Combo Lab — Guida alle regole: Edison (marzo 2010) e moderne (Master Rule 5).
   Le differenze descritte sono quelle che il motore applica davvero nei due formati
   (Edison = Master Rule 1 con le regole TCG; moderno = Master Rule 5). */

const img = id => `https://images.ygoprodeck.com/images/cards_small/${id}.jpg`;
const card = (id, name) => `<span class="rg-card"><img src="${img(id)}" alt="" loading="lazy">${name}</span>`;
const C = {
  yami: card(59197169, 'Yami'), necro: card(47355498, 'Necrovalley'), apophis: card(28649820, 'Embodiment of Apophis'),
  mirror: card(44095762, 'Mirror Force'), mst: card(5318639, 'Mystical Space Typhoon'), vortex: card(69162969, 'Lightning Vortex'),
  dad: card(65192027, 'Dark Armed Dragon'), reborn: card(83764718, 'Monster Reborn'), brionac: card(50321796, 'Brionac, Dragon of the Ice Barrier'),
  rush: card(70046172, 'Rush Recklessly'), sangan: card(26202165, 'Sangan')
};
const ex = (ed, mod) => `<div class="rg-ex"><div class="rg-ed"><b>Edison</b>${ed}</div><div class="rg-mod"><b>Moderno</b>${mod}</div></div>`;
const same = html => `<div class="rg-same">${html}</div>`;

const ROWS = [
  ['Periodo', 'Regole e carte di marzo 2010 (TCG), prima degli Xyz', 'Regole di oggi (Master Rule 5, dal 2020)'],
  ['Life Points e mano iniziale', '8000 LP, 5 carte', '8000 LP, 5 carte'],
  ['Chi inizia pesca al 1° turno?', '<b class="y">Sì</b>: ha 6 carte nel primo turno', '<b class="n">No</b>: resta con 5'],
  ['Attacco al 1° turno', 'No', 'No'],
  ['Magie Terreno', '<b>Una sola</b> per tutti e due i campi', '<b>Una per giocatore</b>'],
  ['Zone', '5 Mostri, 5 Magie/Trappole, 1 Terreno', 'In più 2 <b>Extra Monster Zone</b> in mezzo; le zone Pendulum sono le Magie/Trappole agli estremi'],
  ['Mostri dall\'Extra Deck', 'Fusion e Synchro in qualsiasi zona Mostri libera', 'Fusion, Synchro e Xyz in qualsiasi Main Monster Zone; Link e Pendulum dall\'Extra Deck solo in Extra Monster Zone o in una zona puntata da un Link'],
  ['Mostri Trappola', 'Occupano anche la loro zona Magie/Trappole', 'Occupano solo la zona Mostri'],
  ['Tipi di mostri', 'Normali, Effetto, Rituali, Fusion, Synchro', 'In più Xyz, Pendulum, Link'],
  ['Testi delle carte', 'Testo "vecchio stile"', 'Testo PSCT (dal 2011): prima dei <b>:</b> quando si attiva, prima del <b>;</b> il costo, dopo l\'effetto'],
  ['Deck, limite di mano', 'Main 40–60, Extra e Side fino a 15; a fine turno massimo 6 carte in mano', 'Uguale']
];

export function rulesGuideHTML() {
  return `<div class="rguide">
  <h2>📖 Regole: Edison e moderne</h2>
  <p class="muted small" style="margin-top:0">Le regole di base del gioco (fasi del turno, catene, costi, Damage Step) sono uguali nei due formati.
  Cambiano alcune regole del campo e del primo turno. Qui trovi prima un riepilogo, poi ogni differenza con un esempio,
  poi le regole uguali che confondono di più.</p>

  <details open><summary>In breve</summary>
    <div class="rg-table">
      <div class="rg-h"><span></span><b class="ed">Edison</b><b class="mod">Moderno</b></div>
      ${ROWS.map(([k, a, b]) => `<div class="rg-r"><span>${k}</span><div>${a}</div><div>${b}</div></div>`).join('')}
    </div>
  </details>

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

  <details><summary>5 · Testi vecchi e testi PSCT</summary>
    <p>Le carte Edison sono state stampate con testi "vecchio stile", spesso ambigui (per esempio "Quando" usato anche per
    effetti che in realtà non perdono il tempismo). Dal 2011 i testi seguono il PSCT: <b>":"</b> separa la condizione,
    <b>";"</b> separa il costo dall'effetto, <b>"Quando…: puoi"</b> e <b>"Se…"</b> hanno significati precisi.
    Le regole sono le stesse: il PSCT le rende solo leggibili. Combo Lab mostra i testi PSCT anche per le carte Edison.</p>
  </details>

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
    <p>Nel Damage Step si possono attivare solo le Trappole Contro, le carte che modificano direttamente ATK/DEF, e gli
    effetti che negano un'attivazione (più gli effetti che si attivano da soli in quel momento).</p>
    ${same(`${C.rush} (+700 ATK) si può attivare nel Damage Step, fino al calcolo dei danni. ${C.mst} invece no: se vuoi
      togliere una carta, fallo prima, nel Battle Step.`)}
  </details>

  <details><summary>Effetti che si attivano insieme (SEGOC)</summary>
    <p>Quando più effetti a trigger si attivano nello stesso momento, si mettono in catena in questo ordine:
    1) gli obbligatori del giocatore di turno, 2) gli obbligatori dell'avversario, 3) i facoltativi del giocatore di turno,
    4) i facoltativi dell'avversario. Ognuno sceglie l'ordine dei propri.</p>
  </details>

  <h3>Come funziona in Combo Lab</h3>
  <p>Le regole le applica il motore di EDOPro. Per un deck <b>Edison</b> si usano le regole del 2010 (Master Rule 1
  con le impostazioni TCG: si pesca al primo turno, una sola Magia Terreno, Mostri Trappola su due zone, niente Extra
  Monster Zone né Pendulum). Per un deck <b>moderno</b>, la Master Rule 5.</p>
  <p class="muted small">Le singole carte usano gli script di oggi, quindi seguono i ruling attuali di ogni carta: in qualche caso
  raro sono diversi da come si giocava nel 2010. Se i due deck hanno formati diversi, valgono le regole del tuo deck.</p>
  </div>`;
}
