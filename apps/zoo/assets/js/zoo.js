// midnox Zoo – bau deinen eigenen Zoo
'use strict';
const TS = 64, GW = 30, GH = 14, OY = 88, GATE = 7;
const BIOME = {
  wiese: { g: '#3f6212', g2: '#4d7c0f', f: '#a3e635' },
  eis: { g: '#94a3b8', g2: '#cbd5e1', f: '#22d3ee', water: '#0ea5e9' },
  savanne: { g: '#92400e', g2: '#b45309', f: '#fb923c' },
  wald: { g: '#14532d', g2: '#166534', f: '#4ade80' },
  wasser: { g: '#115e59', g2: '#0f766e', f: '#2dd4bf', water: '#0891b2' },
};
const SPEC = {
  ziege: { n: 'Ziegen', ic: '🐐', b: 'wiese', w: 4, h: 3, cost: 800, per: 150, max: 6, app: 3, food: 4, sz: 40, need: {} },
  kanguru: { n: 'Kängurus', ic: '🦘', b: 'wiese', w: 4, h: 3, cost: 1400, per: 300, max: 6, app: 5, food: 6, sz: 44, need: { v: 30 } },
  pinguin: { n: 'Pinguine', ic: '🐧', b: 'eis', w: 4, h: 3, cost: 1800, per: 350, max: 8, app: 6, food: 6, sz: 38, need: { s: 2.5 } },
  papagei: { n: 'Papageien', ic: '🦜', b: 'wald', w: 3, h: 3, cost: 1600, per: 250, max: 8, app: 5, food: 3, sz: 36, need: { v: 80 } },
  zebra: { n: 'Zebras', ic: '🦓', b: 'savanne', w: 5, h: 3, cost: 2600, per: 500, max: 6, app: 8, food: 8, sz: 46, need: { s: 3 } },
  affe: { n: 'Affen', ic: '🐒', b: 'wald', w: 4, h: 3, cost: 3000, per: 600, max: 6, app: 10, food: 8, sz: 42, need: { s: 3, v: 200 } },
  nilpferd: { n: 'Nilpferde', ic: '🦛', b: 'wasser', w: 5, h: 4, cost: 4500, per: 1000, max: 4, app: 12, food: 14, sz: 54, need: { s: 3, v: 350 } },
  giraffe: { n: 'Giraffen', ic: '🦒', b: 'savanne', w: 5, h: 4, cost: 5000, per: 1100, max: 4, app: 13, food: 14, sz: 58, need: { s: 3.5 } },
  baer: { n: 'Braunbären', ic: '🐻', b: 'wald', w: 5, h: 4, cost: 6000, per: 1400, max: 3, app: 15, food: 16, sz: 52, need: { s: 3.5, v: 600 } },
  loewe: { n: 'Löwen', ic: '🦁', b: 'savanne', w: 5, h: 4, cost: 7500, per: 1800, max: 4, app: 17, food: 20, sz: 52, need: { s: 3.5, v: 900 } },
  elefant: { n: 'Elefanten', ic: '🐘', b: 'savanne', w: 6, h: 4, cost: 10000, per: 2500, max: 4, app: 21, food: 26, sz: 62, need: { s: 4, v: 1500 } },
  panda: { n: 'Pandas', ic: '🐼', b: 'wald', w: 4, h: 4, cost: 14000, per: 4000, max: 2, app: 26, food: 20, sz: 52, need: { s: 4.5, v: 3000 } },
};
const BLD = {
  kiosk: { n: 'Imbiss', ic: '🍔', cost: 500, sell: 'hu', price: 6, up: 20 },
  trinken: { n: 'Getränke', ic: '🥤', cost: 350, sell: 'th', price: 4, up: 15 },
  eisdiele: { n: 'Eisdiele', ic: '🍦', cost: 600, sell: 'th', price: 5, up: 20, fun: 6 },
  wc: { n: 'Toilette', ic: '🚻', cost: 450, sell: 'wc', price: 0, up: 25 },
  souvenir: { n: 'Souvenirladen', ic: '🎁', cost: 900, sell: 'gift', price: 12, up: 30 },
  baum: { n: 'Baum', ic: '🌳', cost: 40, deco: 2 },
  palme: { n: 'Palme', ic: '🌴', cost: 60, deco: 2 },
  blumen: { n: 'Blumenbeet', ic: '🌷', cost: 30, deco: 1.5 },
  bank: { n: 'Parkbank', ic: '🛋️', cost: 80, deco: 2.5 },
  statue: { n: 'Statue', ic: '🗿', cost: 400, deco: 4 },
  brunnen: { n: 'Springbrunnen', ic: '⛲', cost: 700, deco: 6 },
};
const MARGIN = { hu: 0.6, th: 0.7, gift: 0.5 };
const CATS = [
  ['Werkzeug', [['look', '🔍', 'Ansehen', 0], ['weg', '🟪', 'Weg (OK halten zum Ziehen)', 10], ['abriss', '💥', 'Abreißen', 0]]],
  ['Gehege', Object.keys(SPEC).map(k => ['enc:' + k, SPEC[k].ic, SPEC[k].n + ' (' + SPEC[k].w + '×' + SPEC[k].h + ', 2 Tiere)', SPEC[k].cost])],
  ['Stände', ['kiosk', 'trinken', 'eisdiele', 'wc', 'souvenir'].map(k => [k, BLD[k].ic, BLD[k].n, BLD[k].cost])],
  ['Deko', ['baum', 'palme', 'blumen', 'bank', 'statue', 'brunnen'].map(k => [k, BLD[k].ic, BLD[k].n, BLD[k].cost])],
];
const GOALS = [
  ['Baue ein Gehege direkt an den Weg', () => openEnc().length >= 1, 500],
  ['Stelle einen Tierpfleger ein', () => Z.keepers >= 1, 300],
  ['Baue einen Imbiss', () => HAS.hu, 300],
  ['Empfange 50 Besucher', () => Z.totVis >= 50, 800],
  ['Baue eine Toilette', () => HAS.wc, 300],
  ['Halte 3 Tierarten', () => speciesCount() >= 3, 1200],
  ['Erreiche 3 Sterne', () => Z.stars >= 3, 1500],
  ['Empfange 300 Besucher', () => Z.totVis >= 300, 2500],
  ['Halte 6 Tierarten', () => speciesCount() >= 6, 3000],
  ['Erreiche 4 Sterne', () => Z.stars >= 4, 5000],
  ['Halte Elefanten', () => Z.enc.some(e => e.sp === 'elefant' && e.n > 0), 6000],
  ['Empfange 3000 Besucher', () => Z.totVis >= 3000, 8000],
  ['Halte Pandas', () => Z.enc.some(e => e.sp === 'panda' && e.n > 0), 10000],
  ['Erreiche 5 Sterne – Zoo-Legende!', () => Z.stars >= 5, 25000],
];

