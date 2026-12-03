// midnox Arcade – LICHTRENNER, BOMBENLEGER, BLASENSCHIESSER
'use strict';

// ================================================================ LICHTRENNER: Leuchtspuren-Duell
const LR = {
  GW: 92, GH: 46, CS: 20, OX: 40, OY: 120,
  COLS: ['#22d3ee', '#ec4899', '#a3e635', '#facc15'],
  enter() { const G = LR; G.score = 0; G.lives = 3; G.round = 1; G.paused = false; G.psel = 0; G.over = false; G.overT = 0; G.newRound(); AU.play('space'); },
  newRound() {
    const G = LR; G.grid = new Uint8Array(G.GW * G.GH); G.cv = document.createElement('canvas'); G.cv.width = G.GW * G.CS; G.cv.height = G.GH * G.CS; G.cx = G.cv.getContext('2d');
    const starts = [[10, 23, 1, 0], [81, 23, -1, 0], [46, 6, 0, 1], [46, 39, 0, -1]], nCpu = Math.min(3, 1 + Math.floor((G.round - 1) / 2));
    G.bikes = []; for (let i = 0; i <= nCpu; i++) { const [x, y, dx, dy] = starts[i]; G.bikes.push({ x, y, dx, dy, alive: true, cpu: i > 0, col: G.COLS[i], q: [] }); G.mark(G.bikes[i]); }
    G.acc = 0; G.rate = Math.min(22, 12 + G.round * 1.2); G.alive = 0; G.ready = 1.8; G.end = 0;
  },
  mark(b) { const G = LR; G.grid[b.y * G.GW + b.x] = G.bikes.indexOf(b) + 1 || 1; const c = G.cx; c.shadowColor = b.col; c.shadowBlur = 12; c.fillStyle = b.col; c.fillRect(b.x * G.CS + 3, b.y * G.CS + 3, G.CS - 6, G.CS - 6); c.shadowBlur = 0; },
  free(x, y) { const G = LR; return x >= 0 && y >= 0 && x < G.GW && y < G.GH && !G.grid[y * G.GW + x]; },
  key(k) {
    const G = LR; if (pauseKey(G, k)) return; const b = G.bikes && G.bikes[0]; if (!b || !b.alive) return;
    const D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[k]; if (!D) return;
    const last = b.q.length ? b.q[b.q.length - 1] : [b.dx, b.dy]; if ((D[0] === -last[0] && D[1] === -last[1]) || (D[0] === last[0] && D[1] === last[1])) return; if (b.q.length < 2) b.q.push(D);
  },
  pause(on) { if (!LR.over) LR.paused = on; },
  space(x, y, lim) { const G = LR, seen = new Set(), st = [[x, y]]; let n = 0; while (st.length && n < lim) { const [a, b] = st.pop(), k = b * G.GW + a; if (seen.has(k) || !G.free(a, b)) continue; seen.add(k); n++; st.push([a + 1, b], [a - 1, b], [a, b + 1], [a, b - 1]); } return n; },
  ai(b) {
    const G = LR, opts = [[b.dx, b.dy], [b.dy, -b.dx], [-b.dy, b.dx]]; let best = null, bs = -1;
    const me = G.bikes[0];
    for (const [dx, dy] of opts) { const nx = b.x + dx, ny = b.y + dy; if (!G.free(nx, ny)) continue; let sc = G.space(nx, ny, 250) + (dx === b.dx && dy === b.dy ? 8 : 0) + Math.random() * 6; if (me.alive) { const d = Math.abs(nx - (me.x + me.dx * 4)) + Math.abs(ny - (me.y + me.dy * 4)); sc += Math.max(0, 30 - d) * 0.6 * Math.min(1, G.round / 3); } if (sc > bs) { bs = sc; best = [dx, dy]; } }
    if (best) { b.dx = best[0]; b.dy = best[1]; }
  },
  update(dt) {
    const G = LR; if (G.paused) return;
    if (G.over) { G.overT += dt; if (G.overT > 1.8) APP.go(OVER, { game: 'licht', id: 'licht', score: G.score, info: (G.round - 1) + ' Runden gespielt' }); return; }
    if (G.ready > 0) { G.ready -= dt; return; }
    if (G.end) { G.end -= dt; if (G.end <= 0) { if (G.lives <= 0) { G.over = true; G.overT = 0; } else { G.round++; G.newRound(); } } return; }
    G.acc += dt * G.rate; G.alive += dt;
    while (G.acc >= 1) {
      G.acc -= 1;
      for (const b of G.bikes) { if (!b.alive) continue; if (!b.cpu && b.q.length) { const d = b.q.shift(); b.dx = d[0]; b.dy = d[1]; } if (b.cpu) G.ai(b); }
      const next = G.bikes.map(b => b.alive ? [b.x + b.dx, b.y + b.dy] : null);
      G.bikes.forEach((b, i) => { if (!b.alive) return; const [nx, ny] = next[i]; const head = next.some((n, j) => j !== i && n && n[0] === nx && n[1] === ny); if (!G.free(nx, ny) || head) G.crash(b); });
      G.bikes.forEach((b, i) => { if (!b.alive) return; b.x = next[i][0]; b.y = next[i][1]; G.mark(b); });
      if (G.bikes[0].alive) G.score += 1;
      const me = G.bikes[0], cpus = G.bikes.filter(b => b.cpu && b.alive);
      if (!me.alive) { G.lives--; G.end = 1.8; AU.fx('die'); break; }
      if (!cpus.length) { G.score += 300 * G.round; G.end = 1.8; AU.fx('level'); FX.float('RUNDE GEWONNEN! +' + 300 * G.round, W / 2, 420, C.gold, 56); break; }
    }
  },
  crash(b) { const G = LR; b.alive = false; const x = G.OX + b.x * G.CS + 10, y = G.OY + b.y * G.CS + 10; FX.burst(x, y, b.col, 50, 500, 1); AU.fx('boom', 0.5); FX.shake = 10; if (b.cpu && G.bikes[0].alive) { G.score += 100; FX.float('+100', x, y - 30, C.gold); } },
  draw() {
    const G = LR;
    X.fillStyle = '#03030c'; X.fillRect(0, 0, W, H);
    X.strokeStyle = 'rgba(34,211,238,.08)'; X.lineWidth = 1; X.beginPath(); for (let x = 0; x <= G.GW; x += 2) { X.moveTo(G.OX + x * G.CS, G.OY); X.lineTo(G.OX + x * G.CS, G.OY + G.GH * G.CS); } for (let y = 0; y <= G.GH; y += 2) { X.moveTo(G.OX, G.OY + y * G.CS); X.lineTo(G.OX + G.GW * G.CS, G.OY + y * G.CS); } X.stroke();
    X.strokeStyle = C.violet; X.lineWidth = 4; X.shadowColor = C.violet; X.shadowBlur = 20; X.strokeRect(G.OX - 3, G.OY - 3, G.GW * G.CS + 6, G.GH * G.CS + 6); X.shadowBlur = 0;
    X.drawImage(G.cv, G.OX, G.OY);
    for (const b of G.bikes) { if (!b.alive) continue; const x = G.OX + b.x * G.CS + 10, y = G.OY + b.y * G.CS + 10; X.globalCompositeOperation = 'lighter'; glow(b.col, x, y, 50, 0.8); X.globalCompositeOperation = 'source-over'; X.fillStyle = '#fff'; X.beginPath(); X.arc(x, y, 9, 0, 7); X.fill(); }
    FX.draw();
    txt('LICHTRENNER', 40, 80, { s: 44, w: 900, c: '#fff', glow: C.cyan }); txt(fmt(G.score), W / 2, 85, { s: 56, w: 900, a: 'center', c: C.gold });
    txt('RUNDE ' + G.round + ' · ' + '♥'.repeat(Math.max(0, G.lives)), W - 40, 80, { s: 32, w: 900, a: 'right', c: C.pink });
    if (G.ready > 0) txt('RUNDE ' + G.round + ' – ' + (G.bikes.length - 1) + ' Gegner', W / 2, 560, { s: 64, w: 900, a: 'center', c: '#fff', glow: C.cyan, gb: 30 });
    txt('◀ ▶ ▲ ▼ abbiegen · nicht in Spuren fahren · du bist Cyan', W / 2, H - 14, { s: 20, w: 500, a: 'center', c: 'rgba(233,213,255,.5)' });
    pauseDraw(G); drawScan();
  },
};

