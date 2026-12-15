/* Duelist Lab · Duella: corsia separata (Web Worker) dove la CPU Difficile prova le sue alternative
   ("duelli ombra") senza bloccare animazioni e tocchi sulla pagina.
   Worker "classico": sql.js si carica con importScripts (funziona anche dalla cache offline),
   il codice del duello con import() dinamico. */
importScripts('https://cdnjs.cloudflare.com/ajax/libs/sql.js/1.10.3/sql-wasm.js');

let mod = null, ready = null;
self.onmessage = async e => {
  const m = e.data;
  if (m.type === 'boot') {
    ready = import('./duel.js').then(x => { mod = x; return mod.workerBoot(m); })
      .then(() => { self.postMessage({ type: 'ready' }); }, err => { self.postMessage({ type: 'error', msg: String((err && (err.stack || err.message)) || err) }); throw err; });
    return;
  }
  if (m.type === 'sim') {
    try { await ready; } catch { return self.postMessage({ id: m.id, error: 'avvio fallito' }); }
    try { self.postMessage({ id: m.id, scores: mod.workerSim(m.job) }); }
    catch (err) { self.postMessage({ id: m.id, error: String((err && err.message) || err) }); }
  }
};
