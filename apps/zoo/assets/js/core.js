// midnox Arcade – Grundgerüst: Bild, Eingabe, Speicher, Bestenliste, Partikel
'use strict';
const W = 1920, H = 1080;
const META = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};
const cv = document.getElementById('cv'), X = cv.getContext('2d');
cv.width = W; cv.height = H;
function fit() { const s = Math.min(innerWidth / W, innerHeight / H); cv.style.width = W * s + 'px'; cv.style.height = H * s + 'px'; }
addEventListener('resize', fit); fit();

// Farben im midnox-Stil
const C = { bg: '#05060f', ink: '#f5f3ff', mute: '#a5a3d6', cyan: '#22d3ee', pink: '#ec4899', violet: '#a855f7', lime: '#a3e635', orange: '#fb923c', gold: '#facc15', blue: '#60a5fa' };
const FONT = (w, s) => w + ' ' + s + 'px "Segoe UI", Roboto, system-ui, sans-serif';

// kleine Hilfen
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
function rr(x, a, b, w, h, r) { x.beginPath(); x.moveTo(a + r, b); x.arcTo(a + w, b, a + w, b + h, r); x.arcTo(a + w, b + h, a, b + h, r); x.arcTo(a, b + h, a, b, r); x.arcTo(a, b, a + w, b, r); x.closePath(); }
function txt(s, x0, y0, o) {
  o = o || {}; X.font = FONT(o.w || 700, o.s || 32); X.textAlign = o.a || 'left'; X.textBaseline = o.b || 'alphabetic';
  if (o.glow) { X.shadowColor = o.glow; X.shadowBlur = o.gb || 18; }
  if (o.stroke) { X.lineWidth = o.lw || 6; X.strokeStyle = o.stroke; X.lineJoin = 'round'; X.strokeText(s, x0, y0); }
  X.fillStyle = o.c || C.ink; X.fillText(s, x0, y0); X.shadowBlur = 0;
}
function fmt(n) { return Math.round(n).toLocaleString('de-DE'); }
// Zufall mit Startwert (gleiche Labyrinthe für alle)
function RNG(seed) { let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }

// vorgerenderter Leuchtpunkt (schneller als shadowBlur)
const GLOW = {};
function glowSprite(col, r) {
  if (col.length === 4) col = '#' + col[1] + col[1] + col[2] + col[2] + col[3] + col[3];
  r = Math.max(1, Math.round(r)); const k = col + r; if (GLOW[k]) return GLOW[k];
  const c = document.createElement('canvas'); c.width = c.height = r * 2; const g = c.getContext('2d');
  const gr = g.createRadialGradient(r, r, 0, r, r, r); gr.addColorStop(0, col); gr.addColorStop(0.25, col + 'aa'); gr.addColorStop(1, col + '00');
  g.fillStyle = gr; g.fillRect(0, 0, r * 2, r * 2); return GLOW[k] = c;
}
function glow(col, x0, y0, r, a) { X.globalAlpha = a == null ? 1 : a; X.drawImage(glowSprite(col, r), x0 - r, y0 - r); X.globalAlpha = 1; }

// Partikel
const FX = {
  p: [], shake: 0, flash: 0, flashC: '#fff', texts: [],
  burst(x0, y0, col, n, sp, life) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.283, v = (0.3 + Math.random()) * (sp || 300); FX.p.push({ x: x0, y: y0, vx: Math.cos(a) * v, vy: Math.sin(a) * v, t: 0, life: (life || 0.7) * (0.6 + Math.random() * 0.6), c: col, r: 3 + Math.random() * 4 }); } },
  float(s, x0, y0, col, size) { FX.texts.push({ s, x: x0, y: y0, c: col || C.ink, t: 0, size: size || 34 }); },
  step(dt) {
    for (const p of FX.p) { p.t += dt; p.x += p.vx * dt; p.y += p.vy * dt; p.vx *= 0.94; p.vy *= 0.94; }
    FX.p = FX.p.filter(p => p.t < p.life); if (FX.p.length > 600) FX.p.splice(0, FX.p.length - 600);
    for (const t of FX.texts) t.t += dt; FX.texts = FX.texts.filter(t => t.t < 1.1);
    FX.shake = Math.max(0, FX.shake - dt * 30); FX.flash = Math.max(0, FX.flash - dt * 2.5);
  },
  draw() {
    X.globalCompositeOperation = 'lighter';
    for (const p of FX.p) { const a = 1 - p.t / p.life; glow(p.c, p.x, p.y, p.r * 3, a); }
    X.globalCompositeOperation = 'source-over';
    for (const t of FX.texts) { const a = 1 - t.t / 1.1; X.globalAlpha = a; txt(t.s, t.x, t.y - t.t * 70, { s: t.size, w: 900, a: 'center', c: t.c, stroke: 'rgba(0,0,0,.6)', lw: 6 }); X.globalAlpha = 1; }
  },
  clear() { FX.p = []; FX.texts = []; FX.shake = 0; FX.flash = 0; },
};

