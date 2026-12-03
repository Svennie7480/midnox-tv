// midnox Arcade – NEON SNAKE
'use strict';
const SNAKE = {
  COLS: 44, ROWS: 22, CS: 40, OX: 80, OY: 150,
  mode: 'snake',
  enter(mode) {
    const S = SNAKE; S.mode = mode || 'snake'; S.wrap = S.mode === 'snakeendlos'; S.turbo = S.mode === 'snaketurbo';
    S.score = 0; S.level = 1; S.eaten = 0; S.combo = 0; S.lastEat = -9; S.paused = false; S.psel = 0; S.dead = false; S.deadT = 0;
    S.pw = { slow: 0, phase: 0, x2: 0 }; S.items = []; S.goldIn = 5; S.t = 0;
    S.setupLevel(); AU.play('snake'); AU.mood = 0;
  },
  need() { return 6 + SNAKE.level * 2; },
  setupLevel() {
    const S = SNAKE; S.walls = new Set(); S.items = [];
    if (!S.wrap) { const rnd = RNG(S.level * 7919 + 13), C2 = S.COLS, R2 = S.ROWS, add = (x, y) => { if (x >= 0 && y >= 0 && x < C2 && y < R2) { S.walls.add(x + ',' + y); S.walls.add((C2 - 1 - x) + ',' + y); } };
      const lv = S.level;
      if (lv === 2) { for (let i = 0; i < 4; i++) { add(10, 5 + i); add(10, 13 + i); } }
      else if (lv === 3) { for (let x = 14; x < 22; x++) add(x, 11); for (let y = 6; y < 17; y++) add(21, y); }
      else if (lv === 4) { for (let x = 6; x < 20; x++) { add(x, 6); add(x, 15); } }
      else if (lv === 5) { for (let x = 12; x < 22; x++) { if (x !== 16 && x !== 17) { add(x, 5); add(x, 16); } } for (let y = 5; y < 17; y++) if (y !== 10 && y !== 11) add(12, y); }
      else if (lv >= 6) { for (let i = 0; i < 6 + lv; i++) { const x = 3 + Math.floor(rnd() * 17), y = 2 + Math.floor(rnd() * 18), hz = rnd() < 0.5, len = 2 + Math.floor(rnd() * 4); for (let k = 0; k < len; k++) add(hz ? x + k : x, hz ? y : y + k); } }
      // Startbereich frei halten
      for (let x = 4; x < 16; x++) for (let y = 9; y < 13; y++) { S.walls.delete(x + ',' + y); }
    }
    const len = S.turbo ? 5 : 4;
    S.body = []; for (let i = 0; i < len; i++) S.body.push({ x: 8 - i, y: 11 });
    S.prev = S.body.map(p => ({ x: p.x, y: p.y })); S.dir = { x: 1, y: 0 }; S.q = []; S.acc = 0; S.grow = 0;
    S.food = S.freeCell(); S.ready = 1.6; S.levelT = 0;
  },
  speed() { const S = SNAKE; let d = S.turbo ? 0.065 : Math.max(0.06, 0.125 - (S.level - 1) * 0.008); if (S.wrap) d = Math.max(0.055, 0.115 - S.body.length * 0.0007); if (S.pw.slow > 0) d *= 1.6; return d; },
  freeCell() {
    const S = SNAKE, occ = new Set(S.body.map(p => p.x + ',' + p.y)); S.items.forEach(i => occ.add(i.x + ',' + i.y)); if (S.food) occ.add(S.food.x + ',' + S.food.y);
    const h = S.body[0];
    for (let n = 0; n < 500; n++) { const x = 1 + Math.floor(Math.random() * (S.COLS - 2)), y = 1 + Math.floor(Math.random() * (S.ROWS - 2)), k = x + ',' + y; if (!occ.has(k) && !S.walls.has(k) && Math.abs(x - h.x) + Math.abs(y - h.y) > 4) return { x, y }; }
    return { x: 2, y: 2 };
  },
  key(k) {
    const S = SNAKE;
    if (S.paused) { if (k === 'up' || k === 'down') { S.psel = (S.psel + (k === 'up' ? 2 : 1)) % 3; AU.fx('move'); } else if (k === 'ok') { AU.fx('ok'); if (S.psel === 0) S.paused = false; else if (S.psel === 1) APP.go(SNAKE, S.mode); else APP.go(HUB); } else if (k === 'back' || k === 'playpause' || k === 'menu') S.paused = false; return; }
    if (k === 'back' || k === 'playpause' || k === 'menu') { if (!S.dead) { S.paused = true; S.psel = 0; AU.fx('back'); } return; }
    const D = { up: { x: 0, y: -1 }, down: { x: 0, y: 1 }, left: { x: -1, y: 0 }, right: { x: 1, y: 0 } }[k]; if (!D) return;
    const lastD = S.q.length ? S.q[S.q.length - 1] : S.dir;
    if ((D.x === -lastD.x && D.y === -lastD.y) || (D.x === lastD.x && D.y === lastD.y)) return;
    if (S.q.length < 3) S.q.push(D);
  },
  pause(on) { if (!SNAKE.dead) SNAKE.paused = on; },
  update(dt) {
    const S = SNAKE; if (S.paused) return; S.t += dt; S.levelT += dt;
    if (S.dead) { S.deadT += dt; if (S.deadT > 1.8) APP.go(OVER, { game: 'snake', id: S.mode, mode: { snake: 'Klassik', snakeendlos: 'Endlos', snaketurbo: 'Turbo' }[S.mode], score: S.score, info: 'Level ' + S.level + ' · Länge ' + S.body.length }); return; }
    if (S.ready > 0) { S.ready -= dt; return; }
    for (const k in S.pw) S.pw[k] = Math.max(0, S.pw[k] - dt);
    for (const it of S.items) it.t -= dt; S.items = S.items.filter(it => it.t > 0);
    AU.mood = S.combo >= 2 ? 1 : 0;
    S.acc += dt; const sp = S.speed();
    while (S.acc >= sp && !S.dead) { S.acc -= sp; S.stepOnce(); }
  },
  stepOnce() {
    const S = SNAKE;
    if (S.q.length) S.dir = S.q.shift();
    S.prev = S.body.map(p => ({ x: p.x, y: p.y }));
    const h = S.body[0]; let nx = h.x + S.dir.x, ny = h.y + S.dir.y;
    const phase = S.pw.phase > 0;
    if (S.wrap || phase) { nx = (nx + S.COLS) % S.COLS; ny = (ny + S.ROWS) % S.ROWS; }
    const k = nx + ',' + ny;
    const hitWall = nx < 0 || ny < 0 || nx >= S.COLS || ny >= S.ROWS || (!phase && S.walls.has(k));
    const hitSelf = !phase && S.body.slice(0, S.body.length - (S.grow > 0 ? 0 : 1)).some(p => p.x === nx && p.y === ny);
    if (hitWall || hitSelf) return S.die();
    S.body.unshift({ x: nx, y: ny });
    if (S.grow > 0) { S.grow--; S.prev.push(S.prev[S.prev.length - 1]); } else { S.body.pop(); }
    const px = S.OX + nx * S.CS + S.CS / 2, py = S.OY + ny * S.CS + S.CS / 2;
    if (S.food && nx === S.food.x && ny === S.food.y) {
      S.combo = S.t - S.lastEat < 3.2 ? Math.min(5, S.combo + 1) : 0; S.lastEat = S.t;
      const pts = Math.round(10 * S.level * (1 + S.combo * 0.5) * (S.pw.x2 > 0 ? 2 : 1)); S.score += pts; S.grow += 2; S.eaten++;
      FX.burst(px, py, C.pink, 18, 320); FX.float('+' + pts + (S.combo ? '  ×' + (1 + S.combo * 0.5) : ''), px, py - 20, S.combo ? C.gold : '#fff');
      AU.fx('eat', S.combo); S.food = S.freeCell();
      if (--S.goldIn <= 0) { S.goldIn = 5 + Math.floor(Math.random() * 3); const c = S.freeCell(); S.items.push({ x: c.x, y: c.y, k: 'gold', t: 6, max: 6 }); }
      else if (Math.random() < 0.16) { const c = S.freeCell(); S.items.push({ x: c.x, y: c.y, k: ['cut', 'slow', 'phase', 'x2'][Math.floor(Math.random() * 4)], t: 9, max: 9 }); }
      if (!S.wrap && !S.turbo && S.eaten >= S.need()) return S.levelUp();
    }
    for (const it of S.items.slice()) if (it.x === nx && it.y === ny) {
      S.items.splice(S.items.indexOf(it), 1);
      if (it.k === 'gold') { const pts = Math.round((50 + it.t * 15) * S.level * (S.pw.x2 > 0 ? 2 : 1)); S.score += pts; FX.burst(px, py, C.gold, 34, 420); FX.float('+' + pts, px, py - 20, C.gold, 44); AU.fx('gold'); FX.flash = 0.25; FX.flashC = C.gold; }
      else { AU.fx('power'); FX.burst(px, py, C.cyan, 26, 380);
        if (it.k === 'cut') { const n = Math.min(4, S.body.length - 3); for (let i = 0; i < n; i++) { const t = S.body.pop(); S.prev.pop(); FX.burst(S.OX + t.x * S.CS + 20, S.OY + t.y * S.CS + 20, C.violet, 6, 200); } S.score += 20 * S.level; FX.float('✂ KÜRZER', px, py - 20, C.cyan); }
        if (it.k === 'slow') { S.pw.slow = 7; FX.float('⏳ ZEITLUPE', px, py - 20, C.cyan); }
        if (it.k === 'phase') { S.pw.phase = 6; FX.float('✦ GEISTERMODUS', px, py - 20, C.cyan); }
        if (it.k === 'x2') { S.pw.x2 = 10; FX.float('×2 PUNKTE', px, py - 20, C.gold); }
      }
    }
  },
  levelUp() { const S = SNAKE; S.level++; S.eaten = 0; S.score += 100 * (S.level - 1); AU.fx('level'); FX.flash = 0.6; FX.flashC = C.violet; S.setupLevel(); },
  die() { const S = SNAKE; S.dead = true; S.deadT = 0; AU.fx('crash'); FX.shake = 24; S.body.forEach((p, i) => setTimeout(() => { if (APP.scene === SNAKE) FX.burst(S.OX + p.x * S.CS + 20, S.OY + p.y * S.CS + 20, i % 2 ? C.pink : C.cyan, 6, 260); }, i * 18)); },
  draw() {
    const S = SNAKE, cs = S.CS, ox = S.OX, oy = S.OY, aw = S.COLS * cs, ah = S.ROWS * cs;
    drawBackdrop('#14082e');
    // Spielfeld
    X.fillStyle = 'rgba(10,8,30,0.85)'; X.fillRect(ox, oy, aw, ah);
    X.strokeStyle = 'rgba(124,58,237,0.13)'; X.lineWidth = 1; X.beginPath(); for (let i = 1; i < S.COLS; i++) { X.moveTo(ox + i * cs, oy); X.lineTo(ox + i * cs, oy + ah); } for (let j = 1; j < S.ROWS; j++) { X.moveTo(ox, oy + j * cs); X.lineTo(ox + aw, oy + j * cs); } X.stroke();
    const bc = S.pw.phase > 0 ? C.violet : S.wrap ? C.violet : C.cyan;
    X.strokeStyle = bc; X.lineWidth = 4; X.shadowColor = bc; X.shadowBlur = 24; if (S.wrap) X.setLineDash([18, 14]); X.strokeRect(ox - 4, oy - 4, aw + 8, ah + 8); X.setLineDash([]); X.shadowBlur = 0;
    // Hindernisse
    for (const k of S.walls) { const [wx, wy] = k.split(',').map(Number), x0 = ox + wx * cs, y0 = oy + wy * cs; rr(X, x0 + 3, y0 + 3, cs - 6, cs - 6, 6); const g = X.createLinearGradient(x0, y0, x0, y0 + cs); g.addColorStop(0, '#6d28d9'); g.addColorStop(1, '#3b0764'); X.fillStyle = g; X.fill(); X.strokeStyle = '#c084fc'; X.lineWidth = 2; X.stroke(); }
    // Futter und Gegenstände
    const pulse = 1 + Math.sin(APP.t * 8) * 0.12;
    if (S.food) { const fx = ox + S.food.x * cs + cs / 2, fy = oy + S.food.y * cs + cs / 2; X.globalCompositeOperation = 'lighter'; glow(C.pink, fx, fy, 50 * pulse, 0.8); X.globalCompositeOperation = 'source-over'; X.fillStyle = '#fff'; X.beginPath(); X.arc(fx, fy, 9 * pulse, 0, 7); X.fill(); X.strokeStyle = C.pink; X.lineWidth = 3; X.beginPath(); X.arc(fx, fy, 15, APP.t * 3, APP.t * 3 + 4); X.stroke(); }
    for (const it of S.items) {
      const fx = ox + it.x * cs + cs / 2, fy = oy + it.y * cs + cs / 2, col = it.k === 'gold' ? C.gold : it.k === 'x2' ? C.orange : C.cyan;
      if (it.t < 2 && Math.sin(APP.t * 20) < 0) continue;
      X.globalCompositeOperation = 'lighter'; glow(col, fx, fy, 56 * pulse, 0.85); X.globalCompositeOperation = 'source-over';
      X.strokeStyle = col; X.lineWidth = 4; X.beginPath(); X.arc(fx, fy, 19, -Math.PI / 2, -Math.PI / 2 + 6.283 * it.t / it.max); X.stroke();
      txt({ gold: '★', cut: '✂', slow: '⏳', phase: '✦', x2: '×2' }[it.k], fx, fy + 11, { s: it.k === 'x2' ? 22 : 28, w: 900, a: 'center', c: '#fff' });
    }
    // Schlange (weich zwischen den Feldern bewegt)
    const f = S.dead || S.ready > 0 ? 1 : clamp(S.acc / S.speed(), 0, 1), n = S.body.length, pts = [];
    for (let i = 0; i < n; i++) { const a = S.prev[i] || S.body[i], b = S.body[i]; let ax = a.x, ay = a.y; if (Math.abs(b.x - a.x) > 1 || Math.abs(b.y - a.y) > 1) { ax = b.x; ay = b.y; } pts.push({ x: ox + lerp(ax, b.x, f) * cs + cs / 2, y: oy + lerp(ay, b.y, f) * cs + cs / 2 }); }
    const ghost = S.pw.phase > 0, alpha = S.dead ? Math.max(0, 1 - S.deadT * 1.2) : ghost ? 0.55 + Math.sin(APP.t * 12) * 0.2 : 1;
    X.globalAlpha = alpha; X.globalCompositeOperation = 'lighter';
    for (let i = n - 1; i >= 0; i -= 2) glow(i < n / 2 ? C.cyan : C.pink, pts[i].x, pts[i].y, 44, 0.32);
    X.globalCompositeOperation = 'source-over';
    for (let i = n - 1; i >= 1; i--) { const t = i / Math.max(1, n - 1), col = mixHex('#22d3ee', '#ec4899', t); X.strokeStyle = col; X.lineCap = 'round'; X.lineWidth = 30 - t * 10; const a = pts[i], b = pts[i - 1]; if (Math.hypot(a.x - b.x, a.y - b.y) < cs * 1.5) { X.beginPath(); X.moveTo(a.x, a.y); X.lineTo(b.x, b.y); X.stroke(); } }
    for (let i = n - 1; i >= 1; i -= 3) { X.fillStyle = 'rgba(255,255,255,0.18)'; X.beginPath(); X.arc(pts[i].x, pts[i].y, 4, 0, 7); X.fill(); }
    const hd = pts[0], d = S.dir; X.fillStyle = '#e0fbff'; X.beginPath(); X.arc(hd.x, hd.y, 18, 0, 7); X.fill();
    const ex = -d.y, ey = d.x; for (const sgn of [-1, 1]) { const px = hd.x + d.x * 6 + ex * 8 * sgn, py = hd.y + d.y * 6 + ey * 8 * sgn; X.fillStyle = '#0b0520'; X.beginPath(); X.arc(px, py, 5.5, 0, 7); X.fill(); X.fillStyle = '#fff'; X.beginPath(); X.arc(px + d.x * 2, py + d.y * 2, 2, 0, 7); X.fill(); }
    if (Math.sin(APP.t * 5) > 0.7 && !S.dead) { X.strokeStyle = C.pink; X.lineWidth = 3; X.beginPath(); X.moveTo(hd.x + d.x * 18, hd.y + d.y * 18); X.lineTo(hd.x + d.x * 30, hd.y + d.y * 30); X.stroke(); }
    X.globalAlpha = 1;
    FX.draw();
    // Kopfzeile
    txt('NEON SNAKE', ox, 92, { s: 46, w: 900, c: '#fff', glow: C.cyan });
    txt({ snake: 'KLASSIK', snakeendlos: 'ENDLOS', snaketurbo: 'TURBO' }[S.mode], ox + 340, 92, { s: 26, w: 800, c: C.pink });
    txt(fmt(S.score), W / 2, 100, { s: 64, w: 900, a: 'center', c: C.gold, glow: '#f59e0b' });
    let hx = ox + aw;
    txt('REKORD ' + fmt(Math.max(BEST.get(S.mode), S.score)), hx, 70, { s: 24, w: 700, a: 'right', c: C.mute });
    const info = (S.wrap || S.turbo ? '' : 'LEVEL ' + S.level + ' · ' + S.eaten + '/' + S.need() + '   ') + 'LÄNGE ' + S.body.length;
    txt(info, hx, 104, { s: 26, w: 800, a: 'right', c: '#e9d5ff' });
    let px = ox + 620; for (const [k, ic, col] of [['slow', '⏳', C.cyan], ['phase', '✦', C.violet], ['x2', '×2', C.orange]]) if (S.pw[k] > 0) { rr(X, px, 66, 110, 44, 22); X.fillStyle = col + '33'; X.fill(); X.strokeStyle = col; X.lineWidth = 2; X.stroke(); txt(ic + ' ' + Math.ceil(S.pw[k]), px + 55, 97, { s: 24, w: 800, a: 'center', c: '#fff' }); px += 124; }
    if (S.combo >= 1 && S.t - S.lastEat < 3.2) txt('COMBO ×' + (1 + S.combo * 0.5), W / 2, 136, { s: 22, w: 900, a: 'center', c: C.gold });
    if (S.ready > 0 && !S.dead) { X.fillStyle = 'rgba(5,6,15,.45)'; X.fillRect(ox, oy, aw, ah); txt(S.levelT < 1.7 && S.level > 1 ? 'LEVEL ' + S.level : 'BEREIT?', W / 2, H / 2, { s: 110, w: 900, a: 'center', c: '#fff', glow: C.pink, gb: 40 }); txt('Steuern mit ◀ ▶ ▲ ▼', W / 2, H / 2 + 70, { s: 32, w: 600, a: 'center', c: '#e9d5ff' }); }
    if (S.paused) drawMenuBox('PAUSE', ['▶ Weiter', '↻ Neu starten', '⌂ Zum Menü'], S.psel);
    drawScan();
  },
};
function mixHex(a, b, t) { const p = h => [1, 3, 5].map(i => parseInt(h.substr(i, 2), 16)); const A = p(a), B = p(b); return 'rgb(' + A.map((v, i) => Math.round(v + (B[i] - v) * t)).join(',') + ')'; }
