'use strict';

/* =========================================================
   Duelist Lab — schemi a blocchi per combo Yu-Gi-Oh!
   Dati carte: YGOPRODeck API (https://ygoprodeck.com/api-guide/)
   ========================================================= */

const API = 'https://db.ygoprodeck.com/api/v7/cardinfo.php';
const KEY_DATA = 'combolab.data.v1';
const KEY_SETTINGS = 'combolab.settings.v1';
const NODE_W = 132, NODE_H = 158;
const GAP_X = 44, GAP_Y = 96;

const ACTIONS = [
  'Normal Summon', 'Special Summon', 'Attiva effetto', 'Cerca dal Deck', 'Aggiungi alla mano',
  'Manda al Cimitero', 'Scarta', 'Bandisci', 'Tributa', 'Usa come materiale',
  'Fusion Summon', 'Synchro Summon', 'Xyz Summon', 'Link Summon', 'Ritual Summon', 'Pendulum Summon',
  'Evoca dal Cimitero', 'Recupera dal Cimitero', 'Equipaggia', 'Piazza sul terreno'
];

const FRAME_COLORS = {
  normal: '#d9b45b', effect: '#d8763a', ritual: '#5b82d6', fusion: '#9a62c4',
  synchro: '#e9e9ef', xyz: '#55556a', link: '#2f7bd0', spell: '#1fa58f',
  trap: '#c2408a', token: '#9aa0a6', skill: '#3aa0c8'
};

const ICONS = {
  plus: '<path d="M12 5v14M5 12h14"/>',
  volume: '<path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16.5 8.5a5 5 0 010 7M19 6a8.5 8.5 0 010 12"/>',
  back: '<path d="M15 18l-6-6 6-6"/>',
  more: '<circle cx="5" cy="12" r="1.7" fill="currentColor"/><circle cx="12" cy="12" r="1.7" fill="currentColor"/><circle cx="19" cy="12" r="1.7" fill="currentColor"/>',
  gear: '<path d="M4 6h9M17 6h3M4 12h3M11 12h9M4 18h11M19 18h1"/><circle cx="15" cy="6" r="2"/><circle cx="9" cy="12" r="2"/><circle cx="17" cy="18" r="2"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M20 20l-3.5-3.5"/>',
  filter: '<path d="M4 5h16l-6.5 7.5V19l-3 1.5v-8L4 5z"/>',
  next: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  info: '<circle cx="12" cy="12" r="9"/><path d="M12 11v6M12 7.5v.01"/>',
  trash: '<path d="M4 7h16M9 7V4h6v3M6 7l1 13h10l1-13"/>',
  layout: '<rect x="9" y="3" width="6" height="5" rx="1"/><rect x="3" y="16" width="6" height="5" rx="1"/><rect x="15" y="16" width="6" height="5" rx="1"/><path d="M12 8v4M6 16v-4h12v4"/>',
  fit: '<path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/>',
  download: '<path d="M12 4v11M7 10l5 5 5-5M5 20h14"/>',
  upload: '<path d="M12 16V5M7 10l5-5 5 5M5 20h14"/>',
  swap: '<path d="M4 8h14l-3-3M20 16H6l3 3"/>',
  copy: '<rect x="8" y="8" width="12" height="12" rx="2"/><path d="M16 8V5a1 1 0 0 0-1-1H5a1 1 0 0 0-1 1v10a1 1 0 0 0 1 1h3"/>',
  edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/>',
  replace: '<path d="M4 12a8 8 0 0 1 14-5.3M20 12a8 8 0 0 1-14 5.3"/><path d="M18 3v4h-4M6 21v-4h4"/>',
  close: '<path d="M6 6l12 12M18 6L6 18"/>',
  cloud: '<path d="M7 18h10a4 4 0 0 0 .6-7.96A6 6 0 0 0 6.1 9.5 4.25 4.25 0 0 0 7 18z"/>',
  check: '<path d="M5 12.5l4.5 4.5L19 7"/>',
  hand: '<rect x="3" y="6" width="10" height="14" rx="1.5"/><path d="M9.5 4.2l8.8 2.4a1.5 1.5 0 0 1 1 1.8L16.6 19"/>',
  play: '<path d="M7 5l12 7-12 7z"/>',
  prev: '<path d="M19 12H5M11 6l-6 6 6 6"/>',
  board: '<rect x="3" y="4" width="18" height="16" rx="2"/><path d="M3 12h18M9 4v16M15 4v16"/>'
};

const ZONES = [
  ['monsters', 'Mostri sul terreno'], ['spells', 'Magie/Trappole sul terreno'],
  ['hand', 'Mano'], ['gy', 'Cimitero'], ['banished', 'Bandite']
];
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ''}</svg>`;

/* ---------- Utility ---------- */
const $ = (s, el = document) => el.querySelector(s);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const norm = s => String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
/* parole di una ricerca, senza accenti né punteggiatura: "Blue eyes" -> ["blue", "eyes"] */
const words = q => norm(q).split(/[^a-z0-9]+/).filter(Boolean);
/* vero se il nome contiene tutte le parole cercate, ignorando trattini, spazi e simboli */
const nameMatches = (name, ws) => { const n = norm(name).replace(/[^a-z0-9]/g, ''); return ws.every(w => n.includes(w)); };
const clone = o => JSON.parse(JSON.stringify(o));
const isTouch = () => window.matchMedia('(pointer: coarse)').matches;
const frameColor = f => FRAME_COLORS[String(f || '').split('_')[0]] || '#5d6475';

function loadJSON(k, def) {
  try { const v = localStorage.getItem(k); return v ? JSON.parse(v) : def; } catch { return def; }
}
function saveJSON(k, v) {
  try {
    localStorage.setItem(k, JSON.stringify(v));
    if (k === KEY_DATA) { scheduleSync(); if (cloudUser) dirtyPending = true; renderSaveInd(); }
    return true;
  }
  catch { toast('Impossibile salvare: memoria piena?'); return false; }
}

let data = loadJSON(KEY_DATA, { combos: [] });
if (!data || !Array.isArray(data.combos)) data = { combos: [] };
if (!Array.isArray(data.decks)) data.decks = [];
const saveData = () => saveJSON(KEY_DATA, data);
let settings = Object.assign({ lang: 'en' }, loadJSON(KEY_SETTINGS, {}));
// da questa versione le carte sono in inglese (testo originale TCG); l'italiano resta selezionabile
if (settings.langV !== 2) { settings.lang = 'en'; settings.langV = 2; saveJSON(KEY_SETTINGS, settings); }

function persist() {
  if (current) current.updated = Date.now();
  saveJSON(KEY_DATA, data);
}

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2400);
}

/* ---------- Bottom sheet ---------- */
let sheetOnClose = null, sheetCloseT = null;
function openSheet(html, opts = {}) {
  const s = $('#sheet'), b = $('#backdrop');
  clearTimeout(sheetCloseT);   // un foglio che si sta chiudendo non deve nascondere quello nuovo
  s.className = 'sheet' + (opts.tall ? ' tall' : '');
  s.innerHTML = `<div class="sheet-head"><div class="grab"></div><button class="sheet-x" aria-label="Chiudi">${icon('close')}</button></div>
    <div class="sheet-body">${html}</div>`;
  s.hidden = false; b.hidden = false;
  sheetOnClose = opts.onClose || null;
  requestAnimationFrame(() => requestAnimationFrame(() => { s.classList.add('open'); b.classList.add('open'); }));
  return s;
}
function closeSheet() {
  const s = $('#sheet'), b = $('#backdrop');
  if (s.hidden) return;
  if (typeof applyTheme === 'function') setTimeout(applyTheme, 0);
  s.classList.remove('open'); b.classList.remove('open');
  const cb = sheetOnClose; sheetOnClose = null;
  clearTimeout(sheetCloseT);
  sheetCloseT = setTimeout(() => {
    if (!s.classList.contains('open')) { s.hidden = true; b.hidden = true; s.innerHTML = ''; }
  }, 230);
  if (cb) cb();
}
/* chiude il foglio senza eseguire la callback onClose */
function dismissSheet() { sheetOnClose = null; closeSheet(); }

function askText(title, value, okLabel = 'OK') {
  return new Promise(resolve => {
    openSheet(`<h2>${esc(title)}</h2>
      <input id="askInput" class="field" value="${esc(value)}" autocomplete="off">
      <div class="row-btns"><button class="btn" id="askCancel">Annulla</button><button class="btn primary" id="askOk">${esc(okLabel)}</button></div>`,
      { onClose: () => resolve(null) });
    const i = $('#askInput');
    setTimeout(() => { i.focus(); i.select(); }, 260);
    const ok = () => { const v = i.value.trim(); dismissSheet(); resolve(v || null); };
    $('#askOk').onclick = ok;
    i.addEventListener('keydown', e => { if (e.key === 'Enter') ok(); });
    $('#askCancel').onclick = () => closeSheet();
  });
}

/* ---------- Database carte (YGOPRODeck) ---------- */
function normCard(c) {
  const im = (c.card_images && c.card_images[0]) || {};
  return {
    id: c.id, name: c.name, altName: '',
    type: c.humanReadableCardType || c.type || '', frame: c.frameType || '',
    desc: c.desc || '', atk: c.atk, def: c.def, level: c.level, linkval: c.linkval,
    attribute: c.attribute || '', race: c.race || '',
    img: im.image_url || '', small: im.image_url_small || '', crop: im.image_url_cropped || ''
  };
}

/* ---------- filtri della ricerca (tipo di carta, attributo, livello, ATK/DEF…) ---------- */
const MON_TYPES = {
  normal: 'Normal Monster,Normal Tuner Monster',
  effect: 'Effect Monster,Flip Effect Monster,Tuner Monster,Spirit Monster,Union Effect Monster,Gemini Monster,Toon Monster',
  ritual: 'Ritual Monster,Ritual Effect Monster,Pendulum Effect Ritual Monster',
  fusion: 'Fusion Monster,Pendulum Effect Fusion Monster',
  synchro: 'Synchro Monster,Synchro Tuner Monster,Synchro Pendulum Effect Monster',
  xyz: 'XYZ Monster,XYZ Pendulum Effect Monster',
  link: 'Link Monster',
  pendulum: 'Pendulum Effect Monster,Pendulum Normal Monster,Pendulum Tuner Effect Monster,Pendulum Effect Fusion Monster,Synchro Pendulum Effect Monster,XYZ Pendulum Effect Monster,Pendulum Effect Ritual Monster,Pendulum Flip Effect Monster'
};
const ALL_MON = [...new Set(Object.values(MON_TYPES).join(',').split(','))].join(',');
const MON_TYPE_IT = [['normal', 'Normale'], ['effect', 'Effetto'], ['ritual', 'Rituale'], ['fusion', 'Fusione'], ['synchro', 'Synchro'], ['xyz', 'Xyz'], ['link', 'Link'], ['pendulum', 'Pendulum']];
const ATTR_IT = [['DARK', 'OSCURITÀ'], ['LIGHT', 'LUCE'], ['EARTH', 'TERRA'], ['WATER', 'ACQUA'], ['FIRE', 'FUOCO'], ['WIND', 'VENTO'], ['DIVINE', 'DIVINO']];
const RACE_IT = [['Aqua', 'Acqua'], ['Beast', 'Bestia'], ['Beast-Warrior', 'Bestia-Guerriero'], ['Cyberse', 'Cyberso'], ['Dinosaur', 'Dinosauro'],
  ['Divine-Beast', 'Divinità-Bestia'], ['Dragon', 'Drago'], ['Fairy', 'Fata'], ['Fiend', 'Demone'], ['Fish', 'Pesce'], ['Illusion', 'Illusione'],
  ['Insect', 'Insetto'], ['Machine', 'Macchina'], ['Plant', 'Pianta'], ['Psychic', 'Psichico'], ['Pyro', 'Pyro'], ['Reptile', 'Rettile'],
  ['Rock', 'Roccia'], ['Sea Serpent', 'Serpente Marino'], ['Spellcaster', 'Incantatore'], ['Thunder', 'Tuono'], ['Warrior', 'Guerriero'],
  ['Winged Beast', 'Bestia Alata'], ['Wyrm', 'Wyrm'], ['Zombie', 'Zombie']];
const SPELL_IT = [['Normal', 'Normale'], ['Quick-Play', 'Rapida'], ['Continuous', 'Continua'], ['Equip', 'Equipaggiamento'], ['Field', 'Terreno'], ['Ritual', 'Rituale']];
const TRAP_IT = [['Normal', 'Normale'], ['Continuous', 'Continua'], ['Counter', 'Contro-Trappola']];
const filtersActive = f => !!(f && (f.cat || f.attr || f.race || f.level || f.atk || f.def || f.mtype || f.stype));
function filterParams(f) {
  if (!filtersActive(f)) return '';
  const P = [];
  const add = (k, v) => P.push(`${k}=${encodeURIComponent(v)}`);
  if (f.cat === 'spell' || f.cat === 'trap') {
    add('type', f.cat === 'spell' ? 'Spell Card' : 'Trap Card');
    if (f.stype) add('race', f.stype);
  } else {
    add('type', f.mtype ? MON_TYPES[f.mtype] : ALL_MON);
    if (f.attr) add('attribute', f.attr);
    if (f.race) add('race', f.race);
    if (f.level) add(f.mtype === 'link' ? 'link' : 'level', f.level);
    if (f.atk) add('atk', 'gte' + f.atk);
    if (f.def && f.mtype !== 'link') add('def', 'gte' + f.def);
  }
  return '&' + P.join('&');
}

async function fetchCards(q, lang, fmt, filters, offset = 0) {
  // spazi e simboli diventano un jolly (%): "blue eyes" trova "Blue-Eyes", "ash blossom joyous" trova "Ash Blossom & Joyous"
  const pattern = q.trim().split(/[\s\-_'’.,:;&!?"()\/]+/).filter(Boolean).join('%');
  let url = `${API}?${pattern ? `fname=${encodeURIComponent(pattern)}&` : ''}num=${SEARCH_PAGE}&offset=${offset}${filterParams(filters)}`;
  if (!pattern) url += '&sort=name';
  if (fmt === 'edison') url += '&format=edison';
  if (lang !== 'en') url += `&language=${lang}`;
  const r = await fetch(url);
  const j = await r.json().catch(() => ({}));
  return Array.isArray(j.data) ? j.data : [];
}

/* Cerca sia nella lingua scelta sia in inglese e unisce i risultati per id.
   Solo filtri (senza nome): una ricerca in inglese, poi nomi ed effetti tradotti nella lingua scelta */
const SEARCH_PAGE = 60;
async function searchCards(q, fmt, filters, offset = 0) {
  const pref = settings.lang;
  const langs = !q.trim() ? ['en'] : pref === 'en' ? ['en', 'it'] : [pref, 'en'];
  const res = await Promise.allSettled(langs.map(l => fetchCards(q, l, fmt, filters, offset)));
  if (res.every(r => r.status === 'rejected')) throw new Error('offline');
  const map = new Map();
  res.forEach((r, i) => {
    if (r.status !== 'fulfilled') return;
    for (const raw of r.value) {
      const c = normCard(raw);
      let m = map.get(c.id);
      if (!m) { m = { ...c, names: {} }; map.set(c.id, m); }
      m.names[langs[i]] = c.name;
      if (i === 0) { m.desc = c.desc; m.type = c.type; }
    }
  });
  // carte trovate solo con il nome nell'altra lingua: scarico nome ed effetto nella lingua scelta
  const missing = [...map.values()].filter(m => !m.names[pref]).map(m => m.id);
  if (missing.length) {
    try {
      const tr = await fetchLang(missing.slice(0, 120), pref);
      for (const id of missing) {
        const t = tr.get(id), m = map.get(id);
        if (t && m) { m.names[pref] = t.name; m.desc = t.desc; m.type = t.type; }
      }
    } catch { /* resta il testo disponibile */ }
  }
  return [...map.values()].map(m => {
    const name = m.names[pref] || m.names.en || m.name;
    const altName = Object.values(m.names).find(n => n !== name) || '';
    const out = { ...m, name, altName, lang: m.names[pref] ? pref : 'en' };
    if (fmt === 'edison') out.edison = true;
    delete out.names;
    return out;
  });
}

/* dati delle carte per id in UNA lingua precisa (senza ripiego) */
async function fetchLang(ids, lang) {
  const map = new Map();
  for (let i = 0; i < ids.length; i += 50) {
    let url = `${API}?id=${ids.slice(i, i + 50).join(',')}`;
    if (lang !== 'en') url += `&language=${lang}`;
    const r = await fetch(url);
    const j = await r.json().catch(() => ({}));
    for (const raw of (j.data || [])) {
      const c = normCard(raw);
      c.lang = lang;
      map.set(raw.id, c);
      for (const im of raw.card_images || []) map.set(im.id, c);
    }
  }
  return map;
}

/* porta nome ed effetto delle carte già salvate nella lingua scelta (dove la traduzione esiste).
   Le carte senza traduzione vengono ricontrollate ogni 7 giorni. */
let refreshingTexts = false;
async function refreshCardTexts() {
  // con l'account: solo dopo aver ricevuto i dati aggiornati dagli altri dispositivi
  if (refreshingTexts || !navigator.onLine || (syncMeta.uid && !cloudReady)) return;
  refreshingTexts = true;
  try {
    const lang = settings.lang;
    const groups = new Map();
    const add = (card, owner) => {
      if (!card || card.id == null || card.lang === lang || card.game === 'mtg') return;
      if (card.lang === lang + ':none' && Date.now() - (card.langChecked || 0) < 7 * 864e5) return;
      if (!groups.has(card.id)) groups.set(card.id, []);
      groups.get(card.id).push({ card, owner });
    };
    for (const c of data.combos) {
      c.nodes.forEach(n => add(n.card, c));
      if (c.board) ZONES.forEach(([z]) => (c.board[z] || []).forEach(it => add(it.card, c)));
    }
    for (const d of data.decks) DECK_SECTIONS.forEach(([s]) => (d[s] || []).forEach(e => add(e.card, d)));
    if (!groups.size) return;
    const tr = await fetchLang([...groups.keys()], lang);
    const touched = new Set();
    for (const [id, list] of groups) {
      const t = tr.get(id);
      for (const { card, owner } of list) {
        if (t) {
          if (card.name !== t.name) card.altName = card.name;   // il vecchio nome resta come secondario
          if (card.altName === t.name) card.altName = '';
          card.name = t.name; card.desc = t.desc; card.type = t.type; card.lang = lang;
          delete card.langChecked;
        } else {
          card.lang = lang + ':none';
          card.langChecked = Date.now();
        }
        touched.add(owner);
      }
    }
    const now = Date.now();
    touched.forEach(o => { o.updated = now; });
    saveData();
    if (current) renderGraph();
    if (currentDeck) renderDeck();
    if (!$('#home').hidden) renderHome();
  } catch { /* offline o errore: riprova al prossimo avvio */ }
  finally { refreshingTexts = false; }
}

/* salva le immagini nella cache (service worker) per l'uso offline */
function precache(card) {
  [card.crop, card.img, card.small].forEach(u => { if (u) fetch(u, { mode: 'no-cors' }).catch(() => {}); });
}

/* opts: deck (mostra prima le carte di quel deck; default = deck della combo aperta),
         keepOpen (resta aperto dopo la scelta), badge(card) -> numero copie, hint */
let searchFilters = {};   // restano durante la sessione, così si possono aggiungere più carte con gli stessi filtri
function openSearch(title, onPick, opts = {}) {
  const deck = 'deck' in opts ? opts.deck : (current ? deckById(current.deckId) : null);
  const deckCards = deck ? uniqueDeckCards(deck) : [];
  const ygo = !opts.searchFn;          // i filtri valgono per Yu-Gi-Oh! (non per Magic)
  const HINT_DB = ygo ? 'Scrivi almeno 3 lettere del nome (IT o EN), oppure usa i filtri.' : 'Scrivi almeno 3 lettere del nome, in italiano o in inglese.';
  const F = searchFilters;
  openSheet(`<h2>${esc(title)}</h2>
    <label class="searchbox">${icon('search')}<input id="cardQ" type="search" placeholder="Nome carta (IT o EN)" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search"></label>
    ${ygo ? '<div class="sf-bar"><button class="sf-toggle" id="sfToggle"></button><button class="sf-reset" id="sfReset">Azzera</button></div><div class="sf-panel" id="sfPanel" hidden></div>' : ''}
    ${opts.hint ? `<p class="muted small" style="margin:8px 0 0">${esc(opts.hint)}</p>` : ''}
    <div id="cardResults" class="results"></div>`, { tall: true });
  const q = $('#cardQ'), out = $('#cardResults');
  let timer, token = 0, local = [], remote = [], status = '', shown = [], more = false, offset = 0;
  const sel = (key, label, list) => `<label class="sf-field"><span>${label}</span><select data-f="${key}"><option value="">Tutti</option>${list.map(([v, l]) => `<option value="${esc(v)}"${String(F[key] || '') === String(v) ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select></label>`;
  const drawFilters = () => {
    if (!ygo) return;
    const n = ['cat', 'mtype', 'attr', 'race', 'level', 'atk', 'def', 'stype'].filter(k => F[k]).length;
    $('#sfToggle').innerHTML = `${icon('filter')}<span>Filtri</span>${n ? `<b>${n}</b>` : ''}`;
    $('#sfReset').hidden = !n;
    const mon = F.cat === 'monster';
    const lv = F.mtype === 'link' ? [1, 2, 3, 4, 5, 6] : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];
    $('#sfPanel').innerHTML = `<div class="seg sf-cat">${[['', 'Tutte'], ['monster', 'Mostri'], ['spell', 'Magie'], ['trap', 'Trappole']].map(([v, l]) => `<button data-cat="${v}"${(F.cat || '') === v ? ' class="on"' : ''}>${l}</button>`).join('')}</div>
      ${mon ? `<div class="sf-grid">
        ${sel('mtype', 'Tipo di mostro', MON_TYPE_IT)}
        ${sel('attr', 'Attributo', ATTR_IT)}
        ${sel('race', 'Tipo', RACE_IT)}
        ${sel('level', F.mtype === 'link' ? 'Valore Link' : F.mtype === 'xyz' ? 'Rango' : 'Livello / Rango', lv.map(x => [x, F.mtype === 'link' ? `LINK-${x}` : `★ ${x}`]))}
        <label class="sf-field"><span>ATK almeno</span><input data-f="atk" type="number" inputmode="numeric" min="0" step="100" placeholder="es. 2000" value="${esc(F.atk || '')}"></label>
        ${F.mtype === 'link' ? '' : `<label class="sf-field"><span>DEF almeno</span><input data-f="def" type="number" inputmode="numeric" min="0" step="100" placeholder="es. 1500" value="${esc(F.def || '')}"></label>`}
      </div>` : F.cat === 'spell' ? `<div class="sf-grid">${sel('stype', 'Tipo di Magia', SPELL_IT)}</div>`
        : F.cat === 'trap' ? `<div class="sf-grid">${sel('stype', 'Tipo di Trappola', TRAP_IT)}</div>`
        : '<p class="muted small" style="margin:8px 0 0">Scegli Mostri, Magie o Trappole per vedere gli altri filtri.</p>'}`;
  };
  if (ygo) {
    $('#sfToggle').onclick = () => { $('#sfPanel').hidden = !$('#sfPanel').hidden; $('#sfToggle').classList.toggle('open', !$('#sfPanel').hidden); };
    $('#sfReset').onclick = () => { Object.keys(F).forEach(k => delete F[k]); drawFilters(); runSearch(); };
    $('#sfPanel').addEventListener('click', e => {
      const b = e.target.closest('[data-cat]');
      if (!b) return;
      if ((F.cat || '') === b.dataset.cat) return;
      Object.keys(F).forEach(k => delete F[k]);
      if (b.dataset.cat) F.cat = b.dataset.cat;
      drawFilters(); runSearch();
    });
    $('#sfPanel').addEventListener('change', e => {
      const el = e.target.closest('[data-f]');
      if (!el) return;
      const k = el.dataset.f;
      if (el.value) F[k] = el.value; else delete F[k];
      if (k === 'mtype') { delete F.level; if (F.mtype === 'link') delete F.def; }
      drawFilters(); runSearch();
    });
    drawFilters();
    if (filtersActive(F)) { $('#sfPanel').hidden = false; $('#sfToggle').classList.add('open'); }
  }

  const cardBtn = (c, i) => {
    const n = opts.badge ? opts.badge(c) : 0;
    return `<button class="result" data-i="${i}"${hc(c)}>${n ? `<em class="qty">${n}</em>` : ''}${c.game === 'mtg' ? mtgBadge(c) : banBadge(c.id)}<img loading="lazy" src="${esc(c.small)}" alt=""><span>${esc(c.name)}</span>${c.altName ? `<small>${esc(c.altName)}</small>` : ''}</button>`;
  };
  const draw = () => {
    const ids = new Set(local.map(c => c.id));
    const rem = remote.filter(c => !ids.has(c.id));
    shown = [...local, ...rem];
    let h = '';
    if (local.length) h += `<p class="res-h">Dal deck “${esc(deck.name)}”</p>` + local.map((c, i) => cardBtn(c, i)).join('');
    if (local.length && rem.length) h += '<p class="res-h">Database</p>';
    h += rem.map((c, i) => cardBtn(c, local.length + i)).join('');
    if (status) h += `<p class="muted small">${esc(status)}</p>`;
    if (more && !status) h += '<p><button class="btn sf-more" id="sfMore">Mostra altre carte</button></p>';
    out.innerHTML = h;
  };
  const filterLocal = v => {
    const nq = norm(v);
    const ws = words(v);
    return nq ? deckCards.filter(c => nameMatches(c.name, ws) || nameMatches(c.altName, ws)) : deckCards.slice();
  };

  local = filterLocal('');
  status = deckCards.length ? 'Oppure scrivi per cercare nel database.' : HINT_DB;
  draw();

  function runSearch() {
    clearTimeout(timer);
    const v = q.value.trim();
    const useF = ygo && filtersActive(F);
    local = useF ? [] : filterLocal(v);       // con i filtri si mostrano solo i risultati del database
    remote = []; more = false; offset = 0;
    if (v.length < 3 && !useF) {
      token++;
      status = v.length ? 'Scrivi almeno 3 lettere per cercare nel database.' : (deckCards.length ? 'Oppure scrivi per cercare nel database.' : HINT_DB);
      draw();
      return;
    }
    status = 'Cerco…';
    draw();
    const name = v.length >= 3 ? v : '';
    timer = setTimeout(async () => {
      const my = ++token;
      try {
        const r = ygo ? await searchCards(name, opts.format, useF ? F : null) : await opts.searchFn(v, opts.format);
        if (my !== token) return;
        remote = r;
        more = ygo && r.length >= SEARCH_PAGE;
        status = r.length || local.length ? '' : (useF ? 'Nessuna carta con questi filtri.' : 'Nessuna carta trovata.');
      } catch {
        if (my !== token) return;
        status = 'Ricerca non disponibile. Sei offline?';
      }
      draw();
    }, 380);
  }
  q.addEventListener('input', runSearch);
  if (ygo && filtersActive(F)) runSearch();
  q.addEventListener('keydown', e => { if (e.key === 'Enter') q.blur(); });
  if (opts.initialQuery) { q.value = opts.initialQuery; q.dispatchEvent(new Event('input')); }
  // tenendo premuto su una carta si apre per leggerne l'effetto (su computer: tasto destro)
  let lpTimer = null, lpFired = false, lpXY = null;
  const peekAt = b => {
    const c = shown[+b.dataset.i];
    if (!c) return;
    lpFired = true;
    try { const sel = window.getSelection(); if (sel) sel.removeAllRanges(); } catch { /* niente selezione */ }
    if (navigator.vibrate) { try { navigator.vibrate(12); } catch { /* niente vibrazione */ } }
    openCardPeek(c, {
      countFn: opts.badge ? () => opts.badge(c) : null,
      addLabel: opts.keepOpen ? 'Aggiungi' : 'Scegli',
      onAdd: () => { onPick(c); if (opts.keepOpen) draw(); }
    });
  };
  out.addEventListener('pointerdown', e => {
    const b = e.target.closest('.result');
    if (!b || e.button > 0) return;
    lpFired = false; lpXY = [e.clientX, e.clientY];
    noSelect(true);
    clearTimeout(lpTimer);
    lpTimer = setTimeout(() => peekAt(b), 450);
  });
  out.addEventListener('pointermove', e => {
    if (lpXY && Math.hypot(e.clientX - lpXY[0], e.clientY - lpXY[1]) > 10) { clearTimeout(lpTimer); lpXY = null; }
  });
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(ev => out.addEventListener(ev, () => { clearTimeout(lpTimer); lpXY = null; noSelect(false); }));
  out.addEventListener('scroll', () => clearTimeout(lpTimer), { passive: true });
  // il tocco lungo non deve selezionare il testo della pagina
  out.addEventListener('selectstart', e => e.preventDefault());
  out.addEventListener('contextmenu', e => {
    const b = e.target.closest('.result');
    if (!b) return;
    e.preventDefault();
    clearTimeout(lpTimer);
    if (!lpFired) peekAt(b);
  });
  out.addEventListener('click', async e => {
    if (lpFired) { lpFired = false; e.preventDefault(); return; }   // il tocco lungo non aggiunge la carta
    if (e.target.closest('#sfMore')) {
      const my = token, btn = e.target.closest('#sfMore');
      btn.disabled = true; btn.textContent = 'Carico…';
      try {
        offset += SEARCH_PAGE;
        const v = q.value.trim();
        const r = await searchCards(v.length >= 3 ? v : '', opts.format, filtersActive(F) ? F : null, offset);
        if (my !== token) return;
        const ids = new Set(remote.map(c => c.id));
        remote = remote.concat(r.filter(c => !ids.has(c.id)));
        more = r.length >= SEARCH_PAGE;
      } catch { more = false; status = 'Ricerca non disponibile. Sei offline?'; }
      return draw();
    }
    const b = e.target.closest('.result');
    if (!b) return;
    onPick(shown[+b.dataset.i]);
    if (opts.keepOpen) draw();
  });
  if (!isTouch() && !opts.initialQuery) setTimeout(() => q.focus(), 260);
}

/* ---------- Ricerca carte nella scheda Deck della home (solo lettura) ---------- */
function setupHomeLookup() {
  setupLookup('#lookupQ', '#lookupResults', '#deckList', v => searchCards(v), c => banBadge(c.id, 'modern'));
  setupLookup('#mtgLookupQ', '#mtgLookupResults', '#mtgDeckList', v => searchMtg(v), mtgBadge);
}

function setupLookup(qSel, outSel, listSel, searchFn, badgeFn) {
  const q = $(qSel), out = $(outSel), list = $(listSel);
  let timer, token = 0, results = [];
  const showInfo = c => {
    openSheet(`${cardHeadHTML(c)}${banLineHTML(c.id, c)}
      ${c.desc ? `<div class="desc">${esc(c.desc)}</div>` : ''}
      <div class="row-btns"><button class="btn" id="ciBack">${icon('back')} Indietro</button></div>`);
    $('#ciBack').onclick = () => dismissSheet();
  };
  const render = msg => {
    out.innerHTML = results.map((c, i) => `<button class="result" data-i="${i}"${hc(c)}>${badgeFn(c)}<img loading="lazy" src="${esc(c.small)}" alt=""><span>${esc(c.name)}</span>${c.altName ? `<small>${esc(c.altName)}</small>` : ''}</button>`).join('')
      + (msg ? `<p class="muted small">${esc(msg)}</p>` : '');
  };
  q.addEventListener('input', () => {
    clearTimeout(timer);
    const v = q.value.trim();
    const active = v.length > 0;
    out.hidden = !active;
    list.hidden = active;
    results = [];
    if (!active) { token++; return; }
    if (v.length < 3) { token++; render('Scrivi almeno 3 lettere.'); return; }
    render('Cerco…');
    timer = setTimeout(async () => {
      const my = ++token;
      try {
        const r = await searchFn(v);
        if (my !== token) return;
        results = r;
        render(r.length ? '' : 'Nessuna carta trovata.');
      } catch { if (my === token) render('Ricerca non disponibile. Sei offline?'); }
    }, 380);
  });
  q.addEventListener('keydown', e => { if (e.key === 'Enter') q.blur(); });
  out.addEventListener('click', e => { const b = e.target.closest('.result'); if (b) showInfo(results[+b.dataset.i]); });
}

