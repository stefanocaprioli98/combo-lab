/* ============================================================
   Particelle WebGL (fase 3 della grafica).
   Un solo canvas trasparente sopra lo schermo; le particelle vivono tutte sulla GPU:
   alla nascita si scrivono posizione, velocità, colore, durata… e il vertex shader calcola
   da solo dove si trovano in ogni istante (niente calcoli per particella nel JavaScript).
   Il disegno gira solo mentre c'è almeno una particella viva: a riposo costa zero.
   Se WebGL non c'è (o il contesto si perde) tutto diventa una no-op e restano gli effetti CSS.
   Nessun accesso al DOM finché non si usa: il modulo è importato anche dal Worker.
   ============================================================ */

const MAX = 4096;                 // particelle nel buffer circolare
const STRIDE = 16;                // float per particella
let gl = null, cv = null, prog = null, buf = null, data = null, loc = null;
let head = 0, aliveUntil = 0, raf = 0, failed = false, dpr = 1, W = 0, H = 0, level = 1;
let clock = () => performance.now();

const VS = `
attribute vec2 a_p0; attribute vec2 a_v; attribute vec4 a_col;
attribute float a_t0; attribute float a_life; attribute float a_size; attribute float a_g;
attribute float a_drag; attribute float a_spin; attribute float a_seed; attribute float a_flat;
uniform float u_t; uniform vec2 u_res; uniform float u_dpr;
varying vec4 v_col; varying float v_tw;
void main() {
  float t = (u_t - a_t0) / 1000.0;
  float f = t / a_life;
  if (t < 0.0 || f >= 1.0) { gl_Position = vec4(2.0, 2.0, 0.0, 1.0); gl_PointSize = 0.0; v_col = vec4(0.0); v_tw = 0.0; return; }
  float k = max(a_drag, 0.001);
  float m = (1.0 - exp(-k * t)) / k;
  vec2 p = a_p0 + a_v * m + vec2(0.0, 0.5 * a_g * t * t);
  // vortice: la particella gira attorno al punto di nascita
  if (a_spin != 0.0) { float ang = a_spin * t; vec2 d = p - a_p0; p = a_p0 + vec2(d.x * cos(ang) - d.y * sin(ang), d.x * sin(ang) + d.y * cos(ang)); }
  // piano del tavolo: lo spostamento verticale si schiaccia (prospettiva)
  p.y = a_p0.y + (p.y - a_p0.y) * mix(1.0, 0.42, a_flat);
  vec2 clip = vec2(p.x / u_res.x * 2.0 - 1.0, 1.0 - p.y / u_res.y * 2.0);
  gl_Position = vec4(clip, 0.0, 1.0);
  float fade = smoothstep(0.0, 0.08, f) * pow(1.0 - f, 1.3);
  gl_PointSize = a_size * 1.4 * u_dpr * (1.0 - 0.55 * f);
  v_col = vec4(a_col.rgb, a_col.a * fade);
  v_tw = 0.75 + 0.25 * sin(t * 30.0 + a_seed * 6.28);
}`;
const FS = `
precision mediump float;
varying vec4 v_col; varying float v_tw;
void main() {
  float d = length(gl_PointCoord - 0.5) * 2.0;
  float core = 1.0 - smoothstep(0.0, 1.0, d);
  float a = core * core * v_col.a * v_tw;
  // luce che si somma: colore pieno, opacità bassa (lo sfondo resta visibile sotto il bagliore)
  gl_FragColor = vec4((v_col.rgb + vec3(1.0) * pow(core, 5.0) * 0.7) * a * 1.25, a * 0.35);
}`;