// Online-Bestenliste (gleicher Server wie midnox Netz)
const LB = {
  url: META.get('arc_lb_url', 'https://midnox.de/midnoxtv/netz/index.php'),
  hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; },
  day(id) { return 'c-ar' + id.replace(/[^a-z]/g, ''); },
  cache: {},
  async top(id) { try { const r = await fetch(LB.url + '?day=' + LB.day(id) + '&t=' + Date.now()); if (!r.ok) throw 0; const j = await r.json(); LB.cache[id] = j; return j; } catch (e) { return null; } },
  async submit(id, name, score) {
    const o = { day: LB.day(id), name, score: Math.round(score), map: 'arcade', rule: '' };
    o.sig = LB.hash(unescape(encodeURIComponent(o.day + '|' + o.name + '|' + o.score + '|' + o.map + '|midnox-netz-2026'))).toString(16);
    try { const r = await fetch(LB.url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(o) }); if (!r.ok) throw 0; return await r.json(); } catch (e) { return null; }
  },
};
const BEST = { get(id) { return META.get('arc_best', {})[id] || 0; }, set(id, v) { const b = META.get('arc_best', {}); if (v > (b[id] || 0)) { b[id] = Math.round(v); META.set('arc_best', b); return true; } return false; } };

// Szenen
const APP = {
  scene: null, t: 0,
  go(s, arg) { if (APP.scene && APP.scene.leave) APP.scene.leave(); for (const k in HELD) HELD[k] = false; APP.scene = s; FX.clear(); if (s.enter) s.enter(arg); },
};
const HELD = {};
const TV = {
  key(k, rep) { AU.init(); if (!rep) HELD[k] = true; if (APP.scene && APP.scene.key) APP.scene.key(k, !!rep); },
  up(k) { HELD[k] = false; if (APP.scene && APP.scene.keyUp) APP.scene.keyUp(k); },
};
// Tastatur (zum Testen am PC)
addEventListener('keydown', e => {
  const m = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', ' ': 'ok', Escape: 'back', Backspace: 'back', p: 'playpause', m: 'menu', f: 'ff', r: 'rew', w: 'up', s: 'down', a: 'left', d: 'right' }[e.key];
  if (m) { e.preventDefault(); TV.key(m, e.repeat); }
});
addEventListener('keyup', e => {
  const m = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', ' ': 'ok', w: 'up', s: 'down', a: 'left', d: 'right' }[e.key];
  if (m) TV.up(m);
});
window.APP_PAUSE = () => { if (APP.scene && APP.scene.pause) APP.scene.pause(true); AU.suspend(); };
window.APP_RESUME = () => { AU.resume(); };

let last = performance.now();
function frame(now) {
  requestAnimationFrame(frame);
  try { frameInner(now); } catch (e) { X.restore && X.restore(); if (!frame.err) { frame.err = 1; console.error(e); } }
}
function frameInner(now) {
  const dt = Math.min(0.05, (now - last) / 1000); last = now; APP.t += dt;
  if (APP.scene) { if (APP.scene.update) APP.scene.update(dt); FX.step(dt); X.save(); if (FX.shake > 0) X.translate((Math.random() - 0.5) * FX.shake, (Math.random() - 0.5) * FX.shake); APP.scene.draw(); X.restore(); if (FX.flash > 0) { X.globalAlpha = FX.flash * 0.5; X.fillStyle = FX.flashC; X.fillRect(0, 0, W, H); X.globalAlpha = 1; } }
}