// ================================================================ BOMBENLEGER: Labyrinth mit Bomben gegen drei Gegner
const BL = {
  GW: 15, GH: 13, CS: 72, OX: 420, OY: 108,
  enter() { const G = BL; G.score = 0; G.lives = 3; G.round = 1; G.paused = false; G.psel = 0; G.over = false; G.overT = 0; G.newRound(); AU.play('brick'); },
  newRound() {
    const G = BL; G.T = []; for (let y = 0; y < G.GH; y++) { G.T.push([]); for (let x = 0; x < G.GW; x++) { const hard = x === 0 || y === 0 || x === G.GW - 1 || y === G.GH - 1 || (x % 2 === 0 && y % 2 === 0); G.T[y].push(hard ? 'H' : Math.random() < 0.62 ? 'S' : ' '); } }
    const corners = [[1, 1], [G.GW - 2, G.GH - 2], [G.GW - 2, 1], [1, G.GH - 2]];
    for (const [cx, cy] of corners) for (const [dx, dy] of [[0, 0], [1, 0], [-1, 0], [0, 1], [0, -1]]) { const x = cx + dx, y = cy + dy; if (G.T[y] && G.T[y][x] === 'S') G.T[y][x] = ' '; }
    G.items = {}; for (let y = 0; y < G.GH; y++) for (let x = 0; x < G.GW; x++) if (G.T[y][x] === 'S' && Math.random() < 0.22) G.items[x + ',' + y] = ['range', 'bomb', 'speed'][Math.floor(Math.random() * 3)];
    const cols = ['#22d3ee', '#ec4899', '#a3e635', '#fb923c'];
    G.pl = corners.map(([x, y], i) => ({ x, y, tx: x, ty: y, cpu: i > 0, col: cols[i], alive: true, range: 2, bombs: 1, speed: 4.2 + (i > 0 ? Math.min(1.2, G.round * 0.15) : 0), dir: [0, 0], think: 0 }));
    G.bombs = []; G.fire = []; G.ready = 1.8; G.end = 0; G.drop = [];
  },
  solid(x, y) { const c = BL.T[y] && BL.T[y][x]; return c === 'H' || c === 'S'; },
  bombAt(x, y) { return BL.bombs.find(b => b.x === x && b.y === y); },
  key(k) { const G = BL; if (pauseKey(G, k)) return; if (k === 'ok' && G.pl[0].alive && G.ready <= 0) G.place(G.pl[0]); },
  pause(on) { if (!BL.over) BL.paused = on; },
  place(p) { const G = BL, x = Math.round(p.x), y = Math.round(p.y); if (G.bombs.filter(b => b.owner === p).length >= p.bombs || G.bombAt(x, y)) return false; G.bombs.push({ x, y, t: 2.4, owner: p, range: p.range }); AU.fx('rot'); return true; },
  blastCells(b) { const G = BL, r = [[b.x, b.y]]; for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) for (let i = 1; i <= b.range; i++) { const x = b.x + dx * i, y = b.y + dy * i, c = G.T[y][x]; if (c === 'H') break; r.push([x, y]); if (c === 'S') break; } return r; },
  danger() { const G = BL, d = new Set(); for (const b of G.bombs) for (const [x, y] of G.blastCells(b)) d.add(x + ',' + y); for (const f of G.fire) d.add(f.x + ',' + f.y); return d; },
  explode(b) {
    const G = BL; G.bombs.splice(G.bombs.indexOf(b), 1); AU.fx('boom', 0.6); FX.shake = 8;
    for (const [x, y] of G.blastCells(b)) {
      G.fire.push({ x, y, t: 0.55 });
      if (G.T[y][x] === 'S') { G.T[y][x] = ' '; if (!b.owner.cpu) G.score += 10; const it = G.items[x + ',' + y]; if (it) G.drop.push({ x, y, k: it }); const [px, py] = G.px(x, y); FX.burst(px, py, '#a16207', 8, 200); }
      const ob = G.bombAt(x, y); if (ob && ob.t > 0.05) ob.t = 0.05;
      G.drop = G.drop.filter(d => !(d.x === x && d.y === y && d.born));
    }
    G.drop.forEach(d => d.born = true);
  },
  px(x, y) { return [BL.OX + x * BL.CS + BL.CS / 2, BL.OY + y * BL.CS + BL.CS / 2]; },
  stepMove(p, dir, dt) {
    const G = BL; if (!dir[0] && !dir[1]) return;
    const sp = p.speed * dt;
    // auf Gitterlinien einrasten
    if (dir[0]) { const ry = Math.round(p.y); if (Math.abs(p.y - ry) > 0.05) { p.y += Math.sign(ry - p.y) * Math.min(sp, Math.abs(ry - p.y)); return; } p.y = ry; const nx = p.x + dir[0] * sp, cell = Math.round(p.x) + dir[0]; const ahead = dir[0] > 0 ? nx > Math.round(p.x) : nx < Math.round(p.x); if (ahead && (G.solid(cell, ry) || (G.bombAt(cell, ry) && !(Math.round(p.x) === cell)))) { p.x = Math.round(p.x); return; } p.x = nx; }
    else { const rx = Math.round(p.x); if (Math.abs(p.x - rx) > 0.05) { p.x += Math.sign(rx - p.x) * Math.min(sp, Math.abs(rx - p.x)); return; } p.x = rx; const ny = p.y + dir[1] * sp, cell = Math.round(p.y) + dir[1]; const ahead = dir[1] > 0 ? ny > Math.round(p.y) : ny < Math.round(p.y); if (ahead && (G.solid(rx, cell) || G.bombAt(rx, cell))) { p.y = Math.round(p.y); return; } p.y = ny; }
  },
  bfs(sx, sy, goal, avoid) { const G = BL, q = [[sx, sy, null]], seen = new Set([sx + ',' + sy]); while (q.length) { const [x, y, f] = q.shift(); if (goal(x, y) && f) return f; if (goal(x, y) && !f) return [0, 0]; for (const d of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { const nx = x + d[0], ny = y + d[1], k = nx + ',' + ny; if (seen.has(k) || G.solid(nx, ny) || G.bombAt(nx, ny) || (avoid && avoid.has(k) && !goal(nx, ny))) continue; if (G.fire.some(f2 => f2.x === nx && f2.y === ny)) continue; seen.add(k); q.push([nx, ny, f || d]); } } return null; },
  ai(p, dt) {
    const G = BL, x = Math.round(p.x), y = Math.round(p.y), dg = G.danger();
    p.think -= dt;
    if (dg.has(x + ',' + y)) { const f = G.bfs(x, y, (a, b) => !dg.has(a + ',' + b)); p.dir = f || [0, 0]; return; }
    if (p.think > 0) { const nx = x + p.dir[0], ny = y + p.dir[1]; if (dg.has(nx + ',' + ny)) p.dir = [0, 0]; return; }
    p.think = 0.35 + Math.random() * 0.3;
    const me = G.pl[0], nearSoft = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => G.T[y + b][x + a] === 'S'), nearMe = me.alive && Math.abs(Math.round(me.x) - x) + Math.abs(Math.round(me.y) - y) <= p.range && (Math.round(me.x) === x || Math.round(me.y) === y);
    if ((nearSoft && Math.random() < 0.6) || nearMe) {
      const test = { x, y, range: p.range }, cells = new Set(G.blastCells(test).map(c => c[0] + ',' + c[1])); cells.forEach(c => dg.add(c));
      const esc = G.bfs(x, y, (a, b) => !dg.has(a + ',' + b), null);
      if (esc && G.place(p)) { p.dir = esc; p.think = 0.2; return; }
    }
    const item = G.drop.length ? G.drop[Math.floor(Math.random() * G.drop.length)] : null;
    const goal = item && Math.random() < 0.5 ? (a, b) => a === item.x && b === item.y : me.alive && Math.random() < 0.5 ? (a, b) => Math.abs(a - Math.round(me.x)) + Math.abs(b - Math.round(me.y)) <= 1 : (a, b) => [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([c, d]) => G.T[b + d] && G.T[b + d][a + c] === 'S');
    const f = G.bfs(x, y, goal, dg); p.dir = f || [[1, 0], [-1, 0], [0, 1], [0, -1]][Math.floor(Math.random() * 4)];
    const nx = x + p.dir[0], ny = y + p.dir[1]; if (dg.has(nx + ',' + ny)) p.dir = [0, 0];
  },
  update(dt) {
    const G = BL; if (G.paused) return;
    if (G.over) { G.overT += dt; if (G.overT > 1.8) APP.go(OVER, { game: 'bomben', id: 'bomben', score: G.score, info: 'Runde ' + G.round + ' erreicht' }); return; }
    if (G.ready > 0) { G.ready -= dt; return; }
    if (G.end) { G.end -= dt; if (G.end <= 0) { if (G.lives <= 0) { G.over = true; G.overT = 0; } else { G.round++; G.newRound(); } } return; }
    for (const b of G.bombs.slice()) { b.t -= dt; if (b.t <= 0) G.explode(b); }
    for (const f of G.fire) f.t -= dt; G.fire = G.fire.filter(f => f.t > 0);
    const me = G.pl[0]; me.dir = HELD.left ? [-1, 0] : HELD.right ? [1, 0] : HELD.up ? [0, -1] : HELD.down ? [0, 1] : [0, 0];
    for (const p of G.pl) { if (!p.alive) continue; if (p.cpu) G.ai(p, dt); G.stepMove(p, p.dir, dt);
      const x = Math.round(p.x), y = Math.round(p.y);
      const it = G.drop.find(d => d.x === x && d.y === y); if (it) { G.drop.splice(G.drop.indexOf(it), 1); if (it.k === 'range') p.range++; else if (it.k === 'bomb') p.bombs++; else p.speed = Math.min(7, p.speed + 0.6); if (!p.cpu) { AU.fx('item'); FX.float({ range: '🔥 REICHWEITE', bomb: '💣 +1 BOMBE', speed: '⚡ TEMPO' }[it.k], ...G.px(x, y), C.gold); } }
      if (G.fire.some(f => f.x === x && f.y === y)) { p.alive = false; const [px, py] = G.px(p.x, p.y); FX.burst(px, py, p.col, 40, 400); AU.fx('die'); if (p.cpu && me.alive) { G.score += 200; FX.float('+200', px, py - 30, C.gold); } }
    }
    const cpus = G.pl.filter(p => p.cpu && p.alive);
    if (!me.alive) { G.lives--; G.end = 2; } else if (!cpus.length) { G.score += 500; G.end = 2; AU.fx('level'); FX.float('RUNDE GEWONNEN! +500', W / 2, 500, C.gold, 56); }
  },
  draw() {
    const G = BL, cs = G.CS;
    drawBackdrop('#0f0a2e');
    for (let y = 0; y < G.GH; y++) for (let x = 0; x < G.GW; x++) {
      const c = G.T[y][x], x0 = G.OX + x * cs, y0 = G.OY + y * cs;
      if (c === 'H') { rr(X, x0 + 2, y0 + 2, cs - 4, cs - 4, 10); X.fillStyle = '#312e81'; X.fill(); X.strokeStyle = '#818cf8'; X.lineWidth = 2; X.stroke(); }
      else { X.fillStyle = (x + y) % 2 ? '#14112f' : '#181436'; X.fillRect(x0, y0, cs, cs); if (c === 'S') { rr(X, x0 + 6, y0 + 6, cs - 12, cs - 12, 8); X.fillStyle = '#7c2d12'; X.fill(); X.strokeStyle = '#fb923c'; X.lineWidth = 2; X.stroke(); X.strokeStyle = 'rgba(251,146,60,.4)'; X.beginPath(); X.moveTo(x0 + 10, y0 + cs / 2); X.lineTo(x0 + cs - 10, y0 + cs / 2); X.moveTo(x0 + cs / 2, y0 + 10); X.lineTo(x0 + cs / 2, y0 + cs / 2); X.stroke(); } }
    }
    for (const d of G.drop) { const [px, py] = G.px(d.x, d.y); glow(C.gold, px, py, 40, 0.6); txt({ range: '🔥', bomb: '💣', speed: '⚡' }[d.k], px, py + 14, { s: 38, a: 'center' }); }
    for (const b of G.bombs) { const [px, py] = G.px(b.x, b.y), s = 1 + Math.sin(APP.t * (8 + (2.4 - b.t) * 8)) * 0.08; X.fillStyle = '#0b0520'; X.beginPath(); X.arc(px, py + 4, 24 * s, 0, 7); X.fill(); X.strokeStyle = b.owner.col; X.lineWidth = 3; X.stroke(); glow('#fde047', px + 14, py - 18, 16, Math.random()); }
    X.globalCompositeOperation = 'lighter'; for (const f of G.fire) { const [px, py] = G.px(f.x, f.y); glow('#fb923c', px, py, 60, f.t * 1.8); glow('#fde047', px, py, 34, f.t * 1.8); } X.globalCompositeOperation = 'source-over';
    for (const p of G.pl) { if (!p.alive) continue; const [px, py] = G.px(p.x, p.y); X.globalCompositeOperation = 'lighter'; glow(p.col, px, py, 50, 0.45); X.globalCompositeOperation = 'source-over'; X.fillStyle = p.col; X.beginPath(); X.arc(px, py, 22, 0, 7); X.fill(); X.fillStyle = '#fff'; X.beginPath(); X.arc(px - 8, py - 4, 6, 0, 7); X.arc(px + 8, py - 4, 6, 0, 7); X.fill(); X.fillStyle = '#0b0520'; X.beginPath(); X.arc(px - 8 + p.dir[0] * 2, py - 4 + p.dir[1] * 2, 3, 0, 7); X.arc(px + 8 + p.dir[0] * 2, py - 4 + p.dir[1] * 2, 3, 0, 7); X.fill(); if (!p.cpu) txt('DU', px, py - 30, { s: 18, w: 900, a: 'center', c: '#fff' }); }
    FX.draw();
    txt('BOMBEN-', 40, 120, { s: 44, w: 900, c: '#fff', glow: C.orange }); txt('LEGER', 40, 168, { s: 44, w: 900, c: '#fff', glow: C.orange });
    statBlock(40, 250, 'PUNKTE', fmt(G.score), C.gold); statBlock(40, 370, 'RUNDE', String(G.round), C.orange, 40); statBlock(40, 480, 'REKORD', fmt(Math.max(G.score, BEST.get('bomben'))), C.mute, 32);
    const me = G.pl[0]; txt('LEBEN ' + '♥'.repeat(Math.max(0, G.lives)), 1540, 250, { s: 30, w: 900, c: C.pink }); txt('🔥 ' + me.range + '   💣 ' + me.bombs, 1540, 310, { s: 30, w: 800, c: '#fff' });
    txt('◀ ▶ ▲ ▼ laufen', 1540, 960, { s: 22, w: 500, c: 'rgba(233,213,255,.6)' }); txt('OK Bombe legen', 1540, 992, { s: 22, w: 500, c: 'rgba(233,213,255,.6)' });
    if (G.ready > 0) txt('RUNDE ' + G.round, W / 2, 560, { s: 80, w: 900, a: 'center', c: '#fff', glow: C.orange, gb: 30 });
    pauseDraw(G); drawScan();
  },
};

