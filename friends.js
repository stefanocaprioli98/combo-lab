'use strict';

/* =========================================================
   Duelist Lab — Amici
   - scheda Amici: solo l'elenco degli amici con ON / OFF
   - ingranaggio della scheda: il tuo codice, invito, nome, status nascosto, aggiungi, richieste, rimuovi
   Dati su Firestore (regole di sicurezza in firestore.rules):
     social/{uid}        { name, code, hide }                 solo tuo, uguale su tutti i tuoi dispositivi
     codes/{codice}      { uid, name }                        si legge solo conoscendo il codice
     friendships/{a_b}   { users, from, status, names, at }   a_b = i due id in ordine alfabetico
     presence/{uid}      { name, on, seen }                   leggibile solo dagli amici accettati
   Caricato prima di app.js: usa le sue funzioni ($, icon, openSheet, fb…) solo quando servono.
   ========================================================= */

const FR_BEAT = 90e3;                 // ogni quanto l'app aperta conferma "sono ON"
const FR_STALE = 210e3;               // senza conferme per questo tempo l'amico risulta OFF (app chiusa di colpo)
const FR_CHARS = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';   // senza I, O, 0 e 1, che si confondono
const KEY_INVITE = 'combolab.invito.v1';
const frEmpty = () => ({ uid: null, prof: null, profLoaded: false, links: [], linksLoaded: false, pres: new Map(), presUnsub: new Map(), mine: null, unsubs: [], err: null, lastOn: null, making: null, inviting: false });
let fr = frEmpty();

const frDoc = (...p) => fb.F.doc(fb.db, ...p);
const frPair = (a, b) => (a < b ? [a, b] : [b, a]);
const frCodeClean = s => String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, '');
const frCodeShow = c => c.slice(0, 4) + '-' + c.slice(4);
const frOther = l => l.users.find(u => u !== fr.uid);
const frAccepted = () => fr.links.filter(l => l.status === 'accepted');
const frIncoming = () => fr.links.filter(l => l.status === 'pending' && l.from !== fr.uid);
const frSent = () => fr.links.filter(l => l.status === 'pending' && l.from === fr.uid);
const frName = l => { const o = frOther(l), p = fr.pres.get(o); return (p && p.name) || (l.names && l.names[o]) || 'Duellante'; };
const frIsOn = l => {
  const p = fr.pres.get(frOther(l));
  return !!(p && p.on && p.seen && Date.now() - p.seen.toMillis() < FR_STALE);
};

/* ---------- Collegamento con l'account ---------- */
function friendsAuth(user) {
  fr.unsubs.forEach(u => u());
  fr.presUnsub.forEach(u => u());
  if (fr.mine) fr.mine();
  fr = frEmpty();
  if (user) {
    const F = fb.F;
    fr.uid = user.uid;
    fr.unsubs.push(F.onSnapshot(frDoc('social', user.uid), { includeMetadataChanges: true }, s => {
      if (!s.exists() && s.metadata.fromCache) return;   // il server non ha ancora risposto
      const oldName = fr.prof && fr.prof.name;
      fr.prof = s.exists() ? s.data() : null;
      fr.profLoaded = true;
      frBeat(!!oldName && !!fr.prof && oldName !== fr.prof.name);
      friendsChanged();
    }, frFail));
    fr.unsubs.push(F.onSnapshot(F.query(F.collection(fb.db, 'friendships'), F.where('users', 'array-contains', user.uid)), { includeMetadataChanges: true }, s => {
      if (s.metadata.fromCache && s.empty && !fr.linksLoaded) return;
      fr.links = s.docs.map(d => Object.assign({ id: d.id, local: d.metadata.hasPendingWrites }, d.data()));
      fr.linksLoaded = true;
      frWatch();
      frBeat();
      friendsChanged();
    }, frFail));
  }
  friendsChanged();
}

function frFail(e) {
  console.warn('amici', e);
  fr.err = (e && e.code) || 'errore';
  friendsChanged();
}

/* ascolta lo status di un amico. Se risulta OFF, dopo 2 secondi riapre l'ascolto una volta sola:
   un ON scritto nell'istante esatto in cui si inizia ad ascoltare può andare perso */