function init() {
  if (gl || failed) return !!gl;
  if (typeof document === 'undefined') { failed = true; return false; }
  try {
    cv = document.createElement('canvas');
    cv.className = 'dglfx';
    gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, depth: false, stencil: false, powerPreference: 'high-performance' });
    if (!gl) throw new Error('no webgl');
    const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s)); return s; };
    prog = gl.createProgram();
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog));
    gl.useProgram(prog);
    data = new Float32Array(MAX * STRIDE);
    buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, data, gl.DYNAMIC_DRAW);
    const attrs = [['a_p0', 2, 0], ['a_v', 2, 2], ['a_col', 4, 4], ['a_t0', 1, 8], ['a_life', 1, 9], ['a_size', 1, 10], ['a_g', 1, 11], ['a_drag', 1, 12], ['a_spin', 1, 13], ['a_seed', 1, 14], ['a_flat', 1, 15]];
    for (const [n, size, off] of attrs) {
      const l = gl.getAttribLocation(prog, n);
      if (l < 0) continue;
      gl.enableVertexAttribArray(l);
      gl.vertexAttribPointer(l, size, gl.FLOAT, false, STRIDE * 4, off * 4);
    }
    loc = { t: gl.getUniformLocation(prog, 'u_t'), res: gl.getUniformLocation(prog, 'u_res'), dpr: gl.getUniformLocation(prog, 'u_dpr') };
    gl.enable(gl.BLEND);
    gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);   // colori premoltiplicati: bagliore senza "sporcare" lo sfondo
    gl.clearColor(0, 0, 0, 0);
    cv.addEventListener('webglcontextlost', e => { e.preventDefault(); failed = true; gl = null; cancelAnimationFrame(raf); raf = 0; cv.remove(); });
    document.body.appendChild(cv);
    resize();
    addEventListener('resize', resize);
    return true;
  } catch (e) {
    console.warn('[fx] WebGL non disponibile:', e && e.message);
    failed = true; gl = null; if (cv) cv.remove();
    return false;
  }
}
function resize() {
  if (!gl) return;
  dpr = Math.min(2, window.devicePixelRatio || 1);
  W = innerWidth; H = innerHeight;
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  gl.viewport(0, 0, cv.width, cv.height);
}
function frame() {
  raf = 0;
  if (!gl) return;
  const now = clock();
  gl.clear(gl.COLOR_BUFFER_BIT);
  if (now > aliveUntil) { cv.style.visibility = 'hidden'; return; }   // tutto finito: canvas vuoto, nessun altro frame
  gl.uniform1f(loc.t, now);
  gl.uniform2f(loc.res, W, H);
  gl.uniform1f(loc.dpr, dpr);
  gl.drawArrays(gl.POINTS, 0, MAX);
  raf = requestAnimationFrame(frame);
}
const hex = c => { const n = parseInt(c.slice(1), 16); return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255]; };

/* ---------------- API ---------------- */
export function fxReady() { return init(); }
export function setFxClock(fn) { clock = fn; }
/* livello: 1 = Alta, 0.5 = Media, 0 = spento (Bassa / movimento ridotto) */
export function setFxLevel(l) { level = l; if (!l && gl) { aliveUntil = 0; gl.clear(gl.COLOR_BUFFER_BIT); } }
export function fxOn() { return level > 0 && init(); }

/* emette n particelle. o = { x, y, n, colors[], speed:[min,max] px/s, angle:[min,max] gradi (0 = destra, -90 = su),
   life:[min,max] s, size:[min,max] px, g (px/s² verso il basso), drag, spin, flat (0..1: sul piano del tavolo),
   spread (raggio di nascita px), delay ms, alpha } */
export function emit(o) {
  if (!fxOn()) return;
  const n = Math.max(1, Math.round((o.n || 20) * level));
  const t0 = clock() + (o.delay || 0);
  const cols = (o.colors || ['#ffffff']).map(hex);
  const R = (a, d) => Array.isArray(a) ? a[0] + Math.random() * (a[1] - a[0]) : (a ?? d);
  const start = head;
  let maxEnd = 0;
  for (let i = 0; i < n; i++) {
    const j = (head % MAX) * STRIDE;
    head++;
    let ang = R(o.angle || [0, 360]) * Math.PI / 180, sp = R(o.speed || [60, 220]);
    const sr = o.spread ? Math.sqrt(Math.random()) * o.spread : 0, sa = Math.random() * Math.PI * 2;
    const c = cols[(Math.random() * cols.length) | 0];
    const life = R(o.life || [0.5, 1.1]);
    let px = o.x + Math.cos(sa) * sr, py = o.y + Math.sin(sa) * sr * (o.flat ? 0.42 : 1);
    if (o.line) { const k = Math.random(); px = o.x + (o.line[0] - o.x) * k; py = o.y + (o.line[1] - o.y) * k; }   // nascono lungo un segmento
    if (o.inward) {
      // nascono su un cerchio e vengono risucchiate verso il centro, arrivandoci a fine vita
      const rr = R(o.inward), dk = o.drag ?? 2.2, reach = (1 - Math.exp(-dk * life * 0.92)) / dk;
      px = o.x + Math.cos(sa) * rr; py = o.y + Math.sin(sa) * rr;
      ang = sa + Math.PI; sp = rr / reach;
    }
    data[j] = px; data[j + 1] = py;
    data[j + 2] = Math.cos(ang) * sp; data[j + 3] = Math.sin(ang) * sp;
    data[j + 4] = c[0]; data[j + 5] = c[1]; data[j + 6] = c[2]; data[j + 7] = o.alpha ?? 1;
    data[j + 8] = t0; data[j + 9] = life; data[j + 10] = R(o.size || [3, 7]); data[j + 11] = o.g || 0;
    data[j + 12] = o.drag ?? 2.2; data[j + 13] = o.spin ? R(o.spin) : 0; data[j + 14] = Math.random(); data[j + 15] = o.flat || 0;
    maxEnd = Math.max(maxEnd, life);
  }
  // carica solo la parte scritta (con il giro del buffer circolare: due pezzi)
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  const a = start % MAX, b = head % MAX;
  if (n >= MAX) gl.bufferSubData(gl.ARRAY_BUFFER, 0, data);
  else if (a < b) gl.bufferSubData(gl.ARRAY_BUFFER, a * STRIDE * 4, data.subarray(a * STRIDE, b * STRIDE));
  else { gl.bufferSubData(gl.ARRAY_BUFFER, a * STRIDE * 4, data.subarray(a * STRIDE)); if (b) gl.bufferSubData(gl.ARRAY_BUFFER, 0, data.subarray(0, b * STRIDE)); }
  aliveUntil = Math.max(aliveUntil, t0 + maxEnd * 1000 + 50);
  cv.style.visibility = '';
  if (!raf) raf = requestAnimationFrame(frame);
}

