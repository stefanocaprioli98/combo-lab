/* ============================================================
   Campi di battaglia di Duella: scene illustrate a strati, disegnate su canvas.
   - uno strato fisso (cielo, montagne, alberi…) ridisegnato solo quando cambia la dimensione
   - uno strato animato (particelle, luci, acqua, fulmini…) a ogni fotogramma
   ============================================================ */

let raf = null, cleanup = null;
/* campo coperto (finestra a tutto schermo, carta ingrandita, altra scheda dell'app): lo sfondo animato si ferma
   e riparte da dove era quando il campo torna visibile */
let arenaPaused = false, parked = null;
export function setArenaPaused(p) {
  arenaPaused = !!p;
  if (!arenaPaused && parked && !raf) { const f = parked; parked = null; raf = requestAnimationFrame(f); }
}

/* numeri casuali ripetibili: le sagome restano uguali a ogni ridisegno */
function rng(seed) {
  let s = seed >>> 0 || 1;
  return () => { s ^= s << 13; s ^= s >>> 17; s ^= s << 5; return ((s >>> 0) % 100000) / 100000; };
}
const R = (a, b) => a + Math.random() * (b - a);

/* profilo di montagne / dune (spostamento del punto medio) */
function ridge(ctx, W, H, baseY, amp, rough, fill, seed, bottom = H) {
  const r = rng(seed);
  const n = 64, pts = [];
  for (let i = 0; i <= n; i++) pts.push(0);
  const disp = (a, b, h) => {
    if (b - a < 2) return;
    const m = (a + b) >> 1;
    pts[m] = (pts[a] + pts[b]) / 2 + (r() - 0.5) * h;
    disp(a, m, h * rough); disp(m, b, h * rough);
  };
  pts[0] = (r() - 0.5) * amp; pts[n] = (r() - 0.5) * amp;
  disp(0, n, amp);
  ctx.beginPath();
  ctx.moveTo(0, bottom);
  for (let i = 0; i <= n; i++) ctx.lineTo((i / n) * W, baseY + pts[i]);
  ctx.lineTo(W, bottom);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function glow(ctx, x, y, r, color) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, color); g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(x, y, r, 0, 7); ctx.fill();
}
function vgrad(ctx, W, H, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, H);
  stops.forEach(([o, c]) => g.addColorStop(o, c));
  ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
}
function pine(ctx, x, base, h, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  const w = h * 0.36;
  for (let k = 0; k < 4; k++) {
    const y = base - h * (k / 4) * 0.85, ww = w * (1 - k * 0.2);
    ctx.moveTo(x - ww, y); ctx.lineTo(x, y - h * 0.42); ctx.lineTo(x + ww, y);
  }
  ctx.fill();
  ctx.fillRect(x - h * 0.03, base - 2, h * 0.06, h * 0.08);
}