function frListen(o, again) {
  const st = fr;
  const un = fb.F.onSnapshot(frDoc('presence', o), s => {
    st.pres.set(o, s.exists() ? s.data() : null);
    friendsChanged();
  }, e => { console.warn('status', e); st.presUnsub.delete(o); st.pres.delete(o); friendsChanged(); });
  st.presUnsub.set(o, un);
  if (again) setTimeout(() => {
    const p = st.pres.get(o);
    if (fr !== st || st.presUnsub.get(o) !== un || (p && p.on)) return;
    un();
    frListen(o, false);
  }, 2000);
}

/* ascolta lo status dei soli amici accettati (dopo la conferma del server, altrimenti la lettura è negata) */
function frWatch() {
  const want = new Set(frAccepted().map(frOther));
  for (const [o, un] of fr.presUnsub) if (!want.has(o)) { un(); fr.presUnsub.delete(o); fr.pres.delete(o); }
  for (const l of frAccepted()) if (!l.local && !fr.presUnsub.has(frOther(l))) frListen(frOther(l), true);
  // un altro tuo dispositivo si è chiuso e ha scritto OFF, ma qui l'app è aperta: torna ON
  if (want.size && !fr.mine) {
    fr.mine = fb.F.onSnapshot(frDoc('presence', fr.uid), s => { if (s.exists() && !s.data().on && frCanShow()) frBeat(true); }, () => {});
  }
}

/* ---------- Il tuo status ---------- */
const frCanShow = () => !document.hidden && !!fr.prof && !fr.prof.hide;

/* scrive ON / OFF. Con lo status nascosto scrive OFF, identico a quello di chi ha chiuso l'app.
   Senza amici non scrive niente. */
async function frBeat(force) {
  if (!fr.uid || !fr.prof || !navigator.onLine || !frAccepted().length) return;
  const on = frCanShow();
  if (!on && fr.lastOn === false && !force) return;
  if (on && fr.lastOn && !force && Date.now() - fr.lastOn < FR_BEAT - 5e3) return;
  fr.lastOn = on ? Date.now() : false;
  try { await fb.F.setDoc(frDoc('presence', fr.uid), Object.assign({ name: fr.prof.name, on }, on ? { seen: fb.F.serverTimestamp() } : {})); }
  catch (e) { console.warn('status', e); }
}

/* prima di uscire dall'account: OFF subito (senza restare in attesa se la rete non risponde) */
async function friendsSignOut() {
  if (!fr.uid || !fr.prof || !navigator.onLine || !frAccepted().length) return;
  const w = fb.F.setDoc(frDoc('presence', fr.uid), { name: fr.prof.name, on: false }).catch(() => {});
  if (fr.mine) { fr.mine(); fr.mine = null; }
  fr.prof = null;   // da qui niente più conferme ON
  await Promise.race([w, new Promise(r => setTimeout(r, 1500))]);
}

/* ---------- Profilo e codice ---------- */
function frEnsureProfile() {
  if (fr.prof || !fr.uid || !fr.profLoaded) return Promise.resolve();
  if (!fr.making) fr.making = frCreateProfile().catch(frFail);
  return fr.making;
}
async function frCreateProfile() {
  const F = fb.F, id = fr.uid, st = fr;
  for (let i = 0; ; i++) {
    const code = [...crypto.getRandomValues(new Uint8Array(8))].map(b => FR_CHARS[b % 32]).join('');
    const name = 'Duellante ' + code.slice(0, 4);   // mai l'email: gli amici non devono vederla
    try {
      const made = await F.runTransaction(fb.db, async t => {
        const old = await t.get(frDoc('social', id));
        if (old.exists()) return old.data();   // già creato da un altro dispositivo
        t.set(frDoc('codes', code), { uid: id, name });
        t.set(frDoc('social', id), { name, code, hide: false });
        return { name, code, hide: false };
      });
      if (!st.prof) st.prof = made;   // pronto subito, senza aspettare l'aggiornamento in ascolto
      return;
    } catch (e) { if (i >= 2) throw e; }   // codice già usato: ne prova un altro
  }
}

async function frRename(name) {
  const F = fb.F, b = F.writeBatch(fb.db);
  b.update(frDoc('social', fr.uid), { name });
  b.update(frDoc('codes', fr.prof.code), { name });
  await b.commit();
}