// gemeinsamer Hintergrund: dunkles Raster mit leichtem Schimmer
function drawBackdrop(tint) {
  X.fillStyle = C.bg; X.fillRect(0, 0, W, H);
  const g = X.createRadialGradient(W / 2, H * 0.45, 100, W / 2, H / 2, 1100); g.addColorStop(0, (tint || '#2a0b4a') + 'cc'); g.addColorStop(1, '#05060f00'); X.fillStyle = g; X.fillRect(0, 0, W, H);
}
function drawScan() {
  X.fillStyle = 'rgba(0,0,0,0.13)'; for (let y = (APP.t * 40) % 4; y < H; y += 4) X.fillRect(0, y, W, 1.5);
  const v = X.createRadialGradient(W / 2, H / 2, H * 0.45, W / 2, H / 2, H * 0.95); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.55)'); X.fillStyle = v; X.fillRect(0, 0, W, H);
}
// Pausen-/Auswahlmenü auf dem Spielfeld
function drawMenuBox(title, items, sel, sub) {
  X.fillStyle = 'rgba(5,6,15,0.78)'; X.fillRect(0, 0, W, H);
  const w = 760, h = 150 + items.length * 86 + (sub ? 40 : 0), x0 = (W - w) / 2, y0 = (H - h) / 2;
  rr(X, x0, y0, w, h, 28); X.fillStyle = '#120f2e'; X.fill(); X.lineWidth = 3; X.strokeStyle = C.violet; X.shadowColor = C.violet; X.shadowBlur = 30; X.stroke(); X.shadowBlur = 0;
  txt(title, W / 2, y0 + 78, { s: 52, w: 900, a: 'center', c: C.ink });
  if (sub) txt(sub, W / 2, y0 + 120, { s: 26, a: 'center', c: C.mute, w: 500 });
  items.forEach((it, i) => {
    const yy = y0 + 120 + (sub ? 40 : 0) + i * 86, on = i === sel;
    rr(X, x0 + 50, yy, w - 100, 70, 18);
    if (on) { const g = X.createLinearGradient(x0, 0, x0 + w, 0); g.addColorStop(0, '#7c3aed'); g.addColorStop(1, '#db2777'); X.fillStyle = g; X.fill(); }
    else { X.fillStyle = '#1c1845'; X.fill(); }
    txt(it, W / 2, yy + 47, { s: 32, w: on ? 800 : 600, a: 'center', c: on ? '#fff' : '#c9c6f5' });
  });
}

// gemeinsame Pause für alle Spiele: true, wenn die Taste verbraucht wurde
function pauseKey(G, k, restartArg) {
  if (G.paused) {
    if (k === 'up' || k === 'down') { G.psel = (G.psel + (k === 'up' ? 2 : 1)) % 3; AU.fx('move'); }
    else if (k === 'ok') { AU.fx('ok'); if (G.psel === 0) G.paused = false; else if (G.psel === 1) APP.go(G, restartArg); else APP.go(HUB); }
    else if (k === 'back' || k === 'playpause' || k === 'menu') G.paused = false;
    return true;
  }
  if (k === 'back' || k === 'playpause' || k === 'menu') { G.paused = true; G.psel = 0; for (const h in HELD) HELD[h] = false; AU.fx('back'); return true; }
  return false;
}
function pauseDraw(G) { if (G.paused) drawMenuBox('PAUSE', ['▶ Weiter', '↻ Neu starten', '⌂ Zum Menü'], G.psel); }
// Seitenleiste mit Werten
function statBlock(x0, y0, label, val, col, size) { txt(label, x0, y0, { s: 22, w: 700, c: C.mute }); txt(val, x0, y0 + (size || 48) + 2, { s: size || 48, w: 900, c: col || '#fff' }); }
function gameTitle(name, col, x0, y0, align) { txt(name, x0, y0, { s: 44, w: 900, c: '#fff', glow: col, a: align || 'left' }); }