// ---------------------------------------------------------------- Zustand
let Z = null, VIS = [], ANIM = {}, ADJ = [], HAS = {}, ENC = {}, DIST = null, dirty = true;
const MAPC = document.createElement('canvas'); MAPC.width = W; MAPC.height = GH * TS; const MX = MAPC.getContext('2d');
function newZoo() {
  Z = { money: 12000, day: 1, hour: 9, fee: 8, keepers: 0, grid: new Array(GW * GH).fill(0), enc: [], nid: 1, totVis: 0, stars: 2, happy: [], goal: 0, speed: 1, today: null, news: [] };
  for (let x = 0; x <= 8; x++) Z.grid[GATE * GW + x] = 1; Z.grid[GATE * GW] = 2;
  for (let i = 0; i < 40; i++) { const x = 2 + Math.floor(Math.random() * 27), y = Math.floor(Math.random() * GH); if (Z.grid[y * GW + x] === 0 && Math.abs(y - GATE) > 1) Z.grid[y * GW + x] = Math.random() < 0.7 ? 'baum' : 'blumen'; }
  resetDay(); rebuild(); save();
}
function resetDay() { Z.today = { fee: 0, shop: 0, vis: 0, births: [] }; }
function save() { META.set('zoo_state', Z); }
function load() { Z = META.get('zoo_state', null); if (!Z) return newZoo(); if (!Z.today) resetDay(); Z.hour = 9; resetDay(); rebuild(); }
const cell = (x, y) => x < 0 || y < 0 || x >= GW || y >= GH ? -1 : Z.grid[y * GW + x];
const walk = c => c === 1 || c === 2;
function encWel(e) { return e.n ? (e.food + e.clean) / 2 : 0; }
function encAppeal(e) { return e.n ? SPEC[e.sp].app * Math.pow(e.n, 0.7) * (0.3 + 0.7 * encWel(e) / 100) : 0; }
function openEnc() { return Z.enc.filter(e => e.open); }
function speciesCount() { return new Set(Z.enc.filter(e => e.n > 0).map(e => e.sp)).size; }
function totalAppeal() { return openEnc().reduce((a, e) => a + encAppeal(e), 0); }
function fairFee() { return Math.round(5 + totalAppeal() * 0.1); }
function locked(k) { const n = SPEC[k].need; if (n.s && Z.stars < n.s) return 'ab ' + n.s.toString().replace('.', ',') + ' ★'; if (n.v && Z.totVis < n.v) return 'ab ' + fmt(n.v) + ' Besuchern'; return null; }

// Nachbarschaften neu berechnen (was sieht man von welchem Wegfeld aus)
function rebuild() {
  ENC = {}; for (const e of Z.enc) { ENC[e.id] = e; e.open = false; }
  HAS = {}; ADJ = new Array(GW * GH).fill(null);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    if (!walk(cell(x, y))) continue; const a = { enc: [], sell: {}, deco: 0, fun: 0 };
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const c = cell(x + dx, y + dy);
      if (typeof c === 'number' && c >= 100) { const id = c - 100; if (!a.enc.includes(id)) a.enc.push(id); if (ENC[id]) ENC[id].open = true; }
      else if (typeof c === 'string') { const b = BLD[c]; if (b.sell && (Math.abs(dx) + Math.abs(dy) === 1)) { a.sell[b.sell] = c; HAS[b.sell] = 1; } if (b.deco) a.deco += b.deco; if (b.fun) a.fun = b.fun; } }
    ADJ[y * GW + x] = a;
  }
  for (const e of Z.enc) if (!ANIM[e.id]) ANIM[e.id] = [];
  for (const e of Z.enc) { const A = ANIM[e.id]; while (A.length < e.n) A.push(newAnim(e)); A.length = e.n; }
  dirty = true;
}
function newAnim(e) { const x = (e.x + 0.5 + Math.random() * (e.w - 1)) * TS, y = OY + (e.y + 0.6 + Math.random() * (e.h - 1.1)) * TS; return { x, y, tx: x, ty: y, w: Math.random() * 3, fl: Math.random() < 0.5, ph: Math.random() * 6 }; }

// Breitensuche: erster Schritt zum nächsten Feld, das pred erfüllt
const BQ = new Int16Array(GW * GH), BF = new Int16Array(GW * GH), BS = new Int32Array(GW * GH); let bstamp = 0;
function bfsStep(sx, sy, pred) {
  const s = sy * GW + sx; if (pred(s)) return 'here'; bstamp++; let h = 0, t = 0; BQ[t++] = s; BS[s] = bstamp; BF[s] = -1;
  while (h < t) { const i = BQ[h++], x = i % GW, y = (i / GW) | 0;
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue; const j = ny * GW + nx; if (BS[j] === bstamp || !walk(Z.grid[j])) continue; BS[j] = bstamp; BF[j] = BF[i] === -1 ? j : BF[i]; if (pred(j)) return { x: BF[j] % GW, y: (BF[j] / GW) | 0 }; BQ[t++] = j; } }
  return null;
}