/* ---------- Consulta una carta (solo lettura) ---------- */
const banLineHTML = (id, card) => {
  if (card && card.game === 'mtg') return mtgLegalLine(card);
  const lim = banLimit(id);
  return lim < 3 ? `<p class="banline b${lim}">${banBadge(id)} ${BAN_LABEL[lim]} nella banlist ${banName()} — ${lim === 0 ? 'non utilizzabile' : `massimo ${lim} ${lim === 1 ? 'copia' : 'copie'}`}</p>` : '';
};

function openCardLookup(query = '') {
  openSearch('Cerca una carta', card => {
    const q = ($('#cardQ') || {}).value || query;
    openSheet(`${cardHeadHTML(card)}${banLineHTML(card.id, card)}
      ${card.desc ? `<div class="desc">${esc(card.desc)}</div>` : ''}
      <div class="row-btns"><button class="btn" id="ciBack">${icon('back')} Indietro</button></div>`);
    $('#ciBack').onclick = () => openCardLookup(q);
  }, { deck: null, initialQuery: query, hint: "Tocca una carta per leggerne l'effetto.", searchFn: isMtg(currentDeck) ? searchMtg : null });
}

/* ---------- Temi grafici (uno per Yu-Gi-Oh! e uno per Magic) ---------- */
const THEMES = {
  millennium: { label: 'Millennium', sub: 'Oro e nero', meta: '#0e0c08', dots: ['#e2b350', '#4fc1b0'] },
  arcano: { label: 'Arcano', sub: 'Viola e blu notte', meta: '#0d0b17', dots: ['#b991ff', '#5cc6ff'] },
  neon: { label: 'Neon', sub: 'Duel Disk', meta: '#04070c', dots: ['#2fe0ff', '#ff4fd8'] }
};
const DEFAULT_THEME = { ygo: 'millennium', mtg: 'arcano' };
const themeFor = game => {
  const t = game === 'mtg' ? settings.themeMtg : settings.themeYgo;
  return THEMES[t] ? t : DEFAULT_THEME[game];
};
/* gioco "visibile": il deck o la combo aperti, altrimenti la scelta in alto nella home */
function visibleGame() {
  if (currentDeck) return isMtg(currentDeck) ? 'mtg' : 'ygo';
  if (current) return 'ygo';
  return settings.game === 'mtg' ? 'mtg' : 'ygo';
}
function applyTheme() {
  const t = themeFor(visibleGame());
  if (document.documentElement.dataset.theme !== t) document.documentElement.dataset.theme = t;
  const m = document.getElementById('metaTheme');
  if (m) m.setAttribute('content', THEMES[t].meta);
}
/* piccola animazione d'ingresso di una schermata o di un elenco */
function animateIn(el, cls) {
  if (!el) return;
  el.classList.remove(cls);
  void el.offsetWidth;
  el.classList.add(cls);
  clearTimeout(el._animT);
  el._animT = setTimeout(() => el.classList.remove(cls), 700);
}

/* ---------- Home ---------- */
let starterFilter = null;

/* carte di partenza: quelle in cui non arriva nessuna freccia.
   Se la combo torna su sé stessa (ogni carta riceve una freccia), si usa la carta da cui parte il passo 1. */
function rootsOf(c) {
  const inc = new Set(c.edges.map(e => e.to));
  const roots = c.nodes.filter(n => !inc.has(n.id)).sort((a, b) => a.y - b.y || a.x - b.x);
  if (roots.length || !c.nodes.length) return roots;
  const first = [...c.edges].sort((a, b) => ((a.kind === 'alt') - (b.kind === 'alt')) || (a.step || 0) - (b.step || 0))[0];
  const n = first && c.nodes.find(x => x.id === first.from);
  return [n || [...c.nodes].sort((a, b) => a.y - b.y || a.x - b.x)[0]];
}

let homeTab = ['decks', 'duel', 'rules', 'friends'].includes(settings.tab) ? settings.tab : 'combos';

function renderHome() {
  const game = settings.game === 'mtg' ? 'mtg' : 'ygo';
  applyTheme();
  [...$('#gameTabs').children].forEach(b => b.classList.toggle('on', b.dataset.game === game));
  $('#homeTabs').hidden = game === 'mtg';
  $('#paneMtg').hidden = game !== 'mtg';
  if (game === 'mtg') {
    $('#paneCombos').hidden = true;
    $('#paneDecks').hidden = true;
    $('#paneDuel').hidden = true;
    $('#paneRules').hidden = true;
    $('#paneFriends').hidden = true;
    $('#newComboBtn').hidden = false;
    $('#fabLabel').textContent = 'Nuovo deck';
    renderMtgDecks();
    return;
  }
  $('#paneCombos').hidden = homeTab !== 'combos';
  $('#paneDecks').hidden = homeTab !== 'decks';
  $('#paneDuel').hidden = homeTab !== 'duel';
  $('#paneRules').hidden = homeTab !== 'rules';
  $('#paneFriends').hidden = homeTab !== 'friends';
  $('#newComboBtn').hidden = ['duel', 'rules', 'friends'].includes(homeTab);
  [...$('#homeTabs').children].forEach(b => b.classList.toggle('on', b.dataset.tab === homeTab));
  $('#fabLabel').textContent = homeTab === 'decks' ? 'Nuovo deck' : 'Nuova combo';
  if (homeTab === 'duel') { renderDuelSetup(); return; }
  if (homeTab === 'rules') { renderRules(); return; }
  if (homeTab === 'friends') { renderFriends(); return; }
  renderCombos();
  renderDecks();
}

/* ---------- Suoni (sintetizzati con Web Audio, nessun file audio) ---------- */
const soundCfg = () => Object.assign({ on: true, vol: 70 }, settings.sound || {});
let audioCtx = null;
/* va chiamata dentro un tocco dell'utente: su iPhone l'audio si sblocca solo così */
function unlockAudio() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!audioCtx) audioCtx = new AC();
    if (audioCtx.state === 'suspended') audioCtx.resume();
    const b = audioCtx.createBuffer(1, 1, 22050), s = audioCtx.createBufferSource();
    s.buffer = b; s.connect(audioCtx.destination); s.start(0);
  } catch { audioCtx = null; }
  return audioCtx;
}
const lastSfx = {};
function playSfx(name) {
  const cfg = soundCfg();
  if (!cfg.on || !cfg.vol || !audioCtx) return;
  const ac = audioCtx;
  if (ac.state === 'suspended') ac.resume();
  const now = ac.currentTime;
  if (lastSfx[name] && now - lastSfx[name] < 0.045) return;   // niente raffiche dello stesso suono
  lastSfx[name] = now;
  const master = ac.createGain();
  master.gain.value = Math.pow(cfg.vol / 100, 1.6) * 0.9;
  master.connect(ac.destination);
  const tone = (f, t0, dur, o = {}) => {
    const osc = ac.createOscillator(), g = ac.createGain();
    osc.type = o.type || 'sine';
    osc.frequency.setValueAtTime(f, now + t0);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, now + t0 + dur);
    g.gain.setValueAtTime(0.0001, now + t0);
    g.gain.exponentialRampToValueAtTime(o.gain || 0.25, now + t0 + (o.attack || 0.006));
    g.gain.exponentialRampToValueAtTime(0.0001, now + t0 + dur);
    osc.connect(g); g.connect(master);
    osc.start(now + t0); osc.stop(now + t0 + dur + 0.02);
  };
  const noise = (t0, dur, o = {}) => {
    const len = Math.max(1, Math.floor(ac.sampleRate * dur));
    const buf = ac.createBuffer(1, len, ac.sampleRate), d = buf.getChannelData(0);
    for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    const src = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain();
    src.buffer = buf;
    f.type = o.filter || 'bandpass'; f.Q.value = o.q || 1;
    f.frequency.setValueAtTime(o.freq || 1500, now + t0);
    if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, now + t0 + dur);
    g.gain.setValueAtTime(0.0001, now + t0);
    g.gain.exponentialRampToValueAtTime(o.gain || 0.3, now + t0 + (o.attack || 0.01));
    g.gain.exponentialRampToValueAtTime(0.0001, now + t0 + dur);
    src.connect(f); f.connect(g); g.connect(master);
    src.start(now + t0); src.stop(now + t0 + dur + 0.02);
  };
  switch (name) {
    case 'tap': tone(1250, 0, 0.05, { type: 'triangle', gain: 0.12 }); break;
    case 'draw': noise(0, 0.16, { freq: 3800, to: 1600, q: 0.8, gain: 0.22 }); break;
    case 'move': noise(0, 0.12, { freq: 2600, to: 900, q: 0.7, gain: 0.2 }); tone(150, 0.08, 0.09, { gain: 0.16 }); break;
    case 'summon':
      noise(0, 0.38, { freq: 400, to: 3200, q: 0.9, gain: 0.22, attack: 0.05 });
      tone(523, 0.2, 0.25, { type: 'triangle', gain: 0.16 }); tone(784, 0.27, 0.35, { type: 'triangle', gain: 0.16 });
      break;
    case 'chain':
      tone(880, 0, 0.18, { type: 'triangle', gain: 0.18 }); tone(1318, 0.07, 0.3, { type: 'triangle', gain: 0.16 });
      tone(1760, 0.14, 0.45, { type: 'sine', gain: 0.1 }); noise(0, 0.3, { freq: 6000, q: 2, gain: 0.06 });
      break;
    case 'attack':
      noise(0, 0.22, { freq: 2600, to: 300, q: 0.8, gain: 0.3 });
      tone(95, 0.18, 0.25, { type: 'sawtooth', to: 50, gain: 0.22 }); noise(0.18, 0.18, { filter: 'lowpass', freq: 600, gain: 0.3 });
      break;
    case 'hit':
      tone(140, 0, 0.42, { type: 'square', to: 45, gain: 0.16 }); noise(0, 0.3, { filter: 'lowpass', freq: 900, to: 200, gain: 0.32 });
      break;
    case 'charge':   // energia che si accumula prima del colpo finale
      tone(110, 0, 1.6, { type: 'sawtooth', to: 440, gain: 0.08, attack: 0.4 });
      tone(220, 0.1, 1.5, { type: 'triangle', to: 880, gain: 0.07, attack: 0.5 });
      noise(0, 1.7, { freq: 300, to: 5000, q: 1.2, gain: 0.12, attack: 0.9 });
      break;
    case 'lethal':   // colpo finale: botto profondo, esplosione e un'eco che squilla
      tone(70, 0, 1.1, { type: 'sine', to: 30, gain: 0.45, attack: 0.004 });
      tone(140, 0, 0.6, { type: 'square', to: 40, gain: 0.18 });
      noise(0, 1.2, { filter: 'lowpass', freq: 2400, to: 120, gain: 0.5, attack: 0.004 });
      noise(0.05, 0.9, { filter: 'highpass', freq: 3000, to: 8000, gain: 0.12 });
      tone(1320, 0.1, 1.2, { type: 'sine', gain: 0.06 }); tone(1980, 0.12, 1.1, { type: 'sine', gain: 0.04 });
      break;
    case 'portal':   // portale dimensionale: risucchio che scende, poi riapertura
      noise(0, 0.9, { freq: 2400, to: 200, q: 2, gain: 0.2, attack: 0.1 });
      tone(520, 0.05, 0.9, { type: 'sine', to: 90, gain: 0.12, attack: 0.1 });
      tone(260, 0.1, 0.8, { type: 'triangle', to: 60, gain: 0.1 });
      noise(1.05, 0.5, { freq: 300, to: 3000, q: 2, gain: 0.14, attack: 0.05 });
      tone(180, 1.05, 0.5, { type: 'sine', to: 700, gain: 0.08 });
      break;
    case 'land':     // la carta evocata tocca il tavolo: tonfo corto
      tone(120, 0, 0.18, { type: 'sine', to: 55, gain: 0.22 }); noise(0, 0.12, { freq: 900, to: 200, q: 0.8, gain: 0.12 });
      break;
    case 'slam':     // il mostro importante si schianta: colpo profondo, crepa e coda che vibra
      tone(70, 0, 0.6, { type: 'sine', to: 30, gain: 0.38 }); tone(140, 0, 0.25, { type: 'triangle', to: 50, gain: 0.18 });
      noise(0, 0.45, { freq: 1600, to: 180, q: 0.6, gain: 0.3 }); noise(0.05, 0.25, { freq: 4200, to: 1500, q: 1.2, gain: 0.08 });
      break;
    case 'rise':     // scena del mostro importante: energia che sale
      noise(0, 1.6, { freq: 300, to: 3200, q: 1.4, gain: 0.08, attack: 1.2 });
      tone(110, 0, 1.8, { type: 'sawtooth', to: 220, gain: 0.04, attack: 1.2 }); tone(165, 0.1, 1.7, { type: 'triangle', to: 330, gain: 0.05, attack: 1.1 });
      break;
    case 'timestop': // colpo finale: il tempo si ferma (suono che si allunga e scende)
      tone(880, 0, 1.2, { type: 'sine', to: 110, gain: 0.06, attack: 0.05 }); tone(1320, 0.02, 1.1, { type: 'sine', to: 165, gain: 0.03 });
      noise(0, 1.1, { filter: 'lowpass', freq: 3000, to: 200, gain: 0.12, attack: 0.05 });
      break;
    case 'slash':    // il fendente: sibilo tagliente e lama che vibra
      noise(0, 0.28, { freq: 1500, to: 9000, q: 1.5, gain: 0.32, attack: 0.01 });
      tone(2400, 0.05, 0.9, { type: 'sine', to: 2200, gain: 0.05 }); tone(3600, 0.06, 0.8, { type: 'sine', to: 3400, gain: 0.03 });
      tone(160, 0.02, 0.3, { type: 'triangle', to: 60, gain: 0.12 });
      break;
    case 'cutin':    // striscia del mostro importante: fruscio e accordo
      noise(0, 0.5, { freq: 600, to: 4500, q: 0.7, gain: 0.18, attack: 0.05 });
      tone(392, 0.12, 0.6, { type: 'triangle', gain: 0.12 }); tone(587, 0.18, 0.6, { type: 'triangle', gain: 0.1 }); tone(784, 0.24, 0.7, { type: 'sine', gain: 0.08 });
      break;
    case 'lock':     // mirino che si aggancia al bersaglio
      tone(880, 0, 0.06, { type: 'square', gain: 0.05 });
      tone(1320, 0.07, 0.07, { type: 'square', gain: 0.05 });
      tone(1760, 0.15, 0.12, { type: 'triangle', gain: 0.07 });
      break;
    case 'tick':     // scatto del contatore dei Life Points
      tone(1900, 0, 0.025, { type: 'square', gain: 0.025, attack: 0.001 });
      break;
    case 'crack':    // il vetro si incrina
      noise(0, 0.05, { filter: 'highpass', freq: 2500, gain: 0.4, attack: 0.001 });
      noise(0.02, 0.18, { filter: 'bandpass', freq: 5200, q: 3, gain: 0.12, attack: 0.002 });
      tone(130, 0, 0.16, { type: 'triangle', to: 55, gain: 0.22, attack: 0.002 });
      break;
    case 'shatter':  // il vetro si rompe e i pezzi cadono
      noise(0, 0.12, { filter: 'highpass', freq: 1500, gain: 0.45, attack: 0.002 });
      tone(80, 0, 0.3, { type: 'triangle', to: 40, gain: 0.25 });
      noise(0.05, 0.9, { filter: 'highpass', freq: 4000, to: 9000, gain: 0.14, attack: 0.01 });
      for (let i = 0; i < 16; i++) tone(2200 + Math.random() * 4200, 0.1 + Math.random() * 1.1, 0.06 + Math.random() * 0.12, { type: 'sine', gain: 0.04 + Math.random() * 0.05 });
      break;
    case 'seal':     // sigillo che si apre, catene che sferragliano, lucchetto che si chiude
      tone(220, 0, 0.6, { type: 'sine', to: 330, gain: 0.08, attack: 0.15 }); tone(331, 0.05, 0.55, { type: 'sine', to: 495, gain: 0.05, attack: 0.15 });
      for (let i = 0; i < 9; i++) noise(0.2 + i * 0.045 + Math.random() * 0.015, 0.035, { freq: 3800 + Math.random() * 2600, q: 6, gain: 0.22 });
      noise(0.64, 0.12, { freq: 900, q: 1.5, gain: 0.35 });
      tone(90, 0.64, 0.4, { type: 'triangle', to: 45, gain: 0.25 });
      tone(1568, 0.66, 0.5, { type: 'square', gain: 0.03 }); tone(2093, 0.67, 0.45, { type: 'sine', gain: 0.05 }); tone(2637, 0.68, 0.6, { type: 'sine', gain: 0.03 });
      for (let i = 0; i < 6; i++) noise(1.6 + i * 0.03, 0.05, { freq: 3000 + i * 600, q: 5, gain: 0.18 });
      break;
    case 'negate':   // ghiaccio che si forma e si incrina
      noise(0, 0.5, { filter: 'highpass', freq: 3000, to: 7000, gain: 0.12, attack: 0.2 });
      tone(1760, 0.05, 0.6, { type: 'sine', to: 2640, gain: 0.07 }); tone(2349, 0.12, 0.55, { type: 'sine', gain: 0.05 });
      for (let i = 0; i < 5; i++) noise(0.32 + i * 0.035, 0.04, { freq: 2500 + i * 900, q: 4, gain: 0.3 });
      tone(110, 0.32, 0.35, { type: 'triangle', to: 55, gain: 0.18 });
      break;
    case 'heal': [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.07, 0.3, { type: 'sine', gain: 0.14 })); break;
    case 'phase': tone(660, 0, 0.08, { type: 'triangle', gain: 0.12 }); tone(990, 0.06, 0.1, { type: 'triangle', gain: 0.1 }); break;
    case 'turn': tone(440, 0, 0.14, { type: 'triangle', gain: 0.15 }); tone(660, 0.12, 0.22, { type: 'triangle', gain: 0.15 }); break;
    case 'dice': for (let i = 0; i < 7; i++) noise(i * 0.07 + Math.random() * 0.03, 0.04, { freq: 2500 + Math.random() * 2000, q: 3, gain: 0.25 }); break;
    case 'win': [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, i * 0.11, i === 4 ? 0.7 : 0.25, { type: 'triangle', gain: 0.18 })); break;
    case 'lose': [392, 330, 262, 196].forEach((f, i) => tone(f, i * 0.18, 0.35, { type: 'sine', gain: 0.17 })); break;
  }
}

/* ---------- Duella (simulatore, codice in duel.js) ---------- */
/* versioni originali (pre-errata) delle carte: elenco in errata.json, caricato quando serve */
let ERRATA = null, errataLoading = null;
function loadErrata() {
  if (ERRATA) return Promise.resolve(ERRATA);
  if (!errataLoading) errataLoading = fetch('errata.json').then(r => r.json()).then(j => {
    ERRATA = new Map();
    for (const c of j.cards || []) { if (!ERRATA.has(c.o)) ERRATA.set(c.o, []); ERRATA.get(c.o).push(c); }
    return ERRATA;
  }).catch(() => { errataLoading = null; return new Map(); });
  return errataLoading;
}
/* carte che nei duelli Edison usano da sole la versione originale (stesso elenco di ED_ORIG in duel.js): nel deck, -1 = voglio quella di oggi */
const ED_ORIG = new Set([87910978, 50321796, 95727991, 80168720, 77565204, 7391448, 47355498, 14878871, 21502796, 26202165, 80604091]);
const deckVersions = d => (d.versions && Object.keys(d.versions).length ? d.versions : null);
const duelDeckCards = d => DECK_SECTIONS.filter(([s]) => s !== 'side')
  .flatMap(([s]) => (d[s] || []).flatMap(e => Array(e.qty || 1).fill(+e.card.id))).filter(Boolean);
/* nomi inglesi delle carte: servono al motore per riconoscere le carte appena uscite */
const duelDeckNames = d => Object.fromEntries(DECK_SECTIONS.flatMap(([s]) => (d[s] || []).map(e => [+e.card.id, [e.card.name, e.card.altName].filter(Boolean)])));
/* immagine del deck: il mostro del Main con più copie (a parità, il più forte); si può cambiare dal riquadro */
function duelDeckCover(d) {
  if (d.duelCover) {
    const c = DECK_SECTIONS.flatMap(([s]) => d[s] || []).find(e => +e.card.id === +d.duelCover);
    if (c) return c.card;
  }
  const isMon = c => !/spell|trap/i.test(c.frame || '') && !/spell|trap/i.test(c.type || '');
  const mons = (d.main || []).filter(e => isMon(e.card));
  const pool = mons.length ? mons : (d.main || []);
  const best = pool.slice().sort((a, b) => (b.qty || 1) - (a.qty || 1) || (+b.card.atk || 0) - (+a.card.atk || 0))[0];
  return best ? best.card : null;
}
const duelCounts = d => `${deckCount(d, 'main')}-${deckCount(d, 'extra')}-${deckCount(d, 'side')}`;

/* campi di battaglia del duello: sfondo + particelle animate (disegnate in duel.js) */
const ARENAS = {
  classic: { name: 'Classico', icon: '🃏', bg: '', line: '', fx: '' },
  volcano: { name: 'Vulcano', icon: '🌋', fx: 'embers', line: 'rgba(255, 120, 60, .38)',
    bg: 'radial-gradient(ellipse 120% 55% at 50% 112%, rgba(255, 96, 24, .62), transparent 62%), radial-gradient(ellipse at 15% 0%, rgba(140, 24, 0, .5), transparent 50%), linear-gradient(180deg, #120302, #2a0904 55%, #4d1305)' },
  ocean: { name: 'Abisso', icon: '🌊', fx: 'bubbles', line: 'rgba(110, 210, 255, .36)',
    bg: 'radial-gradient(ellipse 80% 45% at 50% -8%, rgba(120, 220, 255, .38), transparent 62%), radial-gradient(ellipse at 85% 95%, rgba(0, 120, 140, .35), transparent 50%), linear-gradient(180deg, #04294a, #02304f 50%, #011a2e)' },
  forest: { name: 'Foresta', icon: '🌲', fx: 'fireflies', line: 'rgba(140, 230, 140, .32)',
    bg: 'radial-gradient(ellipse 55% 40% at 28% -5%, rgba(190, 255, 160, .22), transparent 60%), radial-gradient(ellipse at 90% 100%, rgba(20, 80, 30, .6), transparent 55%), linear-gradient(180deg, #03100a, #0a2414 55%, #0e2f18)' },
  ice: { name: 'Ghiacciaio', icon: '❄️', fx: 'snow', line: 'rgba(190, 235, 255, .42)',
    bg: 'radial-gradient(ellipse at 50% -5%, rgba(210, 245, 255, .32), transparent 55%), radial-gradient(ellipse at 10% 100%, rgba(120, 200, 255, .25), transparent 50%), linear-gradient(180deg, #0a1724, #14324a 55%, #21506e)' },
  storm: { name: 'Tempesta', icon: '⛈️', fx: 'rain', line: 'rgba(160, 180, 255, .32)',
    bg: 'radial-gradient(ellipse at 50% -20%, rgba(140, 160, 255, .26), transparent 55%), linear-gradient(180deg, #05070d, #11172a 55%, #1b2236)' },
  cosmos: { name: 'Cosmo', icon: '🌌', fx: 'stars', line: 'rgba(190, 150, 255, .34)',
    bg: 'radial-gradient(ellipse at 18% 28%, rgba(150, 80, 255, .38), transparent 45%), radial-gradient(ellipse at 82% 72%, rgba(40, 160, 255, .3), transparent 45%), radial-gradient(ellipse at 60% 10%, rgba(255, 80, 180, .18), transparent 40%), #05040c' },
  desert: { name: 'Deserto', icon: '🏜️', fx: 'sand', line: 'rgba(255, 200, 120, .38)',
    bg: 'radial-gradient(circle at 82% 7%, rgba(255, 225, 150, .55), transparent 16%), radial-gradient(ellipse 120% 50% at 50% 110%, rgba(200, 120, 40, .45), transparent 60%), linear-gradient(180deg, #2a1a0a, #4a2e12 55%, #6b4518)' }
};

/* Modalità Test: scelta delle carte della mano iniziale (tua e dell'avversario) */
function pickTestHands(mine, opp) {
  return new Promise(resolve => {
    const pools = { mine: (mine.main || []).filter(e => e.qty > 0), opp: (opp.main || []).filter(e => e.qty > 0) };
    // ultima mano scelta per ciascun deck: viene riproposta (solo carte ancora presenti nel deck)
    const saved = settings.testHands || {};
    const deckOf = { mine: 'mine:' + mine.id, opp: 'opp:' + opp.id };
    const restore = s => {
      const out = [];
      for (const id of saved[deckOf[s]] || []) {
        const e = pools[s].find(x => +x.card.id === +id);
        if (e && out.filter(x => x === +id).length < e.qty && out.length < 5) out.push(+id);
      }
      return out;
    };
    const chosen = { mine: restore('mine'), opp: restore('opp') };
    const remember = () => {
      const th = Object.assign({}, settings.testHands || {});
      th[deckOf.mine] = chosen.mine.slice();
      th[deckOf.opp] = chosen.opp.slice();
      settings.testHands = th;
      saveJSON(KEY_SETTINGS, settings);
    };
    let side = 'mine';
    const cardOf = (s, id) => pools[s].find(e => +e.card.id === +id).card;
    openSheet(`<h2>🧪 Modalità Test</h2>
      <p class="muted small" style="margin-top:0">Scegli le carte della mano iniziale (fino a 5). Quelle che non scegli vengono pescate a caso. Le mani restano salvate per ogni deck.</p>
      <div class="seg" id="thSide"><button data-s="mine" class="on"></button><button data-s="opp"></button></div>
      <div class="th-hand" id="thHand"></div>
      <div class="th-grid" id="thGrid"></div>
      <div class="row-btns"><button class="btn" id="thClear">🧹 Pulisci</button><button class="btn primary" id="thGo">Inizia il duello</button></div>`,
      { tall: true, onClose: () => resolve(null) });
    const draw = () => {
      const [b1, b2] = $('#thSide').children;
      b1.textContent = `La tua mano (${chosen.mine.length}/5)`;
      b2.textContent = `Avversario (${chosen.opp.length}/5)`;
      [b1, b2].forEach(b => b.classList.toggle('on', b.dataset.s === side));
      $('#thClear').textContent = side === 'mine' ? '🧹 Pulisci la tua mano' : '🧹 Pulisci mano avversario';
      $('#thClear').disabled = !chosen[side].length;
      const list = chosen[side];
      $('#thHand').innerHTML = Array.from({ length: 5 }, (_, i) => list[i]
        ? `<button class="th-slot full" data-i="${i}"><img src="${esc(cardOf(side, list[i]).small)}" alt=""><span>✕</span></button>`
        : `<div class="th-slot">${i + 1}</div>`).join('');
      $('#thGrid').innerHTML = pools[side].map(e => {
        const used = list.filter(id => +id === +e.card.id).length;
        const left = e.qty - used;
        return `<button class="th-card${left ? '' : ' none'}" data-id="${e.card.id}"${left && list.length < 5 ? '' : ' disabled'}>
          <img src="${esc(e.card.small)}" alt="" loading="lazy"><em>${left}/${e.qty}</em><span>${esc(e.card.name)}</span></button>`;
      }).join('');
    };
    $('#thSide').onclick = e => { const b = e.target.closest('button'); if (b) { side = b.dataset.s; draw(); } };
    $('#thGrid').onclick = e => {
      const b = e.target.closest('.th-card');
      if (!b || b.disabled || chosen[side].length >= 5) return;
      chosen[side].push(+b.dataset.id);
      remember();
      draw();
    };
    $('#thHand').onclick = e => {
      const b = e.target.closest('.th-slot.full');
      if (!b) return;
      chosen[side].splice(+b.dataset.i, 1);
      remember();
      draw();
    };
    $('#thClear').onclick = () => { chosen[side] = []; remember(); draw(); };
    $('#thGo').onclick = () => { dismissSheet(); resolve(chosen); };
    draw();
  });
}

