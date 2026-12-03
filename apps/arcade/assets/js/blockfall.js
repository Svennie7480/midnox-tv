// midnox Arcade – BLOCKFALL: fallende Steine zu Reihen fügen
'use strict';
const BF_SHAPES = {
  I: { c: '#22d3ee', m: [[0, 1], [1, 1], [2, 1], [3, 1]], s: 4 },
  O: { c: '#facc15', m: [[1, 0], [2, 0], [1, 1], [2, 1]], s: 4 },
  T: { c: '#a855f7', m: [[1, 0], [0, 1], [1, 1], [2, 1]], s: 3 },
  S: { c: '#a3e635', m: [[1, 0], [2, 0], [0, 1], [1, 1]], s: 3 },
  Z: { c: '#f43f5e', m: [[0, 0], [1, 0], [1, 1], [2, 1]], s: 3 },
  J: { c: '#60a5fa', m: [[0, 0], [0, 1], [1, 1], [2, 1]], s: 3 },
  L: { c: '#fb923c', m: [[2, 0], [0, 1], [1, 1], [2, 1]], s: 3 },
};
const BF = {
  CW: 10, CH: 20, CS: 46, OX: 730, OY: 110,
  enter() {
    const G = BF; G.grid = Array.from({ length: G.CH }, () => Array(G.CW).fill(null));
    G.bag = []; G.next = [G.draw7(), G.draw7(), G.draw7()]; G.hold = null; G.canHold = true;
    G.score = 0; G.lines = 0; G.level = 1; G.combo = -1; G.paused = false; G.psel = 0; G.over = false; G.overT = 0; G.clearing = null; G.ready = 1.2;
    G.spawn(); AU.play('block'); AU.mood = 0;
  },
  draw7() { if (!BF.bag.length) { BF.bag = Object.keys(BF_SHAPES); for (let i = BF.bag.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [BF.bag[i], BF.bag[j]] = [BF.bag[j], BF.bag[i]]; } } return BF.bag.pop(); },
  cells(p, rot, px, py) { const sh = BF_SHAPES[p.k], n = sh.s; return sh.m.map(([x, y]) => { let rx = x, ry = y; for (let r = 0; r < ((rot % 4) + 4) % 4; r++) { const t = rx; rx = n - 1 - ry; ry = t; } return [px + rx, py + ry]; }); },
  fits(p, rot, px, py) { return BF.cells(p, rot, px, py).every(([x, y]) => x >= 0 && x < BF.CW && y < BF.CH && (y < 0 || !BF.grid[y][x])); },
  spawn(k) {
    const G = BF; k = k || G.next.shift(); if (G.next.length < 3) G.next.push(G.draw7());
    G.p = { k, rot: 0, x: k === 'O' ? 3 : 3, y: k === 'I' ? -1 : 0 }; G.fall = 0; G.lock = 0; G.resets = 0;
    if (!G.fits(G.p, 0, G.p.x, G.p.y)) G.gameOver();
  },
  speed() { return Math.max(0.05, 0.85 * Math.pow(0.82, BF.level - 1)); },
  move(dx) { const G = BF, p = G.p; if (G.fits(p, p.rot, p.x + dx, p.y)) { p.x += dx; G.touchLock(); AU.fx('move'); return true; } return false; },
  rotate(d) {
    const G = BF, p = G.p, nr = p.rot + d;
    for (const [kx, ky] of [[0, 0], [-1, 0], [1, 0], [-2, 0], [2, 0], [0, -1], [-1, -1], [1, -1]]) if (G.fits(p, nr, p.x + kx, p.y + ky)) { p.rot = nr; p.x += kx; p.y += ky; G.touchLock(); AU.fx('rot'); return; }
  },
  touchLock() { const G = BF; if (G.lock > 0 && G.resets < 15) { G.lock = 0; G.resets++; } },
  ghostY() { const G = BF, p = G.p; let y = p.y; while (G.fits(p, p.rot, p.x, y + 1)) y++; return y; },
  hardDrop() { const G = BF, p = G.p, gy = G.ghostY(); G.score += (gy - p.y); p.y = gy; AU.fx('drop'); FX.shake = 6; G.place(); },
  holdPiece() { const G = BF; if (!G.canHold) return; const k = G.p.k; if (G.hold) { const h = G.hold; G.hold = k; G.spawn(h); } else { G.hold = k; G.spawn(); } G.canHold = false; AU.fx('rot'); },
  place() {
    const G = BF, p = G.p, col = BF_SHAPES[p.k].c;
    for (const [x, y] of G.cells(p, p.rot, p.x, p.y)) { if (y < 0) { G.gameOver(); return; } G.grid[y][x] = col; }
    const full = []; for (let y = 0; y < G.CH; y++) if (G.grid[y].every(c => c)) full.push(y);
    G.canHold = true;
    if (full.length) {
      G.combo++; const n = full.length, pts = [0, 10, 25, 75, 300][n] * G.level + Math.max(0, G.combo) * 5 * G.level; G.score += pts; G.lines += n;
      G.clearing = { rows: full, t: 0 }; AU.fx('line', n - 1); if (n === 4) { FX.flash = 0.5; FX.flashC = C.cyan; FX.shake = 14; }
      for (const y of full) for (let x = 0; x < G.CW; x++) FX.burst(G.OX + x * G.CS + 23, G.OY + y * G.CS + 23, G.grid[y][x], 4, 260);
      const cy = G.OY + full[0] * G.CS; FX.float((n === 4 ? 'BLOCKFALL! ' : ['', 'EINFACH ', 'DOPPEL ', 'DREIFACH '][n]) + '+' + pts + (G.combo > 0 ? '  COMBO ' + G.combo : ''), G.OX + G.CW * G.CS / 2, cy, n === 4 ? C.cyan : C.gold, n === 4 ? 52 : 38);
      if (Math.floor(G.lines / 10) + 1 > G.level) { G.level = Math.floor(G.lines / 10) + 1; AU.fx('level'); FX.float('LEVEL ' + G.level, W / 2, 500, C.pink, 64); }
    } else { G.combo = -1; G.spawn(); }
  },
  finishClear() { const G = BF; for (const y of G.clearing.rows.sort((a, b) => a - b)) { G.grid.splice(y, 1); G.grid.unshift(Array(G.CW).fill(null)); } G.clearing = null; G.spawn(); },
  gameOver() { const G = BF; if (G.over) return; G.over = true; G.overT = 0; AU.fx('crash'); FX.shake = 20; },
  key(k, rep) {
    const G = BF; if (pauseKey(G, k)) return; if (G.over || G.ready > 0 || G.clearing) return;
    if (k === 'left') G.move(-1); else if (k === 'right') G.move(1);
    else if (k === 'ok') { if (!rep) G.rotate(1); }
    else if (k === 'up') { if (!rep) G.hardDrop(); }
    else if (k === 'down') { if (G.fits(G.p, G.p.rot, G.p.x, G.p.y + 1)) { G.p.y++; G.score += 1; G.fall = 0; } }
    else if (k === 'ff' || k === 'rew') G.holdPiece();
  },
  pause(on) { if (!BF.over) BF.paused = on; },
  update(dt) {
    const G = BF; if (G.paused) return;
    if (G.over) { G.overT += dt; if (G.overT > 1.8) APP.go(OVER, { game: 'blockfall', id: 'blockfall', score: G.score, info: G.lines + ' Reihen · Level ' + G.level }); return; }
    if (G.ready > 0) { G.ready -= dt; return; }
    if (G.clearing) { G.clearing.t += dt; if (G.clearing.t > 0.32) G.finishClear(); return; }
    let h = 0; for (let y = 0; y < G.CH; y++) if (G.grid[y].some(c => c)) { h = G.CH - y; break; } AU.mood = h > 13 ? 1 : 0;
    const p = G.p;
    if (G.fits(p, p.rot, p.x, p.y + 1)) { G.lock = 0; G.fall += dt; const sp = HELD.down ? Math.min(0.04, G.speed()) : G.speed(); while (G.fall >= sp) { G.fall -= sp; if (G.fits(p, p.rot, p.x, p.y + 1)) p.y++; else break; } }
    else { G.lock += dt; if (G.lock > 0.5) G.place(); }
  },
  block(x0, y0, s, col, a) {
    X.globalAlpha = a == null ? 1 : a;
    const g = X.createLinearGradient(x0, y0, x0 + s, y0 + s); g.addColorStop(0, col); g.addColorStop(1, mixHex(col, '#1e1b4b', 0.55));
    rr(X, x0 + 2, y0 + 2, s - 4, s - 4, 7); X.fillStyle = g; X.fill(); X.lineWidth = 2; X.strokeStyle = 'rgba(255,255,255,.55)'; X.stroke();
    X.fillStyle = 'rgba(255,255,255,.28)'; rr(X, x0 + 7, y0 + 6, s - 14, s * 0.22, 4); X.fill();
    X.globalAlpha = 1;
  },
  mini(k, cx, cy, s) { if (!k) return; const sh = BF_SHAPES[k]; const xs = sh.m.map(m => m[0]), ys = sh.m.map(m => m[1]); const w = (Math.max(...xs) - Math.min(...xs) + 1) * s, h = (Math.max(...ys) - Math.min(...ys) + 1) * s; for (const [x, y] of sh.m) BF.block(cx - w / 2 + (x - Math.min(...xs)) * s, cy - h / 2 + (y - Math.min(...ys)) * s, s, sh.c); },
  draw() {
    const G = BF, cs = G.CS, ox = G.OX, oy = G.OY, bw = G.CW * cs, bh = G.CH * cs;
    drawBackdrop('#0c1440');
    // Hintergrundsäulen
    X.globalCompositeOperation = 'lighter'; for (let i = 0; i < 6; i++) { const x = (i * 360 + APP.t * 20) % (W + 300) - 150; glow(i % 2 ? '#7c3aed' : '#0891b2', x, H - 80, 220, 0.12); } X.globalCompositeOperation = 'source-over';
    rr(X, ox - 10, oy - 10, bw + 20, bh + 20, 16); X.fillStyle = 'rgba(8,8,28,.92)'; X.fill(); X.strokeStyle = C.cyan; X.lineWidth = 3; X.shadowColor = C.cyan; X.shadowBlur = 24; X.stroke(); X.shadowBlur = 0;
    X.strokeStyle = 'rgba(99,102,241,.12)'; X.lineWidth = 1; X.beginPath(); for (let i = 1; i < G.CW; i++) { X.moveTo(ox + i * cs, oy); X.lineTo(ox + i * cs, oy + bh); } for (let j = 1; j < G.CH; j++) { X.moveTo(ox, oy + j * cs); X.lineTo(ox + bw, oy + j * cs); } X.stroke();
    for (let y = 0; y < G.CH; y++) for (let x = 0; x < G.CW; x++) { const c = G.grid[y][x]; if (!c) continue; const cl = G.clearing && G.clearing.rows.includes(y); if (cl) { X.fillStyle = '#fff'; X.globalAlpha = 1 - G.clearing.t / 0.32; X.fillRect(ox + x * cs, oy + y * cs, cs, cs); X.globalAlpha = 1; } else G.block(ox + x * cs, oy + y * cs, cs, c); }
    if (!G.over && !G.clearing && G.p) {
      const gy = G.ghostY(), col = BF_SHAPES[G.p.k].c;
      for (const [x, y] of G.cells(G.p, G.p.rot, G.p.x, gy)) if (y >= 0) { rr(X, ox + x * cs + 4, oy + y * cs + 4, cs - 8, cs - 8, 7); X.strokeStyle = col; X.globalAlpha = 0.5; X.lineWidth = 2; X.stroke(); X.globalAlpha = 1; }
      X.globalCompositeOperation = 'lighter'; for (const [x, y] of G.cells(G.p, G.p.rot, G.p.x, G.p.y)) if (y >= 0) glow(col, ox + x * cs + cs / 2, oy + y * cs + cs / 2, 46, 0.35); X.globalCompositeOperation = 'source-over';
      for (const [x, y] of G.cells(G.p, G.p.rot, G.p.x, G.p.y)) if (y >= 0) G.block(ox + x * cs, oy + y * cs, cs, col);
    }
    if (G.over) { X.fillStyle = 'rgba(5,6,15,' + Math.min(0.7, G.overT) + ')'; X.fillRect(ox, oy, bw, bh); }
    FX.draw();
    // links: Halten und Werte
    const lx = 380; gameTitle('BLOCKFALL', C.cyan, 160, 120);
    txt('HALTEN', lx, 210, { s: 22, w: 700, c: C.mute, a: 'center' }); rr(X, lx - 110, 225, 220, 150, 18); X.fillStyle = 'rgba(20,16,50,.9)'; X.fill(); X.strokeStyle = G.canHold ? 'rgba(168,85,247,.6)' : 'rgba(100,100,120,.4)'; X.lineWidth = 2; X.stroke(); X.globalAlpha = G.canHold ? 1 : 0.4; G.mini(G.hold, lx, 300, 32); X.globalAlpha = 1;
    statBlock(lx - 110, 460, 'PUNKTE', fmt(G.score), C.gold); statBlock(lx - 110, 580, 'REIHEN', String(G.lines), '#e9d5ff', 40); statBlock(lx - 110, 690, 'LEVEL', String(G.level), C.pink, 40); statBlock(lx - 110, 800, 'REKORD', fmt(Math.max(G.score, BEST.get('blockfall'))), C.mute, 32);
    // rechts: Vorschau und Steuerung
    const rx = 1460; txt('ALS NÄCHSTES', rx, 210, { s: 22, w: 700, c: C.mute, a: 'center' }); rr(X, rx - 110, 225, 220, 400, 18); X.fillStyle = 'rgba(20,16,50,.9)'; X.fill(); X.strokeStyle = 'rgba(34,211,238,.5)'; X.lineWidth = 2; X.stroke();
    G.next.forEach((k, i) => G.mini(k, rx, 300 + i * 120, i ? 26 : 34));
    [['◀ ▶', 'schieben'], ['OK', 'drehen'], ['▲', 'fallen lassen'], ['▼', 'schneller'], ['⏪ ⏩', 'halten']].forEach(([a, b], i) => { txt(a, rx - 100, 720 + i * 44, { s: 24, w: 900, c: C.cyan }); txt(b, rx - 10, 720 + i * 44, { s: 24, w: 500, c: '#e9d5ff' }); });
    if (G.ready > 0) txt('LOS GEHT’S!', ox + bw / 2, oy + bh / 2, { s: 64, w: 900, a: 'center', c: '#fff', glow: C.pink, gb: 30 });
    pauseDraw(G); drawScan();
  },
};
