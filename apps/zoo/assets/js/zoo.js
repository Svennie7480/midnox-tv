// midnox Zoo – bau deinen eigenen Zoo
'use strict';
const TS = 64, GW = 56, GH = 32, OY = 88, VIEWH = 896, GATE = 16, PW = 14, PH = 8, PX = GW / PW, PY = GH / PH;
const BIOME = {
  wiese: { g: '#3f6212', g2: '#4d7c0f', f: '#a3e635' },
  eis: { g: '#94a3b8', g2: '#cbd5e1', f: '#22d3ee', water: '#0ea5e9' },
  savanne: { g: '#92400e', g2: '#b45309', f: '#fb923c' },
  wald: { g: '#14532d', g2: '#166534', f: '#4ade80' },
  wasser: { g: '#115e59', g2: '#0f766e', f: '#2dd4bf', water: '#0891b2' },
  wueste: { g: '#a16207', g2: '#ca8a04', f: '#fde047' },
  aqua: { g: '#075985', g2: '#0369a1', f: '#38bdf8' },
  haus: { g: '#1e1b4b', g2: '#312e81', f: '#c084fc' },
};
// need: s = Sterne, v = Besucher insgesamt · breed: Nachwuchs-Chance (0 = nie)
const SPEC = {
  ziege: { n: 'Ziegen', ic: '🐐', b: 'wiese', w: 4, h: 3, cost: 800, per: 150, max: 8, app: 3, food: 4, sz: 40, need: {} },
  hirsch: { n: 'Hirsche', ic: '🦌', b: 'wiese', w: 4, h: 3, cost: 1000, per: 200, max: 8, app: 4, food: 5, sz: 46, need: { v: 20 } },
  kanguru: { n: 'Kängurus', ic: '🦘', b: 'wiese', w: 4, h: 3, cost: 1400, per: 300, max: 8, app: 5, food: 6, sz: 44, need: { v: 40 } },
  papagei: { n: 'Papageien', ic: '🦜', b: 'wald', w: 3, h: 3, cost: 1600, per: 250, max: 10, app: 5, food: 3, sz: 36, need: { v: 80 } },
  pinguin: { n: 'Pinguine', ic: '🐧', b: 'eis', w: 4, h: 3, cost: 1800, per: 350, max: 12, app: 6, food: 6, sz: 38, need: { s: 2.5 } },
  eule: { n: 'Eulen', ic: '🦉', b: 'wald', w: 3, h: 3, cost: 2000, per: 400, max: 6, app: 6, food: 4, sz: 36, need: { v: 150 } },
  zebra: { n: 'Zebras', ic: '🦓', b: 'savanne', w: 5, h: 3, cost: 2600, per: 500, max: 8, app: 8, food: 8, sz: 46, need: { s: 3 } },
  wolf: { n: 'Wölfe', ic: '🐺', b: 'wald', w: 5, h: 3, cost: 3200, per: 700, max: 6, app: 9, food: 9, sz: 44, need: { s: 3, v: 200 } },
  affe: { n: 'Affen', ic: '🐒', b: 'wald', w: 4, h: 3, cost: 3000, per: 600, max: 10, app: 10, food: 8, sz: 42, need: { s: 3, v: 250 } },
  kamel: { n: 'Kamele', ic: '🐫', b: 'wueste', w: 5, h: 3, cost: 3500, per: 700, max: 6, app: 9, food: 9, sz: 52, need: { s: 3, v: 300 } },
  krokodil: { n: 'Krokodile', ic: '🐊', b: 'wasser', w: 4, h: 3, cost: 4500, per: 1000, max: 5, app: 12, food: 10, sz: 46, need: { s: 3, v: 400 } },
  nilpferd: { n: 'Nilpferde', ic: '🦛', b: 'wasser', w: 5, h: 4, cost: 4500, per: 1000, max: 5, app: 12, food: 14, sz: 54, need: { s: 3, v: 500 } },
  giraffe: { n: 'Giraffen', ic: '🦒', b: 'savanne', w: 5, h: 4, cost: 5000, per: 1100, max: 6, app: 13, food: 14, sz: 58, need: { s: 3.5, v: 600 } },
  koala: { n: 'Koalas', ic: '🐨', b: 'wald', w: 3, h: 3, cost: 6000, per: 1500, max: 4, app: 14, food: 10, sz: 40, need: { s: 3.5, v: 800 } },
  baer: { n: 'Braunbären', ic: '🐻', b: 'wald', w: 5, h: 4, cost: 6000, per: 1400, max: 4, app: 15, food: 16, sz: 52, need: { s: 3.5, v: 900 } },
  nashorn: { n: 'Nashörner', ic: '🦏', b: 'savanne', w: 5, h: 4, cost: 8000, per: 2000, max: 4, app: 17, food: 20, sz: 56, need: { s: 3.5, v: 1200 } },
  loewe: { n: 'Löwen', ic: '🦁', b: 'savanne', w: 5, h: 4, cost: 7500, per: 1800, max: 6, app: 17, food: 20, sz: 52, need: { s: 3.5, v: 1500 } },
  tiger: { n: 'Tiger', ic: '🐅', b: 'wald', w: 5, h: 4, cost: 9000, per: 2400, max: 4, app: 19, food: 22, sz: 50, need: { s: 4, v: 2000 } },
  gorilla: { n: 'Gorillas', ic: '🦍', b: 'wald', w: 5, h: 4, cost: 10000, per: 2600, max: 6, app: 20, food: 20, sz: 52, need: { s: 4, v: 2500 } },
  elefant: { n: 'Elefanten', ic: '🐘', b: 'savanne', w: 6, h: 4, cost: 10000, per: 2500, max: 6, app: 21, food: 26, sz: 62, need: { s: 4, v: 3000 } },
  panda: { n: 'Pandas', ic: '🐼', b: 'wald', w: 4, h: 4, cost: 14000, per: 4000, max: 3, app: 26, food: 20, sz: 52, need: { s: 4.5, v: 5000 }, breed: 0.6 },
  // Häuser (Tiergruppen statt einzelner Tiere)
  schmetterling: { n: 'Schmetterlingshaus', ic: '🦋', ics: ['🦋', '🐝', '🐞'], b: 'haus', w: 3, h: 3, cost: 6000, per: 800, max: 5, app: 9, food: 4, sz: 34, need: { v: 400 }, house: 1, breed: 0 },
  reptil: { n: 'Reptilienhaus', ic: '🦎', ics: ['🦎', '🐍', '🐢', '🐊'], b: 'haus', w: 4, h: 3, cost: 9000, per: 1200, max: 6, app: 12, food: 8, sz: 38, need: { s: 3, v: 700 }, house: 1, breed: 0 },
  aquarium: { n: 'Aquarium', ic: '🐠', ics: ['🐠', '🐟', '🐡', '🦈', '🐙'], b: 'aqua', w: 5, h: 4, cost: 15000, per: 2000, max: 8, app: 18, food: 15, sz: 38, need: { s: 3.5, v: 1500 }, house: 1, breed: 0 },
  delfin: { n: 'Delfinarium', ic: '🐬', ics: ['🐬'], b: 'aqua', w: 7, h: 5, cost: 40000, per: 8000, max: 6, app: 40, food: 40, sz: 56, need: { s: 4.5, v: 6000 }, house: 1, breed: 0.4 },
};
const BLD = {
  kiosk: { n: 'Imbiss', ic: '🍔', cost: 500, sell: 'hu', price: 6, up: 20 },
  trinken: { n: 'Getränke', ic: '🥤', cost: 350, sell: 'th', price: 4, up: 15 },
  eisdiele: { n: 'Eisdiele', ic: '🍦', cost: 600, sell: 'th', price: 4, up: 20, fun: 5 },
  wc: { n: 'Toilette', ic: '🚻', cost: 450, sell: 'wc', price: 0, up: 25 },
  souvenir: { n: 'Souvenirladen', ic: '🎁', cost: 900, sell: 'gift', price: 12, up: 30 },
  muell: { n: 'Mülleimer', ic: '🗑️', cost: 50, bin: 1, up: 2 },
  restaurant: { n: 'Restaurant', ic: '🍝', cost: 4000, sell: 'hu', price: 14, up: 80, fun: 8, w: 2, h: 2, need: { s: 3 } },
  cafe: { n: 'Café', ic: '☕', cost: 2500, sell: 'th', price: 6, up: 50, fun: 6, w: 2, h: 2, need: { v: 300 } },
  baum: { n: 'Baum', ic: '🌳', cost: 40, deco: 2 },
  palme: { n: 'Palme', ic: '🌴', cost: 60, deco: 2 },
  blumen: { n: 'Blumenbeet', ic: '🌷', cost: 30, deco: 1.5 },
  bank: { n: 'Parkbank', ic: '🛋️', cost: 80, deco: 2.5 },
  statue: { n: 'Statue', ic: '🗿', cost: 400, deco: 4 },
  brunnen: { n: 'Springbrunnen', ic: '⛲', cost: 700, deco: 6 },
  spielplatz: { n: 'Spielplatz', ic: '🎠', cost: 3000, deco: 5, up: 30, w: 2, h: 2, need: { v: 200 } },
};
const SHOPS = ['kiosk', 'trinken', 'eisdiele', 'souvenir', 'restaurant', 'cafe'];
const ADS = [['📄 Flyer verteilen', 1000, 1.3, 3], ['📻 Radiowerbung', 4000, 1.6, 4], ['📺 Fernsehspot', 15000, 2.2, 5]];
const binfo = k => BLD[k] ? Object.assign({ w: 1, h: 1 }, BLD[k]) : null;
const CATS = [
  ['Werkzeug', [['look', '🔍', 'Ansehen', 0], ['weg', '🟪', 'Weg (OK halten zum Ziehen)', 10], ['abriss', '💥', 'Abreißen', 0], ['land', '🗺️', 'Gelände kaufen', 0]]],
  ['Gehege', Object.keys(SPEC).filter(k => !SPEC[k].house).map(k => ['enc:' + k, SPEC[k].ic, SPEC[k].n + ' (' + SPEC[k].w + '×' + SPEC[k].h + ')', SPEC[k].cost])],
  ['Häuser', Object.keys(SPEC).filter(k => SPEC[k].house).map(k => ['enc:' + k, SPEC[k].ic, SPEC[k].n + ' (' + SPEC[k].w + '×' + SPEC[k].h + ')', SPEC[k].cost])],
  ['Stände', ['kiosk', 'trinken', 'eisdiele', 'wc', 'souvenir', 'muell', 'restaurant', 'cafe'].map(k => [k, BLD[k].ic, BLD[k].n + (BLD[k].w ? ' (2×2)' : ''), BLD[k].cost])],
  ['Deko', ['baum', 'palme', 'blumen', 'bank', 'statue', 'brunnen', 'spielplatz'].map(k => [k, BLD[k].ic, BLD[k].n + (BLD[k].w ? ' (2×2)' : ''), BLD[k].cost])],
];
const has = k => Z.enc.some(e => e.sp === k && e.n > 0);
const GOALS = [
  ['Baue ein Gehege direkt an den Weg', () => openEnc().length >= 1, 500],
  ['Stelle einen Tierpfleger ein', () => Z.keepers >= 1, 300],
  ['Baue einen Imbiss', () => HAS.hu, 300],
  ['Empfange 50 Besucher', () => Z.totVis >= 50, 800],
  ['Baue eine Toilette', () => HAS.wc, 300],
  ['Halte 3 Tierarten', () => speciesCount() >= 3, 1200],
  ['Stelle Mülleimer auf und einen Hausmeister ein', () => Z.janitors >= 1 && Z.grid.includes('muell'), 600],
  ['Erreiche 3 Sterne', () => Z.stars >= 3, 1500],
  ['Kaufe neues Gelände dazu', () => Z.landBought >= 1, 3000],
  ['Empfange 300 Besucher', () => Z.totVis >= 300, 2500],
  ['Baue ein Gehege auf Stufe 2 aus', () => Z.enc.some(e => (e.lv || 1) >= 2), 2000],
  ['Halte 6 Tierarten', () => speciesCount() >= 6, 3000],
  ['Eröffne ein Restaurant', () => Z.grid.some(c => typeof c === 'string' && bk(c) === 'restaurant'), 3000],
  ['Erreiche 4 Sterne', () => Z.stars >= 4, 5000],
  ['Eröffne ein Aquarium', () => has('aquarium'), 6000],
  ['Halte Elefanten', () => has('elefant'), 6000],
  ['Empfange 3.000 Besucher', () => Z.totVis >= 3000, 8000],
  ['Halte 12 Tierarten', () => speciesCount() >= 12, 10000],
  ['Halte Pandas', () => has('panda'), 10000],
  ['Panda-Nachwuchs!', () => Z.pandaBaby, 15000],
  ['Kaufe das ganze Gelände', () => Z.land.every(Boolean), 20000],
  ['Eröffne ein Delfinarium', () => has('delfin'), 20000],
  ['Erreiche 5 Sterne – Zoo-Legende!', () => Z.stars >= 5, 25000],
  ['Empfange 20.000 Besucher', () => Z.totVis >= 20000, 50000],
];

