// midnox Arcade – PADDLE-DUELL, MINENFELD, ZAHLENFUSION
'use strict';

// ================================================================ PADDLE-DUELL: Tischtennis gegen den Computer
const PD = {
  X0: 160, X1: 1760, Y0: 150, Y1: 1030, PH: 150,
  enter() { const G = PD; G.match = 1; G.total = 0; G.paused = false; G.psel = 0; G.over = false; G.overT = 0; G.newMatch(); AU.play('space'); },
  newMatch() { const G = PD; G.me = 0; G.cpu = 0; G.p = { y: 590, v: 0 }; G.c = { y: 590, v: 0 }; G.serve(1); G.banner = 1.8; },
  serve(dir) { const G = PD; G.ball = { x: W / 2, y: 590, vx: 0, vy: 0, trail: [] }; G.wait = 1.1; G.sdir = dir; },
  key(k) { if (pauseKey(PD, k)) return; },
  pause(on) { if (!PD.over) PD.paused = on; },
  cpuSkill() { return Math.min(0.95, 0.55 + PD.match * 0.08); },
  update(dt) {
    const G = PD; if (G.paused) return;
    if (G.over) { G.overT += dt; if (G.overT > 2) APP.go(OVER, { game: 'paddle', id: 'paddle', score: G.total, info: (G.match - 1) + ' Matches gewonnen' }); return; }
    G.banner = Math.max(0, G.banner - dt);
    const p = G.p, c = G.c, b = G.ball, lo = G.Y0 + G.PH / 2, hi = G.Y1 - G.PH / 2;
    const dir = (HELD.down ? 1 : 0) - (HELD.up ? 1 : 0); p.v = dir ? clamp(p.v + dir * 7000 * dt, -1300, 1300) : p.v * Math.pow(0.0002, dt); p.y = clamp(p.y + p.v * dt, lo, hi);
    // Computer: folgt der Kugel mit Verzögerung und kleinem Fehler
    const sk = G.cpuSkill(), aim = b.vx > 0 ? b.y + Math.sin(APP.t * 1.3) * (1 - sk) * 160 : 590, max = 500 + sk * 700;
    c.v = clamp((aim - c.y) * (4 + sk * 6), -max, max); c.y = clamp(c.y + c.v * dt, lo, hi);
    if (G.wait > 0) { G.wait -= dt; if (G.wait <= 0) { const a = (Math.random() - 0.5) * 0.8, s = 620 + G.match * 40; b.vx = Math.cos(a) * s * G.sdir; b.vy = Math.sin(a) * s; } return; }
    const steps = Math.ceil(Math.hypot(b.vx, b.vy) * dt / 8);
    for (let i = 0; i < steps; i++) {
      const d = dt / steps; b.x += b.vx * d; b.y += b.vy * d;
      if (b.y < G.Y0 + 12) { b.y = G.Y0 + 12; b.vy = Math.abs(b.vy); AU.fx('bounce'); } if (b.y > G.Y1 - 12) { b.y = G.Y1 - 12; b.vy = -Math.abs(b.vy); AU.fx('bounce'); }
      for (const [pad, px, side] of [[p, G.X0 + 40, -1], [c, G.X1 - 40, 1]]) {
        if ((side < 0 ? b.vx < 0 : b.vx > 0) && Math.abs(b.x - px) < 22 && Math.abs(b.y - pad.y) < G.PH / 2 + 12) {
          const off = (b.y - pad.y) / (G.PH / 2), s = Math.min(1700, Math.hypot(b.vx, b.vy) * 1.06), a = off * 0.9 + pad.v * 0.00025;
          b.vx = -side * Math.cos(a) * s; b.vy = Math.sin(a) * s; b.x = px - side * 22; AU.fx('bounce', side < 0 ? 12 : 5); FX.burst(b.x, b.y, side < 0 ? C.cyan : C.pink, 10, 250, 0.4);
          if (side < 0) G.total += 5;
        }
      }
    }
    b.trail.unshift({ x: b.x, y: b.y }); if (b.trail.length > 12) b.trail.pop();
    if (b.x < G.X0 - 30 || b.x > G.X1 + 30) {
      const meScored = b.x > G.X1; if (meScored) { G.me++; G.total += 100; AU.fx('item'); FX.float('PUNKT!', W / 2, 400, C.cyan, 60); } else { G.cpu++; AU.fx('miss'); FX.shake = 10; }
      FX.burst(clamp(b.x, G.X0, G.X1), b.y, meScored ? C.cyan : C.pink, 40, 450);
      if (G.me >= 7) { G.total += 1000 * G.match; AU.fx('level'); FX.float('MATCH GEWONNEN! +' + 1000 * G.match, W / 2, 500, C.gold, 60); G.match++; G.newMatch(); }
      else if (G.cpu >= 7) { G.over = true; G.overT = 0; AU.fx('over'); }
      else G.serve(meScored ? -1 : 1);
    }
  },
  draw() {
    const G = PD;
    drawBackdrop('#0b1033');
    rr(X, G.X0, G.Y0, G.X1 - G.X0, G.Y1 - G.Y0, 24); X.fillStyle = 'rgba(6,8,28,.9)'; X.fill(); X.strokeStyle = C.violet; X.lineWidth = 3; X.shadowColor = C.violet; X.shadowBlur = 24; X.stroke(); X.shadowBlur = 0;
    X.setLineDash([22, 22]); X.strokeStyle = 'rgba(168,85,247,.5)'; X.lineWidth = 4; X.beginPath(); X.moveTo(W / 2, G.Y0 + 20); X.lineTo(W / 2, G.Y1 - 20); X.stroke(); X.setLineDash([]);
    txt(String(G.me), W / 2 - 140, 420, { s: 220, w: 900, a: 'center', c: 'rgba(34,211,238,.18)' }); txt(String(G.cpu), W / 2 + 140, 420, { s: 220, w: 900, a: 'center', c: 'rgba(236,72,153,.18)' });
    for (const [pad, px, col] of [[G.p, G.X0 + 40, C.cyan], [G.c, G.X1 - 40, C.pink]]) { X.globalCompositeOperation = 'lighter'; glow(col, px, pad.y, 120, 0.35); X.globalCompositeOperation = 'source-over'; rr(X, px - 11, pad.y - G.PH / 2, 22, G.PH, 11); X.fillStyle = col; X.fill(); X.fillStyle = 'rgba(255,255,255,.6)'; X.fillRect(px - 3, pad.y - G.PH / 2 + 12, 6, G.PH - 24); }
    const b = G.ball; X.globalCompositeOperation = 'lighter'; b.trail.forEach((t, i) => glow('#e0f2fe', t.x, t.y, 24 - i * 1.5, 0.3 * (1 - i / 12))); glow('#ffffff', b.x, b.y, 44, 0.7); X.globalCompositeOperation = 'source-over'; X.fillStyle = '#fff'; X.beginPath(); X.arc(b.x, b.y, 12, 0, 7); X.fill();
    FX.draw();
    txt('PADDLE-DUELL', W / 2, 70, { s: 44, w: 900, a: 'center', c: '#fff', glow: C.violet });
    txt('DU ' + G.me, G.X0, 120, { s: 34, w: 900, c: C.cyan }); txt('COMPUTER ' + G.cpu, G.X1, 120, { s: 34, w: 900, a: 'right', c: C.pink });
    txt('MATCH ' + G.match + ' · ' + fmt(G.total) + ' PUNKTE', W / 2, 120, { s: 28, w: 800, a: 'center', c: C.gold });
    if (G.banner > 0) txt('MATCH ' + G.match + ' – bis 7 Punkte', W / 2, 640, { s: 64, w: 900, a: 'center', c: '#fff', glow: C.violet, gb: 30 });
    txt('▲ ▼ Schläger · ZURÜCK Pause', W / 2, H - 16, { s: 22, w: 500, a: 'center', c: 'rgba(233,213,255,.5)' });
    pauseDraw(G); drawScan();
  },
};