/* ---------- Modalità Sperimentale: Life Points, mano, campo e Cimitero di partenza ---------- */
const sbId = x => +(x && typeof x === 'object' ? x.id : x);   // Cimitero: id, oppure { id, np } se non evocato correttamente
const SB_EMPTY = () => ({ lp: 8000, hand: [], mz: [null, null, null, null, null], sz: [null, null, null, null, null], fz: null, gy: [], rem: [], pool: [] });
/* quante copie di una carta usa la situazione preparata (mano, campo, Cimitero) */
const sbUsed = (b, id) => [...b.hand, ...b.gy.map(sbId), ...(b.rem || []).map(sbId), ...[...b.mz, ...b.sz, b.fz].filter(Boolean).map(x => x.id)].filter(x => +x === +id).length;
/* carte prese fuori dal deck: entrano nel duello solo le copie usate */
const sbExtraCodes = b => (b && b.pool || []).flatMap(c => Array(sbUsed(b, c.id)).fill(+c.id));
const sbExtraNames = b => Object.fromEntries((b && b.pool || []).map(c => [+c.id, [c.name, c.altName].filter(Boolean)]));
function pickSandbox(mine, opp) {
  return new Promise(resolve => {
    const pool = d => {
      const out = [];
      for (const sec of ['main', 'extra']) for (const e of (d[sec] || [])) if (e.qty > 0) out.push({ card: e.card, qty: e.qty, extra: sec === 'extra' });
      return out;
    };
    const pools = { mine: pool(mine), opp: pool(opp) };
    const key = `${mine.id}|${opp.id}`;
    const saved = (settings.sandbox || {})[key];
    const B = { mine: Object.assign(SB_EMPTY(), saved && saved.mine), opp: Object.assign(SB_EMPTY(), saved && saved.opp) };
    // carte aggiunte da fuori del deck (solo per la prova): 3 copie disponibili ciascuna
    const addPool = (s, c) => { if (!pools[s].some(e => +e.card.id === +c.id)) pools[s].push({ card: c, qty: 3, extra: isExtraCard(c), ext: true }); };
    for (const s of ['mine', 'opp']) B[s].pool.forEach(c => addPool(s, c));
    // tolgo le carte che non sono più nei deck
    for (const s of ['mine', 'opp']) {
      const ids = new Set(pools[s].map(e => +e.card.id));
      const ok = x => x && ids.has(+x.id) ? x : null;
      B[s].hand = B[s].hand.filter(id => ids.has(+id)); B[s].gy = B[s].gy.filter(x => ids.has(sbId(x))); B[s].rem = B[s].rem.filter(ok);
      B[s].mz = B[s].mz.map(ok); B[s].sz = B[s].sz.map(ok); B[s].fz = ok(B[s].fz);
    }
    let at = null;                               // zona aperta: { side, sec, i }; null = tutto il campo
    let posM = 1, posS = null, remFd = false;    // posizione per le prossime carte (posS null = automatica)
    let undoAll = null, q = '';
    const MAX = { hand: 10, gy: 40, rem: 40 };
    const kind = c => {
      const t = String(c.type || '') + ' ' + String(c.frame || '');
      return /field spell/i.test(t) ? 'field' : /spell/i.test(t) ? 'spell' : /trap/i.test(t) ? 'trap' : 'monster';
    };
    // mostri che contano "evocati correttamente": Extra Deck, Rituali e quelli che si evocano solo in modo speciale
    const needsProc = c => kind(c) === 'monster' && (/fusion|synchro|xyz|link|ritual|rituale/i.test(String(c.type || '') + ' ' + String(c.frame || ''))
      || /cannot be normal summoned|non può essere evocat[oa] normalmente/i.test(String(c.desc || '')));
    const cardOf = (s, id) => (pools[s].find(e => +e.card.id === +id) || {}).card || { id, name: '?', small: '' };
    const isFd = x => x.pos === 8 || x.pos === 0xA;
    const save = () => {
      settings.sandbox = Object.assign({}, settings.sandbox, { [key]: { mine: B.mine, opp: B.opp } });
      saveJSON(KEY_SETTINGS, settings);
    };
    const changed = () => { undoAll = null; save(); draw(); };
    const isList = sec => sec === 'hand' || sec === 'gy' || sec === 'rem';
    const single = () => at.sec === 'fz' ? B[at.side].fz : B[at.side][at.sec][at.i];
    const setSingle = x => { if (at.sec === 'fz') B[at.side].fz = x; else B[at.side][at.sec][at.i] = x; };
    const img = (s, id) => `<img src="${esc(cardOf(s, id).small || '')}" alt="${esc(cardOf(s, id).name)}">`;

    openSheet('<div id="sbRoot"></div>', { tall: true, onClose: () => resolve(null) });
    const root = $('#sbRoot');
    const toTop = () => { const b = root.closest('.sheet-body') || root.parentElement; if (b) b.scrollTop = 0; };

    /* ---- vista 1: tutto il campo ---- */
    const fieldHTML = () => {
      const on = !!(settings.duel && settings.duel.enh), both = !!(settings.duel && settings.duel.both);
      const zone = (s, sec, i, label) => {
        const x = sec === 'fz' ? B[s].fz : B[s][sec][i];
        const pos = x ? (sec === 'mz' ? { 1: 'ATK', 4: 'DEF', 8: 'COP' }[x.pos] : sec === 'sz' && isFd(x) ? 'COP' : '') : '';
        return `<button class="sb-slot sbf${x ? ' full' : ''}${sec === 'fz' ? ' fzone' : ''}" data-at="${s}|${sec}|${i}" aria-label="${label}">${x ? img(s, x.id) : `<i>${label}</i>`}${pos ? `<b class="sb-pos${isFd(x) ? ' fd' : ''}">${pos}</b>` : ''}</button>`;
      };
      const pile = (s, sec, label) => {
        const l = B[s][sec], top = l[l.length - 1];
        return `<button class="sb-slot sbf pile${l.length ? ' full' : ''}" data-at="${s}|${sec}|0" aria-label="${label}">${l.length ? img(s, sbId(top)) : ''}<i>${label}</i>${l.length ? `<em>${l.length}</em>` : ''}</button>`;
      };
      const row = (s, rev) => {
        const monsters = [zone(s, 'fz', 0, 'Terreno'), ...[0, 1, 2, 3, 4].map(i => zone(s, 'mz', i, 'Mostro')), pile(s, 'gy', 'Cimitero')];
        const spells = ['<span></span>', ...[0, 1, 2, 3, 4].map(i => zone(s, 'sz', i, 'M/T')), pile(s, 'rem', 'Bandite')];
        return rev ? [...spells.reverse(), ...monsters.reverse()].join('') : [...monsters, ...spells].join('');
      };
      const hand = s => `<button class="sbf-hand" data-at="${s}|hand|0"><b>Mano</b>${B[s].hand.length ? B[s].hand.map(id => img(s, id)).join('') : '<small>5 carte a caso · tocca per sceglierle</small>'}</button>`;
      const who = (s, t) => `<div class="sbf-who"><b>${t}</b><button data-at="${s}|lp|0">LP ${B[s].lp} ✎</button></div>`;
      return `<h2>🔬 Modalità Sperimentale</h2>
        <p class="muted small" style="margin-top:0">Tocca una zona per aggiungere, cambiare o togliere carte.</p>
        <div class="sbf-wrap">
          ${who('opp', 'Avversario')}${hand('opp')}
          <div class="sbf-grid opp">${row('opp', true)}</div>
          <div class="sbf-grid">${row('mine', false)}</div>
          ${hand('mine')}${who('mine', 'Tu')}
        </div>
        <button class="sb-enh${on ? ' on' : ''}" id="sbEnh" role="switch" aria-checked="${on}"><span><b>⚔️ Duella Enhanced</b><small>La battaglia si ferma a ogni passo, compresi i tempi del Damage Step, e ti mostra cosa si può attivare.</small></span><em>${on ? 'ON' : 'OFF'}</em></button>
        <button class="sb-enh${both ? ' on' : ''}" id="sbBoth" role="switch" aria-checked="${both}"><span><b>🎭 Decido io per l'avversario</b><small>Nel tuo turno le risposte dell'avversario (catene, effetti, bersagli) le scegli tu: utile per provare replay e catene particolari.</small></span><em>${both ? 'ON' : 'OFF'}</em></button>
        <div class="row-btns"><button class="btn" id="sbClear">${undoAll ? '↶ Ripristina' : '🧹 Svuota tutto'}</button><button class="btn primary" id="sbGo">Inizia il duello</button></div>`;
    };

    /* ---- vista 2: una zona ---- */
    const SEC = { hand: 'Mano', gy: 'Cimitero', rem: 'Carte bandite', mz: 'Zona Mostri', sz: 'Zona Magie/Trappole', fz: 'Magia Terreno', lp: 'Life Points' };
    const fits = c => {
      const k = kind(c), sec = at.sec;
      return sec === 'hand' ? !isExtraCard(c) : sec === 'mz' ? k === 'monster' : sec === 'sz' ? k === 'spell' || k === 'trap' : sec === 'fz' ? k === 'field' : true;
    };
    const chosenHTML = () => {
      const { side: s, sec } = at, b = B[s];
      const item = (x, i) => {
        const c = cardOf(s, sbId(x)), o = x && typeof x === 'object' ? x : {};
        const proc = sec !== 'hand' && sec !== 'sz' && sec !== 'fz' && needsProc(c) && !(sec === 'rem' && isFd(o));
        return `<div class="sb-item"><div class="sb-slot full">
          <button class="sb-look" data-look="${c.id}" aria-label="Leggi ${esc(c.name)}">${img(s, c.id)}</button>
          <button class="sb-x" data-rm="${i}" aria-label="Togli ${esc(c.name)}">✕</button></div>
          ${sec === 'rem' ? `<button class="sb-tag${isFd(o) ? ' fd' : ''}" data-fd="${i}">${isFd(o) ? 'Coperta' : 'Scoperta'}</button>` : ''}
          ${proc ? `<button class="sb-tag ${o.np ? 'no' : 'ok'}" data-proc="${i}">${o.np ? '✗ Non evocato' : '✓ Evocato'}</button>` : ''}</div>`;
      };
      const list = isList(sec) ? b[sec] : [single()].filter(Boolean);
      const anyProc = sec !== 'hand' && list.some(x => needsProc(cardOf(s, sbId(x))));
      return `${list.length ? `<div class="sb-list">${list.map(item).join('')}</div>` : `<p class="muted small">${sec === 'hand' ? 'Nessuna carta scelta: se ne pescano 5 a caso.' : 'Vuota.'}</p>`}
        ${anyProc ? '<p class="muted small">Evocato o no: un mostro Extra Deck, Rituale o "non può essere Evocato Normalmente" si può rianimare solo se era stato evocato correttamente. Tocca l\'etichetta per cambiare.</p>' : ''}`;
    };
    const posHTML = () => {
      const { sec } = at, x = isList(sec) ? null : single();
      const opts = sec === 'mz' ? [[1, 'Attacco'], [4, 'Difesa'], [8, 'Coperto']] : sec === 'sz' ? (x ? [] : [[null, 'Automatica']]).concat([[1, 'Scoperta'], [0xA, 'Coperta']])
        : sec === 'rem' ? [[1, 'Scoperta'], [8, 'Coperta']] : null;
      if (!opts) return '';
      const cur = x ? x.pos : sec === 'mz' ? posM : sec === 'sz' ? posS : remFd ? 8 : 1;
      return `<div class="seg sb-posq" id="sbPos"><b>${x ? 'Posizione:' : 'Prossima carta:'}</b>${opts.map(([v, l]) => `<button data-pos="${v}" class="${v === cur ? 'on' : ''}">${l}</button>`).join('')}</div>`;
    };
    const gridHTML = () => {
      const s = at.side;
      return pools[s].filter(e => fits(e.card)).map(e => {
        const left = e.qty - sbUsed(B[s], e.card.id);
        return `<button class="th-card${left > 0 ? '' : ' none'}" data-id="${e.card.id}"${left > 0 ? '' : ' disabled'}>
          <img src="${esc(e.card.small)}" alt="" loading="lazy"><em>${Math.max(0, left)}/${e.qty}</em>${e.ext ? '<i class="sb-ext">fuori deck</i>' : ''}<span>${esc(e.card.name)}</span></button>`;
      }).join('') || '<p class="muted small">Nessuna carta adatta nel deck: cercala qui sopra.</p>';
    };
    const editHTML = () => {
      const { side: s, sec, i } = at, b = B[s];
      const title = `${SEC[sec]}${sec === 'mz' || sec === 'sz' ? ' ' + (i + 1) : ''}`;
      const head = `<div class="sb-head"><button class="btn" data-back>‹ Campo</button><h2>${title}<small>${s === 'mine' ? 'Tu' : 'Avversario'}${isList(sec) ? ` · ${b[sec].length}/${MAX[sec]}` : ''}</small></h2></div>`;
      if (sec === 'lp') return `${head}<div class="sb-lp"><label>Life Points <input id="sbLp" type="number" inputmode="numeric" min="1" max="999999" step="100" value="${b.lp}"></label>
        <div class="sb-lpq">${[8000, 4000, 2000, 1000, 500, 100].map(v => `<button data-lp="${v}">${v}</button>`).join('')}</div></div>`;
      return `${head}<div id="sbChosen">${chosenHTML()}</div>${isList(sec) && b[sec].length > 1 ? '<button class="btn sb-empty" data-empty>🧹 Svuota questa zona</button>' : ''}${posHTML()}
        <label class="lbl">Cerca qualsiasi carta, anche fuori dal deck</label>
        <label class="searchbox"><span data-icon="search"></span><input id="sbQ" type="search" placeholder="Nome della carta…" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search" value="${esc(q)}"></label>
        <div class="th-grid" id="sbRes"></div>
        <label class="lbl">Dal deck: ${esc((s === 'mine' ? mine : opp).name)}</label>
        <div class="th-grid" id="sbGrid">${gridHTML()}</div>`;
    };

    const draw = () => {
      const keep = at && $('#sbRes') ? $('#sbRes') : null;   // i risultati della ricerca restano mentre aggiungi carte
      root.innerHTML = at ? editHTML() : fieldHTML();
      root.querySelectorAll('[data-icon]').forEach(e => { e.innerHTML = icon(e.dataset.icon); });
      if (keep && $('#sbRes')) $('#sbRes').replaceWith(keep);
    };
    const open = (side, sec, i) => { at = { side, sec, i }; q = ''; qTok++; root.innerHTML = ''; draw(); toTop(); };
    const back = () => { at = null; qTok++; draw(); toTop(); };
    const place = id => {
      const { side: s, sec } = at, b = B[s], c = cardOf(s, id);
      if (isList(sec)) {
        if (b[sec].length >= MAX[sec]) return toast(`Al massimo ${MAX[sec]} carte`);
        b[sec].push(sec === 'rem' ? { id: +id, pos: remFd ? 8 : 1 } : +id);
        return changed();
      }
      const cont = /continuous|equip/i.test(String(c.type || ''));
      setSingle({ id: +id, pos: sec === 'mz' ? posM : sec === 'fz' ? 1 : posS !== null ? posS : kind(c) === 'trap' || !cont ? 0xA : 1 });
      at = null; qTok++; changed(); toTop();   // zona singola: si torna a vedere il campo
    };

    // ricerca tra tutte le carte
    let qTimer = null, qTok = 0;
    const runQ = async () => {
      const tok = ++qTok, res = $('#sbRes');
      if (!res || !at) return;
      const text = q.trim();
      if (text.length < 2) { res.innerHTML = ''; return; }
      res.innerHTML = '<p class="muted small">Cerco…</p>';
      try {
        const all = (await searchCards(text, 'modern')).filter(c => c.game !== 'mtg');
        if (tok !== qTok || !at) return;
        const list = all.filter(fits).slice(0, 30);
        res.innerHTML = list.map(c => `<button class="th-card" data-qid="${c.id}"><img src="${esc(c.small)}" alt="" loading="lazy"><span>${esc(c.name)}</span></button>`).join('')
          || `<p class="muted small">${all.length ? 'Le carte trovate non vanno in questa zona.' : 'Nessuna carta trovata.'}</p>`;
        res._list = list;
      } catch { if (tok === qTok) res.innerHTML = '<p class="muted small">Serve la connessione per cercare.</p>'; }
    };
    root.oninput = e => { if (e.target.id === 'sbQ') { q = e.target.value; clearTimeout(qTimer); qTimer = setTimeout(runQ, 350); } };
    const setLp = v => { B[at.side].lp = v > 0 ? Math.min(999999, Math.round(v)) : 8000; };
    root.onchange = e => { if (e.target.id === 'sbLp' && at) { setLp(+e.target.value); changed(); } };
    root.onclick = e => {
      const hit = sel => e.target.closest(sel);
      let x;
      if ((x = hit('[data-at]'))) { const [s, sec, i] = x.dataset.at.split('|'); return open(s, sec, +i); }
      if (hit('[data-back]')) return back();
      if (hit('#sbGo')) { save(); dismissSheet(); return resolve({ mine: B.mine, opp: B.opp }); }
      if (hit('#sbEnh')) { settings.duel = Object.assign({}, settings.duel, { enh: !(settings.duel && settings.duel.enh) }); saveJSON(KEY_SETTINGS, settings); return draw(); }
      if (hit('#sbBoth')) { settings.duel = Object.assign({}, settings.duel, { both: !(settings.duel && settings.duel.both) }); saveJSON(KEY_SETTINGS, settings); return draw(); }
      if (hit('#sbClear')) {
        if (undoAll) { const u = undoAll; B.mine = u.mine; B.opp = u.opp; changed(); return toast('Situazione ripristinata'); }
        const old = { mine: B.mine, opp: B.opp };
        for (const s of ['mine', 'opp']) B[s] = Object.assign(SB_EMPTY(), { pool: B[s].pool });
        save(); undoAll = old; draw();
        return toast('Tutto svuotato');
      }
      if (!at) return;
      const { side: s, sec } = at, b = B[s];
      if ((x = hit('[data-lp]'))) { setLp(+x.dataset.lp); return changed(); }
      if (hit('[data-empty]')) { b[sec] = []; return changed(); }
      if ((x = hit('[data-rm]'))) { if (isList(sec)) b[sec].splice(+x.dataset.rm, 1); else setSingle(null); return changed(); }
      if ((x = hit('[data-look]'))) return openCardPeek(cardOf(s, +x.dataset.look));
      if ((x = hit('[data-fd]'))) { const r = b.rem[+x.dataset.fd]; r.pos = isFd(r) ? 1 : 8; return changed(); }
      if ((x = hit('[data-proc]'))) {
        const i = +x.dataset.proc;
        if (sec === 'gy') { const g = b.gy[i]; b.gy[i] = g && g.np ? sbId(g) : { id: sbId(g), np: true }; }
        else { const r = sec === 'rem' ? b.rem[i] : single(); if (r.np) delete r.np; else r.np = true; }
        return changed();
      }
      if ((x = hit('[data-pos]'))) {
        const v = x.dataset.pos === 'null' ? null : +x.dataset.pos, c = isList(sec) ? null : single();
        if (c) { c.pos = v; return changed(); }
        if (sec === 'mz') posM = v; else if (sec === 'sz') posS = v; else remFd = v === 8;
        return draw();
      }
      if ((x = hit('[data-qid]'))) {
        const c = ($('#sbRes')._list || []).find(y => +y.id === +x.dataset.qid);
        if (!c) return;
        const inDeck = pools[s].find(y => +y.card.id === +c.id);
        if (inDeck && inDeck.qty - sbUsed(b, c.id) <= 0) return toast('Hai già usato tutte le copie disponibili');
        if (!inDeck) { const sc = slimCard(c); b.pool.push(sc); addPool(s, sc); }
        return place(c.id);
      }
      if ((x = hit('#sbGrid .th-card')) && !x.disabled) return place(x.dataset.id);
    };
    draw();
  });
}

/* impostazioni grafiche del duello (campo, sfondo, qualità, vista): nelle Impostazioni (ingranaggio in alto a destra) */
function duelGfxHTML() {
  const ds = settings.duel || {};
  const seg = (id, key, list, cur) => `<div class="seg" id="${id}">${list.map(([k, l]) => `<button data-${key}="${k}"${k === cur ? ' class="on"' : ''}>${l}</button>`).join('')}</div>`;
  return `
    <label class="lbl">Campo di battaglia</label>
    <div class="arena-row" id="duelArena">${[...Object.entries(ARENAS), ['random', { name: 'Casuale', icon: '🎲', bg: '' }]].map(([k, a]) => `
      <button class="arena-pick${k === (ds.arena || 'classic') ? ' on' : ''}" data-arena="${k}" style="${a.bg ? `background:${a.bg}` : ''}">
        <span class="ap-icon">${a.icon}</span><span class="ap-name">${a.name}</span></button>`).join('')}</div>
    <div class="seg" id="duelBg" style="margin-top:6px">${[['fixed', 'Campo scelto'], ['field', '🏞 Cambia con la Magia Terreno']].map(([k, l]) => `<button data-bg="${k}"${k === (ds.fieldBg || 'fixed') ? ' class="on"' : ''}>${l}</button>`).join('')}</div>
    <p class="muted small" style="margin-top:4px">Con "Cambia con la Magia Terreno", quando una Magia Terreno è attiva lo sfondo diventa la sua illustrazione; senza Magia Terreno resta il campo scelto qui sopra.</p>
    <label class="lbl">Qualità grafica</label>
    ${seg('duelGfx', 'gx', [['high', '✨ Alta'], ['medium', 'Media'], ['low', 'Bassa']], ds.gfx || 'high')}
    <p class="muted small" id="duelGfxInfo"></p>
    <label class="lbl">Vista del campo</label>
    ${seg('duelPersp', 'vw', [['3d', '🧊 3D'], ['flat', 'Piatta']], ds.view || '3d')}
`;
}
function bindDuelGfx() {
  const set = o => { settings.duel = Object.assign({}, settings.duel, o); saveJSON(KEY_SETTINGS, settings); };
  const pickIn = (sel, sub, fn) => { $(sel).onclick = e => { const b = e.target.closest(sub); if (!b) return; [...$(sel).children].forEach(x => x.classList.toggle('on', x === b)); fn(b); }; };
  const GFX_INFO = {
    high: 'Tutti gli effetti: evocazioni con l\'effetto del loro tipo (Synchro, Xyz, Link, Fusione, Rituale), striscia con l\'illustrazione per i mostri importanti, carte che si spezzano quando lasciano il campo, sfondi animati.',
    medium: 'Gli effetti di sempre: animazioni di attacco, catene, negazioni e sfondi animati, senza gli extra della grafica Alta.',
    low: 'Più leggera per la batteria: sfondi fermi, bagliori fissi, niente sfocature né scie. Le informazioni restano tutte.'
  };
  const showGfxInfo = () => { const b = $('#duelGfx .on'); $('#duelGfxInfo').textContent = GFX_INFO[b ? b.dataset.gx : 'high']; };
  showGfxInfo();
  pickIn('#duelArena', '.arena-pick', b => set({ arena: b.dataset.arena }));
  pickIn('#duelBg', 'button', b => set({ fieldBg: b.dataset.bg }));
  pickIn('#duelGfx', 'button', b => { set({ gfx: b.dataset.gx }); showGfxInfo(); });
  pickIn('#duelPersp', 'button', b => set({ view: b.dataset.vw }));
}

/* scheda Ruling: regole Edison e moderne (guida in un file a parte, caricata quando serve) */
function openRulesGuide(fmt) {
  if (fmt === 'edison' || fmt === 'modern') settings.rulesFmt = fmt;
  closeSheet();
  settings.game = 'ygo';
  homeTab = settings.tab = 'rules';
  saveJSON(KEY_SETTINGS, settings);
  renderHome();
  scrollTo(0, 0);
}
async function renderRules() {
  const pane = $('#paneRules');
  const fmt = settings.rulesFmt === 'modern' ? 'modern' : 'edison';
  pane.innerHTML = `<div class="seg rules-seg" id="rulesFmt"><button data-f="edison" class="${fmt === 'edison' ? 'on' : ''}">Edison</button><button data-f="modern" class="${fmt === 'modern' ? 'on' : ''}">Moderno</button></div>
    <div id="rulesBody"><p class="muted small">Carico la guida…</p></div>`;
  $('#rulesFmt').onclick = e => {
    const b = e.target.closest('[data-f]');
    if (!b || b.dataset.f === fmt) return;
    settings.rulesFmt = b.dataset.f; saveJSON(KEY_SETTINGS, settings); renderRules();
  };
  try {
    const m = await import('./rules-guide.js');
    if (homeTab !== 'rules') return;
    const decksOf = ed => data.decks.filter(d => !isMtg(d) && (fmtOf(d) === 'edison') === ed)
      .map(d => ({ name: d.name, ids: new Set([...(d.main || []), ...(d.extra || []), ...(d.side || [])].map(e => +e.card.id)) }));
    const body = $('#rulesBody');
    body.innerHTML = m.rulesGuideHTML(decksOf(true), decksOf(false), fmt);
    guideCardZoom(body);
  } catch { $('#rulesBody').innerHTML = '<p class="muted small">Guida non disponibile offline: riprova con la connessione.</p>'; }
}
/* carte negli esempi della guida: anteprima al passaggio del mouse (PC), tocco lungo o tocco (telefono) */
const guideCards = new Map();
async function guideCardZoom(sh) {
  const chips = [...sh.querySelectorAll('.rg-card[data-gc]')];
  const ids = [...new Set(chips.map(e => +e.dataset.gc))];
  // prima le carte dei tuoi deck (testo già nella tua lingua, anche offline), poi il database online
  for (const d of data.decks) for (const sec of ['main', 'extra', 'side']) for (const e of d[sec] || [])
    if (e.card && ids.includes(+e.card.id) && e.card.desc && !guideCards.has(+e.card.id)) guideCards.set(+e.card.id, e.card);
  const reg = () => chips.forEach(e => { const c = guideCards.get(+e.dataset.gc); if (c) { hoverReg.set(String(c.id), c); e.dataset.hc = c.id; } });
  reg();
  const miss = ids.filter(id => !guideCards.has(id));
  if (miss.length && navigator.onLine) {
    try {
      const got = await fetchLang(miss, settings.lang);
      const still = miss.filter(id => !got.has(id));
      if (still.length && settings.lang !== 'en') (await fetchLang(still, 'en')).forEach((c, id) => got.set(id, c));
      got.forEach((c, id) => { if (miss.includes(+id)) guideCards.set(+id, { ...c, id: +id }); });
    } catch { /* offline: resta l'immagine piccola */ }
    reg();
  }
  const body = sh.querySelector('.sheet-body') || sh;
  if (body.dataset.gcz) return;
  body.dataset.gcz = '1';
  const peek = el => {
    const id = +el.dataset.gc;
    const c = guideCards.get(id) || { id, name: el.textContent.trim(), small: el.querySelector('img')?.src || '', img: `https://images.ygoprodeck.com/images/cards/${id}.jpg`, desc: '' };
    if (navigator.vibrate) { try { navigator.vibrate(12); } catch { /* niente vibrazione */ } }
    openCardPeek(c);
  };
  let t = null, xy = null, fired = false;
  body.addEventListener('pointerdown', e => {
    const el = e.target.closest('.rg-card[data-gc]');
    if (!el || e.pointerType === 'mouse') return;
    fired = false; xy = [e.clientX, e.clientY]; noSelect(true);
    clearTimeout(t); t = setTimeout(() => { fired = true; peek(el); }, 400);
  });
  body.addEventListener('pointermove', e => { if (xy && Math.hypot(e.clientX - xy[0], e.clientY - xy[1]) > 10) { clearTimeout(t); xy = null; } });
  ['pointerup', 'pointercancel'].forEach(ev => body.addEventListener(ev, () => { clearTimeout(t); xy = null; noSelect(false); }));
  body.addEventListener('scroll', () => clearTimeout(t), { passive: true });
  body.addEventListener('contextmenu', e => { if (e.target.closest('.rg-card')) e.preventDefault(); });
  // un tocco normale (o un clic) apre lo stesso la carta
  body.addEventListener('click', e => {
    const el = e.target.closest('.rg-card[data-gc]');
    if (!el) return;
    if (fired) { fired = false; return; }
    peek(el);
  });
}