// ---------------------------------------------------------------- Zustand
let Z = null, VIS = [], ANIM = {}, ADJ = [], HAS = {}, ENC = {}, dirty = true;
const MAPC = document.createElement('canvas'); MAPC.width = GW * TS; MAPC.height = GH * TS; const MX = MAPC.getContext('2d');
function bk(c) { const i = c.indexOf(':'); return i < 0 ? c : c.slice(0, i); }
function newZoo() {
  Z = { ver: 2, money: 15000, day: 1, hour: 9, fee: 8, keepers: 0, janitors: 0, grid: new Array(GW * GH).fill(0), enc: [], nid: 1, totVis: 0, stars: 2, happy: [], goal: 0, speed: 1, today: null, land: new Array(PX * PY).fill(false), landBought: 0, prices: {}, loan: 0, ad: null, litter: {}, pandaBaby: false };
  for (const [px, py] of [[0, 1], [1, 1], [0, 2], [1, 2]]) Z.land[py * PX + px] = true;
  for (let x = 0; x <= 8; x++) Z.grid[GATE * GW + x] = 1; Z.grid[GATE * GW] = 2;
  for (let i = 0; i < 160; i++) { const x = 2 + Math.floor(Math.random() * (GW - 3)), y = Math.floor(Math.random() * GH); if (Z.grid[y * GW + x] === 0 && Math.abs(y - GATE) > 1) Z.grid[y * GW + x] = Math.random() < 0.7 ? 'baum' : Math.random() < 0.5 ? 'blumen' : 'palme'; }
  resetDay(); rebuild(); save(); UI.cx = 4; UI.cy = GATE; UI.camInit = false;
}
// alter Spielstand (30×14) → neues großes Gelände
function migrate(o) {
  const n = { ver: 2, money: o.money, day: o.day, hour: 9, fee: o.fee, keepers: o.keepers || 0, janitors: 0, grid: new Array(GW * GH).fill(0), enc: o.enc, nid: o.nid, totVis: o.totVis, stars: o.stars, happy: o.happy || [], goal: 0, speed: o.speed || 1, land: new Array(PX * PY).fill(false), landBought: 0, prices: {}, loan: 0, ad: null, litter: {}, pandaBaby: false };
  for (let y = 0; y < 14; y++) for (let x = 0; x < 30; x++) n.grid[(y + 9) * GW + x] = o.grid[y * 30 + x];
  for (const e of n.enc) { e.y += 9; e.lv = 1; }
  for (let py = 1; py <= 2; py++) for (let px = 0; px <= 2; px++) n.land[py * PX + px] = true;
  return n;
}
function resetDay() { Z.today = { fee: 0, shop: 0, vis: 0, births: [], buys: {} }; }
function save() { META.set('zoo_state', Z); }
function load() { let s = META.get('zoo_state', null); if (!s) return newZoo(); if (!s.ver) s = migrate(s); Z = s; Z.hour = 9; resetDay(); for (const e of Z.enc) e.lv = e.lv || 1; rebuild(); UI.cx = 4; UI.cy = GATE; UI.camInit = false; }
const cell = (x, y) => x < 0 || y < 0 || x >= GW || y >= GH ? -1 : Z.grid[y * GW + x];
const walk = c => c === 1 || c === 2;
const owned = (x, y) => x >= 0 && y >= 0 && x < GW && y < GH && Z.land[Math.floor(y / PH) * PX + Math.floor(x / PW)];
const price = k => Z.prices[k] != null ? Z.prices[k] : BLD[k].price;
function encMax(e) { const S = SPEC[e.sp]; return S.max + ((e.lv || 1) - 1) * Math.ceil(S.max / 2); }
function encWel(e) { return e.n ? (e.food + e.clean) / 2 : 0; }
function encAppeal(e) { return e.n ? SPEC[e.sp].app * Math.pow(e.n, 0.7) * (1 + 0.2 * ((e.lv || 1) - 1)) * (0.3 + 0.7 * encWel(e) / 100) : 0; }
function openEnc() { return Z.enc.filter(e => e.open); }
function speciesCount() { return new Set(Z.enc.filter(e => e.n > 0).map(e => e.sp)).size; }
function totalAppeal() { return openEnc().reduce((a, e) => a + encAppeal(e), 0); }
function fairFee() { return Math.round(5 + totalAppeal() * 0.08); }
function lockTxt(n) { if (!n) return null; if (n.s && Z.stars < n.s) return 'ab ' + n.s.toString().replace('.', ',') + ' ★'; if (n.v && Z.totVis < n.v) return 'ab ' + fmt(n.v) + ' Besuchern'; return null; }
function locked(t) { return t.startsWith('enc:') ? lockTxt(SPEC[t.slice(4)].need) : BLD[t] ? lockTxt(BLD[t].need) : null; }
function landPrice() { return Math.round(6000 * Math.pow(1.45, Z.landBought) / 500) * 500; }
function canBuyPlot(px, py) { if (Z.land[py * PX + px]) return false; return DIRS.some(([dx, dy]) => { const x = px + dx, y = py + dy; return x >= 0 && y >= 0 && x < PX && y < PY && Z.land[y * PX + x]; }); }
function maxLoan() { return 20000 + Math.floor(Z.stars) * 20000; }

// Nachbarschaften neu berechnen (was sieht man von welchem Wegfeld aus)
function rebuild() {
  ENC = {}; for (const e of Z.enc) { ENC[e.id] = e; e.open = false; }
  HAS = {}; ADJ = new Array(GW * GH).fill(null);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) {
    if (!walk(cell(x, y))) continue; const a = { enc: [], sell: {}, deco: 0, bin: 0 };
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { const c = cell(x + dx, y + dy);
      if (typeof c === 'number' && c >= 100) { const id = c - 100; if (!a.enc.includes(id)) a.enc.push(id); if (ENC[id]) ENC[id].open = true; }
      else if (typeof c === 'string') { const k = bk(c), b = BLD[k]; if (b.sell && (Math.abs(dx) + Math.abs(dy) === 1)) { const cur = a.sell[b.sell]; if (!cur || (BLD[cur].fun || 0) < (b.fun || 0)) a.sell[b.sell] = k; HAS[b.sell] = 1; } if (b.deco) a.deco += b.deco; if (b.bin) a.bin = 1; } }
    ADJ[y * GW + x] = a;
  }
  for (const e of Z.enc) { if (!ANIM[e.id]) ANIM[e.id] = []; const A = ANIM[e.id]; while (A.length < e.n) A.push(newAnim(e, A.length)); A.length = e.n; }
  dirty = true;
}
function newAnim(e, i) { const S = SPEC[e.sp], x = (e.x + 0.5 + Math.random() * (e.w - 1)) * TS, y = (e.y + 0.6 + Math.random() * (e.h - 1.1)) * TS; return { x, y, tx: x, ty: y, w: Math.random() * 3, fl: Math.random() < 0.5, ph: Math.random() * 6, ic: S.ics ? S.ics[(i || 0) % S.ics.length] : S.ic }; }