// ================================================================ MINENFELD: Felder aufdecken, Minen markieren
const MF = {
  DIFF: { minenleicht: [9, 9, 10, 'Leicht', 2000], minenmittel: [16, 10, 28, 'Mittel', 5000], minenschwer: [22, 12, 55, 'Schwer', 10000] },
  enter(mode) {
    const G = MF; G.mode = mode || 'minenmittel'; const d = G.DIFF[G.mode]; G.C = d[0]; G.R = d[1]; G.N = d[2]; G.base = d[4];
    G.cells = []; for (let i = 0; i < G.C * G.R; i++) G.cells.push({ mine: false, open: false, flag: false, n: 0, t: 0 });
    G.first = true; G.cur = Math.floor(G.R / 2) * G.C + Math.floor(G.C / 2); G.time = 0; G.paused = false; G.psel = 0; G.end = 0; G.won = false; G.flags = 0;
    G.cs = Math.min(84, Math.floor(Math.min(1500 / G.C, 860 / G.R))); G.ox = (W - G.C * G.cs) / 2; G.oy = 160 + (880 - G.R * G.cs) / 2;
    AU.play('calm');
  },
  nb(i) { const G = MF, x = i % G.C, y = Math.floor(i / G.C), r = []; for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) { if (!dx && !dy) continue; const nx = x + dx, ny = y + dy; if (nx >= 0 && ny >= 0 && nx < G.C && ny < G.R) r.push(ny * G.C + nx); } return r; },
  place(safe) { const G = MF, ban = new Set([safe, ...G.nb(safe)]); let n = 0; while (n < G.N) { const i = Math.floor(Math.random() * G.cells.length); if (ban.has(i) || G.cells[i].mine) continue; G.cells[i].mine = true; n++; } G.cells.forEach((c, i) => { c.n = G.nb(i).filter(j => G.cells[j].mine).length; }); },
  key(k) {
    const G = MF; if (pauseKey(G, k, G.mode)) return; if (G.end) return;
    const x = G.cur % G.C, y = Math.floor(G.cur / G.C);
    if (k === 'left') G.cur = y * G.C + (x + G.C - 1) % G.C; else if (k === 'right') G.cur = y * G.C + (x + 1) % G.C;
    else if (k === 'up') G.cur = ((y + G.R - 1) % G.R) * G.C + x; else if (k === 'down') G.cur = ((y + 1) % G.R) * G.C + x;
    else if (k === 'ok') return G.reveal(G.cur);
    else if (k === 'ff' || k === 'rew') return G.flag(G.cur);
    AU.fx('tick');
  },
  pause(on) { MF.paused = on; },
  flag(i) { const G = MF, c = G.cells[i]; if (c.open) return; c.flag = !c.flag; G.flags += c.flag ? 1 : -1; AU.fx('rot'); },
  reveal(i) {
    const G = MF, c = G.cells[i];
    if (G.first) { G.first = false; G.place(i); }
    if (c.flag) { AU.fx('back'); return; }
    if (c.open) { // Akkord: Nachbarn aufdecken, wenn genug Fahnen gesetzt sind
      const nb = G.nb(i); if (c.n && nb.filter(j => G.cells[j].flag).length === c.n) nb.forEach(j => { if (!G.cells[j].open && !G.cells[j].flag) G.open(j); });
      G.check(); return;
    }
    G.open(i); G.check();
  },
  open(i) {
    const G = MF, st = [i];
    while (st.length) { const j = st.pop(), c = G.cells[j]; if (c.open || c.flag) continue; c.open = true; c.t = APP.t + st.length * 0.004;
      if (c.mine) { G.boom(j); return; } if (!c.n) G.nb(j).forEach(k => { if (!G.cells[k].open) st.push(k); }); }
    AU.fx('flip');
  },
  boom(i) { const G = MF; G.end = 0.001; G.won = false; AU.fx('boom', 1); FX.shake = 24; const [x, y] = G.pos(i); FX.burst(x, y, C.orange, 60, 500, 1); G.cells.forEach(c => { if (c.mine) c.open = true; }); },
  check() { const G = MF; if (G.end) return; if (G.cells.every(c => c.mine || c.open)) { G.end = 0.001; G.won = true; AU.fx('level'); FX.float('FELD GERÄUMT!', W / 2, 500, C.gold, 70); G.cells.forEach(c => { if (c.mine) c.flag = true; }); } },
  pos(i) { const G = MF; return [G.ox + (i % G.C) * G.cs + G.cs / 2, G.oy + Math.floor(i / G.C) * G.cs + G.cs / 2]; },
  update(dt) {
    const G = MF; if (G.paused) return;
    if (G.end) { G.end += dt; if (G.end > 2.2) { const sc = G.won ? Math.max(100, Math.round(G.base - G.time * G.base / 400)) : 0; APP.go(OVER, { game: 'minen', id: G.mode, mode: G.DIFF[G.mode][3], score: sc, info: G.won ? 'Geschafft in ' + Math.floor(G.time) + ' Sekunden' : 'Auf eine Mine getreten', title: G.won ? 'GERÄUMT!' : 'BUMM!' }); } return; }
    if (!G.first) G.time += dt;
  },
  draw() {
    const G = MF, cs = G.cs, NC = ['', '#22d3ee', '#a3e635', '#f43f5e', '#a855f7', '#fb923c', '#2dd4bf', '#f5f3ff', '#94a3b8'];
    drawBackdrop('#0f172a');
    G.cells.forEach((c, i) => {
      const [x, y] = G.pos(i), x0 = x - cs / 2 + 3, y0 = y - cs / 2 + 3, s = cs - 6;
      if (c.open) { rr(X, x0, y0, s, s, 8); X.fillStyle = c.mine ? '#7f1d1d' : 'rgba(30,27,75,.75)'; X.fill(); if (c.mine) txt('💣', x, y + cs * 0.17, { s: cs * 0.5, a: 'center' }); else if (c.n) txt(String(c.n), x, y + cs * 0.17, { s: cs * 0.5, w: 900, a: 'center', c: NC[c.n] }); }
      else { const g = X.createLinearGradient(x0, y0, x0, y0 + s); g.addColorStop(0, '#6d28d9'); g.addColorStop(1, '#3b0764'); rr(X, x0, y0, s, s, 8); X.fillStyle = g; X.fill(); X.strokeStyle = 'rgba(216,180,254,.45)'; X.lineWidth = 2; X.stroke(); if (c.flag) txt('🚩', x, y + cs * 0.17, { s: cs * 0.48, a: 'center' }); }
    });
    const [cx, cy] = G.pos(G.cur); X.strokeStyle = C.cyan; X.lineWidth = 5; X.shadowColor = C.cyan; X.shadowBlur = 22; rr(X, cx - cs / 2, cy - cs / 2, cs, cs, 10); X.stroke(); X.shadowBlur = 0;
    FX.draw();
    txt('MINENFELD', 60, 90, { s: 48, w: 900, c: '#fff', glow: C.orange }); txt(G.DIFF[G.mode][3], 60, 130, { s: 26, w: 800, c: C.orange });
    txt('💣 ' + (G.N - G.flags) + '   ⏱ ' + Math.floor(G.time) + ' s', W - 60, 100, { s: 38, w: 900, a: 'right', c: '#fff' });
    txt('◀ ▶ ▲ ▼ wählen · OK aufdecken · ⏪ ⏩ Fahne · OK auf Zahl: Nachbarn aufdecken', W / 2, H - 18, { s: 22, w: 500, a: 'center', c: 'rgba(233,213,255,.55)' });
    pauseDraw(G); drawScan();
  },
};