function renderDuelSetup() {
  const decks = data.decks.filter(d => !isMtg(d) && duelDeckCards(d).length);
  const pane = $('#paneDuel');
  if (!decks.length) {
    pane.innerHTML = `<div class="empty"><b>Nessun deck pronto</b><span>Crea un deck Yu-Gi-Oh! nella scheda Deck, poi torna qui per provarlo in duello.</span></div>`;
    return;
  }
  const ds = settings.duel || {};
  const pick = { mine: decks.find(d => d.id === ds.mine) || decks[0] };
  pick.opp = decks.find(d => d.id === ds.opp) || pick.mine;
  const seg = (id, key, list, cur) => `<div class="seg" id="${id}">${list.map(([k, l]) => `<button data-${key}="${k}"${k === cur ? ' class="on"' : ''}>${l}</button>`).join('')}</div>`;
  const tile = side => {
    const d = pick[side], c = duelDeckCover(d);
    return `<button class="deck-pick ${side}" data-side="${side}">
      <span class="dp-art">${c ? `<img src="${esc(c.crop || c.img || c.small)}" alt="" data-fb="${esc(c.small || '')}">` : ''}</span>
      <span class="dp-who">${side === 'mine' ? 'Il tuo deck' : 'Avversario'}</span>
      <span class="dp-info"><b>${esc(d.name)}</b><span class="dp-counts">${duelCounts(d)}<i>Main-Extra-Side</i></span></span>
      <span class="dp-change">Cambia</span>
    </button>`;
  };
  pane.innerHTML = `<div class="duel-setup">
    <p class="muted">Gioca un duello con le regole applicate in automatico dal motore di EDOPro, contro la CPU.</p>
    <div class="vs-wrap">${tile('mine')}<div class="vs-mid"><div class="vs">VS</div><button class="vs-swap" id="duelSwap" title="Inverti i deck" aria-label="Inverti i deck"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M7 7h11l-3-3M17 17H6l3 3" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg><span>Inverti</span></button></div>${tile('opp')}</div>
    <div class="duel-opts">
      <label class="lbl">Avversario (CPU)</label>
      ${seg('duelAi', 'ai', [['off', 'Fermo'], ['easy', 'Facile'], ['normal', 'Normale'], ['hard', 'Difficile']], ds.ai || 'normal')}
      <p class="muted small" id="duelAiInfo"></p>
      <label class="lbl">Velocità della CPU</label>
      ${seg('duelSpeed', 'sp', [['slow', 'Lenta'], ['normal', 'Normale'], ['fast', 'Veloce']], ds.speed || 'slow')}
      <label class="lbl">Chi inizia</label>
      ${seg('duelFirst', 'f', [['me', 'Tu'], ['opp', 'Avversario'], ['random', '🎲 Roll the Dice']], ds.first || 'me')}
      <label class="lbl">Modalità</label>
      ${seg('duelMode', 'md', [['normal', 'Normale'], ['test', '🧪 Test: mani'], ['sandbox', '🔬 Sperimentale']], ds.mode || 'normal')}
      <p class="muted small" id="duelModeInfo"></p>
      <label class="lbl">Pescata nella Draw Phase</label>
      ${seg('duelDraw', 'dr', [['manual', '👆 Tocca per pescare'], ['auto', 'Automatica']], settings.manualDraw === false ? 'auto' : 'manual')}
      <label class="lbl">Risposte in catena</label>
      ${seg('duelChain', 'cm', [['auto', 'Auto'], ['always', 'Manuale'], ['never', 'Mai']], ['auto', 'always', 'never'].includes(settings.chainMode) ? settings.chainMode : 'auto')}
      <p class="muted small" id="duelChainInfo"></p>
    </div>
    <button class="btn primary big" id="duelStart">Inizia il duello</button>
    <button class="btn duel-replays" id="duelReplays">🎬 Replay delle ultime partite</button>
    <p class="muted small">La prima volta vengono scaricati circa 10 MB (motore, database ed effetti delle carte), poi restano sul dispositivo.</p>
    <div class="offline-row"><button class="btn offline-btn" id="duelOffline">✈️ Prepara per giocare offline</button>${settings.duelOffline ? '<button class="btn offline-del" id="duelOfflineDel" title="Rimuovi i dati offline">🗑 Rimuovi</button>' : ''}</div>
    <p class="muted small" id="duelOfflineInfo">${settings.duelOffline ? `Pronto offline dal ${new Date(settings.duelOffline.at).toLocaleDateString('it-IT')} per ${settings.duelOffline.decks} deck (${settings.duelOffline.cards} carte). Se aggiungi deck o carte, ripetilo.` : 'Scarica tutto il necessario per duellare senza internet (aereo, metro…) con i tuoi deck attuali.'}</p>
  </div>`;

  const AI_INFO = {
    off: 'Pesca e passa il turno: ideale per provare le combo con calma.',
    easy: "Evoca, attiva gli effetti e attacca, ma con scelte semplici e un po' a caso.",
    normal: 'Gioca prima i searcher e le carte che fanno partire la combo, cerca dal Deck le carte giuste, tiene gli hand trap per il tuo turno e li usa sulle tue giocate importanti, attacca per chiudere il duello.',
    hard: 'Come Normale, ma prima di ogni scelta (mosse, carte da cercare, effetti) prova le alternative sul motore e sceglie quella che a fine turno lascia il campo migliore: fa combo complete. Pensa al massimo 2,5 secondi per mossa.'
  };
  const showAiInfo = () => { const b = $('#duelAi .on'); $('#duelAiInfo').textContent = AI_INFO[b ? b.dataset.ai : 'normal']; };
  showAiInfo();
  $('#duelSwap').onclick = () => {
    settings.duel = Object.assign({}, settings.duel, { mine: pick.opp.id, opp: pick.mine.id });
    saveJSON(KEY_SETTINGS, settings);
    playSfx('tap');
    renderDuelSetup();
    const w = $('#paneDuel .vs-wrap');
    if (w) { w.classList.add('swapped'); setTimeout(() => w.classList.remove('swapped'), 450); }
  };
  const CHAIN_INFO = {
    auto: "Ti chiedo di rispondere quando l'avversario evoca, attiva un effetto o attacca, per i tuoi effetti innescati e dopo una tua evocazione (hai tu la priorità).",
    always: 'Come la modalità manuale di Master Duel: mi fermo a ogni occasione in cui puoi rispondere, anche alle tue attivazioni e a ogni fase.',
    never: 'Non ti chiedo mai di rispondere in catena (gli effetti obbligatori restano).'
  };
  const showChainInfo = () => { $('#duelChainInfo').textContent = CHAIN_INFO[$('#duelChain .on') ? $('#duelChain .on').dataset.cm : 'auto']; };
  showChainInfo();
  const MODE_INFO = {
    normal: 'Duello normale: mani pescate a caso, 8000 Life Points.',
    test: "Scegli le 5 carte della tua mano iniziale e di quella dell'avversario.",
    sandbox: "Prepari tutto: Life Points di partenza, carte in mano (fino a 10), mostri, Magie/Trappole e Magia Terreno già sul campo, carte nel Cimitero e bandite, per te e per l'avversario. Da lì puoi accendere anche la Duella Enhanced."
  };
  const showModeInfo = () => { const b = $('#duelMode .on'); $('#duelModeInfo').textContent = MODE_INFO[b ? b.dataset.md : 'normal'] || ''; };
  showModeInfo();
  $('#duelMode').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    [...$('#duelMode').children].forEach(x => x.classList.toggle('on', x === b));
    settings.duel = Object.assign({}, settings.duel, { mode: b.dataset.md });
    saveJSON(KEY_SETTINGS, settings);
    showModeInfo();
  };
  $('#duelDraw').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    [...$('#duelDraw').children].forEach(x => x.classList.toggle('on', x === b));
    settings.manualDraw = b.dataset.dr === 'manual';
    saveJSON(KEY_SETTINGS, settings);
  };
  $('#duelChain').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    [...$('#duelChain').children].forEach(x => x.classList.toggle('on', x === b));
    settings.chainMode = b.dataset.cm;
    saveJSON(KEY_SETTINGS, settings);
    showChainInfo();
  };
  ['#duelAi', '#duelSpeed', '#duelFirst'].forEach(sel => {
    $(sel).onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      [...$(sel).children].forEach(x => x.classList.toggle('on', x === b));
      if (sel === '#duelAi') showAiInfo();
    };
  });
  const saveChoice = () => {
    settings.duel = Object.assign({}, settings.duel, { mine: pick.mine.id, opp: pick.opp.id });
    saveJSON(KEY_SETTINGS, settings);
  };
  // scelta del deck: elenco con miniature
  pane.querySelectorAll('.deck-pick').forEach(btn => {
    btn.onclick = () => {
      const side = btn.dataset.side;
      openSheet(`<h2>${side === 'mine' ? 'Il tuo deck' : "Deck dell'avversario"}</h2>
        <div class="deck-choose">${decks.map(d => {
          const c = duelDeckCover(d);
          return `<button class="dc-row${d.id === pick[side].id ? ' on' : ''}" data-id="${esc(d.id)}">
            <span class="dc-thumb">${c ? `<img src="${esc(c.crop || c.small)}" alt="" loading="lazy">` : ''}</span>
            <span class="dc-txt"><b>${esc(d.name)}</b><small>${duelCounts(d)} <i>Main-Extra-Side</i> · ${FORMATS[fmtOf(d)] ? FORMATS[fmtOf(d)].label : ''}</small></span>
          </button>`;
        }).join('')}</div>
        <button class="btn" id="coverBtn" style="width:100%;margin-top:12px">🖼 Cambia l'immagine di "${esc(pick[side].name)}"</button>
        <button class="btn" id="sleeveBtn" style="width:100%;margin-top:8px">🎴 Sleeve: ${esc(sleeveName(pick[side]))}</button>`, { tall: true });
      document.querySelectorAll('#sheet .dc-row').forEach(r => {
        r.onclick = () => {
          pick[side] = decks.find(d => d.id === r.dataset.id);
          saveChoice();
          dismissSheet();
          renderDuelSetup();
        };
      });
      $('#coverBtn').onclick = () => chooseDuelCover(pick[side]);
      $('#sleeveBtn').onclick = () => chooseSleeve(pick[side]);
    };
  });

  $('#duelOffline').onclick = async () => {
    if (!navigator.onLine) return toast('Serve la connessione per prepararlo');
    const btn = $('#duelOffline'), info = $('#duelOfflineInfo');
    btn.disabled = true;
    const ygo = data.decks.filter(d => !isMtg(d) && duelDeckCards(d).length);
    try {
      const m = await import('./duel.js');
      const r = await m.prepareOffline(ygo.map(d => ({ cards: duelDeckCards(d), names: duelDeckNames(d), versions: deckVersions(d), rules: fmtOf(d) === 'edison' ? 'edison' : 'modern' })), t => { info.textContent = t; });
      // sleeve dei deck: il service worker le salva quando vengono scaricate
      await Promise.all([...new Set(ygo.map(d => sleeveUrl(d.sleeve)).filter(Boolean))].map(u => fetch(u).catch(() => {})));
      // anche il resto dell'app: font e pagine già salvati dal service worker
      settings.duelOffline = { at: Date.now(), decks: ygo.length, cards: r.cards };
      saveJSON(KEY_SETTINGS, settings);
      info.textContent = `✅ Pronto offline: ${ygo.length} deck, ${r.cards} carte${r.failedImages ? ` (${r.failedImages} immagini non scaricate)` : ''}. Puoi duellare anche senza internet.`;
      toast("Simulatore pronto per l'uso offline");
    } catch (e) {
      console.error(e);
      info.textContent = 'Preparazione non riuscita: controlla la connessione e riprova.';
    } finally { btn.disabled = false; }
  };
  const delBtn = $('#duelOfflineDel');
  if (delBtn) delBtn.onclick = async () => {
    if (!confirm('Rimuovere i dati scaricati per giocare offline?' + String.fromCharCode(10, 10) + 'I deck e le combo non vengono toccati. Il prossimo duello online riscaricherà quello che serve (circa 10 MB).')) return;
    delBtn.disabled = true;
    try {
      let freed = 0;
      if (window.caches) {
        // database ed effetti delle carte del simulatore
        if (await caches.delete('combolab-duel')) freed++;
        // immagini grandi e illustrazioni scaricate per il duello (le miniature del deck restano)
        const img = await caches.open('combolab-img');
        for (const req of await img.keys()) if (/images\.ygoprodeck\.com\/images\/cards(_cropped)?\//.test(req.url)) { await img.delete(req); freed++; }
      }
      try { localStorage.removeItem('combolab.duel.dbs'); } catch {}
      delete settings.duelOffline;
      saveJSON(KEY_SETTINGS, settings);
      toast('Dati offline rimossi');
      renderDuelSetup();
    } catch (e) {
      console.error(e);
      toast('Non sono riuscito a rimuovere i dati');
      delBtn.disabled = false;
    }
  };
  $('#duelReplays').onclick = async () => {
    const m = await import('./duel.js');
    m.openReplays();
  };
  $('#duelStart').onclick = async () => {
    const mine = pick.mine, opp = pick.opp;
    const firstSel = $('#duelFirst .on') ? $('#duelFirst .on').dataset.f : 'me';
    const ai = $('#duelAi .on') ? $('#duelAi .on').dataset.ai : 'normal';
    const speed = $('#duelSpeed .on') ? $('#duelSpeed .on').dataset.sp : 'slow';
    const gs = settings.duel || {};
    const arenaSel = gs.arena && (ARENAS[gs.arena] || gs.arena === 'random') ? gs.arena : 'classic';
    const arena = arenaSel === 'random' ? Object.keys(ARENAS).filter(k => k !== 'classic')[Math.floor(Math.random() * (Object.keys(ARENAS).length - 1))] : arenaSel;
    const fieldBg = gs.fieldBg || 'fixed', gfx = gs.gfx || 'high', view3d = gs.view || '3d';
    settings.duel = { mine: mine.id, opp: opp.id, first: firstSel, ai, speed, arena: arenaSel, fieldBg, gfx, view: view3d, enh: !!gs.enh, both: !!gs.both };
    saveJSON(KEY_SETTINGS, settings);
    const btn = $('#duelStart');
    unlockAudio();   // dentro il tocco: su iPhone l'audio si sblocca solo così
    const modeSel = $('#duelMode .on') ? $('#duelMode .on').dataset.md : 'normal';
    const testMode = modeSel === 'test', sandbox = modeSel === 'sandbox';
    settings.duel.mode = modeSel;
    saveJSON(KEY_SETTINGS, settings);
    let hands = { mine: [], opp: [] }, boards = { mine: null, opp: null };
    if (testMode) {
      hands = await pickTestHands(mine, opp);
      if (!hands) return;
    }
    if (sandbox) {
      const sb = await pickSandbox(mine, opp);
      if (!sb) return;
      hands = { mine: sb.mine.hand, opp: sb.opp.hand };
      boards = { mine: sb.mine, opp: sb.opp };
    }
    btn.disabled = true;
    try {
      const m = await import('./duel.js');
      await m.openDuel({ steps: sandbox && !!settings.duel.enh, both: sandbox && !!settings.duel.both, test: testMode || sandbox, sandbox, mine: { name: mine.name, cards: duelDeckCards(mine).concat(sbExtraCodes(boards.mine)), names: { ...duelDeckNames(mine), ...sbExtraNames(boards.mine) }, hand: hands.mine, board: boards.mine, versions: deckVersions(mine), sleeve: mine.sleeve, holo: !!mine.holo }, opp: { name: opp.name, cards: duelDeckCards(opp).concat(sbExtraCodes(boards.opp)), names: { ...duelDeckNames(opp), ...sbExtraNames(boards.opp) }, hand: hands.opp, board: boards.opp, versions: deckVersions(opp), sleeve: opp.sleeve, holo: !!opp.holo }, first: firstSel, ai, speed, arena, gfx, view3d: view3d !== 'flat', fieldArena: fieldBg === 'field', rules: fmtOf(mine) === 'edison' ? 'edison' : 'modern' });
    } catch (e) {
      console.error(e);
      toast('Non riesco ad aprire il duello: controlla la connessione');
    } finally { btn.disabled = false; }
  };
}

/* ---------- sleeve: il retro delle carte, una per deck (d.sleeve) ----------
   Per aggiungerne una: immagine 480x720 in sleeves/<id>.webp e una riga qui.
   Il service worker le tiene in memoria: se cambi un'immagine, usa un id nuovo. */
const SLEEVES = {
  'dark-magician': 'Mago Nero',
  'kuriboh-mago': 'Kuriboh Mago Nero',
  'blue-eyes-ultimate': 'Drago Finale Occhi Blu',
  'toon-ultimate': 'Drago Finale Occhi Blu Toon',
  'red-eyes-metal': 'Drago Nero di Metallo Occhi Rossi',
  'slifer': 'Slifer il Drago del Cielo',
  'ra': 'Il Drago Alato di Ra',
  'summoned-skull': 'Teschio Evocato',
  'summoned-skull-fulmini': 'Teschio Evocato (fulmini)',
  'jinzo': 'Jinzo',
  'cyber-twin': 'Cyber Drago Gemello',
  'ancient-gear': 'Drago Ingranaggio Antico',
  'dreadmaster': 'Dreadmaster',
  'harpie': 'Arpia',
  'solemn-judgment': 'Giudizio Solenne',
  'metamorphosis': 'Metamorfosi'
};
const hasSleeve = id => typeof id === 'string' && Object.prototype.hasOwnProperty.call(SLEEVES, id);
const sleeveUrl = id => hasSleeve(id) ? `sleeves/${id}.webp` : '';
const sleeveName = d => hasSleeve(d.sleeve) ? SLEEVES[d.sleeve] + (d.holo ? ' ✨ holo' : '') : 'classica';
/* retro di una carta: sleeve (anche holo) oppure retro classico; usato nella scelta e nel duello */
function sleeveBackHTML(id, holo, cls = '') {
  const u = sleeveUrl(id);
  return `<span class="back${cls ? ' ' + cls : ''}${u ? ' sleeve' + (holo ? ' holo' : '') : ''}"${u ? ` style="--sl:url('${u}')"` : ''}></span>`;
}
/* scelta della sleeve e dell'effetto holo (d.holo): si salva a ogni tocco, il foglio resta aperto per provarle */
function chooseSleeve(d) {
  openSheet(`<h2>Sleeve di "${esc(d.name)}"</h2>
    <div class="row-btns"><button class="btn" id="holoBtn"></button><button class="btn primary" id="sleeveOk">Fatto</button></div>
    <div class="cover-grid sleeve-grid">${[['', 'Classica'], ...Object.entries(SLEEVES)]
      .map(([id, name]) => `<button data-id="${id}">${sleeveBackHTML(id, false)}<em>${esc(name)}</em></button>`).join('')}</div>`, { tall: true });
  const grid = $('#sheet .sleeve-grid'), holo = $('#holoBtn');
  const draw = () => {
    const cur = hasSleeve(d.sleeve) ? d.sleeve : '';
    grid.querySelectorAll('button').forEach(b => {
      b.classList.toggle('on', b.dataset.id === cur);
      b.setAttribute('aria-pressed', b.dataset.id === cur);
      b.querySelector('.back').classList.toggle('holo', !!d.holo && !!b.dataset.id);
    });
    holo.textContent = `✨ Holo: ${d.holo ? 'sì' : 'no'}`;
    holo.setAttribute('aria-pressed', !!d.holo);
    holo.classList.toggle('holo-on', !!d.holo);
  };
  const changed = () => { d.updated = Date.now(); saveData(); draw(); };
  grid.onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (b.dataset.id) d.sleeve = b.dataset.id; else delete d.sleeve;
    changed();
  };
  holo.onclick = () => { if (d.holo) delete d.holo; else d.holo = true; changed(); };
  $('#sleeveOk').onclick = () => { dismissSheet(); toast(`Sleeve: ${sleeveName(d)}`); };
  draw();
}

/* scelta dell'immagine del deck tra i suoi mostri */
function chooseDuelCover(d) {
  const cards = uniqueDeckCards(d).filter(c => c.crop || c.small);
  openSheet(`<h2>Immagine di "${esc(d.name)}"</h2>
    <div class="cover-grid">${cards.map(c => `<button data-id="${c.id}"${+d.duelCover === +c.id ? ' class="on"' : ''}><img src="${esc(c.crop || c.small)}" alt="" loading="lazy"><span>${esc(c.name)}</span></button>`).join('')}</div>`, { tall: true });
  $('#sheet .cover-grid').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    d.duelCover = +b.dataset.id;
    d.updated = Date.now();
    saveData();
    dismissSheet();
    renderDuelSetup();
    toast('Immagine del deck aggiornata');
  };
}

function renderCombos() {
  const q = norm($('#homeSearch').value.trim());
  const ws = words(q);
  const starterMap = new Map();
  for (const c of data.combos) {
    for (const n of rootsOf(c)) {
      const k = n.card.id;
      if (!starterMap.has(k)) starterMap.set(k, { card: n.card, count: 0 });
      starterMap.get(k).count++;
    }
  }
  if (starterFilter != null && !starterMap.has(starterFilter)) starterFilter = null;

  $('#startersWrap').hidden = starterMap.size === 0;
  $('#starters').innerHTML = [...starterMap.values()]
    .sort((a, b) => b.count - a.count || a.card.name.localeCompare(b.card.name))
    .map(s => `<button class="starter${s.card.id === starterFilter ? ' active' : ''}" data-card="${s.card.id}">
        <img src="${esc(s.card.crop)}" alt="" loading="lazy"><span>${esc(s.card.name)}</span></button>`).join('');

  const list = data.combos
    .filter(c => starterFilter == null || rootsOf(c).some(n => n.card.id === starterFilter))
    .filter(c => !ws.length || nameMatches(c.name, ws) || c.nodes.some(n => nameMatches(n.card.name, ws) || nameMatches(n.card.altName, ws)))
    .sort((a, b) => (b.updated || 0) - (a.updated || 0));

  const el = $('#comboList');
  if (!data.combos.length) {
    el.innerHTML = `<div class="empty"><b>Nessuna combo ancora</b>Tocca <b style="display:inline;color:var(--accent);font-size:inherit">Nuova combo</b> e scegli la carta di partenza.</div>`;
    return;
  }
  if (!list.length) { el.innerHTML = '<div class="empty">Nessuna combo trovata.</div>'; return; }
  el.innerHTML = list.map(c => {
    const roots = rootsOf(c).slice(0, 3);
    const thumbs = roots.length ? roots.map(n => `<img src="${esc(n.card.crop || n.card.small)}" data-fb="${esc(n.card.small)}" alt="" loading="lazy">`).join('') : '<div class="ph"></div>';
    const date = c.updated ? new Date(c.updated).toLocaleDateString('it-IT', { day: 'numeric', month: 'short' }) : '';
    const deck = deckById(c.deckId);
    return `<div class="combo-item" data-id="${c.id}">
      <div class="thumbs">${thumbs}</div>
      <div class="ci-text"><b>${esc(c.name)}</b><small>${c.nodes.length} carte · ${c.edges.length} passi${date ? ' · ' + date : ''}</small>${deck ? `<small class="ci-deck">Deck: ${esc(deck.name)}</small>` : ''}</div>
      <button class="icon-btn" data-more aria-label="Opzioni">${icon('more')}</button>
    </div>`;
  }).join('');
}

async function newCombo(deckId) {
  const name = await askText('Nuova combo', `Combo ${data.combos.length + 1}`, 'Crea');
  if (!name) return;
  if (deckId === undefined && data.decks.some(d => !isMtg(d))) deckId = await chooseDeck(null);
  const c = { id: uid(), name, nodes: [], edges: [], deckId: deckId || null, created: Date.now(), updated: Date.now() };
  data.combos.push(c);
  persist();
  openEditor(c.id);
  openSearch('Carta di partenza', card => {
    dismissSheet();
    const n = addNode(card, 0, 0);
    sel = n.id;
    renderGraph(); renderBar(); fitView();
  });
}

function comboMenu(id) {
  const c = data.combos.find(x => x.id === id);
  if (!c) return;
  openSheet(`<h2>${esc(c.name)}</h2><div class="menu">
    <button data-a="open">${icon('edit')} Apri</button>
    <button data-a="rename">${icon('edit')} Rinomina</button>
    <button data-a="dup">${icon('copy')} Duplica</button>
    <button data-a="export">${icon('download')} Esporta</button>
    <button data-a="del" class="danger">${icon('trash')} Elimina</button></div>`);
  $('#sheet .menu').onclick = async e => {
    const a = e.target.closest('button')?.dataset.a;
    if (!a) return;
    if (a === 'open') { dismissSheet(); openEditor(id); }
    else if (a === 'rename') {
      const v = await askText('Rinomina combo', c.name, 'Salva');
      if (v) { c.name = v; c.updated = Date.now(); saveJSON(KEY_DATA, data); renderHome(); }
    }
    else if (a === 'dup') { dismissSheet(); duplicateCombo(c); renderHome(); toast('Combo duplicata'); }
    else if (a === 'export') { dismissSheet(); exportCombos([c], fileName(c.name)); }
    else if (a === 'del') { dismissSheet(); deleteCombo(c); }
  };
}

function duplicateCombo(c) {
  const d = clone(c);
  d.id = uid(); d.name = c.name + ' (copia)'; d.created = d.updated = Date.now();
  data.combos.push(d);
  saveJSON(KEY_DATA, data);
  return d;
}

function deleteCombo(c) {
  if (!confirm(`Eliminare la combo "${c.name}"?`)) return false;
  data.combos = data.combos.filter(x => x.id !== c.id);
  markDeleted('combos', c.id);
  saveJSON(KEY_DATA, data);
  renderHome();
  toast('Combo eliminata');
  return true;
}

/* ---------- Backup ---------- */
const fileBase = s => String(s).replace(/[^\w\- ]+/g, '').trim().replace(/\s+/g, '-') || 'combo';
const fileName = s => fileBase(s) + '.json';

function exportCombos(list, name) { exportData({ combos: list }, name); }

function exportData(obj, name) {
  const payload = { app: 'combolab', version: 2, exported: new Date().toISOString(), combos: obj.combos || [], decks: obj.decks || [] };
  shareFile(JSON.stringify(payload, null, 1), name, 'application/json');
}