/* ---------------- ricette pronte ---------------- */
/* atterraggio di un'evocazione: scintille sul piano del tavolo + qualche brace che sale */
export function fxLand(x, y, w, col, big) {
  emit({ x, y, n: big ? 260 : 90, colors: [col, '#ffffff', col], speed: big ? [220, 760] : [120, 360], life: big ? [0.5, 1.2] : [0.35, 0.8],
    size: big ? [3, 9] : [2.5, 6], drag: 3.2, flat: 1, spread: w * 0.25 });
  emit({ x, y, n: big ? 90 : 26, colors: [col, '#fff2c0'], speed: [40, big ? 260 : 120], angle: [-150, -30], life: [0.7, big ? 1.8 : 1.2],
    size: [2, 5], g: -60, drag: 1.4, spread: w * 0.35, delay: 40 });
}
/* impatto di un attacco */
export function fxImpact(x, y, lethal) {
  emit({ x, y, n: lethal ? 520 : 150, colors: lethal ? ['#ff5af0', '#b46cff', '#ffffff', '#ffd27a'] : ['#ffb347', '#ffe9a8', '#ffffff', '#ff6a3a'],
    speed: lethal ? [300, 1300] : [180, 640], life: lethal ? [0.6, 1.6] : [0.35, 0.85], size: lethal ? [3, 10] : [2.5, 7], drag: 2.6, g: 380 });
  emit({ x, y, n: lethal ? 140 : 40, colors: ['#ffffff'], speed: [40, 160], life: [0.15, 0.35], size: [10, lethal ? 26 : 16], drag: 4 });
}
/* carta distrutta: braci che salgono e si spengono */
export function fxEmbers(x, y, w, banish) {
  emit({ x, y, n: 70, colors: banish ? ['#9fd8ff', '#ffffff', '#5b8cff'] : ['#ff9a3c', '#ffd27a', '#ff5a2a'], speed: [30, 180], angle: [-170, -10],
    life: [0.6, 1.4], size: [2, 6], g: -90, drag: 1.6, spread: w * 0.45 });
}
/* attivazione di una Magia (verde) o Trappola (viola): luci che salgono a spirale */
export function fxActivate(x, y, w, trap) {
  emit({ x, y, n: 80, colors: trap ? ['#d06bff', '#f0c8ff', '#ffffff'] : ['#3fe0a6', '#c8ffe9', '#ffffff'], speed: [20, 90], angle: [-180, 0],
    life: [0.7, 1.3], size: [2.5, 6], g: -260, drag: 1.2, spin: [-3, 3], spread: w * 0.55 });
}
/* scena del mostro importante: tempesta di braci dal basso */
export function fxBossEmbers(col) {
  if (!fxOn()) return;
  for (let k = 0; k < 4; k++) emit({ x: W / 2, y: H + 10, n: 60, colors: [col, '#ffffff', '#ffd27a'], speed: [180, 520], angle: [-120, -60],
    life: [1, 2], size: [2.5, 7], g: -40, drag: 0.6, spread: W * 0.6, delay: k * 260 });
}
/* negazione: schegge di ghiaccio */
export function fxIce(x, y, w) {
  emit({ x, y, n: 110, colors: ['#e6f8ff', '#9fdcff', '#ffffff'], speed: [80, 420], life: [0.4, 1], size: [2, 6], drag: 3, g: 260, spread: w * 0.3 });
}
/* danno ai Life Points: scintille attorno al numero */
export function fxHit(x, y, heal) {
  emit({ x, y, n: 60, colors: heal ? ['#7dffb0', '#ffffff'] : ['#ff4d6a', '#ffb0b0', '#ffffff'], speed: [60, 260], life: [0.3, 0.8], size: [2, 5], drag: 3, g: heal ? -120 : 200, spread: 20 });
}