// Breitensuche: erster Schritt zum nächsten Feld, das pred erfüllt
const BQ = new Int16Array(GW * GH), BF = new Int16Array(GW * GH), BS = new Int32Array(GW * GH); let bstamp = 0;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]];
function bfsStep(sx, sy, pred) {
  const s = sy * GW + sx; if (pred(s)) return 'here'; bstamp++; let h = 0, t = 0; BQ[t++] = s; BS[s] = bstamp; BF[s] = -1;
  while (h < t) { const i = BQ[h++], x = i % GW, y = (i / GW) | 0;
    for (const [dx, dy] of DIRS) { const nx = x + dx, ny = y + dy; if (nx < 0 || ny < 0 || nx >= GW || ny >= GH) continue; const j = ny * GW + nx; if (BS[j] === bstamp || !walk(Z.grid[j])) continue; BS[j] = bstamp; BF[j] = BF[i] === -1 ? j : BF[i]; if (pred(j)) return { x: BF[j] % GW, y: (BF[j] / GW) | 0 }; BQ[t++] = j; } }
  return null;
}

// ---------------------------------------------------------------- Besucher
const SHIRT = ['#f43f5e', '#3b82f6', '#22c55e', '#eab308', '#a855f7', '#f97316', '#06b6d4', '#ec4899', '#ffffff'];
function spawn() {
  const fr = Z.fee / Math.max(1, fairFee()), mood = 78 - (fr > 1 ? (fr - 1) * 45 : -(1 - fr) * 10);
  VIS.push({ x: 0, y: GATE, nx: null, ny: null, px: -1, py: -1, p: 0, ox: (Math.random() - 0.5) * 26, oy: (Math.random() - 0.5) * 26, col: SHIRT[Math.floor(Math.random() * SHIRT.length)], kid: Math.random() < 0.3, hu: Math.random() * 40, th: Math.random() * 40, wc: Math.random() * 30, happy: clamp(mood, 20, 90), seen: new Set(), t: 0, money: 20 + Math.random() * 60, leave: false, gift: false, trash: 0, bub: null, bubT: 0, sp: 0.9 + Math.random() * 0.4 });
  Z.money += Z.fee; Z.today.fee += Z.fee; Z.today.vis++; Z.totVis++;
}
function bubble(v, s) { v.bub = s; v.bubT = 1.6; }
function buy(v, k, need) {
  const B = BLD[k], pr = price(k), r = pr / Math.max(1, B.price);
  if (v.money < pr) return false;
  if (Math.random() > clamp(1.25 - 0.45 * r, 0.04, 1)) { if (need !== 'gift') v[need] *= 0.8; if (r > 1.5) { v.happy -= 2; bubble(v, '💸'); } return false; }
  v.money -= pr; const p = Math.round(pr - B.price * 0.4); Z.money += p; Z.today.shop += p; Z.today.buys[k] = (Z.today.buys[k] || 0) + 1;
  if (need !== 'gift') v[need] = 0;
  v.happy = clamp(v.happy + 3 + (B.fun || 0) - Math.max(0, (r - 1) * 6), 0, 100); bubble(v, B.ic);
  if (need === 'hu' || need === 'th') v.trash = 0.8 + Math.random(); return true;
}
function arrive(v) {
  const i = v.y * GW + v.x, a = ADJ[i]; if (!a) return;
  for (const id of a.enc) if (!v.seen.has(id) && ENC[id]) { const e = ENC[id]; v.seen.add(id); if (!e.n) continue; const ap = encAppeal(e), w = encWel(e); v.happy = clamp(v.happy + 3 + ap * 0.45 - (w < 35 ? 10 : 0), 0, 100); bubble(v, w < 35 ? '😟' : ap > 18 ? '😍' : '😊'); }
  for (const need of ['hu', 'th']) if (a.sell[need] && v[need] > 40) buy(v, a.sell[need], need);
  if (a.sell.wc && v.wc > 35) { v.wc = 0; v.happy = clamp(v.happy + 3, 0, 100); bubble(v, '🚻'); }
  if (a.sell.gift && !v.gift && v.happy > 55 && Math.random() < 0.6) { if (buy(v, a.sell.gift, 'gift')) v.gift = true; }
  if (a.bin && v.trash > 0) v.trash = 0;
  const L = Z.litter[i]; if (L) v.happy = clamp(v.happy - L * 1.2, 0, 100);
  if (a.deco) v.happy = clamp(v.happy + a.deco * 0.12, 0, 100);
}
function exitVis(v) { v.gone = true; Z.happy.push(Math.round(v.happy)); if (Z.happy.length > 80) Z.happy.shift(); }
function decide(v) {
  const i = v.y * GW + v.x;
  if (!walk(Z.grid[i])) return exitVis(v);
  if (Z.hour >= 18.4 || v.t > 7 || v.happy < 12) v.leave = true;
  let st = null;
  if (!v.leave) {
    const need = v.wc > 75 ? 'wc' : v.hu > 65 ? 'hu' : v.th > 65 ? 'th' : null;
    if (need && HAS[need]) { st = bfsStep(v.x, v.y, j => ADJ[j] && ADJ[j].sell[need]); if (st === 'here') st = null; }
    if (!st && Math.random() < 0.12) { const nb = DIRS.map(([dx, dy]) => ({ x: v.x + dx, y: v.y + dy })).filter(p => walk(cell(p.x, p.y)) && !(p.x === v.px && p.y === v.py)); if (nb.length) st = nb[Math.floor(Math.random() * nb.length)]; }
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
    if (v.trash > 0) { v.trash -= dtH; if (v.trash <= 0) { const j = v.y * GW + v.x; if (walk(Z.grid[j])) Z.litter[j] = Math.min(3, (Z.litter[j] || 0) + 1); } }
    v.bubT = Math.max(0, v.bubT - dt);
    if (v.nx === null) { decide(v); if (v.gone || v.nx === null) continue; }
    v.p += dt * 1.6 * v.sp * Z.speed;
    if (v.p >= 1) { v.px = v.x; v.py = v.y; v.x = v.nx; v.y = v.ny; v.nx = null; if (!walk(cell(v.x, v.y))) { exitVis(v); continue; } arrive(v); decide(v); }
  }
  VIS = VIS.filter(v => !v.gone);
}

// ---------------------------------------------------------------- Simulation
const UI = { cx: 4, cy: GATE, tool: 'look', menu: null, build: null, toast: [], panel: null, hourAcc: 0, spawnAcc: 0, saveT: 0, keeperFx: [], zoom: 1, cam: { x: 0, y: 0 }, camInit: false };
function news(s, col) { UI.toast.push({ s, t: 0, c: col || '#fff' }); if (UI.toast.length > 4) UI.toast.shift(); }
function litterTotal() { let n = 0; for (const k in Z.litter) n += Z.litter[k]; return n; }
function hourly() {
  for (const e of Z.enc) { if (!e.n) continue; const lv = 1 - 0.15 * ((e.lv || 1) - 1); e.food = clamp(e.food - (6 + e.n * 1.4) * lv, 0, 100); e.clean = clamp(e.clean - (3 + e.n * 1.1) * lv, 0, 100); }
  const list = Z.enc.filter(e => e.n && (e.food < 85 || e.clean < 85)).sort((a, b) => Math.min(a.food, a.clean) - Math.min(b.food, b.clean));
  for (let k = 0; k < Z.keepers * 2 && k < list.length; k++) { const e = list[k]; e.food = 100; e.clean = clamp(e.clean + 70, 0, 100); UI.keeperFx.push({ x: (e.x + e.w / 2) * TS, y: (e.y + 0.4) * TS, t: 0, ic: '👨‍🌾' }); }
  // Hausmeister sammeln Müll
  const lit = Object.keys(Z.litter).sort((a, b) => Z.litter[b] - Z.litter[a]);
  for (let k = 0; k < Z.janitors * 10 && k < lit.length; k++) { const j = +lit[k]; delete Z.litter[j]; if (k < 3) UI.keeperFx.push({ x: (j % GW + 0.5) * TS, y: Math.floor(j / GW) * TS, t: 0, ic: '🧹' }); }
  for (const e of Z.enc) if (e.n && encWel(e) < 30 && !e.warned) { e.warned = 1; news('😟 Die ' + SPEC[e.sp].n + ' brauchen Futter – mehr Tierpfleger einstellen!', '#fca5a5'); }
  for (const e of Z.enc) if (encWel(e) >= 50) e.warned = 0;
  if (litterTotal() > 25 && !Z.today.litterWarn) { Z.today.litterWarn = 1; news('🗑️ Überall liegt Müll – Mülleimer aufstellen und Hausmeister einstellen!', '#fde68a'); }
  calcStars(); checkGoals();
}
function calcStars() {
  const hp = Z.happy.length ? Z.happy.reduce((a, b) => a + b, 0) / Z.happy.length : 60;
  const en = Z.enc.filter(e => e.n), wel = en.length ? en.reduce((a, e) => a + encWel(e), 0) / en.length : 50;
  const s = hp / 100 * 2 + wel / 100 * 1 + Math.min(1, totalAppeal() / 600) * 1.3 + Math.min(1, speciesCount() / 16) * 0.9 - Math.min(0.5, litterTotal() / 80);
  Z.stars = clamp(Math.round(s * 2) / 2, 0.5, 5);
}
function checkGoals() {
  while (Z.goal < GOALS.length && GOALS[Z.goal][1]()) { const g = GOALS[Z.goal]; Z.money += g[2]; Z.goal++; AU.fx('level'); news('🎯 Ziel geschafft: ' + g[0] + '  +' + fmt(g[2]) + ' €', C.gold); }
}
function endDay() {
  const T = Z.today, keep = Z.keepers * 150 + Z.janitors * 120, food = Z.enc.reduce((a, e) => a + e.n * SPEC[e.sp].food, 0);
  let up = Z.enc.reduce((a, e) => a + 25 * (e.lv || 1) + (SPEC[e.sp].house ? 100 : 0), 0); Z.grid.forEach((c, i) => { if (typeof c === 'string') { const k = bk(c); if (c.indexOf(':') < 0 || +c.slice(c.indexOf(':') + 1) === i) up += BLD[k].up || 0; } });
  const zins = Math.round(Z.loan * 0.01);
  Z.money -= keep + food + up + zins;
  for (const e of Z.enc) { const S = SPEC[e.sp], ch = 0.3 * (S.breed == null ? 1 : S.breed) * (1 + 0.15 * ((e.lv || 1) - 1)); if (e.n >= 2 && e.n < encMax(e) && encWel(e) > 70 && Math.random() < ch) { e.n++; T.births.push(S.ic + ' Nachwuchs bei den ' + S.n + '!'); if (e.sp === 'panda') Z.pandaBaby = true; } }
  if (Z.ad) { Z.ad.d--; if (Z.ad.d <= 0) { T.births.push('📣 Die Werbekampagne ist vorbei.'); Z.ad = null; } }
  rebuild(); calcStars(); checkGoals();
  if (window.MIDNOX_SCORE) { window.MIDNOX_SCORE('besucher', Z.totVis, 'Besucher insgesamt'); window.MIDNOX_SCORE('sterne', Z.stars * 10, 'Zoo-Bewertung (Sterne × 10)'); }
  const sold = SHOPS.filter(k => T.buys[k]).map(k => BLD[k].ic + ' ' + T.buys[k]).join('   ');
  const rows = [['👥 Besucher', fmt(T.vis)], ['🎟️ Eintritt', '+' + fmt(T.fee) + ' €'], ['🍔 Stände (Gewinn)', '+' + fmt(T.shop) + ' €'], ['👨‍🌾 Personal', '−' + fmt(keep) + ' €'], ['🥕 Tierfutter', '−' + fmt(food) + ' €'], ['🔧 Unterhalt', '−' + fmt(up) + ' €']];
  if (zins) rows.push(['🏦 Kreditzinsen', '−' + fmt(zins) + ' €']);
  rows.push(['Ergebnis', fmt(T.fee + T.shop - keep - food - up - zins) + ' €']);
  UI.panel = { title: 'Tag ' + Z.day + ' ist vorbei', rows, extra: (sold ? ['Verkauft: ' + sold] : []).concat(T.births.slice(0, 4)).concat(Z.money < 0 ? ['⚠️ Konto im Minus! Unter −10.000 € ist der Zoo pleite.'] : []), ok: () => {
    if (Z.money < -10000) { UI.panel = { title: 'Pleite! 😢', rows: [], extra: ['Die Bank hat den Zoo übernommen.', 'OK startet einen neuen Zoo.'], ok: () => { VIS = []; ANIM = {}; newZoo(); } }; return; }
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
    const rate = (4 + totalAppeal() * 1.1) * (0.35 + Z.stars / 5 * 0.85) * ff * (Z.ad ? Z.ad.m : 1);
    UI.spawnAcc += rate * dtH; while (UI.spawnAcc >= 1) { UI.spawnAcc -= 1; if (VIS.length < 320) spawn(); }
  }
  updVisitors(dt, dtH);
  for (const e of Z.enc) for (const a of ANIM[e.id] || []) { a.w -= dt * Z.speed; if (a.w <= 0) { a.w = 2 + Math.random() * 5; const n = newAnim(e); a.tx = n.tx; a.ty = n.ty; } const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy); if (d > 2) { const s = Math.min(d, 40 * dt * Z.speed); a.x += dx / d * s; a.y += dy / d * s; if (Math.abs(dx) > 3) a.fl = dx > 0; } }
  UI.saveT += dt; if (UI.saveT > 20) { UI.saveT = 0; save(); }
}