async function shareFile(content, name, type) {
  const file = new File([content], name, { type });
  if (isTouch() && navigator.canShare && navigator.canShare({ files: [file] })) {
    try { await navigator.share({ files: [file], title: name }); return; }
    catch (e) { if (e.name === 'AbortError') return; }
  }
  const a = document.createElement('a');
  a.href = URL.createObjectURL(file);
  a.download = name;
  document.body.appendChild(a);
  a.click();
  setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

/* Importa un backup .json (combo e/o deck) oppure un deck .ydk */
function importFile() {
  const inp = document.createElement('input');
  inp.type = 'file';   // niente filtro: su iPhone i .ydk altrimenti non sono selezionabili
  inp.onchange = async () => {
    const f = inp.files[0];
    if (!f) return;
    const text = await f.text();
    if (/\.ydk$/i.test(f.name) || (!/^\s*[[{]/.test(text) && /^\s*[#!](main|extra|side|created)/im.test(text))) {
      await importYdk(text, f.name.replace(/\.[^.]+$/, ''));
      return;
    }
    try {
      const j = JSON.parse(text);
      const combos = Array.isArray(j) ? j : Array.isArray(j.combos) ? j.combos : (j.nodes ? [j] : []);
      const decks = Array.isArray(j.decks) ? j.decks : [];
      const vc = combos.filter(c => c && Array.isArray(c.nodes) && Array.isArray(c.edges));
      const vd = decks.filter(d => d && ['main', 'extra', 'side'].every(s => Array.isArray(d[s])));
      if (!vc.length && !vd.length) throw new Error('vuoto');
      const upsert = (arr, item, defName) => {
        if (!item.id) item.id = uid();
        if (!item.name) item.name = defName;
        item.updated = Date.now();
        const i = arr.findIndex(x => x.id === item.id);
        if (i >= 0) arr[i] = item; else arr.push(item);
      };
      vc.forEach(c => upsert(data.combos, c, 'Combo importata'));
      vd.forEach(d => upsert(data.decks, d, 'Deck importato'));
      saveData();
      renderHome();
      dismissSheet();
      toast([vc.length && `${vc.length} combo`, vd.length && `${vd.length} deck`].filter(Boolean).join(' e ') + ' importati');
    } catch {
      toast('File non valido');
    }
  };
  inp.click();
}

function openSettings() {
  openSheet(`<h2>Impostazioni</h2>
    <label class="lbl">Account e sincronizzazione</label>
    <button class="btn" id="acctBtn" style="width:100%;justify-content:flex-start">${icon('cloud')} ${cloudUser ? esc(cloudUser.email) : 'Accedi per sincronizzare iPhone e PC'}</button>
    <label class="lbl">Temi</label>
    <div id="themePick">
      ${[['ygo', 'Yu-Gi-Oh!'], ['mtg', 'Magic']].map(([g, label]) => `
        <div class="theme-game">${label}</div>
        <div class="theme-row">${Object.entries(THEMES).map(([k, t]) => `
          <button class="theme-sw t-${k}${themeFor(g) === k ? ' on' : ''}" data-g="${g}" data-t="${k}">
            <span class="dots">${t.dots.map(c => `<i style="background:${c}"></i>`).join('')}</span>
            <b>${t.label}</b><small>${t.sub}</small>
          </button>`).join('')}</div>`).join('')}
    </div>
    <label class="lbl">Suoni del duello</label>
    <div class="seg" id="soundSeg">
      <button data-s="1" class="${soundCfg().on ? 'on' : ''}">Attivi</button>
      <button data-s="0" class="${soundCfg().on ? '' : 'on'}">Disattivati</button>
    </div>
    <div class="vol-row"${soundCfg().on ? '' : ' hidden'}>
      <span>${icon('volume')}</span>
      <input type="range" id="soundVol" min="0" max="100" step="5" value="${soundCfg().vol}" aria-label="Volume">
      <b id="soundVolV">${soundCfg().vol}%</b>
    </div>
    <p class="muted small">Se l'iPhone è in modalità silenzioso, i suoni potrebbero non sentirsi.</p>
    <label class="lbl">Lingua delle carte</label>
    <div class="seg" id="langSeg">
      <button data-lang="en" class="${settings.lang === 'en' ? 'on' : ''}">English</button>
      <button data-lang="it" class="${settings.lang === 'it' ? 'on' : ''}">Italiano</button>
    </div>
    <p class="muted small">Consigliato: English (testo originale TCG, disponibile per tutte le carte). La ricerca trova le carte sia col nome inglese sia con quello italiano. Cambiando lingua, anche le carte già salvate vengono aggiornate (le carte senza traduzione italiana restano in inglese).</p>
    <div class="set-sec">⚔️ Duello: grafica e campo</div>
    ${duelGfxHTML()}
    <label class="lbl">Regole</label>
    <button class="btn" id="rulesGuideBtn" style="width:100%;justify-content:flex-start">📖 Guida: regole Edison e moderne, con esempi</button>
    <label class="lbl">Backup</label>
    <div class="row-btns" style="margin-top:4px">
      <button class="btn" id="expAll">${icon('download')} Esporta tutto</button>
      <button class="btn" id="impBtn">${icon('upload')} Importa</button>
    </div>
    <p class="muted small">Le combo sono salvate solo su questo dispositivo. Fai un backup ogni tanto: se elimini l'app dalla schermata Home, i dati vengono cancellati.</p>
    <label class="lbl">Banlist TCG</label>
    <div class="custom-row">
      <p class="muted small" id="banInfo" style="flex:1;margin:0">${banlist ? `Aggiornata il ${new Date(banlist.t).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}` : 'Non ancora scaricata'}</p>
      <button class="btn" id="banRefresh" style="flex:none;min-width:0">${icon('replace')} Aggiorna</button>
    </div>
    <p class="muted small">Viene aggiornata da sola ogni 3 giorni. Limita le copie delle carte Proibite (0), Limitate (1) e Semi-Limitate (2).</p>
    <p class="muted small">Dati e immagini delle carte: YGOPRODeck. App non ufficiale, per uso personale.</p>`);
  $('#acctBtn').onclick = () => openAccount();
  $('#soundSeg').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    settings.sound = Object.assign(soundCfg(), { on: b.dataset.s === '1' });
    saveJSON(KEY_SETTINGS, settings);
    [...$('#soundSeg').children].forEach(x => x.classList.toggle('on', x === b));
    document.querySelector('.vol-row').hidden = !settings.sound.on;
    unlockAudio();
    playSfx('chain');
  };
  $('#soundVol').oninput = e => {
    settings.sound = Object.assign(soundCfg(), { vol: +e.target.value });
    $('#soundVolV').textContent = settings.sound.vol + '%';
  };
  $('#soundVol').onchange = () => { saveJSON(KEY_SETTINGS, settings); unlockAudio(); playSfx('summon'); };
  $('#themePick').onclick = e => {
    const b = e.target.closest('.theme-sw');
    if (!b) return;
    if (b.dataset.g === 'mtg') settings.themeMtg = b.dataset.t; else settings.themeYgo = b.dataset.t;
    saveJSON(KEY_SETTINGS, settings);
    document.querySelectorAll(`#themePick .theme-sw[data-g="${b.dataset.g}"]`).forEach(x => x.classList.toggle('on', x === b));
    // anteprima immediata: mostra il tema appena scelto anche se riguarda l'altro gioco
    document.documentElement.dataset.theme = b.dataset.t;
    const m = document.getElementById('metaTheme');
    if (m) m.setAttribute('content', THEMES[b.dataset.t].meta);
    toast(`Tema ${THEMES[b.dataset.t].label} per ${b.dataset.g === 'mtg' ? 'Magic' : 'Yu-Gi-Oh!'}`);
  };
  $('#banRefresh').onclick = async () => {
    $('#banInfo').textContent = 'Scarico…';
    const ok = await refreshBanlist(true);
    $('#banInfo').textContent = ok
      ? `Aggiornata il ${new Date(banlist.t).toLocaleDateString('it-IT', { day: 'numeric', month: 'long', year: 'numeric' })}`
      : 'Impossibile aggiornare: sei offline?';
  };
  $('#langSeg').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    if (settings.lang === b.dataset.lang) return;
    settings.lang = b.dataset.lang;
    saveJSON(KEY_SETTINGS, settings);
    toast('Aggiorno i testi delle carte…');
    refreshCardTexts();
    [...$('#langSeg').children].forEach(x => x.classList.toggle('on', x === b));
  };
  $('#rulesGuideBtn').onclick = () => openRulesGuide();
  bindDuelGfx();
  $('#expAll').onclick = () => {
    if (!data.combos.length && !data.decks.length) { toast('Niente da esportare'); return; }
    exportData({ combos: data.combos, decks: data.decks }, `combolab-backup-${new Date().toISOString().slice(0, 10)}.json`);
  };
  $('#impBtn').onclick = importFile;
}

/* ---------- Editor ---------- */
let current = null, sel = null, linkFrom = null;
let view = { x: 0, y: 0, k: 1 };
let play = null;   // stato della modalità "Riproduci"

function resetPlayUI() {
  play = null;
  $('#canvas').classList.remove('playing', 'play-end');
  $('#playPanel').hidden = true;
}

const nodeById = id => current.nodes.find(n => n.id === id);

function openEditor(id, push = true) {
  current = data.combos.find(c => c.id === id);
  if (!current) return;
  sel = null; linkFrom = null;
  resetPlayUI();
  $('#linkBanner').hidden = true;
  $('#home').hidden = true;
  $('#deckView').hidden = true;
  $('#editor').hidden = false;
  applyTheme();
  animateIn($('#editor'), 'view-in');
  $('#comboName').value = current.name;
  if (push) history.pushState({ combo: id }, '');
  renderGraph(); renderBar();
  requestAnimationFrame(fitView);
}

function closeEditor() {
  if (!current) return;
  persist();
  current = null; sel = null; linkFrom = null;
  resetPlayUI();
  dismissSheet();
  $('#editor').hidden = true;
  $('#home').hidden = false;
  renderHome();
  animateIn($('#home'), 'view-in');
}

function slimCard(c) {
  const { id, name, altName, type, frame, desc, atk, def, level, linkval, attribute, race, img, small, crop, lang, edison } = c;
  const out = { id, name, altName, type, frame, desc, atk, def, level, linkval, attribute, race, img, small, crop, lang: lang || settings.lang };
  if (edison !== undefined) out.edison = edison;
  if (c.game === 'mtg') {
    const { game, mana, cmc, colors, power, toughness, loyalty, legal } = c;
    Object.assign(out, { game, mana, cmc, colors, power, toughness, loyalty, legal, lang: 'en' });
  }
  return out;
}

function addNode(card, x, y) {
  const n = { id: uid(), card: slimCard(card), x: Math.round(x), y: Math.round(y), note: '' };
  current.nodes.push(n);
  newNodeId = n.id;
  precache(card);
  persist();
  return n;
}

function addEdge(from, to, action, note, meta = {}) {
  const step = current.edges.reduce((m, e) => Math.max(m, e.step || 0), 0) + 1;
  const e = { id: uid(), from, to, action: action || '', note: note || '', step };
  if (meta.kind === 'alt') { e.kind = 'alt'; e.cond = meta.cond || ''; }
  current.edges.push(e);
  persist();
  renderEdges();
}

function deleteNode(id) {
  const n = nodeById(id);
  if (!n || !confirm(`Togliere "${n.card.name}" dalla combo?`)) return false;
  current.nodes = current.nodes.filter(x => x.id !== id);
  current.edges = current.edges.filter(e => e.from !== id && e.to !== id);
  if (sel === id) sel = null;
  persist();
  renderGraph(); renderBar();
  return true;
}

function overlaps(x, y, ignoreId) {
  return current.nodes.some(n => n.id !== ignoreId && Math.abs(n.x - x) < NODE_W + 12 && Math.abs(n.y - y) < NODE_H + 12);
}

/* posizione libera sotto la carta di origine (accanto agli eventuali "fratelli") */
function freeSpotBelow(src) {
  const y = src.y + NODE_H + GAP_Y;
  for (let i = 0; i < 40; i++) {
    const k = i === 0 ? 0 : (i % 2 ? 1 : -1) * Math.ceil(i / 2);
    const x = src.x + k * (NODE_W + GAP_X);
    if (!overlaps(x, y)) return { x, y };
  }
  return { x: src.x, y: y + NODE_H + GAP_Y };
}

function freeSpotNear(x, y) {
  for (let i = 0; i < 60; i++) {
    const cx = x + (i % 6) * (NODE_W + GAP_X) * (i % 2 ? 1 : -1) * 0.5;
    const cy = y + Math.floor(i / 6) * (NODE_H + 30);
    if (!overlaps(cx, cy)) return { x: cx, y: cy };
  }
  return { x, y };
}

/* ---------- Rendering grafo ---------- */
let newNodeId = null;   // l'ultima carta aggiunta compare con un'animazione
function nodeHTML(n) {
  let cls = 'node' + (n.id === newNodeId ? ' node-new' : '') + (n.id === sel ? ' sel' : '') + (n.id === linkFrom ? ' linkfrom' : '');
  if (play) cls += play.onNodes.has(n.id) ? ' pl-on' : play.doneNodes.has(n.id) ? ' pl-done' : ' pl-off';
  return `<div class="${cls}" data-id="${n.id}"${hc(n.card)} style="left:${n.x}px;top:${n.y}px;--fc:${frameColor(n.card.frame)}">
    <div class="art"><img src="${esc(n.card.crop || n.card.small)}" data-fb="${esc(n.card.small)}" alt="" draggable="false"></div>
    <div class="nname">${esc(n.card.name)}</div>${n.note ? `<div class="nnote">${esc(n.note)}</div>` : ''}</div>`;
}

function renderGraph() {
  if (!current) return;
  $('#nodes').innerHTML = current.nodes.map(nodeHTML).join('');
  newNodeId = null;
  $('#emptyHint').hidden = current.nodes.length > 0;
  renderEdges();
}

function updateSelClasses() {
  document.querySelectorAll('#nodes .node').forEach(el => {
    el.classList.toggle('sel', el.dataset.id === sel);
    el.classList.toggle('linkfrom', el.dataset.id === linkFrom);
  });
}

const center = n => ({ x: n.x + NODE_W / 2, y: n.y + NODE_H / 2 });
const OPP = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
const DIRS = { top: { x: 0, y: -1 }, bottom: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } };

/* lato della carta di origine da cui parte la freccia */
function edgeSide(a, b) {
  const ac = center(a), bc = center(b), dx = bc.x - ac.x, dy = bc.y - ac.y;
  if (Math.abs(dy) / NODE_H >= Math.abs(dx) / NODE_W && Math.abs(dy) > NODE_H * 0.5) return dy > 0 ? 'bottom' : 'top';
  return dx > 0 ? 'right' : 'left';
}

function anchor(n, side, off) {
  const c = center(n);
  if (side === 'top') return { x: c.x + off, y: n.y };
  if (side === 'bottom') return { x: c.x + off, y: n.y + NODE_H };
  if (side === 'left') return { x: n.x, y: c.y + off };
  return { x: n.x + NODE_W, y: c.y + off };
}

function edgeGeom(a, b, sa, offA, offB, t) {
  const sb = OPP[sa];
  const p0 = anchor(a, sa, offA), p3 = anchor(b, sb, offB);
  const da = DIRS[sa], db = DIRS[sb];
  const L = Math.max(36, Math.hypot(p3.x - p0.x, p3.y - p0.y) * 0.4);
  const p1 = { x: p0.x + da.x * L, y: p0.y + da.y * L };
  const p2 = { x: p3.x + db.x * L, y: p3.y + db.y * L };
  const u = 1 - t;
  const m = {
    x: u * u * u * p0.x + 3 * u * u * t * p1.x + 3 * u * t * t * p2.x + t * t * t * p3.x,
    y: u * u * u * p0.y + 3 * u * u * t * p1.y + 3 * u * t * t * p2.y + t * t * t * p3.y
  };
  return { p0, p1, p2, p3, m };
}

function renderEdges() {
  if (!current) return;
  const byId = new Map(current.nodes.map(n => [n.id, n]));
  const items = current.edges
    .map(e => ({ e, a: byId.get(e.from), b: byId.get(e.to) }))
    .filter(it => it.a && it.b && it.a !== it.b);

  // distribuisce i punti di attacco quando più frecce escono/entrano dallo stesso lato
  const groups = new Map();
  const push = (node, side, it, key, other) => {
    const k = node.id + side;
    if (!groups.has(k)) groups.set(k, { side, list: [] });
    groups.get(k).list.push({ it, key, coord: (side === 'top' || side === 'bottom') ? center(other).x : center(other).y });
  };
  for (const it of items) {
    it.sa = edgeSide(it.a, it.b);
    push(it.a, it.sa, it, 'offA', it.b);
    push(it.b, OPP[it.sa], it, 'offB', it.a);
  }
  for (const { side, list } of groups.values()) {
    list.sort((p, q) => p.coord - q.coord);
    const span = ((side === 'top' || side === 'bottom') ? NODE_W : NODE_H) * 0.55;
    list.forEach((p, i) => { p.it[p.key] = list.length > 1 ? (i / (list.length - 1) - 0.5) * span : 0; });
  }
  const outN = new Map(), inN = new Map();
  for (const it of items) {
    outN.set(it.a.id, (outN.get(it.a.id) || 0) + 1);
    inN.set(it.b.id, (inN.get(it.b.id) || 0) + 1);
  }

  let paths = '', labels = '';
  for (const it of items) {
    const { e, a, b } = it;
    // l'etichetta va dove le frecce sono più distanti tra loro
    const t = 0.5 + (outN.get(a.id) > 1 ? 0.17 : 0) - (inN.get(b.id) > 1 ? 0.17 : 0);
    const g = edgeGeom(a, b, it.sa, it.offA || 0, it.offB || 0, t);
    const alt = e.kind === 'alt';
    const st = play ? (play.onEdge === e.id ? ' on' : play.doneEdges.has(e.id) ? ' done' : ' off') : '';
    const marker = st === ' on' ? 'arrowOn' : alt ? 'arrowAlt' : 'arrow';
    paths += `<path class="${alt ? 'alt' : ''}${st}" d="M${g.p0.x} ${g.p0.y} C${g.p1.x} ${g.p1.y} ${g.p2.x} ${g.p2.y} ${g.p3.x} ${g.p3.y}" marker-end="url(#${marker})"/>`;
    const cond = alt && e.cond ? `<small class="cond">se ${esc(e.cond)}: </small>` : '';
    const text = e.action || e.note || cond
      ? `<span class="t">${cond}${esc(e.action)}${e.note ? `<small>${e.action ? ' · ' : ''}${esc(e.note)}</small>` : ''}</span>` : '';
    labels += `<div class="elabel${text ? '' : ' bare'}${alt ? ' alt' : ''}${st}" data-id="${e.id}" style="left:${g.m.x}px;top:${g.m.y}px"><span class="step">${alt ? 'B' : ''}${e.step}</span>${text}</div>`;
  }
  $('#edgePaths').innerHTML = paths;
  $('#labels').innerHTML = labels;
}

function applyView() {
  $('#world').style.transform = `translate(${view.x}px, ${view.y}px) scale(${view.k})`;
  const cv = $('#canvas');
  cv.style.backgroundSize = `${24 * view.k}px ${24 * view.k}px`;
  cv.style.backgroundPosition = `${view.x}px ${view.y}px`;
}

function fitView() {
  if (!current) return;
  const cv = $('#canvas').getBoundingClientRect();
  const ns = current.nodes;
  if (!ns.length) { view = { x: cv.width / 2 - NODE_W / 2, y: 60, k: 1 }; applyView(); return; }
  const minX = Math.min(...ns.map(n => n.x)), minY = Math.min(...ns.map(n => n.y));
  const maxX = Math.max(...ns.map(n => n.x + NODE_W)), maxY = Math.max(...ns.map(n => n.y + NODE_H));
  const w = maxX - minX, h = maxY - minY, pad = 32;
  const k = clamp(Math.min((cv.width - pad * 2) / w, (cv.height - pad * 2) / h), 0.3, 1.1);
  view = { k, x: (cv.width - w * k) / 2 - minX * k, y: (cv.height - h * k) / 2 - minY * k };
  applyView();
}

function ensureVisible(n) {
  const cv = $('#canvas').getBoundingClientRect();
  const sx = n.x * view.k + view.x, sy = n.y * view.k + view.y;
  const w = NODE_W * view.k, h = NODE_H * view.k;
  if (sx < 10 || sy < 10 || sx + w > cv.width - 10 || sy + h > cv.height - 10) {
    view.x = cv.width / 2 - (n.x + NODE_W / 2) * view.k;
    view.y = cv.height / 2 - (n.y + NODE_H / 2) * view.k;
    applyView();
  }
}

function zoomAt(p, k) {
  k = clamp(k, 0.25, 2.5);
  const wx = (p.x - view.x) / view.k, wy = (p.y - view.y) / view.k;
  view.k = k; view.x = p.x - wx * k; view.y = p.y - wy * k;
  applyView();
}

/* ---------- Barra inferiore ---------- */
function renderBar() {
  const b = $('#bar');
  const btn = (ic, label, act, cls = '') => `<button class="${cls}" data-act="${act}">${icon(ic)}<span>${label}</span></button>`;
  if (play) {
    const atEnd = play.i >= play.steps.length;
    b.innerHTML = btn('prev', 'Indietro', 'pprev') + btn('close', 'Esci', 'pexit') +
      (atEnd ? btn('play', 'Da capo', 'prestart', 'primary') : btn('next', 'Avanti', 'pnext', 'primary'));
  } else if (sel && !linkFrom) {
    b.innerHTML = btn('next', 'Prossima', 'next', 'primary') + btn('link', 'Collega', 'link') +
      btn('info', 'Dettagli', 'info') + btn('trash', 'Elimina', 'del', 'danger');
  } else {
    b.innerHTML = btn('plus', 'Carta', 'add', 'primary') + btn('play', 'Riproduci', 'play') + btn('board', 'Board', 'board') +
      btn('layout', 'Ordina', 'layout') + btn('fit', 'Adatta', 'fit');
  }
}

function onBar(act) {
  if (act === 'pnext') playGo(play.i + 1);
  else if (act === 'pprev') playGo(play.i - 1);
  else if (act === 'prestart') playGo(0);
  else if (act === 'pexit') stopPlay();
  else if (act === 'play') startPlay();
  else if (act === 'board') openBoard();
  else if (act === 'add') addFreeCard();
  else if (act === 'layout') { if (current.nodes.length) { autoLayout(); toast('Schema riordinato'); } }
  else if (act === 'fit') fitView();
  else if (act === 'next') addNext();
  else if (act === 'link') startLink();
  else if (act === 'info') openNodeSheet(sel);
  else if (act === 'del') deleteNode(sel);
}

/* at: punto dello schema (coordinate del mondo) dove mettere la carta; senza, va al centro dello schermo */
function addFreeCard(at) {
  openSearch(current.nodes.length ? 'Aggiungi carta' : 'Carta di partenza', card => {
    dismissSheet();
    const cv = $('#canvas').getBoundingClientRect();
    const cx = Math.round((at ? at.x : (cv.width / 2 - view.x) / view.k) - NODE_W / 2);
    const cy = Math.round((at ? at.y : (cv.height / 2 - view.y) / view.k) - NODE_H / 2);
    const p = at ? (overlaps(cx, cy) ? freeSpotNear(cx, cy) : { x: cx, y: cy })
      : current.nodes.length ? freeSpotNear(cx, cy) : { x: 0, y: 0 };
    const n = addNode(card, p.x, p.y);
    sel = n.id;
    renderGraph(); renderBar();
    if (current.nodes.length === 1 && !at) fitView(); else ensureVisible(n);
  });
}

function addNext() {
  const src = nodeById(sel);
  if (!src) return;
  openSearch('Prossima carta', card => {
    const p = freeSpotBelow(src);
    const n = addNode(card, p.x, p.y);
    sel = n.id;
    renderGraph(); renderBar(); ensureVisible(n);
    pickAction(src.id, n.id, (action, note, meta) => {
      if (action === null) {             // annullato: togli la carta appena aggiunta
        current.nodes = current.nodes.filter(x => x.id !== n.id);
        sel = src.id;
        persist(); renderGraph(); renderBar();
        return;
      }
      addEdge(src.id, n.id, action, note, meta);
    });
  });
}

function startLink() {
  linkFrom = sel;
  $('#linkBanner').hidden = false;
  updateSelClasses(); renderBar();
}
function cancelLink() {
  linkFrom = null;
  $('#linkBanner').hidden = true;
  updateSelClasses(); renderBar();
}

const pairHTML = (a, b) => `<div class="pair">
  <div class="pc"><img src="${esc(a.card.crop)}" alt=""><span>${esc(a.card.name)}</span></div>${icon('next')}
  <div class="pc"><img src="${esc(b.card.crop)}" alt=""><span>${esc(b.card.name)}</span></div></div>`;

const kindHTML = (kind, cond) => `
  <div class="seg kind" id="kSeg" style="margin-top:10px">
    <button data-k="main" class="${kind !== 'alt' ? 'on' : ''}">Linea principale</button>
    <button data-k="alt" class="${kind === 'alt' ? 'on alt' : ''}">Piano B</button>
  </div>
  <input id="kCond" class="field" placeholder="Condizione (es. l'avversario usa Ash Blossom)" value="${esc(cond)}" autocomplete="off"${kind === 'alt' ? '' : ' hidden'}>`;

function wireKind() {
  let kind = $('#kSeg .on').dataset.k;
  $('#kSeg').onclick = ev => {
    const b = ev.target.closest('button');
    if (!b) return;
    kind = b.dataset.k;
    [...$('#kSeg').children].forEach(x => { x.classList.toggle('on', x === b); x.classList.toggle('alt', x === b && kind === 'alt'); });
    $('#kCond').hidden = kind !== 'alt';
    if (kind === 'alt' && !isTouch()) $('#kCond').focus();
  };
  return () => ({ kind, cond: $('#kCond').value.trim() });
}

/* scelta dell'azione per una nuova freccia. done(action|null, note, {kind, cond}) */
function pickAction(fromId, toId, done) {
  const a = nodeById(fromId), b = nodeById(toId);
  let finished = false;
  const finish = (act, note, meta = {}) => { if (!finished) { finished = true; done(act, note, meta); } };
  openSheet(`<h2>Cosa succede?</h2>${pairHTML(a, b)}${kindHTML('main', '')}
    <input id="pNote" class="field" placeholder="Nota facoltativa (es. dalla mano, OPT)" autocomplete="off">
    <div class="chips" id="pChips">${ACTIONS.map(x => `<button class="chip" data-a="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <div class="custom-row"><input id="pCustom" class="field" placeholder="Altra azione…" autocomplete="off"><button class="btn primary" id="pUse">OK</button></div>
    <div class="row-btns"><button class="btn" id="pSkip">Senza azione</button><button class="btn" id="pCancel">Annulla</button></div>`,
    { onClose: () => finish('', '') });
  const getKind = wireKind();
  const end = act => { const note = $('#pNote').value.trim(), meta = getKind(); dismissSheet(); finish(act, note, meta); };
  $('#pChips').onclick = e => { const c = e.target.closest('.chip'); if (c) end(c.dataset.a); };
  $('#pUse').onclick = () => end($('#pCustom').value.trim());
  $('#pCustom').addEventListener('keydown', e => { if (e.key === 'Enter') end($('#pCustom').value.trim()); });
  $('#pSkip').onclick = () => end('');
  $('#pCancel').onclick = () => { dismissSheet(); finish(null, ''); };
}

function editEdge(id) {
  const e = current.edges.find(x => x.id === id);
  if (!e) return;
  const a = nodeById(e.from), b = nodeById(e.to);
  let chip = ACTIONS.includes(e.action) ? e.action : '';
  openSheet(`<h2>Passo ${e.kind === 'alt' ? 'B' : ''}${e.step}</h2>${pairHTML(a, b)}${kindHTML(e.kind, e.cond || '')}
    <label class="lbl">Azione</label>
    <div class="chips" id="eChips">${ACTIONS.map(x => `<button class="chip${x === chip ? ' on' : ''}" data-a="${esc(x)}">${esc(x)}</button>`).join('')}</div>
    <input id="eCustom" class="field" placeholder="Azione personalizzata" value="${chip ? '' : esc(e.action)}" autocomplete="off">
    <label class="lbl">Nota</label>
    <input id="eNote" class="field" value="${esc(e.note)}" placeholder="es. OPT, costo, condizione…" autocomplete="off">
    <label class="lbl">Numero del passo</label>
    <input id="eStep" class="field" type="number" inputmode="numeric" min="1" value="${e.step}" style="max-width:120px">
    <div class="row-btns"><button class="btn" id="eSwap">${icon('swap')} Inverti</button><button class="btn danger" id="eDel">${icon('trash')} Elimina</button></div>
    <div class="row-btns"><button class="btn primary" id="eSave">Salva</button></div>`);
  $('#eChips').onclick = ev => {
    const c = ev.target.closest('.chip');
    if (!c) return;
    chip = c.classList.contains('on') ? '' : c.dataset.a;
    [...$('#eChips').children].forEach(x => x.classList.toggle('on', x.dataset.a === chip));
    $('#eCustom').value = '';
  };
  $('#eCustom').addEventListener('input', () => {
    if ($('#eCustom').value) { chip = ''; [...$('#eChips').children].forEach(x => x.classList.remove('on')); }
  });
  const getKind = wireKind();
  $('#eSave').onclick = () => {
    const k = getKind();
    if (k.kind === 'alt') { e.kind = 'alt'; e.cond = k.cond; } else { delete e.kind; delete e.cond; }
    e.action = $('#eCustom').value.trim() || chip;
    e.note = $('#eNote').value.trim();
    const s = parseInt($('#eStep').value, 10);
    if (s > 0) e.step = s;
    persist(); renderEdges(); dismissSheet();
  };
  $('#eSwap').onclick = () => { [e.from, e.to] = [e.to, e.from]; persist(); renderEdges(); dismissSheet(); };
  $('#eDel').onclick = () => {
    current.edges = current.edges.filter(x => x.id !== id);
    persist(); renderEdges(); dismissSheet();
  };
}

function cardStats(c) {
  const stats = [];
  if (c.game === 'mtg') {
    if (c.mana) stats.push(fmtMana(c.mana));
    if (c.power != null) stats.push(`${c.power}/${c.toughness}`);
    if (c.loyalty != null) stats.push('Fedeltà ' + c.loyalty);
    return stats.join(' · ');
  }
  if (c.level) stats.push((String(c.frame).startsWith('xyz') ? 'Rango ' : 'Livello ') + c.level);
  if (c.linkval) stats.push('Link-' + c.linkval);
  if (c.atk != null) stats.push('ATK ' + c.atk);
  if (c.def != null) stats.push('DEF ' + c.def);
  return stats.join(' · ');
}

function cardHeadHTML(c) {
  const stats = cardStats(c);
  return `<div class="card-detail">
      <img src="${esc(c.img || c.small)}" alt="">
      <div style="min-width:0">
        <h2>${esc(c.name)}</h2>
        ${c.altName ? `<p class="meta">${esc(c.altName)}</p>` : ''}
        <p class="meta">${esc([c.type, c.attribute, c.race].filter(Boolean).join(' · '))}</p>
        ${stats ? `<p class="meta">${esc(stats)}</p>` : ''}
      </div>
    </div>`;
}

/* durante un tocco lungo nessun testo della pagina si può selezionare: su iPhone la selezione
   partirebbe anche sulla carta che si apre sotto il dito */
let noSelT = null;
function clearSel() { try { const sl = window.getSelection(); if (sl && sl.rangeCount) sl.removeAllRanges(); } catch { /* niente */ } }
document.addEventListener('selectionchange', () => { if (document.documentElement.classList.contains('no-select')) clearSel(); });
function noSelect(on) {
  clearTimeout(noSelT);
  if (on) { document.documentElement.classList.add('no-select'); return; }
  // resta attivo ancora un attimo: il sistema riconosce il tocco lungo poco dopo il rilascio
  noSelT = setTimeout(() => document.documentElement.classList.remove('no-select'), 700);
}

/* carta aperta sopra la ricerca (tocco lungo): immagine grande ed effetto, poi Aggiungi o Chiudi */
function openCardPeek(c, o = {}) {
  document.querySelectorAll('.cpeek').forEach(x => x.remove());
  const el = document.createElement('div');
  el.className = 'cpeek';
  const ban = c.game === 'mtg' ? '' : banLineHTML(c.id, c);
  el.innerHTML = `<div class="cpeek-box" role="dialog" aria-label="${esc(c.name)}">
      <button class="cpeek-x" aria-label="Chiudi">${icon('close')}</button>
      ${cardHeadHTML(c)}${ban}
      ${c.desc ? `<div class="desc">${esc(c.desc)}</div>` : ''}
      <div class="row-btns">
        <button class="btn" data-pk="close">Chiudi</button>
        ${o.onAdd ? `<button class="btn primary" data-pk="add">${icon('plus')} ${esc(o.addLabel || 'Aggiungi')}<small class="pk-n"></small></button>` : ''}
      </div>
    </div>`;
  document.body.appendChild(el);
  const release = () => { noSelect(false); document.removeEventListener('pointerup', release, true); document.removeEventListener('touchend', release, true); };
  document.addEventListener('pointerup', release, true);
  document.addEventListener('touchend', release, true);
  const showN = () => { const n = o.countFn ? o.countFn() : 0; const sm = el.querySelector('.pk-n'); if (sm) sm.textContent = n ? ` (nel deck: ${n})` : ''; };
  showN();
  requestAnimationFrame(() => el.classList.add('open'));
  const close = () => { el.classList.remove('open'); setTimeout(() => el.remove(), 180); };
  el.addEventListener('click', e => {
    const b = e.target.closest('[data-pk], .cpeek-x');
    if (b && b.dataset.pk === 'add') {
      o.onAdd();
      showN();                               // aggiorna il numero di copie senza chiudere
      return;
    }
    if (b || e.target === el) close();
  });
}

/* ---------- Anteprima al passaggio del mouse (solo computer) ---------- */
const hoverReg = new Map();
/* attributo da mettere su ogni elemento-carta: registra la carta per l'anteprima */
const hc = c => { if (!c || c.id == null) return ''; hoverReg.set(String(c.id), c); return ` data-hc="${c.id}"`; };
const canHover = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

function hoverHTML(c) {
  const stats = cardStats(c), lim = banLimit(c.id);
  return `<img class="hc-img" src="${esc(c.img || c.small)}" style="background-image:url('${esc(c.small)}')" alt="">
    <div class="hc-text">
      <h3>${esc(c.name)}</h3>
      ${c.altName ? `<p class="meta">${esc(c.altName)}</p>` : ''}
      <p class="meta">${esc([c.type, c.attribute, c.race].filter(Boolean).join(' · '))}</p>
      ${stats ? `<p class="meta">${esc(stats)}</p>` : ''}
      ${c.game === 'mtg' ? mtgLegalLine(c) : (lim < 3 ? `<p class="banline b${lim}">${banBadge(c.id)} ${BAN_LABEL[lim]} nella banlist ${banName()}</p>` : '')}
      ${c.desc ? `<div class="hc-desc">${esc(c.desc)}</div>` : ''}
    </div>`;
}

function setupHoverPreview() {
  const box = document.createElement('div');
  box.className = 'hover-card';
  box.hidden = true;
  document.body.appendChild(box);
  let timer = null, curEl = null;
  const hide = () => { clearTimeout(timer); timer = null; curEl = null; box.hidden = true; };
  const place = el => {
    const r = el.getBoundingClientRect(), m = 12;
    const bw = box.offsetWidth, bh = box.offsetHeight, vw = innerWidth, vh = innerHeight;
    let x = r.right + m;
    if (x + bw > vw - m) x = r.left - m - bw;          // non c'è spazio a destra: a sinistra
    if (x < m) x = Math.max(m, (vw - bw) / 2);
    const y = Math.max(m, Math.min(r.top + r.height / 2 - bh / 2, vh - bh - m));
    box.style.left = x + 'px';
    box.style.top = y + 'px';
  };
  const show = el => {
    if (el !== curEl || !el.isConnected) return;
    const c = hoverReg.get(el.dataset.hc);
    if (!c) return;
    box.innerHTML = hoverHTML(c);
    box.hidden = false;
    place(el);
    const img = box.querySelector('.hc-img');
    if (img && !img.complete) img.addEventListener('load', () => { if (!box.hidden && curEl === el) place(el); }, { once: true });
  };
  document.addEventListener('mouseover', e => {
    if (!canHover() || document.body.classList.contains('deck-dragging')) return;
    const el = e.target.closest('[data-hc]');
    if (el === curEl) return;
    if (!el) { hide(); return; }
    curEl = el;
    clearTimeout(timer);
    timer = setTimeout(() => show(el), box.hidden ? 200 : 40);
  });
  document.addEventListener('mouseout', e => { if (!e.relatedTarget) hide(); });
  document.addEventListener('pointerdown', hide, true);
  document.addEventListener('wheel', hide, { passive: true, capture: true });
  document.addEventListener('scroll', hide, true);
  window.addEventListener('blur', hide);
}

function openNodeSheet(id) {
  const n = nodeById(id);
  if (!n) return;
  const c = n.card;
  if (play) {   // in riproduzione: solo lettura
    openSheet(cardHeadHTML(c) + (n.note ? `<p class="meta" style="color:var(--accent)">${esc(n.note)}</p>` : '') +
      (c.desc ? `<div class="desc">${esc(c.desc)}</div>` : ''));
    return;
  }
  openSheet(`${cardHeadHTML(c)}
    <label class="lbl">Nota su questa carta nella combo</label>
    <textarea id="nNote" class="field" rows="2" placeholder="es. dalla mano, resta sul terreno, OPT…">${esc(n.note)}</textarea>
    ${c.desc ? `<div class="desc">${esc(c.desc)}</div>` : ''}
    <div class="row-btns">
      <button class="btn" id="nReplace">${icon('replace')} Sostituisci</button>
      <button class="btn danger" id="nDel">${icon('trash')} Elimina</button>
    </div>`);
  $('#nNote').addEventListener('input', ev => { n.note = ev.target.value; persist(); renderGraph(); });
  $('#nReplace').onclick = () => openSearch('Sostituisci carta', card => {
    n.card = slimCard(card);
    precache(card);
    persist(); renderGraph();
    openNodeSheet(n.id);
  });
  $('#nDel').onclick = () => { if (deleteNode(n.id)) dismissSheet(); };
}

function comboEditorMenu() {
  const linked = deckById(current.deckId);
  openSheet(`<h2>${esc(current.name)}</h2><div class="menu">
    <button data-a="deck">${icon('board')} Deck: ${linked ? esc(linked.name) : 'nessuno'}</button>
    <button data-a="layout">${icon('layout')} Ordina automaticamente</button>
    <button data-a="fit">${icon('fit')} Adatta allo schermo</button>
    <button data-a="renumber">${icon('edit')} Rinumera i passi (1, 2, 3…)</button>
    <button data-a="dup">${icon('copy')} Duplica combo</button>
    <button data-a="export">${icon('download')} Esporta combo</button>
    <button data-a="del" class="danger">${icon('trash')} Elimina combo</button></div>`);
  $('#sheet .menu').onclick = e => {
    const a = e.target.closest('button')?.dataset.a;
    if (!a) return;
    dismissSheet();
    if (a === 'deck') {
      if (!data.decks.some(d => !isMtg(d))) { toast('Crea prima un deck nella sezione Deck'); return; }
      const c = current;
      chooseDeck(c.deckId).then(id => {
        c.deckId = id;
        persist();
        const d = deckById(id);
        toast(d ? `Collegata al deck ${d.name}` : 'Nessun deck collegato');
      });
    }
    else if (a === 'layout') autoLayout();
    else if (a === 'fit') fitView();
    else if (a === 'renumber') {
      [...current.edges].sort((x, y) => x.step - y.step).forEach((ed, i) => { ed.step = i + 1; });
      persist(); renderEdges(); toast('Passi rinumerati');
    }
    else if (a === 'dup') { persist(); const d = duplicateCombo(current); openEditor(d.id, false); toast('Stai modificando la copia'); }
    else if (a === 'export') exportCombos([current], fileName(current.name));
    else if (a === 'del') {
      const c = current;
      if (confirm(`Eliminare la combo "${c.name}"?`)) {
        current = null;
        resetPlayUI();
        data.combos = data.combos.filter(x => x.id !== c.id);
        markDeleted('combos', c.id);
        saveJSON(KEY_DATA, data);
        $('#editor').hidden = true; $('#home').hidden = false;
        renderHome();
        toast('Combo eliminata');
      }
    }
  };
}

/* ---------- Riproduci: la combo passo per passo ---------- */
function playSteps(withAlt) {
  const ids = new Set(current.nodes.map(n => n.id));
  return current.edges
    .filter(e => ids.has(e.from) && ids.has(e.to) && (withAlt || e.kind !== 'alt'))
    .sort((a, b) => (a.step - b.step) || ((a.kind === 'alt') - (b.kind === 'alt')));
}

function startPlay() {
  if (!current.edges.length) { toast('Aggiungi almeno un passo (una freccia)'); return; }
  if (linkFrom) cancelLink();
  sel = null;
  const hasMain = current.edges.some(e => e.kind !== 'alt');
  play = { alt: !hasMain, i: 0, steps: [], onEdge: null, onNodes: new Set(), doneNodes: new Set(), doneEdges: new Set() };
  play.steps = playSteps(play.alt);
  $('#canvas').classList.add('playing');
  $('#playPanel').hidden = false;
  playGo(0);
}

function stopPlay() {
  resetPlayUI();
  renderGraph(); renderBar();
}

function playGo(i) {
  if (!play) return;
  const steps = play.steps;
  play.i = clamp(i, 0, steps.length);
  const cur = steps[play.i];
  play.onEdge = cur ? cur.id : null;
  play.onNodes = new Set(cur ? [cur.from, cur.to] : []);
  play.doneNodes = new Set();
  play.doneEdges = new Set();
  steps.slice(0, play.i).forEach(e => { play.doneEdges.add(e.id); play.doneNodes.add(e.from); play.doneNodes.add(e.to); });
  $('#canvas').classList.toggle('play-end', !cur);
  renderGraph(); renderBar(); renderPlayPanel();
  if (cur) focusNodes([nodeById(cur.from), nodeById(cur.to)]);
  else fitView();
}

function renderPlayPanel() {
  const steps = play.steps, cur = steps[play.i];
  const altCount = current.edges.filter(e => e.kind === 'alt').length;
  const toggle = altCount ? `<button class="pp-toggle${play.alt ? ' on' : ''}" data-pp="alt">Piani B: ${play.alt ? 'sì' : 'no'}</button>` : '';
  let body;
  if (cur) {
    const a = nodeById(cur.from), b = nodeById(cur.to), alt = cur.kind === 'alt';
    body = `${alt ? `<div class="pp-alt">Piano B${cur.cond ? ' — se ' + esc(cur.cond) : ''}</div>` : ''}
      <div class="pp-row"><img src="${esc(a.card.crop)}" alt=""><b>${esc(a.card.name)}</b></div>
      <div class="pp-act">${icon('next')}<span>${esc(cur.action || 'poi')}</span>${cur.note ? `<small>${esc(cur.note)}</small>` : ''}</div>
      <div class="pp-row"><img src="${esc(b.card.crop)}" alt=""><b>${esc(b.card.name)}</b></div>`;
  } else {
    const bd = current.board;
    const nb = bd ? ZONES.reduce((s, [z]) => s + (bd[z] ? bd[z].length : 0), 0) : 0;
    body = `<p class="muted small" style="margin:6px 0 10px">Hai visto tutti i ${steps.length} passi.</p>
      <button class="btn primary" data-pp="board" style="width:100%">${icon('board')} ${nb ? 'Vedi la board finale' : 'Imposta la board finale'}</button>`;
  }
  $('#playPanel').innerHTML = `<div class="pp-head"><span>${cur ? `Passo <b>${play.i + 1}</b> di ${steps.length}` : '<b>Fine combo</b>'}</span><span class="sp"></span>${toggle}</div>${body}`;
}

function onPlayPanel(e) {
  const b = e.target.closest('[data-pp]');
  if (!b || !play) return;
  if (b.dataset.pp === 'board') openBoard();
  else if (b.dataset.pp === 'alt') {
    const cur = play.steps[play.i];
    play.alt = !play.alt;
    play.steps = playSteps(play.alt);
    let i = cur ? play.steps.findIndex(x => x.id === cur.id) : play.steps.length;
    if (i < 0) { const j = play.steps.findIndex(x => x.step >= cur.step); i = j < 0 ? play.steps.length : j; }
    if (!play.steps.length) { toast('Nessun passo della linea principale'); play.alt = true; play.steps = playSteps(true); i = 0; }
    playGo(i);
  }
}

let animTimer;
function animateView() {
  const w = $('#world'), cv = $('#canvas');
  w.classList.add('anim'); cv.classList.add('anim');
  applyView();
  clearTimeout(animTimer);
  animTimer = setTimeout(() => { w.classList.remove('anim'); cv.classList.remove('anim'); }, 400);
}

function focusNodes(ns) {
  ns = ns.filter(Boolean);
  if (!ns.length) return;
  const cv = $('#canvas').getBoundingClientRect();
  const minX = Math.min(...ns.map(n => n.x)), maxX = Math.max(...ns.map(n => n.x + NODE_W));
  const minY = Math.min(...ns.map(n => n.y)), maxY = Math.max(...ns.map(n => n.y + NODE_H));
  const w = maxX - minX, h = maxY - minY;
  const k = clamp(Math.min((cv.width - 48) / w, (cv.height - 48) / h), 0.3, 1);
  view = { k, x: cv.width / 2 - (minX + w / 2) * k, y: cv.height / 2 - (minY + h / 2) * k };
  animateView();
}

/* ---------- Board finale ---------- */
function boardOf(c) {
  if (!c.board || typeof c.board !== 'object') c.board = {};
  for (const [z] of ZONES) if (!Array.isArray(c.board[z])) c.board[z] = [];
  if (typeof c.board.notes !== 'string') c.board.notes = '';
  return c.board;
}

function openBoard() {
  const b = boardOf(current);
  openSheet(`<div id="boardWrap"><h2>Board finale</h2>
    <p class="muted small" style="margin-top:-6px">Cosa ti resta alla fine della combo.</p>
    ${ZONES.map(([z, l]) => `<div class="zone">
      <div class="zone-h"><span>${esc(l)}</span><button class="zadd" data-z="${z}" aria-label="Aggiungi">${icon('plus')}</button></div>
      <div class="zone-cards">${b[z].length
        ? b[z].map(it => `<button class="bcard" data-z="${z}" data-u="${it.uid}"${hc(it.card)}><img src="${esc(it.card.small)}" alt=""><span>${esc(it.card.name)}</span></button>`).join('')
        : '<span class="muted small">Vuoto</span>'}</div>
    </div>`).join('')}
    <label class="lbl">Interruzioni e note</label>
    <textarea id="bNotes" class="field" rows="3" placeholder="es. 2 negazioni, 1 distruzione in Quick Effect…">${esc(b.notes)}</textarea></div>`, { tall: true });
  $('#boardWrap').onclick = e => {
    const add = e.target.closest('.zadd');
    if (add) { boardAdd(add.dataset.z); return; }
    const bc = e.target.closest('.bcard');
    if (bc) boardItem(bc.dataset.z, bc.dataset.u);
  };
  $('#bNotes').addEventListener('input', e => { b.notes = e.target.value; persist(); });
}

function boardAdd(z) {
  const label = ZONES.find(x => x[0] === z)[1];
  const seen = new Set();
  const cards = current.nodes.map(n => n.card).filter(c => !seen.has(c.id) && seen.add(c.id));
  openSheet(`<h2>Aggiungi a: ${esc(label)}</h2>
    <button class="btn primary" id="bSearch" style="width:100%">${icon('search')} Cerca nel database</button>
    ${cards.length ? `<label class="lbl">Carte di questa combo</label><div class="results" id="bCards">${cards.map((c, i) => `<button class="result" data-i="${i}"${hc(c)}><img src="${esc(c.small)}" alt=""><span>${esc(c.name)}</span></button>`).join('')}</div>` : ''}
    <div class="row-btns"><button class="btn" id="bBack">${icon('back')} Indietro</button></div>`, { tall: true });
  const addCard = card => {
    boardOf(current)[z].push({ uid: uid(), card: slimCard(card) });
    precache(card);
    persist();
    openBoard();
  };
  $('#bSearch').onclick = () => openSearch(`Aggiungi a: ${label}`, addCard);
  if (cards.length) $('#bCards').onclick = e => { const r = e.target.closest('.result'); if (r) addCard(cards[+r.dataset.i]); };
  $('#bBack').onclick = openBoard;
}

function boardItem(z, u) {
  const b = boardOf(current), it = b[z].find(x => x.uid === u);
  if (!it) return;
  openSheet(`${cardHeadHTML(it.card)}
    <label class="lbl">Sposta in</label>
    <div class="chips" id="biMove">${ZONES.filter(x => x[0] !== z).map(([k, l]) => `<button class="chip" data-z="${k}">${esc(l)}</button>`).join('')}</div>
    ${it.card.desc ? `<div class="desc">${esc(it.card.desc)}</div>` : ''}
    <div class="row-btns"><button class="btn" id="biBack">${icon('back')} Indietro</button><button class="btn danger" id="biDel">${icon('trash')} Rimuovi</button></div>`);
  $('#biMove').onclick = e => {
    const c = e.target.closest('.chip');
    if (!c) return;
    b[z] = b[z].filter(x => x !== it);
    b[c.dataset.z].push(it);
    persist(); openBoard();
  };
  $('#biDel').onclick = () => { b[z] = b[z].filter(x => x !== it); persist(); openBoard(); };
  $('#biBack').onclick = openBoard;
}

/* =========================================================
   MAGIC: THE GATHERING (solo deck building, formato Modern)
   Dati e immagini delle carte: Scryfall (https://scryfall.com/docs/api)
   I deck Magic stanno in data.decks con game: 'mtg' (così si sincronizzano come gli altri).
   ========================================================= */
const SCRYFALL = 'https://api.scryfall.com';
function isMtg(d) { return !!(d && d.game === 'mtg'); }
const MTG_GROUPS = {
  'mtg-creature': 'creature', 'mtg-planeswalker': 'planeswalker', 'mtg-battle': 'battaglie',
  'mtg-instant': 'istantanei', 'mtg-sorcery': 'stregonerie', 'mtg-artifact': 'artefatti',
  'mtg-enchantment': 'incantesimi', 'mtg-land': 'terre', 'mtg-other': 'altro'
};
function mtgGroup(type) {
  const t = String(type || '').split('//')[0];
  if (/\bLand\b/.test(t)) return 'mtg-land';
  if (/\bCreature\b/.test(t)) return 'mtg-creature';
  if (/\bPlaneswalker\b/.test(t)) return 'mtg-planeswalker';
  if (/\bBattle\b/.test(t)) return 'mtg-battle';
  if (/\bInstant\b/.test(t)) return 'mtg-instant';
  if (/\bSorcery\b/.test(t)) return 'mtg-sorcery';
  if (/\bArtifact\b/.test(t)) return 'mtg-artifact';
  if (/\bEnchantment\b/.test(t)) return 'mtg-enchantment';
  return 'mtg-other';
}
const fmtMana = m => String(m || '').replace(/\{([^}]+)\}/g, '$1');
/* terre base e carte "puoi averne un numero qualsiasi" non hanno il limite di 4 copie */
const mtgUnlimited = c => /\bBasic\b.*\bLand\b/.test(c.type || '') || /deck can have any number of cards named/i.test(c.desc || '');

function normMtg(c) {
  const faces = c.card_faces || [], f0 = faces[0] || {};
  const iu = c.image_uris || f0.image_uris || {};
  const desc = c.oracle_text != null ? c.oracle_text
    : faces.map(f => [f.name, fmtMana(f.mana_cost), f.type_line, f.oracle_text].filter(Boolean).join('\n')).join('\n\n');
  const type = c.type_line || f0.type_line || '';
  return {
    game: 'mtg', id: c.oracle_id || f0.oracle_id || c.id, name: c.name, altName: '',
    type, desc, mana: c.mana_cost != null ? c.mana_cost : (f0.mana_cost || ''), cmc: c.cmc || 0,
    colors: c.colors || f0.colors || [], power: c.power ?? f0.power, toughness: c.toughness ?? f0.toughness,
    loyalty: c.loyalty ?? f0.loyalty, legal: (c.legalities || {}).modern || 'not_legal',
    frame: mtgGroup(type), img: iu.large || iu.normal || '', small: iu.normal || iu.small || '', crop: iu.art_crop || '',
    lang: 'en'
  };
}

async function scryfallSearch(query) {
  const r = await fetch(`${SCRYFALL}/cards/search?q=${encodeURIComponent(query)}&unique=cards&order=name`, { headers: { Accept: 'application/json' } });
  if (r.status === 404 || r.status === 400) return [];
  if (!r.ok) throw new Error('scryfall ' + r.status);
  const j = await r.json();
  return j.data || [];
}

/* ricerca per nome inglese O italiano (le parole possono essere in qualsiasi ordine).
   Le carte trovate col nome italiano vengono salvate in inglese, con il nome italiano come secondario.
   fmt 'mtg-modern' = solo carte legali in Modern */
async function searchMtg(q, fmt) {
  const ws = q.trim().split(/[\s\-_'’.,:;&!?"()\/]+/).filter(Boolean).join(' ');
  const query = ws + (fmt === 'mtg-modern' ? ' f:modern' : '');
  const [en, it] = await Promise.allSettled([scryfallSearch(query), scryfallSearch(query + ' lang:it')]);
  if (en.status === 'rejected' && it.status === 'rejected') throw new Error('offline');
  const out = new Map();
  (en.status === 'fulfilled' ? en.value : []).slice(0, 60).forEach(c => { const n = normMtg(c); out.set(n.id, n); });
  // nomi italiani: abbinati alle carte già trovate, oppure carte trovate solo in italiano
  const itOnly = new Map();
  (it.status === 'fulfilled' ? it.value : []).slice(0, 40).forEach(c => {
    const id = c.oracle_id || (c.card_faces && c.card_faces[0] && c.card_faces[0].oracle_id);
    const itName = c.printed_name || (c.card_faces || []).map(f => f.printed_name).filter(Boolean).join(' // ');
    if (!id) return;
    if (out.has(id)) { if (itName && itName !== out.get(id).name) out.get(id).altName = itName; }
    else itOnly.set(id, itName);
  });
  if (itOnly.size) {
    try {
      const { found } = await fetchMtgCollection([...itOnly.keys()].map(oracle_id => ({ oracle_id })));
      found.forEach(n => { const itName = itOnly.get(n.id); if (itName && itName !== n.name) n.altName = itName; out.set(n.id, n); });
    } catch { /* restano i risultati inglesi */ }
  }
  return [...out.values()];
}

/* carte per nome o oracle_id, a gruppi di 75 (limite di Scryfall) */
async function fetchMtgCollection(identifiers) {
  const found = [], notFound = [];
  for (let i = 0; i < identifiers.length; i += 75) {
    const r = await fetch(`${SCRYFALL}/cards/collection`, {
      method: 'POST', headers: { 'Content-Type': 'application/json', Accept: 'application/json' },
      body: JSON.stringify({ identifiers: identifiers.slice(i, i + 75) })
    });
    const j = await r.json();
    (j.data || []).forEach(c => found.push(normMtg(c)));
    (j.not_found || []).forEach(x => notFound.push(x));
    if (i + 75 < identifiers.length) await new Promise(res => setTimeout(res, 120));
  }
  return { found, notFound };
}

const mtgBadge = c => c.legal === 'banned' ? '<i class="ban b0" title="Bandita in Modern">✕</i>'
  : (c.legal && c.legal !== 'legal') ? '<i class="ban b1" title="Non legale in Modern">!</i>' : '';
const mtgLegalLine = c => c.legal === 'banned' ? `<p class="banline b0">${mtgBadge(c)} Bandita in Modern</p>`
  : (c.legal && c.legal !== 'legal') ? `<p class="banline b1">${mtgBadge(c)} Non legale in Modern</p>` : '';

/* aggiorna la legalità Modern delle carte del deck (al massimo ogni 3 giorni) */
async function refreshMtgLegal(d) {
  if (!isMtg(d) || !navigator.onLine || (d.legalChecked && Date.now() - d.legalChecked < 3 * 864e5)) return;
  const cards = [...d.main, ...d.side].map(e => e.card);
  if (!cards.length) return;
  try {
    const ids = [...new Set(cards.map(c => c.id))].map(id => ({ oracle_id: id }));
    const { found } = await fetchMtgCollection(ids);
    const legal = new Map(found.map(c => [c.id, c.legal]));
    cards.forEach(c => { if (legal.has(c.id)) c.legal = legal.get(c.id); });
    d.legalChecked = Date.now();
    d.updated = Date.now();
    saveData();
    if (currentDeck === d) renderDeck();
    if (!$('#home').hidden) renderHome();
  } catch { /* offline: riprova la prossima volta */ }
}

function mtgStatsHTML(d) {
  const cards = d.main.flatMap(e => Array.from({ length: e.qty }, () => e.card));
  if (!cards.length) return '';
  const groups = {};
  cards.forEach(c => { const g = MTG_GROUPS[c.frame] || 'altro'; groups[g] = (groups[g] || 0) + 1; });
  const spells = cards.filter(c => c.frame !== 'mtg-land');
  const curve = [0, 0, 0, 0, 0, 0, 0];
  spells.forEach(c => { curve[Math.min(6, Math.floor(c.cmc || 0))]++; });
  const max = Math.max(1, ...curve);
  const avg = spells.length ? (spells.reduce((t, c) => t + (c.cmc || 0), 0) / spells.length).toFixed(2) : '0';
  const colors = { W: 0, U: 0, B: 0, R: 0, G: 0, C: 0 };
  spells.forEach(c => { (c.colors && c.colors.length ? c.colors : ['C']).forEach(x => { colors[x] = (colors[x] || 0) + 1; }); });
  const order = Object.keys(MTG_GROUPS).map(k => MTG_GROUPS[k]);
  return `<p class="dsum">${Object.entries(groups).sort((a, b) => order.indexOf(a[0]) - order.indexOf(b[0])).map(([g, n]) => `${n} ${g}`).join(' · ')}</p>
    <div class="mtg-stats">
      <div class="curve" title="Curva di mana (carte non terra)">${curve.map((n, i) => `<div class="cv"><span class="cv-n">${n || ''}</span><div class="cv-bar" style="height:${Math.round(n / max * 46) + (n ? 3 : 0)}px"></div><span class="cv-l">${i === 6 ? '6+' : i}</span></div>`).join('')}</div>
      <div class="mtg-side">
        <div class="pips">${Object.entries(colors).filter(([, n]) => n).map(([k, n]) => `<span class="pip p-${k}" title="${k}">${n}</span>`).join('')}</div>
        <small>Costo medio ${avg}</small>
      </div>
    </div>`;
}

function renderMtgDecks() {
  const el = $('#mtgDeckList');
  const list = data.decks.filter(isMtg).sort((a, b) => (b.updated || 0) - (a.updated || 0));
  if (!list.length) {
    el.innerHTML = `<div class="empty"><b>Nessun deck Magic</b>Tocca <b style="display:inline;color:var(--accent);font-size:inherit">Nuovo deck</b> per crearne uno Modern o incollare una lista.</div>`;
    return;
  }
  el.innerHTML = `<div class="fmt-group"><div class="fmt-h"><span class="fmt-tag f-mtg">Modern</span><small>${list.length} deck</small></div>${list.map(d => {
    const cover = uniqueDeckCards(d).filter(c => c.frame !== 'mtg-land').slice(0, 3);
    const thumbs = cover.length ? cover.map(c => `<img src="${esc(c.crop)}" alt="" loading="lazy">`).join('') : '<div class="ph"></div>';
    return `<div class="combo-item" data-id="${d.id}">
      <div class="thumbs">${thumbs}</div>
      <div class="ci-text"><b>${esc(d.name)}</b><small>Main ${deckCount(d, 'main')} · Sideboard ${deckCount(d, 'side')}</small>${deckIssues(d).length ? '<small class="ci-warn">⚠ Non valido per Modern</small>' : ''}</div>
      <button class="icon-btn" data-more aria-label="Opzioni">${icon('more')}</button>
    </div>`;
  }).join('')}</div>`;
}

function newMtgDeck(name, main = [], side = []) {
  const d = { id: uid(), name, game: 'mtg', format: 'mtg-modern', main, extra: [], side, created: Date.now(), updated: Date.now(), ordered: false, legalChecked: Date.now() };
  data.decks.push(d);
  saveData();
  return d;
}

function newMtgDeckMenu() {
  openSheet(`<h2>Nuovo deck Magic</h2><div class="menu">
    <button data-a="empty">${icon('plus')} <span class="fmt-tag f-mtg">Modern</span><span class="fmt-sub">Deck vuoto</span></button>
    <button data-a="paste">${icon('upload')} Incolla una lista</button></div>
    <p class="muted small">La lista è il testo che esportano Arena, MTGO, Moxfield, MTGGoldfish… (es. "4 Lightning Bolt").</p>`);
  $('#sheet .menu').onclick = async e => {
    const a = e.target.closest('button')?.dataset.a;
    if (a === 'empty') {
      const name = await askText('Nuovo deck Modern', `Deck Modern ${data.decks.filter(isMtg).length + 1}`, 'Crea');
      if (!name) return;
      openDeck(newMtgDeck(name).id);
    } else if (a === 'paste') openMtgImport();
  };
}

/* "4 Lightning Bolt", "4x Lightning Bolt (2X2) 117", "SB: 2 Name", righe "Sideboard"/"Deck", riga vuota = sideboard (MTGO) */
function parseMtgList(text) {
  const out = { main: [], side: [] };
  let cur = 'main', seen = false;
  for (const raw of text.split(/\r?\n/)) {
    let l = raw.trim();
    if (!l) { if (seen && cur === 'main') cur = 'side-pending'; continue; }
    if (/^(deck|main|maindeck|mainboard)$/i.test(l)) { cur = 'main'; continue; }
    if (/^(sideboard|side|companion)$/i.test(l)) { cur = 'side'; continue; }
    if (/^(commander|about|name\b)/i.test(l)) continue;
    let sec = cur === 'side-pending' ? 'side' : cur;
    const sb = l.match(/^SB:\s*(.*)$/i);
    if (sb) { sec = 'side'; l = sb[1]; }
    const m = l.match(/^(\d+)\s*x?\s+(.+)$/i);
    if (!m) continue;
    let name = m[2].replace(/\s+\([A-Za-z0-9]{2,6}\)\s+[\w-]+(\s+\*F\*)?$/, '').replace(/\s+\*F\*$/, '').trim();
    if (cur === 'side-pending') cur = 'side';
    out[sec].push({ qty: +m[1], name });
    seen = true;
  }
  return out;
}

function openMtgImport() {
  openSheet(`<h2>Incolla una lista</h2>
    <input id="miName" class="field" placeholder="Nome del deck" value="Deck Modern ${data.decks.filter(isMtg).length + 1}" autocomplete="off">
    <textarea id="miText" class="field" rows="10" placeholder="4 Lightning Bolt&#10;4 Ragavan, Nimble Pilferer&#10;...&#10;&#10;Sideboard&#10;2 Blood Moon"></textarea>
    <p class="small" id="miMsg" style="min-height:1.2em;margin:6px 2px;color:var(--muted)"></p>
    <div class="row-btns"><button class="btn primary" id="miGo">${icon('upload')} Importa</button></div>`, { tall: true });
  $('#miGo').onclick = async () => {
    const list = parseMtgList($('#miText').value);
    const all = [...list.main, ...list.side];
    const msg = t => { $('#miMsg').textContent = t; };
    if (!all.length) { msg('Non trovo righe del tipo "4 Nome carta".'); return; }
    msg('Cerco le carte su Scryfall…');
    try {
      const names = [...new Set(all.map(x => x.name))];
      const { found } = await fetchMtgCollection(names.map(name => ({ name })));
      const byName = new Map();
      found.forEach(c => { byName.set(norm(c.name), c); byName.set(norm(c.name.split(' // ')[0]), c); });
      // seconda prova per le carte doppie scritte solo con la prima faccia
      const miss = names.filter(n => !byName.has(norm(n)));
      if (miss.length) {
        const again = await fetchMtgCollection(miss.map(n => ({ name: n.split(' // ')[0] })));
        again.found.forEach(c => { byName.set(norm(c.name), c); byName.set(norm(c.name.split(' // ')[0]), c); });
      }
      const d = newMtgDeck($('#miName').value.trim() || 'Deck Modern');
      const missing = [];
      for (const sec of ['main', 'side']) for (const x of list[sec]) {
        const c = byName.get(norm(x.name)) || byName.get(norm(x.name.split(' // ')[0]));
        if (c) deckPut(d, sec, c, x.qty); else missing.push(x.name);
      }
      saveData();
      dismissSheet();
      openDeck(d.id);
      toast(missing.length ? `Importato. Non trovate: ${missing.slice(0, 3).join(', ')}${missing.length > 3 ? '…' : ''}` : 'Deck importato');
    } catch { msg('Impossibile contattare Scryfall: sei offline?'); }
  };
}

function mtgDeckText(d) {
  const lines = d.main.map(e => `${e.qty} ${e.card.name}`);
  if (d.side.length) lines.push('', 'Sideboard', ...d.side.map(e => `${e.qty} ${e.card.name}`));
  return lines.join('\n') + '\n';
}

/* =========================================================
   DECK BUILDING
   ========================================================= */
const DECK_SECTIONS = [['main', 'Main Deck', 40, 60], ['extra', 'Extra Deck', 0, 15], ['side', 'Side Deck', 0, 15]];

/* ---------- Banlist TCG (scaricata ogni 3 giorni e salvata sul dispositivo) ---------- */
const KEY_BAN = 'combolab.banlist.v1';
const BAN_LABEL = { 0: 'Proibita', 1: 'Limitata', 2: 'Semi-Limitata' };
let banlist = loadJSON(KEY_BAN, null);   // { t: data aggiornamento, m: { id: 0|1|2 } }

/* ---------- Formati ---------- */
const FORMATS = {
  modern: { label: 'Moderno', sub: 'TCG attuale · banlist TCG aggiornata', ban: 'TCG' },
  edison: { label: 'Edison', sub: 'Carte fino al 2010 · banlist di marzo 2010', ban: 'Edison' }
};
const fmtOf = d => (d && FORMATS[d.format] ? d.format : 'modern');
/* formato "attivo": quello del deck aperto (serve a badge, anteprime e ricerche) */
const activeFormat = () => fmtOf(currentDeck);
/* Banlist Edison: lista TCG del 1 marzo 2010 (fonte Konami via Yugipedia). id -> 0 Proibita, 1 Limitata, 2 Semi-Limitata */
const EDISON_BAN = {3078576:0,4031928:0,8131171:0,12580477:0,17375316:0,17484499:0,18144506:0,18144507:0,21593977:0,23557835:0,28566710:0,31560081:0,32646477:0,33184167:0,34124316:0,34206604:0,34853266:0,35316708:0,40737112:0,41482598:0,42829885:0,44763025:0,44910027:0,45986603:0,46411259:0,53129443:0,55144522:0,56570271:0,57728570:0,57728571:0,57953380:0,61740673:0,63519819:0,69015963:0,69243953:0,70828912:0,72989439:0,74191942:0,78010363:0,78706415:0,79571449:0,82301904:0,83555666:0,83555667:0,83764718:0,83764719:0,85602018:0,423585:1,1475311:1,2009101:1,2295440:1,3136426:1,3659803:1,4906301:1,5318639:1,7391448:1,7902349:1,8124921:1,9596126:1,14878871:1,14878872:1,15800838:1,16226786:1,17078030:1,19613556:1,22046459:1,23171610:1,23205979:1,26202165:1,27174286:1,28297833:1,29843091:1,31305911:1,32723153:1,32807846:1,33396948:1,33420078:1,33508719:1,36468556:1,37520316:1,40044918:1,40044919:1,41420027:1,41470137:1,42703248:1,43040603:1,44095762:1,44330098:1,44519536:1,45809008:1,46052429:1,46652477:1,48976825:1,50321796:1,53582587:1,58577036:1,60682203:1,62279055:1,64697231:1,65192027:1,67723438:1,70903634:1,72302403:1,72892473:1,73580471:1,73580472:1,73915051:1,77565204:1,80344569:1,81439173:1,81439174:1,84290642:1,85087012:1,85742772:1,87910978:1,92826944:1,94886282:1,95503687:1,96782886:1,97077563:1,98777036:1,9411399:2,12538374:2,15341821:2,29401950:2,37742478:2,48686504:2,51452091:2,56747793:2,57774843:2,63665875:2,70095154:2,70095155:2,72426662:2,75500286:2,80604091:2,80604092:2,82732705:2,91351370:2,91623717:2,93016201:2,98494543:2};
const banLimit = (id, fmt = activeFormat()) => {
  if (fmt === 'edison') return EDISON_BAN[id] != null ? EDISON_BAN[id] : 3;
  return banlist && banlist.m && banlist.m[id] != null ? banlist.m[id] : 3;
};
const banName = (fmt = activeFormat()) => FORMATS[fmt].ban;
const banBadge = (id, fmt) => {
  const l = banLimit(id, fmt);
  return l < 3 ? `<i class="ban b${l}" title="${BAN_LABEL[l]}">${l === 0 ? '✕' : l}</i>` : '';
};

async function refreshBanlist(force) {
  if (!force && banlist && Date.now() - banlist.t < 3 * 864e5) return false;
  try {
    const r = await fetch(`${API}?banlist=tcg`);
    const j = await r.json();
    if (!Array.isArray(j.data) || !j.data.length) return false;
    const m = {};
    for (const c of j.data) {
      const st = c.banlist_info && c.banlist_info.ban_tcg;
      const n = st === 'Forbidden' ? 0 : st === 'Limited' ? 1 : st === 'Semi-Limited' ? 2 : null;
      if (n == null) continue;
      m[c.id] = n;
      for (const im of c.card_images || []) m[im.id] = n;
    }
    banlist = { t: Date.now(), m };
    saveJSON(KEY_BAN, banlist);
    if (currentDeck) renderDeck();
    renderDecks();
    return true;
  } catch { return false; }
}

/* carte oltre il limite (3 o banlist del formato) e, in Edison, carte uscite dopo il 2010 */
function deckIssues(d) {
  const fmt = fmtOf(d), tot = new Map();
  for (const [s] of DECK_SECTIONS) for (const e of d[s]) {
    const t = tot.get(e.card.id) || { card: e.card, n: 0 };
    t.n += e.qty;
    tot.set(e.card.id, t);
  }
  const out = [];
  if (isMtg(d)) {
    for (const t of tot.values()) {
      if (t.card.legal === 'banned') out.push({ ...t, lim: 0 });
      else if (t.card.legal && t.card.legal !== 'legal') out.push({ ...t, lim: 0, illegal: true });
      else if (!mtgUnlimited(t.card) && t.n > 4) out.push({ ...t, lim: 4 });
    }
    return out;
  }
  for (const t of tot.values()) {
    const lim = banLimit(t.card.id, fmt);
    if (fmt === 'edison' && t.card.edison === false) out.push({ ...t, lim, illegal: true });
    else if (t.n > lim) out.push({ ...t, lim });
  }
  return out;
}

/* Edison: controlla quali carte del deck esistono nel formato (quelle non ancora verificate) */
async function checkEdisonPool(d) {
  if (fmtOf(d) !== 'edison' || !navigator.onLine) return;
  const cards = DECK_SECTIONS.flatMap(([s]) => d[s].map(e => e.card)).filter(c => c.edison === undefined);
  if (!cards.length) return;
  const ids = [...new Set(cards.map(c => c.id))], legal = new Set();
  try {
    for (let i = 0; i < ids.length; i += 50) {
      const r = await fetch(`${API}?id=${ids.slice(i, i + 50).join(',')}&format=edison`);
      const j = await r.json().catch(() => ({}));
      (j.data || []).forEach(c => legal.add(c.id));
    }
  } catch { return; }
  cards.forEach(c => { c.edison = legal.has(c.id); });
  d.updated = Date.now();
  saveData();
  if (currentDeck === d) renderDeck();
  if (!$('#home').hidden) renderDecks();
}

async function changeDeckFormat(d) {
  const f = await chooseFormat('Formato del deck', fmtOf(d));
  if (!f || f === fmtOf(d)) return;
  d.format = f;
  d.updated = Date.now();
  saveData();
  if (currentDeck === d) renderDeck();
  renderDecks();
  toast(`Formato: ${FORMATS[f].label}`);
  checkEdisonPool(d);
}
const FRAME_ORDER = { normal: 0, effect: 0, ritual: 1, spell: 2, trap: 3, fusion: 4, synchro: 5, xyz: 6, link: 7,
  'mtg-creature': 20, 'mtg-planeswalker': 21, 'mtg-battle': 22, 'mtg-instant': 23, 'mtg-sorcery': 24,
  'mtg-artifact': 25, 'mtg-enchantment': 26, 'mtg-other': 27, 'mtg-land': 28 };
const frameBase = c => String(c.frame || '').split('_')[0];
const isExtraCard = c => /^(fusion|synchro|xyz|link)/.test(String(c.frame || ''));
const sectionLabel = (s, d = currentDeck) => (isMtg(d) && s === 'side') ? 'Sideboard' : DECK_SECTIONS.find(x => x[0] === s)[1];
/* id delle carte dagli attributi HTML: numeri per Yu-Gi-Oh, testo (oracle id) per Magic */
const idOf = v => (/^\d+$/.test(String(v)) ? +v : String(v));
let currentDeck = null;

const deckById = id => (id ? data.decks.find(d => d.id === id) || null : null);
const deckCount = (d, s) => d[s].reduce((t, e) => t + e.qty, 0);
const copiesOf = (d, id) => DECK_SECTIONS.reduce((t, [s]) => t + ((d[s].find(e => e.card.id === id) || {}).qty || 0), 0);
const cmpCard = (a, b) => ((FRAME_ORDER[frameBase(a)] ?? 9) - (FRAME_ORDER[frameBase(b)] ?? 9)) || ((a.cmc || 0) - (b.cmc || 0)) || a.name.localeCompare(b.name);
const sortedEntries = list => [...list].sort((a, b) => cmpCard(a.card, b.card));
function sortDeck(d) { for (const [s] of DECK_SECTIONS) d[s] = sortedEntries(d[s]); d.ordered = true; }

function uniqueDeckCards(d) {
  const seen = new Set(), out = [];
  for (const [s] of DECK_SECTIONS) for (const e of sortedEntries(d[s])) if (!seen.has(e.card.id)) { seen.add(e.card.id); out.push(e.card); }
  return out;
}

function deckPut(d, s, card, n) {
  let e = d[s].find(x => x.card.id === card.id);
  if (!e) {
    // nuova carta: inserita vicino a quelle dello stesso tipo
    e = { card: slimCard(card), qty: 0 };
    const i = d[s].findIndex(x => cmpCard(x.card, card) > 0);
    if (i < 0) d[s].push(e); else d[s].splice(i, 0, e);
  }
  e.qty += n;
  d.updated = Date.now();
}

function deckRemove(d, s, id, n) {
  const e = d[s].find(x => x.card.id === id);
  if (!e) return;
  e.qty -= Math.min(n, e.qty);
  if (e.qty <= 0) d[s] = d[s].filter(x => x !== e);
  d.updated = Date.now();
  saveData();
}

/* aggiunge 1 copia; le carte Fusion/Synchro/Xyz/Link vanno nell'Extra. Ritorna la sezione o false */
function deckAdd(d, card, s) {
  if (isMtg(d)) {
    if (card.legal === 'banned') { toast(`${card.name} è bandita in Modern`); return false; }
    if (card.legal && card.legal !== 'legal') { toast(`${card.name} non è legale in Modern`); return false; }
    if (!mtgUnlimited(card) && copiesOf(d, card.id) >= 4) { toast('Massimo 4 copie per carta (terre base escluse)'); return false; }
    s = s === 'side' ? 'side' : 'main';
    deckPut(d, s, card, 1);
    precache(card);
    saveData();
    return s;
  }
  if (s !== 'side') s = isExtraCard(card) ? 'extra' : 'main';
  const fmt = fmtOf(d), lim = banLimit(card.id, fmt);
  if (fmt === 'edison' && card.edison === false) { toast(`${card.name} non esiste nel formato Edison`); return false; }
  if (lim === 0) { toast(`${card.name} è Proibita nella banlist ${banName(fmt)}`); return false; }
  if (copiesOf(d, card.id) >= lim) {
    toast(lim === 3 ? 'Massimo 3 copie per carta' : `${card.name} è ${BAN_LABEL[lim]}: massimo ${lim} ${lim === 1 ? 'copia' : 'copie'}`);
    return false;
  }
  deckPut(d, s, card, 1);
  precache(card);
  saveData();
  return s;
}

function renderDecks() {
  const el = $('#deckList');
  const ygoDecks = data.decks.filter(d => !isMtg(d));
  if (!ygoDecks.length) {
    el.innerHTML = `<div class="empty"><b>Nessun deck ancora</b>Tocca <b style="display:inline;color:var(--accent);font-size:inherit">Nuovo deck</b> per crearne uno o importare un file .ydk.</div>`;
    return;
  }
  const item = d => {
    const cover = uniqueDeckCards(d).slice(0, 3);
    const thumbs = cover.length ? cover.map(c => `<img src="${esc(c.crop)}" alt="" loading="lazy">`).join('') : '<div class="ph"></div>';
    return `<div class="combo-item" data-id="${d.id}">
      <div class="thumbs">${thumbs}</div>
      <div class="ci-text"><b>${esc(d.name)}</b><small>Main ${deckCount(d, 'main')} · Extra ${deckCount(d, 'extra')} · Side ${deckCount(d, 'side')}</small>${deckIssues(d).length ? '<small class="ci-warn">⚠ Non valido per il formato</small>' : ''}</div>
      <button class="icon-btn" data-more aria-label="Opzioni">${icon('more')}</button>
    </div>`;
  };
  const sorted = ygoDecks.sort((a, b) => (b.updated || 0) - (a.updated || 0));
  el.innerHTML = Object.keys(FORMATS).map(f => {
    const list = sorted.filter(d => fmtOf(d) === f);
    if (!list.length) return '';
    return `<div class="fmt-group"><div class="fmt-h"><span class="fmt-tag f-${f}">${FORMATS[f].label}</span><small>${list.length} deck</small></div>${list.map(item).join('')}</div>`;
  }).join('');
}

/* scelta del formato di un deck */
function chooseFormat(title = 'Formato del deck', cur = null) {
  return new Promise(resolve => {
    openSheet(`<h2>${esc(title)}</h2><div class="menu" id="fmtList">
      ${Object.entries(FORMATS).map(([k, f]) => `<button data-f="${k}"${k === cur ? ' class="on"' : ''}><span class="fmt-tag f-${k}">${f.label}</span><span class="fmt-sub">${f.sub}</span></button>`).join('')}
      </div>`, { onClose: () => resolve(null) });
    $('#fmtList').onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      dismissSheet();
      resolve(b.dataset.f);
    };
  });
}

function newDeckMenu() {
  openSheet(`<h2>Nuovo deck</h2><div class="menu">
    ${Object.entries(FORMATS).map(([k, f]) => `<button data-a="empty" data-f="${k}">${icon('plus')} <span class="fmt-tag f-${k}">${f.label}</span><span class="fmt-sub">Deck vuoto · ${f.sub}</span></button>`).join('')}
    <button data-a="ydk">${icon('upload')} Importa file .ydk</button></div>
    <p class="muted small">Il formato .ydk si esporta da YGOPRODeck, EDOPro e altri simulatori.</p>`);
  $('#sheet .menu').onclick = async e => {
    const b = e.target.closest('button'), a = b?.dataset.a;
    if (a === 'empty') {
      const format = b.dataset.f;
      const name = await askText(`Nuovo deck ${FORMATS[format].label}`, `Deck ${data.decks.length + 1}`, 'Crea');
      if (!name) return;
      const d = { id: uid(), name, format, main: [], extra: [], side: [], created: Date.now(), updated: Date.now() };
      data.decks.push(d);
      saveData();
      openDeck(d.id);
    } else if (a === 'ydk') { dismissSheet(); importFile(); }
  };
}

function openDeck(id, push = true) {
  currentDeck = deckById(id);
  if (!currentDeck) return;
  if (!currentDeck.ordered) { sortDeck(currentDeck); saveData(); }
  checkEdisonPool(currentDeck);
  refreshMtgLegal(currentDeck);
  dismissSheet();
  $('#home').hidden = true;
  $('#editor').hidden = true;
  $('#deckView').hidden = false;
  applyTheme();
  animateIn($('#deckView'), 'view-in');
  $('#deckName').value = currentDeck.name;
  if (push) history.pushState({ deck: id }, '');
  renderDeck();
  $('#deckBody').scrollTop = 0;
}

function closeDeck() {
  if (!currentDeck) return;
  saveData();
  currentDeck = null;
  dismissSheet();
  $('#deckView').hidden = true;
  $('#home').hidden = false;
  renderHome();
  animateIn($('#home'), 'view-in');
}

function renderDeck() {
  const d = currentDeck;
  if (!d) return;
  const cnt = f => d.main.filter(e => f(e.card)).reduce((t, e) => t + e.qty, 0);
  const nS = cnt(c => frameBase(c) === 'spell'), nT = cnt(c => frameBase(c) === 'trap');
  const nM = deckCount(d, 'main') - nS - nT;
  const total = DECK_SECTIONS.reduce((t, [s]) => t + deckCount(d, s), 0);
  const fmt = fmtOf(d), mtg = isMtg(d);
  const tools = `<div class="dtools">
      ${mtg ? '<span class="fmt-tag f-mtg">Modern</span>'
        : `<button class="fmt-btn" data-format title="Cambia formato"><span class="fmt-tag f-${fmt}">${FORMATS[fmt].label}</span></button>`}
      ${total ? `<button class="btn primary" data-hand>${icon('hand')} Test mano</button>` : ''}
      ${total ? `<p class="dhint">${isTouch() ? 'Tieni premuta una carta per trascinarla.' : 'Trascina una carta per spostarla, clicca per i dettagli.'}</p>` : ''}
    </div>`;
  const issues = deckIssues(d);
  const overIds = new Set(issues.map(i => i.card.id));
  const warn = !issues.length ? '' : mtg
    ? `<div class="dwarn"><b>⚠ Deck non valido per Modern</b>${issues.map(i => `<span>${esc(i.card.name)}: ${i.illegal ? 'non legale in Modern' : i.lim === 0 ? 'bandita in Modern' : `${i.n} copie — max 4`}</span>`).join('')}</div>`
    : `<div class="dwarn"><b>⚠ Deck non valido per il formato ${FORMATS[fmt].label}</b>${issues.map(i => i.illegal
    ? `<span>${esc(i.card.name)}: non esiste in Edison (uscita dopo il 2010)</span>`
    : `<span>${esc(i.card.name)}: ${i.n} ${i.n === 1 ? 'copia' : 'copie'} — ${i.lim === 0 ? 'Proibita' : `max ${i.lim}`} (banlist ${banName(fmt)})</span>`).join('')}</div>`;
  const secs = mtg ? [['main', 'Main Deck', 60, Infinity], ['side', 'Sideboard', 0, 15]] : DECK_SECTIONS;
  $('#deckBody').innerHTML = tools + warn + secs.map(([s, label, min, max]) => {
    const n = deckCount(d, s);
    const state = n > max ? ' bad' : (s === 'main' && n < min ? ' warn' : ' ok');
    const copies = d[s].flatMap(e => Array.from({ length: e.qty }, () => e));
    return `<div class="dsec" data-sec="${s}">
      <div class="dsec-h"><b>${label}</b><span class="dcount${state}">${n}<small> / ${s === 'main' ? (mtg ? '60+' : '40–60') : max}</small></span><span class="sp"></span>
        <button class="zadd" data-add="${s}" aria-label="Aggiungi carte">${icon('plus')}</button></div>
      ${s === 'main' && n ? (mtg ? mtgStatsHTML(d) : `<p class="dsum">${nM} mostri · ${nS} magie · ${nT} trappole</p>`) : ''}
      <div class="dgrid">${copies.length
        ? copies.map(e => `<button class="dcard${overIds.has(e.card.id) ? ' over' : ''}" data-s="${s}" data-id="${e.card.id}"${hc(e.card)}><img src="${esc(e.card.small)}" alt="${esc(e.card.name)}" loading="lazy">${mtg ? mtgBadge(e.card) : banBadge(e.card.id)}${d.versions && d.versions[e.card.id] > 0 ? '<i class="pre-badge">PRE</i>' : ''}</button>`).join('')
        : `<p class="muted small">Tocca ＋ per aggiungere carte.</p>`}</div>
    </div>`;
  }).join('');
}

function addToDeck(s) {
  const d = currentDeck;
  openSearch(`Aggiungi al ${sectionLabel(s)}`, card => {
    const where = deckAdd(d, card, s);
    if (!where) return;
    toast(`+1 ${card.name}` + (where !== s ? ` → ${sectionLabel(where)}` : ''));
    renderDeck();
  }, { deck: null, keepOpen: true, format: isMtg(d) ? 'mtg-modern' : fmtOf(d), badge: c => copiesOf(d, c.id),
       searchFn: isMtg(d) ? searchMtg : null,
       hint: isMtg(d) ? 'Vengono mostrate solo le carte legali in Modern. Puoi cercare per nome inglese o italiano.'
         : fmtOf(d) === 'edison' ? 'Formato Edison: vengono mostrate solo le carte uscite fino al 2010.' : 'Tocca una carta per aggiungerne una copia (anche più volte).' });
}

function deckCardSheet(s, id) {
  const d = currentDeck;
  const e = d[s].find(x => x.card.id === id);
  if (!e) return;
  const other = s === 'side' ? (isExtraCard(e.card) ? 'extra' : 'main') : 'side';
  openSheet(`${cardHeadHTML(e.card)}
    ${banLineHTML(id, e.card)}
    <div class="qty-row"><span>Copie nel ${sectionLabel(s)}</span>
      <button class="qbtn" id="qMinus" aria-label="Togli una copia">−</button><b id="qVal">${e.qty}</b><button class="qbtn" id="qPlus" aria-label="Aggiungi una copia">+</button></div>
    <div class="row-btns">
      <button class="btn" id="qMove">${icon('swap')} Sposta 1 nel ${sectionLabel(other)}</button>
      <button class="btn danger" id="qDel">${icon('trash')} Rimuovi</button>
    </div>
    <div id="verBox"></div>
    ${e.card.desc ? `<div class="desc" id="curDesc">${esc(e.card.desc)}</div>` : ''}`);
  // carte con una versione originale (pre-errata): si sceglie quale effetto usare nel duello
  loadErrata().then(map => {
    const vers = map.get(+id);
    const box = document.getElementById('verBox');
    if (!vers || !box) return;
    const ed = fmtOf(d) === 'edison', auto = ed && ED_ORIG.has(+id);
    const saved = (d.versions || {})[id] || 0;
    const cur = saved === -1 ? 0 : saved || (auto ? vers[0].p : 0);
    const opt = (v, label, sub) => `<button class="ver-opt${+cur === +v ? ' on' : ''}" data-v="${v}"><b>${label}</b><small>${sub}</small></button>`;
    box.innerHTML = `<div class="ver-box"><h3>Versione dell'effetto nel duello</h3>
      <p class="muted small">${ed ? (auto ? 'Nei duelli Edison questa carta usa già il testo originale del 2010. Se vuoi, scegli quello di oggi.' : 'Nel 2010 il testo poteva essere diverso: controlla quale effetto vuoi usare.') : 'Questa carta ha anche una versione originale, precedente alle errata.'}</p>
      <div class="ver-opts">${opt(0, 'Attuale', 'testo di oggi, dopo le errata')}${vers.map((v, i) => opt(v.p, `Originale (pre-errata)${vers.length > 1 ? ' ' + (i + 1) : ''}`, 'effetto com\'era prima')).join('')}</div>
      <div class="desc ver-desc" id="verDesc"></div></div>`;
    const showDesc = v => {
      const x = vers.find(y => +y.p === +v);
      $('#verDesc').textContent = x ? x.d : '';
      $('#verDesc').hidden = !x;
      const cd = document.getElementById('curDesc'); if (cd) cd.hidden = !!x;
    };
    showDesc(cur);
    box.querySelector('.ver-opts').onclick = ev => {
      const b = ev.target.closest('[data-v]');
      if (!b) return;
      const v = +b.dataset.v;
      d.versions = Object.assign({}, d.versions);
      if (v && !(auto && v === vers[0].p)) d.versions[id] = v; else if (!v && auto) d.versions[id] = -1; else delete d.versions[id];
      d.updated = Date.now();
      saveData();
      box.querySelectorAll('.ver-opt').forEach(x => x.classList.toggle('on', x === b));
      showDesc(v);
      renderDeck();
      toast(v ? 'Nel duello userà l\'effetto originale (pre-errata)' : 'Nel duello userà l\'effetto attuale');
    };
  });
  const refresh = () => {
    const cur = d[s].find(x => x.card.id === id);
    if (!cur) dismissSheet(); else $('#qVal').textContent = cur.qty;
    renderDeck();
  };
  $('#qPlus').onclick = () => { if (deckAdd(d, e.card, s) === s) refresh(); else renderDeck(); };
  $('#qMinus').onclick = () => { deckRemove(d, s, id, 1); refresh(); };
  $('#qMove').onclick = () => {
    deckRemove(d, s, id, 1);
    deckPut(d, other, e.card, 1);
    saveData(); refresh();
    toast(`Spostata nel ${sectionLabel(other)}`);
  };
  $('#qDel').onclick = () => { deckRemove(d, s, id, Infinity); refresh(); };
}

/* ---------- Trascinamento delle carte nel deck ----------
   touch: pressione lunga (così lo scorrimento della pagina resta libero); mouse: basta trascinare */
function setupDeckDrag() {
  const body = $('#deckBody'), trash = $('#deckTrash');
  let pend = null, drag = null, suppressClick = false;

  const clearMarks = () => {
    document.querySelectorAll('.drop-before, .drop-after, .drop-sec').forEach(el => el.classList.remove('drop-before', 'drop-after', 'drop-sec'));
    trash.classList.remove('over');
  };

  const moveGhost = () => {
    drag.ghost.style.transform = `translate(${drag.x - drag.w / 2}px, ${drag.y - drag.h * 0.65}px) scale(1.12)`;
  };

  const updateTarget = () => {
    clearMarks();
    const el = document.elementFromPoint(drag.x, drag.y);
    let t = null;
    if (el && el.closest('#deckTrash')) {
      t = { trash: true };
      trash.classList.add('over');
    } else {
      const sec = el && el.closest('.dsec');
      if (sec) {
        const card = el.closest('.dcard');
        if (card && card !== drag.src) {
          const r = card.getBoundingClientRect();
          const after = drag.x > r.left + r.width / 2;
          t = { s: sec.dataset.sec, refId: idOf(card.dataset.id), after };
          card.classList.add(after ? 'drop-after' : 'drop-before');
        } else if (!card) {
          t = { s: sec.dataset.sec, end: true };
        }
        sec.classList.add('drop-sec');
      }
    }
    drag.target = t;
  };

  const autoScroll = () => {
    if (!drag) return;
    const r = body.getBoundingClientRect(), edge = 70;
    let v = 0;
    if (drag.y < r.top + edge) v = -Math.min(18, (r.top + edge - drag.y) / 3);
    else if (drag.y > r.bottom - edge) v = Math.min(18, (drag.y - (r.bottom - edge)) / 3);
    if (v) { body.scrollTop += v; updateTarget(); }
    requestAnimationFrame(autoScroll);
  };

  const startDrag = () => {
    const p = pend;
    pend = null;
    if (!p || !p.card.isConnected) return;
    const r = p.card.getBoundingClientRect();
    const ghost = p.card.querySelector('img').cloneNode();
    ghost.className = 'drag-ghost';
    ghost.style.width = r.width + 'px';
    document.body.appendChild(ghost);
    p.card.classList.add('dragging');
    drag = { src: p.card, s: p.card.dataset.s, id: idOf(p.card.dataset.id), ghost, w: r.width, h: r.height, x: p.lx, y: p.ly, pid: p.pid, target: null };
    trash.hidden = false;
    document.body.classList.add('deck-dragging');
    moveGhost();
    updateTarget();
    requestAnimationFrame(autoScroll);
  };

  const stopDrag = () => {
    clearMarks();
    drag.ghost.remove();
    drag.src.classList.remove('dragging');
    trash.hidden = true;
    document.body.classList.remove('deck-dragging');
    const info = { s: drag.s, id: drag.id, target: drag.target };
    drag = null;
    return info;
  };

  body.addEventListener('pointerdown', e => {
    const card = e.target.closest('.dcard');
    if (!card || drag || (e.pointerType === 'mouse' && e.button !== 0)) return;
    pend = { card, pid: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, mouse: e.pointerType === 'mouse' };
    if (!pend.mouse) pend.timer = setTimeout(startDrag, 380);
  });

  window.addEventListener('pointermove', e => {
    if (pend && e.pointerId === pend.pid) {
      pend.lx = e.clientX; pend.ly = e.clientY;
      const dist = Math.hypot(e.clientX - pend.x, e.clientY - pend.y);
      if (pend.mouse) { if (dist > 6) startDrag(); }
      else if (dist > 10) { clearTimeout(pend.timer); pend = null; }   // è uno scorrimento
      return;
    }
    if (drag && e.pointerId === drag.pid) {
      drag.x = e.clientX; drag.y = e.clientY;
      moveGhost();
      updateTarget();
    }
  });

  const end = (e, cancelled) => {
    if (pend && e.pointerId === pend.pid) { clearTimeout(pend.timer); pend = null; return; }
    if (!drag || e.pointerId !== drag.pid) return;
    const info = stopDrag();
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 80);
    if (!cancelled && info.target) applyDeckDrop(info);
  };
  window.addEventListener('pointerup', e => end(e, false));
  window.addEventListener('pointercancel', e => end(e, true));

  // durante il trascinamento la pagina non deve scorrere
  document.addEventListener('touchmove', e => { if (drag) e.preventDefault(); }, { passive: false });
  body.addEventListener('contextmenu', e => { if (e.target.closest('.dcard')) e.preventDefault(); });
  body.addEventListener('click', e => { if (suppressClick) { e.stopPropagation(); e.preventDefault(); } }, true);
}

function applyDeckDrop({ s, id, target: t }) {
  const d = currentDeck;
  if (!d) return;
  const e = d[s].find(x => x.card.id === id);
  if (!e) return;
  if (t.trash) {
    deckRemove(d, s, id, 1);
    renderDeck();
    toast(`−1 ${e.card.name}`);
    return;
  }
  const ts = t.s, extra = isExtraCard(e.card);
  if ((ts === 'main' && extra) || (ts === 'extra' && !extra)) {
    toast(extra ? "Questa carta va nell'Extra Deck" : "Nell'Extra Deck solo Fusion, Synchro, Xyz e Link");
    return;
  }
  const arr = d[ts];
  const indexOfRef = () => {
    if (t.end) return arr.length;
    const i = arr.findIndex(x => x.card.id === t.refId);
    return i < 0 ? arr.length : i + (t.after ? 1 : 0);
  };
  if (ts === s) {
    // stessa sezione: cambia l'ordine (si spostano tutte le copie insieme)
    if (t.refId === id) return;
    arr.splice(arr.indexOf(e), 1);
    arr.splice(indexOfRef(), 0, e);
  } else {
    // sezione diversa: si sposta 1 copia
    e.qty--;
    if (e.qty <= 0) d[s] = d[s].filter(x => x !== e);
    const te = arr.find(x => x.card.id === id);
    if (te) te.qty++;
    else arr.splice(indexOfRef(), 0, { card: e.card, qty: 1 });
    toast(`Spostata nel ${sectionLabel(ts)}`);
  }
  d.ordered = true;
  d.updated = Date.now();
  saveData();
  renderDeck();
}

/* ---------- Test mano ---------- */
let handState = null;

function shuffled(arr) {
  const a = [...arr], r = new Uint32Array(1);
  for (let i = a.length - 1; i > 0; i--) {
    crypto.getRandomValues(r);
    const j = r[0] % (i + 1);
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function openHand(fresh) {
  const d = currentDeck;
  if (!d) return;
  const H = isMtg(d) ? 7 : 5;
  if (deckCount(d, 'main') < H) { toast(`Servono almeno ${H} carte nel Main Deck`); return; }
  if (fresh || !handState || handState.deckId !== d.id) {
    const pile = d.main.flatMap(e => Array.from({ length: e.qty }, () => e.card));
    handState = { deckId: d.id, pile: shuffled(pile), n: H };
  }
  const hand = handState.pile.slice(0, handState.n);
  const left = handState.pile.length - handState.n;
  const ids = new Set(hand.map(c => c.id));
  const linked = data.combos.filter(c => c.deckId === d.id);
  const pool = linked.length ? linked : data.combos;
  const playable = pool.filter(c => { const r = rootsOf(c); return r.length && r.every(n => ids.has(n.card.id)); });
  const drawn = handState.n - H;

  openSheet(`<h2>Test mano</h2>
    <p class="muted small" style="margin-top:-6px">${drawn ? `Mano iniziale + ${drawn} pescat${drawn === 1 ? 'a' : 'e'}` : 'Mano iniziale'} · ${left} carte nel deck</p>
    <div class="hand${isMtg(d) ? ' mtg' : ''}${fresh ? ' deal' : ''}">${hand.map((c, i) => `<button class="hcard" data-i="${i}"${hc(c)} style="--d:${i * 70}ms"><img src="${esc(c.small)}" alt=""><span>${esc(c.name)}</span></button>`).join('')}</div>
    <div class="row-btns">
      <button class="btn primary" id="hNew">${icon('replace')} ${isMtg(d) ? 'Mulligan / nuova mano' : 'Nuova mano'}</button>
      <button class="btn" id="hDraw"${left ? '' : ' disabled'}>${icon('plus')} Pesca 1</button>
    </div>
    ${isMtg(d) ? '' : `<label class="lbl">Combo che puoi iniziare</label>
    ${playable.length
      ? `<div class="menu" id="hCombos">${playable.map(c => `<button data-id="${c.id}">${icon('play')} ${esc(c.name)}</button>`).join('')}</div>`
      : `<p class="muted small">${pool.length ? 'Nessuna delle tue combo parte da questa mano.' : 'Crea delle combo collegate a questo deck: qui vedrai quali puoi iniziare con la mano pescata.'}</p>`}`}`);

  $('#hNew').onclick = () => openHand(true);
  $('#hDraw').onclick = () => { handState.n++; openHand(false); };
  $('#sheet .hand').onclick = e => {
    const b = e.target.closest('.hcard');
    if (!b) return;
    const c = hand[+b.dataset.i];
    openSheet(`${cardHeadHTML(c)}${c.desc ? `<div class="desc">${esc(c.desc)}</div>` : ''}
      <div class="row-btns"><button class="btn" id="hBack">${icon('back')} Torna alla mano</button></div>`);
    $('#hBack').onclick = () => openHand(false);
  };
  if (!isMtg(d) && playable.length) $('#hCombos').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    dismissSheet();
    closeDeck();
    openEditor(b.dataset.id);
  };
}

function chooseDeck(curId) {
  return new Promise(resolve => {
    openSheet(`<h2>Con quale deck?</h2>
      <p class="muted small" style="margin-top:-6px">Quando cerchi una carta, quelle del deck compaiono per prime.</p>
      <div class="menu" id="cdList">
        ${data.decks.filter(d => !isMtg(d)).map(d => `<button data-id="${d.id}"${d.id === curId ? ' class="on"' : ''}>${icon('board')} ${esc(d.name)}</button>`).join('')}
        <button data-id="">${icon('close')} Nessun deck</button>
      </div>`, { onClose: () => resolve(curId || null) });
    $('#cdList').onclick = e => {
      const b = e.target.closest('button');
      if (!b) return;
      dismissSheet();
      resolve(b.dataset.id || null);
    };
  });
}

function deckMenu(id, fromDeck) {
  const d = deckById(id);
  if (!d) return;
  const mtg = isMtg(d);
  openSheet(`<h2>${esc(d.name)}</h2><div class="menu">
    ${fromDeck ? '' : `<button data-a="open">${icon('edit')} Apri</button>`}
    ${mtg ? '' : `<button data-a="combo">${icon('plus')} Nuova combo con questo deck</button>`}
    ${fromDeck ? '' : `<button data-a="rename">${icon('edit')} Rinomina</button>`}
    ${mtg ? '' : `<button data-a="format">${icon('board')} Formato: ${FORMATS[fmtOf(d)].label}</button>`}
    ${mtg ? '' : `<button data-a="sleeve">${icon('hand')} Sleeve: ${esc(sleeveName(d))}</button>`}
    ${fromDeck ? `<button data-a="sort">${icon('layout')} Riordina per tipo</button>` : ''}
    <button data-a="dup">${icon('copy')} Duplica</button>
    ${mtg ? `<button data-a="mtgtxt">${icon('download')} Esporta lista (.txt)</button>
    <button data-a="mtgcopy">${icon('copy')} Copia lista</button>` : `<button data-a="ydk">${icon('download')} Esporta .ydk</button>`}
    <button data-a="json">${icon('download')} Esporta backup (.json)</button>
    <button data-a="del" class="danger">${icon('trash')} Elimina</button></div>`);
  $('#sheet .menu').onclick = async e => {
    const a = e.target.closest('button')?.dataset.a;
    if (!a) return;
    if (a === 'open') { dismissSheet(); openDeck(id); }
    else if (a === 'sleeve') { dismissSheet(); chooseSleeve(d); }
    else if (a === 'format') { dismissSheet(); changeDeckFormat(d); }
    else if (a === 'sort') { dismissSheet(); sortDeck(d); d.updated = Date.now(); saveData(); renderDeck(); toast('Carte riordinate per tipo'); }
    else if (a === 'combo') { dismissSheet(); if (currentDeck) closeDeck(); newCombo(id); }
    else if (a === 'rename') {
      const v = await askText('Rinomina deck', d.name, 'Salva');
      if (v) { d.name = v; d.updated = Date.now(); saveData(); renderHome(); }
    }
    else if (a === 'dup') {
      dismissSheet();
      const c = clone(d);
      c.id = uid(); c.name = d.name + ' (copia)'; c.created = c.updated = Date.now();
      data.decks.push(c);
      saveData();
      if (currentDeck) openDeck(c.id, false); else renderHome();
      toast('Deck duplicato');
    }
    else if (a === 'ydk') { dismissSheet(); shareFile(deckToYdk(d), fileBase(d.name) + '.ydk', 'text/plain'); }
    else if (a === 'mtgtxt') { dismissSheet(); shareFile(mtgDeckText(d), fileBase(d.name) + '.txt', 'text/plain'); }
    else if (a === 'mtgcopy') {
      dismissSheet();
      try { await navigator.clipboard.writeText(mtgDeckText(d)); toast('Lista copiata'); }
      catch { toast('Impossibile copiare: usa "Esporta lista"'); }
    }
    else if (a === 'json') { dismissSheet(); exportData({ decks: [d] }, fileName(d.name)); }
    else if (a === 'del') {
      dismissSheet();
      if (!confirm(`Eliminare il deck "${d.name}"?`)) return;
      data.decks = data.decks.filter(x => x.id !== id);
      markDeleted('decks', id);
      saveData();
      if (currentDeck && currentDeck.id === id) { currentDeck = null; $('#deckView').hidden = true; $('#home').hidden = false; }
      renderHome();
      toast('Deck eliminato');
    }
  };
}

/* ---------- Formato .ydk ---------- */
function deckToYdk(d) {
  const lines = ['#created by Duelist Lab', '#main'];
  const push = s => d[s].forEach(e => { for (let i = 0; i < e.qty; i++) lines.push(String(e.card.id)); });
  push('main'); lines.push('#extra'); push('extra'); lines.push('!side'); push('side');
  return lines.join('\n') + '\n';
}

function parseYdk(text) {
  const sec = { main: [], extra: [], side: [] };
  let cur = 'main';
  for (const raw of text.split(/\r?\n/)) {
    const l = raw.trim();
    if (/^#main/i.test(l)) cur = 'main';
    else if (/^#extra/i.test(l)) cur = 'extra';
    else if (/^!side/i.test(l)) cur = 'side';
    else if (/^\d+$/.test(l)) sec[cur].push(+l);
  }
  return sec;
}

/* scarica i dati delle carte per id (anche artwork alternativi), prima nella lingua scelta poi in inglese */
async function fetchByIds(ids) {
  const map = new Map();
  const langs = settings.lang === 'en' ? ['en'] : [settings.lang, 'en'];
  let todo = [...new Set(ids)];
  for (const lang of langs) {
    for (let i = 0; i < todo.length; i += 50) {
      let url = `${API}?id=${todo.slice(i, i + 50).join(',')}`;
      if (lang !== 'en') url += `&language=${lang}`;
      const r = await fetch(url);
      const j = await r.json().catch(() => ({}));
      for (const raw of (j.data || [])) {
        const c = normCard(raw);
        c.lang = lang;
        map.set(raw.id, c);
        for (const im of raw.card_images || []) map.set(im.id, c);
      }
    }
    todo = todo.filter(id => !map.has(id));
    if (!todo.length) break;
  }
  return map;
}

async function importYdk(text, name) {
  const sec = parseYdk(text);
  const all = [...sec.main, ...sec.extra, ...sec.side];
  if (!all.length) { toast('File .ydk vuoto o non valido'); return; }
  const format = await chooseFormat('Formato del deck importato');
  if (!format) return;
  toast('Importo il deck…');
  let map;
  try { map = await fetchByIds(all); } catch { toast('Serve internet per importare un .ydk'); return; }
  const d = { id: uid(), name: name || 'Deck importato', format, main: [], extra: [], side: [], created: Date.now(), updated: Date.now() };
  let missing = 0;
  for (const [s] of DECK_SECTIONS) {
    for (const id of sec[s]) {
      const c = map.get(id);
      if (c) deckPut(d, s, c, 1); else missing++;
    }
  }
  data.decks.push(d);
  saveData();
  homeTab = 'decks';
  openDeck(d.id);
  toast(missing ? `Deck importato (${missing} carte non trovate)` : 'Deck importato');
  checkEdisonPool(d);
}

/* Disposizione automatica a livelli, dall'alto verso il basso */
function autoLayout() {
  const c = current, N = c.nodes.length;
  if (!N) return;
  const ids = new Set(c.nodes.map(n => n.id));
  const edges = c.edges.filter(e => ids.has(e.from) && ids.has(e.to) && e.from !== e.to).sort((a, b) => a.step - b.step);
  const depth = new Map(c.nodes.map(n => [n.id, 0]));
  for (let i = 0; i < N; i++) {
    let changed = false;
    for (const e of edges) {
      const d = depth.get(e.from) + 1;
      if (d > depth.get(e.to) && d < N) { depth.set(e.to, d); changed = true; }
    }
    if (!changed) break;
  }
  const layers = [];
  for (const n of c.nodes) { const d = depth.get(n.id); (layers[d] || (layers[d] = [])).push(n); }
  const pos = new Map();
  layers.filter(Boolean).forEach((layer, row) => {
    const key = new Map(layer.map(n => {
      const parents = edges.filter(e => e.to === n.id && pos.has(e.from)).map(e => pos.get(e.from).x);
      return [n.id, parents.length ? parents.reduce((s, v) => s + v, 0) / parents.length : n.x];
    }));
    layer.sort((a, b) => key.get(a.id) - key.get(b.id));
    layer.forEach((n, i) => {
      pos.set(n.id, { x: Math.round((i - (layer.length - 1) / 2) * (NODE_W + GAP_X)), y: row * (NODE_H + GAP_Y) });
    });
  });
  for (const n of c.nodes) { const p = pos.get(n.id); n.x = p.x; n.y = p.y; }
  persist(); renderGraph(); fitView();
}

/* ---------- Gesti: trascina, pan, pinch-zoom ---------- */
function setupCanvas() {
  const cv = $('#canvas');
  const pointers = new Map();
  let g = null, lastBgTap = null;
  const local = (x, y) => { const r = cv.getBoundingClientRect(); return { x: x - r.left, y: y - r.top }; };

  cv.addEventListener('pointerdown', e => {
    if (e.target.closest('.banner')) return;
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    try { cv.setPointerCapture(e.pointerId); } catch {}
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pointers.size === 1) {
      const nodeEl = e.target.closest('.node'), labelEl = e.target.closest('.elabel');
      g = { type: nodeEl ? 'node' : labelEl ? 'label' : 'pan', id: (nodeEl || labelEl)?.dataset.id,
            sx: e.clientX, sy: e.clientY, moved: false, vx: view.x, vy: view.y };
      if (g.type === 'node') { const n = nodeById(g.id); g.nx = n.x; g.ny = n.y; g.el = nodeEl; }
    } else if (pointers.size === 2) {
      const [p1, p2] = [...pointers.values()];
      const mid = local((p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
      if (g && g.type === 'node' && g.moved) persist();
      g = { type: 'pinch', d0: Math.hypot(p1.x - p2.x, p1.y - p2.y) || 1, k0: view.k,
            wx: (mid.x - view.x) / view.k, wy: (mid.y - view.y) / view.k, moved: true };
    }
  });

  cv.addEventListener('pointermove', e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (!g) return;
    if (g.type === 'pinch') {
      if (pointers.size < 2) return;
      const [p1, p2] = [...pointers.values()];
      const mid = local((p1.x + p2.x) / 2, (p1.y + p2.y) / 2);
      const k = clamp(g.k0 * Math.hypot(p1.x - p2.x, p1.y - p2.y) / g.d0, 0.25, 2.5);
      view.k = k; view.x = mid.x - g.wx * k; view.y = mid.y - g.wy * k;
      applyView();
      return;
    }
    const dx = e.clientX - g.sx, dy = e.clientY - g.sy;
    if (!g.moved && Math.hypot(dx, dy) > 6) g.moved = true;
    if (!g.moved) return;
    if (g.type === 'node' && !play) {
      const n = nodeById(g.id);
      n.x = Math.round(g.nx + dx / view.k); n.y = Math.round(g.ny + dy / view.k);
      g.el.style.left = n.x + 'px'; g.el.style.top = n.y + 'px';
      renderEdges();
    } else {
      view.x = g.vx + dx; view.y = g.vy + dy;
      applyView();
    }
  });

  const end = e => {
    if (!pointers.has(e.pointerId)) return;
    pointers.delete(e.pointerId);
    if (!g) return;
    if (g.type === 'pinch') { if (pointers.size === 0) g = null; return; }
    const was = g; g = null;
    if (e.type === 'pointercancel') { if (was.type === 'node' && was.moved) persist(); return; }
    if (was.moved) { if (was.type === 'node' && !play) persist(); return; }
    if (play) {
      if (was.type === 'node') openNodeSheet(was.id);
      else if (was.type === 'label') { const i = play.steps.findIndex(x => x.id === was.id); if (i >= 0) playGo(i); }
      return;
    }
    if (was.type === 'node') onNodeTap(was.id);
    else if (was.type === 'label') { if (linkFrom) cancelLink(); editEdge(was.id); }
    else {
      // doppio clic / doppio tocco su un punto vuoto: aggiunge una carta proprio lì
      const now = Date.now(), pt = local(e.clientX, e.clientY);
      if (lastBgTap && now - lastBgTap.t < 400 && Math.hypot(pt.x - lastBgTap.x, pt.y - lastBgTap.y) < 30) {
        lastBgTap = null;
        if (linkFrom) cancelLink();
        addFreeCard({ x: (pt.x - view.x) / view.k, y: (pt.y - view.y) / view.k });
        return;
      }
      lastBgTap = { t: now, x: pt.x, y: pt.y };
      if (linkFrom) cancelLink();
      else if (sel) { sel = null; updateSelClasses(); renderBar(); }
    }
  };
  cv.addEventListener('pointerup', end);
  cv.addEventListener('pointercancel', end);

  cv.addEventListener('wheel', e => {
    e.preventDefault();
    const p = local(e.clientX, e.clientY);
    zoomAt(p, view.k * Math.exp(-e.deltaY * (e.ctrlKey ? 0.01 : 0.0015)));
  }, { passive: false });
}

function onNodeTap(id) {
  if (linkFrom) {
    if (id === linkFrom) { cancelLink(); return; }
    const from = linkFrom;
    if (current.edges.some(e => e.from === from && e.to === id)) { toast('Queste carte sono già collegate'); cancelLink(); return; }
    cancelLink();
    sel = id; updateSelClasses(); renderBar();
    pickAction(from, id, (action, note, meta) => { if (action !== null) addEdge(from, id, action, note, meta); });
    return;
  }
  if (sel === id) { openNodeSheet(id); return; }
  sel = id;
  updateSelClasses(); renderBar();
}

/* =========================================================
   ACCOUNT E SINCRONIZZAZIONE (Firebase Authentication + Firestore)
   I dati restano anche sul dispositivo (localStorage): Firebase è la copia
   condivisa tra iPhone e PC. Vince sempre la versione modificata più di recente.
   ========================================================= */
const FIREBASE_CONFIG = {
  apiKey: 'AIzaSyApGlnUewfuf1BqRR9e6qvwy7XxhxeXHYA',
  authDomain: 'combo--lab.firebaseapp.com',
  projectId: 'combo--lab',
  storageBucket: 'combo--lab.firebasestorage.app',
  messagingSenderId: '343425631690',
  appId: '1:343425631690:web:9df781cee2c2fca0da7b33'
};
const FB_VERSION = '10.14.1';
const KEY_SYNC = 'combolab.sync.v1';
const COLLS = ['combos', 'decks'];
let fb = null, fbLoading = null, cloudUser = null, cloudState = 'off', cloudUnsubs = [];
let syncMeta = Object.assign({ uid: null, synced: {}, pendingDel: [] }, loadJSON(KEY_SYNC, {}));
let syncTimer = null, pushing = false, pushAgain = false, cloudReady = false, dirtyPending = false;
const saveSyncMeta = () => { try { localStorage.setItem(KEY_SYNC, JSON.stringify(syncMeta)); } catch { /* ignore */ } };

const CLOUD_LABEL = {
  off: 'Non connesso',
  syncing: 'Sincronizzazione in corso…',
  ok: 'Sincronizzato',
  offline: 'Offline: le modifiche verranno inviate appena torni online',
  error: 'Errore di sincronizzazione: riprova più tardi'
};

function loadFirebase() {
  if (fb) return Promise.resolve(fb);
  if (!fbLoading) {
    fbLoading = (async () => {
      const base = `https://www.gstatic.com/firebasejs/${FB_VERSION}/`;
      const [A0, A, F] = await Promise.all([
        import(base + 'firebase-app.js'), import(base + 'firebase-auth.js'), import(base + 'firebase-firestore.js')
      ]);
      const app = A0.initializeApp(FIREBASE_CONFIG);
      fb = { A, F, auth: A.getAuth(app), db: F.getFirestore(app) };
      A.onAuthStateChanged(fb.auth, onAuthChange);
      return fb;
    })().catch(e => { fbLoading = null; throw e; });
  }
  return fbLoading;
}