/* ---------------- attacchi ---------------- */
/* scia dello scatto: scintille che restano indietro rispetto alla direzione dell'attacco */
export function fxTrail(x, y, dirDeg, col, lethal) {
  emit({ x, y, n: lethal ? 40 : 18, colors: [col, '#ffffff', '#ffd27a'], speed: [60, 220], angle: [dirDeg + 150, dirDeg + 210],
    life: [0.25, 0.6], size: [2.5, lethal ? 8 : 6], drag: 3.5, spread: 10 });
}
/* impatto direzionale: un cono di scintille che prosegue nella direzione del colpo + anello sul tavolo + schegge */
export function fxStrike(x, y, dirDeg, col) {
  emit({ x, y, n: 110, colors: [col, '#ffe9a8', '#ffffff'], speed: [220, 760], angle: [dirDeg - 38, dirDeg + 38], life: [0.3, 0.75], size: [2.5, 7], drag: 3, g: 300 });
  emit({ x, y, n: 70, colors: [col, '#ffffff'], speed: [160, 420], life: [0.35, 0.7], size: [2.5, 6], drag: 3.4, flat: 1 });
  emit({ x, y, n: 26, colors: ['#5a3a2a', '#8a6a50', '#3a2a20'], speed: [120, 380], angle: [dirDeg - 70, dirDeg + 70], life: [0.5, 0.9], size: [4, 8], drag: 1.6, g: 900, alpha: 0.9 });
}
/* il mostro si alza per attaccare: polvere sul tavolo sotto di lui */
export function fxLift(x, y, w, col) {
  emit({ x, y, n: 36, colors: [col, '#ffffff'], speed: [40, 160], life: [0.4, 0.8], size: [2, 5], drag: 3, flat: 1, spread: w * 0.3 });
}
/* colpo finale: energia risucchiata a spirale verso il mostro */
export function fxCharge(x, y, r, ms) {
  if (!fxOn()) return;
  const steps = Math.max(1, Math.round(ms / 180));
  for (let k = 0; k < steps; k++) emit({ x, y, n: 34, colors: ['#ffe9a8', '#ffffff', '#ffb347', '#ff6a3a'], inward: [r * 0.9, r * 1.6],
    life: [0.55, 0.8], size: [2.5, 7], drag: 1.4, spin: [-1.2, 1.2], delay: k * 180 });
}
/* colpo finale: il tempo si ferma, polvere di luce che galleggia lenta */
export function fxSlow(x, y, r) {
  emit({ x, y, n: 120, colors: ['#fff3c8', '#ffffff', '#ffcf4a'], speed: [4, 26], life: [1.0, 1.6], size: [2, 5], drag: 0.6, spread: r });
}
/* colpo finale: scintille lungo tutto il fendente, spinte via ai due lati del taglio */
export function fxSlash(x1, y1, x2, y2) {
  if (!fxOn()) return;
  const deg = Math.atan2(y2 - y1, x2 - x1) * 180 / Math.PI;
  emit({ x: x1, y: y1, line: [x2, y2], n: 260, colors: ['#ffffff', '#fff3c8', '#ffcf4a'], speed: [80, 420], angle: [deg + 70, deg + 110], life: [0.35, 0.9], size: [2, 6], drag: 3 });
  emit({ x: x1, y: y1, line: [x2, y2], n: 260, colors: ['#ffffff', '#fff3c8', '#ff9a3c'], speed: [80, 420], angle: [deg - 110, deg - 70], life: [0.35, 0.9], size: [2, 6], drag: 3 });
}
/* colpo finale: esplosione lungo il taglio e al centro */
export function fxFinisher(x, y, x1, y1, x2, y2) {
  if (!fxOn()) return;
  emit({ x, y, n: 600, colors: ['#ffffff', '#fff3c8', '#ffcf4a', '#ff7a3a', '#ff3a3a'], speed: [300, 1500], life: [0.7, 1.8], size: [3, 11], drag: 2.2, g: 220 });
  emit({ x, y, n: 160, colors: ['#ffffff'], speed: [40, 220], life: [0.2, 0.45], size: [14, 34], drag: 4 });
  emit({ x, y, n: 220, colors: ['#ffcf4a', '#ffffff'], speed: [400, 1100], life: [0.5, 1], size: [3, 8], drag: 2.6, flat: 1 });
  emit({ x: x1, y: y1, line: [x2, y2], n: 320, colors: ['#ffffff', '#ffd27a', '#ff6a3a'], speed: [60, 500], life: [0.6, 1.4], size: [3, 8], drag: 2, g: -80 });
}
