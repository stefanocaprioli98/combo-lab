/* Prova del motore di duello (ocgcore di EDOPro compilato in WebAssembly).
   Due "bot" che giocano a caso: serve solo a verificare che regole e script girino sul dispositivo. */
import createCore, { OcgDuelMode, OcgProcessResult } from '../engine/index.js';

const RAW = 'https://raw.githubusercontent.com/ProjectIgnis';
const CDB_URL = `${RAW}/BabelCDB/master/cards.cdb`;
const SCRIPT_URL = `${RAW}/CardScripts/master/`;
const ROOT_SCRIPTS = ['archetype_setcode_constants.lua', 'card_counter_constants.lua', 'cards_specific_functions.lua', 'chain.lua',
  'constant.lua', 'debug_utility.lua', 'deprecated_functions.lua', 'proc_equip.lua', 'proc_fusion.lua', 'proc_fusion_spell.lua',
  'proc_gemini.lua', 'proc_link.lua', 'proc_maximum.lua', 'proc_normal.lua', 'proc_pendulum.lua', 'proc_persistent.lua',
  'proc_ritual.lua', 'proc_rush.lua', 'proc_skill.lua', 'proc_spirit.lua', 'proc_synchro.lua', 'proc_union.lua',
  'proc_workaround.lua', 'proc_xyz.lua', 'utility.lua'];
const MAX_TURNS = 6;

// deck di riserva se nell'app non ci sono deck Yu-Gi-Oh!
const SAMPLE = {
  name: 'Deck di prova (classico)',
  main: [46986414, 46986414, 89631139, 89631139, 70781052, 70781052, 91152256, 91152256, 6368038, 6368038,
    40640057, 40640057, 38982356, 38982356, 15025844, 15025844, 77585513, 77585513, 4031928, 4031928,
    83764718, 12580477, 5318639, 5318639, 53129443, 19613556, 66788016, 66788016, 44095762, 44095762,
    62279055, 62279055, 97077563, 97077563, 4206964, 4206964, 72302403, 72302403, 25652259, 25652259],
  extra: []
};

const $ = s => document.querySelector(s);
const stepsEl = $('#steps'), logEl = $('#log');
const report = [];
const ua = navigator.userAgent;

function step(text) {
  const li = document.createElement('li');
  li.className = 'run'; li.textContent = text;
  stepsEl.appendChild(li);
  const t0 = performance.now();
  return {
    ok(extra = '') { li.className = 'ok'; const ms = Math.round(performance.now() - t0); li.innerHTML = `${esc(text)} <small>${ms} ms ${esc(extra)}</small>`; report.push(`OK  ${text} (${ms} ms) ${extra}`); },
    err(e) { li.className = 'err'; li.innerHTML = `${esc(text)}<br><small>${esc(String(e && e.message || e))}</small>`; report.push(`ERR ${text}: ${e && e.stack || e}`); }
  };
}
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
function log(line) { report.push(line); logEl.hidden = false; logEl.textContent += line + '\n'; }

/* ---------- deck dell'app (stessa origine: legge i dati salvati da Duelist Lab) ---------- */
function appDecks() {
  try {
    const d = JSON.parse(localStorage.getItem('combolab.data.v1') || '{}');
    return (d.decks || []).filter(x => x.game !== 'mtg').map(x => {
      const ids = s => (x[s] || []).flatMap(e => Array(e.qty || 1).fill(+e.card.id)).filter(Boolean);
      return { name: x.name, main: ids('main'), extra: ids('extra') };
    }).filter(x => x.main.length);
  } catch { return []; }
}
const decks = [...appDecks(), SAMPLE];
for (const sel of ['#deckA', '#deckB']) $(sel).innerHTML = decks.map((d, i) => `<option value="${i}">${esc(d.name)} (${d.main.length}+${d.extra.length})</option>`).join('');
if (decks.length > 2) $('#deckB').value = '1';

/* ---------- caricamento ---------- */
let SQL, db, getCardStmt, names = new Map();
const scripts = new Map();
const missingScripts = new Set();

async function fetchText(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(r.status + ' ' + url);
  return r.text();
}
async function loadScripts(namesList) {
  const todo = namesList.filter(n => !scripts.has(n));
  let i = 0;
  const worker = async () => {
    while (i < todo.length) {
      const n = todo[i++];
      const path = /^c\d+\.lua$/.test(n) ? 'official/' + n : n;
      try { scripts.set(n, await fetchText(SCRIPT_URL + path)); } catch { scripts.set(n, null); }
    }
  };
  await Promise.all(Array.from({ length: 8 }, worker));
}