// ================================================================ ZAHLENFUSION: gleiche Zahlen verschmelzen
const ZF = {
  N: 4, CS: 200, GAP: 18,
  COLS: { 2: '#334155', 4: '#475569', 8: '#0e7490', 16: '#0891b2', 32: '#7c3aed', 64: '#9333ea', 128: '#c026d3', 256: '#db2777', 512: '#e11d48', 1024: '#ea580c', 2048: '#facc15', 4096: '#a3e635', 8192: '#22d3ee' },
  enter() { const G = ZF; G.grid = Array.from({ length: 16 }, () => null); G.score = 0; G.paused = false; G.psel = 0; G.end = 0; G.best = 0; G.won = false; G.id = 0; G.add(); G.add(); AU.play('block'); },
  add() { const G = ZF, free = G.grid.map((v, i) => v ? -1 : i).filter(i => i >= 0); if (!free.length) return; const i = free[Math.floor(Math.random() * free.length)]; G.grid[i] = { v: Math.random() < 0.9 ? 2 : 4, id: ++G.id, px: i % 4, py: Math.floor(i / 4), pop: 0 }; },
  key(k) {
    const G = ZF; if (pauseKey(G, k)) return; if (G.end) return;
    const D = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[k]; if (!D) return;
    let moved = false, gain = 0; const g = G.grid, at = (x, y) => g[y * 4 + x];
    const xs = D[0] > 0 ? [3, 2, 1, 0] : [0, 1, 2, 3], ys = D[1] > 0 ? [3, 2, 1, 0] : [0, 1, 2, 3]; const merged = new Set();
    for (const y of ys) for (const x of xs) {
      const t = at(x, y); if (!t) continue; let nx = x, ny = y;
      while (true) { const tx = nx + D[0], ty = ny + D[1]; if (tx < 0 || ty < 0 || tx > 3 || ty > 3) break; const o = at(tx, ty); if (!o) { nx = tx; ny = ty; continue; } if (o.v === t.v && !merged.has(o)) { nx = tx; ny = ty; } break; }
      if (nx === x && ny === y) continue;
      const o = at(nx, ny); g[y * 4 + x] = null; moved = true;
      if (o) { o.v *= 2; o.pop = 0.18; merged.add(o); gain += o.v; t.dead = true; if (o.v >= 128) { const [px, py] = G.pos(nx, ny); FX.burst(px, py, G.COLS[o.v] || C.cyan, 14, 260); } if (o.v === 2048 && !G.won) { G.won = true; AU.fx('level'); FX.float('2048 ERREICHT!', W / 2, 160, C.gold, 60); } }
      else g[ny * 4 + nx] = t;
    }
    if (!moved) return;
    G.score += gain; AU.fx(gain ? 'eat' : 'move', Math.log2(gain || 2)); if (gain) FX.float('+' + gain, W / 2 + 560, 360, C.gold, 34);
    G.add(); if (!G.canMove()) { G.end = 0.001; AU.fx('over'); }
  },
  canMove() { const g = ZF.grid; for (let i = 0; i < 16; i++) { if (!g[i]) return true; const x = i % 4, y = Math.floor(i / 4); if (x < 3 && g[i + 1] && g[i + 1].v === g[i].v) return true; if (y < 3 && g[i + 4] && g[i + 4].v === g[i].v) return true; } return false; },
  pause(on) { ZF.paused = on; },
  pos(x, y) { const G = ZF, s = G.CS + G.GAP, o = (W - (4 * G.CS + 3 * G.GAP)) / 2; return [o + x * s + G.CS / 2, 160 + y * s + G.CS / 2]; },
  update(dt) {
    const G = ZF; if (G.paused) return;
    for (let i = 0; i < 16; i++) { const t = G.grid[i]; if (!t) continue; t.px = lerp(t.px, i % 4, Math.min(1, dt * 18)); t.py = lerp(t.py, Math.floor(i / 4), Math.min(1, dt * 18)); t.pop = Math.max(0, t.pop - dt); }
    if (G.end) { G.end += dt; if (G.end > 2) { const max = Math.max(...G.grid.filter(Boolean).map(t => t.v)); APP.go(OVER, { game: 'fusion', id: 'fusion', score: G.score, info: 'Größte Zahl: ' + max }); } }
  },
  draw() {
    const G = ZF, s = G.CS, tot = 4 * s + 3 * G.GAP, ox = (W - tot) / 2;
    drawSynth(0.2); X.fillStyle = 'rgba(5,6,15,.55)'; X.fillRect(0, 0, W, H);
    rr(X, ox - 24, 136, tot + 48, tot + 48, 30); X.fillStyle = 'rgba(14,10,36,.92)'; X.fill(); X.strokeStyle = C.violet; X.lineWidth = 3; X.shadowColor = C.violet; X.shadowBlur = 26; X.stroke(); X.shadowBlur = 0;
    for (let i = 0; i < 16; i++) { const [x, y] = G.pos(i % 4, Math.floor(i / 4)); rr(X, x - s / 2, y - s / 2, s, s, 20); X.fillStyle = 'rgba(255,255,255,.05)'; X.fill(); }
    for (const t of G.grid) { if (!t) continue; const [x, y] = G.pos(t.px, t.py), sc = 1 + t.pop * 0.9, col = G.COLS[t.v] || '#f5f3ff'; X.save(); X.translate(x, y); X.scale(sc, sc); if (t.v >= 64) { X.globalCompositeOperation = 'lighter'; glow(col.length === 7 ? col : '#ffffff', 0, 0, s * 0.8, 0.35); X.globalCompositeOperation = 'source-over'; } rr(X, -s / 2, -s / 2, s, s, 20); const g = X.createLinearGradient(0, -s / 2, 0, s / 2); g.addColorStop(0, col); g.addColorStop(1, mixHex(col.length === 7 ? col : '#f5f3ff', '#0b0520', 0.4)); X.fillStyle = g; X.fill(); X.strokeStyle = 'rgba(255,255,255,.35)'; X.lineWidth = 2; X.stroke(); const str = String(t.v); txt(str, 0, s * 0.16, { s: str.length > 3 ? 58 : 76, w: 900, a: 'center', c: '#fff' }); X.restore(); }
    FX.draw();
    txt('ZAHLENFUSION', 80, 120, { s: 48, w: 900, c: '#fff', glow: C.violet });
    statBlock(80, 220, 'PUNKTE', fmt(G.score), C.gold); statBlock(80, 340, 'REKORD', fmt(Math.max(G.score, BEST.get('fusion'))), C.mute, 36);
    txt('Gleiche Zahlen', 80, 520, { s: 26, w: 600, c: '#e9d5ff' }); txt('verschmelzen.', 80, 556, { s: 26, w: 600, c: '#e9d5ff' }); txt('Schaffst du 2048?', 80, 610, { s: 26, w: 800, c: C.gold });
    txt('◀ ▶ ▲ ▼ alles schieben · ZURÜCK Pause', W / 2, H - 18, { s: 22, w: 500, a: 'center', c: 'rgba(233,213,255,.55)' });
    if (G.end) txt('KEIN ZUG MEHR', W / 2, 590, { s: 80, w: 900, a: 'center', c: '#fff', glow: C.pink, gb: 30 });
    pauseDraw(G); drawScan();
  },
};
