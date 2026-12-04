// midnox Pfote – dein Haustier auf dem Fernseher
'use strict';
function mixHex(a, b, t) { const h = x => [1, 3, 5].map(i => parseInt(x.slice(i, i + 2), 16)); const A = h(a), B = h(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
const SPECIES = {
  hund: { n: 'Hund', c: '#d4a373', c2: '#8d5a2b', belly: '#fde8c8', ic: '🐶' },
  katze: { n: 'Katze', c: '#f4a261', c2: '#c2410c', belly: '#ffedd5', ic: '🐱' },
  ente: { n: 'Ente', c: '#fde047', c2: '#ca8a04', belly: '#fef9c3', ic: '🐥' },
  fuchs: { n: 'Fuchs', c: '#f97316', c2: '#7c2d12', belly: '#fff7ed', ic: '🦊' },
  hase: { n: 'Hase', c: '#e5e7eb', c2: '#9ca3af', belly: '#ffffff', ic: '🐰' },
};
const FOOD = [{ k: 'napf', n: 'Futternapf', ic: '🥣', p: 5, hu: 35, fu: 2 }, { k: 'obst', n: 'Obst', ic: '🍎', p: 6, hu: 20, fu: 4, he: 6 }, { k: 'leckerli', n: 'Leckerli', ic: '🦴', p: 8, hu: 12, fu: 14, lo: 4 }, { k: 'kuchen', n: 'Kuchen', ic: '🍰', p: 15, hu: 25, fu: 22, he: -6 }, { k: 'medizin', n: 'Medizin', ic: '💊', p: 20, he: 50, fu: -8 }];
const SHOP = [
  { k: 'mütze', t: 'hat', n: 'Bommelmütze', ic: '🧶', p: 40 }, { k: 'krone', t: 'hat', n: 'Krone', ic: '👑', p: 120 }, { k: 'schleife', t: 'hat', n: 'Schleife', ic: '🎀', p: 35 }, { k: 'brille', t: 'hat', n: 'Sonnenbrille', ic: '🕶️', p: 60 }, { k: 'party', t: 'hat', n: 'Partyhut', ic: '🥳', p: 50 }, { k: 'kopfhörer', t: 'hat', n: 'midnox-Kopfhörer', ic: '🎧', p: 90 },
  { k: 'neon', t: 'wall', n: 'Neonzimmer', ic: '🌆', p: 0 }, { k: 'wald', t: 'wall', n: 'Waldhütte', ic: '🌲', p: 80 }, { k: 'strand', t: 'wall', n: 'Strand', ic: '🏖️', p: 100 }, { k: 'weltall', t: 'wall', n: 'Weltall', ic: '🚀', p: 150 },
  { k: 'bett', t: 'bed', n: 'Kuschelbett (schneller ausgeruht)', ic: '🛏️', p: 70 },
];
const TRICKS = ['Sitz', 'Pfote', 'Rolle', 'Tanzen', 'Männchen'];
const P = {
  s: null,
  load() {
    let s = META.get('pf_state', null);
    if (s) { P.s = s; P.catchUp(); } else P.s = null;
  },
  save() { if (P.s) { P.s.last = Date.now(); META.set('pf_state', P.s); } },
  create(sp, name) {
    P.s = { sp, name, born: Date.now(), last: Date.now(), hu: 80, fu: 80, en: 90, cl: 90, he: 100, lo: 50, coins: 50, xp: 0, own: { neon: 1 }, hat: null, wall: 'neon', sleep: false, poop: [], tricks: {}, food: { napf: 3, leckerli: 2 }, daily: 0 };
    P.save();
  },
  // vergangene Zeit nachrechnen (das Tier stirbt nie, wird aber hungrig, traurig oder krank)
  catchUp() {
    const s = P.s, h = Math.min(48, (Date.now() - s.last) / 3600000); if (h <= 0) return;
    P.tick(h * 0.6); s.last = Date.now(); // offline etwas langsamer, damit niemand nach einer Nacht ein krankes Tier vorfindet
  },
  tick(h) {
    const s = P.s, bed = s.own.bett ? 1.5 : 1;
    s.hu = clamp(s.hu - 7 * h, 2, 100); s.fu = clamp(s.fu - (s.sleep ? 3 : 9) * h, 2, 100); s.cl = clamp(s.cl - 4 * h - s.poop.length * 2 * h, 2, 100); s.lo = clamp(s.lo - 2 * h, 0, 100);
    s.en = clamp(s.en + (s.sleep ? 30 * bed : -6) * h, 2, 100);
    if (s.sleep && s.en >= 100) s.sleep = false;
    const bad = (s.hu < 20) + (s.cl < 20) + (s.en < 10); s.he = clamp(s.he - bad * 3 * h + (bad ? 0 : 2 * h), 5, 100);
    s.poopT = (s.poopT || 0) + h; while (s.poopT > 3) { s.poopT -= 3; if (s.poop.length < 4) s.poop.push(0.25 + Math.random() * 0.5); }
  },
  age() { return (Date.now() - P.s.born) / 86400000; },
  stage() { const a = P.age(); return a < 1 ? 'Baby' : a < 3 ? 'Kind' : 'Erwachsen'; },
  level() { return 1 + Math.floor(Math.sqrt(P.s.xp / 20)); },
  mood() { const s = P.s; if (s.sleep) return 'sleep'; if (s.he < 35) return 'sick'; if (s.hu < 25) return 'hungry'; if (s.en < 20) return 'tired'; if (s.cl < 25) return 'dirty'; if (s.fu < 25) return 'sad'; return 'happy'; },
  add(k, v) { P.s[k] = clamp(P.s[k] + v, 0, 100); },
  xp(n) { const lv = P.level(); P.s.xp += n; if (P.level() > lv) { AU.fx('level'); FX.float('LEVEL ' + P.level() + '!', W / 2, 300, C.gold, 64); P.s.coins += 20; if (window.MIDNOX_SCORE) window.MIDNOX_SCORE('level', P.s.xp, 'Erfahrung deines Tiers'); } },
};

// ---------------------------------------------------------------- Stimmen der Tiere
function voice(sp, happy) {
  const c = AU.ctx; if (!c || !AU.on) return; const t = c.currentTime + 0.01;
  if (sp === 'hund') { AU.osc('sawtooth', 300, t, 0.14, 0.09, AU.sfx, { slide: 180, lp: 1400, q: 3 }); if (happy) AU.osc('sawtooth', 340, t + 0.18, 0.12, 0.08, AU.sfx, { slide: 200, lp: 1400, q: 3 }); }
  else if (sp === 'katze') { AU.osc('triangle', 600, t, 0.5, 0.08, AU.sfx, { slide: happy ? 900 : 420, lp: 2200 }); }
  else if (sp === 'ente') AU.fx('quack');
  else if (sp === 'fuchs') { AU.osc('square', 800, t, 0.18, 0.05, AU.sfx, { slide: 500, lp: 2500 }); AU.osc('square', 760, t + 0.22, 0.14, 0.05, AU.sfx, { slide: 450, lp: 2500 }); }
  else { [0, 0.1, 0.2].forEach(d => AU.osc('triangle', 1200, t + d, 0.06, 0.05, AU.sfx, { slide: 900 })); }
}

// ---------------------------------------------------------------- Tier zeichnen
function drawPet(x0, y0, sc, o) {
  const s = P.s, sp = SPECIES[s.sp], t = APP.t, mood = o.mood, look = o.look || 0;
  const breathe = 1 + Math.sin(t * (mood === 'sleep' ? 1.5 : 3)) * 0.02, bob = o.jump ? -Math.abs(Math.sin(t * 10)) * 30 : 0;
  X.save(); X.translate(x0, y0 + bob); X.scale(sc * (o.flip ? -1 : 1), sc * breathe);
  X.fillStyle = 'rgba(0,0,0,.3)'; X.beginPath(); X.ellipse(0, 10, 110, 20, 0, 0, 7); X.fill();
  const sick = mood === 'sick', body = sick ? mixHex(sp.c, '#86efac', 0.35) : sp.c;
  const wag = Math.sin(t * (mood === 'happy' || o.pet ? 14 : 3)) * (mood === 'sleep' ? 0.05 : 0.4);
  // Schwanz
  X.save(); X.translate(-75, -60); X.rotate(-0.6 + wag);
  if (s.sp === 'fuchs') { X.fillStyle = body; X.beginPath(); X.ellipse(-40, -10, 55, 26, 0.3, 0, 7); X.fill(); X.fillStyle = '#fff'; X.beginPath(); X.ellipse(-80, -22, 18, 14, 0.3, 0, 7); X.fill(); }
  else if (s.sp === 'hase') { X.fillStyle = '#fff'; X.beginPath(); X.arc(-12, 0, 20, 0, 7); X.fill(); }
  else if (s.sp === 'ente') { X.fillStyle = body; X.beginPath(); X.moveTo(0, 0); X.lineTo(-40, -30); X.lineTo(-20, 10); X.fill(); }
  else { X.strokeStyle = body; X.lineWidth = 16; X.lineCap = 'round'; X.beginPath(); X.moveTo(0, 0); X.quadraticCurveTo(-40, -10, -50, -60); X.stroke(); }
  X.restore();
  // Körper
  X.fillStyle = body; X.beginPath(); X.ellipse(0, -65, 90, 70, 0, 0, 7); X.fill();
  X.fillStyle = sp.belly; X.beginPath(); X.ellipse(10, -50, 50, 45, 0, 0, 7); X.fill();
  // Füße
  X.fillStyle = s.sp === 'ente' ? '#fb923c' : sp.c2; for (const fx of [-45, 45]) { X.beginPath(); X.ellipse(fx, 0, 26, 14, 0, 0, 7); X.fill(); }
  // Kopf
  const hx = 20 + look * 10, hy = -160 + (mood === 'sleep' ? 25 : 0) + (mood === 'sad' || mood === 'tired' ? 10 : 0);
  X.save(); X.translate(hx, hy); X.rotate(o.tilt || (mood === 'sleep' ? 0.25 : Math.sin(t * 0.7) * 0.06));
  // Ohren
  X.fillStyle = body;
  if (s.sp === 'katze' || s.sp === 'fuchs') { for (const e of [-1, 1]) { X.beginPath(); X.moveTo(e * 30, -55); X.lineTo(e * 72, -105); X.lineTo(e * 75, -30); X.fill(); X.fillStyle = s.sp === 'fuchs' ? '#1c1917' : '#fda4af'; X.beginPath(); X.moveTo(e * 50, -60); X.lineTo(e * 70, -95); X.lineTo(e * 70, -50); X.fill(); X.fillStyle = body; } }
  else if (s.sp === 'hase') { for (const e of [-1, 1]) { X.save(); X.translate(e * 30, -70); X.rotate(e * (0.15 + Math.sin(t * 2 + e) * 0.08) + (mood === 'sad' ? e * 0.8 : 0)); X.fillStyle = body; X.beginPath(); X.ellipse(0, -55, 22, 70, 0, 0, 7); X.fill(); X.fillStyle = '#fda4af'; X.beginPath(); X.ellipse(0, -55, 11, 52, 0, 0, 7); X.fill(); X.restore(); } }
  X.fillStyle = body; X.beginPath(); X.arc(0, 0, 80, 0, 7); X.fill();
  if (s.sp === 'hund') { for (const e of [-1, 1]) { X.save(); X.translate(e * 84, -40); X.rotate(e * (0.15 + Math.sin(t * 3) * 0.06 + (mood === 'sad' ? 0.2 : 0))); X.fillStyle = sp.c2; X.beginPath(); X.ellipse(0, 40, 22, 54, 0, 0, 7); X.fill(); X.restore(); } }
  if (s.sp === 'fuchs') { X.fillStyle = '#fff7ed'; X.beginPath(); X.moveTo(-70, 10); X.quadraticCurveTo(0, 90, 70, 10); X.quadraticCurveTo(0, 40, -70, 10); X.fill(); }
  // Augen
  const blink = Math.sin(t * 0.9) > 0.985 || mood === 'sleep';
  for (const e of [-1, 1]) { const ex = e * 30 + look * 6, ey = -8;
    if (blink || o.pet || o.joy) { X.strokeStyle = '#1e1b4b'; X.lineWidth = 6; X.lineCap = 'round'; X.beginPath(); if (o.pet || o.joy) X.arc(ex, ey + 6, 12, Math.PI * 1.15, Math.PI * 1.85); else X.arc(ex, ey, 12, Math.PI * 0.15, Math.PI * 0.85); X.stroke(); }
    else { X.fillStyle = '#1e1b4b'; X.beginPath(); X.ellipse(ex, ey, 14, mood === 'tired' ? 8 : 18, 0, 0, 7); X.fill(); X.fillStyle = '#fff'; X.beginPath(); X.arc(ex + 5, ey - 7, 6, 0, 7); X.fill(); if (mood === 'sad' && e === 1) { X.fillStyle = '#60a5fa'; X.beginPath(); X.ellipse(ex + 4, ey + 26 + (t * 20 % 20), 5, 8, 0, 0, 7); X.fill(); } } }
  // Bäckchen
  X.fillStyle = 'rgba(244,114,182,.45)'; X.beginPath(); X.ellipse(-50, 22, 14, 9, 0, 0, 7); X.ellipse(50, 22, 14, 9, 0, 0, 7); X.fill();
  // Schnauze
  if (s.sp === 'ente') { X.fillStyle = '#fb923c'; X.beginPath(); X.ellipse(0, 26, 32, 14, 0, 0, 7); X.fill(); X.strokeStyle = '#c2410c'; X.lineWidth = 2; X.beginPath(); X.moveTo(-28, 26); X.lineTo(28, 26); X.stroke(); }
  else { X.fillStyle = '#1e1b4b'; X.beginPath(); X.ellipse(0, 16, 10, 7, 0, 0, 7); X.fill(); X.strokeStyle = '#1e1b4b'; X.lineWidth = 4; X.lineCap = 'round'; X.beginPath(); if (mood === 'happy' || o.pet || o.joy || o.eat) { X.arc(-10, 24, 10, 0.2, Math.PI - 0.2); X.moveTo(20, 24); X.arc(10, 24, 10, 0.2, Math.PI - 0.2); } else if (mood === 'sad' || mood === 'sick') { X.arc(0, 44, 14, Math.PI * 1.2, Math.PI * 1.8); } else { X.moveTo(-10, 30); X.lineTo(10, 30); } X.stroke();
    if (o.eat && Math.sin(t * 16) > 0) { X.fillStyle = '#f43f5e'; X.beginPath(); X.ellipse(0, 36, 10, 8, 0, 0, 7); X.fill(); }
    if (s.sp === 'katze') { X.strokeStyle = 'rgba(30,27,75,.6)'; X.lineWidth = 2; for (const e of [-1, 1]) for (const k of [-6, 4]) { X.beginPath(); X.moveTo(e * 30, 20 + k); X.lineTo(e * 75, 14 + k * 1.6); X.stroke(); } } }
  // Hut
  const hat = s.hat; if (hat) { const H = SHOP.find(i => i.k === hat); if (H) txt(H.ic, 0, hat === 'brille' ? 4 : -78, { s: hat === 'brille' ? 80 : 90, a: 'center' }); }
  X.restore();
  if (sick) txt('🌡️', 110, -230, { s: 50, a: 'center' });
  X.restore();
}

// ---------------------------------------------------------------- Räume
function drawRoom(wall, noWin) {
  const t = APP.t, hr = new Date().getHours() + new Date().getMinutes() / 60, night = hr < 6.5 || hr > 20.5 || (P.s && P.s.sleep);
  if (wall === 'weltall') { X.fillStyle = '#05060f'; X.fillRect(0, 0, W, H); const r = RNG(5); for (let i = 0; i < 200; i++) { X.fillStyle = 'rgba(255,255,255,' + r() + ')'; X.fillRect(r() * W, r() * H, 2, 2); } glow('#7c3aed', 1500, 260, 400, 0.4); X.fillStyle = '#a855f7'; X.beginPath(); X.arc(1500, 260, 110, 0, 7); X.fill(); X.fillStyle = '#1e1b4b'; X.fillRect(0, 820, W, H - 820); }
  else if (wall === 'strand') { const g = X.createLinearGradient(0, 0, 0, 700); g.addColorStop(0, night ? '#0b1033' : '#38bdf8'); g.addColorStop(1, night ? '#312e81' : '#fde68a'); X.fillStyle = g; X.fillRect(0, 0, W, 700); X.fillStyle = night ? '#1e3a8a' : '#0ea5e9'; X.fillRect(0, 560, W, 160); X.fillStyle = 'rgba(255,255,255,.5)'; for (let i = 0; i < 8; i++) X.fillRect((i * 260 + t * 30) % W, 600 + (i % 3) * 30, 90, 4); X.fillStyle = night ? '#a16207' : '#fcd34d'; X.fillRect(0, 700, W, H - 700); glow(night ? '#e0e7ff' : '#fde047', 1600, 160, 140, 0.9); }
  else if (wall === 'wald') { X.fillStyle = night ? '#1c1917' : '#78350f'; X.fillRect(0, 0, W, H); X.fillStyle = night ? '#292524' : '#92400e'; for (let x = 0; x < W; x += 90) X.fillRect(x, 0, 80, 820); X.fillStyle = night ? '#44403c' : '#a16207'; X.fillRect(0, 820, W, H - 820); }
  else { const g = X.createLinearGradient(0, 0, 0, 820); g.addColorStop(0, '#1e1145'); g.addColorStop(1, '#3b1d6e'); X.fillStyle = g; X.fillRect(0, 0, W, 820); X.strokeStyle = 'rgba(236,72,153,.25)'; X.lineWidth = 3; X.strokeRect(80, 80, W - 160, 700); const fg = X.createLinearGradient(0, 820, 0, H); fg.addColorStop(0, '#2e1065'); fg.addColorStop(1, '#0b0520'); X.fillStyle = fg; X.fillRect(0, 820, W, H - 820); X.strokeStyle = 'rgba(217,70,239,.3)'; X.beginPath(); for (let i = -10; i <= 10; i++) { X.moveTo(W / 2 + i * 60, 820); X.lineTo(W / 2 + i * 220, H); } X.stroke(); }
  if (wall !== 'strand' && wall !== 'weltall' && !noWin) { // Fenster mit echter Tageszeit
    const wx = 1360, wy = 170, ww = 360, wh = 280; const g = X.createLinearGradient(0, wy, 0, wy + wh); if (night) { g.addColorStop(0, '#020617'); g.addColorStop(1, '#1e1b4b'); } else if (hr < 9 || hr > 18) { g.addColorStop(0, '#f472b6'); g.addColorStop(1, '#fb923c'); } else { g.addColorStop(0, '#38bdf8'); g.addColorStop(1, '#bae6fd'); }
    X.fillStyle = g; X.fillRect(wx, wy, ww, wh); if (night) { glow('#e0e7ff', wx + 260, wy + 80, 50, 0.8); X.fillStyle = '#e0e7ff'; X.beginPath(); X.arc(wx + 260, wy + 80, 26, 0, 7); X.fill(); } else glow('#fde047', wx + 90, wy + 90, 70, 0.9);
    X.strokeStyle = '#f5f3ff'; X.lineWidth = 10; X.strokeRect(wx, wy, ww, wh); X.beginPath(); X.moveTo(wx + ww / 2, wy); X.lineTo(wx + ww / 2, wy + wh); X.moveTo(wx, wy + wh / 2); X.lineTo(wx + ww, wy + wh / 2); X.stroke();
  }
  if (P.s && P.s.own.bett) { rr(X, 160, 760, 300, 90, 30); X.fillStyle = '#db2777'; X.fill(); rr(X, 180, 730, 120, 50, 20); X.fillStyle = '#fbcfe8'; X.fill(); }
  if (night && !(P.s && P.s.sleep)) { X.fillStyle = 'rgba(5,6,30,.35)'; X.fillRect(0, 0, W, H); }
  if (P.s && P.s.sleep) { X.fillStyle = 'rgba(2,6,23,.6)'; X.fillRect(0, 0, W, H); }
}

// ---------------------------------------------------------------- Hauptszene
const ACTIONS = [['füttern', '🍖', 'Füttern'], ['spielen', '🎾', 'Spielen'], ['streicheln', '🤲', 'Streicheln'], ['waschen', '🛁', 'Waschen'], ['putzen', '🧹', 'Aufräumen'], ['schlafen', '🌙', 'Schlafen'], ['tricks', '🎓', 'Tricks'], ['shop', '🛍️', 'Laden']];
const HOME = {
  sel: 0, menu: null, act: null, actT: 0, x: W / 2, tx: W / 2, look: 0, flip: false, idleT: 3, bubble: null, bubT: 0, saveT: 0, hearts: [],
  enter() { AU.play(P.s.sleep ? null : 'calm'); HOME.menu = null; const today = new Date().toDateString(); if (P.s.daily !== today) { P.s.daily = today; P.s.coins += 25; setTimeout(() => FX.float('Täglicher Bonus: +25 🪙', W / 2, 260, C.gold, 48), 600); P.save(); } },
  say(txt2, d) { HOME.bubble = txt2; HOME.bubT = d || 2.5; },
  key(k) {
    const G = HOME;
    if (G.menu) return G.menuKey(k);
    if (G.act && G.act.lock) return;
    if (k === 'left') { G.sel = (G.sel + ACTIONS.length - 1) % ACTIONS.length; AU.fx('move'); }
    else if (k === 'right') { G.sel = (G.sel + 1) % ACTIONS.length; AU.fx('move'); }
    else if (k === 'ok') { AU.fx('ok'); G.doAct(ACTIONS[G.sel][0]); }
    else if (k === 'back' || k === 'menu') { G.menu = { title: 'midnox Pfote', items: [['Weiter', () => { G.menu = null; }], ['Ton: ' + (AU.on ? 'an' : 'aus'), () => AU.setSfx(!AU.on)], ['Musik: ' + (AU.musicOn ? 'an' : 'aus'), () => AU.setMusic(!AU.musicOn)], ['Neues Tier (altes geht ins Tierheim)', () => { G.menu = { title: 'Wirklich?', sub: P.s.name + ' zieht dann ins Tierheim um.', items: [['Nein, behalten', () => { G.menu = null; }], ['Ja, neues Tier', () => { META.set('pf_state', null); P.s = null; APP.go(ADOPT); }]], sel: 0 }; }], ['App beenden', () => { P.save(); try { Android.exit(); } catch (e) {} }]], sel: 0 }; AU.fx('back'); }
  },
  menuKey(k) {
    const m = HOME.menu;
    if (k === 'up') { m.sel = (m.sel + m.items.length - 1) % m.items.length; AU.fx('move'); } else if (k === 'down') { m.sel = (m.sel + 1) % m.items.length; AU.fx('move'); }
    else if (k === 'ok') { const it = m.items[m.sel]; if (it[2] === false) { AU.fx('miss'); return; } AU.fx('ok'); it[1](); if (HOME.menu === m && m.keep !== true) HOME.menu = null; if (HOME.menu === m && m.refresh) m.refresh(); }
    else if (k === 'back') { HOME.menu = null; AU.fx('back'); }
  },
  doAct(a) {
    const G = HOME, s = P.s;
    if (s.sleep && a !== 'schlafen') { G.say('Pssst … ' + s.name + ' schläft. 💤'); return; }
    if (a === 'füttern') {
      const items = FOOD.map(f => [f.ic + ' ' + f.n + ((s.food[f.k] || 0) ? '  (' + s.food[f.k] + ' im Vorrat)' : '  · ' + f.p + ' 🪙'), () => G.feed(f), (s.food[f.k] || 0) > 0 || s.coins >= f.p]);
      G.menu = { title: '🍖 Füttern', sub: 'Hunger ' + Math.round(s.hu) + ' %', items: items.concat([['Zurück', () => {}]]), sel: 0 };
    }
    else if (a === 'spielen') { if (s.en < 15) { G.say(s.name + ' ist zu müde zum Spielen.'); return; } G.menu = { title: '🎾 Spielen', sub: 'Minispiele bringen Münzen und gute Laune', items: [['🦴 Leckerli-Regen', () => APP.go(CATCH)], ['🎾 Ball werfen', () => APP.go(FETCH)], ['Zurück', () => {}]], sel: 0 }; }
    else if (a === 'streicheln') { G.act = { k: 'pet', t: 3, lock: true }; voice(s.sp, true); P.add('lo', 8); P.add('fu', 6); P.xp(2); }
    else if (a === 'waschen') { G.act = { k: 'wash', t: 3, lock: true }; AU.fx('splash'); P.add('cl', 45); P.add('fu', s.sp === 'ente' ? 10 : -4); P.xp(2); }
    else if (a === 'putzen') { if (!s.poop.length) { G.say('Alles sauber! ✨'); return; } s.poop.forEach(px => FX.burst(px * W, 900, '#a16207', 10, 200)); s.poop = []; P.add('cl', 15); AU.fx('item'); P.xp(1); G.say('Danke! 🧹'); }
    else if (a === 'schlafen') { s.sleep = !s.sleep; AU.play(s.sleep ? null : 'calm'); G.say(s.sleep ? 'Gute Nacht, ' + s.name + '! 🌙' : 'Guten Morgen! ☀️'); if (!s.sleep) voice(s.sp, true); }
    else if (a === 'tricks') G.trickMenu();
    else if (a === 'shop') G.shopMenu();
    P.save();
  },
  feed(f) {
    const G = HOME, s = P.s;
    if (f.k !== 'medizin' && s.hu > 95) { G.say(s.name + ' ist pappsatt!'); return; }
    if ((s.food[f.k] || 0) > 0) s.food[f.k]--; else { s.coins -= f.p; }
    G.act = { k: 'eat', t: 2.5, lock: true, ic: f.ic }; P.add('hu', f.hu || 0); P.add('fu', f.fu || 0); P.add('he', f.he || 0); P.add('lo', f.lo || 0); P.xp(1); AU.fx('eat', 3); P.save();
  },
  trickMenu() {
    const G = HOME, s = P.s;
    const items = TRICKS.map((tr, i) => { const lv = s.tricks[tr] || 0, need = i === 0 || (s.tricks[TRICKS[i - 1]] || 0) >= 3; return [(lv >= 3 ? '⭐ ' : '') + tr + (need ? '  ·  ' + (lv >= 3 ? 'vorführen' : 'üben (' + lv + '/3)') : '  ·  🔒'), () => { if (lv >= 3) { G.act = { k: 'trick', t: 2.6, lock: true, name: tr }; voice(s.sp, true); P.add('lo', 6); P.add('fu', 5); P.xp(3); s.coins += 2; } else APP.go(TRAIN, tr); }, need]; });
    G.menu = { title: '🎓 Tricks', sub: 'Üben: die gezeigte Pfeilfolge nachdrücken', items: items.concat([['Zurück', () => {}]]), sel: 0 };
  },
  shopMenu() {
    const G = HOME, s = P.s;
    const items = SHOP.map(it => { const own = s.own[it.k], on = (it.t === 'hat' && s.hat === it.k) || (it.t === 'wall' && s.wall === it.k); return [it.ic + ' ' + it.n + (own ? (it.t === 'bed' ? '  ✔' : on ? '  ✔ an' : '  · anziehen') : '  · ' + it.p + ' 🪙'), () => {
      if (!own) { if (s.coins < it.p) return; s.coins -= it.p; s.own[it.k] = 1; AU.fx('item'); FX.float('Gekauft: ' + it.n, W / 2, 300, C.gold, 44); }
      if (it.t === 'hat') s.hat = s.hat === it.k ? null : it.k; if (it.t === 'wall') s.wall = it.k; P.save(); }, own || s.coins >= it.p]; });
    G.menu = { title: '🛍️ Laden', sub: 'Du hast ' + s.coins + ' 🪙', items: items.concat([['Zurück', () => {}]]), sel: 0 };
  },
  update(dt) {
    const G = HOME, s = P.s; P.tick(dt / 3600 * 6); // im Spiel läuft die Zeit sechsmal schneller
    G.saveT += dt; if (G.saveT > 10) { G.saveT = 0; P.save(); }
    G.bubT = Math.max(0, G.bubT - dt); if (!G.bubT) G.bubble = null;
    if (G.act) { G.act.t -= dt; if (G.act.k === 'pet' && Math.random() < 0.2) G.hearts.push({ x: G.x + (Math.random() - 0.5) * 140, y: 640, t: 0 }); if (G.act.k === 'wash' && Math.random() < 0.5) FX.p.push({ x: G.x + (Math.random() - 0.5) * 220, y: 720 + (Math.random() - 0.5) * 160, vx: 0, vy: -60, t: 0, life: 1, c: '#bae6fd', r: 8 }); if (G.act.t <= 0) G.act = null; }
    for (const h of G.hearts) h.t += dt; G.hearts = G.hearts.filter(h => h.t < 1.5);
    // herumlaufen
    if (!s.sleep && !G.act) { G.idleT -= dt; if (G.idleT <= 0) { G.idleT = 3 + Math.random() * 5; G.tx = 560 + Math.random() * 800; const m = P.mood(); if (Math.random() < 0.5) { const need = { hungry: 'Ich hab Hunger! 🍖', tired: 'Ich bin sooo müde … 😴', dirty: 'Ich muss mal in die Wanne! 🛁', sad: 'Spielst du mit mir? 🎾', sick: 'Mir geht es nicht gut … 💊' }[m]; if (need) G.say(need, 3); else if (Math.random() < 0.3) { G.say(['Hallo! 💜', '♪ ♫', 'Ich hab dich lieb!', '😊'][Math.floor(Math.random() * 4)], 2); voice(s.sp, true); } } } }
    const sp = s.sleep || G.act ? 0 : 140; if (Math.abs(G.tx - G.x) > 4) { G.flip = G.tx < G.x; G.x += Math.sign(G.tx - G.x) * Math.min(sp * dt, Math.abs(G.tx - G.x)); }
  },
  draw() {
    const G = HOME, s = P.s, sc = { Baby: 0.75, Kind: 0.9, Erwachsen: 1.05 }[P.stage()];
    drawRoom(s.wall);
    for (const px of s.poop) txt('💩', px * W, 930, { s: 60, a: 'center' });
    const mood = P.mood(), moving = Math.abs(G.tx - G.x) > 4 && !s.sleep && !G.act;
    drawPet(G.x, 900, sc, { mood, pet: G.act && G.act.k === 'pet', eat: G.act && G.act.k === 'eat', joy: G.act && (G.act.k === 'trick' || G.act.k === 'wash'), flip: G.flip, jump: !!(G.act && G.act.k === 'trick'), tilt: G.act && G.act.k === 'trick' ? Math.sin(APP.t * 8) * 0.4 : 0 });
    if (G.act && G.act.k === 'eat') { txt('🥣', G.x + (G.flip ? -150 : 150), 920, { s: 70, a: 'center' }); txt(G.act.ic, G.x + (G.flip ? -150 : 150), 870, { s: 50, a: 'center' }); }
    if (G.act && G.act.k === 'trick') txt('„' + G.act.name + '!“', G.x, 560, { s: 54, w: 900, a: 'center', c: '#fff', glow: C.pink });
    if (s.sleep) for (let i = 0; i < 3; i++) txt('Z', G.x + 120 + i * 40, 650 - i * 50 - (APP.t * 20 % 30), { s: 40 + i * 14, w: 900, c: 'rgba(224,231,255,' + (0.4 + 0.2 * i) + ')' });
    for (const h of G.hearts) { X.globalAlpha = 1 - h.t / 1.5; txt('💗', h.x, h.y - h.t * 120, { s: 46, a: 'center' }); X.globalAlpha = 1; }
    if (G.bubble) { X.font = FONT(700, 32); const w = X.measureText(G.bubble).width + 60, bx = clamp(G.x - w / 2, 20, W - w - 20), by = 470; rr(X, bx, by, w, 76, 38); X.fillStyle = '#fff'; X.fill(); X.beginPath(); X.moveTo(G.x - 14, by + 74); X.lineTo(G.x, by + 104); X.lineTo(G.x + 14, by + 74); X.fill(); txt(G.bubble, bx + w / 2, by + 50, { s: 32, w: 700, a: 'center', c: '#1e1b4b' }); }
    FX.draw();
    // Kopfzeile
    rr(X, 30, 24, W - 60, 110, 28); X.fillStyle = 'rgba(14,10,36,.82)'; X.fill();
    txt(SPECIES[s.sp].ic + ' ' + s.name, 70, 96, { s: 48, w: 900, c: '#fff' });
    txt(P.stage() + ' · ' + Math.floor(P.age() * 10) / 10 + ' Tage · Level ' + P.level(), (X.font = FONT(900, 48), 70 + Math.min(520, X.measureText(SPECIES[s.sp].ic + ' ' + s.name).width + 40)), 94, { s: 28, w: 700, c: '#e9d5ff' });
    txt(s.coins + ' 🪙', W - 70, 96, { s: 44, w: 900, a: 'right', c: C.gold });
    // Werte
    const bars = [['🍖', 'Hunger', s.hu, '#fb923c'], ['🎾', 'Laune', s.fu, '#ec4899'], ['⚡', 'Energie', s.en, '#facc15'], ['🛁', 'Sauber', s.cl, '#22d3ee'], ['❤️', 'Gesund', s.he, '#4ade80'], ['💜', 'Liebe', s.lo, '#a855f7']];
    rr(X, 30, 160, 330, 470, 26); X.fillStyle = 'rgba(14,10,36,.78)'; X.fill();
    bars.forEach(([ic, n, v, col], i) => { const y = 215 + i * 70; txt(ic, 60, y + 8, { s: 32 }); txt(n, 110, y - 6, { s: 22, w: 700, c: '#e9d5ff' }); rr(X, 110, y + 6, 220, 16, 8); X.fillStyle = 'rgba(255,255,255,.1)'; X.fill(); rr(X, 110, y + 6, Math.max(8, 220 * v / 100), 16, 8); X.fillStyle = v < 25 ? '#f43f5e' : col; X.fill(); });
    // Aktionsleiste
    const bw = 190, gap = 18, x0 = (W - (ACTIONS.length * bw + (ACTIONS.length - 1) * gap)) / 2;
    ACTIONS.forEach(([k, ic, n], i) => { const on = i === G.sel && !G.menu, x = x0 + i * (bw + gap), y = 960; rr(X, x, y, bw, 100, 24); X.fillStyle = on ? '#db2777' : 'rgba(14,10,36,.85)'; X.fill(); X.strokeStyle = on ? '#fbcfe8' : 'rgba(168,85,247,.5)'; X.lineWidth = 3; X.stroke(); txt(ic, x + bw / 2, y + 50, { s: 40, a: 'center' }); txt(k === 'schlafen' && s.sleep ? 'Aufwecken' : n, x + bw / 2, y + 88, { s: 22, w: 800, a: 'center', c: '#fff' }); });
    if (G.menu) { const m = G.menu; drawMenuBox(m.title, m.items.map(i => i[0]), m.sel, m.sub); m.items.forEach((it, i) => { if (it[2] === false) { const h = 150 + m.items.length * 86 + (m.sub ? 40 : 0), y0 = (H - h) / 2 + 120 + (m.sub ? 40 : 0) + i * 86; X.fillStyle = 'rgba(5,6,15,.55)'; rr(X, (W - 760) / 2 + 50, y0, 660, 70, 18); X.fill(); } }); }
  },
};

// ---------------------------------------------------------------- Adoption
const ADOPT = {
  sel: 0, step: 0,
  enter() { ADOPT.sel = 0; ADOPT.step = 0; AU.play('frog'); },
  key(k) {
    const keys = Object.keys(SPECIES);
    if (k === 'left') { ADOPT.sel = (ADOPT.sel + keys.length - 1) % keys.length; AU.fx('move'); voice(keys[ADOPT.sel]); }
    else if (k === 'right') { ADOPT.sel = (ADOPT.sel + 1) % keys.length; AU.fx('move'); voice(keys[ADOPT.sel]); }
    else if (k === 'ok') { AU.fx('ok'); const sp = keys[ADOPT.sel]; P.create(sp, ''); APP.go(PNAME, { then: n => { P.s.name = n.charAt(0) + n.slice(1).toLowerCase(); P.save(); APP.go(HOME); } }); }
    else if (k === 'back') { try { Android.exit(); } catch (e) {} }
  },
  update() {},
  draw() {
    const keys = Object.keys(SPECIES); drawRoom('neon', true);
    txt('midnox', W / 2 - 10, 140, { s: 100, w: 900, a: 'right', c: '#fff', glow: C.violet }); X.font = 'italic ' + FONT(900, 100); X.textAlign = 'left'; X.fillStyle = C.pink; X.fillText('Pfote', W / 2 + 10, 140);
    txt('Such dir dein Haustier aus!', W / 2, 220, { s: 40, w: 700, a: 'center', c: '#e9d5ff' });
    keys.forEach((k, i) => { const on = i === ADOPT.sel, x = W / 2 + (i - 2) * 340; P.s = { sp: k, name: '', hat: null, sleep: false }; drawPet(x, 760, on ? 0.95 : 0.7, { mood: 'happy', joy: on && Math.sin(APP.t * 3) > 0.6, jump: on }); txt(SPECIES[k].n, x, 860, { s: on ? 44 : 32, w: 900, a: 'center', c: on ? '#fff' : 'rgba(233,213,255,.6)' }); });
    P.s = null;
    txt('◀ ▶ auswählen · OK adoptieren', W / 2, 1000, { s: 30, w: 600, a: 'center', c: 'rgba(233,213,255,.7)' });
  },
};
// Namenseingabe (Buchstabenrad wie in der Arcade)
const PCH = ' ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ-';
const PNAME = {
  enter(a) { PNAME.a = a; PNAME.buf = ['B', 'E', 'L', 'L', 'O', ' ', ' ', ' ', ' ', ' '].map(c => PCH.indexOf(c)); PNAME.pos = 0; },
  key(k) {
    const N = PNAME;
    if (k === 'left') N.pos = Math.max(0, N.pos - 1); else if (k === 'right') N.pos = Math.min(10, N.pos + 1);
    else if (k === 'up' && N.pos < 10) N.buf[N.pos] = (N.buf[N.pos] + 1) % PCH.length; else if (k === 'down' && N.pos < 10) N.buf[N.pos] = (N.buf[N.pos] + PCH.length - 1) % PCH.length;
    else if (k === 'ok') { if (N.pos < 10) N.pos++; else { const n = N.buf.map(i => PCH[i]).join('').trim() || 'BELLO'; AU.fx('level'); N.a.then(n); return; } }
    else if (k === 'playpause' || k === 'menu') { const n = N.buf.map(i => PCH[i]).join('').trim() || 'BELLO'; N.a.then(n); return; }
    AU.fx('tick');
  },
  update() {},
  draw() {
    drawRoom('neon', true); drawPet(W / 2, 1000, 0.6, { mood: 'happy' });
    txt('Wie soll dein ' + SPECIES[P.s.sp].n + ' heißen?', W / 2, 200, { s: 56, w: 900, a: 'center', c: '#fff', glow: C.pink });
    const bw = 104, x0 = W / 2 - (bw * 10 + 9 * 14) / 2;
    PNAME.buf.forEach((ci, i) => { const x = x0 + i * (bw + 14), on = i === PNAME.pos; rr(X, x, 300, bw, 140, 18); X.fillStyle = on ? '#3b1d8f' : 'rgba(20,14,50,.9)'; X.fill(); X.lineWidth = on ? 4 : 2; X.strokeStyle = on ? C.cyan : 'rgba(168,85,247,.5)'; X.stroke(); const ch = PCH[ci]; txt(ch === ' ' ? '·' : ch, x + bw / 2, 400, { s: 84, w: 900, a: 'center', c: ch === ' ' ? '#475569' : '#fff' }); if (on) { txt('▲', x + bw / 2, 288, { s: 28, a: 'center', c: C.cyan }); txt('▼', x + bw / 2, 478, { s: 28, a: 'center', c: C.cyan }); } });
    const on = PNAME.pos === 10; rr(X, W / 2 - 170, 530, 340, 84, 42); X.fillStyle = on ? '#db2777' : 'rgba(30,20,70,.9)'; X.fill(); X.strokeStyle = '#fbcfe8'; X.lineWidth = 2; X.stroke(); txt('✔ FERTIG', W / 2, 586, { s: 36, w: 900, a: 'center', c: '#fff' });
    txt('▲ ▼ Buchstabe · ◀ ▶ Stelle · OK weiter', W / 2, 680, { s: 28, w: 500, a: 'center', c: 'rgba(233,213,255,.7)' });
  },
};

// ---------------------------------------------------------------- Minispiel: Leckerli-Regen
const CATCH = {
  enter() { const G = CATCH; G.x = W / 2; G.items = []; G.t = 30; G.got = 0; G.spawn = 0; G.end = 0; AU.play('frog'); },
  key(k) { if (k === 'back') CATCH.finish(); },
  finish() { const G = CATCH, s = P.s, coins = Math.round(G.got * 1.5); s.coins += coins; P.add('fu', 10 + G.got); P.add('en', -10); P.xp(G.got > 10 ? 6 : 3); P.save(); APP.go(HOME); setTimeout(() => FX.float('+' + coins + ' 🪙  Laune +' + (10 + G.got), W / 2, 300, C.gold, 48), 300); },
  update(dt) {
    const G = CATCH; if (G.end) { G.end += dt; if (G.end > 2) G.finish(); return; }
    G.t -= dt; if (G.t <= 0) { G.end = 0.001; AU.fx('level'); return; }
    G.x = clamp(G.x + ((HELD.right ? 1 : 0) - (HELD.left ? 1 : 0)) * 1100 * dt, 200, W - 200);
    G.spawn -= dt; if (G.spawn <= 0) { G.spawn = Math.max(0.25, 0.7 - (30 - G.t) * 0.012); const bad = Math.random() < 0.18; G.items.push({ x: 200 + Math.random() * (W - 400), y: -60, v: 380 + Math.random() * 260 + (30 - G.t) * 10, ic: bad ? ['🧅', '🍫', '🌶️'][Math.floor(Math.random() * 3)] : ['🦴', '🍖', '🍎', '🥕', '🐟', '🧀'][Math.floor(Math.random() * 6)], bad }); }
    for (const it of G.items) { it.y += it.v * dt; if (!it.done && it.y > 820 && it.y < 920 && Math.abs(it.x - G.x) < 110) { it.done = true; if (it.bad) { G.got = Math.max(0, G.got - 2); AU.fx('miss'); FX.float('Igitt! −2', it.x, 760, C.pink); FX.shake = 8; } else { G.got++; AU.fx('eat', Math.min(8, G.got / 3)); FX.burst(it.x, 860, C.gold, 8, 200); } } }
    G.items = G.items.filter(it => !it.done && it.y < H + 60);
  },
  draw() {
    const G = CATCH; drawRoom(P.s.wall);
    for (const it of G.items) txt(it.ic, it.x, it.y, { s: 64, a: 'center' });
    drawPet(G.x, 960, 0.75, { mood: 'happy', eat: true, joy: false });
    FX.draw();
    txt('🦴 Leckerli-Regen', 60, 90, { s: 48, w: 900, c: '#fff', glow: C.pink }); txt('Gefangen: ' + G.got, W / 2, 90, { s: 56, w: 900, a: 'center', c: C.gold }); txt(Math.ceil(Math.max(0, G.t)) + ' s', W - 60, 90, { s: 56, w: 900, a: 'right', c: '#fff' });
    txt('◀ ▶ laufen · Zwiebel, Schokolade und Chili sind giftig für Tiere!', W / 2, H - 20, { s: 26, w: 600, a: 'center', c: '#fff', stroke: 'rgba(0,0,0,.6)' });
    if (G.end) txt('Super! ' + G.got + ' Leckerli', W / 2, 500, { s: 80, w: 900, a: 'center', c: '#fff', glow: C.pink });
  },
};

// ---------------------------------------------------------------- Minispiel: Ball werfen
const FETCH = {
  enter() { const G = FETCH; G.throws = 5; G.total = 0; G.ph = 'aim'; G.m = 0; G.dir = 1; G.ball = null; G.px = 400; G.dist = 0; G.res = ''; G.resT = 0; AU.play('frog'); },
  key(k) {
    const G = FETCH; if (k === 'back') return G.finish();
    if (k === 'ok' && G.ph === 'aim') { const q = 1 - Math.abs(G.m - 0.5) * 2; G.dist = 300 + q * 1100; G.ball = { x: 400, y: 800, vx: G.dist * 1.2, vy: -900, t: 0 }; G.ph = 'fly'; AU.fx('hop'); G.q = q; }
  },
  finish() { const G = FETCH, s = P.s, coins = Math.round(G.total / 60); s.coins += coins; P.add('fu', 25); P.add('en', -12); P.add('lo', 5); P.xp(5); P.save(); APP.go(HOME); setTimeout(() => FX.float('+' + coins + ' 🪙  Laune +25', W / 2, 300, C.gold, 48), 300); },
  update(dt) {
    const G = FETCH; G.resT = Math.max(0, G.resT - dt);
    if (G.ph === 'aim') { G.m += G.dir * dt * 1.4; if (G.m > 1) { G.m = 1; G.dir = -1; } if (G.m < 0) { G.m = 0; G.dir = 1; } }
    else if (G.ph === 'fly') { const b = G.ball; b.t += dt; b.vy += 1500 * dt; b.x += b.vx * dt; b.y += b.vy * dt; if (b.x > W - 80) { b.x = W - 80; b.vx = -Math.abs(b.vx) * 0.4; } if (b.y > 880) { b.y = 880; b.vy *= -0.4; b.vx *= 0.6; if (Math.abs(b.vy) < 80) { G.ph = 'run'; AU.fx('bounce'); } } G.px += (b.x - G.px) * dt * 1.2; }
    else if (G.ph === 'run') { const b = G.ball; G.px += Math.sign(b.x - G.px) * 900 * dt; if (Math.abs(b.x - G.px) < 20) { G.ph = 'back'; voice(P.s.sp, true); } }
    else if (G.ph === 'back') { G.px -= 800 * dt; G.ball.x = G.px + 60; G.ball.y = 860; if (G.px <= 400) { G.px = 400; const pts = Math.round(G.dist); G.total += pts; G.res = G.q > 0.9 ? 'Perfekter Wurf! ' + pts + ' cm' : pts + ' cm'; G.resT = 1.5; G.throws--; G.ball = null; G.ph = G.throws > 0 ? 'aim' : 'end'; if (G.ph === 'end') setTimeout(() => { if (APP.scene === FETCH) G.finish(); }, 1600); } }
  },
  draw() {
    const G = FETCH; drawRoom('strand');
    drawPet(G.px, 960, 0.7, { mood: 'happy', flip: G.ph === 'back', jump: G.ph === 'run' });
    if (G.ball) { glow('#a3e635', G.ball.x, G.ball.y, 30, 0.6); X.fillStyle = '#a3e635'; X.beginPath(); X.arc(G.ball.x, G.ball.y, 18, 0, 7); X.fill(); X.strokeStyle = '#fff'; X.lineWidth = 3; X.beginPath(); X.arc(G.ball.x, G.ball.y, 14, 0.5, 2.5); X.stroke(); }
    txt('🎾 Ball werfen', 60, 90, { s: 48, w: 900, c: '#fff', glow: C.pink }); txt('Würfe übrig: ' + G.throws, W - 60, 90, { s: 40, w: 900, a: 'right', c: '#fff' }); txt(G.total + ' cm', W / 2, 90, { s: 56, w: 900, a: 'center', c: C.gold });
    if (G.ph === 'aim') { const bx = W / 2 - 400; rr(X, bx, 200, 800, 50, 25); X.fillStyle = '#1e1b4b'; X.fill(); rr(X, bx + 340, 200, 120, 50, 0); X.fillStyle = '#16a34a'; X.fill(); X.fillStyle = '#fff'; X.fillRect(bx + G.m * 800 - 4, 190, 8, 70); txt('OK im grünen Bereich drücken!', W / 2, 310, { s: 36, w: 800, a: 'center', c: '#fff', stroke: 'rgba(0,0,0,.6)' }); }
    if (G.resT > 0) txt(G.res, W / 2, 450, { s: 64, w: 900, a: 'center', c: '#fff', glow: C.pink });
  },
};

// ---------------------------------------------------------------- Training: Pfeilfolge nachdrücken
const TRAIN = {
  enter(tr) { const G = TRAIN; G.tr = tr; G.seq = Array.from({ length: 3 + TRICKS.indexOf(tr) }, () => ['up', 'down', 'left', 'right'][Math.floor(Math.random() * 4)]); G.i = 0; G.show = 0; G.end = 0; G.ok = false; },
  key(k) {
    const G = TRAIN; if (k === 'back') { APP.go(HOME); return; } if (G.end || G.show < G.seq.length * 0.7 + 0.5) return;
    if (!['up', 'down', 'left', 'right'].includes(k)) return;
    if (k === G.seq[G.i]) { G.i++; AU.fx('eat', G.i); if (G.i >= G.seq.length) { G.end = 0.001; G.ok = true; const s = P.s; s.tricks[G.tr] = (s.tricks[G.tr] || 0) + 1; P.add('lo', 5); P.add('en', -6); P.xp(4); s.coins += 5; AU.fx('level'); voice(s.sp, true); P.save(); } }
    else { G.end = 0.001; G.ok = false; AU.fx('miss'); P.add('fu', -2); }
  },
  update(dt) { const G = TRAIN; G.show += dt; if (G.end) { G.end += dt; if (G.end > 2) APP.go(HOME); } },
  draw() {
    const G = TRAIN, s = P.s, A = { up: '▲', down: '▼', left: '◀', right: '▶' };
    drawRoom(s.wall); drawPet(W / 2, 960, 0.85, { mood: 'happy', joy: G.ok, tilt: G.ok ? Math.sin(APP.t * 8) * 0.4 : 0, jump: G.ok });
    txt('🎓 Trick üben: „' + G.tr + '“', W / 2, 120, { s: 56, w: 900, a: 'center', c: '#fff', glow: C.pink });
    txt('Übung ' + ((s.tricks[G.tr] || 0) + (G.ok ? 0 : 1)) + ' von 3', W / 2, 180, { s: 30, w: 700, a: 'center', c: '#e9d5ff' });
    const n = G.seq.length, showing = G.show < n * 0.7 + 0.5;
    G.seq.forEach((d, i) => { const x = W / 2 + (i - (n - 1) / 2) * 130, vis = showing ? G.show > i * 0.7 : i < G.i; rr(X, x - 55, 260, 110, 110, 22); X.fillStyle = vis ? (showing ? '#7c3aed' : '#16a34a') : 'rgba(20,16,50,.9)'; X.fill(); X.strokeStyle = '#c4b5fd'; X.lineWidth = 3; X.stroke(); if (vis || showing && G.show > i * 0.7) txt(A[d], x, 340, { s: 60, w: 900, a: 'center', c: '#fff' }); });
    txt(G.end ? (G.ok ? 'Fein gemacht! 🎉' : 'Hoppla – nochmal üben!') : showing ? 'Merk dir die Folge …' : 'Jetzt nachdrücken!', W / 2, 470, { s: 44, w: 900, a: 'center', c: G.end && !G.ok ? C.pink : '#fff', stroke: 'rgba(0,0,0,.6)' });
  },
};

// Start

// ---------------------------------------------------------------- Maus und Finger (Browser, Tablet)
function menuHit(n, sub, sx, sy) { const h = 150 + n * 86 + (sub ? 40 : 0), y0 = (H - h) / 2, x0 = (W - 760) / 2; if (sx < x0 || sx > x0 + 760 || sy < y0 || sy > y0 + h) return -2; for (let i = 0; i < n; i++) { const yy = y0 + 120 + (sub ? 40 : 0) + i * 86; if (sy >= yy && sy <= yy + 70) return i; } return -1; }
cv.style.touchAction = 'none';
cv.addEventListener('pointerdown', e => {
  const r = cv.getBoundingClientRect(), sx = (e.clientX - r.left) / r.width * W, sy = (e.clientY - r.top) / r.height * H, S = APP.scene; AU.init();
  if (S === HOME) {
    const G = HOME;
    if (G.menu) { const m = G.menu, i = menuHit(m.items.length, m.sub, sx, sy); if (i === -2) return G.menuKey('back'); if (i >= 0) { m.sel = i; G.menuKey('ok'); } return; }
    if (G.act && G.act.lock) return;
    const bw = 190, gap = 18, x0 = (W - (ACTIONS.length * bw + (ACTIONS.length - 1) * gap)) / 2;
    if (sy >= 960) { const i = Math.floor((sx - x0) / (bw + gap)); if (i >= 0 && i < ACTIONS.length && sx - x0 - i * (bw + gap) <= bw) { G.sel = i; AU.fx('ok'); G.doAct(ACTIONS[i][0]); } return; }
    if (Math.abs(sx - G.x) < 160 && sy > 600 && sy < 950) { AU.fx('ok'); G.doAct('streicheln'); }
  } else if (S === ADOPT) { const i = Math.round((sx - W / 2) / 340) + 2; if (i >= 0 && i < 5 && sy > 450 && sy < 900) { if (i === ADOPT.sel) ADOPT.key('ok'); else { ADOPT.sel = i; AU.fx('move'); voice(Object.keys(SPECIES)[i]); } } }
  else if (S === PNAME) {
    if (sy > 530 && sy < 614 && Math.abs(sx - W / 2) < 170) { PNAME.pos = 10; PNAME.key('ok'); return; }
    if (sy > 280 && sy < 460) { const cur = PNAME.buf.map(i => PCH[i]).join('').trim(); let n = null; try { n = prompt('Wie soll dein Tier heißen?', cur.charAt(0) + cur.slice(1).toLowerCase()); } catch (er) {} if (n) { n = n.toUpperCase().split('').filter(c => PCH.includes(c)).slice(0, 10).join(''); if (n.trim()) { PNAME.buf = n.padEnd(10, ' ').split('').map(c => PCH.indexOf(c)); PNAME.pos = 10; } } }
  }
  else if (S === CATCH) { CATCH.ptr = true; HELD.left = sx < W / 2; HELD.right = sx >= W / 2; }
  else if (S === FETCH) FETCH.key('ok');
});
cv.addEventListener('pointermove', e => { if (APP.scene === CATCH && CATCH.ptr && e.buttons) { const r = cv.getBoundingClientRect(), sx = (e.clientX - r.left) / r.width * W; HELD.left = sx < CATCH.x - 40; HELD.right = sx > CATCH.x + 40; } });
addEventListener('pointerup', () => { if (APP.scene === CATCH && CATCH.ptr) { CATCH.ptr = false; HELD.left = HELD.right = false; } });
window.APP_PAUSE = () => { P.save(); AU.suspend(); };
P.load();
document.addEventListener('visibilitychange', () => { if (document.hidden) P.save(); });
APP.go(P.s ? HOME : ADOPT);