function readCard(code) {
  getCardStmt.bind([code]);
  let card = null;
  if (getCardStmt.step()) {
    const r = getCardStmt.getAsObject();
    const isLink = (r.type & 0x4000000) !== 0;
    card = {
      code: r.id, alias: r.alias, setcodes: [r.s0, r.s1, r.s2, r.s3].filter(Boolean),
      type: r.type, level: r.level & 0xff, attribute: r.attribute, race: BigInt(r.race),
      attack: r.atk, defense: isLink ? 0 : r.def, lscale: (r.level >>> 24) & 0xff, rscale: (r.level >>> 16) & 0xff,
      link_marker: isLink ? r.def : 0
    };
    names.set(code, r.name);
  }
  getCardStmt.reset();
  return card;
}
const nm = code => names.get(code) || `#${code}`;
const isExtraType = t => (t & (0x40 | 0x2000 | 0x800000 | 0x4000000)) !== 0;

/* ---------- bot che risponde a caso (ma in modo valido) ---------- */
const rnd = n => Math.floor(Math.random() * n);
let actionsThisTurn = 0, attacksThisTurn = 0;

function freePlaces(msg) {
  const out = [];
  for (let i = 0; i < 32 && out.length < msg.count; i++) {
    if (msg.field_mask & (1 << i)) continue;
    const self = i < 16, k = i % 16;
    if (k > 12) continue;
    out.push({ player: self ? msg.player : 1 - msg.player, location: k < 8 ? 4 : 8, sequence: k < 8 ? k : k - 8 });
  }
  return out;
}

function respond(msg) {
  switch (msg.type) {
    case 11: { // SELECT_IDLECMD
      actionsThisTurn++;
      if (actionsThisTurn < 12) {
        if (msg.summons.length) return { type: 1, action: 0, index: 0 };
        if (msg.special_summons.length && Math.random() < 0.7) return { type: 1, action: 1, index: rnd(msg.special_summons.length) };
        if (msg.activates.length && Math.random() < 0.5) return { type: 1, action: 5, index: rnd(msg.activates.length) };
        if (msg.spell_sets.length && Math.random() < 0.4) return { type: 1, action: 4, index: rnd(msg.spell_sets.length) };
        if (msg.monster_sets.length && Math.random() < 0.3) return { type: 1, action: 3, index: 0 };
      }
      return { type: 1, action: msg.to_bp ? 6 : 7, index: null };
    }
    case 10: // SELECT_BATTLECMD
      attacksThisTurn++;
      if (msg.attacks.length && attacksThisTurn < 8) return { type: 0, action: 1, index: rnd(msg.attacks.length) };
      return { type: 0, action: msg.to_m2 ? 2 : 3, index: null };
    case 12: return { type: 2, yes: true };
    case 13: return { type: 3, yes: true };
    case 14: return { type: 4, index: 0 };
    case 15: { // SELECT_CARD
      const k = Math.max(msg.min, 1);
      return { type: 5, indicies: Array.from({ length: Math.min(k, msg.selects.length) }, (_, i) => i) };
    }
    case 16: // SELECT_CHAIN
      if (msg.forced) return { type: 8, index: 0 };
      return { type: 8, index: msg.selects.length && Math.random() < 0.3 ? rnd(msg.selects.length) : null };
    case 18: return { type: 10, places: freePlaces(msg) };
    case 24: return { type: 9, places: freePlaces(msg) };
    case 19: { // SELECT_POSITION: la prima posizione permessa
      for (const p of [1, 4, 2, 8]) if (msg.positions & p) return { type: 11, position: p };
      return { type: 11, position: 1 };
    }
    case 20: return { type: 12, indicies: Array.from({ length: msg.min }, (_, i) => i) };
    case 22: { // SELECT_COUNTER
      let left = msg.count;
      return { type: 13, counters: msg.cards.map(c => { const n = Math.min(c.count, left); left -= n; return n; }) };
    }
    case 23: { // SELECT_SUM: somma greedy
      const val = c => c.amount & 0xffff;
      let sum = msg.selects_must.reduce((a, c) => a + val(c), 0);
      const pick = [];
      for (let i = 0; i < msg.selects.length && sum < msg.amount; i++) { pick.push(i); sum += val(msg.selects[i]); }
      return { type: 14, indicies: pick };
    }
    case 25: case 21: return { type: 15, order: null };
    case 26: // SELECT_UNSELECT_CARD
      if (msg.can_finish && msg.unselect_cards.length >= msg.min) return { type: 7, index: null };
      return { type: 7, index: msg.select_cards.length ? 0 : null };
    case 140: { // ANNOUNCE_RACE
      const out = []; for (let b = 0n; b < 64n && out.length < msg.count; b++) if (BigInt(msg.available) & (1n << b)) out.push(1n << b);
      return { type: 16, races: out };
    }
    case 141: {
      const out = []; for (let b = 0; b < 8 && out.length < msg.count; b++) if (msg.available & (1 << b)) out.push(1 << b);
      return { type: 17, attributes: out };
    }
    case 142: return { type: 18, card: 46986414 };
    case 143: return { type: 19, value: 0 };
    case 132: return { type: 20, value: 1 + rnd(3) };
  }
  return null;
}