// ---------------------------------------------------------------- Bauen
function toolInfo(t) {
  if (t.startsWith('enc:')) { const S = SPEC[t.slice(4)]; return { w: S.w, h: S.h, cost: S.cost, n: S.n, ic: S.ic }; }
  if (BLD[t]) { const B = binfo(t); return { w: B.w, h: B.h, cost: B.cost, n: B.n, ic: B.ic }; }
  return { w: 1, h: 1, cost: t === 'weg' ? 10 : t === 'land' ? landPrice() : 0, n: { look: 'Ansehen', weg: 'Weg', abriss: 'Abreißen', land: 'Gelände kaufen' }[t], ic: { look: '🔍', weg: '🟪', abriss: '💥', land: '🗺️' }[t] };
}
function canPlace(t, x, y) {
  const I = toolInfo(t); if (x + I.w > GW || y + I.h > GH) return false;
  for (let j = 0; j < I.h; j++) for (let i = 0; i < I.w; i++) if (cell(x + i, y + j) !== 0 || !owned(x + i, y + j)) return false;
  return Z.money >= I.cost;
}
function removeAt(x, y) {
  const c = cell(x, y);
  if (typeof c === 'string') { const k = bk(c); Z.money += Math.round(BLD[k].cost / 2); for (let i = 0; i < Z.grid.length; i++) if (Z.grid[i] === c && (c.indexOf(':') >= 0 || i === y * GW + x)) Z.grid[i] = 0; AU.fx('crash'); FX.burst(x * TS + 32, y * TS + 32, '#f97316', 14, 220); }
}
function buyLand(x, y) {
  const px = Math.floor(x / PW), py = Math.floor(y / PH);
  if (Z.land[py * PX + px]) { news('Dieses Gelände gehört dir schon.'); return; }
  if (!canBuyPlot(px, py)) { news('🔒 Erst das angrenzende Gelände kaufen', '#fde68a'); AU.fx('miss'); return; }
  const pr = landPrice();
  UI.menu = { title: '🗺️ Gelände kaufen?', sub: PW + '×' + PH + ' Felder für ' + fmt(pr) + ' €', sel: 0, items: [{ l: 'Ja, kaufen', en: () => Z.money >= pr, ok: () => { Z.money -= pr; Z.land[py * PX + px] = true; Z.landBought++; dirty = true; AU.fx('gold'); news('🗺️ Neues Gelände gekauft!', C.gold); checkGoals(); save(); } }, { l: 'Nein', ok: () => {} }] };
}
function place(silent) {
  const t = UI.tool, x = UI.cx, y = UI.cy, c = cell(x, y);
  if (!owned(x, y)) { if (!silent) buyLand(x, y); return; }
  if (t === 'land') return buyLand(x, y);
  if (t === 'look') return inspect();
  if (t === 'abriss') {
    if (c === 1) { Z.grid[y * GW + x] = 0; delete Z.litter[y * GW + x]; AU.fx('drop'); }
    else if (typeof c === 'string') removeAt(x, y);
    else if (c >= 100 && !silent) return confirmRemove(ENC[c - 100]);
    else return;
    rebuild(); return;
  }
  if (locked(t)) { AU.fx('miss'); return; }
  if (!canPlace(t, x, y)) { if (!silent) { AU.fx('miss'); if (Z.money < toolInfo(t).cost) news('💸 Nicht genug Geld', '#fca5a5'); } return; }
  const I = toolInfo(t); Z.money -= I.cost;
  if (t === 'weg') { Z.grid[y * GW + x] = 1; AU.fx('tick'); }
  else if (t.startsWith('enc:')) { const sp = t.slice(4), e = { id: Z.nid++, sp, x, y, w: I.w, h: I.h, n: 2, food: 100, clean: 100, lv: 1 }; Z.enc.push(e); for (let j = 0; j < I.h; j++) for (let i = 0; i < I.w; i++) Z.grid[(y + j) * GW + x + i] = 100 + e.id; AU.fx('item'); news(SPEC[sp].ic + ' Eröffnet: ' + SPEC[sp].n); FX.burst((x + I.w / 2) * TS, (y + I.h / 2) * TS, C.gold, 30, 300); }
  else { const v = I.w > 1 || I.h > 1 ? t + ':' + (y * GW + x) : t; for (let j = 0; j < I.h; j++) for (let i = 0; i < I.w; i++) Z.grid[(y + j) * GW + x + i] = v; AU.fx('item'); }
  rebuild();
  if (t.startsWith('enc:') && !ENC[Z.nid - 1].open) news('⚠️ Das Gehege braucht einen Weg direkt daneben!', '#fde68a');
  checkGoals(); save();
}
function confirmRemove(e) {
  const S = SPEC[e.sp];
  UI.menu = { title: S.house ? S.n + ' abreißen?' : 'Gehege abreißen?', sub: 'Die Tiere ziehen in einen anderen Zoo.', sel: 0, items: [{ l: 'Nein', ok: () => {} }, { l: 'Ja, abreißen (+' + fmt(S.cost / 2) + ' €)', ok: () => { Z.money += Math.round(S.cost / 2); for (let i = 0; i < Z.grid.length; i++) if (Z.grid[i] === 100 + e.id) Z.grid[i] = 0; Z.enc = Z.enc.filter(q => q !== e); delete ANIM[e.id]; AU.fx('crash'); rebuild(); save(); } }] };
}
function inspect() {
  const c = cell(UI.cx, UI.cy);
  if (typeof c === 'number' && c >= 100) {
    const e = ENC[c - 100], S = SPEC[e.sp], upc = () => Math.round(S.cost * 0.8 * (e.lv || 1));
    UI.menu = { title: () => S.ic + ' ' + S.n + '  ' + '★'.repeat(e.lv || 1), sub: () => e.n + '/' + encMax(e) + ' Tiere · Futter ' + Math.round(e.food) + ' % · Sauber ' + Math.round(e.clean) + ' %' + (e.open ? '' : ' · ⚠️ kein Weg!'), sel: 0, items: [
      { l: () => '➕ Tier dazukaufen (' + fmt(S.per) + ' €)', ok: () => { Z.money -= S.per; e.n++; rebuild(); AU.fx('item'); checkGoals(); }, en: () => e.n < encMax(e) && Z.money >= S.per, keep: 1 },
      { l: () => (e.lv || 1) >= 3 ? '⬆️ Voll ausgebaut' : '⬆️ Ausbauen auf Stufe ' + ((e.lv || 1) + 1) + ' (' + fmt(upc()) + ' €)', ok: () => { Z.money -= upc(); e.lv = (e.lv || 1) + 1; AU.fx('level'); news('⬆️ ' + S.n + ' ausgebaut: Platz für ' + encMax(e) + ' Tiere', C.gold); checkGoals(); dirty = true; }, en: () => (e.lv || 1) < 3 && Z.money >= upc(), keep: 1 },
      { l: () => '🥕 Selbst füttern und ausmisten', ok: () => { e.food = 100; e.clean = 100; AU.fx('eat', 4); }, keep: 1 },
      { l: () => '➖ Ein Tier abgeben (+' + fmt(S.per / 2) + ' €)', ok: () => { Z.money += Math.round(S.per / 2); e.n--; rebuild(); AU.fx('back'); }, en: () => e.n > 0, keep: 1 },
      { l: () => '💥 Abreißen', ok: () => confirmRemove(e) },
      { l: () => 'Schließen', ok: () => {} }] };
  } else if (typeof c === 'string') {
    const k = bk(c), B = BLD[k], x = UI.cx, y = UI.cy;
    const items = [];
    if (B.sell && B.price) items.push({ l: () => '💶 Preis: ' + price(k) + ' €  ◀ ▶  (normal ' + B.price + ' €)', lr: d => { Z.prices[k] = clamp(price(k) + d, 1, B.price * 4); }, keep: 1 });
    items.push({ l: '💥 Abreißen (+' + fmt(B.cost / 2) + ' €)', ok: () => { removeAt(x, y); rebuild(); save(); } }, { l: 'Schließen', ok: () => {} });
    UI.menu = { title: B.ic + ' ' + B.n, sub: () => B.sell ? (B.price ? 'Heute verkauft: ' + (Z.today.buys[k] || 0) + ' · Preis gilt für alle ' + B.n : 'Besucher müssen auch mal …') : B.bin ? 'Hier landet der Müll der Besucher' : 'Deko macht Besucher in der Nähe fröhlicher', sel: 0, items };
  } else if (c === 2) news('🎟️ Eingang: Eintritt ' + Z.fee + ' € (fair wären etwa ' + fairFee() + ' €)');
}