// ---------------------------------------------------------------- Besucher
const SHIRT = ['#f43f5e', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316', '#06b6d4', '#ec4899', '#ffffff'];
function spawn() {
  const fr = Z.fee / Math.max(1, fairFee()), mood = 78 - (fr > 1 ? (fr - 1) * 45 : -(1 - fr) * 10);
  VIS.push({ x: 0, y: GATE, nx: null, ny: null, px: -1, py: -1, p: 0, ox: (Math.random() - 0.5) * 26, oy: (Math.random() - 0.5) * 26, col: SHIRT[Math.floor(Math.random() * SHIRT.length)], kid: Math.random() < 0.3, hu: Math.random() * 40, th: Math.random() * 40, wc: Math.random() * 30, happy: clamp(mood, 20, 90), seen: new Set(), t: 0, money: 15 + Math.random() * 45, leave: false, gift: false, bub: null, bubT: 0, sp: 0.9 + Math.random() * 0.4 });
  Z.money += Z.fee; Z.today.fee += Z.fee; Z.today.vis++; Z.totVis++;
}
function bubble(v, s) { v.bub = s; v.bubT = 1.6; }
function arrive(v) {
  const a = ADJ[v.y * GW + v.x]; if (!a) return;
  for (const id of a.enc) if (!v.seen.has(id) && ENC[id]) { const e = ENC[id]; v.seen.add(id); if (!e.n) continue; const ap = encAppeal(e), w = encWel(e); v.happy = clamp(v.happy + 3 + ap * 0.5 - (w < 35 ? 10 : 0), 0, 100); bubble(v, w < 35 ? '😟' : ap > 14 ? '😍' : '😊'); }
  for (const need of ['hu', 'th']) if (a.sell[need] && v[need] > 40) { const b = BLD[a.sell[need]]; if (v.money >= b.price) { v.money -= b.price; const p = Math.round(b.price * MARGIN[need]); Z.money += p; Z.today.shop += p; v[need] = 0; v.happy = clamp(v.happy + 3 + (b.fun || 0), 0, 100); bubble(v, b.ic); } }
  if (a.sell.wc && v.wc > 35) { v.wc = 0; v.happy = clamp(v.happy + 3, 0, 100); bubble(v, '🚻'); }
  if (a.sell.gift && !v.gift && v.happy > 55 && Math.random() < 0.6 && v.money >= 12) { v.gift = true; v.money -= 12; const p = 6; Z.money += p; Z.today.shop += p; bubble(v, '🎁'); }
  if (a.deco) v.happy = clamp(v.happy + a.deco * 0.12, 0, 100);
}
function exitVis(v) { v.gone = true; Z.happy.push(Math.round(v.happy)); if (Z.happy.length > 60) Z.happy.shift(); }
function decide(v) {
  const i = v.y * GW + v.x;
  if (!walk(Z.grid[i])) return exitVis(v);
  if (Z.hour >= 18.4 || v.t > 7 || v.happy < 12) v.leave = true;
  let st = null;
  if (!v.leave) {
    const need = v.wc > 75 ? 'wc' : v.hu > 65 ? 'hu' : v.th > 65 ? 'th' : null;
    if (need && HAS[need]) { st = bfsStep(v.x, v.y, j => ADJ[j] && ADJ[j].sell[need]); if (st === 'here') st = null; }
    if (!st && Math.random() < 0.12) { const nb = [[1, 0], [-1, 0], [0, 1], [0, -1]].map(([dx, dy]) => ({ x: v.x + dx, y: v.y + dy })).filter(p => walk(cell(p.x, p.y)) && !(p.x === v.px && p.y === v.py)); if (nb.length) st = nb[Math.floor(Math.random() * nb.length)]; }
    if (!st) { st = bfsStep(v.x, v.y, j => ADJ[j] && ADJ[j].enc.some(id => !v.seen.has(id))); if (st === 'here') { arrive(v); st = null; } }
    if (!st && HAS.gift && !v.gift && v.happy > 55 && !v.shopT) { v.shopT = 1; st = bfsStep(v.x, v.y, j => ADJ[j] && ADJ[j].sell.gift); if (st === 'here') st = null; }
    if (!st) v.leave = true;
  }
  if (v.leave) { if (Z.grid[i] === 2) return exitVis(v); st = bfsStep(v.x, v.y, j => Z.grid[j] === 2); if (!st || st === 'here') return exitVis(v); }
  v.nx = st.x; v.ny = st.y; v.p = 0;
}
function updVisitors(dt, dtH) {
  for (const v of VIS) {
    v.t += dtH; v.hu += dtH * (18 + (v.kid ? 6 : 0)); v.th += dtH * 22; v.wc += dtH * 16;
    if (v.hu > 92 || v.th > 92 || v.wc > 95) { v.happy -= dtH * 14; if (Math.random() < dtH * 0.5) bubble(v, v.wc > 95 ? '😣' : '😩'); }
    v.bubT = Math.max(0, v.bubT - dt);
    if (v.nx === null) { decide(v); if (v.gone || v.nx === null) continue; }
    v.p += dt * 1.6 * v.sp * Z.speed;
    if (v.p >= 1) { v.px = v.x; v.py = v.y; v.x = v.nx; v.y = v.ny; v.nx = null; if (!walk(cell(v.x, v.y))) { exitVis(v); continue; } arrive(v); decide(v); }
  }
  VIS = VIS.filter(v => !v.gone);
}

// ---------------------------------------------------------------- Simulation
const UI = { cx: 4, cy: GATE, tool: 'look', menu: null, build: null, toast: [], panel: null, hourAcc: 0, spawnAcc: 0, saveT: 0, keeperFx: [] };
function news(s, col) { UI.toast.push({ s, t: 0, c: col || '#fff' }); if (UI.toast.length > 4) UI.toast.shift(); }
function hourly() {
  // Tiere: Futter und Sauberkeit sinken
  for (const e of Z.enc) { if (!e.n) continue; e.food = clamp(e.food - (6 + e.n * 1.6), 0, 100); e.clean = clamp(e.clean - (3 + e.n * 1.3), 0, 100); }
  // Tierpfleger kümmern sich um die bedürftigsten Gehege
  const list = Z.enc.filter(e => e.n && (e.food < 85 || e.clean < 85)).sort((a, b) => Math.min(a.food, a.clean) - Math.min(b.food, b.clean));
  for (let k = 0; k < Z.keepers * 2 && k < list.length; k++) { const e = list[k]; e.food = 100; e.clean = clamp(e.clean + 70, 0, 100); UI.keeperFx.push({ x: (e.x + e.w / 2) * TS, y: OY + (e.y + 0.4) * TS, t: 0 }); }
  for (const e of Z.enc) if (e.n && encWel(e) < 30 && !e.warned) { e.warned = 1; news('😟 Die ' + SPEC[e.sp].n + ' brauchen Futter – Tierpfleger einstellen!', '#fca5a5'); }
  for (const e of Z.enc) if (encWel(e) >= 50) e.warned = 0;
  calcStars(); checkGoals();
}
function calcStars() {
  const hp = Z.happy.length ? Z.happy.reduce((a, b) => a + b, 0) / Z.happy.length : 60;
  const en = Z.enc.filter(e => e.n), wel = en.length ? en.reduce((a, e) => a + encWel(e), 0) / en.length : 50;
  const s = hp / 100 * 2 + wel / 100 * 1 + Math.min(1, totalAppeal() / 260) * 1.3 + Math.min(1, speciesCount() / 10) * 0.9;
  Z.stars = clamp(Math.round(s * 2) / 2, 0.5, 5);
}
function checkGoals() {
  while (Z.goal < GOALS.length && GOALS[Z.goal][1]()) { const g = GOALS[Z.goal]; Z.money += g[2]; Z.goal++; AU.fx('level'); news('🎯 Ziel geschafft: ' + g[0] + '  +' + fmt(g[2]) + ' €', C.gold); }
}
function endDay() {
  const T = Z.today, keep = Z.keepers * 150, food = Z.enc.reduce((a, e) => a + e.n * SPEC[e.sp].food, 0), up = Z.grid.reduce((a, c) => a + (typeof c === 'string' ? (BLD[c].up || 0) : 0), 0) + Z.enc.length * 25;
  Z.money -= keep + food + up;
  for (const e of Z.enc) { const S = SPEC[e.sp]; if (e.n >= 2 && e.n < S.max && encWel(e) > 70 && Math.random() < 0.3) { e.n++; T.births.push(S.ic + ' Nachwuchs bei den ' + S.n + '!'); } }
  calcStars(); checkGoals();
  UI.panel = { title: 'Tag ' + Z.day + ' ist vorbei', rows: [['👥 Besucher', fmt(T.vis)], ['🎟️ Eintritt', '+' + fmt(T.fee) + ' €'], ['🍔 Stände', '+' + fmt(T.shop) + ' €'], ['👨‍🌾 Tierpfleger', '−' + fmt(keep) + ' €'], ['🥕 Tierfutter', '−' + fmt(food) + ' €'], ['🔧 Unterhalt', '−' + fmt(up) + ' €'], ['Ergebnis', fmt(T.fee + T.shop - keep - food - up) + ' €']], extra: T.births.concat(Z.money < 0 ? ['⚠️ Dein Konto ist im Minus! Unter −5.000 € ist der Zoo pleite.'] : []), ok: () => {
    if (Z.money < -5000) { UI.panel = { title: 'Pleite! 😢', rows: [], extra: ['Die Bank hat den Zoo übernommen.', 'OK startet einen neuen Zoo.'], ok: () => { VIS = []; ANIM = {}; newZoo(); } }; return; }
    Z.day++; Z.hour = 9; VIS = []; resetDay(); save(); AU.play('frog'); } };
  AU.fx('gold'); AU.play('calm');
}
function update(dt) {
  if (UI.menu || (UI.build && UI.build.open) || UI.panel || !Z.speed) return;
  const dtH = dt * Z.speed / 15; // eine Spielstunde = 15 Sekunden
  Z.hour += dtH; UI.hourAcc += dtH; while (UI.hourAcc >= 1) { UI.hourAcc -= 1; hourly(); }
  if (Z.hour >= 19 && !VIS.length || Z.hour >= 19.6) { Z.hour = 19; return endDay(); }
  if (Z.hour < 17.5 && openEnc().some(e => e.n)) {
    const fr = Z.fee / Math.max(1, fairFee()), ff = fr <= 1 ? 1.25 - 0.25 * fr : Math.max(0.03, 1 - (fr - 1) * 0.9);
    const rate = (4 + totalAppeal() * 1.1) * (0.35 + Z.stars / 5 * 0.85) * ff;
    UI.spawnAcc += rate * dtH; while (UI.spawnAcc >= 1) { UI.spawnAcc -= 1; if (VIS.length < 220) spawn(); }
  }
  updVisitors(dt, dtH);
  for (const e of Z.enc) for (const a of ANIM[e.id] || []) { a.w -= dt * Z.speed; if (a.w <= 0) { a.w = 2 + Math.random() * 5; const n = newAnim(e); a.tx = n.tx; a.ty = n.ty; } const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy); if (d > 2) { const s = Math.min(d, 40 * dt * Z.speed); a.x += dx / d * s; a.y += dy / d * s; if (Math.abs(dx) > 3) a.fl = dx > 0; } }
  UI.saveT += dt; if (UI.saveT > 20) { UI.saveT = 0; save(); }
}

