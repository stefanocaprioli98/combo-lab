/* ============================================================
   Duella: simulatore di duello Yu-Gi-Oh!
   Motore delle regole: ocgcore di EDOPro (WebAssembly, cartella engine/).
   Dati e script delle carte: Project Ignis (BabelCDB, CardScripts, Distribution).
   Caricato da app.js solo quando si apre un duello. Usa gli helper globali di app.js
   ($, esc, openSheet, closeSheet, dismissSheet, toast, icon).
   ============================================================ */
import createCore, { OcgDuelMode, OcgProcessResult, cardMatchesOpcode } from './engine/index.js';
import { startArena as arenaStart, stopArena as arenaStop, showFieldArt, shatterFieldArt, setArenaPaused } from './arena.js';
import { setFxClock, setFxLevel, fxOn, fxLand, fxImpact, fxEmbers, fxActivate, fxBossEmbers, fxIce, fxHit, fxTrail, fxStrike, fxLift, fxCharge, fxSlow, fxSlash, fxFinisher } from './gl-fx.js';

const RAW = 'https://raw.githubusercontent.com/ProjectIgnis';
const CDB_URL = `${RAW}/BabelCDB/master/cards.cdb`;
const STR_URL = `${RAW}/Distribution/master/config/strings.conf`;
const SCRIPT_URL = `${RAW}/CardScripts/master/`;
const SQLJS = 'https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/';
const ROOT_SCRIPTS = ['proc_unofficial.lua', 'archetype_setcode_constants.lua', 'card_counter_constants.lua', 'cards_specific_functions.lua', 'chain.lua',
  'constant.lua', 'debug_utility.lua', 'deprecated_functions.lua', 'proc_equip.lua', 'proc_fusion.lua', 'proc_fusion_spell.lua',
  'proc_gemini.lua', 'proc_link.lua', 'proc_maximum.lua', 'proc_normal.lua', 'proc_pendulum.lua', 'proc_persistent.lua',
  'proc_ritual.lua', 'proc_rush.lua', 'proc_skill.lua', 'proc_spirit.lua', 'proc_synchro.lua', 'proc_union.lua',
  'proc_workaround.lua', 'proc_xyz.lua', 'utility.lua'];

// luoghi del motore
const L = { DECK: 1, HAND: 2, MZONE: 4, SZONE: 8, GRAVE: 16, REMOVED: 32, EXTRA: 64, OVERLAY: 128 };
const LOC_NAME = { 1: 'Deck', 2: 'Mano', 4: 'Campo', 8: 'Campo', 16: 'Cimitero', 32: 'Bandita', 64: 'Extra Deck', 128: 'Materiale' };
const PHASE_NAME = { 1: 'Draw Phase', 2: 'Standby Phase', 4: 'Main Phase 1', 8: 'Battle Phase', 16: 'Battle Phase', 32: 'Battle Phase',
  64: 'Battle Phase', 128: 'Battle Phase', 256: 'Main Phase 2', 512: 'End Phase' };
const SELECTS = new Set([10, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22, 23, 24, 25, 26, 132, 140, 141, 142, 143]);
const QF = 1 | 2 | 8 | 16 | 32 | 256 | 512 | 1024 | 2048 | 65536 | 8388608 | 1048576 | 262144; // codice, posizione, tipo, livello, rango, ATK, DEF, ATK/DEF originali, materiali, link, carta pubblica, proprietario
const T = { MONSTER: 0x1, SPELL: 0x2, TRAP: 0x4, NORMAL: 0x10, EFFECT: 0x20, FUSION: 0x40, RITUAL: 0x80, SYNCHRO: 0x2000,
  TOKEN: 0x4000, XYZ: 0x800000, PENDULUM: 0x1000000, LINK: 0x4000000 };
const isExtraType = t => (t & (T.FUSION | T.SYNCHRO | T.XYZ | T.LINK)) !== 0;
/* immagini da YGOPRODeck: per le carte nuove il motore usa un numero provvisorio (pre-release),
   quindi per l'immagine si usa il numero ufficiale della carta del deck */
const imgId = new Map();
const imgS = code => `https://images.ygoprodeck.com/images/cards_small/${imgId.get(+code) || code}.jpg`;
const imgL = code => `https://images.ygoprodeck.com/images/cards/${imgId.get(+code) || code}.jpg`;
const imgArt = code => `https://images.ygoprodeck.com/images/cards_cropped/${imgId.get(+code) || code}.jpg`;

/* ---------- dati (caricati una volta) ---------- */
let E = null;            // { core, db, stCard, stSearch, sys }
const cardCache = new Map();
const scripts = new Map();

function loadSqlJs() {
  if (typeof initSqlJs === 'function') return Promise.resolve();
  if (typeof document === 'undefined') {     // dentro il Worker: si carica il file e lo si esegue nello spazio globale
    return fetchOk(SQLJS + 'sql-wasm.js').then(code => { (0, eval)(code + '\n;self.initSqlJs = initSqlJs;'); });
  }
  return new Promise((res, rej) => {
    const s = document.createElement('script');
    s.src = SQLJS + 'sql-wasm.js';
    s.onload = res; s.onerror = () => rej(new Error('sql.js non caricato'));
    document.head.appendChild(s);
  });
}
async function fetchOk(url, as = 'text') {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url.split('/').pop()}`);
  return as === 'buf' ? r.arrayBuffer() : r.text();
}

async function loadData(progress) {
  if (E) return E;
  progress('Avvio il motore delle regole…');
  const corePromise = createCore({ sync: true });
  const strP = fetchOk(STR_URL).catch(() => '');
  progress('Scarico il database delle carte (8 MB, solo la prima volta)…');
  const [core, , buf, strText] = await Promise.all([corePromise, loadSqlJs(), fetchOk(CDB_URL, 'buf'), strP]);
  const SQL = await initSqlJs({ locateFile: f => SQLJS + f });
  const db = new SQL.Database(new Uint8Array(buf));
  const strCols = Array.from({ length: 16 }, (_, i) => `t.str${i + 1}`).join(', ');
  const stCard = db.prepare(`SELECT d.id, d.alias, d.type, d.atk, d.def, d.level, d.race, d.attribute,
    d.setcode & 65535 AS s0, (d.setcode >> 16) & 65535 AS s1, (d.setcode >> 32) & 65535 AS s2, (d.setcode >> 48) & 65535 AS s3,
    t.name, t.desc, ${strCols} FROM datas d JOIN texts t ON t.id = d.id WHERE d.id = ?`);
  const stSearch = db.prepare(`SELECT d.id FROM datas d JOIN texts t ON t.id = d.id
    WHERE t.name LIKE ? AND d.alias = 0 AND (d.type & ${T.TOKEN}) = 0 ORDER BY length(t.name) LIMIT 80`);
  const sys = new Map();
  for (const line of strText.split('\n')) {
    const m = line.match(/^!system (\d+) (.*)$/);
    if (m) sys.set(+m[1], m[2].trim());
  }
  const prep = d => ({
    db: d,
    stCard: d.prepare(`SELECT d.id, d.alias, d.type, d.atk, d.def, d.level, d.race, d.attribute,
      d.setcode & 65535 AS s0, (d.setcode >> 16) & 65535 AS s1, (d.setcode >> 32) & 65535 AS s2, (d.setcode >> 48) & 65535 AS s3,
      t.name, t.desc, ${strCols} FROM datas d JOIN texts t ON t.id = d.id WHERE d.id = ?`),
    stName: d.prepare(`SELECT d.id FROM datas d JOIN texts t ON t.id = d.id WHERE lower(t.name) = lower(?) ORDER BY d.alias = 0 DESC LIMIT 1`)
  });
  const dbs = [prep(db)];
  const bufs = [buf];
  progress('Controllo le carte appena uscite…');
  const extras = await extraDbNames();
  for (const b of await Promise.all(extras.map(n => fetchOk(`${RAW}/BabelCDB/master/${n}`, 'buf').catch(() => null)))) {
    if (b) { try { dbs.push(prep(new SQL.Database(new Uint8Array(b)))); bufs.push(b); } catch {} }
  }
  E = { core: edisonCore(core), db, stCard, stSearch, sys, dbs, SQL, prep, bufs };
  return E;
}
/* carte non ufficiali (versioni pre-errata): il loro database si scarica solo se un deck le usa */
async function loadUnofficial(progress) {
  if (E.unofficial) return;
  progress('Scarico le versioni originali (pre-errata) delle carte…');
  const b = await fetchOk(`${RAW}/BabelCDB/master/cards-unofficial.cdb`, 'buf');
  E.dbs.push(E.prep(new E.SQL.Database(new Uint8Array(b))));
  E.bufs.push(b);
  E.unofficial = true;
  cardCache.clear();
}

/* elenco dei database delle carte nuove (pre-release e release): li cambia Project Ignis a ogni set */
const EXTRA_DBS = ['release-betb.cdb', 'release-dbgv.cdb', 'prerelease-27pp.cdb', 'prerelease-betb-en.cdb', 'prerelease-imph-en.cdb',
  'prerelease-imph.cdb', 'prerelease-mvb1.cdb', 'prerelease-others.cdb', 'prerelease-paso.cdb', 'prerelease-rv02.cdb', 'prerelease-yac1.cdb'];
async function extraDbNames() {
  try {
    const r = await fetch('https://api.github.com/repos/ProjectIgnis/BabelCDB/contents/');
    if (!r.ok) throw new Error();
    const list = (await r.json()).map(x => x.name).filter(n => /^(pre)?release-.*\.cdb$/.test(n) && !/rush/.test(n));
    if (list.length) { try { localStorage.setItem('combolab.duel.dbs', JSON.stringify(list)); } catch {} }
    return list.length ? list : EXTRA_DBS;
  } catch {
    // offline: l'elenco dell'ultima volta (quei file sono già salvati sul dispositivo)
    try { const l = JSON.parse(localStorage.getItem('combolab.duel.dbs') || 'null'); if (Array.isArray(l) && l.length) return l; } catch {}
    return EXTRA_DBS;
  }
}
/* id del motore per una carta cercata per nome (per le carte nuove che hanno un numero provvisorio) */
function idByName(name) {
  if (!name) return 0;
  for (const x of E.dbs) {
    x.stName.bind([name]);
    const id = x.stName.step() ? x.stName.get()[0] : 0;
    x.stName.reset();
    if (id) return id;
  }
  return 0;
}
const needsOriginals = (x, rules, rv) => !!(x.versions && Object.keys(x.versions).length)
  || x.cards.some(c => c > 511000000 && c < 512000000 || (rules === 'edison' && rv >= 3 && ED_ORIG[c]));
/* converte i codici del deck in quelli del motore; restituisce anche i nomi delle carte non trovate */
function resolveDeck(deck, rules, rv) {
  const missing = [], map = new Map();
  const versions = deck.versions || {};
  const conv = code => {
    // versione scelta nel deck (per esempio l'effetto originale, pre-errata)
    const ver = +versions[code] || (rules === 'edison' && rv >= 3 && ED_ORIG[code]);
    if (ver && info(ver)) { imgId.set(ver, +code); return ver; }
    if (map.has(code)) return map.get(code);
    let out = code;
    if (!info(code)) {
      const names = [].concat((deck.names && deck.names[code]) || []);
      out = 0;
      for (const n of names) { const id = idByName(n); if (id) { imgId.set(+id, +code); out = id; break; } }
      if (!out) { missing.push(names[0] || `#${code}`); out = code; }
    }
    map.set(code, out);
    return out;
  };
  const cards = deck.cards.map(conv);
  const hand = (deck.hand || []).map(conv);
  // Modalità Sperimentale: carte già sul campo e nel Cimitero
  let board = null;
  if (deck.board) {
    const b = deck.board, z = x => (x && x.id ? { id: conv(+x.id), pos: x.pos, np: !!x.np } : null);
    const gid = x => +(x && typeof x === 'object' ? x.id : x);
    board = { lp: b.lp, mz: (b.mz || []).map(z), sz: (b.sz || []).map(z), fz: z(b.fz), gy: (b.gy || []).map(x => conv(gid(x))),
      // rivincita e replay ripartono da una situazione già letta: gyNp c'è già
      gyNp: b.gyNp || (b.gy || []).filter(x => x && typeof x === 'object' && x.np).map(x => conv(gid(x))), rem: (b.rem || []).map(z) };
  }
  return { cards, missing: [...new Set(missing)], hand, board };
}

/* dati di una carta dal database (con nome, testo e stringhe degli effetti) */
function info(code) {
  code = +code;
  if (!code) return null;
  if (cardCache.has(code)) return cardCache.get(code);
  let v = null;
  for (const x of E.dbs || [{ stCard: E.stCard }]) {
  const st = x.stCard;
  st.bind([code]);
  if (st.step()) {
    const r = st.getAsObject();
    const isLink = (r.type & T.LINK) !== 0;
    v = {
      data: {
        code: r.id, alias: r.alias, setcodes: [r.s0, r.s1, r.s2, r.s3].filter(Boolean),
        type: r.type, level: r.level & 0xff, attribute: r.attribute, race: BigInt(r.race),
        attack: r.atk, defense: isLink ? 0 : r.def, lscale: (r.level >>> 24) & 0xff, rscale: (r.level >>> 16) & 0xff,
        link_marker: isLink ? r.def : 0
      },
      name: r.name, desc: r.desc || '',
      strs: Array.from({ length: 16 }, (_, i) => r[`str${i + 1}`] || '')
    };
  }
  st.reset();
  if (v) break;
  }
  cardCache.set(code, v);
  return v;
}
const nameOf = code => ((info(code) || {}).name || 'Carta coperta').replace(/ \(Pre-Errata\)$/, '');
const needsScript = c => !(c.data.type & T.TOKEN) && !((c.data.type & T.NORMAL) && !(c.data.type & T.PENDULUM));

/* testo di una descrizione del motore: stringa di sistema o stringa dell'effetto di una carta */
/* traduzione italiana delle domande e dei suggerimenti più frequenti del motore */
const SYS_IT = {
  1: "Evocazione Normale", 2: "Evocazione Speciale", 3: "Evocazione di Scoperta", 7: "Attiva",
  10: "Rimuovi i segnalini", 11: "Paga LP", 12: "Stacca i materiali",
  30: "Si è verificato un replay: continuare l'attacco?", 31: "Attaccare direttamente?", 32: "Condurre un'altra Battle Phase?",
  64: "Gemini", 65: "Usa l'effetto", 66: "Lasciala rivelata",
  90: "Evocazione Normale senza Tributi?", 91: "Usare l'Evocazione Normale aggiuntiva?", 92: "Usare un mostro dell'avversario?",
  93: "Continuare a scegliere i materiali?", 94: "Attivare ora l'effetto di questa carta?", 95: "Usare l'effetto di «%ls»?",
  96: "Usare l'effetto di «%ls» per evitare la distruzione?", 97: "Mettere «%ls» nella Zona Magie & Trappole?", 98: "Applicare un effetto che sostituisce il costo?",
  200: "Usare l'effetto di «%ls» da [%ls]?", 202: "Controllare il terreno?", 203: "Attivare una carta o un effetto?",
  205: "Scegli l'ordine (dall'alto verso il basso)", 206: "Scegli l'ordine degli anelli della catena", 210: "Continuare a selezionare carte?",
  218: "Pagare LP con l'effetto di «%ls» invece?", 219: "Staccare materiali Xyz con l'effetto di «%ls» invece?",
  221: "Attivare l'effetto innescato di «%ls» da [%ls]?", 222: "Attivare un effetto innescato?",
  500: "Scegli i Tributi", 501: "Scegli le carte da scartare", 502: "Scegli le carte da distruggere", 503: "Scegli le carte da bandire",
  504: "Scegli le carte da mandare al Cimitero", 505: "Scegli le carte da far tornare in mano", 506: "Scegli le carte da aggiungere alla mano",
  507: "Scegli le carte da rimettere nel Deck", 508: "Scegli la carta da Evocare Normalmente", 509: "Scegli le carte da Evocare Specialmente",
  510: "Scegli le carte da posizionare", 511: "Scegli i materiali da Fusione", 512: "Scegli i materiali Synchro", 513: "Scegli i materiali Xyz",
  514: "Scegli carte scoperte", 515: "Scegli carte coperte", 516: "Scegli mostri in Posizione di Attacco", 517: "Scegli mostri in Posizione di Difesa",
  518: "Scegli la carta da equipaggiare", 519: "Scegli i materiali Xyz da staccare", 520: "Scegli i mostri di cui prendere il controllo",
  521: "Scegli le carte da sostituire", 526: "Scegli le carte da rivelare", 527: "Scegli le carte da mettere sul terreno",
  528: "Scegli il mostro di cui cambiare posizione", 529: "Scegli una tua carta", 530: "Scegli una carta dell'avversario",
  531: "Scegli i mostri per l'Evocazione tramite Tributo", 532: "Scegli il mostro da cui staccare materiali Xyz", 533: "Scegli i materiali Link",
  534: "Scegli le carte da tenere sul terreno", 549: "Scegli il bersaglio dell'attacco", 550: "Scegli l'effetto da attivare",
  551: "Scegli i bersagli dell'effetto", 552: "Scegli testa o croce", 553: "Scegli il risultato del dado", 554: "Dichiara un tipo di carta",
  555: "Scegli un'opzione", 556: "Scegli l'effetto da applicare", 560: "Scegli", 561: "Scegli la posizione", 562: "Dichiara un Attributo",
  563: "Dichiara un Tipo", 564: "Dichiara il nome di una carta", 565: "Dichiara un numero", 566: "Scegli l'effetto da attivare",
  567: "Dichiara un Livello/Rango", 568: "Scegli la carta da risolvere", 569: "Scegli la zona dove mettere «%ls»",
  570: "Scegli le zone da rendere inutilizzabili", 571: "Scegli la zona in cui spostare la carta", 572: "Scegli le carte su cui mettere un segnalino",
  573: "Aggiungi le carte alla mano", 574: "Manda le carte al Cimitero", 575: "Scegli le carte da annullare",
  576: "Scegli le carte a cui cambiare ATK/DEF", 577: "Scegli le carte a cui applicare l'effetto", 578: "Scegli le carte da collegare come materiale",
  579: "Scegli le carte da far tornare al Cimitero"
};
const LOC_IT = { 1: 'Deck', 2: 'mano', 4: 'Zona Mostri', 8: 'Zona Magie & Trappole', 16: 'Cimitero', 32: 'bandite', 64: 'Extra Deck', 128: 'materiali Xyz', 256: 'Zona Magia Terreno', 512: 'Zona Pendulum' };

/* testo di una descrizione del motore: stringa di sistema (in italiano se possibile) o stringa dell'effetto di una carta.
   I segnaposto %ls diventano, nell'ordine, il nome della carta e il luogo. */
function descText(desc, code, loc) {
  const d = BigInt(desc || 0);
  let s = '';
  if (d === 0n) s = '';
  else if (d < 10000n) s = SYS_IT[Number(d)] || E.sys.get(Number(d)) || '';
  else {
    const c = info(Number(d >> 20n));
    s = (c && c.strs[Number(d & 0xfffffn)]) || (c ? c.name : '');
  }
  if (code) s = s.replace('%ls', nameOf(code));
  if (loc) s = s.replace('%ls', LOC_IT[loc & 0x3ff] || '');
  return s.replace(/\s*\[%ls\]|%ls/g, '').replace(/%d/g, '');
}

async function fetchScripts(list) {
  const todo = [...list].filter(n => !scripts.has(n));
  let i = 0;
  const worker = async () => {
    while (i < todo.length) {
      const n = todo[i++];
      const isCard = /^c\d+\.lua$/.test(n);
      const dirs = !isCard ? ['', 'unofficial/'] : +n.slice(1, -4) >= 100000000 ? ['pre-release/', 'official/', 'pre-errata/'] : ['official/', 'pre-release/', 'pre-errata/'];
      let txt = null;
      for (const d of dirs) { try { txt = await fetchOk(SCRIPT_URL + d + n); break; } catch {} }
      scripts.set(n, txt);
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
}

async function prepareScripts(codes) {
  const need = new Set(ROOT_SCRIPTS);
  const add = code => { const c = info(code); if (c && needsScript(c)) need.add(`c${c.data.code}.lua`); return c; };
  for (const code of codes) { const c = add(code); if (c && c.data.alias) add(c.data.alias); }
  await fetchScripts(need);
  // carte e script citati dagli script dei deck (token, carte evocate da effetti, ecc.)
  const more = new Set();
  for (const [n, txt] of scripts) {
    if (!txt || !/^c\d+\.lua$/.test(n)) continue;
    for (const m of txt.matchAll(/LoadScript\("([^"]+)"\)/g)) more.add(m[1].replace(/^.*[\\/]/, ''));
    for (const m of txt.matchAll(/\b(\d{5,9})\b/g)) {
      const c = info(+m[1]);
      if (c && needsScript(c)) more.add(`c${c.data.code}.lua`);
    }
  }
  await fetchScripts(more);
}

/* ---------- stato del duello ---------- */
let D = null;

/* orologio del duello: a 1x coincide col tempo reale; nel replay (0,5x…2x) rallenta o accelera tutto insieme:
   animazioni, pause tra le mosse, fasce delle fasi, conteggi dei LP */
let TS = 1, vBase = 0, pBase = 0;
const vnow = () => vBase + (performance.now() - pBase) / TS;
function setTimeScale(speed) {
  const v = vnow();
  pBase = performance.now(); vBase = v;
  TS = 1 / speed;
  speedAnims();
}
function speedAnims() {
  if (typeof document === 'undefined' || !document.getAnimations) return;
  try { for (const a of document.getAnimations()) if (a.playbackRate !== 1 / TS) a.playbackRate = 1 / TS; } catch {}
}
const later = (fn, ms = 0) => setTimeout(TS === 1 ? fn : () => { fn(); speedAnims(); }, (+ms || 0) * TS);

const rnd = n => Math.floor(Math.random() * n);
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = rnd(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const r64 = () => (BigInt(Math.floor(Math.random() * 2 ** 32)) << 32n | BigInt(Math.floor(Math.random() * 2 ** 32))) || 1n;
const who = p => p === D.me ? 'Tu' : 'Avversario';

/* ============================================================
   REGOLE EDISON (aprile 2010)
   cfg.rv = versione delle regole con cui è stato giocato un duello: i replay vecchi si rigiocano con le loro.
   Fonti: regolamento Konami 7.0, documenti ufficiali dei ruling 2009-2010, edisonformat.com, edisonformat.net.
   ============================================================ */
const RULES_V = 6;
const ED = {
  MARK: 1n << 50n,               // bit che il motore ignora: serve solo a ritrovare gli interruttori in memoria
  ZERO_ATK: 0x10000000n,         // due mostri con 0 ATK in Attacco si distruggono a vicenda
  REPOS: 0x80000000n,            // posso cambiare posizione a un mostro che questo turno ha evocato l'avversario
  FIRST_TRIGGER: 0x200000000n,   // catene: chi si è innescato prima va prima (Sangan, poi Caius)
  ANY_PLACE: 0x20n,              // un effetto innescato si attiva anche se la carta ha cambiato posto
  IGN_ANYWHERE: 0x400000000n     // priorità Ignizione anche dal Cimitero (Plaguespreader, Malicious)
};
const edisonFlags = rv => rv >= 3 ? OcgDuelMode.MODE_MR1 | ED.MARK | ED.ZERO_ATK | ED.REPOS | ED.FIRST_TRIGGER | ED.ANY_PLACE | ED.IGN_ANYWHERE
  : rv >= 2 ? OcgDuelMode.MODE_MR1 : OcgDuelMode.MODE_MR1 & ~0x100n;

/* Damage Step del 2010: dal timing 4 in poi una sola catena per timing, e il 5 (danno) separato dal 6 (FLIP e "dopo il calcolo").
   Il motore ha gli interruttori per farlo, ma accesi per tutto il duello chiuderebbero le finestre dei timing 1-3:
   qui si accendono solo dopo il timing 3 e si spengono a fine Damage Step. Dipende solo dai messaggi, quindi i replay tornano uguali. */
const ED_LATE = 0x8 | 0x40000000;
const edSwitch = new WeakMap();
let edWhere = null;
function findSwitch(core, h, flags) {
  try {
    const sym = Object.getOwnPropertySymbols(h)[0], at = h[sym].handle >>> 2;
    const U = new Uint32Array(core[Symbol.for('OcgCoreInternal')].module.HEAPU8.buffer);
    const lo = Number(flags & 0xffffffffn), hi = Number(flags >> 32n);
    const ok = (i, o) => { const q = U[at + i]; return q && !(q & 3) && (q >>> 2) + o + 1 < U.length && U[(q >>> 2) + o] === lo && U[(q >>> 2) + o + 1] === hi; };
    if (edWhere && ok(...edWhere)) return (U[at + edWhere[0]] >>> 2) + edWhere[1];
    for (let i = 0; i < 400; i++) for (let o = 0; o < 4000; o++) if (ok(i, o)) { edWhere = [i, o]; return (U[at + i] >>> 2) + o; }
  } catch (e) { console.warn('regole Edison:', e); }
  console.warn('regole Edison: interruttori del Damage Step non trovati, i timing 5 e 6 restano uniti');
  return 0;
}
function edisonCore(core) {
  const U = () => new Uint32Array(core[Symbol.for('OcgCoreInternal')].module.HEAPU8.buffer);
  return Object.assign({}, core, {
    createDuel(o) {
      const h = core.createDuel(o);
      if (h && o.flags & ED.MARK) { const at = findSwitch(core, h, o.flags); if (at) edSwitch.set(h, at); }
      return h;
    },
    duelGetMessage(h) {
      const msgs = [...core.duelGetMessage(h)], at = edSwitch.get(h);
      if (at) for (const m of msgs) {
        if (m.type === 2 && m.hint_type === 1 && Number(m.hint) === 41) U()[at] |= ED_LATE;
        else if (m.type === 114 || m.type === 113 || m.type === 41) U()[at] &= ~ED_LATE;
      }
      return msgs;
    }
  });
}

/* regole che il motore non ha come interruttore, scritte nel suo linguaggio (Lua) */
const EDISON_LUA = `
-- non si può pagare un costo che porta i Life Points a 0
local check_lp=Duel.CheckLPCost
Duel.CheckLPCost=function(tp,val,...)
	if not check_lp(tp,val,...) then return false end
	return val<=0 or check_lp(tp,val+1,...)
end
-- effetti obbligatori di una fase (Lightsworn, Spirit): se viene negata l'ATTIVAZIONE si attivano di nuovo
local e1=Effect.GlobalEffect()
e1:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)
e1:SetCode(EVENT_CHAIN_NEGATED)
e1:SetOperation(function(e,tp,eg,ep,ev,re,r,rp)
	if not (re and re:IsHasType(EFFECT_TYPE_TRIGGER_F) and (re:GetCode()&0xfffff000)==EVENT_PHASE) then return end
	local left,max,code,flag=re:GetCountLimit()
	if not max or max==0 then return end
	if code==0 and flag==0 then re:SetCountLimit(max) else re:RestoreCountLimit(rp) end
end)
Duel.RegisterEffect(e1,0)
-- scarto di fine turno: e' l'ultima azione. Restano solo effetti obbligatori, Trappole Contro ed effetti che negano
local function closed(e,re,tp)
	if re:IsHasType(EFFECT_TYPE_TRIGGER_F+EFFECT_TYPE_QUICK_F) then return false end
	if re:IsHasType(EFFECT_TYPE_ACTIVATE) and re:IsActiveType(TYPE_COUNTER) then return false end
	return not (Duel.GetCurrentChain()>0 and re:IsHasCategory(CATEGORY_NEGATE+CATEGORY_DISABLE))
end
for _,code in ipairs({EVENT_TO_GRAVE,EVENT_REMOVE}) do
	local e2=Effect.GlobalEffect()
	e2:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)
	e2:SetCode(code)
	e2:SetOperation(function(e,tp,eg,ep,ev,re,r,rp)
		if Duel.GetCurrentPhase()~=PHASE_END or not eg:IsExists(function(c) return c:IsReason(REASON_ADJUST) and c:IsReason(REASON_DISCARD) end,1,nil) then return end
		local e3=Effect.GlobalEffect()
		e3:SetType(EFFECT_TYPE_FIELD)
		e3:SetProperty(EFFECT_FLAG_PLAYER_TARGET)
		e3:SetCode(EFFECT_CANNOT_ACTIVATE)
		e3:SetTargetRange(1,1)
		e3:SetValue(closed)
		e3:SetReset(RESET_PHASE+PHASE_END)
		Duel.RegisterEffect(e3,0)
	end)
	Duel.RegisterEffect(e2,0)
end
`;

const EDISON_LUA4 = `
-- un mostro puo' avere una sola Union alla volta; staccandosi torna in Attacco.
-- Solo queste sei salvano il mostro anche dagli effetti, le altre solo dalla battaglia
local full={[67159705]=true, [31768112]=true, [23265594]=true, [65685470]=true, [42940404]=true, [78349103]=true}
local add_union=Auxiliary.AddUnionProcedure
Auxiliary.AddUnionProcedure=function(c,f)
	return add_union(c,f,true,not full[c:GetOriginalCode()])
end
-- se un effetto distrugge insieme il mostro e la Union, la Union non puo' salvarlo
local doomed=nil
local destroy=Duel.Destroy
Duel.Destroy=function(g,...)
	local prev=doomed
	doomed=g
	local ct=destroy(g,...)
	doomed=prev
	return ct
end
local replace=Auxiliary.UnionReplace
Auxiliary.UnionReplace=function(...)
	local f=replace(...)
	return function(e,re,r,rp)
		if (r&REASON_EFFECT)~=0 and type(doomed)=="Group" and doomed:IsContains(e:GetHandler()) then return false end
		return f(e,re,r,rp)
	end
end
-- Soul Exchange vale anche per le Evocazioni Rituali (solo mostri scoperti)
local ritual=Duel.GetRitualMaterial
Duel.GetRitualMaterial=function(tp,...)
	local g=ritual(tp,...)
	g:Merge(Duel.GetMatchingGroup(function(c) return c:IsFaceup() and c:GetFlagEffectLabel(68005187)==tp and c:HasLevel() and c:IsReleasable() end,tp,0,LOCATION_MZONE,nil))
	return g
end
`;

/* carte il cui script segue la regola di oggi. Honest e Kalut nel 2010 si potevano usare prima del calcolo dei danni E durante il calcolo */
const inCalc = t => t.replace('phase~=PHASE_DAMAGE or', '(phase~=PHASE_DAMAGE and phase~=PHASE_DAMAGE_CAL) or')
  .replace('SetProperty(EFFECT_FLAG_DAMAGE_STEP)', 'SetProperty(EFFECT_FLAG_DAMAGE_STEP+EFFECT_FLAG_DAMAGE_CAL)')
  .replace('SetHintTiming(TIMING_DAMAGE_STEP)', 'SetHintTiming(TIMING_DAMAGE_STEP+TIMING_DAMAGE_CAL)');
const ED_SOUL = 68005187;
const EDISON_SCRIPT = {
  'c37742478.lua': inCalc, 'c85215458.lua': inCalc,
  // limiti per turno aggiunti dalle errata
  'c88264978.lua': t => t.replace(/^.*SetCountLimit\(1,id,EFFECT_COUNT_CODE_OATH\).*$/m, '').replace('SetCountLimit(1,{id,1})', 'SetCountLimit(1)'),   // Red-Eyes Darkness Metal Dragon
  'c41006930.lua': t => t.replace('SetCountLimit(1,id)', 'SetCountLimit(1)'),        // Strike Ninja
  'c12538374.lua': t => t.replace(/^\s*e1:SetCountLimit\(1\).*$/m, ''),              // Treeborn Frog
  'c76263644.lua': t => t.replace(/^\s*e3:SetCountLimit\(1\).*$/m, '')               // Destiny End Dragoon
};
/* effetto del timing 5 (subito dopo il calcolo dei danni, in una catena prima dei FLIP): lo script di oggi lo mette al timing 6 */
const afterCalc = (t, cond) => t.replace('e1:SetCode(EVENT_BATTLED)', 'e1:SetProperty(EFFECT_FLAG_DAMAGE_STEP)\n\te1:SetCode(EVENT_CUSTOM+id)')
  .replace(`e1:SetCondition(${cond})`, '').replace('c:RegisterEffect(e1)', `c:RegisterEffect(e1)
	local e0=Effect.CreateEffect(c)
	e0:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_CONTINUOUS)
	e0:SetProperty(EFFECT_FLAG_CANNOT_DISABLE)
	e0:SetCode(EVENT_ADJUST)
	e0:SetRange(LOCATION_MZONE)
	e0:SetCondition(function(e,...)
		return Duel.GetCurrentPhase()==PHASE_DAMAGE and Duel.IsDamageCalculated() and e:GetHandler():GetFlagEffect(id+900000000)==0 and ${cond}(e,...)
	end)
	e0:SetOperation(function(e,tp)
		local rc=e:GetHandler()
		rc:RegisterFlagEffect(id+900000000,RESET_EVENT|RESETS_STANDARD|RESET_PHASE|PHASE_DAMAGE,0,1)
		Duel.RaiseSingleEvent(rc,EVENT_CUSTOM+id,e,0,tp,tp,0)
	end)
	c:RegisterEffect(e0)`);
const onField = (t, rv) => rv < 6 ? t : t.replace(/if chk==0 then(\s+)return (Duel\.GetAttackTarget\(\)~=nil|[^\n]+\n[^\n]+)/, 'if chk==0 then$1return e:GetHandler():IsLocation(LOCATION_MZONE) and ($2)');
/* carte controllate una per una sui testi e sui ruling del 2010 (dalle regole versione 4) */
const EDISON_V4 = {
  // Soul Exchange: POSSO offrire il mostro avversario, non sono obbligato; vale anche se viene coperto
  // Per le Evocazioni per Tributo: ogni carta in mano riceve "puoi offrire anche i mostri scelti da Soul Exchange", cosi' due copie si sommano.
  // (regole versione 4: un solo mostro avversario per evocazione, resta per rivedere i replay della v135)
  'c68005187.lua': (t, rv) => t.replace(/e1:SetCode\(EFFECT_EXTRA_RELEASE\)\s*e1:SetReset\(RESETS_STANDARD_PHASE_END\)\s*tc:RegisterEffect\(e1\)/,
    `e1:SetCode(EFFECT_EXTRA_RELEASE_NONSUM)
		e1:SetValue(1)
		e1:SetReset(RESETS_STANDARD_PHASE_END&~RESET_TURN_SET)
		tc:RegisterEffect(e1)
		tc:RegisterFlagEffect(${ED_SOUL},RESETS_STANDARD_PHASE_END&~RESET_TURN_SET,0,1,tp)
` + (rv >= 5 ? `		if Duel.GetFlagEffect(tp,${ED_SOUL})>0 then return end
		Duel.RegisterFlagEffect(tp,${ED_SOUL},RESET_PHASE|PHASE_END,0,1)
		local e2=Effect.CreateEffect(e:GetHandler())
		e2:SetType(EFFECT_TYPE_SINGLE)
		e2:SetCode(EFFECT_ADD_EXTRA_TRIBUTE)
		e2:SetTargetRange(0,LOCATION_MZONE)
		e2:SetTarget(function(te,c) return c:GetFlagEffectLabel(${ED_SOUL})==tp end)
		e2:SetValue(POS_FACEUP|POS_FACEDOWN)
		local e3=Effect.CreateEffect(e:GetHandler())
		e3:SetType(EFFECT_TYPE_FIELD+EFFECT_TYPE_GRANT)
		e3:SetTargetRange(LOCATION_HAND,0)
		e3:SetTarget(function(te,c) return c:IsMonster() end)
		e3:SetLabelObject(e2)
		e3:SetReset(RESET_PHASE|PHASE_END)
		Duel.RegisterEffect(e3,tp)` : `		local e2=e1:Clone()
		e2:SetCode(EFFECT_EXTRA_RELEASE_SUM)
		tc:RegisterEffect(e2)`)),
  // Red Dragon Archfiend distrugge i mostri in Difesa subito dopo il calcolo dei danni, prima che si attivino i FLIP; Marshmallon agisce nello stesso momento
  'c70902743.lua': (t, rv) => rv < 6 ? t : afterCalc(t, 's.condition1'),
  'c31305911.lua': (t, rv) => rv < 6 ? t : afterCalc(t, 's.condition'),
  // D.D. Warrior Lady, D.D. Warrior, D.D. Assailant: si attivano al momento dei FLIP e solo se sono ancora sul Terreno
  'c7572887.lua': onField, 'c37043180.lua': onField, 'c70074904.lua': onField,
  // My Body as a Shield: non nel Damage Step
  'c69279219.lua': t => t.replace(/^.*SetProperty\(EFFECT_FLAG_DAMAGE_STEP\+EFFECT_FLAG_DAMAGE_CAL\).*$/m, ''),
  // Ancient Fairy Dragon: una volta per turno per copia, e può cercare una Magia Terreno con lo stesso nome
  'c25862681.lua': t => t.replace('SetCountLimit(1,{id,0})', 'SetCountLimit(1)').replace('SetCountLimit(1,{id,1})', 'SetCountLimit(1)')
    .replace(' and not og:IsExists(Card.IsCode,1,nil,c:GetCode())', ''),
  // Armory Arm: danno pari all'ATK che il mostro aveva sul Terreno, anche se lascia il Cimitero
  'c29071332.lua': t => t.replace('bc:CreateEffectRelation(e)', 'local atk=math.max(0,bc:GetPreviousAttackOnField())\n\tDuel.SetTargetParam(atk)')
    .replace('1-tp,bc:GetAttack())', '1-tp,atk)')
    .replace(/function s\.damop\([\s\S]*$/, 'function s.damop(e,tp,eg,ep,ev,re,r,rp)\n\tlocal p,d=Duel.GetChainInfo(0,CHAININFO_TARGET_PLAYER,CHAININFO_TARGET_PARAM)\n\tif d>0 then Duel.Damage(p,d,REASON_EFFECT) end\nend\n'),
  // Swap Frog: ogni copia può riprendere un mostro in mano; l'evocazione in più resta una sola
  'c9126351.lua': t => t.replace('Duel.GetFlagEffect(tp,id)==0 and ', '').replace(' and Duel.IsPlayerCanAdditionalSummon(tp)', '')
    .replace('function s.exop(e,tp,eg,ep,ev,re,r,rp)', 'function s.exop(e,tp,eg,ep,ev,re,r,rp)\n\tif Duel.GetFlagEffect(tp,id)>0 then return end'),
  // Caius: nessun danno se il mostro si bandisce per una sua condizione (Battle Fader, Plaguespreader)
  'c9748752.lua': t => t.replace('Duel.Remove(tc,POS_FACEUP,REASON_EFFECT)', 'local own=tc:IsHasEffect(EFFECT_LEAVE_FIELD_REDIRECT)\n\t\tDuel.Remove(tc,POS_FACEUP,REASON_EFFECT)')
    .replace('if tc:IsLocation(LOCATION_REMOVED) and', 'if not own and tc:IsLocation(LOCATION_REMOVED) and'),
  // Thestalos: danno solo se la carta scartata arriva davvero nel Cimitero
  'c26205777.lua': t => t.replace('if tc:IsMonster() then', 'if tc:IsMonster() and tc:IsLocation(LOCATION_GRAVE) then'),
  // Mind Crush: se la carta non c'è, l'avversario mostra la mano
  'c15800838.lua': t => t.replace(/else\s*local sg=Duel\.GetFieldGroup\(tp,LOCATION_HAND,0\)/, 'else\n\t\tlocal hg=Duel.GetFieldGroup(tp,0,LOCATION_HAND)\n\t\tif #hg>0 then Duel.ConfirmCards(tp,hg) Duel.ShuffleHand(1-tp) end\n\t\tlocal sg=Duel.GetFieldGroup(tp,LOCATION_HAND,0)')
};
/* regole della v132 (replay salvati allora): Honest e Kalut solo durante il calcolo */
const EDISON_CALC = new Set(['c37742478.lua', 'c85215458.lua']);
function edisonScript(key, txt, rv) {
  if (rv >= 3) return EDISON_SCRIPT[key] ? EDISON_SCRIPT[key](txt) : rv >= 4 && EDISON_V4[key] ? EDISON_V4[key](txt, rv) : txt;
  if (!EDISON_CALC.has(key)) return txt;
  return txt.replace('phase~=PHASE_DAMAGE or', 'phase~=PHASE_DAMAGE_CAL or')
    .replace('SetProperty(EFFECT_FLAG_DAMAGE_STEP)', 'SetProperty(EFFECT_FLAG_DAMAGE_STEP+EFFECT_FLAG_DAMAGE_CAL)')
    .replace('SetHintTiming(TIMING_DAMAGE_STEP)', 'SetHintTiming(TIMING_DAMAGE_CAL)');
}
/* carte che in Edison avevano un altro effetto e che hanno la versione originale nel motore: nei duelli Edison si usa quella
   (elenco da edisonformat.com, "Relevant Functional Errata"). Nel deck si può scegliere comunque quella di oggi (versione -1) */
const ED_ORIG = { 87910978: 511002995, 50321796: 511002993, 95727991: 511000228, 80168720: 511003028, 77565204: 511002997, 7391448: 511002994,
  47355498: 511002998, 14878871: 511002992, 21502796: 511003007, 26202165: 511002631, 80604091: 511003023 };

function createDuel(cfg, first, setup) {
  const { core } = E;
  const me = setup ? setup.me : first === 'opp' ? 1 : 0;
  const seed = setup ? setup.seed : [r64(), r64(), r64(), r64()];
  const orders = setup ? setup.orders : {};
  // Life Points e carte in mano iniziali (Modalità Sperimentale: per giocatore)
  const boardOf = p => (p === me ? cfg.mine.board : cfg.opp.board) || null;
  const teamOf = p => {
    const b = boardOf(p), hand = (p === me ? cfg.mine.hand : cfg.opp.hand) || [];
    const lp = b && b.lp > 0 ? Math.min(999999, Math.round(b.lp)) : 8000;
    return { drawCountPerTurn: 1, startingDrawCount: cfg.sandbox && hand.length ? Math.min(10, hand.length) : 5, startingLP: lp };
  };
  const missing = new Set();
  const h = core.createDuel({
    // Edison: regole del 2010 (Master Rule 1 di EDOPro), compresa la priorità degli effetti Ignizione dopo un'evocazione (0x100).
    // I replay salvati prima della v132 (senza cfg.rv) si rigiocano con le impostazioni di allora. Si pesca al primo turno, una sola Magia Terreno per i due campi,
    // niente Extra Monster Zone né Zone Pendulum. Altrimenti le regole attuali (Master Rule 5).
    flags: cfg.rules === 'edison' ? edisonFlags(cfg.rv) : OcgDuelMode.MODE_MR5,
    seed,
    team1: teamOf(0), team2: teamOf(1),
    cardReader: code => { const c = info(code); return c ? c.data : null; },
    scriptReader: name => {
      const key = name.replace(/^.*[\\/]/, '');
      const v = scripts.get(key);
      if (v == null) missing.add(key);
      return v != null && cfg.rules === 'edison' && cfg.rv >= 2 ? edisonScript(key, v, cfg.rv) : v ?? null;
    },
    errorHandler: (type, text) => console.warn('[motore]', text)
  });
  if (!h) throw new Error('Il motore non ha creato il duello');
  core.loadScript(h, 'constant.lua', scripts.get('constant.lua'));
  core.loadScript(h, 'utility.lua', scripts.get('utility.lua'));
  if (cfg.rules === 'edison' && cfg.rv >= 3) core.loadScript(h, 'edison.lua', EDISON_LUA);
  if (cfg.rules === 'edison' && cfg.rv >= 4) core.loadScript(h, 'edison4.lua', EDISON_LUA4);
  let skipped = 0;
  const addDeck = (p, codes) => {
    let main = [], extra = [];
    if (orders[p]) ({ main, extra } = orders[p]);
    else {
      for (const code of codes) {
        const c = info(code);
        if (!c) { skipped++; continue; }
        (isExtraType(c.data.type) ? extra : main).push(c.data.code);
      }
      shuffle(main);
      // le carte messe sul campo o nel Cimitero non stanno più nel Deck
      const b = boardOf(p);
      if (b) for (const x of [...b.mz, ...b.sz, b.fz].filter(Boolean).map(x => x.id).concat(b.gy, b.rem.map(x => x.id))) {
        let i = main.indexOf(+x);
        if (i >= 0) { main.splice(i, 1); continue; }
        i = extra.indexOf(+x);
        if (i >= 0) extra.splice(i, 1);
      }
      const wanted = (p === me ? cfg.mine.hand : cfg.opp.hand) || [];
      if (wanted.length) {
        const top = [];
        for (const code of wanted.slice(0, 10)) {
          const i = main.indexOf(+code);
          if (i >= 0) top.push(main.splice(i, 1)[0]);
        }
        // l'ultima carta aggiunta è quella in cima al Deck: le scelte vanno in fondo all'elenco
        main.push(...top.reverse());
      }
      orders[p] = { main, extra };
    }
    for (const code of main) core.duelNewCard(h, { team: p, duelist: 0, code, controller: p, location: L.DECK, sequence: 0, position: 8 });
    for (const code of extra) core.duelNewCard(h, { team: p, duelist: 0, code, controller: p, location: L.EXTRA, sequence: 0, position: 8 });
  };
  addDeck(me, cfg.mine.cards);
  addDeck(1 - me, cfg.opp.cards);
  // Modalità Sperimentale: carte già sul campo (mostri, Magie/Trappole, Terreno) e nel Cimitero
  for (const p of [0, 1]) {
    const b = boardOf(p);
    if (!b) continue;
    const put = (code, location, sequence, position) => { if (code && info(code)) core.duelNewCard(h, { team: p, duelist: 0, code: +code, controller: p, location, sequence, position }); };
    b.mz.forEach((x, i) => x && put(x.id, L.MZONE, i, x.pos || 1));
    b.sz.forEach((x, i) => x && put(x.id, L.SZONE, i, x.pos || 0xA));
    if (b.fz) put(b.fz.id, L.SZONE, 5, b.fz.pos || 1);
    b.gy.forEach(id => put(id, L.GRAVE, 0, 1));
    b.rem.forEach(x => put(x.id, L.REMOVED, 0, x.pos || 1));
  }
  sandboxProc(core, h, boardOf);
  const lp0 = teamOf(0).startingLP, lp1 = teamOf(1).startingLP;
  D = { h, me, cfg, fx: [], prev: new Map(), prevHand: new Map(), lp: [lp0, lp1], turn: 0, tp: 0, phase: 0, req: null, lastReq: null, hint: '', log: [], over: null,
    mode: null, picks: [], minimized: false, botRetry: 0, missing, busy: false,
    setup: { me, seed, orders }, history: [], checkpoints: [], chainLinks: {} };
  core.startDuel(h);
  if (skipped && !setup) toast(`${skipped} carte non trovate nel database del motore: saltate`);
}

/* Modalità Sperimentale: le carte messe direttamente sul campo o nel Cimitero contano come "evocate correttamente"
   (così i mostri Extra Deck / Rituali / evocabili solo in modo speciale si possono rianimare, e sul campo risultano
   Synchro/Fusion/Xyz/Link/Rituale Evocati), tranne quelli che hai segnato come "non evocati correttamente". */
function sandboxProc(core, h, boardOf) {
  const lines = [];
  for (const p of [0, 1]) {
    const b = boardOf(p);
    if (!b) continue;
    b.mz.forEach((x, i) => { if (x && !x.np && info(x.id)) lines.push(`fix(Duel.GetFieldCard(${p},LOCATION_MZONE,${i}),true)`); });
    for (const [loc, ids, bad] of [['LOCATION_GRAVE', b.gy, b.gyNp || []], ['LOCATION_REMOVED', b.rem, b.rem.filter(x => x.np).map(x => x.id)]]) {
      if (!ids.length) continue;
      const np = {};
      for (const c of bad) np[c] = (np[c] || 0) + 1;
      lines.push(`do local np={${Object.entries(np).map(([c, n]) => `[${+c}]=${n}`).join(',')}} local g=Duel.GetFieldGroup(${p},${loc},0) local tc=g:GetFirst()
  while tc do local k=tc:GetOriginalCode() if np[k] and np[k]>0 then np[k]=np[k]-1 else fix(tc,false) end tc=g:GetNext() end end`);
    }
  }
  if (!lines.length) return;
  const src = `local function st(c)
  if c:IsType(TYPE_FUSION) then return SUMMON_TYPE_FUSION,LOCATION_EXTRA end
  if c:IsType(TYPE_SYNCHRO) then return SUMMON_TYPE_SYNCHRO,LOCATION_EXTRA end
  if c:IsType(TYPE_XYZ) then return SUMMON_TYPE_XYZ,LOCATION_EXTRA end
  if c:IsType(TYPE_LINK) then return SUMMON_TYPE_LINK,LOCATION_EXTRA end
  if c:IsType(TYPE_RITUAL) then return SUMMON_TYPE_RITUAL,LOCATION_HAND end
  return nil
end
local function fix(c,field)
  if not c or not c:IsType(TYPE_MONSTER) then return end
  pcall(function() c:CompleteProcedure() end)
  if field and Debug and Debug.PreSummon then local t,l=st(c) if t then pcall(Debug.PreSummon,c,t,l) end end
end
${lines.join('\n')}`;
  try { core.loadScript(h, 'sandbox_proc.lua', src); } catch (e) { console.warn('sandbox proc', e); }
}

function log(text, cls = '') { D.log.push({ text, cls }); }

/* ---------- ciclo del motore ---------- */
function step(resumeSt) {
  const { core } = E;
  for (let guard = 0; guard < 20000; guard++) {
    let st;
    if (resumeSt !== undefined) { st = resumeSt; resumeSt = undefined; }
    else {
      let msgs;
      if (D.stash) { ({ st, msgs } = D.stash); D.stash = null; }
      else {
        if (D.cfg.steps && D.bp && D.bp.pend && !D.sim && !D.replay && !D.watch) D.state = readState();
        st = core.duelProcess(D.h); msgs = [...core.duelGetMessage(D.h)];
      }
      // Duella Enhanced: ci si ferma nel passo della battaglia appena iniziato, prima che succeda altro
      if (D.cfg.steps && bpHold(msgs)) { D.stash = { st, msgs }; render(); return bpPause(); }
      for (const m of msgs) onMsg(m);
      // pescata manuale: ci si ferma finché non tocchi lo schermo
      if (D.pendingDraw) {
        if (D.replay || D.sim || D.watch || !manualDraw()) D.pendingDraw = null;
        else {
          const s2 = st, myD = D;
          render();
          drawPrompt(() => { if (D === myD) step(s2); });
          return;
        }
      }
    }
    if (D.over || st === OcgProcessResult.END) { render(); return finish(); }
    if (st !== OcgProcessResult.WAITING) continue;
    const req = D.req;
    if (!req) { console.warn('in attesa senza richiesta'); render(); return; }
    // rigioco dopo "Annulla": le risposte registrate vengono rimandate uguali
    if (D.replay && D.replay.length) { send(D.replay.shift()); continue; }
    if (D.replay) { D.replay = null; D.fx = []; D.shownLp = [...D.lp]; D.lpDisp = [...D.lp]; D.lpPend = [0, 0]; D.prevHand = new Map(); D.silent = true; D.uiPhase = D.uiTurn = D.uiTp = undefined; }
    // replay: si rigiocano le scelte registrate, una alla volta, con le animazioni
    if (D.watch) {
      const W = D.watch;
      if (!W.q.length) { render(); return watchEnd(); }
      if (D.paused && !W.one) {
        const s2 = st, myD = D;
        render(); replayBar();
        D.onResume = () => { if (D === myD && !D.over) step(s2); };
        return;
      }
      W.one = false;
      send(W.q.shift()); W.n++;
      if (D.fx.some(f => f.kind !== 'sound')) return afterWatchMove();
      continue;
    }
    const isCpu = req.player !== D.me;
    // pausa: la CPU si ferma prima della prossima mossa e riparte quando togli la pausa
    if (isCpu && D.paused && !D.sim) {
      const s2 = st, myD = D;
      render();
      D.onResume = () => { if (D === myD && !D.over) step(s2); };
      return;
    }
    // la CPU non gioca finché non sono finite le fasce delle fasi e le animazioni in coda:
    // prima il campo pulito, poi Turno › Draw › Standby › Main Phase 1, e solo dopo le sue mosse
    if (isCpu && !D.sim && (D.fx.some(f => f.kind !== 'sound') || fxBusyUntil > vnow() + 30)) {
      const s2 = st, myD = D;
      render();
      later(() => { if (D === myD && !D.over) step(s2); }, Math.max(0, fxBusyUntil - vnow()) + 350);
      return;
    }
    if (isCpu && D.cfg.ai === 'hard' && !D.sim && req.type === 11 && !(D.aiStepTurn === D.turn && (D.aiSteps || 0) > 70)) {
      const bumpSteps = () => { D.aiSteps = (D.aiStepTurn === D.turn ? D.aiSteps || 0 : 0) + 1; D.aiStepTurn = D.turn; };
      // piano già pronto: la prossima mossa si gioca subito
      if (planValid()) {
        const f = idleFind(req, D.cpuPlan.seq[0]);
        if (f) {
          console.debug(`[IA] piano: seguo ${D.cpuPlan.seq[0].split(':').slice(0, 2).join(':')} (restano ${D.cpuPlan.seq.length - 1})`);
          D.cpuPlan.seq.shift(); bumpSteps();
          if (f.c) aiMark(f.c);
          send(f.resp);
          if (D.fx.some(x => x.kind !== 'sound')) return afterCpuMove();
          continue;
        }
        console.debug('[IA] piano: mossa non più possibile, ripianifico');
        D.cpuPlan = null;
      }
      // nuovo piano (al massimo qualche volta per turno, poi si va con le scelte mossa per mossa)
      if ((D.planTurn === D.turn ? D.planCount || 0 : 0) < PLAN_MAX_PER_TURN && simW && !simW.dead) {
        D.planCount = (D.planTurn === D.turn ? D.planCount || 0 : 0) + 1; D.planTurn = D.turn;
        const myD = D;
        render();
        cpuThinking(true);
        planTurn().then(p => {
          if (D !== myD || D.over) return;
          cpuThinking(false);
          let f = null;
          if (p && p.plan.length) {
            D.cpuPlan = { turn: D.turn, humanActs: D.humanActs || 0, seq: p.plan.slice() };
            f = idleFind(req, D.cpuPlan.seq[0]);
            if (f) D.cpuPlan.seq.shift(); else D.cpuPlan = null;
          }
          bumpSteps();
          if (f) { if (f.c) aiMark(f.c); send(f.resp); }
          else send(cpuAnswer(req) || bot(req));
          afterCpuMove();
        });
        return;
      }
    }
    // con un piano attivo le scelte intermedie restano quelle usate per calcolarlo (altrimenti la partita devia dal piano);
    // le risposte alle tue giocate invece si valutano sempre
    if (isCpu && D.cfg.ai === 'hard' && !D.sim && !askForOpp(req, true) && !(planValid() && D.chainBy !== D.me)) {
      const cands = hardCandidates(req);
      if (cands && cands.length > 1) {
        const myD = D;
        render();
        cpuThinking(true);
        planHard(cands).then(best => {
          if (D !== myD || D.over) return;
          cpuThinking(false);
          if (req.type === 11) { D.aiSteps = (D.aiStepTurn === D.turn ? D.aiSteps || 0 : 0) + 1; D.aiStepTurn = D.turn; }
          let resp = best ? best.resp : null;
          // risposta: se non conviene interrompere, magari è il momento di Maxx "C" / Mulcharmy
          if (cands.mode === 'chain' && resp && resp.index === null) {
            const j = req.selects.findIndex(c => effTags(c.code).staple === 'draw' && aiCanUse(c, 1));
            if (j >= 0 && D.tp !== aiCpu() && D.phase >= 4) { resp = { type: 8, index: j }; aiMark(req.selects[j]); best = null; }
          }
          if (best && best.c) aiMark(best.c);
          send(resp || cpuAnswer(req) || bot(req));
          afterCpuMove();
        });
        return;
      }
    }
    const both = isCpu && askForOpp(req);               // Sperimentale: le risposte dell'avversario le scegli tu
    D.askOpp = both ? req : null;
    const auto = both ? null : isCpu ? cpuAnswer(req) : autoMine(req);
    if (auto) {
      send(auto);
      // dopo una mossa della CPU che ha prodotto animazioni, si aspetta prima di continuare
      if (isCpu && D.fx.some(f => f.kind !== 'sound')) return afterCpuMove();
      continue;
    }
    D.minimized = false;
    // punto a cui si può tornare con "Annulla": ogni volta che tocca a me scegliere una mossa sul tavolo
    if ((req.type === 10 || req.type === 11) && D.checkpoints[D.checkpoints.length - 1] !== D.history.length) D.checkpoints.push(D.history.length);
    render();
    D.silent = false;
    // lascia finire l'animazione delle carte attivate prima di aprire la finestra di scelta
    const wait = fxBusyUntil - vnow();
    if (wait > 0) later(() => { if (D && D.req === req) ask(req); }, wait + 200);
    else ask(req);
    return;
  }
  render();
}
/* replay: dopo una mossa con animazioni si aspetta che finiscano, più una piccola pausa */
function afterWatchMove() {
  render(); replayBar();
  const myD = D;
  later(() => { if (D === myD && !D.over) step(); }, Math.max(350, fxBusyUntil - vnow() + 550));
}
/* dopo una mossa della CPU: mostra le animazioni e aspetta prima di continuare */
function afterCpuMove() {
  if (!D.fx.some(f => f.kind !== 'sound')) return step();
  render();
  cpuCaption();
  const myD = D;
  const pause = { slow: 2600, normal: 1500, fast: 700 }[D.cfg.speed || 'slow'] || 2600;
  // dopo una battaglia i tempi sono già quelli giusti (attacco successivo 1,5 s dopo il danno)
  const wait = D.fxBattle ? Math.max(150, fxBusyUntil - vnow())
    : Math.max(D.cfg.ai === 'off' ? 400 : pause, fxBusyUntil - vnow() + pause * 0.6);
  later(() => { if (D === myD && !D.over) step(); }, wait);
}
/* tasto pausa: ferma la CPU per prendersi il tempo di guardare il campo */
const PAUSE_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><rect x="6" y="5" width="4" height="14" rx="1.2"/><rect x="14" y="5" width="4" height="14" rx="1.2"/></svg>';
const PLAY_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5.5v13a1 1 0 0 0 1.5.86l10.2-6.5a1 1 0 0 0 0-1.72L9.5 4.64A1 1 0 0 0 8 5.5z"/></svg>';
function pauseUI() {
  const v = view();
  if (!v) return;
  const on = !!(D && D.paused && !D.over);
  const sb = v.querySelector('.snd-btn');
  if (sb && sb.classList.contains('off') === soundOn()) setSoundBtn(sb);   // allineato alle Impostazioni
  const b = v.querySelector('.pause-btn:not(.snd-btn)');
  if (b) {
    b.innerHTML = on ? PLAY_SVG : PAUSE_SVG;
    b.classList.toggle('on', on);
    b.setAttribute('aria-label', on ? 'Riprendi' : 'Pausa');
    b.title = on ? 'Riprendi' : 'Pausa: ferma la CPU';
  }
}
function togglePause() {
  if (!D || D.over) return;
  D.paused = !D.paused;
  sfx('tap');
  pauseUI(); replayBar();
  if (!D.paused && D.onResume) { const f = D.onResume; D.onResume = null; f(); }
}
/* "la CPU sta pensando" (livello Difficile) */
function cpuThinking(on) {
  const v = view();
  let c = v.querySelector('.dthink');
  if (!on) { if (c) c.remove(); return; }
  if (!c) { c = document.createElement('div'); c.className = 'dthink'; c.innerHTML = '<i></i><i></i><i></i><span>La CPU sta pensando</span>'; v.appendChild(c); }
}
function send(resp) {
  // Duella Enhanced: lasciando il Battle Step (Main Phase 2 o End Phase) si passa dall'End Step della Battle Phase
  if (D.cfg.steps && D.req && D.req.type === 10 && resp && (resp.action === 2 || resp.action === 3)) { D.bp = {}; bpEnter('end'); }
  D.prioAsk = false;
  D.history.push(resp);
  E.core.duelSetResponse(D.h, resp);
  D.lastReq = D.req; D.req = null;
}
/* risposta del giocatore */
function answer(resp) {
  if (!D || !D.req || D.watch) return;
  dismissSheet();
  closeZoom();
  D.mode = null; D.picks = []; D.hint = ''; D.tsel = null;
  send(resp);
  step();
}

function onMsg(m) {
  switch (m.type) {
    case 1: // RETRY: risposta non valida
      D.req = D.lastReq;
      if (D.req && D.req.player === D.me && !D.sim) toast('Scelta non valida, riprova');
      else D.botRetry++;
      break;
    case 2: // HINT
      if (D.cfg.steps && bpHintKey(m)) { bpEnter(bpHintKey(m)); break; }
      if (m.player !== D.me) { if (m.hint_type === 3) D.aiHint = Number(BigInt(m.hint) < 10000n ? m.hint : 0n); break; }
      if (m.hint_type === 3) D.hint = descText(m.hint);
      else if (m.hint_type === 2 && !D.sim) { const t = descText(m.hint); if (t) toast(t); }
      break;
    case 5: D.over = { winner: m.player, reason: m.reason }; log(m.player === D.me ? 'Hai vinto!' : 'Hai perso', 'big'); break;
    case 72: { // CHAIN_SOLVING: si risolve l'anello n (dall'ultimo al primo)
      D.solving = m.chain_size;
      const link = D.chainLinks[m.chain_size];
      if ((D.chainMax || 0) >= 2 && link) D.fx.push({ kind: 'resolve', n: m.chain_size, code: link.code, key: link.key, mine: link.mine, total: D.chainMax });
      break;
    }
    case 73: D.fx.push({ kind: 'resolved', n: m.chain_size }); (D.solvedDone || (D.solvedDone = new Set())).add(m.chain_size); D.solved = Math.max(D.solved || 0, m.chain_size); break;
    case 74: D.chainBy = null; D.chainMax = 0; D.solvedDone = null; D.solved = 0; D.fx.push({ kind: 'chainend' }); break;
    case 40: D.oppEvent = D.meEvent = false; D.atkBy = null; D.turn++; D.tp = m.player; log(`Turno ${D.turn} · ${who(m.player)}`, 'turn'); D.fx.push({ kind: 'sound', name: 'turn' }); D.fx.push({ kind: 'banner', turn: D.turn, mine: m.player === D.me }); break;
    case 41:
      if (D.atkPose || D.fx.some(f => f.kind === 'attack')) D.fx.push({ kind: 'atkcancel' });   // fase finita: niente colpo in sospeso
      D.phase = m.phase; D.ignPrio = D.sumPrio = false;
      if (D.cfg.steps) { D.bp = {}; if (m.phase === 8) bpEnter('start'); }
      if (m.phase >= 4) D.fx.push({ kind: 'sound', name: 'phase' });
      if (PHASE_BANNER[m.phase]) D.fx.push({ kind: 'banner', phase: m.phase, mine: D.tp === D.me });
      else D.fx.push({ kind: 'phaseui', phase: m.phase });
      break;
    case 90:
      if (m.player === D.me && D.phase === 1 && D.turn > 0) D.pendingDraw = { codes: m.drawn.map(c => c.code) };
      log(m.player === D.me ? `Peschi: ${m.drawn.map(c => nameOf(c.code)).join(', ')}` : `L'avversario pesca ${m.drawn.length}`); break;
    case 60: case 62: case 64:
      if (m.controller !== D.me) D.oppEvent = true; else D.meEvent = true;
      if (m.controller === D.me && D.tp === D.me) D.ignPrio = D.sumPrio = true;   // dopo una mia evocazione ho io la priorità (in Edison anche con un effetto Ignizione)
      log(`${who(m.controller)}: ${{ 60: 'Evocazione Normale', 62: 'Evocazione Speciale', 64: 'Evocazione di Scoperta' }[m.type]} di ${nameOf(m.code)}`);
      if (m.type === 64) pushFlip(keyOf(m.controller, m.location, m.sequence), m.code);
      D.fx.push({ kind: 'summon', key: keyOf(m.controller, m.location, m.sequence), code: m.code, how: m.type, mine: m.controller === D.me });
      break;
    case 53: // POS_CHANGE: una carta coperta viene scoperta: si gira in 3D
      if ((m.location === L.MZONE || m.location === L.SZONE) && (m.prev_position & 0xA) && (m.position & 0x5)) {
        pushFlip(keyOf(m.controller, m.location, m.sequence), m.code);
        if (D.cfg.steps && D.bp && D.bp.cur === 'ds1' && !D.chainMax && D.bp.t === keyOf(m.controller, m.location, m.sequence)) bpEnter('reveal');
      }
      break;
    case 56: D.locked = m.field_mask >>> 0; break;   // zone che il motore non lascia usare
    case 54: log(`${who(D.tp)}: posiziona una carta`); break;
    case 70:
      D.ignPrio = D.sumPrio = false;
      D.chainBy = m.controller;
      if (m.controller === D.me) D.humanActs = (D.humanActs || 0) + 1;
      if (m.controller === D.me && D.tp === D.me) D.oppActs = (D.oppActsTurn === D.turn ? D.oppActs || 0 : 0) + 1, D.oppActsTurn = D.turn;
      D.chainLinks[m.chain_size] = { code: m.code, key: keyOf(m.controller, m.location, m.sequence), mine: m.controller === D.me, desc: m.description, n: m.chain_size };
      D.lastLink = D.chainLinks[m.chain_size];
      D.chainMax = Math.max(D.chainMax || 0, m.chain_size);
      if (m.controller !== D.me) D.oppEvent = true; else D.meEvent = true;
      log(`Catena ${m.chain_size}: ${nameOf(m.code)} (${who(m.controller)})`, 'chain');
      D.fx.push({ kind: 'chain', key: keyOf(m.controller, m.location, m.sequence), code: m.code, n: m.chain_size, mine: m.controller === D.me });
      break;
    case 75: case 76: {
      const link = D.chainLinks[m.chain_size];
      log(`  …${link ? nameOf(link.code) + ': ' : ''}${m.type === 75 ? 'attivazione annullata' : 'effetto annullato'}`, 'chain');
      // l'animazione va sulla carta che nega (l'anello che si sta risolvendo), non su quella negata
      // l'animazione (congelamento) va sulla carta negata
      if (link) {
        const key = link.key, kl = +String(key).split('|')[1];
        // posizione della carta adesso (a fine catena potrebbe essere già nel Cimitero)
        const fv = !D.sim && (kl === L.MZONE || kl === L.SZONE) && view() ? view().querySelector(`.dfield .dc[data-k="${key}"]`) : null;
        const rect = fv && !fv.classList.contains('empty') ? fv.getBoundingClientRect() : null;
        D.fx.push({ kind: 'negate', code: link.code, key, rect: rect && rect.width ? { left: rect.left, top: rect.top, width: rect.width, height: rect.height } : null,
          mine: link.mine, n: m.chain_size, act: m.type === 75 });
      }
      break;
    }
    case 91: D.lp[m.player] = Math.max(0, D.lp[m.player] - m.amount); log(`${who(m.player)}: −${m.amount} LP`, 'dmg'); break;
    case 92: D.lp[m.player] += m.amount; log(`${who(m.player)}: +${m.amount} LP`); break;
    case 94: D.lp[m.player] = m.lp; break;
    case 100: D.lp[m.player] = Math.max(0, D.lp[m.player] - m.amount); log(`${who(m.player)} paga ${m.amount} LP`); break;
    case 110:
      D.atkBy = m.card.controller;
      if (m.card.controller !== D.me) D.oppEvent = true;
      log(m.target ? 'Attacco a un mostro' : 'Attacco diretto');
      if (D.cfg.steps) {
        const a = keyOf(m.card.controller, m.card.location, m.card.sequence), old = D.bp;
        // lo stesso attacco che riparte con un altro bersaglio è un replay, non una nuova dichiarazione
        const again = !!(old && old.a === a && ['attack', 'rep', 'pre'].includes(old.cur));
        D.bp = { a, skip: again && old.skip, t: m.target && m.target.location ? keyOf(m.target.controller, m.target.location, m.target.sequence) : null };
        const tc = m.target && m.target.location && !D.sim && D.state ? (D.state[m.target.controller].m || [])[m.target.sequence] : null;
        D.bp.hid = !!(tc && tc.position & 0xA);
        bpEnter(again ? 'rep' : 'attack');
      }
      D.fx.push({ kind: 'attack', key: keyOf(m.card.controller, m.card.location, m.card.sequence),
        tkey: m.target ? keyOf(m.target.controller, m.target.location, m.target.sequence) : null, attacker: m.card.controller,
        lethal: predictLethal(m) });
      break;
    case 83: { // BECOME_TARGET: carte prese come bersaglio o scelte da un effetto (distruggere, bandire…)
      if (D.sim) break;
      const by = D.lastReq ? D.lastReq.player : D.tp;
      for (const c of m.cards || []) {
        const el = locEl(c);
        if (!el) continue;
        const loc = c.location & 0x3ff;
        D.fx.push({ kind: 'target', key: loc === L.MZONE || loc === L.SZONE ? keyOf(c.controller, loc, c.sequence) : null,
          rect: cardRect(el), mine: by === D.me, hold: D.chainBy !== null && D.chainBy !== undefined, link: D.chainMax || 0, code: c.code });
      }
      // il bersaglio si scrive anche nell'anello della catena, così si legge nella finestra "Vuoi attivare…"
      const link = D.chainBy !== null && D.chainBy !== undefined && D.chainLinks[D.chainMax];
      if (link) for (const c of m.cards || []) { const t = targetLabel(c); if (t && !(link.targets || (link.targets = [])).includes(t)) link.targets.push(t); }
      break;
    }
    case 113: if (!D.cfg.steps) D.fx.push({ kind: 'strike' }); break;          // DAMAGE_STEP_START: l'attacco va a segno
    case 111:   // BATTLE: calcolo dei danni. In Duella Enhanced il colpo arriva qui, nel momento reale
      if (D.cfg.steps) { D.fx.push({ kind: 'strike' }); if (D.bp) { D.bp.struck = true; D.bp.res = m; } }
      break;
    case 114:   // DAMAGE_STEP_END: si torna al Battle Step
      if (D.cfg.steps) { if (!D.bp || !D.bp.struck) D.fx.push({ kind: 'atkcancel' }); D.bp = { cur: 'battle' }; }
      break;
    case 112: D.fx.push({ kind: 'atkcancel' }); break;       // ATTACK_DISABLED: attacco annullato
    case 31: // CONFIRM_CARDS: carte rivelate
      if (m.player === D.me && m.cards.some(c => c.controller !== D.me)) {
        const t = 'Carte rivelate: ' + m.cards.map(c => nameOf(c.code)).join(', ');
        log(t); if (!D.sim) toast(t);
      }
      break;
    case 50: { // MOVE: una carta cambia posto
      const { from, to } = m;
      if (!from || !to || !from.location || !to.location) break;
      const el = locEl(from);
      if (el) D.fx.push({ kind: 'move', code: m.card, from, to, rect: cardRect(el), reason: m.reason });
      if ((to.location === L.GRAVE || to.location === L.REMOVED) && from.location !== to.location && m.card)
        log(`${nameOf(m.card)} → ${to.location === L.GRAVE ? 'Cimitero' : 'bandita'}`);
      break;
    }
    case 130: log('Lancio di una moneta'); break;
    case 131: log('Lancio di un dado'); break;
    default:
      if (SELECTS.has(m.type)) D.req = m;
      if (m.type === 10 || m.type === 11) D.ignPrio = D.sumPrio = false;   // la finestra dopo l'evocazione è passata
  }
}

/* Edison, priorità: ho appena evocato nella mia Main Phase e ho un effetto di mostro sul campo da usare prima dell'avversario */
function ignPriority(req) {
  if (!D.ignPrio || D.cfg.rules !== 'edison' || !(D.cfg.rv >= 2)) return false;
  if (D.tp !== D.me || !(D.phase === 4 || D.phase === 256) || D.chainMax) return false;
  if (!req.selects.some(c => c.controller === D.me && (c.location === L.MZONE || (D.cfg.rv >= 3 && c.location === L.GRAVE)))) return false;
  D.ignPrio = D.sumPrio = false;
  return D.prioAsk = true;
}
/* catene su Auto: ho appena evocato nella mia Main Phase e posso attivare qualcosa, quindi tocca a me decidere per primo */
function sumPriority() {
  if (!D.sumPrio || D.tp !== D.me || !(D.phase === 4 || D.phase === 256) || D.chainMax) return false;
  D.sumPrio = false; D.prioAsk = 'sum';
  return true;
}

/* ============================================================
   DUELLA ENHANCED: la Battle Phase passo per passo.
   I passi non sono simulati: li annuncia il motore (HINT_EVENT 24, 40-44, inizio fase, attacco, carta scoperta).
   Quando ne inizia uno ci si ferma prima che succeda altro; se hai carte attivabili si apre direttamente la scelta.
   ============================================================ */
const BP_HINT = { 24: 'pre', 40: 'ds1', 41: 'ds3', 42: 'ds4', 43: 'ds5', 44: 'ds7', 45: 'ds5' };
const bpEd = () => D.cfg.rules === 'edison';
/* Edison: timing 5 (danno) e 6 (FLIP, "dopo il calcolo") separati. Nei duelli salvati prima della v133 sono uniti */
const bpSplit = () => bpEd() && edSwitch.has(D.h);
const bpOrder = () => ['attack', 'pre', 'ds1', 'reveal', 'ds3', 'ds4', 'ds5', ...(bpSplit() ? ['ds6'] : []), 'ds7'];
const BP_TXT = {
  start: { n: 'Start Step', t: 'Inizio della Battle Phase', h: 'Si entra nella Battle Phase. Nessun attacco è stato ancora dichiarato.',
    c: 'Magie Rapide, Trappole ed effetti rapidi (es. Threatening Roar).' },
  attack: { n: 'Battle Step', t: "Dichiarazione d'attacco", h: "L'attacco è dichiarato e il bersaglio è scelto.",
    c: "Carte che rispondono all'attacco (es. Mirror Force), Magie Rapide, Trappole ed effetti rapidi." },
  pre: { n: 'Battle Step', t: 'Prima del Damage Step', h: "Ultimo momento per fermare l'attacco prima del Damage Step. Mirror Force non si può più attivare.",
    c: 'Magie Rapide, Trappole ed effetti rapidi (es. Book of Moon, Mystical Space Typhoon).' },
  ds1: { n: '1', t: 'Inizio del Damage Step', h: 'Un mostro attaccato coperto è ancora COPERTO.',
    c: 'Effetti "all\'inizio del Damage Step" (es. Catastor), carte che cambiano ATK/DEF (es. Shrink), Trappole Contro, effetti di mostro che negano un\'attivazione.' },
  reveal: { n: '2', t: 'Il mostro coperto viene scoperto', h: 'Il mostro attaccato si gira. I suoi effetti Continui valgono subito; gli effetti FLIP aspettano il passo dopo il calcolo.',
    c: 'Niente in questo istante.' },
  ds3: { n: '3', t: 'Prima del calcolo dei danni', h: 'I due mostri sono scoperti. Ultima occasione per le carte come Shrink o Rush Recklessly.',
    c: 'Carte che cambiano ATK/DEF, effetti "prima del calcolo dei danni", Trappole Contro, effetti di mostro che negano un\'attivazione.' },
  ds4: { n: '4', t: 'Calcolo dei danni', h: 'Si confrontano ATK e DEF, poi si infligge il danno. Shrink e simili qui non si possono attivare.',
    c: 'Solo effetti "durante il calcolo dei danni" (es. Kuriboh), Trappole Contro ed effetti di mostro che negano un\'attivazione.' },
  ds5: { n: '5', t: 'Dopo il calcolo dei danni', h: 'Il danno è stato inflitto. Un mostro distrutto in battaglia resta ancora sul campo.',
    c: 'Effetti FLIP (es. Ryko), effetti che scattano con il danno o dopo il calcolo, Trappole Contro, effetti di mostro che negano un\'attivazione.' },
  rep: { n: 'Battle Step', t: "Replay dell'attacco", h: "I mostri dell'avversario sono cambiati: l'attacco continua con il bersaglio scelto adesso. Non è una nuova dichiarazione d'attacco.",
    c: "Magie Rapide, Trappole ed effetti rapidi, effetti che scattano quando un mostro viene scelto come bersaglio. Mirror Force e le altre risposte alla dichiarazione non si possono più attivare." },
  ds6: { n: '6', t: 'Effetti dopo il calcolo dei danni', h: 'Si attivano gli effetti FLIP e quelli "dopo il calcolo dei danni". I mostri distrutti in battaglia sono ancora sul campo, ma i loro effetti Continui non valgono più.',
    c: 'Effetti FLIP (es. Ryko), effetti "dopo il calcolo dei danni", Trappole Contro, effetti di mostro che negano un\'attivazione.' },
  off: { n: '', t: 'Battaglia interrotta', h: '',
    c: 'Effetti innescati, Trappole Contro, effetti di mostro che negano un\'attivazione.' },
  ds7: { n: '6', t: 'Fine del Damage Step', h: 'I mostri distrutti in battaglia vanno al Cimitero.',
    c: 'Effetti "quando viene distrutto in battaglia" (es. Giant Rat) o "quando distrugge un mostro in battaglia", Trappole Contro, effetti di mostro che negano un\'attivazione.' },
  end: { n: 'End Step', t: 'Fine della Battle Phase', h: 'Non ci sono altri attacchi: la Battle Phase sta per finire.',
    c: 'Magie Rapide, Trappole ed effetti rapidi, effetti "alla fine della Battle Phase".' }
};
/* numero del passo nel Damage Step: 7 tempi nel 2010, 5 oggi (scoprire il mostro fa parte del "prima del calcolo") */
const bpNum = k => (bpEd() ? { ds1: '1', reveal: '2', ds3: '3', ds4: '4', ds5: bpSplit() ? '5' : '5-6', ds6: '6', off: D.bp && D.bp.hid ? '6' : '7', ds7: '7' } : { ds1: '1', reveal: '2', ds3: '2', ds4: '3', ds5: '4', off: '4-5', ds7: '5' })[k];
const bpIsDs = k => k === 'reveal' || k === 'off' || /^ds/.test(k);
const bpTitle = k => bpIsDs(k) ? `Damage Step ${bpNum(k)} di ${bpEd() ? 7 : 5}` : BP_TXT[k].n;
/* cosa succede: il testo cambia se l'attacco è diretto o se il bersaglio era coperto */
const bpWhat = k => {
  const b = D.bp;
  if (k === 'off') return "Un effetto ha interrotto la battaglia prima del calcolo dei danni: niente danno e nessun mostro distrutto in battaglia."
    + (!b.hid ? '' : bpEd() ? " In Edison l'effetto FLIP del mostro scoperto si attiva lo stesso, anche se la carta non è più sul campo."
      : " Oggi l'effetto FLIP del mostro scoperto si attiva solo se la carta è ancora sul campo.");
  if (k === 'ds5' && bpSplit()) return b.t ? 'Il danno è stato inflitto. Gli effetti FLIP non si attivano ancora: aspettano il timing 6.' : 'Il danno è stato inflitto.';
  if (k === 'ds6' && !b.t) return 'Si attivano gli effetti "dopo il calcolo dei danni".';
  if (!b.t) {
    if (k === 'attack') return "L'attacco diretto è dichiarato.";
    if (k === 'ds1') return 'Attacco diretto: comincia il Damage Step.';
    if (k === 'ds3') return "Ultima occasione per cambiare l'ATK del mostro che attacca con carte come Shrink o Rush Recklessly.";
    if (k === 'ds4') return "Si calcola il danno dell'attacco diretto, poi lo si infligge. Shrink e simili qui non si possono attivare.";
    if (k === 'ds5') return 'Il danno è stato inflitto.';
    if (k === 'ds7') return "Il Damage Step finisce e si torna al Battle Step.";
  }
  if (k === 'ds1') return b.hid ? 'Il mostro attaccato è ancora COPERTO: gli effetti che controllano il suo Attributo o il suo Tipo, come Catastor, non si attivano.' : 'Comincia il Damage Step: i due mostri sono scoperti.';
  return BP_TXT[k].h;
};
const bpCan = k => k === 'ds5' && bpSplit() ? 'Effetti che scattano con il danno da combattimento (es. Don Zaloog, Gorz, Tragoedia), Trappole Contro, effetti di mostro che negano un\'attivazione.'
  : k === 'ds4' && bpEd() ? BP_TXT.ds4.c.replace('(es. Kuriboh)', '(es. Kuriboh, Honest, Kalut)') : BP_TXT[k].c;
const bpHintKey = m => {
  const k = m.type === 2 && m.hint_type === 1 ? BP_HINT[Number(m.hint)] || null : null;
  if (k === 'ds7' && D.bp && D.bp.a && !D.bp.calc) return 'off';          // fine del Damage Step senza calcolo dei danni
  return k === 'ds5' && Number(m.hint) === 43 && bpSplit() ? 'ds6' : k;
};
const bpOn = () => !!(D.cfg.steps && D.bp && D.bp.cur && (D.phase & (8 | 16 | 32 | 64 | 128)));
function bpEnter(key) {
  const b = D.bp || (D.bp = {});
  if (b.cur === key) return;                      // stesso passo ancora aperto (per esempio dopo una catena)
  b.cur = key; b.none = false; b.pend = !b.skip;
  if (key === 'ds4') b.calc = true;
  log(`▸ ${bpTitle(key)} · ${BP_TXT[key].t}`, 'bpstep');
}
/* true: il passo annunciato va mostrato adesso, prima di questi messaggi */
function bpHold(msgs) {
  const b = D.bp;
  if (!b || !b.pend) return false;
  if (D.sim || D.replay || D.watch) { b.pend = false; return false; }
  for (const m of msgs) {
    if (m.type === 2) { const k = bpHintKey(m); if (k && k !== b.cur) return true; continue; }
    if (m.type === 3) continue;
    if (m.type === 16 && !m.selects.length) { if (m.player === D.me) b.none = true; continue; }
    if (m.type === 16 && (m.player === D.me || (D.cfg.both && D.tp === D.me))) { b.pend = false; return false; }   // si apre subito la scelta
    return true;
  }
  return false;
}
function bpPause() {
  const myD = D, b = D.bp;
  b.pend = false; b.wait = true;
  b.go = () => { if (D !== myD || !b.wait) return; b.wait = false; bpUI(); step(); };
  later(() => { if (D === myD && b.wait) { b.ready = true; bpUI(); } }, Math.max(0, fxBusyUntil - vnow()) + 120);
}
function bpCardText(key, res) {
  const [p, loc, seq] = key.split('|').map(Number);
  const c = loc === L.MZONE && D.state && D.state[p] ? (D.state[p].m || [])[seq] : null;
  if (!c || !(c.code || c.position)) return 'non più sul campo';
  if (c.position & 0xA) return p === D.me ? `${nameOf(c.code)} (coperto)` : 'Mostro coperto';
  return `${nameOf(c.code)} · ${c.position & 0x1 ? 'ATK ' + (c.attack || 0) : 'DEF ' + (c.defense || 0)}${res && res.destroyed ? ' · distrutto' : ''}`;
}
/* riquadro dei passi: titolo, cosa succede, cosa si può attivare */
function bpBody() {
  const b = D.bp, k = b.cur, x = BP_TXT[k];
  const ord = bpOrder(), at = k === 'rep' ? 0 : k === 'off' ? ord.length - (bpSplit() && b.hid ? 2 : 1) : ord.indexOf(k);
  const chips = at < 0 ? '' : `<div class="bp-steps">${ord.filter(q => q !== 'reveal' || b.hid || k === 'reveal').map(q => {
    const i = ord.indexOf(q);
    return `<i class="${i < at ? 'done' : i === at ? 'on' : ''}" title="${esc(BP_TXT[q].t)}">${q === 'attack' ? 'Attacco' : q === 'pre' ? 'Pre' : q === 'reveal' && !bpEd() ? 'Scopri' : bpNum(q)}</i>`; }).join('')}</div>`;
  const vs = b.a ? `<div class="bp-vs"><b>${esc(bpCardText(b.a, b.res && b.res.card))}</b><span>attacca</span><b>${b.t ? esc(bpCardText(b.t, b.res && b.res.target)) : 'direttamente'}</b></div>` : '';
  return `${chips}<div class="bp-t"><small>${esc(bpTitle(k))}</small><b>${esc(x.t)}</b></div>${vs}
    <p>${esc(bpWhat(k))}</p><p class="bp-can"><b>Si può attivare:</b> ${esc(bpCan(k))}</p>`;
}
function bpUI() {
  const v = view();
  if (!v) return;
  let el = v.querySelector('.dbp');
  const b = D && D.bp;
  if (!D || D.over || !bpOn() || !b.wait || !b.ready) { if (el) el.remove(); v.classList.remove('bp-open'); return; }
  if (!el) { el = document.createElement('div'); el.className = 'dbp'; v.appendChild(el); }
  v.classList.add('bp-open');
  el.innerHTML = `${bpBody()}${b.none ? '<p class="bp-none">Ora non hai carte da attivare.</p>' : ''}
    <div class="bp-btns">${b.a ? '<button class="btn" data-do="bp-skip">Salta questo attacco</button>' : ''}<button class="btn primary" data-do="bp-go">Avanti ›</button></div>`;
}

/* risposte automatiche per me: niente da attivare in catena, ordinamenti, carta/forbice */
function autoMine(req) {
  switch (req.type) {
    case 16: {
      if (!req.selects.length) return { type: 8, index: null };
      if (req.forced && req.selects.length === 1) return { type: 8, index: 0 };
      if (req.forced) return null;
      if (bpOn()) { D.oppEvent = false; return null; }   // Duella Enhanced: nella battaglia si chiede sempre
      const mode = chainMode();
      if (mode !== 'never' && ignPriority(req)) { D.oppEvent = false; return null; }
      if (mode === 'never') return { type: 8, index: null };
      if (mode === 'auto' && sumPriority()) { D.oppEvent = false; return null; }
      // Auto: chiede solo se l'avversario ha appena fatto qualcosa (evocazione, attivazione, attacco)
      // o se c'è un effetto innescato da usare; altrimenti si va avanti da soli
      if (mode === 'auto' && !req.spe_count && !D.oppEvent) return { type: 8, index: null };
      D.oppEvent = false;
      return null;
    }
    case 21: case 25: return { type: 15, order: null };
    case 132: return { type: 20, value: 1 + rnd(3) };
    case 22: return counterAuto(req);
    case 14: return req.options.length === 1 ? { type: 4, index: 0 } : null;
  }
  return null;
}
function counterAuto(req) {
  let left = req.count;
  return { type: 13, counters: req.cards.map(c => { const n = Math.min(c.count, left); left -= n; return n; }) };
}

/* ============================================================
   IA dell'avversario (CPU)
   - 'off'    : fermo, pesca e passa
   - 'easy'   : gioca le carte in modo semplice, con un po' di casualità
   - 'normal' : sceglie bersagli e momenti in modo sensato, usa le hand trap
   ============================================================ */
/* Modalità Sperimentale, "Decido io per l'avversario": le sue risposte (catene, effetti innescati, bersagli) le scegli tu,
   così puoi provocare replay e catene particolari. Nel suo turno le mosse della Main Phase e gli attacchi restano alla CPU */
const ASK_OPP = new Set([12, 13, 14, 15, 16, 19, 20, 23, 26, 140, 141, 142, 143]);
function askForOpp(req, peek) {
  if (!D.cfg.both || D.sim || D.replay || D.watch || oppHook || !ASK_OPP.has(req.type)) return false;
  if (req.type !== 16) return D.tp === D.me;
  if (!req.selects.length) return false;
  // come per te: si chiede nella battaglia, quando c'è un effetto innescato o quando hai appena fatto qualcosa
  const yes = D.tp === D.me && (req.forced ? req.selects.length > 1 : bpOn() || !!req.spe_count || D.meEvent || D.chainMax > 0 || chainMode() === 'always');
  if (yes && !peek) D.meEvent = false;
  return yes;
}
let oppHook = null;   // solo per i test: risposte dell'avversario decise da fuori
function cpuAnswer(req) {
  if (oppHook && !D.sim) { const r = oppHook(req); if (r) return r; }
  const lvl = D.cfg.ai || 'off';
  if (lvl === 'off') return bot(req);
  try {
    const r = aiAnswer(req, lvl);
    if (r) return r;
  } catch (e) { console.warn('IA:', e); }
  return bot(req);
}

const aiCpu = () => 1 - D.me;
const chance = p => Math.random() < p;
const cardType = code => { const c = info(code); return c ? c.data.type : 0; };

/* ---------- staple del gioco moderno: quando usarle, scritto a mano (il testo da solo le fa capire male) ----------
   draw:   "pescano" se l'avversario continua a giocare (Maxx "C", Mulcharmy): appena possibile nel turno avversario
   punish: si attivano solo quando l'avversario ha già fatto qualcosa che le rende possibili (Nibiru, Droll): sempre
   neg:    interruzioni (Ash, Veiler, Imperm, Ghost…): solo sulla giocata che conta (le valuta chainThreat / la simulazione) */
const STAPLE = new Map([
  [23434538, 'draw'], [84192580, 'draw'], [42141493, 'draw'],
  [27204311, 'punish'], [94145021, 'punish'],
  [14558127, 'neg'], [97268402, 'neg'], [10045474, 'neg'], [59438930, 'neg'], [73642296, 'neg'], [52038441, 'neg'],
  [24508238, 'neg'], [24224830, 'neg'], [38814750, 'neg'], [65681983, 'neg'], [24299458, 'neg']
]);
/* Ash colpisce chi cerca, evoca dal Deck o manda dal Deck al Cimitero: gli starter */
const HIT_STARTER = new Set([14558127]);

/* ---------- cosa fa una carta, letto dal suo testo (una volta sola per carta) ---------- */
const TAGS = new Map();
function effTags(code) {
  if (TAGS.has(code)) return TAGS.get(code);
  const ci = info(code);
  const d = ci ? String(ci.desc || '').toLowerCase() : '';
  const t = ci ? ci.data.type : 0;
  const g = {
    search: /add (?:1|one|up to \w+|\w+)?[^.]{0,80}from your (?:deck|gy|graveyard)[^.]{0,30} to your hand|from your deck to your hand/.test(d),
    summon: /special summon/.test(d),
    fromDeckSS: /special summon[^.]{0,80}from your deck/.test(d),
    draw: /\bdraw (?:1|2|3|one|two|three)\b/.test(d),
    negate: /\bnegate\b/.test(d),
    destroy: /\bdestroy\b/.test(d),
    banish: /\bbanish\b/.test(d),
    bounce: /return[^.]{0,40}to the hand/.test(d),
    quick: /quick effect|during (?:either player's|your opponent's) turn/.test(d) || (t & T.TRAP) !== 0 || (t & 0x10000) !== 0,
    fromHand: /(?:discard this card|from your hand|send this card from (?:your|the) hand|reveal this card in your hand)/.test(d),
    onSummon: /if this card is (?:normal|special) summoned|when this card is (?:normal|special) summoned/.test(d),
    onNormal: /if this card is normal summoned|when this card is normal summoned/.test(d),
    gyEffect: /if this card is sent to the (?:gy|graveyard)|if this card is (?:destroyed|discarded|banished)|while this card is in your (?:gy|graveyard)|you can banish this card from your (?:gy|graveyard)/.test(d),
    oncePerTurn: /only use (?:this|each) effect/.test(d),
    lpCost: /pay \d+ lp/.test(d)
  };
  g.handtrap = !!(t & T.MONSTER) && g.quick && g.fromHand && (g.negate || g.destroy || g.banish || g.summon || g.draw);
  const st = STAPLE.get(code);
  if (st) { if (t & T.MONSTER) g.handtrap = true; if (st === 'neg') g.interrupt = true; g.staple = st; }
  g.interrupt = g.negate || ((g.destroy || g.banish || g.bounce) && g.quick);
  g.starter = g.search || g.fromDeckSS || g.draw;
  TAGS.set(code, g);
  return g;
}

/* valore di una carta: più è alto, più conviene tenerla (o eliminarla all'avversario) */
function cardValue(cl) {
  const ci = info(cl.code);
  if (!ci) return 1200;                       // carta coperta o sconosciuta
  const t = ci.data.type, g = effTags(cl.code);
  let v = t & T.MONSTER ? Math.max(ci.data.attack, ci.data.defense * 0.8) + ci.data.level * 60 : 1400;
  if (t & T.MONSTER && isExtraType(t)) v += 600;
  if (g.interrupt) v += 700;                  // chi nega o toglie carte vale molto
  if (g.starter) v += 450;
  if (g.summon) v += 250;
  if ((cl.location & 0x3ff) === L.MZONE || (cl.location & 0x3ff) === L.SZONE) v += 300;   // sul terreno conta di più
  return v;
}
/* statistiche attuali di un mostro sul terreno */
function fieldMon(p, seq) {
  const list = E.core.duelQueryLocation(D.h, { flags: 1 | 2 | 8 | 256 | 512, controller: p, location: L.MZONE }) || [];
  return list[seq] || null;
}
function monsters(p) {
  return (E.core.duelQueryLocation(D.h, { flags: 1 | 2 | 8 | 256 | 512, controller: p, location: L.MZONE }) || [])
    .map((c, seq) => exists(c) ? Object.assign({ seq }, c) : null).filter(Boolean);
}
const handCodes = p => (E.core.duelQueryLocation(D.h, { flags: 1, controller: p, location: L.HAND }) || []).filter(exists).map(c => c.code);
const fieldCount = p => {
  const m = (E.core.duelQueryLocation(D.h, { flags: 1, controller: p, location: L.MZONE }) || []).filter(exists).length;
  const s = (E.core.duelQueryLocation(D.h, { flags: 1, controller: p, location: L.SZONE }) || []).filter(exists).length;
  return { m, s, all: m + s };
};
/* quanto "regge" un mostro bersaglio in battaglia */
function defenderStat(c, lvl) {
  if (c.position & 0xA) return lvl === 'easy' ? 0 : 1500;      // coperto: valore stimato
  return c.position & 0x1 ? c.attack : c.defense;
}
function aiUsedKey(c) { return `${D.turn}|${c.code}|${c.location}|${c.sequence}|${c.description}`; }
function aiCanUse(c, max = 2) { return ((D.aiUsed || (D.aiUsed = new Map())).get(aiUsedKey(c)) || 0) < max; }
function aiMark(c) { const m = D.aiUsed || (D.aiUsed = new Map()); m.set(aiUsedKey(c), (m.get(aiUsedKey(c)) || 0) + 1); }
const pickMax = (arr, f) => arr.reduce((b, x) => (b === null || f(x) > f(b) ? x : b), null);

/* indici ordinati per una selezione di carte, secondo il motivo della scelta (suggerimento del motore) */
const H_HARMFUL = [502, 503, 505, 507, 520, 549, 551, 575, 576, 577, 530];   // contro l'avversario
const H_COSTS = [500, 501, 511, 512, 513, 519, 531, 532, 533];                // costi e materiali: carte meno preziose
function aiRank(list, hint, lvl) {
  const cpu = aiCpu();
  const idx = list.map((c, i) => i);
  if (lvl === 'easy' && chance(0.5)) return shuffle(idx);
  const allMine = list.every(c => c.controller === cpu);
  const inHand = new Map();
  if (hint === 506) for (const code of handCodes(cpu)) inHand.set(code, (inHand.get(code) || 0) + 1);
  const score = i => {
    const c = list[i], mine = c.controller === cpu, v = cardValue(c), g = effTags(c.code);
    // costi, materiali, scarti: prima le carte che hanno un effetto quando vanno al Cimitero, poi le meno preziose
    if (H_COSTS.includes(hint)) return mine ? -v + (g.gyEffect ? 1500 : 0) : -99999;
    // mandare al Cimitero le proprie carte (dal Deck): quelle con effetti nel Cimitero
    if (hint === 504 && allMine) return (g.gyEffect ? 3000 : 0) + (g.summon ? 300 : 0) - v * 0.2;
    if (H_HARMFUL.includes(hint) || hint === 504) return mine ? -50000 - v : v;
    // aggiungere alla mano: chi fa partire la combo e non è già in mano
    if (hint === 506) {
      const dup = inHand.get(c.code) || 0;
      return (g.starter ? 2500 : 0) + (g.summon ? 1200 : 0) + (g.handtrap ? 900 : 0) + v * 0.3 - dup * 2200;
    }
    // evocare: il mostro più forte e con più effetti
    if (hint === 509 || hint === 508) return v + (g.onSummon ? 800 : 0) + (g.interrupt ? 600 : 0);
    return mine ? v : v * 0.5;
  };
  return idx.sort((a, b) => score(b) - score(a));
}

/* minaccia dell'ultima carta che l'avversario ha messo in catena (per decidere se interromperla) */
function chainThreat() {
  const l = D.chainBy === D.me ? D.lastLink : null;
  if (!l || !l.mine) return D.atkBy === D.me ? 2 : 0;
  const g = effTags(l.code), t = cardType(l.code);
  let th = 1;
  if (g.search || g.fromDeckSS || g.draw) th += 2;
  if ((g.search || g.fromDeckSS) && (D.oppActs || 0) <= 2) th += 1;   // primi passi della combo: lo starter
  if (g.summon) th += 1;
  if (g.negate || g.destroy || g.banish || g.bounce) th += 2;
  if (isExtraType(t)) th += 1;
  return th;
}

/* Evocazione Normale / posizionamento sensati per il gioco moderno:
   - gli hand trap (Ash Blossom, Maxx "C"…) restano in mano, non si evocano né si coprono;
   - un mostro senza effetti utili all'evocazione non si mette in Attacco se non batte nulla;
   - un mostro coperto solo a fine turno (Main Phase 2, o turno 1 senza battaglia) e solo se non ha effetti dalla mano */
function aiSummonOk(c, kind, req, lvl, anyPhase = false) {
  if (lvl === 'easy') return true;
  const g = effTags(c.code), ci = info(c.code), t = cardType(c.code);
  if (g.handtrap) return false;
  if (kind === 'summon') {
    if (g.onNormal || g.starter || g.summon || g.search) return true;
    if (!ci) return true;
    // senza effetti all'evocazione: va bene se regge in battaglia o se serve come materiale (c'è già qualcosa sul campo)
    const foes = monsters(D.me).filter(m => !(m.position & 0xA)).map(m => (m.position & 0x1 ? m.attack : m.defense) || 0);
    const best = Math.max(0, ...foes);
    if (ci.data.attack >= 1600 && ci.data.attack > best) return true;
    return monsters(aiCpu()).length > 0 && !(g.quick && g.fromHand);
  }
  // kind === 'set'
  // si copre in Main Phase 2 (o al turno 1, che non ha battaglia); anyPhase: solo "si potrebbe coprire?"
  const endOfTurn = D.phase === 256 || D.turn === 1 || !req.to_bp;
  if (!endOfTurn && !anyPhase) return false;
  if (g.fromHand && g.quick) return false;
  return !!(t & 0x200000) || !ci || ci.data.defense >= 1500;   // Scoperta (FLIP) o un buon muro
}

/* mossa della Main Phase: ogni azione possibile riceve un punteggio, si fa la migliore */
function aiIdle(req, lvl) {
  const cpu = aiCpu();
  D.aiSteps = (D.aiStepTurn === D.turn ? D.aiSteps || 0 : 0) + 1;
  D.aiStepTurn = D.turn;
  const oppField = fieldCount(D.me), myMons = monsters(cpu);
  const endOrBattle = () => {
    const canAttack = req.to_bp && D.turn > 1 && myMons.some(m => m.position & 0x1 && m.attack > 0);
    // qualcosa da coprire a fine turno: si passa per la Battle Phase fino alla Main Phase 2, come al tavolo
    const toSet = lvl !== 'easy' && req.to_bp && D.turn > 1 && (req.monster_sets.some(c => aiSummonOk(c, 'set', req, lvl, true))
      || req.spell_sets.some(c => cardType(c.code) & (T.TRAP | 0x10000)));
    return { type: 1, action: (canAttack || toSet) && D.phase !== 256 ? 6 : 7, index: null };
  };
  if (D.aiSteps > (lvl === 'easy' ? 25 : 70)) return endOrBattle();
  const main2 = D.phase === 256;
  // ha già il danno per vincere (campo avversario vuoto): subito in battaglia
  if (!main2 && lvl !== 'easy' && req.to_bp && D.turn > 1 && !oppField.m) {
    const dmg = myMons.filter(m => m.position & 0x1).reduce((t, m) => t + (m.attack || 0), 0);
    if (dmg >= D.lp[D.me]) return { type: 1, action: 6, index: null };
  }
  const opts = [];
  const add = (sc, resp, c) => { if (sc > 0) opts.push({ sc, resp, c }); };
  req.activates.forEach((c, i) => {
    if (!aiCanUse(c)) return;
    const g = effTags(c.code), t = cardType(c.code), loc = c.location & 0x3ff;
    let sc = 40;
    if (g.search) sc += 45;
    if (g.fromDeckSS) sc += 40;
    if (g.draw) sc += 35;
    if (g.summon) sc += 25;
    if ((t & 0x80000) && loc === L.HAND) sc += 55;                       // Magia Terreno dalla mano
    if ((g.destroy || g.banish || g.bounce) && !g.summon && !g.search) sc += oppField.all ? 30 : -60;   // rimozione: solo se c'è qualcosa
    if (g.handtrap && loc === L.HAND && lvl !== 'easy') return;         // gli hand trap si tengono per il turno avversario
    if (g.handtrap && loc === L.HAND) sc -= 70;
    if (g.negate && !g.summon && !g.search) sc -= 40;                    // una negazione si usa in risposta
    if ((t & T.TRAP) && !(g.summon || g.search)) sc -= 30;               // trappole: meglio nel turno avversario
    if (g.lpCost && D.lp[cpu] < 2000) sc -= 50;
    add(sc, { type: 1, action: 5, index: i }, c);
  });
  req.special_summons.forEach((c, i) => {
    if (!aiCanUse(c, 1)) return;
    const g = effTags(c.code), t = cardType(c.code);
    let sc = 55 + cardValue(c) / 120;
    if (isExtraType(t)) sc += 8;
    if (g.onSummon) sc += 12;
    add(sc, { type: 1, action: 1, index: i }, c);
  });
  if (!main2 || lvl !== 'easy') {
    let summonable = 0;
    req.summons.forEach((c, i) => {
      if (!aiSummonOk(c, 'summon', req, lvl)) return;
      const g = effTags(c.code);
      summonable++;
      add(38 + cardValue(c) / 250 + (g.onNormal ? 30 : 0) + (g.starter ? 18 : 0) + (g.summon ? 10 : 0), { type: 1, action: 0, index: i }, null);
    });
    // mostro coperto: solo come ultima cosa del turno, mai in Main Phase 1 prima della battaglia
    if (!summonable) req.monster_sets.forEach((c, i) => { if (aiSummonOk(c, 'set', req, lvl)) add(cardType(c.code) & 0x200000 ? 10 : 4, { type: 1, action: 3, index: i }, null); });
  }
  // Trappole e Magie Rapide: si coprono, prima di passare il turno
  req.spell_sets.forEach((c, i) => {
    const t = cardType(c.code);
    // come si gioca oggi: le carte si coprono a fine turno (Main Phase 2), non prima di attaccare
    if ((t & T.TRAP) || (t & 0x10000)) add(main2 || !req.to_bp || D.turn === 1 ? 12 : lvl === 'easy' ? 6 : 0, { type: 1, action: 4, index: i }, null);
  });
  if (!opts.length) return endOrBattle();
  opts.sort((a, b) => b.sc - a.sc);
  let pick = opts[0];
  if (lvl === 'easy') {
    if (!chance(0.75)) return endOrBattle();
    pick = opts[rnd(Math.min(3, opts.length))];
  }
  if (pick.c) aiMark(pick.c);
  return pick.resp;
}

function aiBattle(req, lvl) {
  const cpu = aiCpu();
  D.aiAtk = (D.aiAtkTurn === D.turn ? D.aiAtk || 0 : 0) + 1;
  D.aiAtkTurn = D.turn;
  const leave = { type: 0, action: req.to_m2 && lvl !== 'easy' ? 2 : 3, index: null };
  if (D.aiAtk > 12) return leave;
  // effetti rapidi in battaglia
  const chains = req.chains.map((c, i) => ({ c, i })).filter(({ c }) => aiCanUse(c, 1) && !effTags(c.code).handtrap);
  if (chains.length && chance(lvl === 'easy' ? 0.3 : 0.5)) { aiMark(chains[0].c); return { type: 0, action: 0, index: chains[0].i }; }
  const foes = monsters(D.me);
  const opLp = D.lp[D.me];
  // colpo finale: se gli attacchi diretti bastano, si attacca diretto
  const directAtk = req.attacks.filter(a => a.can_direct).map(a => (fieldMon(cpu, a.sequence) || {}).attack || 0);
  const lethalNow = !foes.length && directAtk.reduce((s, x) => s + x, 0) >= opLp;
  let best = null;
  req.attacks.forEach((a, i) => {
    const me = fieldMon(cpu, a.sequence);
    if (!me) return;
    const atk = me.attack || 0;
    if (a.can_direct && !foes.length) { const sc = 100000 + atk + (lethalNow ? 50000 : 0); if (!best || sc > best.sc) best = { i, sc, atk }; return; }
    if (a.can_direct && atk >= opLp) { const sc = 200000; if (!best || sc > best.sc) best = { i, sc, atk }; return; }
    const beatable = foes.filter(f => atk > defenderStat(f, lvl) || (lvl === 'easy' && chance(0.15)));
    if (a.can_direct && lvl !== 'easy' && !beatable.length && atk > 0) { const sc = 50000 + atk; if (!best || sc > best.sc) best = { i, sc, atk }; return; }
    if (!beatable.length) return;
    // il bersaglio più prezioso; a parità, quello che fa più danno (mostri in Attacco)
    const val = f => cardValue(Object.assign({ location: L.MZONE }, f)) + (f.position & 0x1 ? (atk - f.attack) / 4 : 0);
    const tgt = pickMax(beatable, val);
    const sc = val(tgt) + (atk - defenderStat(tgt, lvl)) / 10;
    if (!best || sc > best.sc) best = { i, sc, atk };
  });
  if (best) { D.aiAtkVal = best.atk; return { type: 0, action: 1, index: best.i }; }
  return leave;
}

function aiChain(req, lvl) {
  if (req.forced) return { type: 8, index: 0 };
  const cpu = aiCpu();
  const opts = req.selects.map((c, i) => ({ c, i })).filter(({ c }) => aiCanUse(c, 1));
  if (!opts.length) return { type: 8, index: null };
  if (lvl === 'easy') {
    if (!chance(0.35)) return { type: 8, index: null };
    const o = opts[rnd(opts.length)]; aiMark(o.c); return { type: 8, index: o.i };
  }
  const reacting = D.chainBy === D.me || (D.atkBy === D.me && D.phase >= 8 && D.phase <= 128);
  const ownTurn = D.tp === cpu;
  const threat = reacting ? chainThreat() : 0;
  const atkThreat = D.atkBy === D.me && D.phase >= 8 && D.phase <= 128;
  const score = ({ c }) => {
    const g = effTags(c.code), t = cardType(c.code), loc = c.location & 0x3ff;
    // Maxx "C" / Mulcharmy: in risposta a una giocata dell'avversario in Main Phase (non a vuoto in Standby);
    // sotto un'interruzione su una giocata importante
    if (g.staple === 'draw') return !ownTurn && D.phase >= 4 && D.chainBy === D.me ? 100 : -1;
    if (g.staple === 'punish') return !ownTurn ? 140 : -1;
    if (reacting) {
      // le interruzioni (hand trap, negazioni, rimozioni) si usano solo su qualcosa che conta
      if (g.handtrap || g.negate) return threat >= 3 ? 90 + threat * 5 : threat >= 2 && !ownTurn ? 40 : -1;
      if (g.destroy || g.banish || g.bounce) return threat >= 2 || atkThreat ? 70 : 20;
      return 30;                                     // altri effetti rapidi
    }
    // nel proprio turno: effetti innescati di mostri e carte nel Cimitero/mano (non le trappole)
    if (ownTurn && (loc === L.MZONE || loc === L.GRAVE || loc === L.HAND || loc === L.REMOVED || loc === L.SZONE) && !(t & T.TRAP)) {
      if (g.handtrap && loc === L.HAND) return -1;
      return 50 + (g.starter ? 20 : 0) + (g.summon ? 10 : 0);
    }
    // turno avversario, nessuna minaccia: trappole che evocano o pescano alla fine del turno
    if (!ownTurn && D.phase === 512 && (t & T.TRAP) && (g.summon || g.draw || g.search)) return 25;
    return -1;
  };
  const best = pickMax(opts, score);
  if (!best || score(best) <= 0) return { type: 8, index: null };
  aiMark(best.c);
  return { type: 8, index: best.i };
}

function aiSum(req) {
  const val = c => c.amount & 0xffff, val2 = c => c.amount >>> 16;
  const must = req.selects_must.reduce((a, c) => a + val(c), 0);
  const n = req.selects.length;
  const order = req.selects.map((c, i) => i).sort((a, b) => cardValue(req.selects[a]) - cardValue(req.selects[b]));
  if (n <= 14) {
    let best = null;
    for (let mask = 1; mask < (1 << n); mask++) {
      let sum = must, cnt = req.selects_must.length, cost = 0;
      const ids = [];
      for (let i = 0; i < n; i++) if (mask & (1 << i)) {
        const c = req.selects[i];
        sum += val(c); cnt++; cost += cardValue(c) - (effTags(c.code).gyEffect ? 900 : 0); ids.push(i);
      }
      const ok = req.select_max ? sum >= req.amount : (sum === req.amount);
      if (!ok || (req.max && (cnt < req.min || cnt > req.max))) continue;
      if (!best || cost < best.cost) best = { ids, cost };
    }
    if (best) return { type: 14, indicies: best.ids };
  }
  let sum = must; const pick = [];
  for (const i of order) { if (sum >= req.amount) break; pick.push(i); sum += val(req.selects[i]) || val2(req.selects[i]); }
  return { type: 14, indicies: pick.sort((a, b) => a - b) };
}

function aiAnswer(req, lvl) {
  const hint = D.aiHint || 0;
  switch (req.type) {
    case 11: return aiIdle(req, lvl);
    case 10: return aiBattle(req, lvl);
    case 16: return aiChain(req, lvl);
    case 12: {
      // "vuoi usare l'effetto?": sì, tranne gli hand trap fuori luogo nel proprio turno
      if (lvl === 'easy') return { type: 2, yes: chance(0.7) };
      const g = effTags(req.code);
      return { type: 2, yes: !(g.handtrap && D.tp === aiCpu()) };
    }
    case 13: return { type: 3, yes: lvl === 'easy' ? chance(0.6) : true };
    case 14: return { type: 4, index: lvl === 'easy' ? rnd(req.options.length) : 0 };
    case 15: {
      const n = Math.max(req.min, 1);
      if (hint === 549 && D.aiAtkVal !== undefined) {   // bersaglio dell'attacco: il più prezioso tra quelli che batte
        const ok = req.selects.map((c, i) => ({ c, i })).filter(({ c }) => {
          const f = fieldMon(c.controller, c.sequence);
          return f && D.aiAtkVal > defenderStat(f, lvl);
        });
        if (ok.length) return { type: 5, indicies: [pickMax(ok, ({ c }) => cardValue(c)).i] };
      }
      return { type: 5, indicies: aiRank(req.selects, hint, lvl).slice(0, n).sort((a, b) => a - b) };
    }
    case 20: return { type: 12, indicies: aiRank(req.selects, 500, lvl).slice(0, req.min).sort((a, b) => a - b) };
    case 23: return aiSum(req);
    case 26: {
      if (req.can_finish && req.unselect_cards.length >= Math.max(req.min, 1)) return { type: 7, index: null };
      if (!req.select_cards.length) return { type: 7, index: null };
      return { type: 7, index: aiRank(req.select_cards, hint, lvl)[0] };
    }
    case 19: {
      const ci = info(req.code);
      const strongest = Math.max(0, ...monsters(D.me).filter(m => !(m.position & 0xA)).map(m => m.attack || 0));
      // in Attacco se regge il confronto con i tuoi mostri, altrimenti in Difesa
      const atkPos = !ci || (ci.data.attack >= ci.data.defense && ci.data.attack >= Math.min(strongest, 2400)) || ci.data.attack >= 2500;
      const order = atkPos ? [1, 4, 2, 8] : [4, 1, 8, 2];
      for (const p of order) if (req.positions & p) return { type: 11, position: p };
      return null;
    }
    case 142: { // dichiara una carta: una del tuo deck che rispetta le condizioni
      for (const code of new Set(D.cfg.mine.cards)) {
        const c = info(code);
        try { if (c && (!req.opcodes || !req.opcodes.length || cardMatchesOpcode(c.data, req.opcodes))) return { type: 18, card: c.data.code }; } catch {}
      }
      return null;
    }
  }
  return null;
}

/* ============================================================
   CPU Difficile: prima di ogni scelta importante prova le alternative su un duello "ombra"
   (stesso seme e stesse scelte fatte finora, quindi identico a quello vero), gioca il resto
   del turno con la strategia Normale e valuta il campo a fine turno. Sceglie la mossa migliore.
   Ha un tempo massimo per decisione, così non resta ferma a pensare troppo.
   ============================================================ */
function hardCandidates(req) {
  const cpu = aiCpu();
  const out = [], seen = new Set();
  const add = (resp, c, key) => { if (seen.has(key)) return; seen.add(key); out.push({ resp, c }); };
  if (req.type === 11) {
    if (D.aiStepTurn === D.turn && (D.aiSteps || 0) > 70) return null;
    // per prima la mossa che sceglierebbe la Normale: se il tempo finisce, è comunque una buona mossa
    const saved = { s: D.aiSteps, t: D.aiStepTurn, u: D.aiUsed && new Map(D.aiUsed) };
    const normal = aiIdle(req, 'normal');
    D.aiSteps = saved.s; D.aiStepTurn = saved.t; D.aiUsed = saved.u || new Map();
    if (normal) add(normal, null, 'normal');
    req.activates.forEach((c, i) => { if (aiCanUse(c) && !(effTags(c.code).handtrap && (c.location & 0x3ff) === L.HAND)) add({ type: 1, action: 5, index: i }, c, `a${i}`); });
    req.special_summons.forEach((c, i) => { if (aiCanUse(c, 1)) add({ type: 1, action: 1, index: i }, c, `s${i}`); });
    req.summons.forEach((c, i) => { if (aiSummonOk(c, 'summon', req, 'hard')) add({ type: 1, action: 0, index: i }, null, `n${i}`); });
    req.monster_sets.forEach((c, i) => { if (aiSummonOk(c, 'set', req, 'hard')) add({ type: 1, action: 3, index: i }, null, `m${i}`); });
    const endTurn = D.phase === 256 || D.turn === 1 || !req.to_bp;
    req.spell_sets.forEach((c, i) => { if (endTurn && cardType(c.code) & (T.TRAP | 0x10000)) add({ type: 1, action: 4, index: i }, null, `t${i}`); });
    if (req.to_bp && D.turn > 1) add({ type: 1, action: 6, index: null }, null, 'bp');
    if (req.to_ep) add({ type: 1, action: 7, index: null }, null, 'ep');
    // le chiavi "a/s/n…" e "normal" possono coincidere: tolgo i doppioni della stessa risposta
    const uniq = new Map();
    for (const o of out) { const k = JSON.stringify(o.resp); if (!uniq.has(k)) uniq.set(k, o); }
    return [...uniq.values()].slice(0, 22);
  }
  // scelta di una carta (cercare, evocare, mandare al Cimitero, materiali…): prova ciascuna, se sono poche
  if (req.type === 15 && req.max === 1 && req.min <= 1 && req.selects.length > 1 && req.selects.length <= 10
      && !H_HARMFUL.includes(D.aiHint) && req.selects.every(c => c.controller === cpu)) {
    const first = aiRank(req.selects, D.aiHint || 0, 'normal')[0];
    add({ type: 5, indicies: [first] }, null, `c${first}`);
    req.selects.forEach((c, i) => add({ type: 5, indicies: [i] }, null, `c${i}`));
    return out;
  }
  // scelta tra più effetti della stessa carta
  if (req.type === 14 && req.options.length > 1 && req.options.length <= 5) {
    req.options.forEach((o, i) => add({ type: 4, index: i }, null, `o${i}`));
    return out;
  }
  // risposta a una giocata dell'avversario: "lascio risolvere" contro ogni interruzione possibile,
  // simulate fino a quando la catena (e quello che innesca) è finita
  if (req.type === 16 && !req.forced && D.chainBy === D.me && req.selects.length) {
    const opts = req.selects.map((c, i) => ({ c, i })).filter(({ c }) => aiCanUse(c, 1));
    if (opts.some(({ c }) => effTags(c.code).staple === 'punish')) return null;   // Nibiru, Droll: decide la tabella
    const ints = opts.filter(({ c }) => (effTags(c.code).interrupt || effTags(c.code).handtrap) && effTags(c.code).staple !== 'draw').slice(0, 5);
    if (!ints.length) return null;
    add({ type: 8, index: null }, null, 'pass');
    ints.forEach(({ c, i }) => add({ type: 8, index: i }, c, `r${i}`));
    out.mode = 'chain';
    return out;
  }
  // nel proprio turno: attivare o no un effetto innescato facoltativo
  if (req.type === 16 && !req.forced && D.tp === cpu && req.selects.length && req.selects.length <= 4) {
    add({ type: 8, index: null }, null, 'no');
    // gli hand trap in mano (Ash, Maxx "C"…) nel proprio turno non si usano: si tengono per il turno avversario
    req.selects.forEach((c, i) => { if (aiCanUse(c, 1) && !(effTags(c.code).handtrap && (c.location & 0x3ff) === L.HAND)) add({ type: 8, index: i }, c, `k${i}`); });
    return out.length > 1 ? out : null;
  }
  return null;
}

/* valutazione del campo dal punto di vista della CPU */
function evaluateBoard(cpu) {
  const opp = 1 - cpu;
  if (D.over) return D.over.winner === cpu ? 1e7 : D.over.winner === opp ? -1e7 : 0;
  const side = p => {
    let v = 0;
    const mz = E.core.duelQueryLocation(D.h, { flags: 1 | 2 | 8 | 256 | 512, controller: p, location: L.MZONE }) || [];
    // campo finale "da giocatore": contano soprattutto le interruzioni che restano in piedi per il turno avversario
    for (const c of mz) {
      if (!exists(c)) continue;
      const ci = info(c.code), t = ci ? ci.data.type : 0, g = effTags(c.code);
      v += 650 + Math.max(c.attack || 0, (c.defense || 0) * 0.8) + (isExtraType(t) ? 700 : 0) + (t & T.EFFECT ? 350 : 0)
        + (g.interrupt ? (g.quick ? 1500 : 900) : 0) + (g.quick && !g.interrupt ? 250 : 0);
    }
    const sz = E.core.duelQueryLocation(D.h, { flags: 1 | 2, controller: p, location: L.SZONE }) || [];
    for (const c of sz) if (exists(c)) v += (c.position & 0xA) ? 750 : 320 + (c.code && effTags(c.code).interrupt ? 600 : 0);
    const hand = E.core.duelQueryLocation(D.h, { flags: 1, controller: p, location: L.HAND }) || [];
    for (const c of hand) if (exists(c)) v += 400 + (p === cpu && c.code && effTags(c.code).handtrap ? 900 : 0);
    // Cimitero: le carte con effetti da lì sono risorse per il turno dopo
    for (const c of E.core.duelQueryLocation(D.h, { flags: 1, controller: p, location: L.GRAVE }) || [])
      if (exists(c)) v += 35 + (c.code && effTags(c.code).gyEffect ? 140 : 0);
    return v;
  };
  return side(cpu) - side(opp) * 1.1 + (D.lp[cpu] - D.lp[opp]) * 0.6;
}

/* forza di una parte (per le risposte): campo, mano (le carte cercate contano per quello che sono), Cimitero */
function sidePower(p, cpu) {
  let v = 0;
  for (const c of E.core.duelQueryLocation(D.h, { flags: 1 | 2 | 8 | 256 | 512, controller: p, location: L.MZONE }) || [])
    if (exists(c)) v += 500 + cardValue(Object.assign({ location: L.MZONE }, c));
  for (const c of E.core.duelQueryLocation(D.h, { flags: 1 | 2, controller: p, location: L.SZONE }) || [])
    if (exists(c)) v += (c.position & 0xA) ? 700 : 350 + (c.code && effTags(c.code).interrupt ? 450 : 0);
  for (const c of E.core.duelQueryLocation(D.h, { flags: 1, controller: p, location: L.HAND }) || [])
    if (exists(c)) v += 450 + (c.code ? cardValue(Object.assign({ location: L.HAND }, c)) * 0.35 : 300)
      + (p === cpu && c.code && effTags(c.code).handtrap ? 450 : 0);
  for (const c of E.core.duelQueryLocation(D.h, { flags: 1, controller: p, location: L.GRAVE }) || [])
    if (exists(c)) v += 40 + (c.code && effTags(c.code).gyEffect ? 160 : 0);
  return v;
}
function responseScore(cpu) {
  const opp = 1 - cpu;
  if (D.over) return D.over.winner === cpu ? 1e7 : D.over.winner === opp ? -1e7 : 0;
  return sidePower(cpu, cpu) - sidePower(opp, cpu) * 1.15 + (D.lp[cpu] - D.lp[opp]) * 0.3;
}

function proxyAnswer(req) {
  const me = D.me;
  D.me = 1 - me;                    // aiAnswer ragiona per "la CPU": per un attimo la CPU è l'umano
  try { return aiAnswer(req, 'normal') || bot(req); } catch { return bot(req); } finally { D.me = me; }
}
/* gioca un duello "ombra" con le scelte fatte finora + la mossa da provare, fino alla fine del turno della CPU
   (mode 'chain': per decidere una risposta, fino alla fine del turno in corso, con entrambi i giocatori che giocano) */
function simulate(base, prefix, candidate, mode, seq) {
  const real = D;
  let score = -Infinity;
  let kids = null, seqOk = true, si = 0;
  try {
    createDuel(base.cfg, null, base.setup);
    D.sim = true;
    D.aiUsed = base.aiUsed ? new Map(base.aiUsed) : new Map();
    D.aiSteps = base.aiSteps; D.aiStepTurn = base.aiStepTurn;
    const cpu = 1 - base.me;
    const queue = candidate === undefined ? prefix.slice() : prefix.concat([candidate]);
    let steps = 0, done = false;
    while (!done && steps < 4000) {
      const st = E.core.duelProcess(D.h);
      for (const m of E.core.duelGetMessage(D.h)) {
        onMsg(m);
        if (!queue.length && m.type === 40 && (mode === 'chain' || m.player !== cpu)) done = true;
      }
      D.fx = [];
      if (done || D.over || st === OcgProcessResult.END) break;
      if (st !== OcgProcessResult.WAITING) continue;
      const req = D.req;
      if (!req) break;
      let resp;
      if (queue.length) resp = queue.shift();
      else if (req.player === cpu && req.type === 11 && seq) {
        // piano del turno: le prossime mosse della Main Phase sono quelle della sequenza; finita la sequenza
        // si annotano le mosse possibili (per allungarla) e si continua con la strategia Normale
        if (si < seq.length) {
          const f = idleFind(req, seq[si++]);
          if (f) { resp = f.resp; if (f.c) aiMark(f.c); }
          else { seqOk = false; resp = aiAnswer(req, 'normal') || bot(req); }
        } else {
          if (!kids) kids = idleCands(req);
          resp = aiAnswer(req, 'normal') || bot(req);
        }
      }
      else if (req.player === cpu) resp = aiAnswer(req, 'normal') || bot(req);
      // il giocatore umano: per le risposte gioca anche lui (strategia Normale, dal suo punto di vista),
      // così si vede la combo che parte se lo starter risolve; per i piani della CPU invece non risponde
      else resp = mode === 'chain' ? proxyAnswer(req) : bot(req);
      send(resp);
      steps++;
    }
    score = mode === 'chain' ? responseScore(cpu) : evaluateBoard(cpu);
  } catch (e) { console.warn('simulazione:', e); }
  finally {
    try { if (D && D !== real) E.core.destroyDuel(D.h); } catch {}
    D = real;
  }
  if (mode === 'plan') return { score: seqOk ? score : -Infinity, kids: kids || [] };
  return score;
}

/* ============================================================
   CPU Difficile, fase C: piano del turno.
   Le mosse della Main Phase hanno un "nome" stabile (tipo, carta, zona, effetto), così una sequenza
   trovata nella simulazione si ritrova uguale nel duello vero. Ricerca a fascio nel Worker:
   dal punto attuale si provano tutte le mosse, si tengono le migliori, si allungano di una mossa, e così via
   fino a 5 mosse o al tempo massimo. La sequenza migliore diventa il piano, seguito senza ripensarci
   finché tu non rispondi con qualcosa o il piano finisce.
   ============================================================ */
const PLAN_BEAM = 3, PLAN_KIDS = 6, PLAN_DEPTH = 5, PLAN_BUDGET = 3000, PLAN_MAX_PER_TURN = 6;
const idleId = (kind, c) => c ? `${kind}:${c.code}:${c.controller}:${c.location}:${c.sequence}:${c.description || 0}` : kind;
function idleLists(req) {
  return [['a', req.activates, 5], ['s', req.special_summons, 1], ['n', req.summons, 0], ['m', req.monster_sets, 3], ['t', req.spell_sets, 4]];
}
function idleFind(req, id) {
  if (id === 'bp') return req.to_bp ? { resp: { type: 1, action: 6, index: null } } : null;
  if (id === 'ep') return req.to_ep ? { resp: { type: 1, action: 7, index: null } } : null;
  for (const [k, list, action] of idleLists(req)) {
    if (!id.startsWith(k + ':')) continue;
    const i = (list || []).findIndex(c => idleId(k, c) === id);
    if (i >= 0) return { resp: { type: 1, action, index: i }, c: (k === 'a' || k === 's') ? list[i] : null };
  }
  return null;
}
/* mosse sensate della Main Phase, prima quella che sceglierebbe la Normale */
function idleCands(req) {
  const out = [], seen = new Set();
  const push = id => { if (id && !seen.has(id)) { seen.add(id); out.push(id); } };
  const saved = { s: D.aiSteps, t: D.aiStepTurn, u: D.aiUsed && new Map(D.aiUsed) };
  let normal = null;
  try { normal = aiIdle(req, 'normal'); } catch {}
  D.aiSteps = saved.s; D.aiStepTurn = saved.t; D.aiUsed = saved.u || new Map();
  if (normal) {
    if (normal.action === 6) push('bp'); else if (normal.action === 7) push('ep');
    else for (const [k, list, action] of idleLists(req)) if (action === normal.action && list && list[normal.index]) push(idleId(k, list[normal.index]));
  }
  (req.activates || []).forEach(c => { if (aiCanUse(c) && !(effTags(c.code).handtrap && (c.location & 0x3ff) === L.HAND)) push(idleId('a', c)); });
  (req.special_summons || []).forEach(c => { if (aiCanUse(c, 1)) push(idleId('s', c)); });
  (req.summons || []).forEach(c => { if (aiSummonOk(c, 'summon', req, 'hard')) push(idleId('n', c)); });
  const endTurn = D.phase === 256 || D.turn === 1 || !req.to_bp;
  (req.monster_sets || []).forEach(c => { if (aiSummonOk(c, 'set', req, 'hard')) push(idleId('m', c)); });
  (req.spell_sets || []).forEach(c => { if (endTurn && cardType(c.code) & (T.TRAP | 0x10000)) push(idleId('t', c)); });
  if (req.to_bp && D.turn > 1) push('bp');
  if (req.to_ep) push('ep');
  return out.slice(0, 12);
}
/* ricerca a fascio (gira nel Worker) */
function planSearch(base, prefix, budget) {
  const t0 = vnow();
  let n = 0;
  const run = seq => { n++; return simulate(base, prefix, undefined, 'plan', seq); };
  const root = run([]);                         // strategia Normale da qui: punteggio di riferimento e prime mosse
  let best = { seq: [], score: root.score };
  let frontier = [{ seq: [], kids: root.kids }];
  const dbg = { kids0: root.kids.length, inval: 0, d0: [] };
  for (let depth = 0; depth < PLAN_DEPTH && frontier.length; depth++) {
    const next = [];
    for (const node of frontier) {
      for (const id of node.kids.slice(0, depth ? PLAN_KIDS : 12)) {
        if (vnow() - t0 > budget) break;
        const seq = node.seq.concat([id]);
        const r = run(seq);
        if (r.score === -Infinity) { dbg.inval++; continue; }
        if (!depth) dbg.d0.push(id.split(':').slice(0, 2).join(':') + '=' + Math.round(r.score));
        next.push({ seq, score: r.score, kids: id === 'ep' ? [] : r.kids });
        if (r.score > best.score) best = { seq, score: r.score };
      }
    }
    next.sort((a, b) => b.score - a.score);
    frontier = next.slice(0, PLAN_BEAM);
    if (vnow() - t0 > budget) break;
  }
  return { plan: best.seq, score: best.score, base: root.score, n, ms: Math.round(vnow() - t0), dbg };
}
async function planTurn() {
  const sw = simWorker();
  if (!sw) return null;
  try { await Promise.race([sw.ready, new Promise((_, rej) => later(() => rej(new Error('avvio lento')), 15000))]); } catch { return null; }
  const add = [...scripts].filter(([n]) => !sw.sent.has(n));
  add.forEach(([n]) => sw.sent.add(n));
  const base = D, id = ++sw.seq;
  const job = { cfg: base.cfg, setup: base.setup, me: base.me, aiUsed: base.aiUsed ? [...base.aiUsed] : null, aiSteps: base.aiSteps, aiStepTurn: base.aiStepTurn,
    prefix: base.history.slice(), mode: 'beam', budget: PLAN_BUDGET, scripts: add };
  const r = await new Promise(res => { sw.jobs.set(id, res); sw.w.postMessage({ type: 'sim', id, job }); });
  if (r.error || !r.scores || !r.scores.plan) { if (r.error) console.warn('[IA] piano nel Worker:', r.error); return null; }
  const p = r.scores;
  console.debug(`[IA] piano del turno: ${p.plan.length} mosse, ${p.n} simulazioni in ${p.ms} ms, punteggio ${Math.round(p.score)} (Normale ${Math.round(p.base)})`, JSON.stringify(p.dbg));
  return p;
}
/* il piano vale ancora? stesso turno e tu non hai attivato niente nel frattempo */
const planValid = () => D.cpuPlan && D.cpuPlan.turn === D.turn && D.cpuPlan.humanActs === (D.humanActs || 0) && D.cpuPlan.seq.length;

/* risposte: si interrompe solo se conviene davvero rispetto a lasciar risolvere (margine), altrimenti si tiene la carta */
const RESP_MARGIN = 350;
function keepUnlessWorth(cands, scores, best) {
  if (!best || cands.mode !== 'chain' || !best.c.resp || best.c.resp.index === null) return best;
  const pass = scores[0];
  if (pass === null || pass === undefined) return best;
  const l = D && D.lastLink;
  console.debug(`[IA] risposta a ${l ? nameOf(l.code) : '?'}: ` + cands.map((c, i) => `${c.c ? nameOf(c.c.code) : 'lascio'}=${scores[i] === undefined ? '-' : Math.round(scores[i])}`).join(', '));
  if (best.sc - pass < RESP_MARGIN) return { c: cands[0], sc: pass };
  console.debug(`[IA] risposta: interrompo (+${Math.round(best.sc - pass)} rispetto a lasciar risolvere)`);
  return best;
}
/* prova le alternative una alla volta, lasciando respirare l'interfaccia tra una prova e l'altra */
const HARD_BUDGET = 2500;   // ms massimi per una decisione
async function planHard(cands) {
  const base = D, prefix = base.history.slice();
  const mode = cands.mode;
  const viaWorker = await planInWorker(base, prefix, cands);
  if (D !== base || base.over) return null;
  if (viaWorker) return viaWorker;
  let best = null;
  const t0 = vnow(), scores = [];
  let n = 0;
  for (const c of cands) {
    await new Promise(r => later(r, 0));
    if (D !== base || base.over) return null;
    const sc = simulate(base, prefix, c.resp, mode);
    n++;
    if (!best || sc > best.sc) best = { c, sc };
    scores.push(sc);
    if (vnow() - t0 > HARD_BUDGET) break;
  }
  best = keepUnlessWorth(cands, scores, best);
  console.debug(`[IA] ${n}/${cands.length} alternative valutate in ${Math.round(vnow() - t0)} ms (storia: ${prefix.length} scelte)`);
  return best && best.c;
}


/* ---------- corsia separata (Web Worker) per i "duelli ombra" della CPU Difficile ----------
   Il Worker ha il suo motore, gli stessi database (copiati dalla pagina) e gli stessi effetti delle carte:
   rigioca il duello fino a quel punto e prova le alternative senza bloccare animazioni e tocchi. */
let simW = null;
function simWorker() {
  if (typeof Worker === 'undefined' || !E || !E.bufs) return null;
  if (simW && simW.dead) return null;                 // non è partito: si resta sul thread principale
  if (simW && simW.nDbs === E.bufs.length) return simW;
  if (simW) { try { simW.w.terminate(); } catch {} simW = null; }
  try {
    const w = new Worker(new URL('./duel-worker.js', import.meta.url));
    const sw = { w, nDbs: E.bufs.length, sent: new Set(), jobs: new Map(), seq: 0, dead: false };
    sw.ready = new Promise((res, rej) => { sw.onReady = res; sw.onFail = rej; });
    sw.ready.catch(() => {});
    w.onmessage = e => {
      const m = e.data;
      if (m.type === 'ready') return sw.onReady();
      if (m.type === 'error') { sw.dead = true; console.warn('[IA] Worker non disponibile:', m.msg); sw.onFail(new Error(m.msg)); return; }
      const j = sw.jobs.get(m.id);
      if (j) { sw.jobs.delete(m.id); j(m); }
    };
    w.onerror = e => { sw.dead = true; console.warn('[IA] Worker:', e.message); sw.onFail(new Error(e.message)); sw.jobs.forEach(j => j({ error: e.message })); sw.jobs.clear(); };
    const sc = [...scripts];
    sc.forEach(([n]) => sw.sent.add(n));
    const dbs = E.bufs.map(b => b.slice(0));
    w.postMessage({ type: 'boot', dbs, sys: [...E.sys], scripts: sc }, dbs);
    simW = sw;
    return sw;
  } catch (e) { console.warn('[IA] Worker non avviato:', e); return null; }
}
async function planInWorker(base, prefix, cands) {
  const sw = simWorker();
  if (!sw) return null;
  try { await Promise.race([sw.ready, new Promise((_, rej) => later(() => rej(new Error('avvio lento')), 15000))]); } catch { return null; }
  const add = [...scripts].filter(([n]) => !sw.sent.has(n));
  add.forEach(([n]) => sw.sent.add(n));
  const id = ++sw.seq, t0 = vnow();
  const job = { cfg: base.cfg, setup: base.setup, me: base.me, aiUsed: base.aiUsed ? [...base.aiUsed] : null, aiSteps: base.aiSteps, aiStepTurn: base.aiStepTurn,
    prefix, cands: cands.map(c => c.resp), mode: cands.mode, budget: HARD_BUDGET, scripts: add };
  const r = await new Promise(res => { sw.jobs.set(id, res); sw.w.postMessage({ type: 'sim', id, job }); });
  if (r.error || !r.scores || !r.scores.length) { if (r.error) console.warn('[IA] simulazione nel Worker:', r.error); return null; }
  let best = null;
  r.scores.forEach((sc, i) => { if (sc !== null && (!best || sc > best.sc)) best = { c: cands[i], sc }; });
  best = keepUnlessWorth(cands, r.scores, best);
  console.debug(`[IA] (worker) ${r.scores.length}/${cands.length} alternative valutate in ${Math.round(vnow() - t0)} ms (storia: ${prefix.length} scelte)`);
  return best && best.c;
}
/* dentro il Worker: avvio con i dati ricevuti dalla pagina */
export async function workerBoot(m) {
  const [core] = await Promise.all([createCore({ sync: true }), loadSqlJs()]);
  const SQL = await initSqlJs({ locateFile: f => SQLJS + f });
  const strCols = Array.from({ length: 16 }, (_, i) => `t.str${i + 1}`).join(', ');
  const prep = d => ({
    db: d,
    stCard: d.prepare(`SELECT d.id, d.alias, d.type, d.atk, d.def, d.level, d.race, d.attribute,
      d.setcode & 65535 AS s0, (d.setcode >> 16) & 65535 AS s1, (d.setcode >> 32) & 65535 AS s2, (d.setcode >> 48) & 65535 AS s3,
      t.name, t.desc, ${strCols} FROM datas d JOIN texts t ON t.id = d.id WHERE d.id = ?`),
    stName: d.prepare(`SELECT d.id FROM datas d JOIN texts t ON t.id = d.id WHERE lower(t.name) = lower(?) ORDER BY d.alias = 0 DESC LIMIT 1`)
  });
  const dbs = m.dbs.map(b => prep(new SQL.Database(new Uint8Array(b))));
  E = { core: edisonCore(core), db: dbs[0].db, stCard: dbs[0].stCard, stSearch: null, sys: new Map(m.sys), dbs, SQL, prep, bufs: null };
  for (const [n, t] of m.scripts) scripts.set(n, t);
}
export function workerSim(job) {
  for (const [n, t] of job.scripts || []) scripts.set(n, t);
  const base = { cfg: job.cfg, setup: job.setup, me: job.me, aiUsed: job.aiUsed ? new Map(job.aiUsed) : null, aiSteps: job.aiSteps, aiStepTurn: job.aiStepTurn };
  if (job.mode === 'beam') return planSearch(base, job.prefix, job.budget);
  const t0 = vnow(), out = [];
  for (const resp of job.cands) {
    if (out.length && vnow() - t0 > job.budget) break;
    out.push(simulate(base, job.prefix, resp, job.mode));
  }
  return out;
}

/* avversario fermo: pesca e passa, risponde solo quando è obbligato */
function bot(req) {
  const random = D.botRetry > 0;
  const firstN = (n, len) => random ? shuffle([...Array(len).keys()]).slice(0, n) : [...Array(Math.min(n, len)).keys()];
  switch (req.type) {
    case 11: return { type: 1, action: req.to_ep ? 7 : 6, index: null };
    case 10: return { type: 0, action: req.to_ep ? 3 : 2, index: null };
    case 12: return { type: 2, yes: false };
    case 13: return { type: 3, yes: false };
    case 14: return { type: 4, index: random ? rnd(req.options.length) : 0 };
    case 15: return { type: 5, indicies: firstN(Math.max(req.min, 1), req.selects.length) };
    case 20: return { type: 12, indicies: firstN(req.min, req.selects.length) };
    case 16: return { type: 8, index: req.forced ? 0 : null };
    case 18: return { type: 10, places: freePlaces(req) };
    case 24: return { type: 9, places: freePlaces(req) };
    case 19: for (const p of [4, 1, 8, 2]) if (req.positions & p) return { type: 11, position: p }; return { type: 11, position: 1 };
    case 21: case 25: return { type: 15, order: null };
    case 22: return counterAuto(req);
    case 23: {
      const val = c => c.amount & 0xffff;
      let sum = req.selects_must.reduce((a, c) => a + val(c), 0);
      const pick = [];
      for (const i of firstN(req.selects.length, req.selects.length)) { if (sum >= req.amount) break; pick.push(i); sum += val(req.selects[i]); }
      return { type: 14, indicies: pick };
    }
    case 26:
      if (req.can_finish && req.unselect_cards.length >= req.min) return { type: 7, index: null };
      return { type: 7, index: req.select_cards.length ? (random ? rnd(req.select_cards.length) : 0) : null };
    case 140: return { type: 16, races: bitsOf(BigInt(req.available), req.count, 64).map(b => 1n << BigInt(b)) };
    case 141: return { type: 17, attributes: bitsOf(req.available, req.count, 8).map(b => 1 << b) };
    case 142: return { type: 18, card: 46986414 };
    case 143: return { type: 19, value: 0 };
    case 132: return { type: 20, value: 1 + rnd(3) };
  }
  return null;
}
function bitsOf(mask, count, n) {
  const out = [];
  for (let b = 0; b < n && out.length < count; b++) if ((typeof mask === 'bigint' ? (mask >> BigInt(b)) & 1n : (mask >> b) & 1)) out.push(b);
  return out;
}
/* zone libere di una richiesta SELECT_PLACE: un bit acceso = zona NON disponibile */
function zoneList(req) {
  const out = [];
  for (let i = 0; i < 32; i++) {
    if (req.field_mask & (1 << i)) continue;
    const k = i % 16;
    if (k > 12) continue;
    out.push({ player: i < 16 ? req.player : 1 - req.player, location: k < 8 ? L.MZONE : L.SZONE, sequence: k < 8 ? k : k - 8 });
  }
  return out;
}
const freePlaces = req => zoneList(req).slice(0, req.count);

/* ---------- interfaccia ---------- */
const view = () => typeof document === 'undefined' ? null : document.getElementById('duelView');
/* retro di una carta del giocatore p, con la sleeve del suo deck (se scelta) */
function backHTML(p, cls = '') {
  const x = (p === D.me ? D.cfg.mine : D.cfg.opp) || {};
  return sleeveBackHTML(x.sleeve, x.holo, cls);
}
const keyOf = (p, loc, seq) => `${p}|${loc}|${seq}`;

function q(p, loc) { return E.core.duelQueryLocation(D.h, { flags: QF, controller: p, location: loc }) || []; }

/* azioni disponibili per ogni carta, dalla richiesta in corso */
function actionMap() {
  const map = new Map();
  const r = D.req;
  if (!r || r.player !== D.me || D.watch) return map;
  const add = (list, label, resp, cat) => (list || []).forEach((c, i) => {
    const k = keyOf(c.controller, c.location, c.sequence);
    if (!map.has(k)) map.set(k, []);
    map.get(k).push({ label: typeof label === 'function' ? label(c) : label, resp: resp(i), cat });
  });
  const actLabel = c => { const d = descText(c.description, c.code); return d && !/^Activate$/i.test(d) ? `Attiva: ${d}` : 'Attiva'; };
  if (r.type === 11) {
    add(r.summons, 'Evocazione Normale', i => ({ type: 1, action: 0, index: i }), 'sum');
    add(r.special_summons, 'Evocazione Speciale', i => ({ type: 1, action: 1, index: i }), 'sum');
    add(r.pos_changes, 'Cambia posizione', i => ({ type: 1, action: 2, index: i }), 'pos');
    add(r.monster_sets, 'Posiziona coperto', i => ({ type: 1, action: 3, index: i }), 'sum');
    add(r.spell_sets, 'Posiziona', i => ({ type: 1, action: 4, index: i }), 'sset');
    add(r.activates, actLabel, i => ({ type: 1, action: 5, index: i }), 'eff');
  } else if (r.type === 10) {
    add(r.attacks, c => c.can_direct ? 'Attacca (anche diretto)' : 'Attacca', i => ({ type: 0, action: 1, index: i }), 'atk');
    add(r.chains, actLabel, i => ({ type: 0, action: 0, index: i }), 'eff');
  }
  return map;
}
/* colore del bagliore: giallo = effetto attivabile, azzurro = evocazione o mostro da posizionare,
   rosso = può attaccare; nessun bagliore se si può solo posizionare una Magia/Trappola o cambiare posizione */
function glowOf(list) {
  if (!list || !list.length) return '';
  const cats = new Set(list.map(a => a.cat));
  return cats.has('eff') ? 'g-eff' : cats.has('sum') ? 'g-sum' : cats.has('atk') ? 'g-atk' : '';
}

/* zone selezionabili durante SELECT_PLACE */
/* scelta di carte che stanno tutte sul campo (es. bersaglio di Tifone Spaziale Mistico):
   si toccano direttamente sul tavolo; "Lista" apre comunque l'elenco */
function fieldPickable(req) {
  if (!req || req.player !== D.me || (req.type !== 15 && req.type !== 26)) return null;
  const list = req.type === 15 ? req.selects : [...req.select_cards, ...req.unselect_cards];
  if (!list.length) return null;
  const m = new Map();
  for (let i = 0; i < list.length; i++) {
    const c = list[i];
    const loc = c.location & 0xff;
    if ((loc !== L.MZONE && loc !== L.SZONE) || (c.location & L.OVERLAY)) return null;
    const k = keyOf(c.controller, loc, c.sequence);
    if (m.has(k)) return null;
    m.set(k, i);
  }
  return m;
}
function targetSet() {
  return D.req && D.mode === 'target' ? fieldPickable(D.req) || new Map() : new Map();
}
function targetDone() {
  const req = D.req, sel = [...D.tsel].sort((a, b) => a - b);
  answer({ type: 5, indicies: sel });
}
function onTarget(k) {
  const req = D.req, i = targetSet().get(k);
  if (i === undefined) return false;
  sfx('tap');
  if (req.type === 26) { answer({ type: 7, index: i }); return true; }
  if (D.tsel.has(i)) D.tsel.delete(i);
  else {
    if (D.tsel.size >= req.max) { if (req.max === 1) D.tsel.clear(); else return true; }
    D.tsel.add(i);
  }
  // numero fisso di carte da scegliere: 1 bersaglio si conferma subito; con più carte (es. 2 tributi) si conferma
  // da solo solo se non c'era altra scelta (le carte possibili sono proprio quelle), altrimenti si preme "Conferma"
  if (req.min === req.max && D.tsel.size === req.max && (req.max === 1 || req.selects.length === req.max)) {
    if (req.max === 1) { targetDone(); return true; }
    render();
    const myReq = req;
    later(() => { if (D && D.req === myReq && D.mode === 'target' && D.tsel.size === myReq.max) targetDone(); }, 380);
    return true;
  }
  render();
  return true;
}
function placeSet() {
  const s = new Map();
  if (D.req && D.mode === 'place') for (const z of zoneList(D.req)) s.set(keyOf(z.player, z.location, z.sequence), z);
  return s;
}

const exists = c => !!c && !!(c.code || c.position);
/* zona vuota ma non utilizzabile: lo dice il motore (MSG_FIELD_DISABLED), qui si spiega solo il perché */
const isTrapMon = c => exists(c) && !!(c.type & 0x100);
function zoneLock(p, loc, seq) {
  if (!D.locked || seq > 4 || (loc !== L.MZONE && loc !== L.SZONE)) return '';
  if (!((D.locked >>> (p * 16 + (loc === L.SZONE ? 8 : 0) + seq)) & 1)) return '';
  const tm = loc === L.SZONE && D.cfg.rules === 'edison' ? (D.state[p].m || []).filter(isTrapMon) : [];
  return tm.length === 1 ? `Zona occupata da ${nameOf(tm[0].code)}: in Edison un Mostro Trappola blocca anche la sua zona Magie/Trappole`
    : tm.length ? 'Zona occupata da un Mostro Trappola: in Edison blocca anche la sua zona Magie/Trappole' : 'Zona bloccata: ora non si può usare';
}
function cardHTML(c, p, loc, seq, opts = {}) {
  const k = keyOf(p, loc, seq);
  const cls = ['dc'];
  // contorno solo se c'è davvero qualcosa da fare (effetto, evocazione, attacco): "cambia posizione" o "posiziona"
  // da soli non lo accendono, altrimenti una carta che ha già usato l'effetto sembra ancora attivabile
  if (opts.act) cls.push(opts.glow ? 'act' : 'tap');
  if (opts.glow) cls.push(opts.glow);
  if (opts.place) cls.push('place');
  if (opts.picked) cls.push('picked');
  if (opts.tgt) cls.push(opts.tgt);
  if (opts.enter && !D.silent) cls.push('enter');
  const lock = exists(c) ? '' : zoneLock(p, loc, seq);
  if (lock) return `<div class="${cls.join(' ')} empty locked" data-k="${k}" aria-label="${esc(lock)}"><i>🔒</i></div>`;
  if (!exists(c)) {
    return `<div class="${cls.join(' ')} empty" data-k="${k}"></div>`;
  }
  const onField = loc === L.MZONE || loc === L.SZONE;
  const facedown = onField && (c.position & 0xA);
  // le carte dell'avversario si vedono se sono scoperte o rese pubbliche da un effetto (es. Mind Scan)
  const showFace = c.code && (!facedown || p === D.me || c.isPublic);
  if (loc === L.MZONE && (c.position & 0xC)) cls.push('def');
  if (facedown) cls.push(showFace ? 'fd-own' : 'fd');
  if (p !== D.me && !opts.upright) cls.push('opp');
  const isMon = loc === L.MZONE && !facedown;
  // ATK/DEF colorati: verde se aumentati da un effetto, rosso se diminuiti
  const sv = (v, base) => `<i class="${base === undefined || v === base ? '' : v > base ? 'up' : 'down'}">${v}</i>`;
  const stat = isMon ? (c.type & T.LINK ? sv(c.attack, c.baseAttack) : `${sv(c.attack, c.baseAttack)}/${sv(c.defense, c.baseDefense)}`) : '';
  const mats = c.overlayCards && c.overlayCards.length ? `<i class="mats">${c.overlayCards.length}</i>` : '';
  return `<div class="${cls.join(' ')}" data-k="${k}">${showFace
    ? `<img src="${imgS(c.code)}" alt="" decoding="sync" onerror="this.classList.add('noimg')"><span class="dc-name">${esc(nameOf(c.code))}</span>${facedown ? backHTML(c.owner ?? p, 'fdflip') : ''}`
    : backHTML(c.owner ?? p)}${stat ? `<b class="stat">${stat}</b>` : ''}${mats}</div>`;
}

function pileHTML(label, p, loc, list, count, opts = {}) {
  const top = list && list.length ? list[list.length - 1] : null;
  const faceup = loc === L.GRAVE || loc === L.REMOVED;
  const any = opts.act ? (opts.glow ? ' act ' + opts.glow : ' tap') : '';
  const glow = D && D.drawGo && p === D.me && loc === L.DECK ? ' draw-glow' : '';
  const rem = loc === L.REMOVED ? ' rem' + (p === D.me ? ' mine' : '') : '';   // carte bandite: in orizzontale
  const ext = loc === L.EXTRA ? ' extra' + (opts.act && opts.glow === 'g-sum' ? ' x-ready' : '') : '';   // Extra Deck: viola; scintilla se puoi evocare
  const sparks = ext.includes('x-ready') ? '<span class="x-run"><i></i><i class="b"></i></span><span class="x-sparks">' + Array.from({ length: 10 }, (_, k) => `<i style="--x:${(8 + (k * 37) % 84)}%;--dl:${(k * 0.17).toFixed(2)}s"></i>`).join('') + '</span>' : '';
  return `<button class="dpile${any}${glow}${rem}${ext}" data-pile="${p}|${loc}">${sparks}
    ${top && faceup ? `<img src="${imgS(top.code)}" alt="" decoding="sync" onerror="this.classList.add('noimg')">` : count ? backHTML(p) : ''}
    <b>${count}</b><small>${label}</small></button>`;
}

/* stato del campo letto dal motore */
function readState() {
  const st = {};
  for (const p of [0, 1]) {
    st[p] = {
      m: q(p, L.MZONE), s: q(p, L.SZONE), hand: q(p, L.HAND), grave: q(p, L.GRAVE), rem: q(p, L.REMOVED), extra: q(p, L.EXTRA),
      deck: E.core.duelQueryCount(D.h, p, L.DECK)
    };
  }
  return st;
}
function render() {
  if (!D || !E) return;
  const v = view();
  const me = D.me, op = 1 - me;
  const acts = actionMap();
  const places = placeSet();
  const targets = targetSet();
  if (!D.stash || !D.state) D.state = readState();   // passo della battaglia in pausa: il motore è già avanti, si mostra lo stato di prima
  const S = D.state;
  const nextPrev = new Map();
  const pileActs = (p, loc, list) => (list || []).flatMap((_, i) => acts.get(keyOf(p, loc, i)) || []);
  const hasAct = (p, loc, list) => pileActs(p, loc, list).length > 0;
  const cell = (p, loc, seq) => {
    const list = loc === L.MZONE ? S[p].m : S[p].s;
    const k = keyOf(p, loc, seq);
    const picked = D.picks.some(z => keyOf(z.player, z.location, z.sequence) === k);
    const c = list[seq];
    const sig = exists(c) ? `${c.code}|${c.position}` : '';
    const enter = sig && D.prev.get(k) !== sig && !(D.prev.get(k) || '').startsWith(c.code + '|');
    nextPrev.set(k, sig);
    const ti = targets.get(k);
    const tgt = ti === undefined ? '' : (D.tsel && D.tsel.has(ti)) || (D.req.type === 26 && ti >= D.req.select_cards.length) ? 'tgt tsel' : 'tgt';
    return cardHTML(c, p, loc, seq, { act: acts.has(k), glow: glowOf(acts.get(k)), place: places.has(k), picked, enter, tgt });
  };
  const emz = side => { // side 0 = sinistra, 1 = destra (dal mio punto di vista)
    const mySeq = 5 + side, opSeq = 6 - side;
    if (exists(S[op].m[opSeq])) return cell(op, L.MZONE, opSeq);
    if (places.has(keyOf(op, L.MZONE, opSeq)) && !places.has(keyOf(me, L.MZONE, mySeq))) return cell(op, L.MZONE, opSeq);
    return cell(me, L.MZONE, mySeq);
  };
  const rev = [4, 3, 2, 1, 0], fwd = [0, 1, 2, 3, 4];
  const r = D.req && (D.req.player === me || D.askOpp === D.req) ? D.req : null;

  const field = `
    ${pileHTML('Deck', op, L.DECK, null, S[op].deck)}
    ${rev.map(i => cell(op, L.SZONE, i)).join('')}
    ${pileHTML('Extra', op, L.EXTRA, null, S[op].extra.length)}
    ${pileHTML('Cimitero', op, L.GRAVE, S[op].grave, S[op].grave.length, { act: hasAct(op, L.GRAVE, S[op].grave), glow: glowOf(pileActs(op, L.GRAVE, S[op].grave)) })}
    ${rev.map(i => cell(op, L.MZONE, i)).join('')}
    ${cell(op, L.SZONE, 5)}
    ${pileHTML('Bandite', op, L.REMOVED, S[op].rem, S[op].rem.length, { act: hasAct(op, L.REMOVED, S[op].rem), glow: glowOf(pileActs(op, L.REMOVED, S[op].rem)) })}
    ${D.cfg.rules === 'edison' ? '<div class="dgap"></div><div class="dgap"></div><div class="dgap"></div><div class="dgap"></div><div class="dgap"></div>'
      : `<div class="dgap"></div>${emz(0)}<div class="dgap"></div>${emz(1)}<div class="dgap"></div>`}
    ${pileHTML('Bandite', me, L.REMOVED, S[me].rem, S[me].rem.length, { act: hasAct(me, L.REMOVED, S[me].rem), glow: glowOf(pileActs(me, L.REMOVED, S[me].rem)) })}
    ${cell(me, L.SZONE, 5)}
    ${fwd.map(i => cell(me, L.MZONE, i)).join('')}
    ${pileHTML('Cimitero', me, L.GRAVE, S[me].grave, S[me].grave.length, { act: hasAct(me, L.GRAVE, S[me].grave), glow: glowOf(pileActs(me, L.GRAVE, S[me].grave)) })}
    ${pileHTML('Extra', me, L.EXTRA, null, S[me].extra.length, { act: hasAct(me, L.EXTRA, S[me].extra), glow: glowOf(pileActs(me, L.EXTRA, S[me].extra)) })}
    ${fwd.map(i => cell(me, L.SZONE, i)).join('')}
    ${pileHTML('Deck', me, L.DECK, null, S[me].deck)}`;

  // carte appena arrivate in mano: quelle il cui codice compare più volte di prima
  const seen = new Map(), handCount = new Map();
  S[me].hand.forEach(c => handCount.set(c && c.code, (handCount.get(c && c.code) || 0) + 1));
  const hideLast = D.pendingDraw ? D.pendingDraw.codes.length : 0;
  const handList = hideLast ? S[me].hand.slice(0, -hideLast) : S[me].hand;
  const hand = handList.map((c, i) => {
    const code = c && c.code, n = (seen.get(code) || 0) + 1;
    seen.set(code, n);
    const enter = n > (D.prevHand.get(code) || 0);
    const k = keyOf(me, L.HAND, i);
    return cardHTML(c, me, L.HAND, i, { act: acts.has(k), glow: glowOf(acts.get(k)), enter });
  }).join('');
  D.prevHand = handCount;
  const oppHand = S[op].hand.map((c, i) => c && c.isPublic && c.code
    ? cardHTML(c, op, L.HAND, i, { upright: true })
    : backHTML(op, 'mini')).join('');

  let bar = '';
  if (D.over) bar = `<button class="btn primary" data-do="again">Rigioca</button><button class="btn" data-do="exit">Esci</button>`;
  else if (r && r.type === 11) bar = `<span class="dhint">Tocca una carta illuminata, oppure una fase per andare avanti</span>`;
  else if (r && r.type === 10) bar = `<span class="dhint">Tocca un mostro per attaccare, oppure una fase</span>`;
  else if (r && D.mode === 'target') {
    const n = D.tsel ? D.tsel.size : 0;
    const multi = r.type === 15 && !(r.min === 1 && r.max === 1);
    const okAll = r.type === 15 && n >= Math.max(1, r.min) && n <= r.max;
    bar = `<span class="dhint">🎯 ${esc(D.hint || 'Tocca la carta sul campo')}${multi ? ` (${n}/${r.max})` : ''}</span>
      <button class="btn" data-do="tlist">Lista</button>${r.type === 15 && r.can_cancel || r.type === 26 && r.can_cancel ? '<button class="btn" data-do="tcancel">Annulla</button>' : ''}${r.type === 26 && r.can_finish ? '<button class="btn primary" data-do="tfinish">Fine</button>' : ''}${multi ? `<button class="btn primary" data-do="tok"${okAll ? '' : ' disabled'}>Conferma</button>` : ''}`;
  }
  else if (r && D.mode === 'place') bar = `<span class="dhint">${esc(D.hint || 'Scegli una zona')} (${D.picks.length}/${r.count})</span><button class="btn" data-do="autoplace">Automatico</button>`;
  // scelta ridotta con "Guarda il campo": il pulsante per riprenderla sta qui, sotto la mano, e non copre le carte
  else if (r && D.minimized) bar = `<button class="dresume" data-do="reopen"><span>▲</span> Riprendi la scelta<small>${esc(D.hint || 'devi fare una scelta')}</small></button>`;

  // variazioni dei Life Points dall'ultimo disegno: il contatore scorrerà quando parte l'effetto del danno
  if (!D.lpDisp) D.lpDisp = [...D.lp];
  D.lpPend = D.lpPend || [0, 0];
  if (D.shownLp) for (const p of [0, 1]) {
    const d = D.lp[p] - D.shownLp[p];
    if (d) {
      const fxLp = { kind: d < 0 ? 'hit' : 'heal', player: p, amount: Math.abs(d), from: D.shownLp[p], to: D.lp[p] };
      // in battaglia il danno va subito dopo il colpo, prima del cambio di fase e del resto
      let at = -1;
      for (let k = D.fx.length - 1; k >= 0; k--) if (D.fx[k].kind === 'strike') { at = k; break; }
      if (at >= 0) D.fx.splice(at + 1, 0, fxLp); else D.fx.push(fxLp);
      D.lpPend[p]++;
    }
  }
  D.shownLp = [...D.lp];
  for (const p of [0, 1]) if (!D.lpPend[p] && !lpTw[p]) D.lpDisp[p] = D.lp[p];   // nulla in arrivo: valore esatto
  const lpShow = p => D.lpDisp[p];
  v.querySelector('.duel-status').innerHTML = statusHTML();
  morphHTML(v.querySelector('.duel-body'), `
    <div class="dplayer opp"><span class="dname">Avversario</span><span class="dlp${lpShow(op) < 2000 ? ' low' : ''}" data-p="${op}">${lpShow(op)}</span><span class="dopphand">${oppHand}</span></div>
    <div class="dfield">${field}</div>
    <div class="drow-me"><div class="dplayer me"><span class="dname">Tu</span><span class="dlp${lpShow(me) < 2000 ? ' low' : ''}" data-p="${me}">${lpShow(me)}</span></div>
    <div class="dphases">${phasesHTML(r)}${atkTotalHTML()}</div></div>
    <div class="dhand">${hand || '<span class="dhint">Mano vuota</span>'}</div>
    <div class="dbar${r && !D.over && (D.mode === 'target' || D.mode === 'place') ? ' dbar-float' : ''}">${bar}</div>
    ${wide() ? `<aside class="dside-l">${previewHTML()}</aside>
    <aside class="dside-r"><h3>Cronologia</h3><div class="dlog live">${D.log.slice(-120).map(l => `<div class="${l.cls}">${esc(l.text)}</div>`).join('')}</div></aside>` : ''}`);
  const lg = v.querySelector('.dlog.live');
  if (lg) lg.scrollTop = lg.scrollHeight;
  D.prev = nextPrev;
  bpUI();
  holdAttackPose();
  playFx();
  fieldArenaSoon();
  statChanges(v);
  ambient(v);
  pauseUI();
}

/* aggiorna il DOM al nuovo HTML toccando solo ciò che cambia: le carte rimaste uguali (e le loro immagini già
   decodificate) restano al loro posto, così il campo non "lampeggia" vuoto per qualche frame a ogni aggiornamento */
const morphTpl = typeof document === 'undefined' ? null : document.createElement('template');
function morphHTML(root, html) {
  morphTpl.innerHTML = html;
  morphKids(root, morphTpl.content);
}
function morphKids(a, b) {
  const an = [...a.childNodes], bn = [...b.childNodes];
  for (let i = 0; i < bn.length; i++) {
    const x = an[i], y = bn[i];
    if (!x) { a.appendChild(y); continue; }
    if (x.nodeType !== y.nodeType || x.nodeName !== y.nodeName
      || (x.nodeType === 1 && (x.getAttribute('data-k') !== y.getAttribute('data-k') || (x.nodeName === 'IMG' && x.getAttribute('src') !== y.getAttribute('src'))))) {
      a.replaceChild(y, x); continue;
    }
    if (x.nodeType === 3 || x.nodeType === 8) { if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; continue; }
    // immagine uguale: resta com'è (anche la classe "noimg" messa se non si è caricata)
    if (x.nodeName === 'IMG') continue;
    // stessi attributi del nuovo elemento
    for (const at of [...x.attributes]) if (!y.hasAttribute(at.name)) x.removeAttribute(at.name);
    for (const at of [...y.attributes]) if (x.getAttribute(at.name) !== at.value) x.setAttribute(at.name, at.value);
    morphKids(x, y);
  }
  for (let i = an.length - 1; i >= bn.length; i--) an[i].remove();
}

/* ---------- versione per schermi larghi (PC) ---------- */
const wide = () => window.matchMedia && matchMedia('(min-width: 900px) and (min-height: 560px)').matches;
/* pannello di sinistra: la carta sotto il mouse (o l'ultima toccata) */
function previewHTML() {
  const pv = D && D.preview;
  if (!pv) return '<div class="dpv-empty">Passa il mouse su una carta per leggerne l\'effetto</div>';
  const ci = info(pv.code);
  if (!ci) return '';
  const t = ci.data.type, c = pv.c;
  let stats = '';
  if (t & T.MONSTER) {
    const lvl = t & T.LINK ? `LINK-${ci.data.level}` : t & T.XYZ ? `Rango ${ci.data.level}` : `Livello ${ci.data.level}`;
    stats = `<div class="dstats">${lvl} · ${statLine(c, ci, t)}</div>`;
  }
  return `<img src="${imgL(pv.code)}" alt="" onerror="this.src='${imgS(pv.code)}'">
    <h3>${esc(ci.name)}</h3>${stats}<p class="desc">${esc(ci.desc).replace(/\n/g, '<br>')}</p>`;
}
/* la carta è visibile per me? (le carte nascoste dell'avversario non si possono leggere) */
function visibleCard(k) {
  const { p, loc, c } = cardAt(k);
  if (!exists(c) || !c.code) return null;
  if (p !== D.me && !c.isPublic && ((c.position & 0xA) || loc === L.HAND)) return null;
  return c;
}
function setPreview(k) {
  if (!D || !wide() || D.previewK === k) return;
  const c = visibleCard(k);
  if (!c) return;
  D.preview = { code: c.code, c };
  D.previewK = k;
  const el = view().querySelector('.dside-l');
  if (el) el.innerHTML = previewHTML();
}

/* didascalia in alto con l'ultima mossa della CPU, per seguirne le combo */
function cpuCaption() {
  const v = view();
  const last = D.log.slice(-3).filter(l => /Avversario/.test(l.text)).map(l => l.text.replace(/^Avversario: /, '').replace(/ \(Avversario\)$/, ''));
  if (!last.length) return;
  let c = v.querySelector('.dcpu');
  if (!c) { c = document.createElement('div'); c.className = 'dcpu'; v.appendChild(c); }
  c.innerHTML = `<b>CPU</b> ${esc(last[last.length - 1])}`;
  c.classList.remove('show'); void c.offsetWidth; c.classList.add('show');
  clearTimeout(c._t); c._t = later(() => c.classList.remove('show'), 2600);
}

/* "ATK 2500 (orig. 2000)" con colore: verde se aumentato, rosso se diminuito */
function statLine(c, ci, t) {
  const one = (label, v, base) => {
    if (base === undefined || v === base) return `${label} ${v}`;
    return `${label} <span class="${v > base ? 'up' : 'down'}">${v}</span> <small class="orig">(orig. ${base})</small>`;
  };
  const atk = c && c.attack !== undefined ? c.attack : ci.data.attack;
  const def = c && c.defense !== undefined ? c.defense : ci.data.defense;
  const bA = c && c.attack !== undefined ? c.baseAttack : undefined, bD = c && c.defense !== undefined ? c.baseDefense : undefined;
  return one('ATK', atk, bA) + (t & T.LINK ? '' : ' / ' + one('DEF', def, bD));
}

/* Battle Phase: ATK totale dei mostri in Attacco di chi sta attaccando (e se basta per vincere) */
function atkTotalHTML() {
  if (!D.state || !D.phase) return '';
  // il tuo ATK totale si vede sempre; durante la Battle Phase dell'avversario si vede il suo (è lui che attacca)
  const oppBattle = D.tp !== D.me && (D.phase & (8 | 16 | 32 | 64 | 128));
  const p = oppBattle ? D.tp : D.me, foe = 1 - p;
  const mons = (D.state[p].m || []).filter(c => exists(c) && c.code && (c.position & 0x1));
  if (!mons.length) return '';
  const tot = mons.reduce((t, c) => t + (c.attack || 0), 0);
  const foeEmpty = !(D.state[foe].m || []).some(c => exists(c) && (c.code || c.position));
  const lethal = p === D.tp && D.turn > 1 && foeEmpty && tot >= D.lp[foe];   // "LETALE" solo quando quel giocatore può attaccare in questo turno
  const calm = !(D.phase & (8 | 16 | 32 | 64 | 128));   // fuori dalla Battle Phase: stile tranquillo
  return `<span class="datk-total${p === D.me ? '' : ' opp'}${calm ? ' calm' : ''}${lethal ? ' lethal' : ''}" title="ATK totale dei mostri in Attacco">⚔ ${tot}${lethal ? ' <b>LETALE</b>' : ''}</span>`;
}
/* barra delle fasi: DP → SP → M1 → BP → M2 → EP; si toccano quelle a cui si può passare */
const PHASES = [['DP', 'Draw Phase', 1], ['SP', 'Standby Phase', 2], ['M1', 'Main Phase 1', 4],
  ['BP', 'Battle Phase', 8 | 16 | 32 | 64 | 128], ['M2', 'Main Phase 2', 256], ['EP', 'End Phase', 512]];
function phasesHTML(r) {
  const can = {};
  if (r && r.type === 11) { if (r.to_bp) can.BP = 'bp'; if (r.to_ep) can.EP = 'ep'; }
  if (r && r.type === 10) { if (r.to_m2) can.M2 = 'm2'; if (r.to_ep) can.EP = 'ep'; }
  const opp = uiTp() !== D.me;
  return PHASES.map(([s, name, mask], i) => {
    const cls = ['ph'];
    if (uiPhase() & mask) cls.push('on');
    if (can[s]) cls.push('can');
    if (opp) cls.push('opp');
    return `${i ? '<i class="ph-arrow">›</i>' : ''}<button class="${cls.join(' ')}" title="${name}" ${can[s] ? `data-do="${can[s]}"` : 'disabled'}>${s}</button>`;
  }).join('');
}

/* ---------- effetti grafici ---------- */
let fxBusyUntil = 0;
function playFx() {
  const list = D.fx.splice(0);
  const v = view();
  const now = vnow();
  // tutto in fila, nell'ordine in cui è successo: fasce delle fasi, catene, spostamenti, evocazioni…
  // battaglia: il danno arriva all'impatto; l'attacco successivo 1,5 s dopo il danno
  let cur = Math.max(0, fxBusyUntil - now), moved = false, battle = false, battleMark = 0;
  for (const fx of list) {
    // al cambio di turno una piccola pausa in più, per capire che tocca all'altro giocatore
    if (fx.kind === 'banner' && fx.turn) cur += 450;
    // il cambio di fase dopo una battaglia aspetta che il danno sia stato visto
    if (fx.kind === 'banner' && battle) cur = Math.max(cur, battleMark + 1500);
    let delay = cur;
    if (fx.kind === 'banner') cur += fx.turn ? 1350 : fx.mine ? 820 : 1150;
    else if (fx.kind === 'chain') cur += 1150;
    else if (fx.kind === 'resolve') cur += 1900;     // ogni anello della catena si risolve con calma
    else if (fx.kind === 'resolved') cur += 250;
    else if (fx.kind === 'negate') cur += FREEZE_MS;
    else if (fx.kind === 'move') {
      const ban = GFX !== 'low' && (fx.to.location & 0x3ff) === L.REMOVED && (fx.from.location & 0x3ff) !== L.REMOVED;
      // tributo / materiale: si scioglie in luce che va verso il mostro evocato subito dopo
      if (isTribute(fx) && GFX !== 'low') {
        const next = list.slice(list.indexOf(fx) + 1).find(f => f.kind === 'summon');
        fx.toKey = next ? next.key : null; fx.dissolve = true;
        cur += 380;
      } else if (isBurn(fx) && !ban && GFX !== 'low') { fx.burn = true; cur += 420; }
      else cur += ban ? 650 : 110;
      moved = true;
    }
    else if (fx.kind === 'summon' && GFX !== 'low' && !reduceMotion()) {
      // la carta cade sul tavolo; i mostri importanti (grafica Alta) hanno prima la loro scena
      fx.boss = gfxHigh() && isBoss(fx.code);
      // la carta arriva cadendo dall'alto: il volo dalla mano/Extra Deck verso quella zona non serve (sarebbe doppio)
      for (let k = list.indexOf(fx) - 1; k >= 0; k--) {
        const mv = list[k];
        if (mv.kind === 'move' && mv.to && keyOf(mv.to.controller, mv.to.location & 0x3ff, mv.to.sequence) === fx.key) { mv.skipFly = true; break; }
      }
      cur += fx.boss ? BOSS_MS + LAND_MS : LAND_MS + (gfxHigh() ? 140 : 0);
    }
    else if (fx.kind === 'attack') {
      // dichiarazione: il mostro si solleva e punta il bersaglio, poi si aspettano le risposte
      fx.lethal = fx.lethal || list.some(f => (f.kind === 'hit') && f.to === 0 && f.from > 0);
      D.declLethal = fx.lethal;
      cur += atkTimes(fx.lethal).lift + 60; battle = true;
    }
    else if (fx.kind === 'strike') {
      // colpo: il danno (numero grande) compare esattamente all'impatto
      fx.lethal = !!D.declLethal || list.some(f => (f.kind === 'hit') && f.to === 0 && f.from > 0);
      cur += atkImpactAt(fx.lethal); battle = true; battleMark = cur;
    }
    else if (fx.kind === 'atkcancel') cur += 300;
    else if (fx.kind === 'target') { const nx = list[list.indexOf(fx) + 1]; cur += nx && nx.kind === 'target' ? 160 : fx.mine ? 380 : 1000; }
    else if (fx.kind === 'flip') { if (GFX !== 'low') { flipCover(fx, delay); cur += 620; } else cur += 60; }
    // il danno resta visibile prima della mossa successiva (dopo una battaglia più a lungo)
    // dopo il danno di una battaglia si lascia leggere il numero (e scendere i LP) prima di qualsiasi altra cosa
    else if (fx.kind === 'hit' || fx.kind === 'heal') { if (battle) { battleMark = cur; cur += 1500; } else cur += 700; }
    else if (fx.kind !== 'sound') cur += 60;
    later(() => {
      if (!D) return;
      if (fx.kind === 'sound') return sfx(fx.name);
      if (fx.kind === 'banner') return showBanner(fx);
      if (fx.kind === 'phaseui') { D.uiPhase = fx.phase; return phaseUI(); }
      if (fx.kind === 'negate') return showNegate(fx);
      if (fx.kind === 'resolve') return showResolve(fx);
      if (fx.kind === 'resolved') { clearTargetMarks(fx.n); return dropChainBadge(fx.n); }
      if (fx.kind === 'chainend') return clearChainBadges();
      if (fx.kind === 'target') return showTarget(fx);
      if (fx.kind !== 'strike' && fx.kind !== 'atkcancel') sfx(fx.kind === 'move' ? ((fx.from.location & 0x3ff) === L.DECK && (fx.to.location & 0x3ff) === L.HAND ? 'draw' : 'move') : fx.kind);
      if (fx.kind === 'move') return fx.dissolve ? dissolveCard(fx) : fx.burn ? burnCard(fx) : fly(fx);
      if (fx.kind === 'flip') return flipCard(fx);
      if (fx.kind === 'hit' || fx.kind === 'heal') {
        // prima compare il numero grande (es. −2000), subito dopo i Life Points scendono
        const myD = D;
        later(() => {
          if (D !== myD) return;
          if (D.lpPend) D.lpPend[fx.player] = Math.max(0, D.lpPend[fx.player] - 1);
          if (fx.from !== undefined) tweenLp(fx.player, fx.from, fx.to, fx.to === 0 && fx.kind === 'hit' ? 1800 : 0);
        }, 280);
        const el = v.querySelector(`.dlp[data-p="${fx.player}"]`);
        if (el) {
          pulse(el, 'fx-' + fx.kind, 700);
          const lr = el.getBoundingClientRect();
          fxHit(lr.left + lr.width / 2, lr.top + lr.height / 2, fx.kind === 'heal');
        }
        // colpo finale: al posto del numero del danno, i LP grandi al centro che scendono fino a 0
        if (fx.kind === 'hit' && fx.to === 0 && fx.from > 0) { const myD = D; later(() => { if (D === myD) lpKo(v, fx.player, fx.from); }, 350); return; }
        // numero grande: in basso al centro per me, in alto al centro per l'avversario
        const big = document.createElement('div');
        big.className = `dlpbig ${fx.kind} ${fx.player === D.me ? 'me' : 'opp'}`;
        big.innerHTML = `<b>${fx.kind === 'hit' ? '−' : '+'}${fx.amount}</b><small>${fx.player === D.me ? 'I tuoi LP' : "LP dell'avversario"}: ${D.lp[fx.player]}</small>`;
        v.appendChild(big);
        later(() => big.remove(), 1800);
        return;
      }
      const el = fx.key && v.querySelector(`.dc[data-k="${fx.key}"]`);
      if (fx.kind === 'attack') return declareAttack(fx);
      if (fx.kind === 'strike') return strikeAttack(fx);
      if (fx.kind === 'atkcancel') return cancelAttack(true);
      if (el && fx.kind === 'summon' && GFX !== 'low' && !reduceMotion()) return fx.boss ? bossScene(el, fx) : summonDrop(el, fx);
      if (el) pulse(el, 'fx-' + fx.kind, fx.kind === 'chain' ? 1500 : 900);
      if (fx.kind === 'chain') { if (el && GFX !== 'low') activateFx(el, fx); showChainCard(fx); addChainBadge(fx); }
    }, delay);
  }
  // dopo una battaglia, una piccola pausa prima dell'attacco successivo
  if (battle) cur = Math.max(cur, battleMark + 1500);
  D.fxBattle = battle;
  // le finestre di scelta (e la CPU) aspettano la fine di tutto
  if (list.length && !reduceMotion()) fxBusyUntil = Math.max(fxBusyUntil, now + cur + (moved && !battle ? 450 : 0));
}

/* Life Points che scorrono come un contatore */
const lpTw = {};
function setLpText(p) {
  const v = view(), el = v && v.querySelector(`.dlp[data-p="${p}"]`);
  if (!el) return;
  el.textContent = D.lpDisp[p];
  el.classList.toggle('low', D.lpDisp[p] < 2000);
}
function tweenLp(p, from, to, durOver) {
  if (!D.lpDisp) D.lpDisp = [...D.lp];
  cancelAnimationFrame(lpTw[p]); lpTw[p] = 0;
  if (reduceMotion() || from === to) { D.lpDisp[p] = to; return setLpText(p); }
  const myD = D, t0 = performance.now();
  const dur = (durOver || Math.min(1500, 700 + Math.abs(to - from) * 0.25)) * TS;
  let lastTick = 0;
  const frame = now => {
    if (D !== myD) return;
    const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
    D.lpDisp[p] = Math.round(from + (to - from) * e);
    setLpText(p);
    if (k < 1) {
      if (now - lastTick > 70) { lastTick = now; sfx('tick'); }
      lpTw[p] = requestAnimationFrame(frame);
    } else { lpTw[p] = 0; D.lpDisp[p] = D.lpPend && D.lpPend[p] ? to : D.lp[p]; setLpText(p); }
  };
  lpTw[p] = requestAnimationFrame(frame);
}

/* negazione: la carta compare al centro, si spegne e le cade sopra un sigillo rosso */
function showNegate(fx) {
  const v = view();
  const kl = fx.key ? +String(fx.key).split('|')[1] : 0;
  let el = fx.key && (kl === L.MZONE || kl === L.SZONE) ? v.querySelector(`.dfield .dc[data-k="${fx.key}"]`) : null;
  // la zona c'è ma la carta se n'è già andata: la copia della carta va esattamente in quella zona
  const zr = el && el.getBoundingClientRect();
  if (el && (el.classList.contains('empty') || !zr.width)) { if (zr && zr.width) fx.rect = { left: zr.left, top: zr.top, width: zr.width, height: zr.height }; el = null; }
  sfx('negate');
  if (reduceMotion()) return;
  // la carta non è sul campo (es. hand trap dalla mano): una copia della carta, grande come quelle del tavolo,
  // compare nella metà del campo di chi l'ha attivata e viene congelata lì
  let ghost = null;
  if (!el) {
    const ref = v.querySelector('.dzones .dc, .dc[data-k]'), vr = v.getBoundingClientRect();
    const w = fx.rect ? fx.rect.width : ref ? ref.getBoundingClientRect().width : 62, h = fx.rect ? fx.rect.height : w * 86 / 59;
    ghost = document.createElement('div');
    ghost.className = 'dseal-ghost';
    // nella zona dove stava la carta negata; se non era sul campo (es. dalla mano) nella metà campo di chi l'ha attivata
    Object.assign(ghost.style, { width: w + 'px', height: h + 'px',
      left: (fx.rect ? fx.rect.left : vr.left + vr.width / 2 - w / 2) + 'px',
      top: (fx.rect ? fx.rect.top : vr.top + vr.height * (fx.mine ? 0.62 : 0.3) - h / 2) + 'px' });
    ghost.innerHTML = `<img src="${imgS(fx.code)}" alt="">`;
    document.body.appendChild(ghost);
    el = ghost;
  }
  freezeCard(el);
  if (ghost) later(() => ghost.remove(), FREEZE_MS + 80);
}
/* negazione = congelamento (circa 1,5 s), solo trasformazioni e opacità (fluido su iPhone):
   il ghiaccio sale dal basso e copre la carta, brina e cristalli crescono dai bordi, il ghiaccio si incrina
   con un piccolo scossone, un riflesso passa sopra, poi tutto si scioglie */
const FREEZE_MS = 1500;
const FROST_SVG = `<svg viewBox="0 0 59 86" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#fff" stroke-linecap="round">
  <path d="M0 0L14 12M6 5L4 11M9 8L15 6M14 12L22 15M14 12L16 21" stroke-width=".9"/>
  <path d="M59 0L45 13M53 5L55 12M50 9L44 7M45 13L37 16M45 13L43 22" stroke-width=".9"/>
  <path d="M0 86L13 72M5 81L3 74M9 76L16 79M13 72L21 69M13 72L15 63" stroke-width=".9"/>
  <path d="M59 86L46 73M54 81L56 74M50 77L43 79M46 73L38 70M46 73L44 64" stroke-width=".9"/>
  <path d="M29.5 30v26M18 43h23M21 35l17 16M38 35L21 51M29.5 34l-3-3M29.5 34l3-3M29.5 52l-3 3M29.5 52l3 3M22 43l-3-3M22 43l-3 3M37 43l3-3M37 43l3 3" stroke-width="1.1" opacity=".85"/>
</g></svg>`;
const CRACK_SVG = `<svg viewBox="0 0 59 86" preserveAspectRatio="none" aria-hidden="true"><g fill="none" stroke="#fff" stroke-linejoin="round" stroke-linecap="round">
  <path d="M31 40L24 28L27 18L21 6M24 28L14 25L6 29M31 40L42 34L50 37L57 30M42 34L44 22M31 40L28 53L34 64L31 78M28 53L17 58L10 69M34 64L45 67L52 79" stroke-width="1.1"/>
</g></svg>`;
function freezeCard(el) {
  // centro dalla posizione attuale, misure "vere" della carta (senza ingrandimenti/rimpicciolimenti in corso)
  const r = el.getBoundingClientRect();
  const w = el.offsetWidth || r.width, h = el.offsetHeight || r.height;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
  later(() => fxIce(cx, cy, w), 340);   // schegge di ghiaccio quando la carta si blocca
  const f = document.createElement('div');
  f.className = 'dfz' + (GFX === 'low' ? ' lite' : '');
  Object.assign(f.style, { left: cx - w / 2 + 'px', top: cy - h / 2 + 'px', width: w + 'px', height: h + 'px' });
  // cristalli dai bordi: posizione (%), rotazione (verso l'esterno), ritardo
  const spikes = GFX === 'low' ? [] : [[8, 0, -30, 0], [50, 0, 0, 40], [92, 0, 30, 20], [100, 35, 90, 60], [100, 75, 100, 10],
    [92, 100, 150, 50], [45, 100, 180, 30], [6, 100, 210, 70], [0, 60, 270, 20], [0, 22, 260, 50]];
  const nSnow = GFX === 'high' ? 12 : GFX === 'medium' ? 7 : 0;
  const R = (a, b) => (a + Math.random() * (b - a)).toFixed(1);
  f.innerHTML = `<i class="fz-ice"></i><i class="fz-frost">${FROST_SVG}</i>
    ${spikes.map(([x, y, a, d]) => `<i class="fz-sp" style="left:${x}%;top:${y}%;--r:${a}deg;--d:${d}ms;--s:${R(0.75, 1.15)}"></i>`).join('')}
    <i class="fz-crack">${CRACK_SVG}</i><i class="fz-shine"></i>
    ${Array.from({ length: nSnow }, () => `<i class="fz-snow" style="left:${R(10, 90)}%;top:${R(15, 85)}%;--x:${R(-38, 38)}px;--y:${R(-46, 10)}px;--d:${R(80, 420)}ms"></i>`).join('')}`;
  document.body.appendChild(f);
  // scossone quando il ghiaccio si incrina (proprietà "translate": separata da transform, non tocca il layout)
  if (GFX !== 'low' && el.animate) {
    try { el.animate([{ translate: '0 0' }, { translate: '-2px 0' }, { translate: '2px 0' }, { translate: '-1px 0' }, { translate: '0 0' }],
      { duration: 220 * TS, delay: 360 * TS, easing: 'linear' }); } catch {}
  }
  speedAnims();
  later(() => f.remove(), FREEZE_MS);
}

/* ---------- Annulla: torna a prima della mia ultima mossa, rigiocando la partita da capo ---------- */
function undo() {
  if (!D || D.over) return;
  if (D.watch) return toast('Nel replay non si annulla: usa pausa e ⏭');
  const h = D.history.length;
  const cps = D.checkpoints.filter(c => c < h || (c === h && !(D.req && D.req.player === D.me && (D.req.type === 10 || D.req.type === 11))));
  // se sono fermo su una scelta del tavolo, torno alla mossa precedente; se sono a metà di un'attivazione, all'inizio di essa
  let target = null;
  for (let i = cps.length - 1; i >= 0; i--) if (cps[i] < h) { target = cps[i]; break; }
  if (target === null) return toast('Niente da annullare');
  const old = D;
  dismissSheet(); closeZoom();
  try { E.core.destroyDuel(old.h); } catch {}
  createDuel(old.cfg, null, old.setup);
  D.checkpoints = old.checkpoints.filter(c => c <= target);
  D.replay = old.history.slice(0, target);
  view().querySelectorAll('.dfx-card, .dneg, .dbanner, .dlpbig, .dcpu, .dfly').forEach(x => x.remove());
  document.querySelectorAll('.dfly, .dchain-n').forEach(x => x.remove());
  fxBusyUntil = 0;
  step();
  toast('Mossa annullata');
}

/* fascia in sovraimpressione con il nome della fase o del turno */
const PHASE_BANNER = { 1: 'Draw Phase', 2: 'Standby Phase', 4: 'Main Phase 1', 8: 'Battle Phase', 256: 'Main Phase 2', 512: 'End Phase' };
/* fase e turno mostrati (barra in alto e pastiglie DP › SP › M1…): seguono le fasce, non il motore,
   così non si vede "Main Phase 1" mentre passa ancora la fascia della Draw Phase */
const uiPhase = () => (D.uiPhase !== undefined ? D.uiPhase : D.phase);
const uiTurn = () => (D.uiTurn !== undefined ? D.uiTurn : D.turn);
const uiTp = () => (D.uiTp !== undefined ? D.uiTp : D.tp);
function statusHTML() {
  const phase = PHASE_NAME[uiPhase()] || '';
  // "Turno N" e sotto chi deve giocare: la fase si legge già nella barra delle fasi (resta nel tooltip e per i lettori di schermo)
  const mine = uiTp() === D.me;
  return `<b title="${esc(phase)}">Turno ${uiTurn()}</b><small class="${mine ? 'me' : 'opp'}">${mine ? 'Tocca a te' : 'Avversario'}</small>${phase ? `<span class="sr-only"> · ${esc(phase)}</span>` : ''}`;
}
function phaseUI() {
  const v = view();
  if (!v || !D) return;
  const st = v.querySelector('.duel-status');
  if (st) st.innerHTML = statusHTML();
  const opp = uiTp() !== D.me;
  v.querySelectorAll('.dphases .ph').forEach((b, i) => {
    const ph = PHASES[i];
    if (!ph) return;
    b.classList.toggle('on', !!(uiPhase() & ph[2]));
    b.classList.toggle('opp', opp);
  });
}
function showBanner(fx) {
  if (fx.turn) { D.uiTurn = fx.turn; D.uiTp = fx.mine ? D.me : 1 - D.me; D.uiPhase = 0; }
  else D.uiPhase = fx.phase;
  phaseUI();
  if (reduceMotion()) return;
  const v = view();
  v.querySelectorAll('.dbanner').forEach(x => x.remove());
  const b = document.createElement('div');
  b.className = `dbanner ${fx.mine ? 'mine' : 'opp'}${fx.turn ? ' turn' : ''}`;
  b.innerHTML = fx.turn
    ? `<b>Turno ${fx.turn}</b><small>${fx.mine ? 'Tocca a te' : "Turno dell'avversario"}</small>`
    : `<b>${PHASE_BANNER[fx.phase]}</b><small>${fx.mine ? 'Il tuo turno' : 'Avversario'}</small>`;
  v.appendChild(b);
  later(() => b.remove(), fx.turn ? 1450 : fx.mine ? 950 : 1250);
}
/* elemento del tavolo che corrisponde a un luogo del motore */
function locEl(lp) {
  const v = view();
  if (!v || !D) return null;
  let loc = lp.location & 0x3ff, seq = lp.sequence;
  const p = lp.controller;
  if (loc & L.OVERLAY) loc = L.MZONE;          // materiale Xyz: sta sotto il mostro
  if (loc === L.MZONE || loc === L.SZONE) return v.querySelector(`.dc[data-k="${keyOf(p, loc, seq)}"]`);
  if (loc === L.HAND) {
    if (p === D.me) return v.querySelector(`.dhand .dc[data-k="${keyOf(p, L.HAND, seq)}"]`) || v.querySelector('.dhand');
    const oh = v.querySelector('.dopphand');
    return (oh && oh.children[seq]) || oh;
  }
  if (loc === L.GRAVE || loc === L.REMOVED || loc === L.EXTRA || loc === L.DECK) return v.querySelector(`[data-pile="${p}|${loc}"]`);
  return null;
}
/* rettangolo di una carta; per i contenitori (mano) una carta finta al centro */
function cardRect(el) {
  const r = el.getBoundingClientRect();
  if (el.classList.contains('dc') || el.classList.contains('dpile') || el.classList.contains('back')) return r;
  const w = 46, h = 67;
  return { left: r.left + r.width / 2 - w / 2, top: r.top + r.height / 2 - h / 2, width: w, height: h };
}
/* una carta è nascosta per me se è dell'avversario e non è visibile (mano, Deck, coperta) */
function hiddenFor(lp) {
  if (lp.controller === D.me) return false;
  const loc = lp.location & 0x3ff;
  return loc === L.HAND || loc === L.DECK || ((loc === L.MZONE || loc === L.SZONE || loc === L.EXTRA) && (lp.position & 0xA));
}
/* attacco in stile Master Duel, in due momenti:
   - DICHIARAZIONE: il mostro si solleva, si illumina e si gira verso il bersaglio, la traccia lo punta
     e resta così, in attesa delle risposte dell'avversario (per esempio una Forza Specchio);
   - COLPO (quando il motore entra davvero nel Damage Step): carica all'indietro, scatta con la scia,
     impatto con lampo, onda d'urto e scintille, poi torna al suo posto.
   Se l'attacco viene fermato o l'attaccante lascia il campo, il colpo non parte. */
const ATK_T = { lift: 420, wind: 280, dash: 200, back: 700 };
// colpo finale (l'attacco porta i Life Points a 0): tutto più lento e più grande
const LETHAL_T = { lift: 1500, wind: 320, dash: 280, slow: 1350, back: 1100 };   // lift: carica; slow: il tempo si ferma, poi il fendente
const atkTimes = lethal => (lethal ? LETHAL_T : ATK_T);
const atkImpactAt = lethal => atkTimes(lethal).wind + atkTimes(lethal).dash + (atkTimes(lethal).slow || 0);

/* geometria attaccante → bersaglio (attacco diretto: centro della metà campo avversaria) */
function atkGeom(el, attacker, tkey) {
  const v = view();
  const tgt = tkey && v.querySelector(`.dc[data-k="${tkey}"]`);
  const fieldEl = v.querySelector('.dfield');
  if (!tgt && !fieldEl) return null;
  const direct = !tgt;
  let b;
  if (direct) {
    const f = fieldEl.getBoundingClientRect();
    b = { left: f.left + f.width / 2, top: attacker === D.me ? f.top + f.height * 0.2 : f.bottom - f.height * 0.2, width: 0, height: 0 };
  } else b = tgt.getBoundingClientRect();
  // con l'attaccante già sollevato, la sua posizione "a riposo" è quella della cella senza trasformazioni
  const prev = el.style.transform;
  el.style.transform = 'none';
  const a = el.getBoundingClientRect();
  el.style.transform = prev;
  const ax = a.left + a.width / 2, ay = a.top + a.height / 2, bx = b.left + b.width / 2, by = b.top + b.height / 2;
  const dx = bx - ax, dy = by - ay;
  const forward = attacker === D.me ? -Math.PI / 2 : Math.PI / 2;
  let ang = (Math.atan2(dy, dx) - forward) * 180 / Math.PI;
  ang = ((ang + 540) % 360) - 180;
  ang = Math.max(-60, Math.min(60, ang));
  return { tgt, direct, a, b, ax, ay, bx, by, dx, dy, ang, reach: direct ? 0.78 : 0.74 };
}
const atkPose = (g, k, sc) => `translate(${g.dx * k}px, ${g.dy * k}px) rotate(${g.ang}deg) scale(${sc})`;
const GLOW_A = '0 0 0 2px #ff5a5a, 0 0 18px 4px rgba(255, 70, 70, .55)';
const GLOW_L = '0 0 0 3px #fff3c8, 0 0 30px 10px rgba(255, 190, 80, .85)';
const glowB = lethal => lethal ? '0 0 0 3px #fffbe8, 0 0 50px 20px rgba(255, 200, 90, .95)' : '0 0 0 2px #ff7a5a, 0 0 34px 12px rgba(255, 80, 60, .85)';
const holdScale = lethal => (lethal ? 1.36 : 1.24);

function declareAttack(fx) {
  cancelAttack(false);
  const v = view();
  const el = v.querySelector(`.dc[data-k="${fx.key}"]`);
  if (!el || reduceMotion()) return;
  const g = atkGeom(el, fx.attacker, fx.tkey);
  if (!g) return;
  const lethal = !!fx.lethal, T = atkTimes(lethal);
  const cell = cardAt(fx.key);
  const pose = { key: fx.key, tkey: fx.tkey, attacker: fx.attacker, lethal, code: cell && cell.c ? cell.c.code : 0, hold: atkPose(g, 0, holdScale(lethal)) };
  D.atkPose = pose;
  el.style.zIndex = 8;
  el.animate([
    { transform: 'none', boxShadow: 'none' },
    { transform: pose.hold, boxShadow: lethal ? GLOW_L : GLOW_A }
  ], { duration: T.lift, easing: 'cubic-bezier(.2, .8, .3, 1)', fill: 'forwards' });
  // freccia luminosa puntata sul bersaglio finché l'attacco non parte (o viene fermato)
  const ar = attackArrow(g, lethal, Math.min(450, T.lift));
  pose.aim = ar.aim; pose.mark = ar.mark;
  // il mostro si stacca dal tavolo: ombra sotto di lui e un po' di polvere
  if (GFX !== 'low') {
    const sh = document.createElement('div');
    sh.className = 'datk-shadow';
    Object.assign(sh.style, { left: g.ax + 'px', top: g.ay + g.a.height * 0.08 + 'px', width: g.a.width * 1.3 + 'px', height: g.a.width * 0.55 + 'px' });
    document.body.appendChild(sh);
    sh.animate([{ transform: 'translate(-50%, -50%) scale(.6)', opacity: 0 }, { transform: 'translate(-50%, -50%) scale(1)', opacity: 1 }], { duration: T.lift * 0.6 * TS, easing: 'ease-out', fill: 'forwards' });
    pose.shadow = sh;
    fxLift(g.ax, g.ay + g.a.height * 0.3, g.a.width, lethal ? '#ffcf4a' : '#ff7a5a');
  }
  // colpo finale: il campo si spegne e accanto al mostro si caricano le due sfere
  if (lethal && GFX !== 'low') pose.lethalFx = lethalHold(v, g);
}

/* dopo un nuovo disegno del tavolo la carta viene ricreata: le si rimette la posa dell'attacco */
function holdAttackPose() {
  const p = D && D.atkPose;
  if (!p) return;
  const el = view().querySelector(`.dc[data-k="${p.key}"]`);
  const cell = cardAt(p.key);
  if (!el || el.classList.contains('empty') || !cell || !cell.c || (p.code && cell.c.code !== p.code)) return cancelAttack(false);
  if (!el.getAnimations().length) { el.style.transform = p.hold; el.style.boxShadow = p.lethal ? GLOW_L : GLOW_A; el.style.zIndex = 8; }
}

/* attacco fermato (o finito senza colpo): la traccia sparisce e il mostro torna giù */
function cancelAttack(animate) {
  const p = D && D.atkPose;
  if (!p) return;
  D.atkPose = null;
  if (p.aim) { const aim = p.aim; aim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 250, fill: 'forwards' }); later(() => aim.remove(), 260); }
  dropAtkExtras(p);
  if (p.lethalFx) lethalDrop(p.lethalFx);
  const el = view() && view().querySelector(`.dc[data-k="${p.key}"]`);
  if (!el) return;
  const clear = () => { el.style.transform = ''; el.style.boxShadow = ''; el.style.zIndex = ''; el.getAnimations().forEach(a => a.cancel()); };
  if (!animate || el.classList.contains('empty')) return clear();
  el.getAnimations().forEach(a => a.cancel());
  const anim = el.animate([{ transform: p.hold, boxShadow: GLOW_A }, { transform: 'none', boxShadow: 'none' }], { duration: 380, easing: 'ease-in-out' });
  el.style.transform = ''; el.style.boxShadow = '';
  anim.onfinish = clear; anim.oncancel = clear;
}

function strikeAttack(fx) {
  const p = D.atkPose;
  if (!p || reduceMotion()) { if (p) cancelAttack(false); return; }
  const v = view();
  const el = v.querySelector(`.dc[data-k="${p.key}"]`);
  if (!el || el.classList.contains('empty')) return cancelAttack(false);
  const g = atkGeom(el, p.attacker, p.tkey);
  if (!g) return cancelAttack(false);
  D.atkPose = null;
  const lethal = !!(fx.lethal || p.lethal), T = atkTimes(lethal);
  const SL = lethal ? (T.slow || 0) : 0;
  const total = T.wind + T.dash + SL + T.back, at = ms => ms / total;
  const hold = atkPose(g, 0, holdScale(p.lethal));
  el.getAnimations().forEach(a => a.cancel());
  el.style.transform = ''; el.style.boxShadow = ''; el.style.zIndex = 8;
  sfx('attack');
  // telecamera: la visuale si avvicina allo scontro durante lo scatto, all'impatto un colpo in avanti, poi torna indietro
  if (GFX !== 'low') {
    const ix = g.direct ? g.bx : g.ax + g.dx * (g.reach + 0.12), iy = g.direct ? g.by : g.ay + g.dy * (g.reach + 0.12);
    camera((g.ax + ix) / 2, (g.ay + iy) / 2, [[0, 1], [T.wind + T.dash + SL - 40, lethal ? 1.1 : 1.045], [T.wind + T.dash + SL + 70, lethal ? 1.17 : 1.075], [T.wind + T.dash + SL + T.back * 0.85, 1]]);
  }
  const anim = el.animate([
    { transform: hold, boxShadow: lethal ? GLOW_L : GLOW_A, easing: 'ease-in-out' },
    { transform: atkPose(g, lethal ? -0.14 : -0.09, lethal ? 1.42 : 1.28), boxShadow: glowB(lethal), offset: at(T.wind), easing: 'cubic-bezier(.55, 0, 1, .6)' },
    ...(SL ? [
      // scatta fin quasi al bersaglio, poi il tempo quasi si ferma…
      { transform: atkPose(g, g.reach * 0.8, 1.22), boxShadow: glowB(lethal), offset: at(T.wind + T.dash * 0.7), easing: 'linear' },
      { transform: atkPose(g, g.reach * 0.88, 1.24), boxShadow: glowB(lethal), offset: at(T.wind + T.dash * 0.7 + SL), easing: 'cubic-bezier(.7, 0, 1, .5)' }
    ] : []),
    { transform: atkPose(g, g.reach, 1.16), boxShadow: glowB(lethal), offset: at(T.wind + T.dash + SL), easing: 'ease-out' },
    { transform: atkPose(g, g.reach - 0.12, 1.2), boxShadow: GLOW_A, offset: at(T.wind + T.dash + SL + 160), easing: 'ease-in-out' },
    { transform: atkPose(g, g.reach - 0.1, 1.2), boxShadow: GLOW_A, offset: at(T.wind + T.dash + SL + 380), easing: 'cubic-bezier(.4, 0, .2, 1)' },
    { transform: 'none', boxShadow: 'none' }
  ], { duration: total });
  const done = () => { el.style.zIndex = ''; };
  anim.onfinish = done; anim.oncancel = done;
  dropAtkExtras(p, T.wind + T.dash);
  // scia di particelle lungo lo scatto
  const dirDeg = Math.atan2(g.dy, g.dx) * 180 / Math.PI;
  if (GFX !== 'low') for (let k = 1; k <= 6; k++) later(() => fxTrail(g.ax + g.dx * g.reach * k / 6, g.ay + g.dy * g.reach * k / 6, dirDeg, lethal ? '#ffcf4a' : '#ff7a3a', lethal), T.wind + T.dash * k / 6 + (lethal && k > 4 ? SL * 0.5 : 0));
  // la freccia si "consuma" durante lo scatto
  if (p.aim) { const aim = p.aim; aim.animate([{ opacity: 1 }, { opacity: 0 }], { duration: T.wind + T.dash, fill: 'forwards' }); later(() => aim.remove(), T.wind + T.dash + 50); }
  if (p.lethalFx) lethalGo(p.lethalFx, g, T);
  // scia durante lo scatto
  later(() => {
    if (!el.isConnected) return;
    const NG = GFX === 'low' ? 0 : lethal ? (GFX === 'high' ? 10 : 8) : (GFX === 'high' ? 5 : 4);
    for (let k = 1; k <= NG; k++) {
      const ghost = el.cloneNode(true);
      ghost.classList.add('datk-ghost');
      ghost.removeAttribute('data-k');
      Object.assign(ghost.style, { position: 'fixed', left: g.a.left + 'px', top: g.a.top + 'px', width: g.a.width + 'px', height: g.a.height + 'px', margin: 0, transform: '', boxShadow: '' });
      document.body.appendChild(ghost);
      const dly = k * 24;
      ghost.animate([{ transform: atkPose(g, -0.09, 1.28), opacity: 0 }, { transform: atkPose(g, g.reach * 0.5, 1.22), opacity: Math.max(0.08, 0.5 - k * (lethal ? 0.05 : 0.08)), offset: 0.4 }, { transform: atkPose(g, g.reach, 1.16), opacity: 0 }],
        { duration: T.dash + 60, delay: dly, easing: 'cubic-bezier(.55, 0, 1, .6)', fill: 'both' });
      later(() => ghost.remove(), T.dash + 140 + dly);
    }
  }, T.wind);
  // impatto
  later(() => {
    const ix = g.direct ? g.bx : g.ax + g.dx * (g.reach + 0.12), iy = g.direct ? g.by : g.ay + g.dy * (g.reach + 0.12);
    const burst = document.createElement('div');
    burst.className = 'datk-burst' + (g.direct ? ' direct' : '') + (lethal ? ' lethal' : '');
    burst.style.left = ix + 'px'; burst.style.top = iy + 'px';
    const NS = lethal ? 28 : 12;
    burst.innerHTML = '<i class="f"></i><i class="r"></i><i class="r r2"></i>' + (lethal ? '<i class="r r3"></i>' : '') +
      Array.from({ length: NS }, (_, k) => `<b style="--a:${(k / NS) * 360 + Math.random() * 20}deg;--d:${(lethal ? 120 : 60) + Math.random() * (lethal ? 160 : 60)}px"></b>`).join('');
    document.body.appendChild(burst);
    later(() => burst.remove(), lethal ? 1500 : 900);
    if (!lethal) fxStrike(ix, iy, dirDeg, g.direct ? '#ffb347' : '#ff7a3a');
    if (lethal) lethalImpact(v, ix, iy, 1 - p.attacker, p.lethalFx);
    const tgt = !g.direct && v.querySelector(`.dc[data-k="${p.tkey}"]`);
    if (tgt && !tgt.classList.contains('empty')) {
      tgt.animate([{ transform: 'none', filter: 'none' }, { transform: `translate(${g.dx > 0 ? 7 : -7}px, ${g.dy > 0 ? 6 : -6}px) rotate(${g.dx > 0 ? 4 : -4}deg)`, filter: 'brightness(2.2) saturate(.6)', offset: 0.12 },
        { transform: 'translate(-4px, 2px) rotate(-2deg)', filter: 'brightness(1.4)', offset: 0.3 }, { transform: 'translate(3px, -1px)', offset: 0.5 }, { transform: 'translate(-1px, 0)', offset: 0.7 }, { transform: 'none', filter: 'none' }],
        { duration: 560, easing: 'ease-out' });
    } else if (g.direct) { const lpEl = v.querySelector(`.dlp[data-p="${1 - p.attacker}"]`); if (lpEl) pulse(lpEl, 'fx-hit', 700); }
    const body = v.querySelector('.duel-body');
    const amp = lethal ? 22 : g.direct ? 9 : 6;
    if (body) body.animate([{ transform: 'none' }, { transform: `translate(${amp}px, ${-amp * 0.6}px)` }, { transform: `translate(${-amp * 0.8}px, ${amp * 0.5}px)` },
      { transform: `translate(${amp * 0.6}px, ${amp * 0.4}px)` }, { transform: `translate(${-amp * 0.4}px, ${-amp * 0.2}px)` }, { transform: `translate(${amp * 0.2}px, 0)` }, { transform: 'none' }],
      { duration: lethal ? 750 : 380, easing: 'ease-out' });
    sfx(lethal ? 'lethal' : 'hit');
  }, T.wind + T.dash + SL);
}

/* l'attacco appena dichiarato porterà i Life Points a 0? (ATK attuali sul tavolo; se poi
   un effetto cambia le cose, la conferma arriva comunque dal danno a 0 nella stessa sequenza) */
function predictLethal(m) {
  try {
    const S = D.state, ap = m.card.controller, dp = 1 - ap;
    const a = S && S[ap] && S[ap].m[m.card.sequence];
    if (!a || a.attack == null || !(D.lp[dp] > 0)) return false;
    if (!m.target) return a.attack >= D.lp[dp];
    const t = S[m.target.controller] && S[m.target.controller].m[m.target.sequence];
    if (!t || !(t.position & 0x1) || t.attack == null) return false;   // solo mostri in Attacco scoperti
    return a.attack > t.attack && a.attack - t.attack >= D.lp[dp];
  } catch { return false; }
}
/* colpo finale "Sfera del Vuoto": il campo si spegne, ai lati del mostro si caricano una sfera blu (che
   risucchia) e una rossa (che respinge); si fondono in una sfera viola che resta pronta finché l'attacco non parte */
/* freccia dritta luminosa dall'attaccante al bersaglio, con mirino sul bersaglio */
function attackArrow(g, lethal, drawMs) {
  const ux = g.dx / (Math.hypot(g.dx, g.dy) || 1), uy = g.dy / (Math.hypot(g.dx, g.dy) || 1);
  const sx = g.ax + ux * g.a.height * 0.32, sy = g.ay + uy * g.a.height * 0.32;
  const stop = g.direct ? 0 : Math.min(g.b.width, g.b.height) * 0.42 + 6;
  const len = Math.max(30, Math.hypot(g.bx - sx, g.by - sy) - stop);
  const HEAD = 22;
  const aim = document.createElement('div');
  aim.className = 'datk-arrow' + (lethal ? ' lethal' : '');
  Object.assign(aim.style, { left: sx + 'px', top: sy + 'px', width: len + 'px', transform: `rotate(${Math.atan2(uy, ux)}rad)` });
  aim.innerHTML = '<i class="aw-body"><i class="aw-flow"></i></i><i class="aw-head"></i>';
  document.body.appendChild(aim);
  const d = drawMs * TS;
  aim.querySelector('.aw-body').animate([{ transform: 'scaleX(0)' }, { transform: 'scaleX(1)' }], { duration: d, easing: 'cubic-bezier(.2, .8, .3, 1)', fill: 'backwards' });
  aim.querySelector('.aw-head').animate([{ transform: `translateX(${-(len - HEAD)}px) scale(.6)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: d, easing: 'cubic-bezier(.2, .8, .3, 1)', fill: 'backwards' });
  let mark = null;
  if (!g.direct) {
    mark = document.createElement('div');
    mark.className = 'datk-mark' + (lethal ? ' lethal' : '');
    Object.assign(mark.style, { left: g.bx + 'px', top: g.by + 'px' });
    mark.style.setProperty('--w', Math.max(g.b.width, g.b.height) * 0.9 + 'px');
    mark.innerHTML = '<i class="mk-ring"></i><i class="mk-tick"></i>';
    document.body.appendChild(mark);
  }
  return { aim, mark };
}
/* ombra e mirino dell'attacco: spariscono quando parte lo scatto (o se l'attacco viene fermato) */
function dropAtkExtras(p, ms = 220) {
  if (p.shadow) { const sh = p.shadow; p.shadow = null; sh.getAnimations().forEach(a => a.cancel()); sh.animate([{ opacity: 1 }, { opacity: 0 }], { duration: Math.min(300, ms) * TS, fill: 'forwards' }); later(() => sh.remove(), Math.min(300, ms) + 30); }
  if (p.mark) { const mk = p.mark; p.mark = null; mk.classList.add('out'); later(() => mk.remove(), Math.max(260, ms)); }
}

/* ============================================================
   COLPO FINALE "Fendente": carica → scatto → il tempo si ferma → una lama di luce taglia lo schermo in diagonale
   → un attimo di silenzio → esplosione lungo il taglio. Solo transform/opacity + particelle WebGL.
   ============================================================ */
function lethalHold(v, g) {
  const ov = document.createElement('div');
  ov.className = 'dlethal';
  ov.innerHTML = '<div class="dl-vig"></div><div class="dl-bars"><i></i><i></i></div>';
  v.appendChild(ov);
  sfx('charge');
  // il tavolo si "avvicina" leggermente all'attaccante
  const field = v.querySelector('.dfield');
  if (field) {
    const fr = field.getBoundingClientRect();
    if (!v.classList.contains('v3d')) field.style.transformOrigin = `${g.ax - fr.left}px ${g.ay - fr.top}px`;
    field.classList.add('dl-zoom');
  }
  // aura dorata sul tavolo sotto il mostro e energia risucchiata verso di lui
  const aura = document.createElement('div');
  aura.className = 'dbl-aura';
  Object.assign(aura.style, { left: g.ax + 'px', top: g.ay + 'px' });
  aura.style.setProperty('--w', g.a.width * 2.4 + 'px');
  aura.innerHTML = '<i></i><i class="r2"></i>';
  document.body.appendChild(aura);
  fxCharge(g.ax, g.ay, Math.max(120, g.a.width * 2.2), LETHAL_T.lift - 200);
  const h = { ov, field, aura, timers: [] };
  // un lampo sulla carta: è pronta
  h.timers.push(later(() => {
    const gl = document.createElement('div'); gl.className = 'dbl-glint';
    Object.assign(gl.style, { left: g.ax + 'px', top: g.ay - g.a.height * 0.3 + 'px' }); document.body.appendChild(gl); later(() => gl.remove(), 700);
    sfx('lock');
  }, LETHAL_T.lift - 380));
  return h;
}
/* l'attacco parte: scatto, poi il tempo si ferma e arriva il fendente */
function lethalGo(h, g, T) {
  const travel = T.wind + T.dash, impact = travel + T.slow;
  later(() => { if (h.field) h.field.classList.remove('dl-zoom'); }, impact + 200);
  later(() => h.ov.classList.add('slow'), travel);
  later(() => h.ov.classList.add('go'), impact);
  later(() => h.ov.remove(), impact + 1200);
  if (h.aura) { const a = h.aura; later(() => a.classList.add('out'), T.wind); later(() => a.remove(), T.wind + 500); }
  const ix = g.direct ? g.bx : g.ax + g.dx * (g.reach + 0.12), iy = g.direct ? g.by : g.ay + g.dy * (g.reach + 0.12);
  // il tempo si ferma: polvere di luce sospesa e un suono che si allunga
  later(() => { sfx('timestop'); fxSlow((g.ax + ix) / 2, (g.ay + iy) / 2, Math.hypot(g.dx, g.dy) * 0.7); }, travel);
  // il fendente: una linea diagonale che attraversa tutto lo schermo passando per il punto d'impatto
  const ang = (g.dx >= 0 ? -1 : 1) * 32 * Math.PI / 180;
  const L = Math.hypot(innerWidth, innerHeight) * 1.25;
  const x1 = ix - Math.cos(ang) * L / 2, y1 = iy - Math.sin(ang) * L / 2, x2 = ix + Math.cos(ang) * L / 2, y2 = iy + Math.sin(ang) * L / 2;
  h.slash = { x1, y1, x2, y2 };
  const SLASH_AT = impact - 560;
  later(() => {
    const sl = document.createElement('div');
    sl.className = 'dslash';
    Object.assign(sl.style, { left: ix + 'px', top: iy + 'px', transform: `rotate(${ang}rad)` });
    sl.style.setProperty('--L', L + 'px');
    sl.innerHTML = '<i class="sl-glow"></i><i class="sl-core"></i><i class="sl-after"></i>';
    document.body.appendChild(sl);
    h.slashEl = sl;
    speedAnims();
    sfx('slash');
    // le scintille seguono la lama mentre attraversa lo schermo
    for (let k = 0; k < 4; k++) later(() => fxSlash(x1 + (x2 - x1) * k / 4, y1 + (y2 - y1) * k / 4, x1 + (x2 - x1) * (k + 1) / 4, y1 + (y2 - y1) * (k + 1) / 4), k * 45);
    later(() => sl.remove(), 560 + 1100);
  }, SLASH_AT);
}
function lethalDrop(h) {
  h.timers.forEach(clearTimeout);
  if (h.field) h.field.classList.remove('dl-zoom');
  h.ov.classList.add('go'); later(() => h.ov.remove(), 900);
  if (h.aura) { h.aura.classList.add('out'); later(() => h.aura.remove(), 500); }
  if (h.slashEl) h.slashEl.remove();
}
/* impatto: la linea del taglio esplode, lampo, onde d'urto e una tempesta di scintille */
function lethalImpact(v, ix, iy, loser, h) {
  const add = (cls, ms, style) => { const e = document.createElement('div'); e.className = cls; if (style) Object.assign(e.style, style); document.body.appendChild(e); later(() => e.remove(), ms); return e; };
  add('dl-flash', 1100);
  for (let k = 0; k < 3; k++) {
    const w = add('dl-wave', 1300, { left: ix + 'px', top: iy + 'px' });
    w.style.animationDelay = (0.05 + k * 0.14) + 's';
  }
  if (h && h.slashEl) h.slashEl.classList.add('boom');
  const sl = h && h.slash;
  if (fxOn()) fxFinisher(ix, iy, sl ? sl.x1 : ix - 200, sl ? sl.y1 : iy, sl ? sl.x2 : ix + 200, sl ? sl.y2 : iy);
  else for (let k = 0; k < 34; k++) {
    const e = add('dl-ember', 1900, { left: ix + 'px', top: iy + 'px' });
    const an = Math.random() * Math.PI * 2, sp = 160 + Math.random() * 340;
    const vx = Math.cos(an) * sp, vy = Math.sin(an) * sp, s = 0.5 + Math.random() * 1.2;
    e.style.setProperty('--s', s.toFixed(2));
    e.animate([{ transform: 'translate(0, 0)', opacity: 1 }, { transform: `translate(${vx * 0.75}px, ${vy * 0.75}px)`, opacity: 1, offset: 0.45 },
      { transform: `translate(${vx}px, ${vy}px) scale(.2)`, opacity: 0 }], { duration: 1200 + Math.random() * 500, easing: 'cubic-bezier(.15, .7, .4, 1)', fill: 'forwards' });
  }
  const lp = v.querySelector(`.dlp[data-p="${loser}"]`);
  if (lp) pulse(lp, 'dl-ko', 1600);
}

/* colpo finale: i Life Points di chi perde compaiono grandi al centro e scendono lentamente fino a 0 */
function lpKo(v, p, from) {
  const d = document.createElement('div');
  d.className = 'dlpko ' + (p === D.me ? 'me' : 'opp');
  d.innerHTML = `<small>${p === D.me ? 'I tuoi LP' : "LP dell'avversario"}</small><b>${from}</b>`;
  v.appendChild(d);
  const b = d.querySelector('b'), myD = D, t0 = performance.now(), dur = 1700 * TS;
  const frame = now => {
    if (D !== myD || !d.isConnected) return;
    const k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 2.4);
    b.textContent = Math.round(from * (1 - e));
    if (k < 1) requestAnimationFrame(frame); else d.classList.add('zero');
  };
  requestAnimationFrame(frame);
  later(() => d.classList.add('out'), dur + 900);
  later(() => d.remove(), dur + 1400);
}

const reduceMotion = () => window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
/* qualità grafica scelta prima del duello: 'high' | 'medium' | 'low' */
let GFX = 'high';
const gfxStill = () => reduceMotion() || GFX === 'low';   // sfondi fermi, niente effetti continui
const gfxHigh = () => GFX === 'high' && !reduceMotion();
/* la carta "vola" dal luogo di partenza a quello di arrivo */
function fly(fx) {
  if (reduceMotion() || fx.skipFly) return;
  const toEl = locEl(fx.to);
  if (!toEl) return;
  const a = fx.rect, b = cardRect(toEl);
  if (!a.width || !b.width) return;
  const show = fx.code && !(hiddenFor(fx.from) && hiddenFor(fx.to));
  const fromLoc = fx.from.location & 0x3ff, toLoc = fx.to.location & 0x3ff;
  // carta bandita: cade in un portale e riappare da un portale sulla zona delle carte bandite
  if (toLoc === L.REMOVED && fromLoc !== L.REMOVED && GFX !== 'low') return portalBanish(fx, a, b, show, toEl);
  if (gfxHigh() && show && (fromLoc === L.MZONE || fromLoc === L.SZONE) && toLoc === L.GRAVE) {
    debris(fx, a, b, toLoc === L.REMOVED);
    return;
  }
  const el = document.createElement('div');
  el.className = 'dfly';
  el.innerHTML = show ? `<img src="${imgS(fx.code)}" alt="">` : backHTML(fx.from.controller);
  Object.assign(el.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
  document.body.appendChild(el);
  const isCell = toEl.classList.contains('dc');
  if (isCell) toEl.style.visibility = 'hidden';
  const dx = b.left + b.width / 2 - (a.left + a.width / 2), dy = b.top + b.height / 2 - (a.top + a.height / 2);
  const sc = Math.min(b.width / a.width, b.height / a.height) || 1;
  const mid = Math.max(1, (1 + sc) / 2) * 1.18;
  // dalla mano al campo la carta si inclina in volo come se venisse lanciata sul tavolo
  const toss = fromLoc === L.HAND && (toLoc === L.MZONE || toLoc === L.SZONE) && GFX !== 'low';
  const tilt = toss ? (dx > 0 ? -1 : 1) : 0;
  const anim = el.animate([
    { transform: `perspective(700px) translate(0, 0) scale(1) rotateX(0deg) rotateY(0deg)`, opacity: .95 },
    { transform: `perspective(700px) translate(${dx * .5}px, ${dy * .5 - (toss ? 40 : 26)}px) scale(${mid * (toss ? 1.1 : 1)}) rotateX(${toss ? 28 : 0}deg) rotateY(${tilt * 14}deg)`, opacity: 1, offset: .45 },
    { transform: `perspective(700px) translate(${dx}px, ${dy}px) scale(${sc}) rotateX(${toss ? 12 : 0}deg) rotateY(0deg)`, opacity: .85 }
  ], { duration: toss ? 560 : 520, easing: 'cubic-bezier(.35, .1, .25, 1)' });
  const done = () => { el.remove(); if (isCell) toEl.style.visibility = ''; };
  anim.onfinish = done; anim.oncancel = done;
}

/* ---------- portale dimensionale per le carte bandite ---------- */
function makePortal(cx, cy, w, cls = '') {
  const pt = document.createElement('div');
  pt.className = 'dportal' + (cls ? ' ' + cls : '');
  Object.assign(pt.style, { left: cx + 'px', top: cy + 'px' });
  pt.style.setProperty('--w', Math.max(48, w) + 'px');
  // bagliore, colonna di energia, cerchio di rune, vortice a due strati, nucleo nero, anello, fulmini e scintille a spirale
  pt.innerHTML = '<i class="pt-beam"></i><i class="pt-glow"></i><i class="pt-runes"></i><i class="pt-swirl"></i><i class="pt-swirl s2"></i><i class="pt-core"></i><i class="pt-ring"></i>'
    + Array.from({ length: 6 }, (_, k) => `<i class="pt-bolt" style="--a:${k * 60 + Math.random() * 30}deg;--dl:${(Math.random() * 0.6).toFixed(2)}s"></i>`).join('')
    + Array.from({ length: 18 }, (_, k) => `<b style="--a:${k * 20 + Math.random() * 15}deg;--dl:${(Math.random() * 0.7).toFixed(2)}s;--r:${(0.45 + Math.random() * 0.25).toFixed(2)}"></b>`).join('');
  document.body.appendChild(pt);
  return pt;
}
function closePortal(pt, after = 0) {
  later(() => {
    pt.classList.add('closing');
    // onda d'urto quando il portale si richiude
    const sw = document.createElement('div');
    sw.className = 'dportal-shock';
    Object.assign(sw.style, { left: pt.style.left, top: pt.style.top });
    sw.style.setProperty('--w', pt.style.getPropertyValue('--w'));
    document.body.appendChild(sw);
    later(() => sw.remove(), 600);
    later(() => pt.remove(), 380);
  }, after);
}
function portalBanish(fx, a, b, show, toEl) {
  sfx('portal');
  const ax = a.left + a.width / 2, ay = a.top + a.height / 2;
  const bx = b.left + b.width / 2, by = b.top + b.height / 2;
  // 1) si apre il portale sotto la carta
  const p1 = makePortal(ax, ay + a.height * 0.28, a.width * 3.1);
  // lampo viola su tutto lo schermo mentre la carta viene risucchiata
  const vf = document.createElement('div');
  vf.className = 'dportal-flash';
  document.body.appendChild(vf);
  later(() => vf.remove(), 1300);
  const card = document.createElement('div');
  card.className = 'dfly dportal-card';
  card.innerHTML = show ? `<img src="${imgS(fx.code)}" alt="">` : backHTML(fx.from.controller);
  Object.assign(card.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
  document.body.appendChild(card);
  // la carta trema, si solleva un attimo e poi viene risucchiata ruotando
  card.animate([
    { transform: 'translate(0, 0) rotate(0) scale(1)', filter: 'brightness(1)', opacity: 1 },
    { transform: 'translate(0, -10px) rotate(-4deg) scale(1.04)', filter: 'brightness(1.3) hue-rotate(0deg)', opacity: 1, offset: 0.22 },
    { transform: 'translate(2px, -6px) rotate(5deg) scale(1.02)', filter: 'brightness(1.4) hue-rotate(40deg)', opacity: 1, offset: 0.34 },
    { transform: `translate(0, ${a.height * 0.12}px) rotate(160deg) scale(.75, 1.25)`, filter: 'brightness(1.7) hue-rotate(90deg) blur(.5px)', opacity: 1, offset: 0.6 },
    { transform: `translate(0, ${a.height * 0.24}px) rotate(330deg) scale(.3, .9)`, filter: 'brightness(2.2) hue-rotate(140deg) blur(1px)', opacity: .9, offset: 0.82 },
    { transform: `translate(0, ${a.height * 0.3}px) rotate(540deg) scale(0, .2)`, filter: 'brightness(3) hue-rotate(180deg) blur(2px)', opacity: 0 }
  ], { duration: 900, delay: 120, easing: 'cubic-bezier(.5, 0, .75, .4)', fill: 'both' });
  closePortal(p1, 1000);
  // 2) la zona delle carte bandite resta vuota finché la carta non esce dal secondo portale
  const pile = toEl && toEl.classList.contains('dpile') ? toEl : null;
  if (pile) pile.style.visibility = 'hidden';
  later(() => {
    card.remove();
    const p2 = makePortal(bx, by, Math.max(b.width, b.height) * 2.3, 'out');
    const c2 = document.createElement('div');
    c2.className = 'dfly dportal-card';
    c2.innerHTML = show ? `<img src="${imgS(fx.code)}" alt="">` : backHTML(fx.from.controller);
    const w = a.width * 0.8, h = a.height * 0.8;
    Object.assign(c2.style, { left: bx - w / 2 + 'px', top: by - h / 2 + 'px', width: w + 'px', height: h + 'px' });
    document.body.appendChild(c2);
    const landRot = pile && pile.classList.contains('rem') ? 90 : 0;     // la zona bandite è in orizzontale
    const fit = Math.min(b.width / (landRot ? h : w), b.height / (landRot ? w : h)) || 0.6;
    c2.animate([
      { transform: 'scale(0) rotate(-540deg)', filter: 'brightness(2.5) hue-rotate(180deg)', opacity: 0 },
      { transform: 'scale(.9) rotate(-60deg) translateY(-14px)', filter: 'brightness(1.6) hue-rotate(60deg)', opacity: 1, offset: 0.55 },
      { transform: `scale(${fit}) rotate(${landRot}deg)`, filter: 'brightness(1)', opacity: 1 }
    ], { duration: 650, easing: 'cubic-bezier(.2, .8, .3, 1)', fill: 'both' });
    closePortal(p2, 520);
    later(() => { c2.remove(); if (pile) pile.style.visibility = ''; }, 700);
  }, 1050);
  later(() => { if (pile) pile.style.visibility = ''; }, 2200);   // sicurezza
}

/* ---------- effetti della grafica Alta ---------- */
/* ============================================================
   FASE 2 GRAFICA: evocazioni che cadono sul tavolo, scena dei mostri importanti, telecamera negli attacchi.
   Solo transform/opacity (niente filtri o ombre animate); particelle in base alla qualità grafica.
   ============================================================ */
const LAND_MS = 460;          // durata della caduta fino a fine rimbalzo
const LAND_HIT = 250;         // momento in cui la carta tocca il tavolo
const BOSS_MS = 2150;         // scena del mostro importante, prima della caduta
const KIND_COL = { synchro: '#e8f4ff', xyz: '#8a6cff', link: '#36b8ff', fusion: '#c46cff', ritual: '#5c9dff', pendulum: '#3fe0a6', light: '#ffc861' };
function summonKind(code) {
  const ci = info(code), t = ci ? ci.data.type : 0;
  return t & T.SYNCHRO ? 'synchro' : t & T.XYZ ? 'xyz' : t & T.LINK ? 'link' : t & T.FUSION ? 'fusion' : t & T.RITUAL ? 'ritual' : t & T.PENDULUM ? 'pendulum' : 'light';
}
/* telecamera: zoom di tutto lo schermo attorno a un punto. keys = [[ms, scala], ...] */
let camAnim = null;
function camera(px, py, keys) {
  if (reduceMotion() || GFX === 'low') return;
  const b = document.body, total = keys[keys.length - 1][0];
  if (camAnim) { try { camAnim.cancel(); } catch {} }
  b.style.transformOrigin = `${Math.round(px)}px ${Math.round(py)}px`;
  camAnim = b.animate(keys.map(([ms, sc]) => ({ transform: sc === 1 ? 'none' : `scale(${sc})`, offset: total ? ms / total : 0 })),
    { duration: total * TS, easing: 'cubic-bezier(.3, .1, .3, 1)' });
  const a = camAnim;
  a.onfinish = a.oncancel = () => { if (camAnim === a) { camAnim = null; b.style.transformOrigin = ''; } };
}
/* il tavolo sobbalza (proprietà "translate", così non tocca l'inclinazione 3D) */
function fieldQuake(amp, ms) {
  const f = view() && view().querySelector('.dfield');
  if (!f || !f.animate || amp <= 0) return;
  const k = [0, 1, -0.8, 0.55, -0.3, 0.12, 0].map((m, i) => ({ translate: `${(i % 2 ? 1 : -0.6) * amp * Math.abs(m)}px ${amp * m}px` }));
  try { f.animate(k, { duration: ms * TS, easing: 'ease-out' }); } catch {}
}
/* evocazione: la carta cade dall'alto sul suo posto, ombra che si stringe, onda d'urto e polvere sul tavolo */
function summonDrop(el, fx, big) {
  const kind = summonKind(fx.code), col = KIND_COL[kind];
  const r = el.getBoundingClientRect();
  if (!r.width) return;
  const cx = r.left + r.width / 2, cy = r.top + r.height / 2, w = Math.max(40, r.width);
  el.style.zIndex = 7;
  const a = el.animate([
    { transform: `translateY(${-r.height * 0.9}px) scale(${big ? 2.6 : 1.9})`, opacity: 0, easing: 'cubic-bezier(.55, 0, .9, .45)' },
    { transform: `translateY(${-r.height * 0.45}px) scale(${big ? 1.8 : 1.45})`, opacity: 1, offset: 0.3, easing: 'cubic-bezier(.6, 0, 1, .6)' },
    { transform: 'translateY(0) scale(.93, .9)', opacity: 1, offset: LAND_HIT / LAND_MS, easing: 'cubic-bezier(.2, .7, .3, 1)' },
    { transform: 'translateY(-3px) scale(1.03)', offset: 0.78, easing: 'ease-in-out' },
    { transform: 'none', opacity: 1 }
  ], { duration: LAND_MS });
  a.onfinish = a.oncancel = () => { el.style.zIndex = ''; };
  // ombra sul tavolo che si stringe e si scurisce man mano che la carta scende
  const fx2 = document.createElement('div');
  fx2.className = 'dland' + (big ? ' big' : '');
  Object.assign(fx2.style, { left: cx + 'px', top: cy + 'px' });
  fx2.style.setProperty('--w', w + 'px');
  fx2.style.setProperty('--c', col);
  const gl = fxOn();
  const NP = gl ? 0 : GFX === 'high' ? (big ? 22 : 12) : (big ? 12 : 6);   // con WebGL la polvere la fanno le particelle
  fx2.innerHTML = '<i class="ld-shadow"></i><i class="ld-flash"></i><i class="ld-ring"></i><i class="ld-ring r2"></i>' + (big ? '<i class="ld-ring r3"></i><i class="ld-crack"></i>' : '') +
    Array.from({ length: NP }, (_, k) => { const an = (k / NP) * 360 + Math.random() * 18; return `<b style="--a:${an.toFixed(0)}deg;--d:${(0.7 + Math.random() * 0.7).toFixed(2)};--s:${(0.6 + Math.random() * 0.8).toFixed(2)}"></b>`; }).join('');
  document.body.appendChild(fx2);
  speedAnims();
  later(() => {
    sfx(big ? 'slam' : 'land');
    if (gl) fxLand(cx, cy, w, col, big);
    fieldQuake(big ? 7 : GFX === 'high' ? 2.5 : 1.5, big ? 520 : 260);
    if (big) camera(cx, cy, [[0, 1.06], [520, 1]]);
    if (gfxHigh()) summonFx(el, fx);
  }, LAND_HIT);
  later(() => fx2.remove(), big ? 1400 : 1000);
}
/* mostro importante: scena a tutto schermo con l'illustrazione, raggi di luce, linee di velocità e il nome che
   arriva lettera per lettera; poi la carta si schianta sul tavolo */
function bossScene(el, fx) {
  const ci = info(fx.code);
  if (!ci) return summonDrop(el, fx);
  const kind = summonKind(fx.code), col = KIND_COL[kind], t = ci.data.type;
  const how = fx.how === 60 ? 'Evocazione Normale' : fx.how === 64 ? 'Evocazione di Scoperta' : kind === 'light' ? 'Evocazione Speciale'
    : 'Evocazione ' + { synchro: 'Synchro', xyz: 'Xyz', link: 'Link', fusion: 'Fusion', ritual: 'Rituale', pendulum: 'Pendulum' }[kind];
  const name = nameOf(fx.code);
  el.style.opacity = '0';
  const d = document.createElement('div');
  d.className = 'dboss ' + kind + (fx.mine ? '' : ' opp');
  d.style.setProperty('--c', col);
  const letters = [...name].map((ch, i) => `<i style="--i:${i}">${ch === ' ' ? '&nbsp;' : esc(ch)}</i>`).join('');
  const stats = t & T.LINK ? `ATK ${ci.data.attack} · LINK-${ci.data.level & 0xff}` : `ATK ${ci.data.attack} / DEF ${ci.data.defense}`;
  const NE = fxOn() ? 0 : 16;
  if (NE === 0) later(() => fxBossEmbers(col), 200);
  d.innerHTML = `<i class="bs-dim"></i><i class="bs-rays"></i>
    <div class="bs-band"><div class="bs-art bg" style="background-image:url('${imgArt(fx.code)}')"></div><div class="bs-art fg" style="background-image:url('${imgArt(fx.code)}')"></div><i class="bs-lines"></i><i class="bs-shine"></i></div>
    <i class="bs-edge e1"></i><i class="bs-edge e2"></i>
    <div class="bs-embers">${Array.from({ length: NE }, () => `<b style="--x:${(Math.random() * 100).toFixed(1)}%;--d:${(0.9 + Math.random() * 0.9).toFixed(2)}s;--dl:${(Math.random() * 0.9).toFixed(2)}s;--s:${(0.5 + Math.random()).toFixed(2)}"></b>`).join('')}</div>
    <div class="bs-text"><small>${esc(how)}</small><b class="bs-name" style="--n:${name.length}">${letters}</b><span>${esc(stats)}</span></div>
    <i class="bs-flash"></i>`;
  document.body.appendChild(d);
  speedAnims();
  sfx('cutin');
  later(() => sfx('rise'), 120);
  later(() => {
    d.classList.add('out');
    const e = view().querySelector(`.dc[data-k="${fx.key}"]`) || el;
    e.style.opacity = '';
    if (e !== el) el.style.opacity = '';
    summonDrop(e, fx, true);
  }, BOSS_MS);
  later(() => d.remove(), BOSS_MS + 500);
}
const isBoss = code => {
  const ci = info(code);
  if (!ci) return false;
  const t = ci.data.type;
  return !!(t & T.MONSTER) && (isExtraType(t) || (t & T.RITUAL) !== 0 || ci.data.attack >= 2800);
};
/* effetto dell'evocazione in base al tipo di mostro */
function summonFx(el, fx) {
  const ci = info(fx.code);
  const t = ci ? ci.data.type : 0;
  const kind = t & T.SYNCHRO ? 'synchro' : t & T.XYZ ? 'xyz' : t & T.LINK ? 'link' : t & T.FUSION ? 'fusion' : t & T.RITUAL ? 'ritual'
    : t & T.PENDULUM ? 'pendulum' : 'light';
  const r = el.getBoundingClientRect();
  const w = Math.max(40, r.width);
  const box = document.createElement('div');
  box.className = `sfx sfx-${kind}`;
  Object.assign(box.style, { left: r.left + r.width / 2 + 'px', top: r.top + r.height / 2 + 'px' });
  box.style.setProperty('--w', w + 'px');
  let inner = '';
  if (kind === 'synchro') inner = '<i class="beam"></i>' + [0, 1, 2].map(k => `<i class="ring" style="animation-delay:${k * 0.12}s"></i>`).join('');
  else if (kind === 'xyz') inner = '<i class="gal"></i><i class="gal g2"></i>' + Array.from({ length: 10 }, (_, k) => `<b style="--a:${k * 36}deg;--d:${0.9 + Math.random() * 0.8}"></b>`).join('');
  else if (kind === 'link') inner = '<i class="hex"></i>' + Array.from({ length: 8 }, (_, k) => `<b style="--a:${k * 45}deg"></b>`).join('');
  else if (kind === 'fusion') inner = '<i class="vortex"></i><i class="vortex v2"></i>';
  else if (kind === 'ritual') inner = '<i class="flame"></i>' + Array.from({ length: 12 }, (_, k) => `<b style="--a:${k * 30}deg;--dl:${(Math.random() * 0.3).toFixed(2)}s"></b>`).join('');
  else inner = '<i class="pillar"></i><i class="ring"></i>' + (kind === 'pendulum' ? '<i class="arc"></i>' : '');
  box.innerHTML = inner;
  document.body.appendChild(box);
  later(() => box.remove(), 1500);
}
/* carta che lascia il campo: si spezza in frammenti (con la sua immagine) che volano verso il Cimitero */
function debris(fx, a, b, banish) {
  fxEmbers(a.left + a.width / 2, a.top + a.height / 2, a.width, banish);
  const cols = 3, rows = 4, url = imgS(fx.code);
  const bx = b.left + b.width / 2 - (a.left + a.width / 2), by = b.top + b.height / 2 - (a.top + a.height / 2);
  const fw = a.width / cols, fh = a.height / rows;
  for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
    const f = document.createElement('div');
    f.className = 'ddebris' + (banish ? ' ban' : '');
    Object.assign(f.style, { left: a.left + c * fw + 'px', top: a.top + r * fh + 'px', width: fw + 'px', height: fh + 'px',
      backgroundImage: `url("${url}")`, backgroundSize: `${a.width}px ${a.height}px`, backgroundPosition: `${-c * fw}px ${-r * fh}px` });
    document.body.appendChild(f);
    const ox = (c - (cols - 1) / 2) * fw * 1.6 + (Math.random() - 0.5) * 30, oy = (r - (rows - 1) / 2) * fh * 1.2 - 20 - Math.random() * 30;
    const rot = (Math.random() - 0.5) * 360, dl = Math.random() * 90;
    f.animate([
      { transform: 'translate(0, 0) rotate(0) scale(1)', opacity: 1, filter: 'brightness(1.6)' },
      { transform: `translate(${ox}px, ${oy}px) rotate(${rot * 0.4}deg) scale(.95)`, opacity: 1, filter: 'brightness(1.1)', offset: 0.35 },
      { transform: `translate(${bx}px, ${by}px) rotate(${rot}deg) scale(.25)`, opacity: 0, filter: banish ? 'brightness(2) hue-rotate(180deg)' : 'brightness(.6)' }
    ], { duration: 780 + Math.random() * 200, delay: dl, easing: 'cubic-bezier(.3, .6, .4, 1)', fill: 'both' });
    later(() => f.remove(), 1100 + dl);
  }
  // lampo dove c'era la carta
  const fl = document.createElement('div');
  fl.className = 'ddebris-flash' + (banish ? ' ban' : '');
  Object.assign(fl.style, { left: a.left + a.width / 2 + 'px', top: a.top + a.height / 2 + 'px' });
  fl.style.setProperty('--w', a.width + 'px');
  document.body.appendChild(fl);
  later(() => fl.remove(), 600);
  const toEl = locEl(fx.to);
  if (toEl && toEl.classList.contains('dc')) { toEl.style.visibility = 'hidden'; later(() => { toEl.style.visibility = ''; }, 900); }
}

function pulse(el, cls, ms) {
  el.classList.remove(cls); void el.offsetWidth; el.classList.add(cls);
  later(() => el.classList.remove(cls), ms);
}
/* la carta attivata si ingrandisce al centro dello schermo con un bagliore */
/* numeri della catena sulle carte del tavolo (1, 2, 3…) finché non si risolvono */
function addChainBadge(fx) {
  const v = view(), el = fx.key && v.querySelector(`[data-k="${fx.key}"]`);
  D.chainBadges = D.chainBadges || {};
  if (D.chainBadges[fx.n]) D.chainBadges[fx.n].remove();
  const b = document.createElement('div');
  b.className = 'dchain-n' + (fx.mine ? ' mine' : ' opp');
  b.textContent = fx.n;
  if (el) { const r = el.getBoundingClientRect(); Object.assign(b.style, { left: r.left + r.width / 2 + 'px', top: r.top + r.height / 2 + 'px' }); }
  else { b.classList.add('nopos'); b.style.top = (12 + fx.n * 3) + '%'; }
  document.body.appendChild(b);
  D.chainBadges[fx.n] = b;
}
function dropChainBadge(n) {
  const b = D.chainBadges && D.chainBadges[n];
  if (!b) return;
  b.classList.add('done'); later(() => b.remove(), 450);
  delete D.chainBadges[n];
}
/* carta scelta come bersaglio: mirino che si stringe sulla carta (rosso se l'ha scelta l'avversario);
   durante una catena il segno resta sulla carta finché la catena non si è risolta */
function showTarget(fx) {
  const v = view();
  const el = fx.key && v.querySelector(`.dc[data-k="${fx.key}"]`);
  const r = el && !el.classList.contains('empty') ? el.getBoundingClientRect() : fx.rect;
  if (!r || !r.width) return;
  if (el) pulse(el, fx.mine ? 'fx-tgt-me' : 'fx-tgt-opp', fx.mine ? 700 : 1400);
  sfx(fx.mine ? 'tap' : 'lock');
  const t = document.createElement('div');
  t.className = 'dtarget ' + (fx.mine ? 'mine' : 'opp') + (reduceMotion() || GFX === 'low' ? ' still' : '');
  Object.assign(t.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  t.innerHTML = '<i class="tg-frame"></i><i class="tg-ring"></i><b class="tg-c a"></b><b class="tg-c b"></b><b class="tg-c c"></b><b class="tg-c d"></b>'
    + (fx.mine ? '' : '<span class="tg-tag">BERSAGLIO</span>');
  document.body.appendChild(t);
  const drop = () => { if (!t.isConnected) return; t.classList.add('out'); later(() => t.remove(), 350); };
  if (fx.hold && !fx.mine) { D.targetMarks = D.targetMarks || []; D.targetMarks.push({ n: fx.link, drop }); later(drop, 20000); }
  else later(drop, fx.mine ? 900 : 1900);
}
function clearTargetMarks(n) {
  if (!D || !D.targetMarks) return;
  const l = D.targetMarks.filter(t => n === undefined || t.n >= n);
  D.targetMarks = D.targetMarks.filter(t => !l.includes(t));
  l.forEach(t => t.drop());
}
function clearChainBadges() {
  clearTargetMarks();
  for (const n of Object.keys(D.chainBadges || {})) dropChainBadge(n);
  document.querySelectorAll('.dresolve').forEach(x => x.remove());
}
/* risoluzione di un anello: numero grande "Catena N", la carta e "si risolve" (dall'ultima alla prima) */
function showResolve(fx) {
  const v = view();
  v.querySelectorAll('.dresolve').forEach(x => x.remove());
  const b = D.chainBadges && D.chainBadges[fx.n];
  if (b) b.classList.add('now');
  const el = fx.key && v.querySelector(`[data-k="${fx.key}"]`);
  if (el) pulse(el, 'fx-resolve', 1700);
  sfx('chain');
  const d = document.createElement('div');
  d.className = 'dresolve' + (fx.mine ? '' : ' opp');
  d.innerHTML = `<div class="rs-num"><small>Catena</small><b>${fx.n}</b></div>
    <div class="rs-card"><img src="${imgS(fx.code)}" alt=""><span><small>Si risolve${fx.total ? ` · ${fx.total - fx.n + 1} di ${fx.total}` : ''}</small><b>${esc(nameOf(fx.code))}</b><em>${fx.mine ? 'Tu' : 'Avversario'}</em></span></div>`;
  v.appendChild(d);
  later(() => d.remove(), 1800);
}
/* ---------- particelle di luce che galleggiano sul campo ---------- */
/* prestazioni (fase 4): quando il campo non si vede (finestra di scelta grande, carta ingrandita, altra scheda
   dell'app, app in background) le animazioni continue del tavolo e lo sfondo animato si fermano */
let idleObs = null, idleRaf = 0;
function fieldCovered() {
  const v = view(), sh = document.getElementById('sheet');
  if (!v || v.hidden || document.hidden) return true;
  if (sh && !sh.hidden && sh.classList.contains('open') && sh.offsetHeight > window.innerHeight * 0.6) return true;
  return !!document.querySelector('.dzoom, .cpeek');
}
function idleCheck() {
  idleRaf = 0;
  const c = fieldCovered();
  document.documentElement.classList.toggle('duel-idle', c);
  setArenaPaused(c);
}
function idleSoon() { if (!idleRaf) idleRaf = requestAnimationFrame(idleCheck); else return; later(() => { if (idleRaf) { cancelAnimationFrame(idleRaf); idleCheck(); } }, 300); }
function fxIdleWatch(v) {
  if (typeof MutationObserver === 'undefined') return;
  if (!idleObs) {
    idleObs = new MutationObserver(idleSoon);
    idleObs.observe(document.body, { childList: true });
    const sh = document.getElementById('sheet');
    if (sh) idleObs.observe(sh, { attributes: true, attributeFilter: ['class', 'hidden'] });
    document.addEventListener('visibilitychange', idleSoon);
    window.addEventListener('resize', idleSoon);
  }
  if (v && !v.dataset.idleWatch) { v.dataset.idleWatch = '1'; idleObs.observe(v, { childList: true, attributes: true, attributeFilter: ['hidden'] }); }
  idleSoon();
}
function ambient(v) {
  const on = GFX !== 'low' && !reduceMotion();
  let a = v.querySelector('.dambient');
  if (!on) { if (a) a.remove(); return; }
  const n = gfxHigh() ? 26 : 14;
  if (a && +a.dataset.n === n) return;
  if (a) a.remove();
  a = document.createElement('div');
  a.className = 'dambient';
  a.dataset.n = n;
  a.innerHTML = Array.from({ length: n }, () => {
    const s = (0.5 + Math.random() * 1.3).toFixed(2), d = (9 + Math.random() * 12).toFixed(1), dl = (-Math.random() * 20).toFixed(1);
    const tw = (2 + Math.random() * 3).toFixed(1), dx = Math.round(Math.random() * 80 - 40);
    return `<i style="left:${(Math.random() * 100).toFixed(1)}%;top:${(15 + Math.random() * 80).toFixed(1)}%;--s:${s};--d:${d}s;--dl:${dl}s;--tw:${tw}s;--dx:${dx}px"></i>`;
  }).join('');
  const art = v.querySelector('.darena');
  if (art && art.parentNode === v) art.after(a); else v.prepend(a);
}

/* ---------- ATK/DEF che cambiano: il numero scorre e compare +500 / −500 ---------- */
function statChanges(v) {
  const seen = D.statSeen || (D.statSeen = new Map());
  const now = new Map(), changes = [];
  v.querySelectorAll('.dfield .dc[data-k]').forEach(el => {
    const k = el.dataset.k;
    if (!k.includes(`|${L.MZONE}|`) || !el.querySelector('.stat')) return;
    const { c } = cardAt(k);
    if (!c || !c.code) return;
    const cur = { code: c.code, atk: c.attack, def: c.defense };
    now.set(k, cur);
    const old = seen.get(k);
    if (old && old.code === cur.code && (old.atk !== cur.atk || old.def !== cur.def)) changes.push({ k, old, cur });
  });
  D.statSeen = now;
  if (!changes.length || D.silent || reduceMotion()) return;
  // fino al momento giusto si vedono ancora i valori vecchi
  const setVals = (el, atk, def) => { const is = el.querySelectorAll('.stat i'); if (is[0]) is[0].textContent = atk; if (is[1]) is[1].textContent = def; };
  changes.forEach(ch => { const el = v.querySelector(`.dc[data-k="${ch.k}"]`); if (el) setVals(el, ch.old.atk, ch.old.def); });
  const wait = Math.max(0, fxBusyUntil - vnow() - 350);
  const myD = D;
  later(() => {
    if (D !== myD) return;
    changes.forEach((ch, i) => later(() => {
      const el = view().querySelector(`.dc[data-k="${ch.k}"]`);
      if (!el) return;
      const dA = ch.cur.atk - ch.old.atk, dD = ch.cur.def - ch.old.def;
      const delta = dA || dD, up = delta > 0;
      // numero che scorre
      const t0 = performance.now(), dur = 650 * TS;
      const tick = t => {
        const e = view().querySelector(`.dc[data-k="${ch.k}"]`);
        if (!e || D !== myD) return;
        const k = Math.min(1, (t - t0) / dur), q = 1 - Math.pow(1 - k, 3);
        setVals(e, Math.round(ch.old.atk + dA * q), Math.round(ch.old.def + dD * q));
        if (k < 1) requestAnimationFrame(tick);
      };
      requestAnimationFrame(tick);
      // bagliore della carta e scritta che sale
      el.animate([{ filter: 'none' }, { filter: `brightness(1.35) drop-shadow(0 0 8px ${up ? '#4dff9a' : '#ff5a5a'})`, offset: 0.3 }, { filter: 'none' }], { duration: 900 });
      const r = el.getBoundingClientRect();
      const tag = document.createElement('div');
      tag.className = 'dstatfx ' + (up ? 'up' : 'down');
      tag.innerHTML = `<i>${up ? '▲' : '▼'}</i>${up ? '+' : '−'}${Math.abs(delta)}${dA ? '' : ' <small>DEF</small>'}`;
      Object.assign(tag.style, { left: r.left + r.width / 2 + 'px', top: r.top + 'px' });
      document.body.appendChild(tag);
      later(() => tag.remove(), 1500);
      if (i === 0) sfx(up ? 'heal' : 'move');
    }, i * 140));
  }, wait);
}

/* ---------- carta distrutta da un effetto: brucia e diventa cenere ---------- */
const isBurn = fx => {
  const fl = fx.from.location & 0x3ff, tl = fx.to.location & 0x3ff;
  return (fl === L.MZONE || fl === L.SZONE) && (tl === L.GRAVE || tl === L.REMOVED) && fx.reason
    && (fx.reason & 0x1) && (fx.reason & 0x40) && !(fx.reason & 0x20) && fx.rect && fx.rect.width;
};
function burnCard(fx) {
  if (reduceMotion()) return;
  const a = fx.rect;
  const ox = 20 + Math.random() * 60, oy = 25 + Math.random() * 55;
  const c = document.createElement('div');
  c.className = 'dburn';
  Object.assign(c.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
  c.style.setProperty('--ox', ox + '%'); c.style.setProperty('--oy', oy + '%');
  c.innerHTML = (fx.code ? `<img src="${imgS(fx.code)}" alt="">` : backHTML(fx.from.controller)) + '<i class="bn-edge"></i>';
  document.body.appendChild(c);
  later(() => c.remove(), 1550);
  sfx('move');
  // braci che salgono e cenere che cade, dal fronte del fuoco
  const N = gfxHigh() ? 22 : 12;
  for (let k = 0; k < N; k++) {
    const ash = k % 3 === 2;
    const p = document.createElement('div');
    p.className = ash ? 'dash' : 'dbrace';
    const t = k / N;
    const ang = Math.random() * Math.PI * 2, rad = (0.15 + t * 0.7) * Math.max(a.width, a.height);
    const sx = a.left + a.width * ox / 100 + Math.cos(ang) * rad * 0.6, sy = a.top + a.height * oy / 100 + Math.sin(ang) * rad * 0.6;
    if (sx < a.left - 4 || sx > a.left + a.width + 4 || sy < a.top - 4 || sy > a.top + a.height + 4) continue;
    Object.assign(p.style, { left: sx + 'px', top: sy + 'px' });
    p.style.setProperty('--s', (0.6 + Math.random() * 0.9).toFixed(2));
    document.body.appendChild(p);
    const dx = (Math.random() * 2 - 1) * 26, dy = ash ? 20 + Math.random() * 30 : -(40 + Math.random() * 60);
    const dl = t * 950, dur = 700 + Math.random() * 500;
    p.animate([
      { transform: 'translate(0, 0) scale(1)', opacity: 0 },
      { transform: `translate(${dx * 0.3}px, ${dy * 0.25}px) scale(1)`, opacity: 1, offset: 0.15 },
      { transform: `translate(${dx}px, ${dy}px) scale(.4) rotate(${ash ? 180 : 0}deg)`, opacity: 0 }
    ], { duration: dur, delay: dl, easing: 'cubic-bezier(.2, .6, .4, 1)', fill: 'both' });
    later(() => p.remove(), dur + dl + 20);
  }
}

/* ---------- carta coperta che si gira in 3D ---------- */
function pushFlip(key, code) {
  if (D.sim || D.fx.some(f => f.kind === 'flip' && f.key === key)) return;
  D.fx.push({ kind: 'flip', key, code });
}
/* finché non tocca a lei, la carta resta "coperta": un dorso sopra la carta già scoperta */
function flipCover(fx, delay) {
  if (reduceMotion()) return;
  const el = view().querySelector(`.dc[data-k="${fx.key}"]`);
  if (!el || el.classList.contains('empty')) return;
  const r = el.getBoundingClientRect();
  const ov = document.createElement('div');
  ov.className = 'dflipov' + (el.classList.contains('def') ? ' def' : '');
  Object.assign(ov.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  ov.innerHTML = backHTML(+fx.key.split('|')[0]);
  document.body.appendChild(ov);
  el.style.visibility = 'hidden';
  fx.cover = ov;
  // sicurezza: se qualcosa va storto il dorso sparisce comunque
  later(() => { if (ov.isConnected) { ov.remove(); const e = view().querySelector(`.dc[data-k="${fx.key}"]`); if (e) e.style.visibility = ''; } }, delay + 2500);
}
function flipCard(fx) {
  const ov = fx.cover;
  const el = view().querySelector(`.dc[data-k="${fx.key}"]`);
  if (!el || !ov || !ov.isConnected) { if (ov) ov.remove(); if (el) el.style.visibility = ''; return; }
  const r = el.getBoundingClientRect();
  Object.assign(ov.style, { left: r.left + 'px', top: r.top + 'px', width: r.width + 'px', height: r.height + 'px' });
  el.style.visibility = 'hidden';
  sfx('move');
  // il dorso si solleva e ruota fino a taglio…
  ov.animate([
    { transform: 'perspective(700px) translateZ(0) rotateY(0deg)', filter: 'brightness(1)' },
    { transform: 'perspective(700px) translateZ(40px) rotateY(90deg)', filter: 'brightness(1.6)' }
  ], { duration: 260, easing: 'cubic-bezier(.5, 0, .9, .5)', fill: 'forwards' });
  later(() => {
    ov.remove();
    const e = view().querySelector(`.dc[data-k="${fx.key}"]`);
    if (!e) return;
    e.style.visibility = '';
    e.style.zIndex = 6;
    // …e dall'altra parte compare il fronte, con un riflesso di luce che lo attraversa
    const a = e.animate([
      { transform: 'perspective(700px) translateZ(40px) rotateY(-90deg)', filter: 'brightness(1.9)' },
      { transform: 'perspective(700px) translateZ(14px) rotateY(10deg)', filter: 'brightness(1.3)', offset: 0.6 },
      { transform: 'perspective(700px) translateZ(0) rotateY(0deg)', filter: 'brightness(1)' }
    ], { duration: 380, easing: 'cubic-bezier(.2, .7, .3, 1)' });
    a.onfinish = a.oncancel = () => { e.style.zIndex = ''; };
    const sh = document.createElement('i');
    sh.className = 'dflip-shine';
    e.appendChild(sh);
    later(() => sh.remove(), 800);
  }, 250);
}

/* ---------- attivazione di una Magia (verde) o Trappola (viola) ---------- */
function activateFx(el, fx) {
  const ci = info(fx.code);
  if (!ci) return;
  const t = ci.data.type;
  const kind = t & T.SPELL ? 'spell' : t & T.TRAP ? 'trap' : '';
  if (!kind) return;
  const col = kind === 'spell' ? '#3fe0a6' : '#d06bff';
  const r = el.getBoundingClientRect();
  fxActivate(r.left + r.width / 2, r.top + r.height / 2, r.width, kind === 'trap');
  const d = document.createElement('div');
  d.className = 'dact ' + kind;
  const sz = Math.max(r.width, r.height) * 2.2;
  Object.assign(d.style, { left: r.left + r.width / 2 + 'px', top: r.top + r.height / 2 + 'px' });
  d.style.setProperty('--sz', sz + 'px');
  d.innerHTML = '<i class="ac-glow"></i><i class="ac-ring"></i><i class="ac-ring r2"></i><i class="ac-pillar"></i>' +
    Array.from({ length: gfxHigh() ? 18 : 12 }, (_, k) => `<b style="--x:${(Math.random() * 2 - 1).toFixed(2)};--dl:${(k * 0.05 + Math.random() * 0.12).toFixed(2)}s;--h:${(0.7 + Math.random() * 0.6).toFixed(2)}"></b>`).join('');
  view().appendChild(d);   // sotto la carta grande della catena
  later(() => d.remove(), 1600);
  // la carta si solleva un poco, con il bagliore del suo colore
  el.animate([
    { scale: '1', filter: 'none' },
    { scale: '1.16', filter: `brightness(1.3) drop-shadow(0 0 10px ${col})`, offset: 0.22 },
    { scale: '1.12', filter: `brightness(1.1) drop-shadow(0 0 7px ${col})`, offset: 0.7 },
    { scale: '1', filter: 'none' }
  ], { duration: 1300, easing: 'cubic-bezier(.3, .8, .3, 1)' });
}

/* ---------- tributo / materiale: la carta si scioglie in luce ---------- */
const isTribute = fx => (fx.from.location & 0x3ff) === L.MZONE && (fx.reason & (0x2 | 0x8)) && fx.code
  && ((fx.to.location & 0x3ff) === L.GRAVE || (fx.to.location & 0x3ff) === L.REMOVED || (fx.to.location & 0x80));
function dissolveCard(fx) {
  if (reduceMotion()) return;
  const a = fx.rect;
  if (!a || !a.width) return;
  const cx = a.left + a.width / 2, cy = a.top + a.height / 2;
  // la carta diventa luce dorata e si dissolve dal basso verso l'alto
  const c = document.createElement('div');
  c.className = 'ddissolve';
  Object.assign(c.style, { left: a.left + 'px', top: a.top + 'px', width: a.width + 'px', height: a.height + 'px' });
  c.innerHTML = `<img src="${imgS(fx.code)}" alt=""><i></i>`;
  document.body.appendChild(c);
  later(() => c.remove(), 1000);
  // dove va la luce: verso il mostro appena evocato (o verso l'alto)
  const tEl = fx.toKey && view().querySelector(`.dc[data-k="${fx.toKey}"]`);
  const tr = tEl && tEl.getBoundingClientRect();
  const tx = tr ? tr.left + tr.width / 2 : cx, ty = tr ? tr.top + tr.height / 2 : cy - 140;
  const N = gfxHigh() ? 26 : 16;
  for (let k = 0; k < N; k++) {
    const p = document.createElement('div');
    p.className = 'dmote';
    const sx = a.left + Math.random() * a.width, sy = a.top + a.height * (0.15 + Math.random() * 0.8);
    Object.assign(p.style, { left: sx + 'px', top: sy + 'px' });
    p.style.setProperty('--s', (0.6 + Math.random() * 0.9).toFixed(2));
    document.body.appendChild(p);
    // prima sale e si allarga, poi converge sul bersaglio
    const ox = (Math.random() * 2 - 1) * a.width * 0.9, oy = -30 - Math.random() * 50;
    const dl = 120 + Math.random() * 380, dur = 720 + Math.random() * 280;
    p.animate([
      { transform: 'translate(0, 0) scale(.4)', opacity: 0 },
      { transform: `translate(${ox}px, ${oy}px) scale(1)`, opacity: 1, offset: 0.4 },
      { transform: `translate(${tx - sx}px, ${ty - sy}px) scale(.3)`, opacity: tr ? 0.9 : 0 }
    ], { duration: dur, delay: dl, easing: 'cubic-bezier(.45, 0, .3, 1)', fill: 'both' });
    later(() => p.remove(), dur + dl + 20);
  }
  // all'arrivo, un piccolo bagliore sul mostro nuovo
  if (tEl) later(() => { const e = view().querySelector(`.dc[data-k="${fx.toKey}"]`); if (e) e.animate([{ filter: 'brightness(1)' }, { filter: 'brightness(1.8) drop-shadow(0 0 12px #ffd27a)' }, { filter: 'brightness(1)' }], { duration: 600 }); }, 950);
}

function showChainCard(fx) {
  const v = view();
  const d = document.createElement('div');
  const ct = info(fx.code) ? info(fx.code).data.type : 0;
  d.className = 'dfx-card' + (fx.mine ? '' : ' opp') + (ct & T.SPELL ? ' spell' : ct & T.TRAP ? ' trap' : '');
  d.innerHTML = `<div class="dfx-glow"></div><img src="${imgL(fx.code)}" alt="" onerror="this.src='${imgS(fx.code)}'"><span>Catena ${fx.n} · ${esc(nameOf(fx.code))}</span>`;
  v.appendChild(d);
  later(() => d.remove(), 1800);
}


/* trova la carta di una chiave "giocatore|luogo|sequenza" nello stato corrente */
/* nome del bersaglio per la riga della catena: "Ryko, Lightsworn Hunter (tuo)"; le carte coperte o in mano
   dell'avversario restano nascoste ("carta coperta dell'avversario") */
function targetLabel(c) {
  const loc = c.location & 0x3ff;
  const cell = cardAt(keyOf(c.controller, loc, c.sequence));
  const card = cell && cell.c;
  const mine = c.controller === D.me;
  const whose = mine ? 'tua' : "dell'avversario";
  const facedown = (loc === L.MZONE || loc === L.SZONE) && card && (card.position & 0xA);
  const where = { [L.MZONE]: '', [L.SZONE]: '', [L.HAND]: ' in mano', [L.GRAVE]: ' nel Cimitero', [L.REMOVED]: ' bandita', [L.EXTRA]: " nell'Extra Deck", [L.DECK]: ' nel Deck' }[loc] ?? '';
  const code = card && card.code;
  if (!code || (!mine && (facedown || loc === L.HAND || loc === L.DECK))) return `carta ${facedown ? 'coperta ' : ''}${whose}${where}`;
  return `${nameOf(code)} (${whose}${facedown ? ', coperta' : ''}${where})`;
}

function cardAt(k) {
  const [p, loc, seq] = k.split('|').map(Number);
  const S = D.state[p];
  const list = { [L.MZONE]: S.m, [L.SZONE]: S.s, [L.HAND]: S.hand, [L.GRAVE]: S.grave, [L.REMOVED]: S.rem, [L.EXTRA]: S.extra }[loc] || [];
  return { p, loc, seq, c: list[seq] };
}

function cardInfoHTML(code, c) {
  const ci = info(code);
  if (!ci) return '<p class="muted">Carta coperta.</p>';
  const t = ci.data.type;
  let stats = '';
  if (t & T.MONSTER) {
    const lvl = t & T.LINK ? `LINK-${ci.data.level}` : t & T.XYZ ? `Rango ${ci.data.level}` : `Livello ${ci.data.level}`;
    stats = `<div class="dstats">${lvl} · ${statLine(c, ci, t)}</div>`;
  }
  return `<div class="dinfo"><img src="${imgL(code)}" alt="" onerror="this.src='${imgS(code)}'">
    <div><h2>${esc(ci.name)}</h2>${stats}<p class="desc">${esc(ci.desc).replace(/\n/g, '<br>')}</p></div></div>`;
}

/* tocco su una carta del tavolo */
function onCard(k, srcEl) {
  if (!D) return;
  if (D.mode === 'place') {
    const z = placeSet().get(k);
    if (!z) return;
    const i = D.picks.findIndex(x => keyOf(x.player, x.location, x.sequence) === k);
    if (i >= 0) D.picks.splice(i, 1); else D.picks.push(z);
    if (D.picks.length >= D.req.count) {
      const places = D.picks;
      return answer({ type: D.req.type === 18 ? 10 : 9, places });
    }
    return render();
  }
  const { p, loc, c } = cardAt(k);
  if (!exists(c)) { const lock = zoneLock(p, loc, +k.split('|')[2]); if (lock) toast(lock); return; }
  const acts = actionMap().get(k) || [];
  if (p !== D.me && !c.isPublic && ((c.position & 0xA) || loc === L.HAND || !c.code) && !acts.length)
    return toast('Carta coperta: non puoi vederla');
  const where = LOC_NAME[loc] + (p !== D.me ? ' (avversario)' : '');
  const link = openLinkFor(k, c.code);
  openZoom(c.code, c, where + (link ? ` · Catena ${link.n}` : ''), acts, srcEl, link ? link.desc : undefined);
}
/* ---------- quale parte del testo si sta attivando ----------
   Il motore dice quale effetto della carta è stato attivato (descrizione dell'anello della catena: numero della carta
   + indice della sua stringa). Il testo si divide nei suoi effetti numerati — (1), (2)… oppure ①② — e si sceglie la
   parte che corrisponde: indice dell'effetto e parole chiave della stringa (es. "Banish", "Special Summon"). */
const HL_STOP = new Set(['your', 'this', 'that', 'from', 'with', 'card', 'cards', 'effect', 'effects', 'activate', 'opponent', 'monster', 'monsters', 'target', 'then', 'their', 'have', 'when', 'once', 'turn']);
function effectParts(text) {
  const re = /\((\d{1,2})\)\s*:|[①-⑳]\s*[:：]?/g;
  const starts = [];
  let m;
  while ((m = re.exec(text))) starts.push(m.index);
  if (!starts.length) return null;
  return starts.map((st, i) => ({ s: st, e: i + 1 < starts.length ? starts[i + 1] : text.length }));
}
/* testo senza numeri: lo si divide in effetti. Ogni frase con ":" (condizione: azione) apre un effetto; le frasi
   senza ":" (es. "You can only use each effect … once per turn.") restano attaccate all'effetto prima.
   Nei mostri Fusione/Synchro/Xyz/Link la prima riga sono i materiali e non è un effetto. */
function effectGroups(text, isExtra) {
  const sents = [];
  const re = /[^.\n]+(?:\.(?!\d)|\n|$)/g;
  let m, firstLineEnd = text.indexOf('\n');
  while ((m = re.exec(text))) {
    if (!m[0]) { re.lastIndex++; continue; }
    const raw = m[0], lead = raw.length - raw.replace(/^\s+/, '').length, body = raw.trim();
    if (!body) continue;
    const st = m.index + lead;
    if (isExtra && firstLineEnd > 0 && st < firstLineEnd && !/:/.test(body)) continue;    // riga dei materiali
    sents.push({ s: st, e: st + body.length, colon: /[:;]/.test(body) });
  }
  const groups = [];
  for (const x of sents) {
    const g = groups[groups.length - 1];
    if (!g || x.colon) groups.push({ s: x.s, e: x.e, colon: x.colon });
    else g.e = x.e;
  }
  return groups.length ? groups : null;
}
function effectHighlight(code, desc) {
  const ci = info(code);
  const text = ci ? ci.desc || '' : '';
  const t = ci ? ci.data.type : 0;
  const d = BigInt(desc || 0);
  let n = -1, hint = '';
  if (d >= 10000n) {
    const cc = info(Number(d >> 20n));
    n = Number(d & 0xfffffn);
    hint = (cc && cc.strs[n]) || '';
  } else if (d > 0n) hint = (E.sys && E.sys.get(Number(d))) || '';
  const words = ((hint || '').toLowerCase().match(/[a-z]{4,}/g) || []).filter(w => !HL_STOP.has(w));
  // le parole chiave contano solo nella parte "azione" (dopo i due punti / il punto e virgola)
  const kw = seg => { const a = seg.split(/[:;]/).slice(1).join(' ').toLowerCase() || seg.toLowerCase(); let sc = 0; for (const w of words) if (a.includes(w.slice(0, Math.max(4, w.length - 2)))) sc += 1; return sc; };
  const pick = cands => {
    if (!cands || !cands.length) return null;
    let best = -1, bs = 0;
    cands.forEach((pt, i) => { const sc = kw(text.slice(pt.s, pt.e)) + (i === n ? 3 : 0); if (sc > bs) { bs = sc; best = i; } });
    if (best < 0 && cands.length === 1) best = 0;
    if (best < 0 && n < 0 && (t & (T.SPELL | T.TRAP))) best = 0;     // attivazione della Magia/Trappola stessa
    return best >= 0 ? cands[best] : null;
  };
  let range = null;
  const parts = effectParts(text);
  if (parts) range = pick(parts);
  else if (text) {
    const gs = effectGroups(text, !!(t & (T.FUSION | T.SYNCHRO | T.XYZ | T.LINK)));
    const st = !!(t & (T.SPELL | T.TRAP));
    const act = gs && gs.filter((g, i) => g.colon || (st && i === 0));    // Magie/Trappole: la prima parte è l'attivazione della carta
    range = pick(act && act.length ? act : gs);
  }
  return { text, range, hint };
}
/* HTML del testo con la parte attivata evidenziata (mark.eff-now) */
function effectHTML(code, desc) {
  const br = t => esc(t).replace(/\n/g, '<br>');
  const ci = info(code);
  if (desc === undefined || desc === null) return br(ci ? ci.desc || '' : '');
  const { text, range, hint } = effectHighlight(code, desc);
  const head = `<span class="eff-hint">⚡ Si sta attivando${hint ? `: <b>${esc(hint)}</b>` : ''}</span>`;
  if (!range) return head + br(text);
  return head + br(text.slice(0, range.s)) + `<mark class="eff-now">${br(text.slice(range.s, range.e))}</mark>` + br(text.slice(range.e));
}
/* anello della catena ancora aperto per questa carta (per evidenziare l'effetto attivato) */
function openLinkFor(k, code) {
  if (D.chainBy === null || D.chainBy === undefined || !D.chainMax) return null;
  for (let n = D.chainMax; n >= 1; n--) { const l = D.chainLinks[n]; if (l && l.key === k && (!code || l.code === code)) return l; }
  return null;
}
function scrollMark(root) {
  const mk = root && root.querySelector('mark.eff-now'), box = mk && mk.closest('.dz-info');
  if (!mk || !box || box.scrollHeight <= box.clientHeight) return;
  const top = mk.offsetTop - box.offsetTop;
  // si scorre solo se la parte arancione non si vede già tutta
  if (top + mk.offsetHeight > box.clientHeight) box.scrollTop = Math.max(0, top - 30);
}

/* tenendo premuto su una carta di una finestra di scelta (es. carte da aggiungere dal Deck) si legge l'effetto;
   su computer basta il tasto destro */
function peekCode(code, hl) {
  const ci = info(code);
  if (!ci) return;
  document.querySelectorAll('.dpeek').forEach(x => x.remove());
  const t = ci.data.type;
  let stats = '';
  if (t & T.MONSTER) {
    const lvl = t & T.LINK ? `LINK-${ci.data.level}` : t & T.XYZ ? `Rango ${ci.data.level}` : `Livello ${ci.data.level}`;
    stats = `<div class="dstats">${lvl} · ATK ${ci.data.attack < 0 ? '?' : ci.data.attack}${t & T.LINK ? '' : ` / DEF ${ci.data.defense < 0 ? '?' : ci.data.defense}`}</div>`;
  }
  const z = document.createElement('div');
  z.className = 'dzoom dpeek';
  z.innerHTML = `<div class="dz-card"><img src="${imgL(code)}" alt="" onerror="this.src='${imgS(code)}'"></div>
    <div class="dz-info"><h2>${esc(ci.name)}</h2>${stats}<p class="desc">${effectHTML(code, hl)}</p></div>
    <div class="dz-hint">Tocca per chiudere</div>`;
  document.body.appendChild(z);
  scrollMark(z);
  // il dito ancora appoggiato non deve chiuderla subito
  const opened = vnow();
  z.addEventListener('click', e => {
    if (vnow() - opened < 350) return;
    if (e.target.closest('.dz-info') && e.target.closest('.dz-info').scrollHeight > e.target.closest('.dz-info').clientHeight) return;
    z.classList.add('out'); later(() => z.remove(), 180);
  });
}
(function sheetPeek() {
  const sh = typeof document !== 'undefined' && document.getElementById('sheet');
  if (!sh) return;
  let timer = null, fired = false, xy = null;
  const html = document.documentElement;
  const release = () => { clearTimeout(timer); xy = null; later(() => html.classList.remove('no-select'), 700); };
  sh.addEventListener('pointerdown', e => {
    const b = e.target.closest('[data-code]');
    if (!b || e.button > 0 || !D) return;
    fired = false; xy = [e.clientX, e.clientY];
    html.classList.add('no-select');
    clearTimeout(timer);
    timer = later(() => {
      fired = true;
      try { const sl = window.getSelection(); if (sl) sl.removeAllRanges(); } catch { /* niente */ }
      if (navigator.vibrate) { try { navigator.vibrate(12); } catch { /* niente */ } }
      peekCode(+b.dataset.code);
    }, 450);
  });
  sh.addEventListener('pointermove', e => {
    if (xy && Math.hypot(e.clientX - xy[0], e.clientY - xy[1]) > 10) { clearTimeout(timer); xy = null; }
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => sh.addEventListener(ev, release));
  sh.addEventListener('scroll', () => clearTimeout(timer), { passive: true, capture: true });
  // dopo il tocco lungo il rilascio non deve anche scegliere la carta
  sh.addEventListener('click', e => { if (fired) { fired = false; e.stopPropagation(); e.preventDefault(); } }, true);
  sh.addEventListener('contextmenu', e => {
    const b = e.target.closest('[data-code]');
    if (!b || !D) return;
    e.preventDefault();
    clearTimeout(timer);
    if (!fired) peekCode(+b.dataset.code);
    fired = false;
  });
})();
/* carta ingrandita al centro dello schermo, con il campo sfocato dietro */
function closeZoom() {
  const v = view();
  const z = v && v.querySelector('.dzoom');
  if (!z) return;
  z.classList.add('out');
  later(() => z.remove(), 180);
}
function openZoom(code, c, where, acts, srcEl, hl) {
  const old = view().querySelector('.dzoom');
  if (old) old.remove();
  const ci = info(code);
  if (!ci) return;
  const t = ci.data.type;
  let stats = '';
  if (t & T.MONSTER) {
    const lvl = t & T.LINK ? `LINK-${ci.data.level}` : t & T.XYZ ? `Rango ${ci.data.level}` : `Livello ${ci.data.level}`;
    stats = `<div class="dstats">${lvl} · ${statLine(c, ci, t)}</div>`;
  }
  const z = document.createElement('div');
  z.className = 'dzoom';
  z.innerHTML = `<div class="dz-card"><img src="${imgL(code)}" alt="" onerror="this.src='${imgS(code)}'"></div>
    <div class="dz-info"><h2>${esc(ci.name)}</h2>${stats}<div class="dz-where">${esc(where || '')}</div>
      <p class="desc">${effectHTML(code, hl)}</p></div>
    ${acts && acts.length ? `<div class="dz-acts">${acts.map((a, i) => `<button class="btn ${a.cat === 'eff' ? 'primary' : a.cat === 'sum' ? 'sum' : ''}" data-a="${i}">${esc(a.label)}</button>`).join('')}</div>` : ''}
    <div class="dz-hint">Tocca fuori dalla carta per chiudere</div>`;
  view().appendChild(z);
  scrollMark(z);
  z.addEventListener('click', e => {
    const b = e.target.closest('[data-a]');
    if (b) { const r = acts[+b.dataset.a].resp; closeZoom(); return answer(r); }
    if (!e.target.closest('.dz-info')) closeZoom();
  });
  // la carta parte dal punto in cui si trova sul tavolo
  const box = z.querySelector('.dz-card');
  if (srcEl && srcEl.isConnected && !reduceMotion()) {
    const a = srcEl.getBoundingClientRect(), b = box.getBoundingClientRect();
    if (a.width && b.width) {
      const dx = a.left + a.width / 2 - (b.left + b.width / 2), dy = a.top + a.height / 2 - (b.top + b.height / 2);
      box.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${a.width / b.width})`, opacity: .6 }, { transform: 'none', opacity: 1 }],
        { duration: 320, easing: 'cubic-bezier(.2, .9, .3, 1.1)' });
    }
  }
}

/* tocco su un mazzetto (Cimitero, Bandite, Extra Deck) */
function onPile(pk) {
  const [p, loc] = pk.split('|').map(Number);
  if (loc === L.DECK) return toast(`${p === D.me ? 'Il tuo' : "Il Deck dell'avversario"} Deck: ${D.state[p].deck} carte`);
  if (loc === L.EXTRA && p !== D.me) return toast(`Extra Deck dell'avversario: ${D.state[p].extra.length} carte`);
  const list = { [L.GRAVE]: D.state[p].grave, [L.REMOVED]: D.state[p].rem, [L.EXTRA]: D.state[p].extra }[loc];
  const acts = actionMap();
  const title = `${{ [L.GRAVE]: 'Cimitero', [L.REMOVED]: 'Carte bandite', [L.EXTRA]: 'Extra Deck' }[loc]}${p !== D.me ? ' (avversario)' : ''}`;
  openSheet(`<h2>${title}</h2>${list.length ? `<div class="dgrid">${list.map((c, i) => {
    const k = keyOf(p, loc, i);
    return `<button class="dtile${acts.has(k) ? ' act' : ''}" data-k="${k}" data-code="${c.code}"><img src="${imgS(c.code)}" alt="" loading="lazy" onerror="this.classList.add('noimg')"><span>${esc(nameOf(c.code))}</span></button>`;
  }).reverse().join('')}</div>` : '<p class="muted">Vuoto.</p>'}`, { tall: true });
  document.querySelectorAll('#sheet .dtile').forEach(b => { b.onclick = () => { dismissSheet(); later(() => onCard(b.dataset.k), 240); }; });
}

/* ---------- finestre di scelta ---------- */
function ask(req) {
  askInner(req);
  const sh = document.getElementById('sheet');
  if (D && D.askOpp === req && !sh.hidden && !sh.querySelector('.ask-opp')) {
    const body = sh.querySelector('.sheet-body');
    if (body) body.insertAdjacentHTML('afterbegin', '<div class="ask-opp">Decidi per l\'avversario</div>');
  }
  if (D && D.req === req && D.mode !== 'place' && (D.mode !== 'target' || D.forceList) && !sh.hidden && !sh.querySelector('.dmin')) {
    const body = sh.querySelector('.sheet-body');
    if (body) {
      const b = document.createElement('button');
      b.className = 'btn dmin';
      b.innerHTML = '<span>👁</span> Guarda il campo';
      b.onclick = () => closeSheet();     // la chiusura riduce la scelta (onClose) senza rispondere
      body.appendChild(b);                // in fondo, sotto "Conferma"
      // se la scelta fa parte di un mio effetto appena partito, si può tornare indietro
      if (D.checkpoints.length && D.tp === D.me) {
        const u = document.createElement('button');
        u.className = 'btn dundo';
        u.innerHTML = '<span>↶</span> Annulla: torna a prima di questa mossa';
        u.onclick = () => undo();
        body.appendChild(u);
      }
    }
    // trattino accanto alla X: stessa funzione di "Guarda il campo"
    const head = sh.querySelector('.sheet-head');
    if (head && !head.querySelector('.sheet-min')) {
      const m = document.createElement('button');
      m.className = 'sheet-min';
      m.setAttribute('aria-label', 'Riduci');
      m.title = 'Riduci e guarda il campo';
      m.innerHTML = '<i></i>';
      m.onclick = () => closeSheet();
      head.appendChild(m);
    }
  }
}
function askInner(req) {
  const t = req.type;
  const onClose = () => { if (D && D.req === req) { D.minimized = true; render(); } };
  const hint = D.hint;
  if (t === 11 || t === 10) return;            // scelte sul tavolo
  if (t === 18 || t === 24) { D.mode = 'place'; D.picks = []; render(); return; }
  if (t === 12 || t === 13) {
    const text = t === 12 ? (descText(req.description, req.code, req.location) || `Usare l'effetto di "${nameOf(req.code)}"?`) : descText(req.description) || 'Confermi?';
    openSheet(`${t === 12 ? cardInfoHTML(req.code) : ''}<h2 class="dq">${esc(text)}</h2>
      <div class="row-btns"><button class="btn" data-yn="0">No</button><button class="btn primary" data-yn="1">Sì</button></div>`, { tall: t === 12, onClose });
    document.querySelectorAll('#sheet [data-yn]').forEach(b => { b.onclick = () => answer({ type: t === 12 ? 2 : 3, yes: b.dataset.yn === '1' }); });
    return;
  }
  if (t === 14 || t === 143) {
    const opts = t === 14 ? req.options.map(o => descText(o) || `Opzione`) : req.options.map(o => String(o));
    openSheet(`<h2>${esc(hint || (t === 14 ? 'Scegli un effetto' : 'Scegli un numero'))}</h2>
      <div class="dlist">${opts.map((o, i) => `<button class="btn" data-o="${i}">${esc(o)}</button>`).join('')}</div>`, { onClose });
    document.querySelectorAll('#sheet [data-o]').forEach(b => { b.onclick = () => answer(t === 14 ? { type: 4, index: +b.dataset.o } : { type: 19, value: +b.dataset.o }); });
    return;
  }
  if (t === 16) {
    const links = [];
    if (D.chainBy !== null && D.chainBy !== undefined) for (let n = D.chainMax || 0; n >= 1; n--) if (D.chainLinks[n]) links.push(D.chainLinks[n]);
    const linksHTML = links.length ? `<div class="dlinks"><small>In catena · tocca per vedere cosa si sta attivando</small>${links.map(l => `
      <button class="dlink${l.mine ? ' mine' : ''}" data-ln="${l.n}"><i>${l.n}</i><img src="${imgS(l.code)}" alt="" onerror="this.classList.add('noimg')">
        <span><b>${esc(nameOf(l.code))}</b><small>${l.mine ? 'Tu' : 'Avversario'} · ${esc(effectHighlight(l.code, l.desc).hint || 'effetto')}</small>${l.targets && l.targets.length ? `<small class="dl-tg">→ Bersaglio: ${esc(l.targets.join(', '))}</small>` : ''}</span><em>Leggi</em></button>`).join('')}</div>` : '';
    const bpHere = bpOn() && D.bp.cur !== 'battle';
    const title = req.forced ? 'Scegli quale effetto attivare' : links.length ? 'Vuoi attivare qualcosa in catena?'
      : bpHere ? 'Vuoi attivare qualcosa in questo passo?' : D.prioAsk === 'sum' ? 'Hai la priorità: vuoi attivare qualcosa prima che l\'avversario risponda?' : D.prioAsk ? 'Priorità: vuoi attivare subito un effetto, prima che l\'avversario risponda?' : 'Vuoi attivare qualcosa in catena?';
    openSheet(`${bpHere ? `<div class="dbp-in">${bpBody()}</div>` : ''}${linksHTML}<h2>${title}</h2>
      <div class="dlist">${req.selects.map((c, i) => `<button class="dchain" data-o="${i}" data-code="${c.code}"><img src="${imgS(c.code)}" alt="" onerror="this.classList.add('noimg')">
        <span><b>${esc(nameOf(c.code))}</b><small>${esc(descText(c.description, c.code))}</small></span></button>`).join('')}</div>
      ${req.forced ? '' : '<div class="row-btns"><button class="btn btn-orange" data-no>No, continua</button></div>'}`, { onClose });
    document.querySelectorAll('#sheet [data-o]').forEach(b => { b.onclick = () => answer({ type: 8, index: +b.dataset.o }); });
    document.querySelectorAll('#sheet [data-ln]').forEach(b => { b.onclick = () => { const l = D.chainLinks[+b.dataset.ln]; if (l) peekCode(l.code, l.desc); }; });
    const no = document.querySelector('#sheet [data-no]');
    if (no) no.onclick = () => answer({ type: 8, index: null });
    return;
  }
  if (t === 19) {
    const P = [[1, 'Attacco scoperto'], [4, 'Difesa scoperta'], [2, 'Attacco coperto'], [8, 'Difesa coperta']].filter(([p]) => req.positions & p);
    openSheet(`${cardInfoHTML(req.code)}<h2 class="dq">In che posizione?</h2>
      <div class="dlist">${P.map(([p, l]) => `<button class="btn" data-o="${p}">${l}</button>`).join('')}</div>`, { tall: true, onClose });
    document.querySelectorAll('#sheet [data-o]').forEach(b => { b.onclick = () => answer({ type: 11, position: +b.dataset.o }); });
    return;
  }
  if ((t === 15 || t === 26) && !D.forceList && fieldPickable(req)) { D.mode = 'target'; D.tsel = new Set(); render(); return; }
  if (t === 15 || t === 20 || t === 23) return askCards(req, onClose);
  if (t === 26) return askUnselect(req, onClose);
  if (t === 140 || t === 141) return askBits(req, onClose);
  if (t === 142) return askAnnounce(req, onClose);
  // tipo non gestito: risposta automatica
  const auto = bot(req);
  if (auto) answer(auto);
}

function tileHTML(c, i, on) {
  const facedown = !D.askOpp && c.controller !== D.me && ((c.position & 0xA) || [L.DECK, L.HAND, L.EXTRA].includes(c.location));
  const where = (LOC_NAME[c.location] || '') + (c.controller !== D.me ? ' · avv.' : '');
  const extra = c.amount !== undefined && c.amount > 0 ? ` · ${c.amount & 0xffff}${c.amount >>> 16 ? '/' + (c.amount >>> 16) : ''}` : '';
  return `<button class="dtile${on ? ' on' : ''}" data-i="${i}"${facedown || !c.code ? '' : ` data-code="${c.code}"`}>${facedown || !c.code ? backHTML(c.controller) : `<img src="${imgS(c.code)}" alt="" loading="lazy" onerror="this.classList.add('noimg')">`}
    <span>${esc(facedown || !c.code ? 'Carta coperta' : nameOf(c.code))}</span><small>${esc(where + extra)}</small></button>`;
}

/* selezione di più carte (SELECT_CARD, SELECT_TRIBUTE, SELECT_SUM) */
function askCards(req, onClose) {
  const chosen = new Set();
  const isSum = req.type === 23;
  const list = req.selects;
  const valid = () => {
    const n = chosen.size;
    if (!isSum) return n >= Math.max(req.min, 1) && n <= req.max || (req.min === 0 && n === 0 && false);
    const cards = [...req.selects_must, ...[...chosen].map(i => list[i])];
    let sums = new Set([0]);
    for (const c of cards) {
      const a = c.amount & 0xffff, b = c.amount >>> 16, nx = new Set();
      for (const s of sums) { nx.add(s + a); if (b) nx.add(s + b); }
      sums = nx;
    }
    const total = cards.length;
    if (req.max && (total < req.min || total > req.max)) return false;
    return req.select_max ? [...sums].some(s => s >= req.amount) : sums.has(req.amount);
  };
  const title = D.hint || (isSum ? `Scegli carte per un totale di ${req.amount}` : `Scegli ${req.min === req.max ? req.min : `da ${req.min} a ${req.max}`} carta/e`);
  const draw = () => {
    const s = document.getElementById('sheet');
    s.querySelector('.dgrid').innerHTML = list.map((c, i) => tileHTML(c, i, chosen.has(i))).join('');
    const ok = s.querySelector('[data-ok]');
    ok.disabled = !valid();
    ok.textContent = `Conferma (${chosen.size})`;
  };
  openSheet(`<h2>${esc(title)}</h2>
    ${isSum && req.selects_must.length ? `<p class="muted small">Già incluse: ${esc(req.selects_must.map(c => nameOf(c.code)).join(', '))}</p>` : ''}
    <div class="dgrid"></div>
    <div class="row-btns">${req.can_cancel ? '<button class="btn" data-cancel>Annulla</button>' : ''}<button class="btn primary" data-ok>Conferma</button></div>`, { tall: true, onClose });
  const s = document.getElementById('sheet');
  s.querySelector('.dgrid').onclick = e => {
    const b = e.target.closest('.dtile');
    if (!b) return;
    const i = +b.dataset.i;
    if (chosen.has(i)) chosen.delete(i);
    else {
      if (!isSum && chosen.size >= req.max) { if (req.max === 1) chosen.clear(); else return; }
      chosen.add(i);
    }
    draw();
  };
  s.querySelector('[data-ok]').onclick = () => {
    const idx = [...chosen].sort((a, b) => a - b);
    answer(req.type === 15 ? { type: 5, indicies: idx } : req.type === 20 ? { type: 12, indicies: idx } : { type: 14, indicies: idx });
  };
  const c = s.querySelector('[data-cancel]');
  if (c) c.onclick = () => answer(req.type === 15 ? { type: 5, indicies: null } : { type: 12, indicies: null });
  draw();
}

/* selezione una carta alla volta (SELECT_UNSELECT_CARD) */
function askUnselect(req, onClose) {
  const all = [...req.select_cards, ...req.unselect_cards];
  const title = D.hint || (req.can_finish ? 'Scegli altre carte o termina' : `Scegli una carta`);
  openSheet(`<h2>${esc(title)}</h2>
    <div class="dgrid">${all.map((c, i) => tileHTML(c, i, i >= req.select_cards.length)).join('')}</div>
    <div class="row-btns">${req.can_cancel ? '<button class="btn" data-cancel>Annulla</button>' : ''}${req.can_finish ? '<button class="btn primary" data-fin>Fine</button>' : ''}</div>`, { tall: true, onClose });
  const s = document.getElementById('sheet');
  s.querySelector('.dgrid').onclick = e => { const b = e.target.closest('.dtile'); if (b) answer({ type: 7, index: +b.dataset.i }); };
  const f = s.querySelector('[data-fin]'), c = s.querySelector('[data-cancel]');
  if (f) f.onclick = () => answer({ type: 7, index: null });
  if (c) c.onclick = () => answer({ type: 7, index: null });
}

const RACES = ['Warrior', 'Spellcaster', 'Fairy', 'Fiend', 'Zombie', 'Machine', 'Aqua', 'Pyro', 'Rock', 'Winged Beast', 'Plant', 'Insect',
  'Thunder', 'Dragon', 'Beast', 'Beast-Warrior', 'Dinosaur', 'Fish', 'Sea Serpent', 'Reptile', 'Psychic', 'Divine-Beast', 'Creator God',
  'Wyrm', 'Cyberse', 'Illusion'];
const ATTRS = ['EARTH', 'WATER', 'FIRE', 'WIND', 'LIGHT', 'DARK', 'DIVINE'];
function askBits(req, onClose) {
  const isRace = req.type === 140;
  const names = isRace ? RACES : ATTRS;
  const avail = names.map((n, b) => ({ n, b })).filter(({ b }) => isRace ? (BigInt(req.available) >> BigInt(b)) & 1n : (req.available >> b) & 1);
  const chosen = new Set();
  openSheet(`<h2>${esc(D.hint || (isRace ? `Dichiara ${req.count} Tipo/i` : `Dichiara ${req.count} Attributo/i`))}</h2>
    <div class="dlist">${avail.map(({ n, b }) => `<button class="btn" data-b="${b}">${n}</button>`).join('')}</div>
    <div class="row-btns"><button class="btn primary" data-ok disabled>Conferma</button></div>`, { onClose });
  const s = document.getElementById('sheet');
  s.querySelectorAll('[data-b]').forEach(b => {
    b.onclick = () => {
      const v = +b.dataset.b;
      if (chosen.has(v)) chosen.delete(v); else if (chosen.size < req.count) chosen.add(v);
      b.classList.toggle('primary', chosen.has(v));
      s.querySelector('[data-ok]').disabled = chosen.size !== req.count;
    };
  });
  s.querySelector('[data-ok]').onclick = () => answer(isRace
    ? { type: 16, races: [...chosen].map(b => 1n << BigInt(b)) }
    : { type: 17, attributes: [...chosen].map(b => 1 << b) });
}

function askAnnounce(req, onClose) {
  openSheet(`<h2>${esc(D.hint || 'Dichiara il nome di una carta')}</h2>
    <input class="field" id="annQ" placeholder="Nome in inglese…" autocomplete="off" autocapitalize="off" spellcheck="false">
    <div class="dlist" id="annRes"></div>`, { tall: true, onClose });
  const inp = document.getElementById('annQ');
  inp.oninput = () => {
    const v = inp.value.trim();
    const out = [];
    if (v.length >= 2) {
      const st = E.stSearch;
      st.bind(['%' + v.split(/\s+/).join('%') + '%']);
      while (st.step()) {
        const id = st.get()[0];
        const ci = info(id);
        let ok = true;
        try { ok = !req.opcodes || !req.opcodes.length || cardMatchesOpcode(ci.data, req.opcodes); } catch { ok = true; }
        if (ok) out.push(ci);
        if (out.length >= 30) break;
      }
      st.reset();
    }
    document.getElementById('annRes').innerHTML = out.map(ci => `<button class="dchain" data-id="${ci.data.code}"><img src="${imgS(ci.data.code)}" alt="" onerror="this.classList.add('noimg')"><span><b>${esc(ci.name)}</b></span></button>`).join('');
    document.querySelectorAll('#annRes [data-id]').forEach(b => { b.onclick = () => answer({ type: 18, card: +b.dataset.id }); });
  };
  later(() => inp.focus(), 260);
}

function finish() {
  if (!D.over) D.over = { winner: -1 };
  saveReplay();
  const won = D.over.winner === D.me;
  render();
  const myD = D;
  const wait = Math.max(0, fxBusyUntil - vnow()) + (fxBusyUntil > vnow() ? 900 : 0);
  later(() => { if (D === myD) showEnd(won); }, wait);
}
function showEnd(won) {
  if (D && D.watch) return watchEnd();
  later(() => sfx(D && D.over && D.over.winner < 0 ? 'phase' : won ? 'win' : 'lose'), 300);
  openSheet(`<div class="dend ${won ? 'won' : 'lost'}"><b>${D.over.winner < 0 ? 'Duello terminato' : won ? 'Hai vinto!' : 'Hai perso'}</b>
    <span>Turno ${D.turn} · LP ${D.lp[D.me]} contro ${D.lp[1 - D.me]}</span></div>
    <div class="row-btns"><button class="btn" data-do="exit">Esci</button><button class="btn" data-do="rewatch">🎬 Rivedi</button><button class="btn primary" data-do="again">Rigioca</button></div>`);
  document.querySelectorAll('#sheet [data-do]').forEach(b => { b.onclick = () => { dismissSheet(); barAction(b.dataset.do); }; });
}

function showLog() {
  openSheet(`<h2>Cronologia</h2><div class="dlog">${D.log.slice().reverse().map(l => `<div class="${l.cls}">${esc(l.text)}</div>`).join('') || '<p class="muted">Ancora niente.</p>'}</div>`, { tall: true });
}

function barAction(what) {
  if (D && D.mode === 'target' && D.req) {
    const r = D.req;
    if (what === 'tlist') { D.forceList = true; ask(r); D.forceList = false; return; }
    if (what === 'tok') return targetDone();
    if (what === 'tcancel') return answer(r.type === 15 ? { type: 5, indicies: null } : { type: 7, index: null });
    if (what === 'tfinish') return answer({ type: 7, index: null });
  }
  const r = D && D.req;
  switch (what) {
    case 'bp': return answer({ type: 1, action: 6, index: null });
    case 'ep': return r && r.type === 10 ? answer({ type: 0, action: 3, index: null }) : answer({ type: 1, action: 7, index: null });
    case 'm2': return answer({ type: 0, action: 2, index: null });
    case 'autoplace': return answer({ type: r.type === 18 ? 10 : 9, places: freePlaces(r) });
    case 'reopen': D.minimized = false; render(); return ask(r);
    case 'again': return start(D.watch ? D.watch.rep.cfg0 || D.cfg : D.cfg);
    case 'rewatch': { const r = D.watch ? D.watch.rep : loadReplays()[0]; return r ? watchReplay(r) : toast('Nessun replay salvato'); }
    case 'exit': return closeDuel();
  }
}

/* quando chiedere "vuoi attivare qualcosa in catena?" */
const CHAIN_MODES = { auto: ['Auto', 'Ti chiedo di attivare carte quando l\'avversario evoca, attiva un effetto o attacca, e dopo una tua evocazione, quando hai tu la priorità'],
  always: ['Manuale', 'Come la modalità manuale di Master Duel: mi fermo a ogni occasione in cui puoi rispondere (attivazioni, anche le tue, evocazioni, attacchi, cambi di fase)'],
  never: ['Mai', 'Non ti chiedo mai di rispondere in catena (gli effetti obbligatori restano)'] };
const chainMode = () => (CHAIN_MODES[settings.chainMode] ? settings.chainMode : 'auto');
function chainBtnHTML() { return `<span>⛓</span>${CHAIN_MODES[chainMode()][0]}`; }

/* suoni: il motore audio è in app.js (playSfx), con volume e on/off nelle impostazioni */
/* suoni attivi/disattivati direttamente dal campo (stessa impostazione delle Impostazioni) */
const SND_SVG = on => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9h4l5-4v14l-5-4H4z"/>${on
  ? '<path d="M16 8.5a4.5 4.5 0 0 1 0 7M18.5 6a8 8 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'
  : '<path d="M16.5 9.5l5 5M21.5 9.5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>'}</svg>`;
function soundOn() { try { return soundCfg().on; } catch { return true; } }
function soundBtnHTML() { return SND_SVG(soundOn()) + `<span class="snd-lbl">${soundOn() ? 'Suoni attivi' : 'Suoni spenti'}</span>`; }
function setSoundBtn(b) {
  const on = soundOn();
  b.innerHTML = soundBtnHTML();
  b.classList.toggle('off', !on);
  b.setAttribute('aria-label', on ? 'Disattiva i suoni' : 'Attiva i suoni');
  b.title = on ? 'Suoni attivi: tocca per disattivarli' : 'Suoni disattivati: tocca per attivarli';
}
function toggleSound(b) {
  settings.sound = Object.assign(soundCfg(), { on: !soundOn() });
  saveJSON(KEY_SETTINGS, settings);
  setSoundBtn(b);
  if (settings.sound.on) { try { unlockAudio(); } catch {} sfx('tap'); }
  // tiene allineata anche la schermata Impostazioni, se è già stata aperta
  const seg = document.getElementById('soundSeg');
  if (seg) [...seg.children].forEach(x => x.classList.toggle('on', x.dataset.s === (settings.sound.on ? '1' : '0')));
  const vr = document.querySelector('.vol-row'); if (vr) vr.hidden = !settings.sound.on;
}
const sfx = name => { try { if (typeof playSfx === 'function') playSfx(name); } catch {} };

/* Roll the Dice: ognuno lancia un dado, chi fa di più inizia (in caso di pari si rilancia) */
const PIPS = { 1: [4], 2: [0, 8], 3: [0, 4, 8], 4: [0, 2, 6, 8], 5: [0, 2, 4, 6, 8], 6: [0, 2, 3, 5, 6, 8] };
const dieHTML = n => `<div class="die">${Array.from({ length: 9 }, (_, i) => `<i${PIPS[n].includes(i) ? ' class="on"' : ''}></i>`).join('')}</div>`;
let D_cfgAi = 'normal';
function rollDice(body, ai) {
  D_cfgAi = ai || 'normal';
  return new Promise(resolve => {
    body.innerHTML = `<div class="ddice">
      <h2>Roll the Dice</h2>
      <div class="dice-row">
        <div class="dice-p"><div class="die-slot" data-p="me"></div><b>Tu</b></div>
        <div class="dice-vs">VS</div>
        <div class="dice-p"><div class="die-slot" data-p="opp"></div><b>Avversario</b></div>
      </div>
      <p class="dice-res">&nbsp;</p>
    </div>`;
    const slotMe = body.querySelector('[data-p="me"]'), slotOp = body.querySelector('[data-p="opp"]'), res = body.querySelector('.dice-res');
    const roll = () => {
      res.innerHTML = '&nbsp;';
      slotMe.classList.add('rolling'); slotOp.classList.add('rolling');
      sfx('dice');
      let ticks = 0;
      const iv = setInterval(() => {
        slotMe.innerHTML = dieHTML(1 + rnd(6)); slotOp.innerHTML = dieHTML(1 + rnd(6));
        if (++ticks === 6) sfx('dice');
        if (ticks < 12) return;
        clearInterval(iv);
        const a = 1 + rnd(6), b = 1 + rnd(6);
        slotMe.innerHTML = dieHTML(a); slotOp.innerHTML = dieHTML(b);
        slotMe.classList.remove('rolling'); slotOp.classList.remove('rolling');
        if (a === b) {
          res.textContent = `Pareggio (${a} a ${b}): si rilancia!`;
          sfx('phase');
          return later(roll, 1100);
        }
        const iWon = a > b;
        (iWon ? slotMe : slotOp).classList.add('win');
        if (iWon) {
          sfx('heal');
          res.innerHTML = `${a} contro ${b}: <b>hai vinto il lancio!</b> Scegli:
            <span class="dice-choice"><button class="btn primary" data-first="me">Inizio io</button><button class="btn" data-first="opp">Passo, inizia l'avversario</button></span>`;
          res.querySelectorAll('[data-first]').forEach(b => {
            b.onclick = () => { sfx('phase'); resolve(b.dataset.first); };
          });
        } else {
          // la CPU di solito preferisce iniziare; a livello Facile sceglie a caso
          const cpuFirst = (D_cfgAi === 'easy' || D_cfgAi === 'off') ? chance(0.5) : true /* normale e difficile iniziano */;
          sfx('turn');
          res.innerHTML = `${a} contro ${b}: vince l'avversario, che sceglie di <b>${cpuFirst ? 'iniziare' : 'passare: inizi tu'}</b>`;
          later(() => resolve(cpuFirst ? 'opp' : 'me'), 1900);
        }
      }, 90);
    };
    roll();
  });
}

/* Campo di battaglia: scene illustrate disegnate in arena.js */

/* sfondo dalla Magia Terreno attiva (se scelto nelle impostazioni del duello) */
function fieldArtKind(code) {
  const ci = info(code);
  const txt = ci ? `${ci.name} ${ci.desc}`.toLowerCase() : '';
  const rules = [
    ['sand', /necrovalley|desert|sand|pyramid|egypt|pharaoh|tomb|ruins?|wasteland|canyon|valley/],
    ['bubbles', /ocean|\bsea\b|\bumi\b|aqua|water monster|atlantis|abyss|deep sea|fish|lake/],
    ['embers', /volcan|fire monster|flame|lava|inferno|blaze|burning|magma|pyro/],
    ['snow', /\bice\b|snow|frozen|winter|glacier|polar|frost/],
    ['rain', /storm|thunder|lightning|tempest|wind monster|hurricane/],
    ['leaves', /forest|wood|plant|jungle|garden|flower|tree|insect|sylvan|grove|earth monster/],
    ['mist', /dark monster|shadow|zombie|\bgrave|night|fiend|necro|hell|curse|demon|vampire/],
    ['sparkles', /light monster|heaven|holy|sanctuary|\bstar|space|galax|cosmo|celestial|angel|fairy/]
  ];
  for (const [k, re] of rules) if (re.test(txt)) return k;
  return 'sparkles';
}
/* lo sfondo della Magia Terreno arriva quando la carta si è risolta e dopo le animazioni in coda
   (prima compariva già all'attivazione, mentre la carta era ancora in catena) */
let fieldArenaT = 0;
function fieldArenaSoon() {
  if (!D || !D.cfg.fieldArena) return;
  if (D.chainMax > 0) for (let n = 1; n <= D.chainMax; n++) {
    const l = D.chainLinks[n];
    if (l && l.key.endsWith('|8|5') && !(D.solvedDone && D.solvedDone.has(n))) return;   // in catena: si aspetta
  }
  clearTimeout(fieldArenaT);
  fieldArenaT = later(updateFieldArena, Math.max(0, fxBusyUntil - vnow()));
}
function updateFieldArena() {
  if (!D || !D.cfg.fieldArena || !D.state) return;
  const S = D.state;
  D.fieldSeen = D.fieldSeen || {};
  for (const p of [0, 1]) {
    const c = S[p].s[5];
    const code = exists(c) && c.code && (c.position & 0x5) ? c.code : 0;
    if (code && D.fieldSeen[p] !== code) D.lastFieldP = p;   // l'ultima giocata ha la precedenza
    D.fieldSeen[p] = code;
  }
  const mine = D.fieldSeen[D.me], theirs = D.fieldSeen[1 - D.me];
  // Edison: una sola Magia Terreno per i due campi; moderne: una per parte (schermo diviso)
  let layers = [];
  if (mine && theirs && D.cfg.rules !== 'edison') layers = [{ code: theirs, region: 'top' }, { code: mine, region: 'bottom' }];
  else if (mine || theirs) {
    const p = D.fieldSeen[D.lastFieldP] ? D.lastFieldP : mine ? D.me : 1 - D.me;
    layers = [{ code: D.fieldSeen[p], region: 'full' }];
  }
  const key = layers.map(l => l.region + l.code).join('|');
  if (key === (D.curFieldArt || '')) return;
  D.curFieldArt = key;
  // le Magie Terreno che hanno lasciato il campo si frantumano come vetro
  const keep = new Set(layers.map(l => l.code));
  const gone = [...view().querySelectorAll('.dfieldart')].filter(a => !keep.has(+a.dataset.code));
  if (gone.length) shatterFieldArt(view(), gone, gfxStill(), n => sfx(n));
  if (layers.length) showFieldArt(view(), layers.map(l => ({ code: l.code, url: imgArt(l.code), kind: fieldArtKind(l.code), region: l.region })), gfxStill());
  else startArena(D.cfg.arena || 'classic');
}
function stopArena() { const v = view(); if (v) arenaStop(v); }
function startArena(id) {
  const v = view();
  const meta = (typeof ARENAS !== 'undefined' && ARENAS[id]) || null;
  arenaStart(v, id, meta, gfxStill());
}

/* ============================================================
   Pescata manuale: nella tua Draw Phase tocchi per pescare; la carta esce dal Deck,
   si gira al centro dello schermo e vola nella mano
   ============================================================ */
const manualDraw = () => settings.manualDraw !== false;
function drawPrompt(cont) {
  const v = view();
  const deck = v.querySelector(`[data-pile="${D.me}|${L.DECK}"]`);
  if (deck) deck.classList.add('draw-glow');
  // tocco sul Deck (gestito nel click del tavolo)
  D.drawGo = () => {
    if (!D.drawGo) return;
    D.drawGo = null;
    sfx('draw');
    const codes = D.pendingDraw ? D.pendingDraw.codes : [];
    const finish = () => {
      if (deck) deck.classList.remove('draw-glow');
      D.pendingDraw = null;
      cont();
    };
    if (!codes.length || reduceMotion() || !deck) return finish();
    deck.classList.remove('draw-glow');
    revealDraw(codes[0], deck.getBoundingClientRect(), finish);
  };
  if (!deck) D.drawGo();
}
function revealDraw(code, from, done) {
  const v = view();
  const el = document.createElement('div');
  el.className = 'ddraw-card';
  el.innerHTML = `<div class="ddc-inner">${backHTML(D.me, 'ddc-back')}<img class="ddc-front" src="${imgL(code)}" alt="" onerror="this.src='${imgS(code)}'"></div>`;
  // un po' più grande del Deck, appena sopra di esso
  const W = Math.min(from.width * 1.9, 150), H = W * 86 / 59;
  const cx = Math.min(window.innerWidth - W / 2 - 8, Math.max(W / 2 + 8, from.left + from.width / 2 - W * 0.6));
  const cy = Math.max(H / 2 + 8, from.top + from.height / 2 - H * 0.55);
  Object.assign(el.style, { left: cx - W / 2 + 'px', top: cy - H / 2 + 'px', width: W + 'px', height: H + 'px' });
  document.body.appendChild(el);
  const r = el.getBoundingClientRect();
  const dx = from.left + from.width / 2 - (r.left + r.width / 2), dy = from.top + from.height / 2 - (r.top + r.height / 2);
  const s0 = from.width / r.width;
  // 1) dal Deck al centro
  const a1 = el.animate([{ transform: `translate(${dx}px, ${dy}px) scale(${s0})` }, { transform: 'none' }], { duration: 420, easing: 'cubic-bezier(.2, .8, .2, 1)' });
  a1.onfinish = () => {
    // 2) si gira
    el.querySelector('.ddc-inner').animate([{ transform: 'rotateY(0deg)' }, { transform: 'rotateY(180deg)' }], { duration: 420, easing: 'ease-in-out', fill: 'forwards' });
    later(() => {
      // 3) vola nella mano (in fondo a destra della mano)
      const hand = v.querySelector('.dhand');
      const hr = hand ? hand.getBoundingClientRect() : { left: window.innerWidth / 2, top: window.innerHeight - 80, width: 0, height: 80 };
      const last = hand && hand.querySelector('.dc:last-of-type');
      const lr = last ? last.getBoundingClientRect() : null;
      const tx = (lr ? lr.right + 34 : hr.left + hr.width / 2) - (r.left + r.width / 2);
      const ty = (lr ? lr.top + lr.height / 2 : hr.top + hr.height / 2) - (r.top + r.height / 2);
      const s1 = (lr ? lr.width : 64) / r.width;
      const a3 = el.animate([{ transform: 'none', opacity: 1 }, { transform: `translate(${tx}px, ${ty}px) scale(${s1})`, opacity: .9 }], { duration: 420, easing: 'cubic-bezier(.4, 0, .6, 1)', fill: 'forwards' });
      a3.onfinish = () => { el.remove(); done(); };
    }, 950);
  };
}

/* ---------- apertura e chiusura ---------- */
function ensureView() {
  let v = view();
  if (v) return v;
  v = document.createElement('section');
  v.id = 'duelView'; v.className = 'view'; v.hidden = true;
  v.innerHTML = `<header class="topbar">
      <button class="icon-btn" data-do="quit" aria-label="Esci dal duello">${icon('close')}</button>
      <div class="duel-status"></div>
      <button class="pause-btn snd-btn${soundOn() ? '' : ' off'}" data-do="sound" aria-label="${soundOn() ? 'Disattiva i suoni' : 'Attiva i suoni'}">${soundBtnHTML()}</button>
      <button class="pause-btn" data-do="pause" aria-label="Pausa" title="Pausa: ferma la CPU">${PAUSE_SVG}</button>
      <button class="undo-btn" data-do="undo" aria-label="Annulla l'ultima mossa" title="Annulla l'ultima mossa">↶</button>
      <button class="chainmode" data-do="chainmode" aria-label="Quando chiedere le catene">${chainBtnHTML()}</button>
      <button class="icon-btn" data-do="log" aria-label="Cronologia">${icon('more')}</button>
    </header>
    <div class="duel-body"></div>`;
  document.body.insertBefore(v, document.getElementById('sheet'));
  // tenendo premuto su una carta non si apre il menu del browser e non si seleziona niente
  v.addEventListener('contextmenu', e => e.preventDefault());
  v.addEventListener('selectstart', e => e.preventDefault());
  v.addEventListener('mouseover', e => {
    const card = e.target.closest('.dc[data-k]');
    if (card && !card.classList.contains('empty')) setPreview(card.dataset.k);
  });
  let wasWide = wide();
  window.addEventListener('resize', () => {
    if (wide() !== wasWide) { wasWide = wide(); if (D && !v.hidden) render(); }
  });
  v.addEventListener('click', e => {
    if (!D || !E) return;
    const b = e.target.closest('[data-do]');
    if (b) {
      if (b.classList.contains('ph')) sfx('phase');
      if (b.dataset.do === 'quit') return confirmQuit();
      if (b.dataset.do === 'log') return showLog();
      if (b.dataset.do === 'undo') return undo();
      if (b.dataset.do === 'pause') return togglePause();
      if (b.dataset.do === 'rp-one') return watchOne();
      if (b.dataset.do === 'bp-go') return D.bp && D.bp.go && D.bp.go();
      if (b.dataset.do === 'bp-skip') { if (D.bp && D.bp.go) { D.bp.skip = true; D.bp.go(); } return; }
      if (b.dataset.do === 'rp-speed') return watchSpeed(+b.dataset.s);
      if (b.dataset.do === 'sound') return toggleSound(b);
      if (b.dataset.do === 'chainmode') {
        const order = ['auto', 'always', 'never'];
        settings.chainMode = order[(order.indexOf(chainMode()) + 1) % 3];
        saveJSON(KEY_SETTINGS, settings);
        b.innerHTML = chainBtnHTML();
        return toast(`Catene: ${CHAIN_MODES[chainMode()][0]} · ${CHAIN_MODES[chainMode()][1]}`);
      }
      return barAction(b.dataset.do);
    }
    const pile = e.target.closest('[data-pile]');
    if (pile && D.drawGo && pile.dataset.pile === `${D.me}|${L.DECK}`) return D.drawGo();
    if (D.drawGo) return;   // durante la pescata si tocca solo il Deck
    if (pile) return onPile(pile.dataset.pile);
    const card = e.target.closest('.dc[data-k]');
    if (card) {
      setPreview(card.dataset.k);
      if (card.classList.contains('empty') && !card.classList.contains('locked') && D.mode !== 'place') return;
      if (D.mode === 'place') return onCard(card.dataset.k);
      if (D.mode === 'target' && onTarget(card.dataset.k)) return;
      pulse(card, 'tap', 260);
      sfx('tap');
      later(() => onCard(card.dataset.k, card), 140);
    }
  });
  return v;
}

function confirmQuit() {
  if (D && (D.over || D.watch)) return closeDuel();
  openSheet(`<h2>Uscire dal duello?</h2><p class="muted">Il duello in corso finirà qui (resta nei replay fino a questo punto).</p>
    <div class="row-btns"><button class="btn" data-x="0">Continua a giocare</button><button class="btn primary" data-x="1">Esci</button></div>`);
  document.querySelectorAll('#sheet [data-x]').forEach(b => { b.onclick = () => { dismissSheet(); if (b.dataset.x === '1') closeDuel(); }; });
}

function closeDuel() {
  dismissSheet();
  closeZoom();
  if (D && !D.over) saveReplay();          // partita interrotta: si salva lo stesso fin dove è arrivata
  setTimeScale(1);
  if (D) { try { E.core.destroyDuel(D.h); } catch {} D = null; }
  stopArena();
  const v = view();
  if (v) v.hidden = true;
  document.getElementById('home').hidden = false;
  if (typeof renderHome === 'function') renderHome();
}

async function start(cfg, rep) {
  const v = ensureView();
  setTimeScale(1);
  v.querySelectorAll('.dreplay, .dbp').forEach(x => x.remove());
  v.classList.remove('bp-open');
  v.classList.toggle('watching', !!rep);
  fxIdleWatch(v);
  dismissSheet();
  if (D) { try { E.core.destroyDuel(D.h); } catch {} D = null; }
  ['home', 'deckView', 'editor'].forEach(id => { const el = document.getElementById(id); if (el) el.hidden = true; });
  v.hidden = false;
  GFX = ['high', 'medium', 'low'].includes(cfg.gfx) ? cfg.gfx : 'high';
  v.classList.remove('gfx-high', 'gfx-medium', 'gfx-low');
  v.classList.add('gfx-' + GFX);
  v.classList.toggle('v3d', cfg.view3d !== false);
  // particelle WebGL (fase 3): Alta piene, Media dimezzate, Bassa o movimento ridotto spente
  setFxClock(vnow);
  setFxLevel(reduceMotion() || GFX === 'low' ? 0 : GFX === 'high' ? 1 : 0.5);
  fxOn();   // WebGL e shader si preparano adesso, durante il caricamento, non alla prima particella in pieno duello   // campo in prospettiva, carte con spessore e ombra
  startArena(cfg.arena || 'classic');
  for (const x of [cfg.mine, cfg.opp]) { const u = sleeveUrl(x && x.sleeve); if (u) new Image().src = u; }   // sleeve pronte prima della prima mano
  v.querySelector('.duel-status').innerHTML = '<b>Duello</b><small>Preparazione…</small>';
  const body = v.querySelector('.duel-body');
  const steps = [];
  const progress = t => { steps.push(t); body.innerHTML = `<div class="dload"><i class="spin"></i>${steps.map(s => `<div>${esc(s)}</div>`).join('')}</div>`; };
  try {
    await loadData(progress);
    if ([cfg.mine, cfg.opp].some(x => needsOriginals(x, cfg.rules, cfg.rv))) await loadUnofficial(progress);
    const rm = resolveDeck(cfg.mine, cfg.rules, cfg.rv), ro = resolveDeck(cfg.opp, cfg.rules, cfg.rv);
    cfg = Object.assign({}, cfg, { mine: Object.assign({}, cfg.mine, { cards: rm.cards, hand: rm.hand, board: rm.board }), opp: Object.assign({}, cfg.opp, { cards: ro.cards, hand: ro.hand, board: ro.board }) });
    const miss = [...new Set([...rm.missing, ...ro.missing])];
    if (miss.length) toast(`Carte non ancora disponibili nel motore: ${miss.slice(0, 4).join(', ')}${miss.length > 4 ? '…' : ''}`);
    progress('Preparo gli effetti delle carte…');
    await prepareScripts([...cfg.mine.cards, ...cfg.opp.cards]);
    if (rep) {
      createDuel(cfg, null, { me: rep.setup.me, seed: rep.setup.seed.map(x => BigInt(x)), orders: rep.setup.orders });
      D.watch = { rep, q: rep.history.slice(), n: 0, total: rep.history.length };
      setTimeScale(watchSpeedSaved());
      replayBar();
      step();
      return;
    }
    const first = cfg.first === 'random' ? await rollDice(body, cfg.ai) : cfg.first;
    createDuel(cfg, first);
    if (cfg.ai === 'hard') simWorker();
    step();
  } catch (e) {
    console.error(e);
    body.innerHTML = `<div class="dload err"><b>Non sono riuscito ad avviare il duello.</b><div>${esc(e.message || e)}</div>
      <div>Controlla la connessione e riprova: la prima volta servono circa 10 MB.</div>
      <button class="btn primary" data-do="exit">Torna indietro</button></div>`;
  }
}

/* ============================================================
   REPLAY: le ultime 20 partite. Il motore è deterministico: basta salvare impostazione iniziale
   (deck mescolati e seme) e l'elenco delle scelte; per rivederla si rigiocano le stesse scelte.
   Un replay pesa pochi KB.
   ============================================================ */
const REPLAY_KEY = 'combolab.replays.v1', REPLAY_MAX = 20;
export function loadReplays() { try { return JSON.parse(localStorage.getItem(REPLAY_KEY)) || []; } catch { return []; } }
function storeReplays(list) {
  for (let n = list.length; n > 0; n--) {
    try { localStorage.setItem(REPLAY_KEY, JSON.stringify(list.slice(0, n))); return true; } catch {}   // spazio pieno: si tolgono i più vecchi
  }
  return false;
}
function saveReplay() {
  if (!D || D.sim || D.watch || D.savedReplay || D.history.length < 4) return;
  D.savedReplay = true;
  const c = D.cfg;
  const side = x => ({ name: x.name, cards: x.cards, hand: x.hand || [], board: x.board || null, versions: x.versions || null, sleeve: x.sleeve || null, holo: !!x.holo });
  const r = {
    v: 1, id: Date.now().toString(36), at: Date.now(), mine: c.mine.name || 'Tu', opp: c.opp.name || 'Avversario',
    result: !D.over ? 'stop' : D.over.winner === D.me ? 'won' : D.over.winner < 0 ? 'draw' : 'lost',
    turn: D.turn, lp: [D.lp[D.me], D.lp[1 - D.me]],
    cfg: { rules: c.rules, rv: c.rv, steps: c.steps, sandbox: c.sandbox, test: c.test, ai: c.ai, speed: c.speed, arena: c.arena, gfx: c.gfx, fieldArena: c.fieldArena, first: c.first, mine: side(c.mine), opp: side(c.opp) },
    setup: { me: D.setup.me, seed: D.setup.seed.map(String), orders: D.setup.orders },
    history: JSON.parse(JSON.stringify(D.history, (k, v) => typeof v === 'bigint' ? v.toString() : v))
  };
  storeReplays([r, ...loadReplays()].slice(0, REPLAY_MAX));
}
export function watchReplay(r) {
  const cfg = Object.assign({}, r.cfg, { ai: 'off' });
  r.cfg0 = r.cfg;
  return start(cfg, r);
}
const RP_SPEEDS = [0.5, 1, 1.5, 2];
const watchSpeedSaved = () => { const v = +(settings.replaySpeed || 1); return RP_SPEEDS.includes(v) ? v : 1; };
function watchSpeed(v) {
  if (!RP_SPEEDS.includes(v)) return;
  settings.replaySpeed = v; saveJSON(KEY_SETTINGS, settings);
  setTimeScale(v);
  replayBar();
}
/* in pausa: una mossa avanti */
function watchOne() {
  if (!D || !D.watch || D.over) return;
  if (!D.paused) { D.paused = true; pauseUI(); replayBar(); return; }
  D.watch.one = true;
  if (D.onResume) { const f = D.onResume; D.onResume = null; f(); }
}
function replayBar() {
  const v = view();
  if (!v || !D || !D.watch) return;
  let b = v.querySelector('.dreplay');
  if (!b) { b = document.createElement('div'); b.className = 'dreplay'; v.appendChild(b); }
  const W = D.watch, sp = watchSpeedSaved(), pct = W.total ? Math.round(W.n / W.total * 100) : 100;
  b.innerHTML = `<span class="rp-tag">🎬 Replay</span>
    <button class="rp-btn" data-do="pause" aria-label="${D.paused ? 'Riprendi' : 'Pausa'}">${D.paused ? '▶' : '⏸'}</button>
    <button class="rp-btn" data-do="rp-one" aria-label="Una mossa avanti" title="Una mossa avanti">⏭</button>
    <span class="rp-speeds">${RP_SPEEDS.map(x => `<button class="rp-sp${x === sp ? ' on' : ''}" data-do="rp-speed" data-s="${x}">${String(x).replace('.', ',')}x</button>`).join('')}</span>
    <span class="rp-n">T${D.turn} · ${W.n}/${W.total}</span>
    <span class="rp-pos"><i style="width:${pct}%"></i></span>`;
}
function watchEnd() {
  if (!D || !D.watch) return;
  const r = D.watch.rep, cut = r.result === 'stop';
  replayBar();
  openSheet(`<div class="dend"><b>Fine del replay</b>
    <span>${esc(r.mine)} contro ${esc(r.opp)} · ${cut ? 'partita interrotta a questo punto' : resultText(r)}</span></div>
    <div class="row-btns"><button class="btn" data-do="exit">Esci</button><button class="btn primary" data-do="rewatch">🎬 Rivedi da capo</button></div>`);
  document.querySelectorAll('#sheet [data-do]').forEach(b => { b.onclick = () => { dismissSheet(); barAction(b.dataset.do); }; });
}
const resultText = r => r.result === 'won' ? 'hai vinto' : r.result === 'lost' ? 'hai perso' : r.result === 'draw' ? 'pareggio' : 'interrotta';
/* elenco dei replay (dalla schermata Duella) */
export function openReplays() {
  const list = loadReplays();
  const when = t => new Date(t).toLocaleString('it-IT', { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
  openSheet(`<h2>🎬 Replay</h2><p class="muted small">Le ultime ${REPLAY_MAX} partite, anche quelle interrotte. Tocca per rivederla.</p>
    ${list.length ? `<div class="rp-list">${list.map((r, i) => `<button class="rp-item ${r.result}" data-i="${i}">
      <b>${esc(r.mine)} <small>contro</small> ${esc(r.opp)}</b>
      <span>${when(r.at)} · Turno ${r.turn} · ${resultText(r)} · LP ${r.lp[0]} – ${r.lp[1]}</span></button>`).join('')}</div>`
      : '<p class="muted">Ancora nessun replay: gioca un duello e comparirà qui.</p>'}`, { tall: true });
  document.querySelectorAll('#sheet .rp-item').forEach(b => { b.onclick = () => { closeSheet(); watchReplay(list[+b.dataset.i]); }; });
}

/* cfg: { mine: { name, cards: [codici] }, opp: { name, cards }, first: 'me' | 'opp' | 'random' } */
export function openDuel(cfg) { return start(Object.assign({ rv: RULES_V }, cfg)); }

/* prepara il simulatore per giocare senza rete: motore, database, effetti di tutte le carte dei deck
   (e di quelle che i loro effetti richiamano) e immagini; tutto resta nella memoria dell'app */
export async function prepareOffline(decks, progress) {
  await loadData(progress);
  if (decks.some(d => needsOriginals(d, d.rules, RULES_V))) await loadUnofficial(progress);
  const codes = [];
  for (const d of decks) {
    const r = resolveDeck(d, d.rules, RULES_V);
    codes.push(...r.cards);
  }
  const uniq = [...new Set(codes.map(Number))].filter(Boolean);
  progress(`Scarico gli effetti di ${uniq.length} carte…`);
  await prepareScripts(uniq);
  const missing = [...scripts].filter(([n, t]) => t == null && /^c\d+\.lua$/.test(n)).length;
  // immagini: piccola, grande e illustrazione (per vignette e sfondi)
  const urls = [];
  for (const c of uniq) urls.push(imgS(c), imgL(c), imgArt(c));
  let done = 0, failed = 0;
  const worker = async () => {
    while (urls.length) {
      const u = urls.pop();
      try { await fetch(u, { mode: 'no-cors' }); } catch { failed++; }
      if (++done % 30 === 0) progress(`Scarico le immagini… ${done}/${uniq.length * 3}`);
    }
  };
  await Promise.all(Array.from({ length: 6 }, worker));
  return { cards: uniq.length, failedImages: failed, missingScripts: missing };
}

// per i test automatici
export const _test = { setOpp: f => { oppHook = f; }, state: () => readState(), get D() { return D; }, get E() { return E; }, closeDuel, answer, step, render, info, bot, proxyAnswer, effectHighlight, fx: f => { D.fx.push(f); render(); } };