// ================================================================ BLASENSCHIESSER: Dreiergruppen platzen lassen
const BS = {
  R: 32, COLS: 15, OX: 0, TOP: 120, COLORS: ['#f43f5e', '#22d3ee', '#a3e635', '#facc15', '#a855f7', '#fb923c'],
  enter() { const G = BS; G.OX = (W - (G.COLS * G.R * 2 + G.R)) / 2; G.score = 0; G.level = 1; G.paused = false; G.psel = 0; G.over = false; G.overT = 0; G.newLevel(); AU.play('frog'); },
  newLevel() {
    const G = BS; G.nc = Math.min(6, 3 + G.level); G.rows = []; G.shift = 0;
    for (let r = 0; r < 6 + Math.min(4, G.level); r++) G.pushRow(false);
    G.ang = -Math.PI / 2; G.shot = null; G.cur = G.rand(); G.next = G.rand(); G.misses = 0; G.drop = 0;
  },
  pushRow(top) { const G = BS, row = { off: 0, c: [] }; for (let i = 0; i < G.COLS; i++) row.c.push(Math.floor(Math.random() * G.nc)); if (top) { G.rows.unshift(row); G.shift = 1 - G.shift; } else G.rows.push(row); G.rows.forEach((r, i) => r.off = (i + G.shift) % 2); },
  rand() { const G = BS, have = new Set(); G.rows.forEach(r => r.c.forEach(c => { if (c >= 0) have.add(c); })); const a = [...have]; return a.length ? a[Math.floor(Math.random() * a.length)] : Math.floor(Math.random() * G.nc); },
  pos(r, c) { const G = BS, row = G.rows[r]; return [G.OX + G.R + c * G.R * 2 + (row && row.off ? G.R : 0), G.TOP + G.R + r * G.R * 1.74]; },
  cell(r, c) { const row = BS.rows[r]; return row && c >= 0 && c < BS.COLS ? row.c[c] : undefined; },
  nbs(r, c) { const off = BS.rows[r] ? BS.rows[r].off : (r + BS.shift) % 2; const d = off ? [[0, -1], [0, 1], [-1, 0], [-1, 1], [1, 0], [1, 1]] : [[0, -1], [0, 1], [-1, -1], [-1, 0], [1, -1], [1, 0]]; return d.map(([a, b]) => [r + a, c + b]); },
  key(k, rep) { const G = BS; if (pauseKey(G, k)) return; if (G.over) return; if (k === 'ok' && !G.shot) G.fire(); else if (k === 'down' && !rep && !G.shot) { [G.cur, G.next] = [G.next, G.cur]; AU.fx('rot'); } },
  pause(on) { if (!BS.over) BS.paused = on; },
  fire() { const G = BS, sp = 1800; G.shot = { x: W / 2, y: 1000, vx: Math.cos(G.ang) * sp, vy: Math.sin(G.ang) * sp, c: G.cur }; G.cur = G.next; G.next = G.rand(); AU.fx('shot'); },
  update(dt) {
    const G = BS; if (G.paused) return;
    if (G.over) { G.overT += dt; if (G.overT > 1.8) APP.go(OVER, { game: 'blasen', id: 'blasen', score: G.score, info: 'Level ' + G.level + ' erreicht' }); return; }
    G.ang = clamp(G.ang + ((HELD.right ? 1 : 0) - (HELD.left ? 1 : 0)) * 1.6 * dt, -Math.PI + 0.12, -0.12);
    const s = G.shot; if (!s) return;
    const steps = 6; for (let i = 0; i < steps && G.shot; i++) {
      s.x += s.vx * dt / steps; s.y += s.vy * dt / steps;
      if (s.x < G.OX + G.R) { s.x = G.OX + G.R; s.vx = Math.abs(s.vx); AU.fx('bounce'); } if (s.x > G.OX + G.COLS * G.R * 2 + G.R - G.R) { s.x = G.OX + G.COLS * G.R * 2; s.vx = -Math.abs(s.vx); AU.fx('bounce'); }
      let hit = s.y < G.TOP + G.R; if (!hit) for (let r = 0; r < G.rows.length && !hit; r++) for (let c = 0; c < G.COLS; c++) if (G.rows[r].c[c] >= 0) { const [x, y] = G.pos(r, c); if (Math.hypot(x - s.x, y - s.y) < G.R * 1.75) { hit = true; break; } }
      if (hit) G.snap();
    }
  },
  snap() {
    const G = BS, s = G.shot; G.shot = null;
    let best = null, bd = 1e9;
    const nR = G.rows.length; for (let r = 0; r <= nR; r++) { if (r === G.rows.length) G.rows.push({ off: (r + G.shift) % 2, c: Array(G.COLS).fill(-1) }); for (let c = 0; c < G.COLS; c++) { if (G.rows[r].c[c] >= 0) continue; const [x, y] = G.pos(r, c); const d = Math.hypot(x - s.x, y - s.y); const attached = r === 0 || G.nbs(r, c).some(([a, b]) => G.cell(a, b) >= 0); if (attached && d < bd) { bd = d; best = [r, c]; } } }
    if (!best) return; const [r, c] = best; G.rows[r].c[c] = s.c;
    // Gruppe suchen
    const grp = [], seen = new Set([r + ',' + c]), st = [[r, c]]; while (st.length) { const [a, b] = st.pop(); grp.push([a, b]); for (const [x, y] of G.nbs(a, b)) { const k = x + ',' + y; if (!seen.has(k) && G.cell(x, y) === s.c) { seen.add(k); st.push([x, y]); } } }
    if (grp.length >= 3) {
      for (const [a, b] of grp) { const [x, y] = G.pos(a, b); FX.burst(x, y, G.COLORS[s.c], 10, 280); G.rows[a].c[b] = -1; }
      // hängende Blasen fallen lassen
      const keep = new Set(), q = []; G.rows[0] && G.rows[0].c.forEach((v, i) => { if (v >= 0) { keep.add('0,' + i); q.push([0, i]); } });
      while (q.length) { const [a, b] = q.pop(); for (const [x, y] of G.nbs(a, b)) { const k = x + ',' + y; if (!keep.has(k) && G.cell(x, y) >= 0) { keep.add(k); q.push([x, y]); } } }
      let fall = 0; G.rows.forEach((row, a) => row.c.forEach((v, b) => { if (v >= 0 && !keep.has(a + ',' + b)) { const [x, y] = G.pos(a, b); FX.burst(x, y, G.COLORS[v], 6, 200); row.c[b] = -1; fall++; } }));
      const pts = grp.length * 10 + fall * 20 * (fall > 3 ? 2 : 1); G.score += pts; AU.fx('line', Math.min(3, Math.floor(grp.length / 3))); FX.float('+' + pts + (fall ? '  ' + fall + ' fallen!' : ''), W / 2, 700, C.gold, 40);
      G.misses = 0;
    } else { AU.fx('bounce', 3); G.misses++; if (G.misses >= Math.max(3, 7 - G.level)) { G.misses = 0; G.pushRow(true); FX.shake = 8; AU.fx('drop'); } }
    while (G.rows.length && G.rows[G.rows.length - 1].c.every(v => v < 0)) G.rows.pop();
    if (!G.rows.length || G.rows.every(row => row.c.every(v => v < 0))) { G.score += 1000; AU.fx('level'); FX.float('ALLES GEPLATZT! +1000', W / 2, 500, C.gold, 56); G.level++; G.newLevel(); return; }
    if (G.rows.length > 13) { G.over = true; G.overT = 0; AU.fx('over'); FX.shake = 16; }
    G.cur = G.cur; const have = new Set(); G.rows.forEach(row => row.c.forEach(v => { if (v >= 0) have.add(v); })); if (!have.has(G.cur)) G.cur = G.rand(); if (!have.has(G.next)) G.next = G.rand();
  },
  bubble(x, y, c, r) { const G = BS, col = G.COLORS[c]; X.globalCompositeOperation = 'lighter'; glow(col, x, y, r * 1.8, 0.3); X.globalCompositeOperation = 'source-over'; const g = X.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r); g.addColorStop(0, '#ffffff'); g.addColorStop(0.3, col); g.addColorStop(1, mixHex(col, '#0b0520', 0.5)); X.fillStyle = g; X.beginPath(); X.arc(x, y, r - 2, 0, 7); X.fill(); },
  draw() {
    const G = BS, fw = G.COLS * G.R * 2 + G.R;
    drawSynth(0.15); X.fillStyle = 'rgba(5,6,15,.7)'; X.fillRect(0, 0, W, H);
    rr(X, G.OX - 10, G.TOP - 10, fw + 20, 920, 20); X.fillStyle = 'rgba(10,8,30,.9)'; X.fill(); X.strokeStyle = C.cyan; X.lineWidth = 3; X.shadowColor = C.cyan; X.shadowBlur = 20; X.stroke(); X.shadowBlur = 0;
    X.strokeStyle = 'rgba(244,63,94,.6)'; X.setLineDash([16, 12]); X.beginPath(); X.moveTo(G.OX, G.TOP + G.R + 13 * G.R * 1.74 - 10); X.lineTo(G.OX + fw, G.TOP + G.R + 13 * G.R * 1.74 - 10); X.stroke(); X.setLineDash([]);
    G.rows.forEach((row, r) => row.c.forEach((v, c) => { if (v >= 0) { const [x, y] = G.pos(r, c); G.bubble(x, y, v, G.R); } }));
    // Zielhilfe
    X.strokeStyle = 'rgba(255,255,255,.35)'; X.setLineDash([6, 14]); X.lineWidth = 3; X.beginPath(); let ax = W / 2, ay = 1000, vx = Math.cos(G.ang), vy = Math.sin(G.ang); X.moveTo(ax, ay); for (let i = 0; i < 2; i++) { const t = vx < 0 ? (G.OX + G.R - ax) / vx : vx > 0 ? (G.OX + fw - G.R - ax) / vx : 1e9, ty = (G.TOP - ay) / vy, tt = Math.min(t, ty, 600 / Math.abs(vy || 1)); ax += vx * tt; ay += vy * tt; X.lineTo(ax, ay); if (tt !== t) break; vx = -vx; } X.stroke(); X.setLineDash([]);
    if (G.shot) G.bubble(G.shot.x, G.shot.y, G.shot.c, G.R); else G.bubble(W / 2, 1000, G.cur, G.R);
    X.save(); X.translate(W / 2, 1000); X.rotate(G.ang + Math.PI / 2); X.fillStyle = 'rgba(255,255,255,.85)'; X.beginPath(); X.moveTo(0, -70); X.lineTo(-12, -46); X.lineTo(12, -46); X.fill(); X.restore();
    G.bubble(W / 2 - 140, 1010, G.next, 22); txt('nächste', W / 2 - 140, 1060, { s: 18, w: 600, a: 'center', c: C.mute });
    FX.draw();
    txt('BLASEN', 60, 110, { s: 48, w: 900, c: '#fff', glow: C.cyan }); statBlock(60, 200, 'PUNKTE', fmt(G.score), C.gold); statBlock(60, 320, 'LEVEL', String(G.level), C.cyan, 40); statBlock(60, 430, 'REKORD', fmt(Math.max(G.score, BEST.get('blasen'))), C.mute, 32);
    txt('Noch ' + (Math.max(3, 7 - G.level) - G.misses) + ' Fehlschüsse', 60, 560, { s: 24, w: 700, c: '#e9d5ff' }); txt('bis die Decke sinkt', 60, 590, { s: 24, w: 500, c: C.mute });
    txt('◀ ▶ zielen · OK schießen · ▼ tauschen', W / 2, H - 6, { s: 20, w: 500, a: 'center', c: 'rgba(233,213,255,.5)' });
    pauseDraw(G); drawScan();
  },
};