function initCloud() {
  window.addEventListener('online', () => { if (cloudUser) pushDirty(); });
  window.addEventListener('offline', () => { if (cloudUser) setCloudState('offline'); });
  $('#cloudBtn').onclick = () => openAccount();
  document.querySelectorAll('.save-ind').forEach(el => {
    el.onclick = () => { if (cloudUser && cloudState === 'error') pushDirty(); else openAccount(); };
  });
  window.addEventListener('online', renderSaveInd);
  window.addEventListener('offline', renderSaveInd);
  setCloudState('off');
  // carica Firebase all'avvio solo se su questo dispositivo è già stato fatto l'accesso
  if (syncMeta.uid) loadFirebase().catch(() => setCloudState('offline'));
}

/* indicatore "Salvato" in alto a destra dentro combo e deck */
const SAVE_TITLE = {
  local: 'Salvato su questo dispositivo. Accedi per sincronizzarlo con gli altri dispositivi.',
  saving: 'Invio delle modifiche al tuo account…',
  saved: 'Salvato sul dispositivo e nel tuo account',
  offline: 'Offline: salvato sul dispositivo, verrà inviato appena torni online',
  error: 'Salvato sul dispositivo, ma la sincronizzazione non è riuscita. Tocca per riprovare.'
};
function renderSaveInd() {
  let st;
  if (!cloudUser) st = 'local';
  else if (!navigator.onLine || cloudState === 'offline') st = 'offline';
  else if (cloudState === 'error') st = 'error';
  else if (cloudState === 'syncing' || dirtyPending) st = 'saving';
  else st = 'saved';
  const txt = { local: 'Salvato', saving: 'Salvataggio…', saved: 'Salvato', offline: 'Offline', error: 'Non sincronizzato' }[st];
  const ic = st === 'saving' ? '<i class="spin"></i>' : (st === 'offline' || st === 'error') ? icon('cloud') : icon('check');
  document.querySelectorAll('.save-ind').forEach(el => {
    el.className = 'save-ind s-' + st;
    el.innerHTML = `${ic}<span>${txt}</span>`;
    el.title = SAVE_TITLE[st];
    el.setAttribute('aria-label', SAVE_TITLE[st]);
  });
}