// ---------------------------------------------------------------- Menüs
function mainMenu() {
  UI.menu = { title: 'midnox Zoo', sel: 0, sub: () => 'Tag ' + Z.day + ' · ' + fmt(Z.money) + ' € · ' + fmt(Z.totVis) + ' Besucher insgesamt', items: [
    { l: '▶ Weiter', ok: () => {} },
    { l: '🔨 Bauen', ok: () => openBuild() },
    { l: '👥 Personal', ok: () => staffMenu() },
    { l: '💶 Preise und Eintritt', ok: () => priceMenu() },
    { l: '🏦 Finanzen und Werbung', ok: () => moneyMenu() },
    { l: '⚙️ Ansicht, Tempo und Ton', ok: () => viewMenu() },
    { l: '🎯 Ziele', ok: () => goalsMenu() },
    { l: '🆕 Neuen Zoo beginnen', ok: () => { UI.menu = { title: 'Neuer Zoo?', sub: 'Dein jetziger Zoo wird gelöscht.', sel: 0, back: mainMenu, items: [{ l: 'Nein', ok: () => mainMenu() }, { l: 'Ja, neu anfangen', ok: () => { VIS = []; ANIM = {}; newZoo(); } }] }; } },
    { l: '⏻ Speichern und beenden', ok: () => { save(); try { Android.exit(); } catch (e) {} } }] };
}
function staffMenu() {
  UI.menu = { title: '👥 Personal', back: mainMenu, sel: 0, sub: () => 'Ein Pfleger versorgt 2 Gehege pro Stunde · Gehege: ' + Z.enc.length, items: [
    { l: () => '👨‍🌾 Tierpfleger: ' + Z.keepers + '  ◀ ▶  (150 €/Tag)', lr: d => { Z.keepers = clamp(Z.keepers + d, 0, 40); checkGoals(); }, keep: 1 },
    { l: () => '🧹 Hausmeister: ' + Z.janitors + '  ◀ ▶  (120 €/Tag)', lr: d => { Z.janitors = clamp(Z.janitors + d, 0, 20); checkGoals(); }, keep: 1 },
    { l: () => '🗑️ Müll im Zoo: ' + litterTotal(), ok: () => {}, keep: 1 },
    { l: 'Zurück', ok: () => mainMenu() }] };
}
function priceMenu() {
  const items = [{ l: () => '🎟️ Eintritt: ' + Z.fee + ' €  ◀ ▶  (fair ~' + fairFee() + ' €)', lr: d => { Z.fee = clamp(Z.fee + d, 0, 199); }, keep: 1 }];
  for (const k of SHOPS) items.push({ l: () => BLD[k].ic + ' ' + BLD[k].n + ': ' + price(k) + ' €  ◀ ▶  (normal ' + BLD[k].price + ')', lr: d => { Z.prices[k] = clamp(price(k) + d, 1, BLD[k].price * 4); }, keep: 1 });
  items.push({ l: 'Zurück', ok: () => mainMenu() });
  UI.menu = { title: '💶 Preise', back: mainMenu, sel: 0, sub: 'Teurer = mehr Gewinn pro Kauf, aber weniger Käufer', items };
}
function moneyMenu() {
  const items = [{ l: () => '🏦 Kredit: ' + fmt(Z.loan) + ' €  ◀ ▶  (1 % Zinsen/Tag)', lr: d => { if (d > 0 && Z.loan + 10000 <= maxLoan()) { Z.loan += 10000; Z.money += 10000; AU.fx('gold'); } else if (d < 0 && Z.loan >= 10000 && Z.money >= 10000) { Z.loan -= 10000; Z.money -= 10000; } else AU.fx('miss'); }, keep: 1 }];
  for (const [n, c, m, d] of ADS) items.push({ l: () => n + ': ' + fmt(c) + ' € (' + d + ' Tage, +' + Math.round((m - 1) * 100) + ' %)', en: () => !Z.ad && Z.money >= c, ok: () => { Z.money -= c; Z.ad = { m, d, n }; AU.fx('gold'); news('📣 ' + n + ' läuft – mehr Besucher!', C.gold); }, keep: 1 });
  items.push({ l: 'Zurück', ok: () => mainMenu() });
  UI.menu = { title: '🏦 Finanzen und Werbung', back: mainMenu, sel: 0, sub: () => 'Kreditrahmen ' + fmt(maxLoan()) + ' €' + (Z.ad ? ' · Werbung läuft noch ' + Z.ad.d + ' Tag(e)' : ''), items };
}
function viewMenu() {
  UI.menu = { title: '⚙️ Ansicht', back: mainMenu, sel: 0, items: [
    { l: () => '⏩ Tempo: ' + (Z.speed ? Z.speed + '×' : 'Pause') + '  ◀ ▶', lr: d => { Z.speed = clamp(Z.speed + d, 0, 3); }, keep: 1 },
    { l: () => '🔍 Zoom: ' + Math.round(UI.zoom * 100) + ' %  ◀ ▶', lr: d => { UI.zoom = clamp(UI.zoom + d * 0.25, 0.5, 1); }, keep: 1 },
    { l: () => 'Ton: ' + (AU.on ? 'an' : 'aus'), ok: () => AU.setSfx(!AU.on), keep: 1 },
    { l: () => 'Musik: ' + (AU.musicOn ? 'an' : 'aus'), ok: () => AU.setMusic(!AU.musicOn), keep: 1 },
    { l: 'Zurück', ok: () => mainMenu() }] };
}
function goalsMenu() {
  const it = []; for (let i = Math.max(0, Z.goal - 1); i < Math.min(GOALS.length, Z.goal + 6); i++) it.push({ l: (i < Z.goal ? '✔ ' : i === Z.goal ? '▶ ' : '· ') + GOALS[i][0] + '  (+' + fmt(GOALS[i][2]) + ' €)', ok: () => {}, keep: 1 });
  UI.menu = { title: '🎯 Ziele', back: mainMenu, sub: Z.goal >= GOALS.length ? 'Alle Ziele geschafft! 🏆' : 'Ziel ' + (Z.goal + 1) + ' von ' + GOALS.length, sel: Math.min(1, it.length - 1), items: it.concat([{ l: 'Zurück', ok: () => mainMenu() }]) };
}
function openBuild() { UI.build = UI.build || { cat: 1, sel: 0 }; CATS.forEach((c, ci) => c[1].forEach((it, ii) => { if (it[0] === UI.tool && UI.tool !== 'look') { UI.build.cat = ci; UI.build.sel = ii; } })); UI.build.open = true; }
function buildKey(k) {
  const B = UI.build, items = CATS[B.cat][1];
  if (k === 'left' || k === 'right') { B.cat = (B.cat + (k === 'left' ? CATS.length - 1 : 1)) % CATS.length; B.sel = 0; B.off = 0; AU.fx('move'); }
  else if (k === 'up') { B.sel = (B.sel + items.length - 1) % items.length; AU.fx('move'); }
  else if (k === 'down') { B.sel = (B.sel + 1) % items.length; AU.fx('move'); }
  else if (k === 'ok') { const it = items[B.sel]; if (locked(it[0])) { AU.fx('miss'); return; } UI.tool = it[0]; B.open = false; AU.fx('ok'); }
  else if (k === 'back' || k === 'menu') { B.open = false; AU.fx('back'); }
}
function menuKey(k) {
  const m = UI.menu, its = m.items, it = its[m.sel], en = i => !i.en || i.en();
  if (k === 'up') { m.sel = (m.sel + its.length - 1) % its.length; AU.fx('move'); }
  else if (k === 'down') { m.sel = (m.sel + 1) % its.length; AU.fx('move'); }
  else if ((k === 'left' || k === 'right') && it.lr) { it.lr(k === 'left' ? -1 : 1); AU.fx('tick'); }
  else if (k === 'ok') { if (!it.ok || !en(it)) { AU.fx(it.lr ? 'tick' : 'miss'); return; } AU.fx('ok'); const before = UI.menu; it.ok(); if (UI.menu === before && !it.keep) UI.menu = null; }
  else if (k === 'back') { if (m.back) m.back(); else UI.menu = null; AU.fx('back'); }
}