/* ---------------- scene ---------------- */
const SCENES = {
  volcano: {
    ring: 'rgba(255, 120, 40, A)',
    bg(ctx, W, H) {
      vgrad(ctx, W, H, [[0, '#0a0202'], [0.45, '#2a0703'], [0.75, '#4a1004'], [1, '#1a0402']]);
      glow(ctx, W * 0.5, H * 0.28, W * 0.7, 'rgba(255, 80, 20, .25)');
      // vulcano
      const cx = W * 0.5, top = H * 0.24, baseY = H * 0.62;
      ctx.fillStyle = '#1a0603';
      ctx.beginPath(); ctx.moveTo(cx - W * 0.75, baseY); ctx.lineTo(cx - W * 0.07, top); ctx.lineTo(cx + W * 0.07, top); ctx.lineTo(cx + W * 0.75, baseY); ctx.closePath(); ctx.fill();
      // colate di lava
      const r = rng(7);
      for (let i = 0; i < 6; i++) {
        let x = cx + (r() - 0.5) * W * 0.12, y = top + 4;
        ctx.strokeStyle = `rgba(255, ${100 + r() * 70}, 30, .42)`; ctx.lineWidth = 1 + r() * 1.8; ctx.shadowColor = '#ff5a14'; ctx.shadowBlur = 6;
        ctx.beginPath(); ctx.moveTo(x, y);
        const stop = top + (baseY - top) * (0.35 + r() * 0.3);
        while (y < stop) { x += (r() - 0.5) * 18 + (x - cx) * 0.06; y += 10 + r() * 14; ctx.lineTo(x, y); }
        ctx.stroke();
      }
      ctx.shadowBlur = 0;
      ridge(ctx, W, H, H * 0.7, H * 0.12, 0.55, '#120402', 11);
      ridge(ctx, W, H, H * 0.86, H * 0.08, 0.6, '#070101', 23);
    },
    init(W, H) {
      return {
        embers: Array.from({ length: 70 }, () => ({ x: R(0, W), y: R(0, H), vy: R(-60, -20), vx: R(-10, 10), r: R(0.8, 2.6), ph: R(0, 6), hue: R(10, 40) })),
        ash: Array.from({ length: 30 }, () => ({ x: R(0, W), y: R(0, H), vy: R(10, 30), r: R(0.6, 1.6), ph: R(0, 6) })),
        burst: [], nextBurst: performance.now() + R(4000, 8000)
      };
    },
    frame(ctx, W, H, t, dt, s, now) {
      const cx = W * 0.5, top = H * 0.24;
      // cratere che pulsa
      glow(ctx, cx, top, W * 0.22 * (1 + 0.15 * Math.sin(t * 1.3)), `rgba(255, 140, 40, ${0.35 + 0.15 * Math.sin(t * 2.1)})`);
      // fiume di lava in basso
      const ly = H * 0.95;
      const g = ctx.createLinearGradient(0, ly - 30, 0, H);
      g.addColorStop(0, 'rgba(255, 90, 20, 0)'); g.addColorStop(0.5, `rgba(255, 110, 30, ${0.45 + 0.15 * Math.sin(t * 1.7)})`); g.addColorStop(1, 'rgba(255, 60, 10, .7)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(0, H);
      for (let x = 0; x <= W; x += 12) ctx.lineTo(x, ly - 8 + Math.sin(x * 0.03 + t * 1.5) * 5 + Math.sin(x * 0.011 - t) * 6);
      ctx.lineTo(W, H); ctx.fill();
      // eruzione
      if (now > s.nextBurst) {
        for (let i = 0; i < 40; i++) s.burst.push({ x: cx + R(-8, 8), y: top, vx: R(-120, 120), vy: R(-260, -120), life: 1, r: R(1, 3) });
        s.nextBurst = now + R(5000, 10000);
      }
      s.burst = s.burst.filter(p => p.life > 0);
      for (const p of s.burst) {
        p.vy += 260 * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.life -= dt * 0.6;
        ctx.fillStyle = `rgba(255, ${150 + 80 * p.life}, 60, ${p.life})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      }
      for (const p of s.embers) {
        p.y += p.vy * dt; p.x += (p.vx + Math.sin(t * 1.5 + p.ph) * 14) * dt;
        if (p.y < -10) { p.y = H + 10; p.x = R(0, W); }
        const a = 0.45 + 0.45 * Math.sin(t * 6 + p.ph);
        ctx.fillStyle = `hsla(${p.hue}, 100%, 60%, ${a})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
        ctx.fillStyle = `hsla(${p.hue}, 100%, 55%, ${a * 0.16})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3.4, 0, 7); ctx.fill();
      }
      ctx.fillStyle = 'rgba(160, 150, 150, .35)';
      for (const p of s.ash) {
        p.y += p.vy * dt; p.x += Math.sin(t + p.ph) * 12 * dt;
        if (p.y > H + 5) { p.y = -5; p.x = R(0, W); }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      }
    }
  },

  ocean: {
    ring: 'rgba(110, 220, 255, A)',
    bg(ctx, W, H) {
      vgrad(ctx, W, H, [[0, '#0a5a86'], [0.35, '#04375a'], [0.75, '#021d33'], [1, '#010d18']]);
      ridge(ctx, W, H, H * 0.9, H * 0.05, 0.5, '#1d2e2a', 5);      // fondale
      const r = rng(9);
      for (let i = 0; i < 7; i++) {                                     // rocce e coralli
        const x = r() * W, h = 20 + r() * 50;
        ctx.fillStyle = r() < 0.5 ? '#0f1f22' : '#12262a';
        ctx.beginPath(); ctx.ellipse(x, H * 0.93, h * 0.8, h * 0.45, 0, Math.PI, 0); ctx.fill();
      }
    },
    init(W, H) {
      return {
        weeds: Array.from({ length: 14 }, (_, i) => ({ x: (i + R(0, 0.8)) * W / 14, h: R(H * 0.12, H * 0.28), ph: R(0, 6), c: R(0, 1) })),
        bubbles: Array.from({ length: 40 }, () => ({ x: R(0, W), y: R(0, H), vy: R(-40, -12), r: R(1.5, 6), ph: R(0, 6) })),
        fish: [], nextFish: performance.now() + 1000
      };
    },
    frame(ctx, W, H, t, dt, s, now) {
      // raggi di luce
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 6; i++) {
        const x = W * (0.1 + i * 0.17) + Math.sin(t * 0.3 + i) * 30, w = 30 + 20 * Math.sin(t * 0.5 + i * 2);
        const g = ctx.createLinearGradient(0, 0, 0, H * 0.8);
        g.addColorStop(0, `rgba(150, 230, 255, ${0.12 + 0.05 * Math.sin(t + i)})`); g.addColorStop(1, 'rgba(150, 230, 255, 0)');
        ctx.fillStyle = g;
        ctx.beginPath(); ctx.moveTo(x - w * 0.3, 0); ctx.lineTo(x + w * 0.3, 0); ctx.lineTo(x + w * 2 + 40, H * 0.8); ctx.lineTo(x - w + 40, H * 0.8); ctx.fill();
      }
      // riflessi della superficie
      for (let i = 0; i < 18; i++) {
        const x = (i * 97 + t * 25 * (i % 2 ? 1 : -1)) % (W + 100) - 50, y = 8 + (i % 3) * 14 + Math.sin(t * 2 + i) * 4;
        glow(ctx, x, y, 40, 'rgba(180, 240, 255, .08)');
      }
      ctx.restore();
      // pesci
      if (now > s.nextFish) {
        const dir = Math.random() < 0.5 ? 1 : -1, y = R(H * 0.15, H * 0.7), n = 4 + Math.floor(R(0, 6)), sp = R(30, 60);
        for (let i = 0; i < n; i++) s.fish.push({ x: dir > 0 ? -20 - i * 18 - R(0, 20) : W + 20 + i * 18 + R(0, 20), y: y + R(-25, 25), dir, sp, ph: R(0, 6), sz: R(5, 9) });
        s.nextFish = now + R(5000, 9000);
      }
      s.fish = s.fish.filter(f => f.x > -80 && f.x < W + 80);
      ctx.fillStyle = 'rgba(5, 25, 40, .75)';
      for (const f of s.fish) {
        f.x += f.dir * f.sp * dt; const y = f.y + Math.sin(t * 2 + f.ph) * 4;
        ctx.beginPath(); ctx.ellipse(f.x, y, f.sz, f.sz * 0.45, 0, 0, 7); ctx.fill();
        ctx.beginPath(); ctx.moveTo(f.x - f.dir * f.sz * 0.8, y); ctx.lineTo(f.x - f.dir * f.sz * 1.6, y - f.sz * 0.5); ctx.lineTo(f.x - f.dir * f.sz * 1.6, y + f.sz * 0.5); ctx.fill();
      }
      // alghe che ondeggiano
      for (const w of s.weeds) {
        ctx.strokeStyle = w.c > 0.5 ? 'rgba(20, 90, 70, .85)' : 'rgba(15, 70, 60, .85)'; ctx.lineWidth = 5; ctx.lineCap = 'round';
        ctx.beginPath(); ctx.moveTo(w.x, H);
        const sw = Math.sin(t * 0.9 + w.ph) * 18;
        ctx.quadraticCurveTo(w.x + sw, H - w.h * 0.5, w.x + sw * 1.6, H - w.h); ctx.stroke();
      }
      for (const p of s.bubbles) {
        p.y += p.vy * dt; p.x += Math.sin(t * 2 + p.ph) * 10 * dt;
        if (p.y < -10) { p.y = H + 10; p.x = R(0, W); }
        ctx.strokeStyle = 'rgba(190, 235, 255, .45)'; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.stroke();
        ctx.fillStyle = 'rgba(255, 255, 255, .35)'; ctx.beginPath(); ctx.arc(p.x - p.r * 0.35, p.y - p.r * 0.35, p.r * 0.25, 0, 7); ctx.fill();
      }
    }
  },

  forest: {
    ring: 'rgba(150, 240, 150, A)',
    bg(ctx, W, H) {
      vgrad(ctx, W, H, [[0, '#0b1a24'], [0.4, '#0e2a22'], [0.75, '#0a1f12'], [1, '#040c06']]);
      glow(ctx, W * 0.78, H * 0.12, W * 0.18, 'rgba(230, 255, 220, .5)');                  // luna
      ctx.fillStyle = '#e9f6e2'; ctx.beginPath(); ctx.arc(W * 0.78, H * 0.12, W * 0.045, 0, 7); ctx.fill();
      const r = rng(3);
      const layers = [['rgba(40, 80, 70, .55)', H * 0.5, H * 0.22, 26], ['rgba(20, 50, 35, .8)', H * 0.66, H * 0.3, 18], ['#06140b', H * 0.84, H * 0.4, 11]];
      for (const [c, base, hh, n] of layers) {
        for (let i = 0; i < n; i++) pine(ctx, (i + r() * 0.8) * W / n * 1.05 - 10, base + r() * 20, hh * (0.6 + r() * 0.5), c);
        ctx.fillStyle = c; ctx.fillRect(0, base + 10, W, H);
      }
    },
    init(W, H) {
      return {
        flies: Array.from({ length: 34 }, () => ({ x: R(0, W), y: R(H * 0.2, H), vx: R(-12, 12), vy: R(-12, 12), r: R(1.2, 2.4), ph: R(0, 6) })),
        leaves: Array.from({ length: 12 }, () => ({ x: R(0, W), y: R(-H, H), vy: R(20, 45), rot: R(0, 6), vr: R(-2, 2), ph: R(0, 6), c: Math.random() })),
        fog: Array.from({ length: 6 }, (_, i) => ({ x: R(0, W), y: H * (0.45 + i * 0.09), w: R(W * 0.4, W * 0.9), sp: R(6, 16) }))
      };
    },
    frame(ctx, W, H, t, dt, s) {
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 4; i++) {                                                         // raggi di luna
        const x = W * 0.78 - i * W * 0.14, a = 0.05 + 0.03 * Math.sin(t * 0.6 + i);
        const g = ctx.createLinearGradient(x, 0, x - W * 0.3, H);
        g.addColorStop(0, `rgba(210, 255, 200, ${a})`); g.addColorStop(1, 'rgba(210, 255, 200, 0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.moveTo(x - 10, 0); ctx.lineTo(x + 20, 0); ctx.lineTo(x - W * 0.25, H); ctx.lineTo(x - W * 0.4, H); ctx.fill();
      }
      ctx.restore();
      for (const f of s.fog) {                                                              // nebbia
        f.x += f.sp * dt; if (f.x - f.w > W) f.x = -f.w;
        const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.w * 0.5);
        g.addColorStop(0, 'rgba(180, 210, 200, .09)'); g.addColorStop(1, 'rgba(180, 210, 200, 0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(f.x, f.y, f.w * 0.5, 40, 0, 0, 7); ctx.fill();
      }
      for (const p of s.flies) {
        p.vx = Math.max(-18, Math.min(18, p.vx + R(-30, 30) * dt)); p.vy = Math.max(-18, Math.min(18, p.vy + R(-30, 30) * dt));
        p.x += p.vx * dt; p.y += p.vy * dt;
        if (p.x < -10 || p.x > W + 10 || p.y < H * 0.1 || p.y > H + 10) { p.x = R(0, W); p.y = R(H * 0.3, H); }
        const a = Math.max(0, Math.sin(t * 1.6 + p.ph)) ** 2;
        glow(ctx, p.x, p.y, p.r * 7, `rgba(220, 255, 140, ${0.9 * a})`);
      }
      for (const l of s.leaves) {
        l.y += l.vy * dt; l.x += Math.sin(t + l.ph) * 25 * dt; l.rot += l.vr * dt;
        if (l.y > H + 10) { l.y = -10; l.x = R(0, W); }
        ctx.save(); ctx.translate(l.x, l.y); ctx.rotate(l.rot);
        ctx.fillStyle = l.c > 0.5 ? 'rgba(160, 130, 50, .7)' : 'rgba(90, 140, 60, .7)';
        ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.2, 0, 0, 7); ctx.fill(); ctx.restore();
      }
    }
  },

  ice: {
    ring: 'rgba(170, 235, 255, A)',
    bg(ctx, W, H) {
      vgrad(ctx, W, H, [[0, '#040a18'], [0.5, '#0b2036'], [0.72, '#16405c'], [1, '#0a2438']]);
      const r = rng(4);
      for (let i = 0; i < 90; i++) { ctx.fillStyle = `rgba(255,255,255,${0.2 + r() * 0.6})`; ctx.fillRect(r() * W, r() * H * 0.5, 1.2, 1.2); }
      ridge(ctx, W, H, H * 0.58, H * 0.22, 0.58, '#2a5878', 17);
      // neve sulle cime
      ctx.save(); ctx.globalAlpha = 0.5; ridge(ctx, W, H, H * 0.6, H * 0.2, 0.58, '#cfeaff', 17, H * 0.62); ctx.restore();
      ridge(ctx, W, H, H * 0.7, H * 0.12, 0.55, '#16364f', 29);
      // lago ghiacciato
      const g = ctx.createLinearGradient(0, H * 0.78, 0, H);
      g.addColorStop(0, '#2f6584'); g.addColorStop(1, '#0c2233');
      ctx.fillStyle = g; ctx.fillRect(0, H * 0.8, W, H * 0.2);
      ctx.strokeStyle = 'rgba(255,255,255,.25)'; ctx.lineWidth = 1;
      for (let i = 0; i < 9; i++) { ctx.beginPath(); const x = r() * W, y = H * 0.82 + r() * H * 0.16; ctx.moveTo(x, y); ctx.lineTo(x + 20 + r() * 60, y + (r() - 0.5) * 10); ctx.stroke(); }
    },
    init(W, H) {
      return {
        far: Array.from({ length: 60 }, () => ({ x: R(0, W), y: R(0, H), vy: R(10, 22), r: R(0.5, 1.2), ph: R(0, 6) })),
        near: Array.from({ length: 30 }, () => ({ x: R(0, W), y: R(0, H), vy: R(35, 70), r: R(1.5, 3), ph: R(0, 6) }))
      };
    },
    frame(ctx, W, H, t, dt, s) {
      // aurora boreale
      ctx.save(); ctx.globalCompositeOperation = 'lighter';
      const bands = [['80, 255, 180', 0.18, 0], ['120, 200, 255', 0.24, 2], ['200, 120, 255', 0.3, 4]];
      for (const [c, yy, ph] of bands) {
        for (let x = 0; x < W; x += 6) {
          const y = H * yy + Math.sin(x * 0.012 + t * 0.4 + ph) * 26 + Math.sin(x * 0.03 - t * 0.7) * 10;
          const hgt = 50 + 30 * Math.sin(x * 0.02 + t * 0.5 + ph);
          const a = 0.05 + 0.05 * Math.sin(x * 0.015 + t + ph);
          const g = ctx.createLinearGradient(0, y - hgt, 0, y + 10);
          g.addColorStop(0, `rgba(${c}, 0)`); g.addColorStop(0.7, `rgba(${c}, ${a})`); g.addColorStop(1, `rgba(${c}, 0)`);
          ctx.fillStyle = g; ctx.fillRect(x, y - hgt, 7, hgt + 10);
        }
      }
      ctx.restore();
      for (const [arr, op] of [[s.far, 0.5], [s.near, 0.85]]) {
        ctx.fillStyle = `rgba(255, 255, 255, ${op})`;
        for (const p of arr) {
          p.y += p.vy * dt; p.x += Math.sin(t + p.ph) * 12 * dt;
          if (p.y > H + 5) { p.y = -5; p.x = R(0, W); }
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
        }
      }
    }
  },

  storm: {
    ring: 'rgba(170, 190, 255, A)',
    bg(ctx, W, H) {
      vgrad(ctx, W, H, [[0, '#04060c'], [0.5, '#10162a'], [1, '#05070d']]);
      ridge(ctx, W, H, H * 0.78, H * 0.1, 0.62, '#0a0d16', 31);   // scogliere
      const r = rng(8);
      ctx.fillStyle = '#06080e';                                       // torri di una città in rovina
      for (let i = 0; i < 9; i++) { const w = 10 + r() * 24, h = 30 + r() * H * 0.18, x = r() * W; ctx.fillRect(x, H * 0.8 - h, w, h + H * 0.2); }
    },
    init(W, H) {
      return {
        clouds: Array.from({ length: 12 }, (_, i) => ({ x: R(-W * 0.2, W), y: R(0, H * 0.35), r: R(W * 0.15, W * 0.35), sp: R(6, 18) })),
        rain: Array.from({ length: 140 }, () => ({ x: R(-50, W), y: R(0, H), vy: R(520, 780), len: R(10, 24) })),
        flash: 0, bolt: null, nextBolt: performance.now() + R(3000, 7000)
      };
    },
    frame(ctx, W, H, t, dt, s, now) {
      if (now > s.nextBolt) {
        s.flash = 1; s.nextBolt = now + R(4000, 9000);
        const pts = []; let x = R(W * 0.15, W * 0.85), y = 0; pts.push([x, y]);
        while (y < H * 0.6) { x += R(-30, 30); y += R(15, 40); pts.push([x, y]); }
        const branches = [];
        for (let k = 0; k < 3; k++) { const st = pts[2 + Math.floor(R(0, pts.length - 3))]; let bx = st[0], by = st[1]; const b = [[bx, by]]; for (let j = 0; j < 4; j++) { bx += R(-35, 35); by += R(10, 30); b.push([bx, by]); } branches.push(b); }
        s.bolt = { pts, branches };
      }
      for (const c of s.clouds) {
        c.x += c.sp * dt; if (c.x - c.r > W) c.x = -c.r;
        const g = ctx.createRadialGradient(c.x, c.y, 0, c.x, c.y, c.r);
        const lit = s.flash * 0.35;
        g.addColorStop(0, `rgba(${60 + lit * 300}, ${66 + lit * 300}, ${90 + lit * 300}, ${0.35 + lit})`); g.addColorStop(1, 'rgba(30, 35, 50, 0)');
        ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(c.x, c.y, c.r, c.r * 0.45, 0, 0, 7); ctx.fill();
      }
      ctx.strokeStyle = 'rgba(170, 190, 255, .33)'; ctx.lineWidth = 1; ctx.beginPath();
      for (const p of s.rain) {
        p.y += p.vy * dt; p.x += p.vy * 0.18 * dt;
        if (p.y > H + 20) { p.y = R(-40, -10); p.x = R(-50, W); }
        ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.len * 0.18, p.y - p.len);
      }
      ctx.stroke();
      if (s.flash > 0) {
        ctx.fillStyle = `rgba(200, 215, 255, ${s.flash * 0.28})`; ctx.fillRect(0, 0, W, H);
        if (s.flash > 0.6 && s.bolt) {
          ctx.save(); ctx.shadowColor = '#c8d6ff'; ctx.shadowBlur = 18; ctx.strokeStyle = `rgba(240, 245, 255, ${s.flash})`; ctx.lineWidth = 2.5;
          const line = pts => { ctx.beginPath(); pts.forEach(([x, y], i) => i ? ctx.lineTo(x, y) : ctx.moveTo(x, y)); ctx.stroke(); };
          line(s.bolt.pts); ctx.lineWidth = 1.2; s.bolt.branches.forEach(line); ctx.restore();
        }
        s.flash -= dt * 1.8;
      }
    }
  },

  cosmos: {
    ring: 'rgba(200, 160, 255, A)',
    bg(ctx, W, H) {
      ctx.fillStyle = '#04030a'; ctx.fillRect(0, 0, W, H);
      const r = rng(12);
      for (const [x, y, rr, c] of [[0.2, 0.3, 0.55, 'rgba(140, 70, 255, .28)'], [0.8, 0.7, 0.5, 'rgba(40, 150, 255, .22)'], [0.6, 0.15, 0.35, 'rgba(255, 80, 170, .16)'], [0.35, 0.85, 0.4, 'rgba(80, 255, 220, .1)']]) glow(ctx, x * W, y * H, rr * W, c);
      for (let i = 0; i < 260; i++) { ctx.fillStyle = `rgba(255,255,255,${0.15 + r() * 0.6})`; const s = r() < 0.92 ? 1 : 2; ctx.fillRect(r() * W, r() * H, s, s); }
      // galassia a spirale
      ctx.save(); ctx.translate(W * 0.24, H * 0.62); ctx.rotate(-0.5);
      for (let i = 0; i < 500; i++) { const a = r() * Math.PI * 4, d = a * 9 + r() * 10; ctx.fillStyle = `rgba(220, 200, 255, ${0.25 * r()})`; ctx.fillRect(Math.cos(a) * d * 1.4 * (i % 2 ? 1 : -1), Math.sin(a) * d * 0.5 * (i % 2 ? 1 : -1), 1.5, 1.5); }
      glow(ctx, 0, 0, 22, 'rgba(255, 230, 255, .6)'); ctx.restore();
      // pianeta con anelli
      const px = W * 0.8, py = H * 0.2, pr = Math.min(W, H) * 0.09;
      const pg = ctx.createRadialGradient(px - pr * 0.4, py - pr * 0.4, pr * 0.1, px, py, pr);
      pg.addColorStop(0, '#d6a8ff'); pg.addColorStop(0.6, '#6a3aa8'); pg.addColorStop(1, '#1a0a33');
      ctx.strokeStyle = 'rgba(220, 190, 255, .45)'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.ellipse(px, py, pr * 1.9, pr * 0.45, -0.35, Math.PI, 0); ctx.stroke();
      ctx.fillStyle = pg; ctx.beginPath(); ctx.arc(px, py, pr, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(px, py, pr * 1.9, pr * 0.45, -0.35, 0, Math.PI); ctx.stroke();
    },
    init(W, H) {
      return { tw: Array.from({ length: 60 }, () => ({ x: R(0, W), y: R(0, H), r: R(0.6, 1.8), ph: R(0, 6), sp: R(0.6, 2.4) })), shoot: null, next: performance.now() + R(2500, 6000) };
    },
    frame(ctx, W, H, t, dt, s, now) {
      for (const p of s.tw) {
        const a = Math.abs(Math.sin(t * p.sp + p.ph));
        ctx.fillStyle = `rgba(255, 255, 255, ${a})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
        if (a > 0.9) glow(ctx, p.x, p.y, p.r * 6, 'rgba(200, 180, 255, .25)');
      }
      if (!s.shoot && now > s.next) { s.shoot = { x: R(0, W * 0.6), y: R(0, H * 0.4), life: 1 }; s.next = now + R(3000, 7000); }
      if (s.shoot) {
        const sh = s.shoot; sh.x += 560 * dt; sh.y += 230 * dt; sh.life -= dt * 1.3;
        const g = ctx.createLinearGradient(sh.x, sh.y, sh.x - 110, sh.y - 45);
        g.addColorStop(0, `rgba(255, 255, 255, ${Math.max(0, sh.life)})`); g.addColorStop(1, 'rgba(255, 255, 255, 0)');
        ctx.strokeStyle = g; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(sh.x, sh.y); ctx.lineTo(sh.x - 110, sh.y - 45); ctx.stroke();
        if (sh.life <= 0) s.shoot = null;
      }
    }
  },

  desert: {
    ring: 'rgba(255, 200, 120, A)',
    bg(ctx, W, H) {
      vgrad(ctx, W, H, [[0, '#2a1030'], [0.3, '#8a3a2a'], [0.55, '#e08a3a'], [0.62, '#f2b25a'], [1, '#6a4018']]);
      glow(ctx, W * 0.62, H * 0.46, W * 0.35, 'rgba(255, 210, 120, .55)');
      ctx.fillStyle = '#ffe2a0'; ctx.beginPath(); ctx.arc(W * 0.62, H * 0.47, W * 0.09, 0, 7); ctx.fill();
      // piramidi
      for (const [x, s, c] of [[0.22, 0.2, '#5a3318'], [0.36, 0.12, '#6a3d1c'], [0.82, 0.15, '#5e3618']]) {
        ctx.fillStyle = c; ctx.beginPath(); ctx.moveTo(W * x - W * s, H * 0.6); ctx.lineTo(W * x, H * 0.6 - W * s * 0.8); ctx.lineTo(W * x + W * s, H * 0.6); ctx.fill();
        ctx.fillStyle = 'rgba(0,0,0,.25)'; ctx.beginPath(); ctx.moveTo(W * x, H * 0.6 - W * s * 0.8); ctx.lineTo(W * x + W * s, H * 0.6); ctx.lineTo(W * x + W * s * 0.25, H * 0.6); ctx.fill();
      }
      ridge(ctx, W, H, H * 0.64, H * 0.05, 0.45, '#b06a2a', 41);
      ridge(ctx, W, H, H * 0.74, H * 0.07, 0.45, '#8a4f1e', 43);
      ridge(ctx, W, H, H * 0.88, H * 0.06, 0.45, '#5a3212', 47);
    },
    init(W, H) {
      return { sand: Array.from({ length: 90 }, () => ({ x: R(0, W), y: R(H * 0.3, H), vx: R(50, 130), vy: R(-6, 6), r: R(0.6, 1.8), ph: R(0, 6) })), gusts: [] , next: performance.now() + 1500 };
    },
    frame(ctx, W, H, t, dt, s, now) {
      // aria tremolante sopra le dune
      ctx.strokeStyle = 'rgba(255, 230, 180, .07)'; ctx.lineWidth = 2;
      for (let k = 0; k < 6; k++) {
        const y = H * (0.5 + k * 0.03);
        ctx.beginPath();
        for (let x = 0; x <= W; x += 10) ctx.lineTo(x, y + Math.sin(x * 0.05 + t * 3 + k) * 2);
        ctx.stroke();
      }
      if (now > s.next) { s.gusts.push({ x: -W * 0.5, y: R(H * 0.55, H * 0.95), w: R(W * 0.4, W * 0.8), life: 1 }); s.next = now + R(2500, 5000); }
      s.gusts = s.gusts.filter(g => g.x < W * 1.5);
      for (const g of s.gusts) {
        g.x += 260 * dt;
        const gr = ctx.createLinearGradient(g.x, 0, g.x + g.w, 0);
        gr.addColorStop(0, 'rgba(255, 215, 150, 0)'); gr.addColorStop(0.5, 'rgba(255, 215, 150, .12)'); gr.addColorStop(1, 'rgba(255, 215, 150, 0)');
        ctx.fillStyle = gr; ctx.fillRect(g.x, g.y - 8, g.w, 16);
      }
      ctx.fillStyle = 'rgba(255, 220, 160, .55)';
      for (const p of s.sand) {
        p.x += p.vx * dt; p.y += (p.vy + Math.sin(t * 2 + p.ph) * 8) * dt;
        if (p.x > W + 10) { p.x = -10; p.y = R(H * 0.3, H); }
        ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
      }
    }
  }
};

/* prestazioni: gli sfondi animati si ridisegnano al massimo 30 volte al secondo (bastano per particelle lente),
   a risoluzione ridotta (al massimo 1,5x: lo sfondo è morbido) e senza leggere la posizione del tavolo a ogni fotogramma */
const ARENA_FPS = 30, ARENA_DPR = 1.5;
const arenaDpr = () => Math.min(ARENA_DPR, window.devicePixelRatio || 1);
function ringCache(view) {
  let at = -1e9, val = null;
  return now => {
    if (now - at > 1000) {
      at = now;
      const f = view.querySelector('.dfield');
      if (!f) val = null;
      else { const a = f.getBoundingClientRect(), b = view.getBoundingClientRect(); val = { x: a.left - b.left + a.width / 2, y: a.top - b.top + a.height / 2, r: Math.min(a.width, a.height) * 0.36 }; }
    }
    return val;
  };
}
export function stopArena(view) {
  if (raf) cancelAnimationFrame(raf);
  raf = null; parked = null;
  if (cleanup) { cleanup(); cleanup = null; }
  if (view) {
    view.querySelectorAll('.darena').forEach(x => x.remove());
    view.classList.forEach(c => { if (c === 'arena' || c.startsWith('arena-')) view.classList.remove(c); });
    view.style.background = '';
    view.style.removeProperty('--arena-line');
  }
}

export function startArena(view, id, meta, still) {
  stopArena(view);
  const scene = SCENES[id];
  if (!meta || !meta.bg) return;
  view.classList.add('arena', 'arena-' + id);
  view.style.background = meta.bg;
  view.style.setProperty('--arena-line', meta.line);
  if (!scene) return;
  const cv = document.createElement('canvas');
  cv.className = 'darena';
  view.insertBefore(cv, view.firstChild);
  const ctx = cv.getContext('2d');
  const bgc = document.createElement('canvas'), bctx = bgc.getContext('2d');
  let W = 0, H = 0, dpr = 1, state = null;
  const resize = () => {
    dpr = arenaDpr();
    W = view.clientWidth; H = view.clientHeight;
    if (!W || !H) return;
    cv.width = bgc.width = W * dpr; cv.height = bgc.height = H * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    scene.bg(bctx, W, H);
    state = scene.init(W, H);
  };
  resize();
  let last = performance.now();
  const ringAt = ringCache(view);
  let shade = null, shadeH = 0, drawn = -1e9;
  const frame = now => {
    if (!view.isConnected) return;
    if (arenaPaused || view.hidden) { parked = frame; raf = null; last = now; return; }
    if (!still && now - drawn < 1000 / ARENA_FPS - 2) { raf = requestAnimationFrame(frame); return; }
    drawn = now;
    if (view.clientWidth !== W || view.clientHeight !== H) resize();
    if (!state) { raf = requestAnimationFrame(frame); return; }
    const dt = Math.min(0.05, (now - last) / 1000); last = now;
    const t = now / 1000;
    ctx.clearRect(0, 0, W, H);
    ctx.drawImage(bgc, 0, 0, W, H);
    scene.frame(ctx, W, H, t, dt, state, now);
    // ombra in basso, dietro la mano, per leggere bene carte e scritte
    if (!shade || shadeH !== H) { shade = ctx.createLinearGradient(0, H * 0.6, 0, H); shade.addColorStop(0, 'rgba(0, 0, 0, 0)'); shade.addColorStop(1, 'rgba(0, 0, 0, .5)'); shadeH = H; }
    ctx.fillStyle = shade; ctx.fillRect(0, H * 0.6, W, H * 0.4);
    // cerchio luminoso sotto il tavolo, come sui tappetini da gioco
    const ring = ringAt(now);
    if (ring) {
      const a = 0.16 + 0.06 * Math.sin(t * 1.2);
      ctx.save();
      ctx.strokeStyle = scene.ring.replace('A', a); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.r, 0, 7); ctx.stroke();
      ctx.strokeStyle = scene.ring.replace('A', a * 0.6); ctx.lineWidth = 1;
      ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.r * 0.82, 0, 7); ctx.stroke();
      ctx.setLineDash([4, 10]); ctx.lineDashOffset = -t * 12;
      ctx.beginPath(); ctx.arc(ring.x, ring.y, ring.r * 1.1, 0, 7); ctx.stroke();
      ctx.setLineDash([]);
      ctx.strokeStyle = scene.ring.replace('A', a * 0.5);
      ctx.beginPath(); ctx.moveTo(ring.x - ring.r * 1.6, ring.y); ctx.lineTo(ring.x - ring.r * 1.1, ring.y); ctx.moveTo(ring.x + ring.r * 1.1, ring.y); ctx.lineTo(ring.x + ring.r * 1.6, ring.y); ctx.stroke();
      ctx.restore();
    }
    if (!still) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  const onVis = () => { last = performance.now(); };
  document.addEventListener('visibilitychange', onVis);
  cleanup = () => document.removeEventListener('visibilitychange', onVis);
}