/* ---------- Richieste ---------- */
/* ritorna il messaggio da mostrare */
async function frAdd(raw, ask) {
  const code = frCodeClean(raw);
  if (code.length !== 8) return 'Il codice ha 8 caratteri, per esempio ABCD-2345.';
  if (code === fr.prof.code) return 'Questo è il tuo codice: mandalo a un amico.';
  const s = await fb.F.getDoc(frDoc('codes', code));
  if (!s.exists()) return 'Nessun duellante con questo codice.';
  const { uid: o, name } = s.data();
  const old = fr.links.find(l => frOther(l) === o);
  if (old && old.status === 'accepted') return `${name} è già tra i tuoi amici.`;
  if (old && old.from === fr.uid) return `Hai già mandato la richiesta a ${name}.`;
  if (ask && !confirm(`Vuoi aggiungere ${name} agli amici?`)) return '';
  if (old) { await frAccept(old.id); return `Ora tu e ${name} siete amici.`; }
  const users = frPair(fr.uid, o);
  await fb.F.setDoc(frDoc('friendships', users.join('_')), {
    users, from: fr.uid, status: 'pending', names: { [fr.uid]: fr.prof.name, [o]: name }, at: fb.F.serverTimestamp()
  });
  return `Richiesta inviata a ${name}: quando accetta, lo vedi nell'elenco.`;
}
const frAccept = id => fb.F.updateDoc(frDoc('friendships', id), { status: 'accepted' });
const frRemove = id => fb.F.deleteDoc(frDoc('friendships', id));

/* ---------- Link d'invito: …/#amico=CODICE ---------- */
const frInviteUrl = () => `${location.origin}${location.pathname}#amico=${fr.prof.code}`;