// ---------------------------------------------------------------- Bauen
function toolInfo(t) {
  if (t.startsWith('enc:')) { const S = SPEC[t.slice(4)]; return { w: S.w, h: S.h, cost: S.cost, n: S.n, ic: S.ic }; }
  if (BLD[t]) return { w: 1, h: 1, cost: BLD[t].cost, n: BLD[t].n, ic: BLD[t].ic };
  return { w: 1, h: 1, cost: t === 'weg' ? 10 : 0, n: { look: 'Ansehen', weg: 'Weg', abriss: 'Abreißen' }[t], ic: { look: '🔍', weg: '🟪', abriss: '💥' }[t] };
}
function canPlace(t, x, y) {
  const I = toolInfo(t); if (x + I.w > GW || y + I.h > GH) return false;
  for (let j = 0; j < I.h; j++) for (let i = 0; i < I.w; i++) if (cell(x + i, y + j) !== 0) return false;
  return Z.money >= I.cost;
}
function place(silent) {
  const t = UI.tool, x = UI.cx, y = UI.cy, c = cell(x, y);
  if (t === 'look') return inspect();
  if (t === 'abriss') {
    if (c === 1) { Z.grid[y * GW + x] = 0; AU.fx('drop'); }
    else if (typeof c === 'string') { Z.money += Math.round(BLD[c].cost / 2); Z.grid[y * GW + x] = 0; AU.fx('crash'); FX.burst(x * TS + 32, OY + y * TS + 32, '#f97316', 14, 220); }
    else if (c >= 100 && !silent) return confirmRemove(ENC[c - 100]);
    else return;
    rebuild(); return;
  }
  if (t.startsWith('enc:') && locked(t.slice(4))) { AU.fx('miss'); return; }
  if (!canPlace(t, x, y)) { if (!silent) { AU.fx('miss'); if (Z.money < toolInfo(t).cost) news('💸 Nicht genug Geld', '#fca5a5'); } return; }
  const I = toolInfo(t); Z.money -= I.cost;
  if (t === 'weg') { Z.grid[y * GW + x] = 1; AU.fx('tick'); }
  else if (t.startsWith('enc:')) { const sp = t.slice(4), e = { id: Z.nid++, sp, x, y, w: I.w, h: I.h, n: 2, food: 100, clean: 100 }; Z.enc.push(e); for (let j = 0; j < I.h; j++) for (let i = 0; i < I.w; i++) Z.grid[(y + j) * GW + x + i] = 100 + e.id; AU.fx('item'); news(SPEC[sp].ic + ' Neues Gehege: ' + SPEC[sp].n); FX.burst((x + I.w / 2) * TS, OY + (y + I.h / 2) * TS, C.gold, 30, 300); }
  else { Z.grid[y * GW + x] = t; AU.fx('item'); }
  rebuild();
  if (t.startsWith('enc:') && !ENC[Z.nid - 1].open) news('⚠️ Das Gehege braucht einen Weg direkt daneben!', '#fde68a');
  checkGoals(); save();
}
function confirmRemove(e) {
  const S = SPEC[e.sp];
  UI.menu = { title: 'Gehege abreißen?', sub: 'Die ' + S.n + ' ziehen in einen anderen Zoo.', sel: 0, items: [{ l: 'Nein', ok: () => {} }, { l: 'Ja, abreißen (+' + fmt(S.cost / 2) + ' €)', ok: () => { Z.money += Math.round(S.cost / 2); for (let i = 0; i < Z.grid.length; i++) if (Z.grid[i] === 100 + e.id) Z.grid[i] = 0; Z.enc = Z.enc.filter(q => q !== e); delete ANIM[e.id]; AU.fx('crash'); rebuild(); save(); } }] };
}
function inspect() {
  const c = cell(UI.cx, UI.cy);
  if (typeof c === 'number' && c >= 100) {
    const e = ENC[c - 100], S = SPEC[e.sp];
    const mk = () => [
      { l: () => '➕ Tier dazukaufen (' + fmt(S.per) + ' €)', ok: () => { Z.money -= S.per; e.n++; rebuild(); AU.fx('item'); checkGoals(); }, en: () => e.n < S.max && Z.money >= S.per, keep: 1 },
      { l: () => '🥕 Selbst füttern und ausmisten', ok: () => { e.food = 100; e.clean = 100; AU.fx('eat', 4); }, keep: 1 },
      { l: () => '➖ Ein Tier abgeben (+' + fmt(S.per / 2) + ' €)', ok: () => { Z.money += Math.round(S.per / 2); e.n--; rebuild(); AU.fx('back'); }, en: () => e.n > 0, keep: 1 },
      { l: () => '💥 Gehege abreißen', ok: () => confirmRemove(e) },
      { l: () => 'Schließen', ok: () => {} }];
    UI.menu = { title: S.ic + ' ' + S.n, sub: () => e.n + '/' + S.max + ' Tiere · Futter ' + Math.round(e.food) + ' % · Sauber ' + Math.round(e.clean) + ' %' + (e.open ? '' : ' · ⚠️ kein Weg!'), sel: 0, items: mk() };
  } else if (typeof c === 'string') {
    const B = BLD[c]; UI.menu = { title: B.ic + ' ' + B.n, sub: B.sell ? (B.price ? 'Preis ' + B.price + ' € · Besucher kaufen hier, wenn sie vorbeikommen' : 'Besucher müssen auch mal …') : 'Deko macht Besucher in der Nähe fröhlicher', sel: 0, items: [{ l: '💥 Abreißen (+' + fmt(B.cost / 2) + ' €)', ok: () => { UI.tool = 'abriss'; place(); UI.tool = 'look'; } }, { l: 'Schließen', ok: () => {} }] };
  } else if (c === 2) news('🎟️ Eingang: Eintritt ' + Z.fee + ' € (fair wären etwa ' + fairFee() + ' €)');
}