function describe(msg) {
  switch (msg.type) {
    case 40: actionsThisTurn = 0; attacksThisTurn = 0; return `— Turno: giocatore ${msg.player + 1} —`;
    case 90: return `G${msg.player + 1} pesca ${msg.drawn.length} carta/e`;
    case 60: return `G${msg.controller + 1} Evocazione Normale: ${nm(msg.code)}`;
    case 62: return `G${msg.controller + 1} Evocazione Speciale: ${nm(msg.code)}`;
    case 54: return `Carta posizionata coperta`;
    case 70: return `  Catena ${msg.chain_size}: ${nm(msg.code)} (G${msg.controller + 1})`;
    case 110: return `  Attacco${msg.target ? ' a un mostro' : ' diretto'}`;
    case 91: return `  G${msg.player + 1} subisce ${msg.amount} danni`;
    case 5: return `FINE: vince il giocatore ${msg.player + 1}`;
  }
  return null;
}

/* ---------- prova ---------- */
$('#go').onclick = async () => {
  $('#go').disabled = true;
  stepsEl.innerHTML = ''; logEl.textContent = ''; report.length = 0;
  report.push('Dispositivo: ' + ua);
  const deckA = decks[+$('#deckA').value], deckB = decks[+$('#deckB').value];
  let good = false;
  try {
    let s = step('Supporto WebAssembly e BigInt');
    if (typeof WebAssembly !== 'object' || typeof BigInt !== 'function') throw s.err('non supportato'), new Error('stop');
    s.ok();

    s = step('Carico il motore delle regole (1 MB)');
    let core;
    try { core = await createCore({ sync: true }); s.ok(); } catch (e) { s.err(e); throw e; }

    s = step('Scarico il database delle carte (8 MB)');
    try {
      SQL = await initSqlJs({ locateFile: f => `https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/${f}` });
      const buf = await (await fetch(CDB_URL)).arrayBuffer();
      db = new SQL.Database(new Uint8Array(buf));
      getCardStmt = db.prepare(`SELECT d.id, d.alias, d.type, d.atk, d.def, d.level, d.race, d.attribute,
        d.setcode & 65535 AS s0, (d.setcode >> 16) & 65535 AS s1, (d.setcode >> 32) & 65535 AS s2, (d.setcode >> 48) & 65535 AS s3,
        t.name FROM datas d JOIN texts t ON t.id = d.id WHERE d.id = ?`);
      const n = db.exec('SELECT COUNT(*) FROM datas')[0].values[0][0];
      s.ok(`(${n} carte)`);
    } catch (e) { s.err(e); throw e; }

    s = step('Scarico gli script delle regole e delle carte dei deck');
    try {
      const ids = [...new Set([...deckA.main, ...deckA.extra, ...deckB.main, ...deckB.extra])];
      const codes = new Set();
      for (const id of ids) { const c = readCard(id); if (c) { codes.add(c.code); if (c.alias) codes.add(c.alias); } }
      await loadScripts([...ROOT_SCRIPTS, ...[...codes].map(c => `c${c}.lua`)]);
      const miss = [...codes].filter(c => !scripts.get(`c${c}.lua`));
      s.ok(`(${scripts.size} file${miss.length ? `, ${miss.length} carte senza script: normali o non trovate` : ''})`);
    } catch (e) { s.err(e); throw e; }

    s = step('Creo il duello e mischio i deck');
    let duel;
    try {
      const r64 = () => BigInt.asUintN(64, BigInt(Math.floor(Math.random() * 2 ** 32)) << 32n | BigInt(Math.floor(Math.random() * 2 ** 32))) || 1n;
      duel = core.createDuel({
        flags: OcgDuelMode.MODE_MR5,
        seed: [r64(), r64(), r64(), r64()],
        team1: { drawCountPerTurn: 1, startingDrawCount: 5, startingLP: 8000 },
        team2: { drawCountPerTurn: 1, startingDrawCount: 5, startingLP: 8000 },
        cardReader: code => readCard(code),
        scriptReader: name => {
          const key = name.replace(/^.*[\\/]/, '');
          const v = scripts.get(key);
          if (v == null) missingScripts.add(key);
          return v ?? null;
        },
        errorHandler: (type, text) => { if (!/^.*script.*not found/i.test(text)) log(`[motore] ${text}`); }
      });
      if (!duel) throw new Error('createDuel ha restituito null');
      core.loadScript(duel, 'constant.lua', scripts.get('constant.lua'));
      core.loadScript(duel, 'utility.lua', scripts.get('utility.lua'));
      const add = (team, list, loc) => {
        const arr = [...list];
        for (let i = arr.length - 1; i > 0; i--) { const j = rnd(i + 1); [arr[i], arr[j]] = [arr[j], arr[i]]; }
        for (const code of arr) core.duelNewCard(duel, { team, duelist: 0, code, controller: team, location: loc, sequence: 0, position: 8 });
      };
      for (const [team, d] of [[0, deckA], [1, deckB]]) {
        const main = d.main.filter(id => { const c = readCard(id); return c && !isExtraType(c.type); });
        const extra = [...d.extra, ...d.main.filter(id => { const c = readCard(id); return c && isExtraType(c.type); })];
        add(team, main, 1); add(team, extra, 64);
      }
      core.startDuel(duel);
      s.ok();
    } catch (e) { s.err(e); throw e; }

    s = step(`Duello automatico (fino a ${MAX_TURNS} turni)`);
    try {
      let turns = 0, msgs = 0, choices = 0, retries = 0, ended = false, pending = null, lastReq = null;
      const SELECTS = new Set([10, 11, 12, 13, 14, 15, 16, 18, 19, 20, 21, 22, 23, 24, 25, 26, 132, 140, 141, 142, 143]);
      const t0 = performance.now();
      while (!ended) {
        const status = core.duelProcess(duel);
        for (const m of core.duelGetMessage(duel)) {
          msgs++;
          if (m.type === 40) turns++;
          if (m.type === 5) ended = true;
          if (m.type === 1) { retries++; log('  (risposta non valida, riprovo)'); }
          const line = describe(m);
          if (line) log(line);
          if (SELECTS.has(m.type)) pending = m;
          else if (m.type === 1 && lastReq) pending = lastReq;
        }
        if (turns > MAX_TURNS || retries > 20 || msgs > 50000) break;
        if (status === OcgProcessResult.END) break;
        if (status === OcgProcessResult.WAITING) {
          const resp = pending && respond(pending);
          if (!resp) throw new Error('richiesta non gestita: tipo ' + (pending && pending.type));
          core.duelSetResponse(duel, resp);
          choices++;
          lastReq = pending; pending = null;
        }
        if ((msgs & 255) === 0) await new Promise(r => setTimeout(r));
      }
      const ms = Math.round(performance.now() - t0);
      const realMissing = [...missingScripts].filter(n => { const m = n.match(/^c(\d+)\.lua$/); if (!m || m[1] === '0') return false; const c = readCard(+m[1]); return c && !(c.type & 0x10); });
      if (realMissing.length) log(`Script mancanti: ${realMissing.slice(0, 20).join(', ')}`);
      s.ok(`(${turns} turni, ${msgs} messaggi, ${choices} scelte, ${ms} ms)`);
      good = retries <= 20;
      core.destroyDuel && core.destroyDuel(duel);
    } catch (e) { s.err(e); throw e; }
  } catch (e) { console.error(e); }

  const v = $('#verdict');
  v.className = good ? 'ok' : 'err';
  v.textContent = good ? '✓ Il motore funziona su questo dispositivo!' : '✗ Qualcosa non ha funzionato: copia il risultato e mandamelo.';
  report.unshift(good ? 'ESITO: OK' : 'ESITO: ERRORE');
  console.log('TEST ' + report.join('\nTEST '));
  $('#copy').hidden = false;
  $('#go').disabled = false;
};

$('#copy').onclick = async () => {
  const text = report.join('\n');
  try { await navigator.clipboard.writeText(text); $('#copy').textContent = 'Copiato ✓'; }
  catch { logEl.hidden = false; logEl.textContent = text; }
};
if (new URLSearchParams(location.search).has('auto')) $('#go').click();