function friendsReadInvite() {
  const m = location.hash.match(/^#amico=([\w-]+)$/);
  if (!m) return;
  history.replaceState(null, '', location.pathname + location.search);
  localStorage.setItem(KEY_INVITE, frCodeClean(m[1]));
  if (settings.game === 'mtg') settings.game = 'ygo';
  homeTab = settings.tab = 'friends';
  saveJSON(KEY_SETTINGS, settings);
  if (!$('#home').hidden) renderHome();
  if (cloudUser) frUseInvite();
  else if (!syncMeta.uid) toast('Accedi o crea un account per aggiungere il tuo amico');
}

/* l'invito resta salvato finché non c'è un account collegato */
async function frUseInvite() {
  const code = localStorage.getItem(KEY_INVITE);
  if (!code || fr.inviting || !fr.profLoaded || !fr.linksLoaded || !navigator.onLine) return;
  const st = fr;
  st.inviting = true;
  try {
    await frEnsureProfile();
    if (!fr.prof || fr !== st) return;
    localStorage.removeItem(KEY_INVITE);
    const msg = await frAdd(code, true);
    if (msg) toast(msg);
  } catch (e) { console.warn('invito', e); toast('Invito non riuscito: scrivi il codice nell\'ingranaggio di Amici'); }
  finally { st.inviting = false; }
}

async function frShareInvite() {
  const text = `Aggiungimi su Duelist Lab! Il mio codice amico è ${frCodeShow(fr.prof.code)}`, url = frInviteUrl();
  if (navigator.share) {
    try { await navigator.share({ title: 'Duelist Lab', text, url }); return; }
    catch (e) { if (e && e.name === 'AbortError') return; }
  }
  frCopy(`${text}\n${url}`, 'Invito copiato: incollalo in chat');
}
async function frCopy(txt, ok) {
  try { await navigator.clipboard.writeText(txt); toast(ok); }
  catch { toast('Copia non riuscita: seleziona il codice a mano'); }
}

/* ---------- Scheda Amici ---------- */
function friendsChanged() {
  const n = frIncoming().length, tab = document.querySelector('#homeTabs [data-tab="friends"]');
  if (tab) tab.classList.toggle('has-req', n > 0);
  if (!$('#paneFriends').hidden) renderFriends();
  if ($('#frLists')) renderFriendLists();
  if (localStorage.getItem(KEY_INVITE)) frUseInvite();
}

function renderFriends() {
  const box = $('#paneFriends');
  const loading = !cloudUser && syncMeta.uid && navigator.onLine;
  if (cloudUser && !fr.err) frEnsureProfile();
  const list = frAccepted().map(l => ({ name: frName(l), on: navigator.onLine && frIsOn(l) }))
    .sort((a, b) => (b.on - a.on) || a.name.localeCompare(b.name));
  const req = frIncoming().length;
  let body;
  if (!cloudUser && !syncMeta.uid) {
    body = `<div class="empty"><b>Trova i tuoi amici</b><p>Serve un account: è lo stesso che sincronizza combo e deck.</p>
      <div class="row-btns" style="justify-content:center"><button class="btn primary" data-fr="login">Accedi</button><button class="btn" data-fr="create">Crea account</button></div></div>`;
  } else if (fr.err) {
    body = `<div class="empty"><b>Amici non disponibili</b><p>${fr.err === 'permission-denied'
      ? 'Il server non ha ancora le regole per gli amici (file firestore.rules, da pubblicare nella console Firebase).'
      : 'Errore di collegamento: riapri l\'app e riprova.'}</p></div>`;
  } else if (!navigator.onLine && !list.length) {
    body = '<div class="empty"><b>Sei offline</b><p>Gli amici si vedono con la connessione.</p></div>';
  } else if (loading || !fr.linksLoaded || !fr.profLoaded) {
    body = '<p class="muted small" style="text-align:center;padding:24px">Carico gli amici…</p>';
  } else if (!list.length) {
    body = `<div class="empty"><b>Ancora nessun amico</b><p>Manda il tuo invito o scrivi il codice di un amico.</p>
      <div class="row-btns" style="justify-content:center"><button class="btn primary" data-fr="gear">Invita un amico</button></div></div>`;
  } else {
    body = `<div class="fr-list">${list.map(f => `<div class="fr-row${f.on ? ' on' : ''}"><i class="fr-dot"></i><b>${esc(f.name)}</b><span>${f.on ? 'ON' : 'OFF'}</span></div>`).join('')}</div>
      ${navigator.onLine ? '' : '<p class="muted small">Sei offline: lo status degli amici non è aggiornato.</p>'}`;
  }
  const html = `<div class="fr-head"><div class="section-title">Amici</div>
      ${cloudUser && !fr.err && fr.profLoaded && fr.linksLoaded ? `<button class="icon-btn" data-fr="gear" aria-label="Impostazioni amici${req ? `, ${req} richieste da accettare` : ''}">${icon('gear')}${req ? `<em class="fr-badge">${req}</em>` : ''}</button>` : ''}</div>${body}`;
  if (box._html !== html) { box.innerHTML = html; box._html = html; }
}

/* ---------- Ingranaggio ---------- */
async function openFriendSettings() {
  if (!navigator.onLine && !fr.prof) return toast('Serve la connessione');
  await frEnsureProfile();
  if (!fr.prof) return toast('Non ancora pronto: riprova tra un attimo');
  openSheet(`<h2>Impostazioni amici</h2>
    <div id="frReq"></div>
    <label class="lbl">Il tuo codice</label>
    <div class="fr-code"><b>${frCodeShow(fr.prof.code)}</b><button class="btn" id="frCopy">${icon('copy')} Copia</button></div>
    <div class="row-btns"><button class="btn primary" id="frInvite">${icon('upload')} Invita un amico</button></div>
    <label class="lbl" for="frCode">Aggiungi con il codice</label>
    <div class="custom-row"><input id="frCode" class="field" autocomplete="off" autocapitalize="characters" spellcheck="false" maxlength="12" placeholder="ABCD-2345"><button class="btn" id="frAddBtn">Aggiungi</button></div>
    <p class="muted small" id="frMsg" role="status"></p>
    <label class="lbl" for="frNameIn">Il tuo nome</label>
    <div class="custom-row"><input id="frNameIn" class="field" autocomplete="off" spellcheck="false" maxlength="24" value="${esc(fr.prof.name)}"><button class="btn" id="frNameBtn">Salva</button></div>
    <label class="lbl">Il tuo status</label>
    <div class="seg" id="frHide">
      <button data-h="0" class="${fr.prof.hide ? '' : 'on'}">Visibile</button>
      <button data-h="1" class="${fr.prof.hide ? 'on' : ''}">Nascosto</button>
    </div>
    <p class="muted small">Con "Nascosto" gli amici ti vedono sempre OFF. Tu continui a vedere il loro status.</p>
    <div id="frLists"></div>`);
  renderFriendLists();
  const run = async (btn, fn) => {   // un tocco alla volta, errori sempre visibili
    if (!navigator.onLine) return toast('Serve la connessione');
    btn.disabled = true;
    try { await fn(); } catch (e) { console.warn('amici', e); toast('Non riuscito: riprova'); }
    btn.disabled = false;
  };
  $('#frCopy').onclick = () => frCopy(frCodeShow(fr.prof.code), 'Codice copiato');
  $('#frInvite').onclick = frShareInvite;
  const msg = $('#frMsg'), codeIn = $('#frCode'), nameIn = $('#frNameIn');
  $('#frAddBtn').onclick = e => run(e.currentTarget, async () => { msg.textContent = 'Cerco…'; try { msg.textContent = await frAdd(codeIn.value); } catch (x) { msg.textContent = ''; throw x; } });
  codeIn.onkeydown = e => { if (e.key === 'Enter') $('#frAddBtn').click(); };
  $('#frNameBtn').onclick = e => run(e.currentTarget, async () => {
    const n = nameIn.value.trim();
    if (!n) return toast('Scrivi un nome');
    await frRename(n);
    toast('Nome salvato');
  });
  nameIn.onkeydown = e => { if (e.key === 'Enter') $('#frNameBtn').click(); };
  $('#frHide').onclick = e => {
    const b = e.target.closest('button');
    if (!b) return;
    run(b, () => fb.F.updateDoc(frDoc('social', fr.uid), { hide: b.dataset.h === '1' }));
  };
  $('#sheet .sheet-body').onclick = e => {
    const b = e.target.closest('[data-frdo]');
    if (!b) return;
    const l = fr.links.find(x => x.id === b.dataset.id);
    if (!l) return;
    if (b.dataset.frdo === 'accept') run(b, () => frAccept(l.id));
    else if (b.dataset.frdo !== 'remove' || confirm(`Togliere ${frName(l)} dagli amici?`)) run(b, () => frRemove(l.id));
  };
}

/* parti del foglio che cambiano da sole (non toccano i campi in cui si sta scrivendo) */
function renderFriendLists() {
  const row = (l, btns) => `<div class="fr-row"><b>${esc(frName(l))}</b>${btns.map(([d, t, c]) => `<button class="btn ${c}" data-frdo="${d}" data-id="${esc(l.id)}">${t}</button>`).join('')}</div>`;
  const sec = (title, ls, btns) => ls.length ? `<label class="lbl">${title}</label><div class="fr-list">${ls.map(l => row(l, btns)).join('')}</div>` : '';
  $('#frReq').innerHTML = sec('Richieste ricevute', frIncoming(), [['accept', 'Accetta', 'primary'], ['refuse', 'Rifiuta', '']]);
  $('#frLists').innerHTML = sec('Richieste inviate', frSent(), [['cancel', 'Annulla', '']]) + sec('I tuoi amici', frAccepted(), [['remove', 'Togli', 'danger']]);
  if (fr.prof) [...$('#frHide').children].forEach(b => b.classList.toggle('on', (b.dataset.h === '1') === !!fr.prof.hide));
}

/* ---------- Avvio (chiamato da init in app.js) ---------- */
function initFriends() {
  $('#paneFriends').onclick = e => {
    const b = e.target.closest('[data-fr]');
    if (!b) return;
    if (b.dataset.fr === 'gear') openFriendSettings(); else openAccount(b.dataset.fr);
  };
  document.addEventListener('visibilitychange', () => { frBeat(); if (!document.hidden) friendsChanged(); });
  window.addEventListener('online', () => { frBeat(true); friendsChanged(); });
  window.addEventListener('offline', friendsChanged);
  window.addEventListener('hashchange', friendsReadInvite);
  setInterval(() => { frBeat(); if (!$('#paneFriends').hidden) renderFriends(); }, 30e3);
  friendsReadInvite();
}