function setCloudState(s) {
  cloudState = s;
  renderSaveInd();
  const b = $('#cloudBtn');
  b.className = 'icon-btn cloud-btn ' + (cloudUser ? 'st-' + s : 'st-none');
  b.title = cloudUser ? CLOUD_LABEL[s] : 'Accedi per sincronizzare';
  const st = $('#acctStatus');
  if (st) st.textContent = CLOUD_LABEL[s];
}

function onAuthChange(user) {
  cloudUser = user;
  cloudReady = false;
  cloudUnsubs.forEach(u => u());
  cloudUnsubs = [];
  if (!user) { setCloudState('off'); friendsAuth(null); return; }
  if (syncMeta.uid !== user.uid) {            // primo accesso con questo account su questo dispositivo
    syncMeta = { uid: user.uid, synced: {}, pendingDel: [] };
    saveSyncMeta();
  }
  setCloudState(navigator.onLine ? 'syncing' : 'offline');
  friendsAuth(user);
  const first = new Set(), reconciled = new Set();
  for (const coll of COLLS) {
    const ref = fb.F.collection(fb.db, 'users', user.uid, coll);
    cloudUnsubs.push(fb.F.onSnapshot(ref, { includeMetadataChanges: true }, snap => {
      applyRemote(coll, snap);
      // al primo elenco confermato dal server: togli ciò che è stato eliminato da un altro dispositivo
      if (!snap.metadata.fromCache && !reconciled.has(coll)) { reconciled.add(coll); reconcileDeleted(coll, snap); }
      if (!first.has(coll)) {
        first.add(coll);
        if (first.size === COLLS.length) {   // dopo aver letto tutto, invia ciò che manca online
          cloudReady = true;
          pushDirty();
          refreshCardTexts();
        }
      }
    }, err => { console.warn('sync', err); setCloudState('error'); }));
  }
}