// ---------------------------------------------------------------- Zeichnen
function etxt(c, s, x, y, size) { c.font = FONT(400, size); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(s, x, y); }
function drawMap() {
  const c = MX, r = RNG(7);
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { c.fillStyle = (x + y) % 2 ? '#1a3a1e' : '#1d4022'; c.fillRect(x * TS, y * TS, TS, TS); for (let k = 0; k < 3; k++) { c.fillStyle = 'rgba(132,204,22,' + (0.08 + r() * 0.12) + ')'; c.fillRect(x * TS + r() * 60, y * TS + r() * 60, 3, 6); } }
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const v = cell(x, y); if (!walk(v)) continue; c.fillStyle = '#3b2a5e'; c.fillRect(x * TS, y * TS, TS, TS); c.fillStyle = 'rgba(255,255,255,.05)'; c.fillRect(x * TS + 6, y * TS + 6, TS - 12, TS - 12);
    c.strokeStyle = 'rgba(217,70,239,.55)'; c.lineWidth = 3; c.beginPath(); for (const [dx, dy, x1, y1, x2, y2] of [[0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1]]) if (!walk(cell(x + dx, y + dy))) { c.moveTo((x + x1) * TS, (y + y1) * TS); c.lineTo((x + x2) * TS, (y + y2) * TS); } c.stroke(); }
  for (const e of Z.enc) { const S = SPEC[e.sp], B = BIOME[S.b], x0 = e.x * TS + 4, y0 = e.y * TS + 4, w = e.w * TS - 8, h = e.h * TS - 8, rr2 = RNG(e.id * 31);
    rr(c, x0, y0, w, h, 14); c.fillStyle = B.g; c.fill(); c.save(); c.clip(); for (let k = 0; k < w * h / 700; k++) { c.fillStyle = B.g2; c.beginPath(); c.arc(x0 + rr2() * w, y0 + rr2() * h, 4 + rr2() * 10, 0, 7); c.fill(); }
    if (B.water) { c.fillStyle = B.water; c.beginPath(); c.ellipse(x0 + w * 0.72, y0 + h * 0.62, w * 0.24, h * 0.28, 0, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.25)'; c.beginPath(); c.ellipse(x0 + w * 0.66, y0 + h * 0.55, w * 0.08, h * 0.05, 0, 0, 7); c.fill(); }
    if (S.b === 'wald') for (let k = 0; k < 3; k++) etxt(c, '🌲', x0 + 20 + rr2() * (w - 40), y0 + 24 + rr2() * (h - 40), 34);
    if (S.b === 'savanne') { etxt(c, '🌳', x0 + w - 30, y0 + 30, 40); c.fillStyle = '#78716c'; c.beginPath(); c.ellipse(x0 + 34, y0 + h - 22, 22, 13, 0, 0, 7); c.fill(); }
    if (S.b === 'wueste') { etxt(c, '🌵', x0 + w - 30, y0 + 30, 38); etxt(c, '🌵', x0 + 40, y0 + 40, 30); }
    if (S.b === 'wiese') { c.fillStyle = '#ca8a04'; c.fillRect(x0 + w - 44, y0 + 14, 30, 22); c.fillStyle = '#a16207'; c.fillRect(x0 + w - 44, y0 + 22, 30, 3); }
    if (S.b === 'eis') { c.fillStyle = '#f8fafc'; c.beginPath(); c.moveTo(x0 + 10, y0 + h - 10); c.lineTo(x0 + 50, y0 + h - 60); c.lineTo(x0 + 90, y0 + h - 10); c.fill(); }
    if (S.b === 'aqua') { c.strokeStyle = 'rgba(255,255,255,.18)'; c.lineWidth = 3; for (let k = 0; k < 8; k++) { c.beginPath(); c.arc(x0 + rr2() * w, y0 + rr2() * h, 6 + rr2() * 6, 0, 7); c.stroke(); } etxt(c, '🌿', x0 + w - 30, y0 + 30, 30); }
    if (S.b === 'haus') { c.strokeStyle = 'rgba(192,132,252,.25)'; c.lineWidth = 2; for (let gx = x0; gx < x0 + w; gx += 32) { c.beginPath(); c.moveTo(gx, y0); c.lineTo(gx, y0 + h); c.stroke(); } etxt(c, '🌿', x0 + 26, y0 + 26, 28); etxt(c, '🌿', x0 + w - 26, y0 + h - 30, 28); }
    c.restore();
    c.save(); c.shadowColor = B.f; c.shadowBlur = 14; c.strokeStyle = B.f; c.lineWidth = S.house ? 6 : 4; rr(c, x0, y0, w, h, 14); c.stroke(); c.restore();
    if (!S.house) { c.setLineDash([2, 10]); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = 3; rr(c, x0 + 6, y0 + 6, w - 12, h - 12, 10); c.stroke(); c.setLineDash([]); }
    const lv = e.lv || 1, sw = 56 + (lv - 1) * 18; rr(c, x0 + 6, y0 + h - 30, sw, 26, 8); c.fillStyle = 'rgba(8,6,24,.85)'; c.fill(); etxt(c, S.ic, x0 + 22, y0 + h - 17, 18); c.fillStyle = C.gold; c.font = FONT(900, 16); c.textAlign = 'left'; c.fillText('★'.repeat(lv), x0 + 36, y0 + h - 16);
  }
  for (let y = 0; y < GH; y++) for (let x = 0; x < GW; x++) { const v = cell(x, y); if (typeof v !== 'string') continue; const k = bk(v), B = binfo(k);
    if (v.indexOf(':') >= 0 && +v.slice(v.indexOf(':') + 1) !== y * GW + x) continue;
    const w = B.w * TS, h = B.h * TS;
    if (B.sell || B.w > 1) { rr(c, x * TS + 4, y * TS + 4, w - 8, h - 8, 12); c.fillStyle = '#1e1145'; c.fill(); c.save(); c.shadowColor = C.pink; c.shadowBlur = 12; c.strokeStyle = B.sell ? C.pink : C.cyan; c.lineWidth = 3; c.stroke(); c.restore(); etxt(c, B.ic, x * TS + w / 2, y * TS + h / 2 + 2, B.w > 1 ? 70 : 34); }
    else etxt(c, B.ic, x * TS + 32, y * TS + 30, k === 'blumen' || k === 'muell' ? 30 : 42); }
  // nicht gekauftes Gelände abdunkeln und schraffieren
  for (let py = 0; py < PY; py++) for (let px = 0; px < PX; px++) { if (Z.land[py * PX + px]) continue; const x0 = px * PW * TS, y0 = py * PH * TS, w = PW * TS, h = PH * TS; c.save(); c.beginPath(); c.rect(x0, y0, w, h); c.clip(); c.fillStyle = 'rgba(5,6,20,.55)'; c.fillRect(x0, y0, w, h); c.strokeStyle = 'rgba(255,255,255,.05)'; c.lineWidth = 6; c.beginPath(); for (let d = -h; d < w; d += 40) { c.moveTo(x0 + d, y0 + h); c.lineTo(x0 + d + h, y0); } c.stroke(); c.restore(); }
  c.setLineDash([12, 10]); c.strokeStyle = 'rgba(250,204,21,.5)'; c.lineWidth = 3;
  for (let py = 0; py < PY; py++) for (let px = 0; px < PX; px++) { if (!Z.land[py * PX + px]) continue; const x0 = px * PW * TS, y0 = py * PH * TS; for (const [dx, dy, a1, b1, a2, b2] of [[0, -1, 0, 0, 1, 0], [0, 1, 0, 1, 1, 1], [-1, 0, 0, 0, 0, 1], [1, 0, 1, 0, 1, 1]]) { const qx = px + dx, qy = py + dy; if (qx >= 0 && qy >= 0 && qx < PX && qy < PY && Z.land[qy * PX + qx]) continue; c.beginPath(); c.moveTo(x0 + a1 * PW * TS, y0 + b1 * PH * TS); c.lineTo(x0 + a2 * PW * TS, y0 + b2 * PH * TS); c.stroke(); } }
  c.setLineDash([]);
  c.fillStyle = '#7c3aed'; c.fillRect(0, GATE * TS - 6, 14, TS + 12); c.fillStyle = '#db2777'; c.fillRect(TS - 14, GATE * TS - 6, 14, TS + 12);
  c.fillStyle = '#120a2e'; rr(c, 2, GATE * TS - 34, TS - 4, 30, 8); c.fill(); c.font = FONT(900, 18); c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillStyle = '#f0abfc'; c.fillText('ZOO', TS / 2, GATE * TS - 19);
  dirty = false;
}
const VR = { x0: 0, y0: 0, x1: 0, y1: 0 };
function drawVisitor(v) {
  const t = v.nx === null ? 0 : v.p, x = (v.x + (v.nx === null ? 0 : (v.nx - v.x) * t)) * TS + 32 + v.ox, y = (v.y + (v.nx === null ? 0 : (v.ny - v.y) * t)) * TS + 32 + v.oy, s = v.kid ? 0.7 : 1, bob = Math.abs(Math.sin(APP.t * 10 + v.ox)) * 3;
  if (x < VR.x0 || x > VR.x1 || y < VR.y0 || y > VR.y1) return;
  X.fillStyle = 'rgba(0,0,0,.3)'; X.beginPath(); X.ellipse(x, y + 10 * s, 8 * s, 3 * s, 0, 0, 7); X.fill();
  X.fillStyle = v.col; rr(X, x - 7 * s, y - 8 * s - bob, 14 * s, 18 * s, 5 * s); X.fill();
  X.fillStyle = '#fcd9b6'; X.beginPath(); X.arc(x, y - 14 * s - bob, 6 * s, 0, 7); X.fill();
  if (v.gift) { X.fillStyle = '#f472b6'; X.fillRect(x + 6, y - 2 - bob, 7, 7); }
  if (v.bubT > 0) { X.globalAlpha = Math.min(1, v.bubT * 2); txt(v.bub, x, y - 30 - (1.6 - v.bubT) * 14, { s: 24, a: 'center' }); X.globalAlpha = 1; }
}
function stars(n) { let s = ''; for (let i = 1; i <= 5; i++) s += n >= i - 0.25 ? '★' : '☆'; return s + ' ' + String(n).replace('.', ','); }
function camera() {
  const z = UI.zoom, vw = W / z, vh = VIEWH / z, I = toolInfo(UI.tool), mxx = Math.max(0, GW * TS - vw), mxy = Math.max(0, GH * TS - vh);
  const curX = UI.cx * TS, curY = UI.cy * TS, m = 3 * TS;
  if (!UI.camInit) { UI.cam.x = clamp(curX - vw / 2, 0, mxx); UI.cam.y = clamp(curY - vh / 2, 0, mxy); UI.camInit = true; }
  // nur nachführen, wenn der Cursor in die Nähe des Rands kommt
  let gx = UI.cam.x, gy = UI.cam.y;
  if (curX < gx + m) gx = curX - m; if (curX + I.w * TS > gx + vw - m) gx = curX + I.w * TS - vw + m;
  if (curY < gy + m) gy = curY - m; if (curY + I.h * TS > gy + vh - m) gy = curY + I.h * TS - vh + m;
  gx = clamp(gx, 0, mxx); gy = clamp(gy, 0, mxy);
  UI.cam.x += (gx - UI.cam.x) * 0.25; UI.cam.y += (gy - UI.cam.y) * 0.25; if (Math.abs(gx - UI.cam.x) < 1) UI.cam.x = gx; if (Math.abs(gy - UI.cam.y) < 1) UI.cam.y = gy;
  VR.x0 = UI.cam.x - 80; VR.y0 = UI.cam.y - 80; VR.x1 = UI.cam.x + vw + 80; VR.y1 = UI.cam.y + vh + 80; return { vw, vh, z };
}
function draw() {
  X.fillStyle = '#05060f'; X.fillRect(0, 0, W, H);
  if (dirty) drawMap();
  const V = camera();
  X.save(); X.beginPath(); X.rect(0, OY, W, VIEWH); X.clip(); X.translate(0, OY); X.scale(V.z, V.z); X.translate(-UI.cam.x, -UI.cam.y);
  const sx = Math.max(0, UI.cam.x), sy = Math.max(0, UI.cam.y), sw = Math.min(V.vw, GW * TS - sx), sh = Math.min(V.vh, GH * TS - sy);
  X.drawImage(MAPC, sx, sy, sw, sh, sx, sy, sw, sh);
  // Müll
  for (const k in Z.litter) { const i = +k, x = (i % GW) * TS, y = Math.floor(i / GW) * TS; if (x < VR.x0 || x > VR.x1 || y < VR.y0 || y > VR.y1) continue; const r = RNG(i + 1); for (let n = 0; n < Z.litter[k] * 2; n++) { X.fillStyle = ['#e5e7eb', '#fca5a5', '#fde68a'][n % 3]; X.fillRect(x + 10 + r() * 40, y + 10 + r() * 40, 7, 5); } }
  // Tiere
  for (const e of Z.enc) { const ex = e.x * TS, ey = e.y * TS; if (ex + e.w * TS < VR.x0 || ex > VR.x1 || ey + e.h * TS < VR.y0 || ey > VR.y1) continue; const S = SPEC[e.sp], sad = encWel(e) < 35;
    for (const a of ANIM[e.id] || []) { const moving = Math.hypot(a.tx - a.x, a.ty - a.y) > 2, b = moving ? Math.abs(Math.sin(APP.t * 8 + a.ph)) * 5 : Math.sin(APP.t * 2 + a.ph) * 1.5;
      X.fillStyle = 'rgba(0,0,0,.3)'; X.beginPath(); X.ellipse(a.x, a.y + S.sz * 0.38, S.sz * 0.35, S.sz * 0.1, 0, 0, 7); X.fill();
      X.save(); X.translate(a.x, a.y - b); if (a.fl) X.scale(-1, 1); txt(a.ic || S.ic, 0, S.sz * 0.35, { s: S.sz, a: 'center' }); X.restore(); }
    if (sad && e.n) txt('💢', (e.x + e.w) * TS - 22, e.y * TS + 30, { s: 26 + Math.sin(APP.t * 6) * 3, a: 'center' });
    if (!e.open) txt('⚠️', (e.x + e.w / 2) * TS, (e.y + e.h / 2) * TS + 14, { s: 44 + Math.sin(APP.t * 5) * 4, a: 'center' }); }
  for (const f of UI.keeperFx) { X.globalAlpha = Math.max(0, 1 - f.t / 2); txt(f.ic, f.x, f.y - f.t * 10, { s: 34, a: 'center' }); X.globalAlpha = 1; }
  for (const v of VIS) drawVisitor(v);
  // Preisschilder auf kaufbarem Gelände
  for (let py = 0; py < PY; py++) for (let px = 0; px < PX; px++) if (canBuyPlot(px, py)) { const x = (px + 0.5) * PW * TS, y = (py + 0.5) * PH * TS, t2 = '🗺️ ' + fmt(landPrice()) + ' €'; X.font = FONT(900, 30); const w = X.measureText(t2).width + 50; rr(X, x - w / 2, y - 34, w, 60, 30); X.fillStyle = 'rgba(14,10,36,.85)'; X.fill(); X.strokeStyle = 'rgba(250,204,21,.6)'; X.lineWidth = 2; X.stroke(); txt(t2, x, y + 8, { s: 30, w: 900, a: 'center', c: C.gold }); }
  FX.draw();
  // Cursor
  const I = toolInfo(UI.tool), own = owned(UI.cx, UI.cy), ok = own && (UI.tool === 'look' || UI.tool === 'abriss' || UI.tool === 'land' || canPlace(UI.tool, UI.cx, UI.cy)), pulse = 0.6 + Math.sin(APP.t * 6) * 0.3;
  if (own && (UI.tool.startsWith('enc:') || BLD[UI.tool])) { X.globalAlpha = 0.45; X.fillStyle = ok ? '#22c55e' : '#ef4444'; X.fillRect(UI.cx * TS, UI.cy * TS, I.w * TS, I.h * TS); X.globalAlpha = 0.8; txt(I.ic, (UI.cx + I.w / 2) * TS, (UI.cy + I.h / 2) * TS + 16, { s: 44, a: 'center' }); X.globalAlpha = 1; }
  X.save(); const cc = !own ? C.gold : UI.tool === 'abriss' ? '#ef4444' : ok ? C.cyan : '#ef4444'; X.shadowColor = cc; X.shadowBlur = 16; X.strokeStyle = cc; X.globalAlpha = pulse; X.lineWidth = 4; X.strokeRect(UI.cx * TS + 2, UI.cy * TS + 2, I.w * TS - 4, I.h * TS - 4); X.restore();
  X.restore();
  if (Z.hour > 16.5) { X.fillStyle = Z.hour > 18 ? 'rgba(30,20,90,' + Math.min(0.35, (Z.hour - 18) * 0.3) + ')' : 'rgba(251,146,60,' + (Z.hour - 16.5) * 0.06 + ')'; X.fillRect(0, OY, W, VIEWH); }
  // Kopfzeile
  const g = X.createLinearGradient(0, 0, W, 0); g.addColorStop(0, '#1e1145'); g.addColorStop(1, '#3b0d4a'); X.fillStyle = g; X.fillRect(0, 0, W, OY);
  X.fillStyle = C.pink; X.fillRect(0, OY - 3, W, 3);
  txt('midnox', 30, 60, { s: 44, w: 900, c: '#fff', glow: C.violet }); X.font = 'italic ' + FONT(900, 44); X.textAlign = 'left'; X.fillStyle = C.pink; X.fillText('Zoo', 190, 60);
  const hh = Math.floor(Z.hour), mm = Math.floor((Z.hour - hh) * 4) * 15;
  txt('Tag ' + Z.day + ' · ' + hh + ':' + String(mm).padStart(2, '0'), 300, 58, { s: 32, w: 800, c: '#e9d5ff' });
  txt('💰 ' + fmt(Z.money) + ' €', 620, 58, { s: 34, w: 900, c: Z.money < 0 ? '#f87171' : C.gold });
  txt('👥 ' + VIS.length, 960, 58, { s: 32, w: 800, c: '#fff' });
  txt(stars(Z.stars), 1100, 58, { s: 34, w: 900, c: C.gold });
  txt('🎟️ ' + Z.fee + ' €' + (Z.ad ? '  📣' : '') + (Z.loan ? '  🏦' : ''), 1380, 58, { s: 30, w: 800, c: '#fff' });
  txt(Z.speed ? '▶'.repeat(Z.speed) : '⏸', W - 40, 58, { s: 34, w: 900, a: 'right', c: C.cyan });
  // Fußzeile
  X.fillStyle = '#0d0a22'; X.fillRect(0, OY + VIEWH, W, H - OY - VIEWH); X.fillStyle = C.violet; X.fillRect(0, OY + VIEWH, W, 2);
  const by = OY + VIEWH + 58;
  txt(I.ic + ' ' + I.n + (I.cost ? '  ' + fmt(I.cost) + ' €' : ''), 30, by, { s: 30, w: 900, c: '#fff' });
  const c = cell(UI.cx, UI.cy); let under = '';
  if (!own) under = '🔒 Gelände nicht gekauft – OK zum Kaufen';
  else if (typeof c === 'number' && c >= 100) { const e = ENC[c - 100]; under = SPEC[e.sp].ic + ' ' + e.n + ' ' + SPEC[e.sp].n + ' · Wohlbefinden ' + Math.round(encWel(e)) + ' %'; } else if (typeof c === 'string') under = BLD[bk(c)].ic + ' ' + BLD[bk(c)].n; else if (c === 2) under = '🎟️ Eingang';
  txt(under, 640, by, { s: 26, w: 700, c: '#c4b5fd' });
  txt(Z.goal < GOALS.length ? '🎯 ' + GOALS[Z.goal][0] : '🏆 Alle Ziele geschafft', W - 30, by - 14, { s: 24, w: 800, a: 'right', c: C.gold });
  txt('OK bauen · ≡ Baumenü · Zurück: Menü · ⏯ Pause · ⏩⏪ Tempo', W - 30, by + 22, { s: 20, w: 600, a: 'right', c: 'rgba(196,181,253,.7)' });
  UI.toast.forEach((t, i) => { const a = Math.min(1, (6 - t.t) * 2); if (a <= 0) return; X.globalAlpha = a; X.font = FONT(800, 28); const w = X.measureText(t.s).width + 50, y = OY + 20 + i * 58; rr(X, W / 2 - w / 2, y, w, 48, 24); X.fillStyle = 'rgba(14,10,36,.9)'; X.fill(); X.strokeStyle = 'rgba(168,85,247,.6)'; X.lineWidth = 2; X.stroke(); txt(t.s, W / 2, y + 34, { s: 28, w: 800, a: 'center', c: t.c }); X.globalAlpha = 1; });
  if (!Z.speed && !UI.menu && !UI.panel && !(UI.build && UI.build.open)) txt('⏸ PAUSE', W / 2, OY + VIEWH / 2, { s: 90, w: 900, a: 'center', c: '#fff', glow: C.pink });
  if (UI.build && UI.build.open) drawBuild();
  if (UI.menu) { const m = UI.menu, sub = typeof m.sub === 'function' ? m.sub() : m.sub, ttl = typeof m.title === 'function' ? m.title() : m.title; drawMenuBox(ttl, m.items.map(i => typeof i.l === 'function' ? i.l() : i.l), m.sel, sub); const h = 150 + m.items.length * 86 + (sub ? 40 : 0), y0 = (H - h) / 2; m.items.forEach((it, i) => { if (it.en && !it.en()) { X.fillStyle = 'rgba(5,6,15,.6)'; rr(X, (W - 760) / 2 + 50, y0 + 120 + (sub ? 40 : 0) + i * 86, 660, 70, 18); X.fill(); } }); }
  if (UI.panel) drawPanel();
}
function drawBuild() {
  const B = UI.build, items = CATS[B.cat][1], ROWS = 13, n = Math.min(ROWS, items.length), pw = 1160, ph = 150 + n * 56 + 40, x0 = (W - pw) / 2, y0 = Math.max(30, (H - ph) / 2);
  B.off = clamp(B.off || 0, Math.max(0, B.sel - ROWS + 1), Math.min(B.sel, Math.max(0, items.length - ROWS)));
  X.fillStyle = 'rgba(5,6,15,.6)'; X.fillRect(0, 0, W, H);
  rr(X, x0, y0, pw, ph, 28); X.fillStyle = '#120f2e'; X.fill(); X.save(); X.strokeStyle = C.violet; X.lineWidth = 3; X.shadowColor = C.violet; X.shadowBlur = 24; X.stroke(); X.restore();
  const tw = (pw - 40) / CATS.length;
  CATS.forEach((c, i) => { const on = i === B.cat; if (on) { rr(X, x0 + 20 + i * tw + 4, y0 + 20, tw - 8, 60, 18); const g = X.createLinearGradient(x0, 0, x0 + pw, 0); g.addColorStop(0, '#7c3aed'); g.addColorStop(1, '#db2777'); X.fillStyle = g; X.fill(); } txt(c[0], x0 + 20 + i * tw + tw / 2, y0 + 62, { s: 28, w: on ? 900 : 600, a: 'center', c: on ? '#fff' : '#a5a3d6' }); });
  for (let r = 0; r < n; r++) { const i = r + B.off, it = items[i], y = y0 + 110 + r * 56, on = i === B.sel, lk = locked(it[0]), cost = it[0] === 'land' ? landPrice() : it[3], poor = Z.money < cost;
    if (on) { rr(X, x0 + 30, y, pw - 60, 50, 14); X.fillStyle = '#2e1065'; X.fill(); X.strokeStyle = C.cyan; X.lineWidth = 2; X.stroke(); }
    X.globalAlpha = lk ? 0.4 : 1; txt(it[1], x0 + 70, y + 37, { s: 32, a: 'center' }); txt(it[2], x0 + 110, y + 36, { s: 26, w: on ? 800 : 600, c: '#fff' });
    txt(lk ? '🔒 ' + lk : cost ? fmt(cost) + ' €' : '', x0 + pw - 50, y + 36, { s: 26, w: 800, a: 'right', c: lk ? '#a5a3d6' : poor ? '#f87171' : C.gold }); X.globalAlpha = 1; }
  if (B.off > 0) txt('▲ mehr', x0 + pw - 60, y0 + 104, { s: 20, w: 700, a: 'right', c: C.cyan });
  if (B.off + n < items.length) txt('▼ ' + (items.length - B.off - n) + ' weitere', x0 + 60, y0 + ph - 16, { s: 22, w: 700, c: C.cyan });
  txt('◀ ▶ Kategorie · ▲ ▼ wählen · OK nehmen · Zurück schließen', x0 + pw - 40, y0 + ph - 16, { s: 22, w: 600, a: 'right', c: '#a5a3d6' });
}
function drawPanel() {
  const P = UI.panel, pw = 860, ph = 170 + P.rows.length * 52 + P.extra.length * 44 + 60, x0 = (W - pw) / 2, y0 = (H - ph) / 2;
  X.fillStyle = 'rgba(5,6,15,.7)'; X.fillRect(0, 0, W, H); rr(X, x0, y0, pw, ph, 28); X.fillStyle = '#120f2e'; X.fill(); X.save(); X.strokeStyle = C.pink; X.lineWidth = 3; X.shadowColor = C.pink; X.shadowBlur = 24; X.stroke(); X.restore();
  txt(P.title, W / 2, y0 + 80, { s: 52, w: 900, a: 'center', c: '#fff' });
  P.rows.forEach((r, i) => { const y = y0 + 150 + i * 52, last = r[0] === 'Ergebnis'; if (last) { X.fillStyle = 'rgba(255,255,255,.2)'; X.fillRect(x0 + 60, y - 38, pw - 120, 2); } txt(r[0], x0 + 70, y, { s: 30, w: last ? 900 : 600, c: '#e9d5ff' }); txt(r[1], x0 + pw - 70, y, { s: 30, w: 900, a: 'right', c: r[1][0] === '−' || r[1][0] === '-' ? '#f87171' : r[1][0] === '+' || last ? C.gold : '#fff' }); });
  P.extra.forEach((s, i) => txt(s, W / 2, y0 + 150 + P.rows.length * 52 + 10 + i * 44, { s: 26, w: 700, a: 'center', c: '#f0abfc' }));
  txt('OK weiter', W / 2, y0 + ph - 30, { s: 28, w: 800, a: 'center', c: C.cyan });
}