// ---------------------------------------------------------------- Menüs
function mainMenu() {
  UI.menu = { title: 'midnox Zoo', sel: 0, sub: () => 'Tag ' + Z.day + ' · ' + fmt(Z.money) + ' € · ' + fmt(Z.totVis) + ' Besucher insgesamt', items: [
    { l: '▶ Weiter', ok: () => {} },
    { l: '🔨 Bauen', ok: () => openBuild() },
    { l: () => '👨‍🌾 Tierpfleger: ' + Z.keepers + '  ◀ ▶  (150 €/Tag)', lr: d => { Z.keepers = clamp(Z.keepers + d, 0, 20); checkGoals(); }, keep: 1 },
    { l: () => '🎟️ Eintritt: ' + Z.fee + ' €  ◀ ▶  (fair ~' + fairFee() + ' €)', lr: d => { Z.fee = clamp(Z.fee + d, 0, 99); }, keep: 1 },
    { l: () => '⏩ Tempo: ' + (Z.speed ? Z.speed + '×' : 'Pause') + '  ◀ ▶', lr: d => { Z.speed = clamp(Z.speed + d, 0, 3); }, keep: 1 },
    { l: '🎯 Ziele', ok: () => goalsMenu() },
    { l: () => 'Ton: ' + (AU.on ? 'an' : 'aus') + ' · Musik: ' + (AU.musicOn ? 'an' : 'aus'), ok: () => { if (AU.on && AU.musicOn) AU.setMusic(false); else if (AU.on) AU.setSfx(false); else { AU.setSfx(true); AU.setMusic(true); } }, keep: 1 },
    { l: '🆕 Neuen Zoo beginnen', ok: () => { UI.menu = { title: 'Neuer Zoo?', sub: 'Dein jetziger Zoo wird gelöscht.', sel: 0, items: [{ l: 'Nein', ok: () => {} }, { l: 'Ja, neu anfangen', ok: () => { VIS = []; ANIM = {}; newZoo(); } }] }; } },
    { l: '⏻ Speichern und beenden', ok: () => { save(); try { Android.exit(); } catch (e) {} } }] };
}
function goalsMenu() {
  const it = []; for (let i = Math.max(0, Z.goal - 1); i < Math.min(GOALS.length, Z.goal + 5); i++) it.push({ l: (i < Z.goal ? '✔ ' : i === Z.goal ? '▶ ' : '· ') + GOALS[i][0] + '  (+' + fmt(GOALS[i][2]) + ' €)', ok: () => {} });
  UI.menu = { title: '🎯 Ziele', sub: Z.goal >= GOALS.length ? 'Alle Ziele geschafft! 🏆' : 'Ziel ' + (Z.goal + 1) + ' von ' + GOALS.length, sel: Math.min(1, it.length - 1), items: it.concat([{ l: 'Zurück', ok: () => mainMenu() }]) };
}
function openBuild() { UI.build = UI.build || { cat: 1, sel: 0 }; if (UI.tool !== 'look') { CATS.forEach((c, ci) => c[1].forEach((it, ii) => { if (it[0] === UI.tool) { UI.build.cat = ci; UI.build.sel = ii; } })); } UI.build.open = true; }
function buildKey(k) {
  const B = UI.build, items = CATS[B.cat][1];
  if (k === 'left' || k === 'right') { B.cat = (B.cat + (k === 'left' ? CATS.length - 1 : 1)) % CATS.length; B.sel = 0; AU.fx('move'); }
  else if (k === 'up') { B.sel = (B.sel + items.length - 1) % items.length; AU.fx('move'); }
  else if (k === 'down') { B.sel = (B.sel + 1) % items.length; AU.fx('move'); }
  else if (k === 'ok') { const it = items[B.sel]; if (it[0].startsWith('enc:') && locked(it[0].slice(4))) { AU.fx('miss'); return; } UI.tool = it[0]; B.open = false; AU.fx('ok'); }
  else if (k === 'back' || k === 'menu') { B.open = false; AU.fx('back'); }
}
function menuKey(k) {
  const m = UI.menu, its = m.items, it = its[m.sel], lab = i => typeof i.l === 'function' ? i.l() : i.l, en = i => !i.en || i.en();
  if (k === 'up') { m.sel = (m.sel + its.length - 1) % its.length; AU.fx('move'); }
  else if (k === 'down') { m.sel = (m.sel + 1) % its.length; AU.fx('move'); }
  else if ((k === 'left' || k === 'right') && it.lr) { it.lr(k === 'left' ? -1 : 1); AU.fx('tick'); }
  else if (k === 'ok') { if (!en(it) || (!it.ok && it.lr)) { AU.fx(it.lr ? 'tick' : 'miss'); return; } AU.fx('ok'); const before = UI.menu; it.ok(); if (UI.menu === before && !it.keep) UI.menu = null; }
  else if (k === 'back') { UI.menu = null; AU.fx('back'); }
  void lab;
}