/* ============================================================
   Sfondo dalle Magie Terreno attive: illustrazione della carta (sfocata e scurita)
   + particelle adatte. Una sola Magia Terreno: tutto lo sfondo. Due (regole moderne):
   metà in alto quella dell'avversario, metà in basso la tua, sfumate al centro.
   layers: [{ url, kind, region: 'full' | 'top' | 'bottom' }]
   ============================================================ */
const FIELD_FX = {
  sand: { color: 'rgba(255, 220, 160, .55)', ring: 'rgba(255, 200, 120, A)' },
  bubbles: { color: 'rgba(190, 235, 255, .45)', ring: 'rgba(110, 220, 255, A)' },
  embers: { color: '', ring: 'rgba(255, 120, 40, A)' },
  snow: { color: 'rgba(255, 255, 255, .8)', ring: 'rgba(170, 235, 255, A)' },
  rain: { color: 'rgba(170, 190, 255, .33)', ring: 'rgba(170, 190, 255, A)' },
  leaves: { color: '', ring: 'rgba(150, 240, 150, A)' },
  mist: { color: '', ring: 'rgba(190, 120, 255, A)' },
  sparkles: { color: '', ring: 'rgba(255, 230, 150, A)' }
};
export function showFieldArt(view, layers, still) {
  stopArena(view);
  view.classList.add('arena', 'arena-field');
  view.style.background = '#05060a';
  view.style.setProperty('--arena-line', 'rgba(255, 255, 255, .3)');
  const arts = layers.map(L => {
    const art = document.createElement('div');
    art.className = `darena dfieldart ${L.region}`;
    art.dataset.code = L.code || '';
    art.style.backgroundImage = `url("${L.url}")`;
    view.insertBefore(art, view.firstChild);
    return art;
  });
  requestAnimationFrame(() => requestAnimationFrame(() => arts.forEach(a => a.classList.add('on'))));
  // vetro sopra l'illustrazione (riflessi), sotto le particelle
  const glass = document.createElement('div');
  glass.className = 'darena dglass';
  arts[arts.length - 1].after(glass);
  const cv = document.createElement('canvas');
  cv.className = 'darena';
  glass.after(cv);
  const ctx = cv.getContext('2d');
  let W = 0, H = 0;
  const sets = layers.map(L => ({ kind: L.kind, region: L.region, fx: FIELD_FX[L.kind] || FIELD_FX.sparkles, P: [], y0: 0, y1: 0 }));
  const spawn = (p, initial, S) => {
    const { y0, y1 } = S, Hh = y1 - y0;
    switch (S.kind) {
      case 'embers': return Object.assign(p, { x: R(0, W), y: initial ? R(y0, y1) : y1 + 10, vy: R(-55, -20), vx: R(-8, 8), r: R(0.8, 2.6), ph: R(0, 6), hue: R(12, 42) });
      case 'bubbles': return Object.assign(p, { x: R(0, W), y: initial ? R(y0, y1) : y1 + 10, vy: R(-35, -12), r: R(1.5, 6), ph: R(0, 6) });
      case 'snow': return Object.assign(p, { x: R(0, W), y: initial ? R(y0, y1) : y0 - 10, vy: R(18, 55), r: R(0.8, 2.8), ph: R(0, 6) });
      case 'rain': return Object.assign(p, { x: R(-50, W), y: initial ? R(y0, y1) : y0 - R(10, 40), vy: R(520, 760), len: R(10, 22) });
      case 'sand': return Object.assign(p, { x: initial ? R(0, W) : -10, y: R(y0 + Hh * 0.1, y1), vx: R(40, 110), vy: R(-6, 6), r: R(0.6, 1.8), ph: R(0, 6) });
      case 'leaves': return Object.assign(p, { x: R(0, W), y: initial ? R(y0, y1) : y0 - 10, vy: R(20, 45), rot: R(0, 6), vr: R(-2, 2), ph: R(0, 6), c: Math.random() });
      case 'mist': return Object.assign(p, { x: R(-W * 0.3, W), y: R(y0 + Hh * 0.1, y1), w: R(W * 0.3, W * 0.7), sp: R(5, 15), ph: R(0, 6) });
      default: return Object.assign(p, { x: R(0, W), y: initial ? R(y0, y1) : y1 + 5, vy: R(-25, -8), r: R(0.6, 1.8), ph: R(0, 6), sp: R(1, 3) });
    }
  };
  const resize = () => {
    const dpr = arenaDpr();
    W = view.clientWidth; H = view.clientHeight;
    cv.width = W * dpr; cv.height = H * dpr; ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const S of sets) {
      S.y0 = S.region === 'bottom' ? H * 0.47 : 0;
      S.y1 = S.region === 'top' ? H * 0.53 : H;
      const share = S.region === 'full' ? 1 : 0.55;
      const n = Math.round((S.kind === 'mist' ? 9 : S.kind === 'rain' ? 120 : 60) * share);
      S.P = Array.from({ length: n }, () => spawn({}, true, S));
    }
  };
  resize();
  // due Magie Terreno: nebbiolina e linea di energia dove le illustrazioni si fondono
  const seamTop = sets.find(S => S.region === 'top'), seamBot = sets.find(S => S.region === 'bottom');
  // nuvole pre-disegnate una volta sola (poi si spostano soltanto: leggero anche su iPhone)
  const cloudSprite = color => {
    const c = document.createElement('canvas'); c.width = 320; c.height = 130;
    const x = c.getContext('2d');
    const n = 6 + Math.floor(R(0, 3));
    for (let k = 0; k < n; k++) {
      const bx = 50 + (k / (n - 1)) * 220 + R(-15, 15), by = 70 + R(-14, 10) - Math.sin((k / (n - 1)) * Math.PI) * 14, br = R(30, 52);
      const g = x.createRadialGradient(bx, by, 0, bx, by, br);
      g.addColorStop(0, color.replace('A', '.75')); g.addColorStop(0.55, color.replace('A', '.35')); g.addColorStop(1, color.replace('A', '0'));
      x.fillStyle = g; x.beginPath(); x.arc(bx, by, br, 0, 7); x.fill();
      const h = x.createRadialGradient(bx - br * 0.2, by - br * 0.25, 0, bx - br * 0.2, by - br * 0.25, br * 0.6);
      h.addColorStop(0, 'rgba(255, 255, 255, .3)'); h.addColorStop(1, 'rgba(255, 255, 255, 0)');
      x.fillStyle = h; x.beginPath(); x.arc(bx - br * 0.2, by - br * 0.25, br * 0.6, 0, 7); x.fill();
    }
    return c;
  };
  const seam = seamTop && seamBot ? (() => {
    const sp = [0, 1, 2].map(() => cloudSprite(seamTop.fx.ring)).concat([0, 1, 2].map(() => cloudSprite(seamBot.fx.ring)));
    return {
      clouds: Array.from({ length: 12 }, (_, k) => {
        const top = k % 2 === 0;
        return { img: sp[(top ? 0 : 3) + (k % 3)], top, x: R(-0.3, 1.1), dy: top ? R(-0.06, 0.005) : R(-0.005, 0.06),
          w: R(0.45, 0.8), sp: R(0.008, 0.022) * (top ? 1 : -1), ph: R(0, 6) };
      })
    };
  })() : null;
  const drawSeam = (t, dt) => {
    const yc = H * 0.5, cTop = seamTop.fx.ring, cBot = seamBot.fx.ring;
    // velo di colore che sfuma una metà nell'altra
    const band = ctx.createLinearGradient(0, yc - H * 0.1, 0, yc + H * 0.1);
    band.addColorStop(0, cTop.replace('A', '0')); band.addColorStop(0.4, cTop.replace('A', '.1'));
    band.addColorStop(0.6, cBot.replace('A', '.1')); band.addColorStop(1, cBot.replace('A', '0'));
    ctx.fillStyle = band; ctx.fillRect(0, yc - H * 0.1, W, H * 0.2);
    // nuvole che scorrono in versi opposti (quelle della tua metà verso sinistra, le altre verso destra)
    for (const c of seam.clouds) {
      c.x += c.sp * dt;
      if (c.x > 1.15) c.x = -0.3 - c.w; else if (c.x < -0.3 - c.w) c.x = 1.15;
      const w = c.w * W, h = w * 0.4;
      const y = yc + (c.dy + Math.sin(t * 0.5 + c.ph) * 0.008) * H - h / 2;
      ctx.globalAlpha = 0.8 + 0.2 * Math.sin(t * 0.7 + c.ph);
      ctx.drawImage(c.img, c.x * W, y, w, h);
    }
    ctx.globalAlpha = 1;
  };
  let last = performance.now(), drawn = -1e9, shade = null, shadeH = 0;
  const ringAt = ringCache(view);
  const frame = now => {
    if (!view.isConnected) return;
    if (arenaPaused || view.hidden) { parked = frame; raf = null; last = now; return; }
    if (!still && now - drawn < 1000 / ARENA_FPS - 2) { raf = requestAnimationFrame(frame); return; }
    drawn = now;
    if (view.clientWidth !== W || view.clientHeight !== H) resize();
    const dt = Math.min(0.05, (now - last) / 1000); last = now; const t = now / 1000;
    ctx.clearRect(0, 0, W, H);
    for (const S of sets) {
      const { fx, y0, y1 } = S;
      for (const p of S.P) {
        switch (S.kind) {
          case 'embers': {
            p.y += p.vy * dt; p.x += (p.vx + Math.sin(t * 1.5 + p.ph) * 12) * dt; if (p.y < y0 - 10) spawn(p, false, S);
            const a = 0.45 + 0.45 * Math.sin(t * 6 + p.ph);
            ctx.fillStyle = `hsla(${p.hue}, 100%, 60%, ${a})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
            ctx.fillStyle = `hsla(${p.hue}, 100%, 55%, ${a * 0.16})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r * 3.4, 0, 7); ctx.fill();
            break;
          }
          case 'bubbles':
            p.y += p.vy * dt; p.x += Math.sin(t * 2 + p.ph) * 10 * dt; if (p.y < y0 - 10) spawn(p, false, S);
            ctx.strokeStyle = fx.color; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.stroke();
            break;
          case 'snow':
            p.y += p.vy * dt; p.x += Math.sin(t + p.ph) * 14 * dt; if (p.y > y1 + 10) spawn(p, false, S);
            ctx.fillStyle = fx.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
            break;
          case 'rain':
            p.y += p.vy * dt; p.x += p.vy * 0.18 * dt; if (p.y > y1 + 20) spawn(p, false, S);
            ctx.strokeStyle = fx.color; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(p.x, p.y); ctx.lineTo(p.x - p.len * 0.18, p.y - p.len); ctx.stroke();
            break;
          case 'sand':
            p.x += p.vx * dt; p.y += (p.vy + Math.sin(t * 2 + p.ph) * 8) * dt; if (p.x > W + 10) spawn(p, false, S);
            ctx.fillStyle = fx.color; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
            break;
          case 'leaves':
            p.y += p.vy * dt; p.x += Math.sin(t + p.ph) * 25 * dt; p.rot += p.vr * dt; if (p.y > y1 + 10) spawn(p, false, S);
            ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.rot);
            ctx.fillStyle = p.c > 0.5 ? 'rgba(160, 130, 50, .7)' : 'rgba(90, 160, 60, .7)'; ctx.beginPath(); ctx.ellipse(0, 0, 5, 2.2, 0, 0, 7); ctx.fill(); ctx.restore();
            break;
          case 'mist': {
            p.x += p.sp * dt; if (p.x - p.w > W) p.x = -p.w;
            const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.w * 0.5);
            g.addColorStop(0, `rgba(150, 90, 200, ${0.1 + 0.05 * Math.sin(t + p.ph)})`); g.addColorStop(1, 'rgba(150, 90, 200, 0)');
            ctx.fillStyle = g; ctx.beginPath(); ctx.ellipse(p.x, p.y, p.w * 0.5, 50, 0, 0, 7); ctx.fill();
            break;
          }
          default: {
            p.y += p.vy * dt; if (p.y < y0 - 5) spawn(p, false, S);
            const a = Math.abs(Math.sin(t * p.sp + p.ph));
            ctx.fillStyle = `rgba(255, 240, 190, ${a})`; ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 7); ctx.fill();
            if (a > 0.85) glow(ctx, p.x, p.y, p.r * 6, 'rgba(255, 230, 150, .25)');
          }
        }
      }
    }
    if (seam) drawSeam(t, dt);
    if (!shade || shadeH !== H) { shade = ctx.createLinearGradient(0, H * 0.6, 0, H); shade.addColorStop(0, 'rgba(0, 0, 0, 0)'); shade.addColorStop(1, 'rgba(0, 0, 0, .5)'); shadeH = H; }
    ctx.fillStyle = shade; ctx.fillRect(0, H * 0.6, W, H * 0.4);
    const rg = ringAt(now);
    if (rg) {
      const { x, y, r } = rg;
      const al = 0.18 + 0.06 * Math.sin(t * 1.2);
      // con due Magie Terreno il cerchio è metà di un colore e metà dell'altro
      sets.forEach(S => {
        const from = S.region === 'top' ? Math.PI : S.region === 'bottom' ? 0 : 0;
        const to = S.region === 'full' ? Math.PI * 2 : from + Math.PI;
        ctx.strokeStyle = S.fx.ring.replace('A', al); ctx.lineWidth = 2; ctx.beginPath(); ctx.arc(x, y, r, from, to); ctx.stroke();
        ctx.setLineDash([4, 10]); ctx.lineDashOffset = -t * 12; ctx.lineWidth = 1;
        ctx.beginPath(); ctx.arc(x, y, r * 1.1, from, to); ctx.stroke(); ctx.setLineDash([]);
      });
    }
    if (!still) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
}