// ---------------------------------------------------------------- Szene
const ZOO = {
  enter() { load(); AU.play('frog'); if (Z.day === 1 && Z.enc.length === 0) setTimeout(() => { news('Willkommen im midnox Zoo! 🦁'); news('≡ öffnet das Baumenü, Zurück das Hauptmenü – bau dein erstes Gehege an den Weg.'); }, 500); },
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
  update(dt) { for (const t of UI.toast) t.t += dt; UI.toast = UI.toast.filter(t => t.t < 6); for (const f of UI.keeperFx) f.t += dt; UI.keeperFx = UI.keeperFx.filter(f => f.t < 2); update(dt); },
  draw() { draw(); },
};

// ---------------------------------------------------------------- Maus und Finger (Browser, Tablet)
function menuHit(n, sub, sx, sy) { const h = 150 + n * 86 + (sub ? 40 : 0), y0 = (H - h) / 2, x0 = (W - 760) / 2; if (sx < x0 || sx > x0 + 760 || sy < y0 || sy > y0 + h) return -2; for (let i = 0; i < n; i++) { const yy = y0 + 120 + (sub ? 40 : 0) + i * 86; if (sy >= yy && sy <= yy + 70) return i; } return -1; }
cv.addEventListener('pointerdown', e => {
  const r = cv.getBoundingClientRect(), sx = (e.clientX - r.left) / r.width * W, sy = (e.clientY - r.top) / r.height * H; AU.init();
  if (UI.panel) return ZOO.key('ok');
  if (UI.menu) { const m = UI.menu, sub = typeof m.sub === 'function' ? m.sub() : m.sub, i = menuHit(m.items.length, sub, sx, sy); if (i === -2) return menuKey('back'); if (i < 0) return; m.sel = i; const it = m.items[i]; if (it.lr && !it.ok) return menuKey(sx < W / 2 ? 'left' : 'right'); return menuKey('ok'); }
  if (UI.build && UI.build.open) { const B = UI.build, items = CATS[B.cat][1], n = Math.min(13, items.length), pw = 1160, ph = 150 + n * 56 + 40, x0 = (W - pw) / 2, y0 = Math.max(30, (H - ph) / 2), tw = (pw - 40) / CATS.length;
    if (sx < x0 || sx > x0 + pw || sy < y0 || sy > y0 + ph) return buildKey('back');
    if (sy < y0 + 90) { const c = Math.floor((sx - x0 - 20) / tw); if (c >= 0 && c < CATS.length) { B.cat = c; B.sel = 0; B.off = 0; AU.fx('move'); } return; }
    const row = Math.floor((sy - y0 - 110) / 56); if (row >= 0 && row < n) { B.sel = row + (B.off || 0); buildKey('ok'); } else if (sy > y0 + ph - 50) { B.sel = Math.min(items.length - 1, (B.off || 0) + n); AU.fx('move'); } return; }
  if (sy < OY || sy > OY + VIEWH) return;
  const z = UI.zoom, tx = clamp(Math.floor((UI.cam.x + sx / z) / TS), 0, GW - 1), ty = clamp(Math.floor((UI.cam.y + (sy - OY) / z) / TS), 0, GH - 1), I = toolInfo(UI.tool);
  const cx = clamp(tx, 0, GW - I.w), cy = clamp(ty, 0, GH - I.h);
  if (cx === UI.cx && cy === UI.cy) place(); else { UI.cx = cx; UI.cy = cy; AU.fx('move'); if (UI.tool === 'look' && cell(cx, cy) !== 0) place(); else if (UI.tool === 'weg') place(true); }
  UI.drag = UI.tool === 'weg' || UI.tool === 'abriss';
});
cv.addEventListener('pointermove', e => { if (!UI.drag || !e.buttons) return; const r = cv.getBoundingClientRect(), sx = (e.clientX - r.left) / r.width * W, sy = (e.clientY - r.top) / r.height * H; if (sy < OY || sy > OY + VIEWH) return; const tx = Math.floor((UI.cam.x + sx / UI.zoom) / TS), ty = Math.floor((UI.cam.y + (sy - OY) / UI.zoom) / TS); if (tx !== UI.cx || ty !== UI.cy) { UI.cx = clamp(tx, 0, GW - 1); UI.cy = clamp(ty, 0, GH - 1); if (UI.tool === 'weg' || cell(UI.cx, UI.cy) === 1) place(true); } });
addEventListener('pointerup', () => { UI.drag = false; });
cv.style.touchAction = 'none';
window.APP_PAUSE = () => { if (Z) save(); AU.suspend(); };
document.addEventListener('visibilitychange', () => { if (document.hidden && Z) save(); });
APP.go(ZOO);