// ---------------------------------------------------------------- Zeichnen
function etxt(c, s, x, y, size) { c.font = FONT(400, size); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
function drawMap() {
  const c = MX, r = RNG(7);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { c.fillStyle = (x + y) % 2 ? '#1a3a1e' : '#1d4022'; c.fillRect(x * TS, y * TS, TS, TS); for (let k = 0; k < 3; k++) { c.fillStyle = 'rgba(132,204,22,' + (0.08 + r() * 0.12) + ')'; c.fillRect(x * TS + r() * 60, y * TS + r() * 60, 3, 6); } }
  // Wege
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const v = cell(x, y); if (!walk(v)) continue; c.fillStyle = '#3b2a5e'; c.fillRect(x * TS, y * TS, TS, TS); c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(x * TS + 6, y * TS + 6, TS - 12, TS - 12);
    c.strokeStyle = 'rgba(217,70,239,.55)'; c.lineWidth = 3; c.beginPath(); for (const [dx, dy, x1, y1, x2, y2] of [[0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1]]) if (!walk(cell(x + dx, y + dy))) { c.moveTo((x + x1) * TS, (y + y1) * TS); c.lineTo((x + x2) * TS, (y + y2) * TS); } c.stroke(); }
  // Gehege
  for (const e of Z.enc) { const S = SPEC[e.sp], B = BIOME[S.b], x0 = e.x * TS + 4, y0 = e.y * TS + 4, w = e.w * TS - 8, h = e.h * TS - 8, rr2 = RNG(e.id * 31);
    rr(c, x0, y0, w, h, 14); c.fillStyle = B.g; c.fill(); c.save(); c.clip(); for (let k = 0; k < w * h / 700; k++) { c.fillStyle = B.g2; c.beginPath(); c.arc(x0 + rr2() * w, y0 + rr2() * h, 4 + rr2() * 10, 0, 7); c.fill(); }
    if (B.water) { c.fillStyle = B.water; c.beginPath(); c.ellipse(x0 + w * 0.72, y0 + h * 0.62, w * 0.24, h * 0.28, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(x0 + w * 0.66, y0 + h * 0.55, w * 0.08, h * 0.05, 0, 0, 7); c.fill(); }
    if (S.b === 'wald') for (let k = 0; k < 3; k++) etxt(c, '🌲', x0 + 20 + rr2() * (w - 40), y0 + 24 + rr2() * (h - 40), 34);
    if (S.b === 'savanne') { etxt(c, '🌳', x0 + w - 30, y0 + 30, 40); c.fillStyle = '#78716c'; c.beginPath(); c.ellipse(x0 + 34, y0 + h - 22, 22, 13, 0, 0, 7); c.fill(); }
    if (S.b === 'wiese') { c.fillStyle = '#ca8a04'; c.fillRect(x0 + w - 44, y0 + 14, 30, 22); c.fillStyle = '#a16207'; c.fillRect(x0 + w - 44, y0 + 22, 30, 3); }
    if (S.b === 'eis') { c.fillStyle = '#f8fafc'; c.beginPath(); c.moveTo(x0 + 10, y0 + h - 10); c.lineTo(x0 + 50, y0 + h - 60); c.lineTo(x0 + 90, y0 + h - 10); c.fill(); }
    c.restore();
    c.save(); c.shadowColor = B.f; c.shadowBlur = 14; c.strokeStyle = B.f; c.lineWidth = 4; rr(c, x0, y0, w, h, 14); c.stroke(); c.restore();
    c.setLineDash([2, 10]); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; rr(c, x0 + 6, y0 + 6, w - 12, h - 12, 10); c.stroke(); c.setLineDash([]);
    rr(c, x0 + 6, y0 + h - 30, 52, 26, 8); c.fillStyle = 'rgba(8,6,24,.8)'; c.fill(); etxt(c, S.ic, x0 + 32, y0 + h - 17, 18);
  }
  // Gebäude und Deko
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const v = cell(x, y); if (typeof v !== 'string') continue; const B = BLD[v];
    if (B.sell) { rr(c, x * TS + 4, y * TS + 4, TS - 8, TS - 8, 12); c.fillStyle = '#1e1145'; c.fill(); c.save(); c.shadowColor = C.pink; c.shadowBlur = 12; c.strokeStyle = C.pink; c.lineWidth = 3; c.stroke(); c.restore(); etxt(c, B.ic, x * TS + 32, y * TS + 34, 34); }
    else etxt(c, B.ic, x * TS + 32, y * TS + 30, v === 'blumen' ? 30 : 42); }
  // Eingang
  c.fillStyle = '#7c3aed'; c.fillRect(0, GATE * TS - 6, 14, TS + 12); c.fillStyle = '#db2777'; c.fillRect(TS - 14, GATE * TS - 6, 14, TS + 12);
  c.fillStyle = '#120a2e'; rr(c, 2, GATE * TS - 34, TS - 4, 30, 8); c.fill(); c.font = FONT(900, 18); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f0abfc'; c.fillText('ZOO', TS / 2, GATE * TS - 19);
  dirty = false;
}
function drawVisitor(v) {
  const t = v.nx === null ? 0 : v.p, x = (v.x + (v.nx === null ? 0 : (v.nx - v.x) * t)) * TS + 32 + v.ox, y = OY + (v.y + (v.nx === null ? 0 : (v.ny - v.y) * t)) * TS + 32 + v.oy, s = v.kid ? 0.7 : 1, bob = Math.abs(Math.sin(APP.t * 10 + v.ox)) * 3;
  X.fillStyle = 'rgba(0,0,0,.3)'; X.beginPath(); X.ellipse(x, y + 10 * s, 8 * s, 3 * s, 0, 0, 7); X.fill();
  X.fillStyle = v.col; rr(X, x - 7 * s, y - 8 * s - bob, 14 * s, 18 * s, 5 * s); X.fill();
  X.fillStyle = '#fcd9b6'; X.beginPath(); X.arc(x, y - 14 * s - bob, 6 * s, 0, 7); X.fill();
  if (v.gift) { X.fillStyle = '#f472b6'; X.fillRect(x + 6, y - 2 - bob, 7, 7); }
  if (v.bubT > 0) { X.globalAlpha = Math.min(1, v.bubT * 2); txt(v.bub, x, y - 30 - (1.6 - v.bubT) * 14, { s: 24, a: 'center' }); X.globalAlpha = 1; }
}
function stars(n) { let s = ''; for (let i = 1; i <= 5; i++) s += n >= i - 0.25 ? '★' : '☆'; return s + ' ' + String(n).replace('.', ','); }
function draw() {
  X.fillStyle = '#05060f'; X.fillRect(0, 0, W, H);
  if (dirty) drawMap(); X.drawImage(MAPC, 0, OY);
  // Tiere
  for (const e of Z.enc) { const S = SPEC[e.sp], sad = encWel(e) < 35; for (const a of ANIM[e.id] || []) { const moving = Math.hypot(a.tx - a.x, a.ty - a.y) > 2, b = moving ? Math.abs(Math.sin(APP.t * 8 + a.ph)) * 5 : Math.sin(APP.t * 2 + a.ph) * 1.5;
    X.fillStyle = 'rgba(0,0,0,.3)'; X.beginPath(); X.ellipse(a.x, a.y + S.sz * 0.38, S.sz * 0.35, S.sz * 0.1, 0, 0, 7); X.fill();
    X.save(); X.translate(a.x, a.y - b); if (a.fl) X.scale(-1, 1); txt(S.ic, 0, S.sz * 0.35, { s: S.sz, a: 'center' }); X.restore(); }
    if (sad && e.n) txt('💢', (e.x + e.w) * TS - 22, OY + e.y * TS + 30, { s: 26 + Math.sin(APP.t * 6) * 3, a: 'center' });
    if (!e.open) txt('⚠️', (e.x + e.w / 2) * TS, OY + (e.y + e.h / 2) * TS + 14, { s: 44 + Math.sin(APP.t * 5) * 4, a: 'center' }); }
  for (const f of UI.keeperFx) { f.t += 1 / 60; X.globalAlpha = Math.max(0, 1 - f.t / 2); txt('👨‍🌾', f.x, f.y - f.t * 10, { s: 34, a: 'center' }); X.globalAlpha = 1; } UI.keeperFx = UI.keeperFx.filter(f => f.t < 2);
  for (const v of VIS) drawVisitor(v);
  // Abendlicht
  if (Z.hour > 16.5) { X.fillStyle = Z.hour > 18 ? 'rgba(30,20,90,' + Math.min(0.35, (Z.hour - 18) * 0.3) + ')' : 'rgba(251,146,60,' + (Z.hour - 16.5) * 0.06 + ')'; X.fillRect(0, OY, W, GH * TS); }
  FX.draw();
  // Cursor
  const I = toolInfo(UI.tool), ok = UI.tool === 'look' || UI.tool === 'abriss' || canPlace(UI.tool, UI.cx, UI.cy), pulse = 0.6 + Math.sin(APP.t * 6) * 0.3;
  if (UI.tool.startsWith('enc:') || BLD[UI.tool]) { X.globalAlpha = 0.45; X.fillStyle = ok ? '#22c55e' : '#ef4444'; X.fillRect(UI.cx * TS, OY + UI.cy * TS, I.w * TS, I.h * TS); X.globalAlpha = 0.8; txt(I.ic, (UI.cx + I.w / 2) * TS, OY + (UI.cy + I.h / 2) * TS + 16, { s: 44, a: 'center' }); X.globalAlpha = 1; }
  X.save(); X.shadowColor = UI.tool === 'abriss' ? '#ef4444' : C.cyan; X.shadowBlur = 16; X.strokeStyle = UI.tool === 'abriss' ? '#ef4444' : ok ? C.cyan : '#ef4444'; X.globalAlpha = pulse; X.lineWidth = 4; X.strokeRect(UI.cx * TS + 2, OY + UI.cy * TS + 2, I.w * TS - 4, I.h * TS - 4); X.restore();
  // Kopfzeile
  const g = X.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#1e1145'); g.addColorStop(1, '#3b0d4a'); X.fillStyle = g; X.fillRect(0, 0, W, OY);
  X.fillStyle = C.pink; X.fillRect(0, OY - 3, W, 3);
  txt('midnox', 30, 60, { s: 44, w: 900, c: '#fff', glow: C.violet }); X.font = 'italic ' + FONT(900, 44); X.textAlign = 'left'; X.fillStyle = C.pink; X.fillText('Zoo', 190, 60);
  const hh = Math.floor(Z.hour), mm = Math.floor((Z.hour - hh) * 4) * 15;
  txt('Tag ' + Z.day + ' · ' + hh + ':' + String(mm).padStart(2, '0'), 300, 58, { s: 32, w: 800, c: '#e9d5ff' });
  txt('💰 ' + fmt(Z.money) + ' €', 640, 58, { s: 34, w: 900, c: Z.money < 0 ? '#f87171' : C.gold });
  txt('👥 ' + VIS.length, 960, 58, { s: 32, w: 800, c: '#fff' });
  txt(stars(Z.stars), 1110, 58, { s: 34, w: 900, c: C.gold });
  txt('🎟️ ' + Z.fee + ' €', 1380, 58, { s: 30, w: 800, c: '#fff' });
  txt(Z.speed ? '▶'.repeat(Z.speed) : '⏸', W - 40, 58, { s: 34, w: 900, a: 'right', c: C.cyan });
  // Fußzeile
  X.fillStyle = '#0d0a22'; X.fillRect(0, OY + GH * TS, W, H - OY - GH * TS); X.fillStyle = C.violet; X.fillRect(0, OY + GH * TS, W, 2);
  const by = OY + GH * TS + 58;
  txt(I.ic + ' ' + I.n + (I.cost ? '  ' + fmt(I.cost) + ' €' : ''), 30, by, { s: 30, w: 900, c: '#fff' });
  const c = cell(UI.cx, UI.cy); let under = '';
  if (typeof c === 'number' && c >= 100) { const e = ENC[c - 100]; under = SPEC[e.sp].ic + ' ' + e.n + ' ' + SPEC[e.sp].n + ' · Wohlbefinden ' + Math.round(encWel(e)) + ' %'; } else if (typeof c === 'string') under = BLD[c].ic + ' ' + BLD[c].n; else if (c === 2) under = '🎟️ Eingang';
  txt(under, 640, by, { s: 26, w: 700, c: '#c4b5fd' });
  txt(Z.goal < GOALS.length ? '🎯 ' + GOALS[Z.goal][0] : '🏆 Alle Ziele geschafft', W - 30, by - 14, { s: 24, w: 800, a: 'right', c: C.gold });
  txt('OK bauen · ≡ Baumenü · Zurück: Menü · ⏯ Pause · ⏩⏪ Tempo', W - 30, by + 22, { s: 20, w: 600, a: 'right', c: 'rgba(196,181,253,.7)' });
  // Meldungen
  UI.toast.forEach((t, i) => { t.t += 1 / 60; const a = Math.min(1, (6 - t.t) * 2); if (a <= 0) return; X.globalAlpha = a; X.font = FONT(800, 28); const w = X.measureText(t.s).width + 50, y = OY + 20 + i * 58; rr(X, W / 2 - w / 2, y, w, 48, 24); X.fillStyle = 'rgba(14,10,36,.9)'; X.fill(); X.strokeStyle = 'rgba(168,85,247,.6)'; X.lineWidth = 2; X.stroke(); txt(t.s, W / 2, y + 34, { s: 28, w: 800, a: 'center', c: t.c }); X.globalAlpha = 1; });
  UI.toast = UI.toast.filter(t => t.t < 6);
  if (!Z.speed && !UI.menu && !UI.panel && !(UI.build && UI.build.open)) txt('⏸ PAUSE', W / 2, OY + GH * TS / 2, { s: 90, w: 900, a: 'center', c: '#fff', glow: C.pink });
  // Überlagerungen
  if (UI.build && UI.build.open) drawBuild();
  if (UI.menu) { const m = UI.menu; drawMenuBox(m.title, m.items.map(i => typeof i.l === 'function' ? i.l() : i.l), m.sel, typeof m.sub === 'function' ? m.sub() : m.sub); const h = 150 + m.items.length * 86 + (m.sub ? 40 : 0), y0 = (H - h) / 2; m.items.forEach((it, i) => { if (it.en && !it.en()) { X.fillStyle = 'rgba(5,6,15,.6)'; rr(X, (W - 760) / 2 + 50, y0 + 120 + (m.sub ? 40 : 0) + i * 86, 660, 70, 18); X.fill(); } }); }
  if (UI.panel) drawPanel();
}
function drawBuild() {
  const B = UI.build, items = CATS[B.cat][1], pw = 1100, ph = 150 + items.length * 56 + 40, x0 = (W - pw) / 2, y0 = Math.max(100, (H - ph) / 2);
  X.fillStyle = 'rgba(5,6,15,.6)'; X.fillRect(0, 0, W, H);
  rr(X, x0, y0, pw, ph, 28); X.fillStyle = '#120f2e'; X.fill(); X.save(); X.strokeStyle = C.violet; X.lineWidth = 3; X.shadowColor = C.violet; X.shadowBlur = 24; X.stroke(); X.restore();
  CATS.forEach((c, i) => { const tw = pw / CATS.length, on = i === B.cat; if (on) { rr(X, x0 + 20 + i * (tw - 10), y0 + 20, tw - 30, 60, 18); const g = X.createLinearGradient(x0, 0, x0 + pw, 0); g.addColorStop(0, '#7c3aed'); g.addColorStop(1, '#db2777'); X.fillStyle = g; X.fill(); } txt(c[0], x0 + 20 + i * (tw - 10) + (tw - 30) / 2, y0 + 62, { s: 30, w: on ? 900 : 600, a: 'center', c: on ? '#fff' : '#a5a3d6' }); });
  items.forEach((it, i) => { const y = y0 + 110 + i * 56, on = i === B.sel, lk = it[0].startsWith('enc:') ? locked(it[0].slice(4)) : null, poor = Z.money < it[3];
    if (on) { rr(X, x0 + 30, y, pw - 60, 50, 14); X.fillStyle = '#2e1065'; X.fill(); X.strokeStyle = C.cyan; X.lineWidth = 2; X.stroke(); }
    X.globalAlpha = lk ? 0.4 : 1; txt(it[1], x0 + 70, y + 37, { s: 32, a: 'center' }); txt(it[2], x0 + 110, y + 36, { s: 26, w: on ? 800 : 600, c: '#fff' });
    txt(lk ? '🔒 ' + lk : it[3] ? fmt(it[3]) + ' €' : '', x0 + pw - 50, y + 36, { s: 26, w: 800, a: 'right', c: lk ? '#a5a3d6' : poor ? '#f87171' : C.gold }); X.globalAlpha = 1; });
  txt('◀ ▶ Kategorie · ▲ ▼ wählen · OK nehmen · Zurück schließen', W / 2, y0 + ph - 18, { s: 22, w: 600, a: 'center', c: '#a5a3d6' });
}
function drawPanel() {
  const P = UI.panel, pw = 820, ph = 170 + P.rows.length * 52 + P.extra.length * 44 + 60, x0 = (W - pw) / 2, y0 = (H - ph) / 2;
  X.fillStyle = 'rgba(5,6,15,.7)'; X.fillRect(0, 0, W, H); rr(X, x0, y0, pw, ph, 28); X.fillStyle = '#120f2e'; X.fill(); X.save(); X.strokeStyle = C.pink; X.lineWidth = 3; X.shadowColor = C.pink; X.shadowBlur = 24; X.stroke(); X.restore();
  txt(P.title, W / 2, y0 + 80, { s: 52, w: 900, a: 'center', c: '#fff' });
  P.rows.forEach((r, i) => { const y = y0 + 150 + i * 52, last = i === P.rows.length - 1 && r[0] === 'Ergebnis'; if (last) { X.fillStyle = 'rgba(255,255,255,.2)'; X.fillRect(x0 + 60, y - 38, pw - 120, 2); } txt(r[0], x0 + 70, y, { s: 30, w: last ? 900 : 600, c: '#e9d5ff' }); txt(r[1], x0 + pw - 70, y, { s: 30, w: 900, a: 'right', c: r[1][0] === '−' || r[1][0] === '-' ? '#f87171' : r[1][0] === '+' || last ? C.gold : '#fff' }); });
  P.extra.forEach((s, i) => txt(s, W / 2, y0 + 150 + P.rows.length * 52 + 10 + i * 44, { s: 28, w: 700, a: 'center', c: '#f0abfc' }));
  txt('OK weiter', W / 2, y0 + ph - 30, { s: 28, w: 800, a: 'center', c: C.cyan });
}