/* ============================================================
   La Magia Terreno lascia il campo: il vetro si crepa in due colpi
   (crepe che si allargano dal punto d'impatto), poi si spacca lungo
   le crepe e i frammenti cadono. Tutto su un solo canvas: fluido anche su iPhone.
   ============================================================ */
const easeOut = x => 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
export function shatterFieldArt(view, arts, still, sound) {
  if (!arts || !arts.length || still) return;
  const vb = view.getBoundingClientRect();
  const W = vb.width, H = vb.height;
  if (!W || !H) return;
  const play = n => { try { if (sound) sound(n); } catch (e) { /* niente suono */ } };
  play('crack');
  arts.forEach((art, n) => crackOne(view, art, W, H, vb, n === 0 ? play : () => {}));
}

function crackOne(view, art, W, H, vb, play) {
  const region = ['top', 'bottom', 'full'].find(r => art.classList.contains(r)) || 'full';
  const box = document.createElement('div');
  box.className = `dshatter ${region}`;
  // il contenitore sta sopra lo sfondo nuovo ma sotto il tavolo
  view.insertBefore(box, view.querySelector('.duel-body'));
  // l'illustrazione vecchia resta ferma dov'è dentro il contenitore finché non si spacca
  const ar = art.getBoundingClientRect();
  const tf = getComputedStyle(art).transform;
  art.classList.remove('darena', 'on');
  art.style.animation = 'none';
  art.style.transition = 'none';
  art.style.opacity = '1';
  art.style.transform = tf && tf !== 'none' ? tf : 'scale(1.12)';
  box.appendChild(art);

  const cv = document.createElement('canvas');
  cv.className = 'dshatter-cv';
  box.appendChild(cv);
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  const ctx = cv.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

  // immagine per i frammenti: stessa inquadratura e luminosità dello sfondo
  let base = null;
  const m = /url\(["']?(.*?)["']?\)/.exec(art.style.backgroundImage || '');
  if (m) {
    const img = new Image();
    img.onload = () => {
      const b = document.createElement('canvas');
      b.width = cv.width; b.height = cv.height;
      const bx = b.getContext('2d');
      bx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const x = ar.left - vb.left, y = ar.top - vb.top, w = ar.width, h = ar.height;
      const s = Math.max(w / img.naturalWidth, h / img.naturalHeight);
      const iw = img.naturalWidth * s, ih = img.naturalHeight * s;
      bx.drawImage(img, x + (w - iw) / 2, y + (h - ih) / 2, iw, ih);
      bx.fillStyle = 'rgba(0, 0, 0, .45)';
      bx.fillRect(0, 0, W, H);
      base = b;
    };
    img.src = m[1];
  }

  // punto d'impatto e geometria delle crepe: raggi + anelli concentrici
  const ix = W * 0.5 + R(-W * 0.12, W * 0.12);
  const iy = (region === 'top' ? H * 0.27 : region === 'bottom' ? H * 0.73 : H * 0.44) + R(-H * 0.05, H * 0.05);
  const Rmax = Math.max(...[[0, 0], [W, 0], [0, H], [W, H]].map(([x, y]) => Math.hypot(x - ix, y - iy))) * 1.05;
  const RINGS = [0, 0.06, 0.14, 0.26, 0.42, 0.66, 1];
  const NR = 13;
  const a0 = R(0, Math.PI * 2);
  const angs = Array.from({ length: NR }, (_, i) => a0 + (i / NR) * Math.PI * 2 + R(-0.16, 0.16));
  // V[i][k]: punto del raggio i sull'anello k
  const V = angs.map(a => RINGS.map((f, k) => {
    if (!k) return [ix, iy];
    const aa = a + (k < RINGS.length - 1 ? R(-0.1, 0.1) : 0), rr = Rmax * f * (k < RINGS.length - 1 ? R(0.9, 1.1) : 1);
    return [ix + Math.cos(aa) * rr, iy + Math.sin(aa) * rr];
  }));
  // crepe da disegnare: raggi (crescono dal centro) e tratti ad anello (compaiono più tardi)
  const rays = V.map(pts => {
    const len = [0];
    for (let k = 1; k < pts.length; k++) len.push(len[k - 1] + Math.hypot(pts[k][0] - pts[k - 1][0], pts[k][1] - pts[k - 1][1]));
    return { pts, len, reach: R(0.55, 1) };          // non tutti i raggi arrivano al bordo
  });
  const rings = [];
  const ringP = [0, 1, 0.9, 0.7, 0.5];
  for (let k = 1; k <= 4; k++) for (let i = 0; i < NR; i++) {
    if (Math.random() > ringP[k]) continue;
    const t0 = (k <= 2 ? 200 : 560) + k * 50 + R(0, 160);
    rings.push({ a: V[i][k], b: V[(i + 1) % NR][k], t0, dur: R(90, 170), flip: Math.random() < 0.5 });
  }
  // frammenti = celle tra due raggi e due anelli (si spaccano lungo le crepe)
  const shards = [];
  for (let i = 0; i < NR; i++) for (let k = 0; k < RINGS.length - 1; k++) {
    const j = (i + 1) % NR;
    const poly = k === 0 ? [V[i][0], V[i][1], V[j][1]] : [V[i][k], V[i][k + 1], V[j][k + 1], V[j][k]];
    // le celle grandi esterne si dividono in due pezzi
    const parts = k >= 4 ? [[poly[0], poly[1], poly[2]], [poly[0], poly[2], poly[3]]] : [poly];
    for (const p of parts) {
      const cx = p.reduce((s, q) => s + q[0], 0) / p.length, cy = p.reduce((s, q) => s + q[1], 0) / p.length;
      if (cx < -W * 0.3 || cx > W * 1.3 || cy < -H * 0.3 || cy > H * 1.3) continue;
      const dx = cx - ix, dy = cy - iy, d = Math.hypot(dx, dy) || 1, near = Math.max(0, 1 - d / Rmax);
      const sp = 70 + 380 * near * near + R(0, 50);
      shards.push({
        p, cx, cy,
        vx: (dx / d) * sp + R(-25, 25), vy: (dy / d) * sp * 0.7 - R(40, 140) * near,
        vr: R(-2.6, 2.6) * (0.4 + near), vt: R(2, 6), t0: (d / Rmax) * 200 + R(0, 50),
        tint: R(0, 0.09), life: R(1100, 1500)
      });
    }
  }

  const T_HIT2 = 560, T_BREAK = 980, T_END = T_BREAK + 1800;
  const path = p => { ctx.beginPath(); ctx.moveTo(p[0][0], p[0][1]); for (let q = 1; q < p.length; q++) ctx.lineTo(p[q][0], p[q][1]); ctx.closePath(); };
  // crepa a tre passate: alone tenue, ombra scura, filo luminoso
  const strokeCrack = draw => {
    ctx.lineJoin = 'round'; ctx.lineCap = 'round';
    ctx.strokeStyle = 'rgba(190, 225, 255, .18)'; ctx.lineWidth = 5; draw();
    ctx.save(); ctx.translate(0.8, 0.8); ctx.strokeStyle = 'rgba(0, 0, 0, .55)'; ctx.lineWidth = 2; draw(); ctx.restore();
    ctx.strokeStyle = 'rgba(240, 248, 255, .95)'; ctx.lineWidth = 1.1; draw();
  };
  const drawCracks = t => {
    // fino a dove arrivano i raggi: primo colpo fino al 35%, secondo colpo oltre
    const r1 = Rmax * 0.35 * easeOut(t / 260), r2 = Rmax * 0.65 * easeOut((t - T_HIT2) / 380);
    const reachR = Math.max(r1, r1 + r2);
    strokeCrack(() => {
      ctx.beginPath();
      for (const ray of rays) {
        const lim = Math.min(reachR, ray.len[ray.len.length - 1] * ray.reach);
        ctx.moveTo(ray.pts[0][0], ray.pts[0][1]);
        for (let k = 1; k < ray.pts.length; k++) {
          const [x0, y0] = ray.pts[k - 1], [x1, y1] = ray.pts[k];
          if (ray.len[k] <= lim) { ctx.lineTo(x1, y1); continue; }
          const f = (lim - ray.len[k - 1]) / (ray.len[k] - ray.len[k - 1]);
          if (f > 0) ctx.lineTo(x0 + (x1 - x0) * f, y0 + (y1 - y0) * f);
          break;
        }
      }
      for (const s of rings) {
        const f = easeOut((t - s.t0) / s.dur);
        if (f <= 0) continue;
        const [a, b] = s.flip ? [s.b, s.a] : [s.a, s.b];
        ctx.moveTo(a[0], a[1]); ctx.lineTo(a[0] + (b[0] - a[0]) * f, a[1] + (b[1] - a[1]) * f);
      }
      ctx.stroke();
    });
  };
  // riflessi sulle schegge del vetro incrinato
  const drawFacets = t => {
    const f = Math.min(1, Math.max(0, (t - 150) / 600));
    if (!f) return;
    for (const s of shards) {
      if (!s.tint) continue;
      path(s.p); ctx.fillStyle = `rgba(220, 240, 255, ${s.tint * f})`; ctx.fill();
    }
  };
  const drawFlash = (t, t0, size) => {
    const f = (t - t0) / 260;
    if (f < 0 || f > 1) return;
    const g = ctx.createRadialGradient(ix, iy, 0, ix, iy, size * (0.4 + f));
    g.addColorStop(0, `rgba(255, 255, 255, ${0.8 * (1 - f)})`); g.addColorStop(1, 'rgba(255, 255, 255, 0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
  };

  let broke = false, hit2 = false;
  const start = performance.now();
  const frame = now => {
    if (!box.isConnected) return;
    const t = now - start;
    ctx.clearRect(0, 0, W, H);
    // scossa: forte al primo colpo, più leggera al secondo
    const shake = t < 300 ? 6 * (1 - t / 300) : t > T_HIT2 && t < T_HIT2 + 220 ? 3.5 * (1 - (t - T_HIT2) / 220) : 0;
    box.style.transform = shake ? `translate(${R(-shake, shake).toFixed(1)}px, ${R(-shake, shake).toFixed(1)}px)` : '';
    if (!hit2 && t >= T_HIT2) { hit2 = true; play('crack'); }
    if (t < T_BREAK || (!base && t < T_BREAK + 600)) {
      drawFacets(t);
      drawCracks(t);
      drawFlash(t, 0, Math.min(W, H) * 0.35);
      drawFlash(t, T_HIT2, Math.min(W, H) * 0.25);
      if (!base && t >= T_BREAK) {            // immagine non pronta: il vetro incrinato svanisce
        const f = (t - T_BREAK) / 600;
        art.style.opacity = String(1 - f); cv.style.opacity = String(1 - f);
      }
    } else if (base) {
      if (!broke) { broke = true; art.style.visibility = 'hidden'; play('shatter'); }
      const tb = t - T_BREAK;
      for (const s of shards) {
        const u = Math.max(0, tb - s.t0) / 1000;           // secondi da quando il pezzo si stacca
        const life = Math.max(0, tb - s.t0) / s.life;
        if (life >= 1) continue;
        const x = s.vx * u, y = s.vy * u + 0.5 * 1500 * u * u;
        const rot = s.vr * u, sx = Math.cos(s.vt * u);           // il pezzo ruota anche "in profondità"
        const sc = 1 - 0.15 * Math.min(1, u * 1.5);
        ctx.save();
        ctx.globalAlpha = life < 0.6 ? 1 : 1 - (life - 0.6) / 0.4;
        ctx.translate(s.cx + x, s.cy + y); ctx.rotate(rot); ctx.scale(sx * sc, sc); ctx.translate(-s.cx, -s.cy);
        path(s.p);
        ctx.save(); ctx.clip(); ctx.drawImage(base, 0, 0, W, H); ctx.restore();
        // luce che scorre sul vetro mentre gira + bordo tagliente
        const ramp = Math.min(1, u * 5);
        const sheen = (0.03 + 0.18 * Math.abs(Math.sin(s.vt * u + s.tint * 30))) * ramp;
        ctx.fillStyle = `rgba(225, 240, 255, ${sheen.toFixed(3)})`; ctx.fill();
        ctx.lineWidth = 1 / Math.max(0.2, Math.abs(sx * sc)); ctx.strokeStyle = `rgba(255, 255, 255, ${(0.5 * ramp).toFixed(3)})`; ctx.stroke();
        ctx.restore();
      }
      if (tb < 200) {                         // le crepe si dissolvono mentre i pezzi si staccano
        ctx.globalAlpha = 1 - tb / 200; drawCracks(t); ctx.globalAlpha = 1;
      }
      drawFlash(t, T_BREAK, Math.min(W, H) * 0.45);
    }
    if (t < T_END) requestAnimationFrame(frame);
    else box.remove();
  };
  requestAnimationFrame(frame);
  setTimeout(() => box.remove(), T_END + 1500);   // sicurezza se la scheda resta in background
}