const validRemote = (coll, o) => coll === 'combos'
  ? Array.isArray(o.nodes) && Array.isArray(o.edges)
  : ['main', 'extra', 'side'].every(s => Array.isArray(o[s]));

function applyRemote(coll, snap) {
  const arr = data[coll];
  let changed = false;
  for (const ch of snap.docChanges()) {
    const id = ch.doc.id, key = coll + '/' + id;
    const i = arr.findIndex(x => x.id === id);
    if (ch.type === 'removed') {
      // eliminato su un altro dispositivo: lo tolgo solo se qui non è stato modificato dopo
      if (i >= 0 && (arr[i].updated || 0) <= (syncMeta.synced[key] ?? -1)) {
        arr.splice(i, 1);
        changed = true;
        onRemoteRemoved(coll, id);
      }
      delete syncMeta.synced[key];
      continue;
    }
    if (ch.doc.metadata.hasPendingWrites || syncMeta.pendingDel.includes(key)) continue;
    const remote = ch.doc.data();
    remote.id = id;
    if (!validRemote(coll, remote)) continue;
    const local = i >= 0 ? arr[i] : null;
    const ru = remote.updated || 0, lu = local ? (local.updated || 0) : -1;
    if (ru > lu) {
      if (local) arr[i] = remote; else arr.push(remote);
      changed = true;
      onRemoteReplaced(coll, id, remote);
    }
    if (ru >= lu) syncMeta.synced[key] = ru;
  }
  saveSyncMeta();
  if (changed) {
    try { localStorage.setItem(KEY_DATA, JSON.stringify(data)); } catch { /* ignore */ }
    if (!$('#home').hidden) renderHome();
  }
}

function reconcileDeleted(coll, snap) {
  const online = new Set(snap.docs.map(d => d.id));
  const arr = data[coll];
  let changed = false;
  for (let i = arr.length - 1; i >= 0; i--) {
    const it = arr[i], key = coll + '/' + it.id;
    if (online.has(it.id) || !(key in syncMeta.synced) || syncMeta.pendingDel.includes(key)) continue;
    // era sincronizzato ma online non c'è più: eliminato altrove (se qui non è stato modificato dopo)
    if ((it.updated || 0) <= syncMeta.synced[key]) {
      arr.splice(i, 1);
      changed = true;
      onRemoteRemoved(coll, it.id);
    }
    delete syncMeta.synced[key];
  }
  saveSyncMeta();
  if (changed) {
    try { localStorage.setItem(KEY_DATA, JSON.stringify(data)); } catch { /* ignore */ }
    if (!$('#home').hidden) renderHome();
  }
}

function onRemoteReplaced(coll, id, obj) {
  if (coll === 'combos' && current && current.id === id) {
    current = obj;
    if (sel && !nodeById(sel)) sel = null;
    if (play) resetPlayUI();
    $('#comboName').value = current.name;
    renderGraph(); renderBar();
  } else if (coll === 'decks' && currentDeck && currentDeck.id === id) {
    currentDeck = obj;
    $('#deckName').value = currentDeck.name;
    renderDeck();
  }
}

function onRemoteRemoved(coll, id) {
  if (coll === 'combos' && current && current.id === id) {
    current = null; resetPlayUI(); dismissSheet();
    $('#editor').hidden = true; $('#home').hidden = false;
    toast('Questa combo è stata eliminata su un altro dispositivo');
  } else if (coll === 'decks' && currentDeck && currentDeck.id === id) {
    currentDeck = null; dismissSheet();
    $('#deckView').hidden = true; $('#home').hidden = false;
    toast('Questo deck è stato eliminato su un altro dispositivo');
  }
}

function markDeleted(coll, id) {
  if (!syncMeta.uid) return;
  const key = coll + '/' + id;
  if (!syncMeta.pendingDel.includes(key)) syncMeta.pendingDel.push(key);
  saveSyncMeta();
}

function scheduleSync() {
  if (!cloudUser) return;
  clearTimeout(syncTimer);
  syncTimer = setTimeout(pushDirty, 1200);
}

/* invia le eliminazioni e tutto ciò che è stato modificato dopo l'ultima sincronizzazione */
async function pushDirty() {
  if (!cloudUser || !fb) return;
  if (pushing) { pushAgain = true; return; }
  pushing = true;
  setCloudState(navigator.onLine ? 'syncing' : 'offline');
  const uid = cloudUser.uid, F = fb.F;
  try {
    for (const key of [...syncMeta.pendingDel]) {
      const [coll, id] = key.split('/');
      await F.deleteDoc(F.doc(fb.db, 'users', uid, coll, id));
      syncMeta.pendingDel = syncMeta.pendingDel.filter(k => k !== key);
      delete syncMeta.synced[key];
      saveSyncMeta();
    }
    for (const coll of COLLS) {
      for (const item of [...data[coll]]) {
        if (!item.updated) item.updated = item.created || Date.now();
        const key = coll + '/' + item.id;
        if (item.updated <= (syncMeta.synced[key] ?? -1)) continue;
        const ver = item.updated;
        await F.setDoc(F.doc(fb.db, 'users', uid, coll, item.id), JSON.parse(JSON.stringify(item)));
        syncMeta.synced[key] = ver;
        saveSyncMeta();
      }
    }
    if (!pushAgain) dirtyPending = false;
    setCloudState(navigator.onLine ? 'ok' : 'offline');
  } catch (e) {
    console.warn('sync', e);
    setCloudState('error');
  }
  pushing = false;
  if (pushAgain) { pushAgain = false; pushDirty(); }
}

function authError(e) {
  const c = (e && e.code) || '';
  if (c.includes('invalid-credential') || c.includes('wrong-password') || c.includes('user-not-found')) return 'Email o password errati.';
  if (c.includes('email-already-in-use')) return 'Esiste già un account con questa email: usa "Accedi".';
  if (c.includes('weak-password')) return 'La password deve avere almeno 6 caratteri.';
  if (c.includes('invalid-email') || c.includes('missing-email')) return 'Email non valida.';
  if (c.includes('missing-password')) return 'Scrivi la password.';
  if (c.includes('network')) return 'Connessione assente: riprova quando sei online.';
  if (c.includes('too-many-requests')) return 'Troppi tentativi: aspetta qualche minuto.';
  if (c.includes('operation-not-allowed') || c.includes('admin-restricted')) return 'La creazione di nuovi account è disattivata.';
  return 'Si è verificato un errore' + (c ? ` (${c})` : '') + '.';
}

async function openAccount(mode = 'login', keepEmail = '') {
  if (cloudUser) {
    openSheet(`<h2>Account</h2>
      <p class="acct-mail">${icon('cloud')} ${esc(cloudUser.email)}</p>
      <p class="muted small" id="acctStatus">${CLOUD_LABEL[cloudState]}</p>
      <p class="muted small">Combo e deck si sincronizzano da soli su tutti i dispositivi in cui accedi con questo account.</p>
      <div class="row-btns">
        <button class="btn" id="acSync">${icon('replace')} Sincronizza ora</button>
        <button class="btn danger" id="acOut">Esci</button>
      </div>`);
    $('#acSync').onclick = () => pushDirty();
    $('#acOut').onclick = async () => {
      if (!confirm('Uscire dall\'account?\nCombo e deck restano su questo dispositivo, ma non verranno più sincronizzati.')) return;
      await friendsSignOut();   // gli amici ti vedono subito OFF
      await fb.A.signOut(fb.auth);
      syncMeta = { uid: null, synced: {}, pendingDel: [] };
      saveSyncMeta();
      friendsChanged();
      dismissSheet();
      toast('Sei uscito dall\'account');
    };
    return;
  }
  const create = mode === 'create';
  openSheet(`<h2>${create ? 'Crea account' : 'Accedi'}</h2>
    <p class="muted small" style="margin-top:-6px">${create
      ? 'Scegli email e password: ti serviranno per accedere da iPhone e PC.'
      : 'Accedi per avere le stesse combo e gli stessi deck su iPhone e PC. Senza account l\'app funziona lo stesso, ma i dati restano solo su questo dispositivo.'}</p>
    <input id="acEmail" class="field" type="email" autocomplete="${create ? 'email' : 'username'}" autocapitalize="off" spellcheck="false" placeholder="Email" value="${esc(keepEmail)}">
    <div class="pass-row">
      <input id="acPass" class="field" type="password" autocomplete="${create ? 'new-password' : 'current-password'}" placeholder="Password${create ? ' (almeno 6 caratteri)' : ''}">
      <button class="eye" id="acEye" type="button">Mostra</button>
    </div>
    ${create ? '<input id="acPass2" class="field" type="password" autocomplete="new-password" placeholder="Ripeti la password">' : ''}
    <p class="small" id="acMsg" style="min-height:1.2em;margin:6px 2px;color:var(--danger)"></p>
    <div class="row-btns" style="margin-top:4px">
      <button class="btn primary" id="acGo">${create ? 'Crea account' : 'Accedi'}</button>
    </div>
    <p class="acct-switch">${create
      ? 'Hai già un account? <button class="linkbtn" id="acSwitch">Accedi</button>'
      : 'Non hai un account? <button class="linkbtn" id="acSwitch">Creane uno</button>'}</p>
    ${create ? '' : '<button class="linkbtn" id="acReset">Password dimenticata?</button>'}
    <p class="muted small">Al primo accesso, le combo e i deck già presenti su questo dispositivo vengono caricati nel tuo account.</p>`);
  const msg = (t, ok) => { const m = $('#acMsg'); m.textContent = t; m.style.color = ok ? 'var(--muted)' : 'var(--danger)'; };
  const creds = () => [$('#acEmail').value.trim(), $('#acPass').value];
  $('#acEye').onclick = () => {
    const show = $('#acPass').type === 'password';
    ['#acPass', '#acPass2'].forEach(s => { const el = $(s); if (el) el.type = show ? 'text' : 'password'; });
    $('#acEye').textContent = show ? 'Nascondi' : 'Mostra';
  };
  $('#acSwitch').onclick = () => openAccount(create ? 'login' : 'create', $('#acEmail').value.trim());
  const run = async () => {
    const [email, pass] = creds();
    if (!email || !pass) { msg('Scrivi email e password.'); return; }
    if (create) {
      if (pass.length < 6) { msg('La password deve avere almeno 6 caratteri.'); return; }
      if (pass !== $('#acPass2').value) { msg('Le due password non coincidono.'); $('#acPass2').focus(); return; }
    }
    msg('Attendi…', true);
    try {
      await loadFirebase();
      if (create) await fb.A.createUserWithEmailAndPassword(fb.auth, email, pass);
      else await fb.A.signInWithEmailAndPassword(fb.auth, email, pass);
      dismissSheet();
      toast(create ? 'Account creato: carico i tuoi dati…' : 'Accesso effettuato: sincronizzo…');
    } catch (e) {
      msg(e && e.code ? authError(e) : 'Impossibile collegarsi: sei offline?');
    }
  };
  $('#acGo').onclick = run;
  ['#acPass', '#acPass2'].forEach(s => { const el = $(s); if (el) el.addEventListener('keydown', e => { if (e.key === 'Enter') run(); }); });
  if (!create) $('#acReset').onclick = async () => {
    const [email] = creds();
    if (!email) { msg('Scrivi prima la tua email qui sopra.'); return; }
    try {
      await loadFirebase();
      await fb.A.sendPasswordResetEmail(fb.auth, email);
      msg('Ti ho mandato un\'email per reimpostare la password (controlla anche lo spam).', true);
    } catch (e) { msg(authError(e)); }
  };
}

/* ---------- Avvio ---------- */
function init() {
  document.querySelectorAll('[data-icon]').forEach(el => { el.innerHTML = icon(el.dataset.icon); });

  // immagine di riserva se l'artwork non si carica
  document.addEventListener('error', e => {
    const t = e.target;
    if (t.tagName === 'IMG' && t.dataset.fb && t.src !== t.dataset.fb) t.src = t.dataset.fb;
  }, true);

  $('#homeSearch').addEventListener('input', renderHome);
  $('#starters').addEventListener('click', e => {
    const b = e.target.closest('.starter');
    if (!b) return;
    const id = +b.dataset.card;
    starterFilter = starterFilter === id ? null : id;
    renderHome();
  });
  $('#comboList').addEventListener('click', e => {
    const item = e.target.closest('.combo-item');
    if (!item) return;
    if (e.target.closest('[data-more]')) comboMenu(item.dataset.id);
    else openEditor(item.dataset.id);
  });
  $('#newComboBtn').onclick = () => { if (settings.game === 'mtg') newMtgDeckMenu(); else if (homeTab === 'decks') newDeckMenu(); else newCombo(); };
  $('#gameTabs').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    settings.game = b.dataset.game;
    saveJSON(KEY_SETTINGS, settings);
    renderHome();
    if (settings.game === 'mtg' || homeTab !== 'duel') animateIn(settings.game === 'mtg' ? $('#mtgDeckList') : (homeTab === 'decks' ? $('#deckList') : $('#comboList')), 'animate-list');
  };
  $('#mtgDeckList').addEventListener('click', e => {
    const item = e.target.closest('.combo-item');
    if (!item) return;
    if (e.target.closest('[data-more]')) deckMenu(item.dataset.id, false);
    else openDeck(item.dataset.id);
  });
  $('#homeTabs').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    homeTab = b.dataset.tab;
    settings.tab = homeTab;
    saveJSON(KEY_SETTINGS, settings);
    renderHome();
    if (!['duel', 'rules', 'friends'].includes(homeTab)) animateIn(homeTab === 'decks' ? $('#deckList') : $('#comboList'), 'animate-list');
  };
  $('#deckList').addEventListener('click', e => {
    const item = e.target.closest('.combo-item');
    if (!item) return;
    if (e.target.closest('[data-more]')) deckMenu(item.dataset.id, false);
    else openDeck(item.dataset.id);
  });
  $('#deckBack').onclick = () => { if (history.state && history.state.deck) history.back(); else closeDeck(); };
  $('#deckMenuBtn').onclick = () => deckMenu(currentDeck.id, true);
  $('#deckSearchBtn').onclick = () => openCardLookup();
  $('#deckName').addEventListener('input', e => { if (currentDeck) { currentDeck.name = e.target.value.trim() || 'Senza nome'; currentDeck.updated = Date.now(); saveData(); } });
  $('#deckName').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
  $('#deckBody').addEventListener('click', e => {
    if (e.target.closest('[data-hand]')) { openHand(true); return; }
    if (e.target.closest('[data-format]')) { changeDeckFormat(currentDeck); return; }
    const add = e.target.closest('[data-add]');
    if (add) { addToDeck(add.dataset.add); return; }
    const dc = e.target.closest('.dcard');
    if (dc) deckCardSheet(dc.dataset.s, idOf(dc.dataset.id));
  });
  $('#settingsBtn').onclick = openSettings;

  $('#backBtn').onclick = () => { if (history.state && history.state.combo) history.back(); else closeEditor(); };
  window.addEventListener('popstate', () => { if (current) closeEditor(); else if (currentDeck) closeDeck(); else dismissSheet(); });
  $('#comboName').addEventListener('input', e => { if (current) { current.name = e.target.value.trim() || 'Senza nome'; persist(); } });
  $('#comboName').addEventListener('keydown', e => { if (e.key === 'Enter') e.target.blur(); });
  $('#comboMenuBtn').onclick = comboEditorMenu;
  $('#bar').addEventListener('click', e => { const b = e.target.closest('button'); if (b) onBar(b.dataset.act); });
  $('#linkCancel').onclick = cancelLink;
  $('#playPanel').addEventListener('click', onPlayPanel);
  $('#backdrop').addEventListener('click', closeSheet);
  $('#sheet').addEventListener('click', e => { if (e.target.closest('.sheet-x')) closeSheet(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if (!$('#sheet').hidden) closeSheet(); else if (linkFrom) cancelLink(); } });
  document.addEventListener('gesturestart', e => e.preventDefault());
  document.addEventListener('visibilitychange', () => { if (document.hidden && current) persist(); });
  window.addEventListener('resize', () => { if (current) applyView(); });

  applyTheme();
  setupCanvas();
  setupDeckDrag();
  setupHoverPreview();
  setupHomeLookup();
  renderHome();
  refreshBanlist(false);
  initCloud();
  initFriends();
  setTimeout(refreshCardTexts, 2500);

  const m = location.hash.match(/^#c=(.+)$/);
  if (m) openEditor(decodeURIComponent(m[1]), false);

  if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});
  if (navigator.storage && navigator.storage.persist) navigator.storage.persist().catch(() => {});
  showAppVersion();
}

/* versione nella home, accanto al titolo: "v139 · dcbb252" (il numero in verde)
   - il numero è VERSION di sw.js, letto dal sito a ogni apertura (senza cache del browser): è quello pubblicato
   - il commit è l'ultimo del branch main, chiesto all'API pubblica di GitHub; il repository si ricava
     dall'indirizzo di GitHub Pages (utente.github.io/repository), quindi in locale non compare
   - se una delle due richieste non riesce (offline, limite dell'API) si mostra solo quello che si è letto */
async function showAppVersion() {
  const el = document.getElementById('appVersion');
  if (!el) return;
  const parts = [];
  try {
    const txt = await (await fetch('sw.js', { cache: 'no-store' })).text();
    const v = (txt.match(/const VERSION = '([^']+)'/) || [])[1];
    if (v) parts.push(`<b class="app-ver-n">${v.replace(/[^\w.-]/g, '')}</b>`);
  } catch (e) { /* offline e sw.js mai salvato: niente numero */ }
  const owner = (location.hostname.match(/^([^.]+)\.github\.io$/) || [])[1];
  const repo = location.pathname.split('/')[1];
  if (owner && repo) {
    try {
      const res = await fetch(`https://api.github.com/repos/${owner}/${repo}/commits/main`, { headers: { Accept: 'application/vnd.github+json' } });
      if (res.ok) {
        const c = await res.json();
        parts.push(c.sha.slice(0, 7).replace(/[^0-9a-f]/g, ''));
        const d = c.commit && c.commit.committer && c.commit.committer.date;
        if (d) el.title = `Ultimo commit su main: ${new Date(d).toLocaleString('it-IT')}`;
      }
    } catch (e) { /* offline o limite dell'API: solo il numero */ }
  }
  if (!parts.length) return;
  el.innerHTML = parts.join(' · ');
  el.hidden = false;
}

init();