// ---------------------------------------------------------------- Szene
const ZOO = {
  enter() { load(); AU.play('frog'); if (Z.day === 1 && Z.enc.length === 0) setTimeout(() => { news('Willkommen im midnox Zoo! 🦁'); news('≡ oder Zurück öffnet das Menü – bau dein erstes Gehege an den Weg.'); }, 500); },
  key(k, rep) {
    if (UI.panel) { if (k === 'ok' && !rep) { const p = UI.panel; UI.panel = null; AU.fx('ok'); p.ok(); } return; }
    if (UI.menu) return menuKey(k);
    if (UI.build && UI.build.open) return buildKey(k);
    if (['up', 'down', 'left', 'right'].includes(k)) {
      const I = toolInfo(UI.tool); UI.cx = clamp(UI.cx + (k === 'right') - (k === 'left'), 0, GW - I.w); UI.cy = clamp(UI.cy + (k === 'down') - (k === 'up'), 0, GH - I.h);
      if (HELD.ok && (UI.tool === 'weg' || UI.tool === 'abriss' && cell(UI.cx, UI.cy) === 1)) place(true); else if (!rep) AU.fx('move');
    }
    else if (k === 'ok') { if (!rep) place(); }
    else if (k === 'menu') { openBuild(); AU.fx('ok'); }
    else if (k === 'back') { if (UI.tool !== 'look') { UI.tool = 'look'; AU.fx('back'); } else { mainMenu(); AU.fx('ok'); } }
    else if (k === 'playpause') { Z.speed = Z.speed ? 0 : (UI.lastSpeed || 1); if (Z.speed) UI.lastSpeed = Z.speed; AU.fx('tick'); }
    else if (k === 'ff' || k === 'rew') { Z.speed = clamp((Z.speed || 0) + (k === 'ff' ? 1 : -1), 1, 3); UI.lastSpeed = Z.speed; AU.fx('tick'); }
  },
  update(dt) { update(dt); },
  draw() { draw(); },
};
window.APP_PAUSE = () => { if (Z) save(); AU.suspend(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && Z) save(); });
APP.go(ZOO);
