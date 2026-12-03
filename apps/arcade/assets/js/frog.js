// midnox Arcade – ENTENWEG: eine Ente über Straße, Schienen und die Trave bringen
'use strict';
const EW = {
  COLS: 13, ROWS: 13, CS: 76, OX: 466, OY: 70,
  NESTS: [2, 4, 6, 8, 10],
  enter() { const G = EW; G.score = 0; G.lives = 3; G.level = 1; G.paused = false; G.psel = 0; G.over = false; G.overT = 0; G.extra = false; G.newLevel(); AU.play('frog'); },
  newLevel() {
    const G = EW, f = Math.pow(1.12, G.level - 1), cs = G.CS;
    const mk = (row, kind, len, gap, spd, off) => { const objs = [], span = (len + gap) * cs, N = Math.ceil((G.COLS * cs + len * cs) / span) + 1; for (let i = 0; i < N; i++) objs.push({ x: (off || 0) * cs + i * span - len * cs, len, sink: Math.random() * 7 }); return { row, kind, len, spd: spd * f, objs, span, tot: N * span }; };
    G.lanes = [
      mk(1, 'log', 3, 3, 90), mk(2, 'pad', 3, 2, -110, 1), mk(3, 'log', 5, 3, 150), mk(4, 'boat', 2, 3, -130, 2), mk(5, 'pad', 2, 3, 100),
      mk(7, 'car', 1, 3, -150), mk(8, 'bus', 3, 4, 95, 1), mk(10, 'truck', 2, 4, -120), mk(11, 'car2', 1, 2.5, 190, 1),
    ];
    G.train = { x: -2000, active: false, warn: 0, next: 4 + Math.random() * 4 };
    G.home = [false, false, false, false, false]; G.reset();
  },
  reset() { const G = EW; G.duck = { cx: 6, cy: 12, x: 6, y: 12, hop: 0, face: 'up', ride: 0, dead: 0, maxY: 12 }; G.time = 40; },
  key(k) {
    const G = EW; if (pauseKey(G, k)) return; if (G.over) return;
    const d = G.duck; if (d.dead || d.hop > 0) return;
    const D = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }[k]; if (!D) return;
    const ny = d.cy + D[1], nx = Math.round(d.x) + D[0];
    if (ny < 0 || ny > 12 || nx < 0 || nx > 12) return;
    d.fx = d.x; d.fy = d.y; d.cx = nx; d.cy = ny; d.hop = 0.13; d.face = k; AU.fx('hop');
  },
  pause(on) { if (!EW.over) EW.paused = on; },
  die(why) { const G = EW, d = G.duck; if (d.dead) return; d.dead = 0.001; G.lives--; AU.fx(why === 'water' ? 'splash' : 'crash'); if (why !== 'water') FX.shake = 12; const [px, py] = G.px(d.x, d.y); FX.burst(px, py, why === 'water' ? C.blue : C.gold, 30, 350); FX.float(why === 'water' ? 'PLATSCH!' : why === 'time' ? 'ZEIT UM!' : 'AUTSCH!', px, py - 40, '#fff', 40); },
  px(x, y) { return [EW.OX + x * EW.CS + EW.CS / 2, EW.OY + y * EW.CS + EW.CS / 2]; },
  update(dt) {
    const G = EW, cs = G.CS; if (G.paused) return;
    if (G.over) { G.overT += dt; if (G.overT > 1.6) APP.go(OVER, { game: 'entenweg', id: 'entenweg', score: G.score, info: 'Level ' + G.level + ' erreicht' }); return; }
    for (const l of G.lanes) for (const o of l.objs) { o.x += l.spd * dt; if (l.spd > 0 && o.x > G.COLS * cs) o.x -= l.tot; if (l.spd < 0 && o.x < -l.len * cs) o.x += l.tot; o.sink += dt; }
    // Zug auf Reihe 9
    const T = G.train; if (!T.active) { T.next -= dt; if (T.next <= 0 && T.warn <= 0) { T.warn = 1.6; AU.fx('tick'); } if (T.warn > 0) { T.warn -= dt; if (Math.floor(T.warn * 6) % 2 === 0 && Math.random() < 0.2) AU.fx('tick'); if (T.warn <= 0) { T.active = true; T.dir = Math.random() < 0.5 ? 1 : -1; T.x = T.dir > 0 ? -10 * cs : G.COLS * cs + 10 * cs; } } }
    else { T.x += T.dir * 1500 * dt; if ((T.dir > 0 && T.x > G.COLS * cs + 10 * cs) || (T.dir < 0 && T.x < -10 * cs)) { T.active = false; T.next = Math.max(3, 8 - G.level * 0.5) + Math.random() * 4; } }
    const d = G.duck;
    if (d.dead) { d.dead += dt; if (d.dead > 1.3) { if (G.lives <= 0) { G.over = true; G.overT = 0; } else G.reset(); } return; }
    G.time -= dt; if (G.time <= 0) return G.die('time');
    if (d.hop > 0) { d.hop -= dt; const t = 1 - Math.max(0, d.hop) / 0.13; d.x = lerp(d.fx, d.cx, t); d.y = lerp(d.fy, d.cy, t); if (d.hop <= 0) { d.x = d.cx; d.y = d.cy; G.landed(); } return; }
    // auf dem Fluss mitfahren
    if (d.cy >= 1 && d.cy <= 5) {
      const l = G.lanes.find(l => l.row === d.cy), on = G.platform(l, d.x);
      if (!on) return G.die('water');
      d.x += l.spd * dt / cs; d.cx = d.x; if (d.x < -0.4 || d.x > G.COLS - 0.6) return G.die('water');
    } else G.checkRoad();
  },
  platform(l, x) { const cs = EW.CS, px = x * cs + cs / 2; return l.objs.find(o => px > o.x + 8 && px < o.x + o.len * cs - 8 && !(l.kind === 'pad' && EW.sunk(o))); },
  sunk(o) { const c = o.sink % 7; return c > 5.4 && c < 6.6; },
  checkRoad() {
    const G = EW, d = G.duck, cs = G.CS, px = d.x * cs + cs / 2;
    const l = G.lanes.find(l => l.row === d.cy); if (l && l.objs.some(o => px > o.x + 10 && px < o.x + l.len * cs - 10)) return G.die('car');
    if (d.cy === 9 && G.train.active) { const T = G.train, tl = 10 * cs; if (px > T.x - tl && px < T.x + tl) return G.die('car'); }
  },
  landed() {
    const G = EW, d = G.duck;
    if (d.cy < d.maxY) { d.maxY = d.cy; G.add(10); }
    if (d.cy === 0) {
      const i = G.NESTS.indexOf(Math.round(d.x));
      if (i < 0 || G.home[i] || Math.abs(d.x - G.NESTS[i]) > 0.45) return G.die('water');
      G.home[i] = true; const pts = 50 + Math.round(G.time) * 2; G.add(pts); AU.fx('quack'); const [px, py] = G.px(d.x, 0); FX.burst(px, py, C.gold, 24, 300); FX.float('+' + pts, px, py + 60, C.gold);
      if (G.home.every(Boolean)) { G.add(500); AU.fx('level'); FX.float('ALLE ENTEN DAHEIM! +500', W / 2, 520, C.gold, 56); G.level++; G.newLevel(); } else G.reset();
      return;
    }
    if (d.cy >= 1 && d.cy <= 5) { const l = G.lanes.find(l => l.row === d.cy); if (!G.platform(l, d.x)) G.die('water'); }
    else G.checkRoad();
  },
  add(n) { const G = EW; G.score += n; if (!G.extra && G.score >= 5000) { G.extra = true; G.lives++; AU.fx('life'); FX.float('+1 LEBEN', W / 2, 300, C.lime, 56); } },
  drawDuck(px, py, face, s, a) {
    X.save(); X.translate(px, py); X.scale(s, s); X.globalAlpha = a == null ? 1 : a; const ang = { up: 0, right: Math.PI / 2, down: Math.PI, left: -Math.PI / 2 }[face] || 0; X.rotate(ang);
    X.fillStyle = 'rgba(0,0,0,.3)'; X.beginPath(); X.ellipse(3, 5, 24, 28, 0, 0, 7); X.fill();
    X.fillStyle = '#fde047'; X.beginPath(); X.ellipse(0, 4, 22, 26, 0, 0, 7); X.fill(); X.strokeStyle = '#ca8a04'; X.lineWidth = 2; X.stroke();
    X.fillStyle = '#facc15'; X.beginPath(); X.ellipse(-12, 8, 8, 14, 0.3, 0, 7); X.fill(); X.beginPath(); X.ellipse(12, 8, 8, 14, -0.3, 0, 7); X.fill();
    X.fillStyle = '#fef08a'; X.beginPath(); X.arc(0, -16, 14, 0, 7); X.fill();
    X.fillStyle = '#fb923c'; X.beginPath(); X.ellipse(0, -31, 7, 6, 0, 0, 7); X.fill();
    X.fillStyle = '#111'; X.beginPath(); X.arc(-6, -19, 2.5, 0, 7); X.arc(6, -19, 2.5, 0, 7); X.fill();
    X.restore(); X.globalAlpha = 1;
  },
  drawVeh(kind, x0, y0, len, dir) {
    const cs = EW.CS, w = len * cs - 10, h = cs - 22, x = x0 + 5, y = y0 + 11;
    const col = { car: '#f43f5e', car2: '#22d3ee', bus: '#fbbf24', truck: '#a855f7' }[kind];
    X.globalCompositeOperation = 'lighter'; glow(col, x + w / 2, y + h / 2, w * 0.6 + 20, 0.25); X.globalCompositeOperation = 'source-over';
    rr(X, x, y, w, h, kind === 'bus' ? 10 : 14); X.fillStyle = col; X.fill(); X.strokeStyle = 'rgba(255,255,255,.6)'; X.lineWidth = 2; X.stroke();
    X.fillStyle = 'rgba(15,23,42,.75)';
    if (kind === 'bus') { for (let i = 0; i < len * 3 - 1; i++) rr(X, x + 14 + i * (w - 28) / (len * 3 - 1), y + 8, (w - 28) / (len * 3 - 1) - 6, h - 16, 4), X.fill(); txt('midnox', x + w / 2, y + h / 2 + 7, { s: 18, w: 900, a: 'center', c: '#fff' }); }
    else if (kind === 'truck') { rr(X, dir > 0 ? x + w - 40 : x + 6, y + 6, 34, h - 12, 6); X.fill(); X.fillStyle = 'rgba(255,255,255,.15)'; X.fillRect(dir > 0 ? x + 6 : x + 46, y + 6, w - 52, h - 12); }
    else { rr(X, x + w * 0.22, y + 7, w * 0.56, h - 14, 6); X.fill(); }
    const hx = dir > 0 ? x + w : x; X.globalCompositeOperation = 'lighter'; glow('#fef9c3', hx, y + 10, 26, 0.9); glow('#fef9c3', hx, y + h - 10, 26, 0.9); X.globalCompositeOperation = 'source-over';
  },
  draw() {
    const G = EW, cs = G.CS, ox = G.OX, oy = G.OY, bw = G.COLS * cs;
    drawBackdrop('#0b1c2c');
    X.save(); rr(X, ox, oy, bw, G.ROWS * cs, 18); X.clip();
    // Untergrund
    for (let r = 0; r < G.ROWS; r++) {
      const y = oy + r * cs;
      if (r === 0) { X.fillStyle = '#14532d'; X.fillRect(ox, y, bw, cs); for (let i = 0; i < 40; i++) { X.strokeStyle = '#22c55e'; X.lineWidth = 3; const rx = ox + (i * 37) % bw; X.beginPath(); X.moveTo(rx, y + cs); X.quadraticCurveTo(rx + 6, y + 30, rx + Math.sin(APP.t * 2 + i) * 6, y + 8); X.stroke(); } }
      else if (r <= 5) { const g = X.createLinearGradient(0, y, 0, y + cs); g.addColorStop(0, '#0c4a6e'); g.addColorStop(1, '#075985'); X.fillStyle = g; X.fillRect(ox, y, bw, cs); X.strokeStyle = 'rgba(125,211,252,.25)'; X.lineWidth = 2; X.beginPath(); for (let i = 0; i < 9; i++) { const wx = ox + ((i * 160 + APP.t * 30 * (r % 2 ? 1 : -1)) % (bw + 160) + bw + 160) % (bw + 160) - 80; X.moveTo(wx, y + cs / 2); X.quadraticCurveTo(wx + 20, y + cs / 2 - 8, wx + 40, y + cs / 2); } X.stroke(); }
      else if (r === 6 || r === 12) { X.fillStyle = '#365314'; X.fillRect(ox, y, bw, cs); X.fillStyle = '#4d7c0f'; for (let i = 0; i < 26; i++) X.fillRect(ox + i * 38 + (r * 7) % 20, y + 10 + (i * 13) % 50, 6, 6); X.fillStyle = 'rgba(253,224,71,.8)'; for (let i = 0; i < 6; i++) { X.beginPath(); X.arc(ox + 80 + i * 170, y + 20 + (i * 17) % 40, 4, 0, 7); X.fill(); } }
      else if (r === 9) { X.fillStyle = '#1c1917'; X.fillRect(ox, y, bw, cs); X.fillStyle = '#57534e'; for (let i = 0; i < bw; i += 26) X.fillRect(ox + i, y + 10, 12, cs - 20); X.fillStyle = '#a8a29e'; X.fillRect(ox, y + 22, bw, 5); X.fillRect(ox, y + cs - 27, bw, 5); }
      else { X.fillStyle = '#1e1b2e'; X.fillRect(ox, y, bw, cs); if (r !== 7 && r !== 10) { X.strokeStyle = 'rgba(255,255,255,.35)'; X.setLineDash([28, 22]); X.lineWidth = 3; X.beginPath(); X.moveTo(ox, y); X.lineTo(ox + bw, y); X.stroke(); X.setLineDash([]); } }
    }
    // Nester
    G.NESTS.forEach((c, i) => { const [nx, ny] = G.px(c, 0); X.fillStyle = '#0c4a6e'; X.beginPath(); X.arc(nx, ny + 4, 32, 0, 7); X.fill(); X.strokeStyle = '#a16207'; X.lineWidth = 6; X.beginPath(); X.arc(nx, ny + 4, 30, 0, 7); X.stroke(); if (G.home[i]) G.drawDuck(nx, ny, 'down', 0.8); });
    // Fluss-Objekte
    for (const l of G.lanes) {
      const y = oy + l.row * cs;
      for (const o of l.objs) {
        const x = ox + o.x, w = l.len * cs;
        if (l.kind === 'log') { rr(X, x + 4, y + 12, w - 8, cs - 24, 24); const g = X.createLinearGradient(0, y + 12, 0, y + cs - 12); g.addColorStop(0, '#a16207'); g.addColorStop(1, '#713f12'); X.fillStyle = g; X.fill(); X.strokeStyle = '#451a03'; X.lineWidth = 3; X.stroke(); X.strokeStyle = 'rgba(253,230,138,.35)'; X.lineWidth = 2; for (let i = 1; i < l.len * 2; i++) { X.beginPath(); X.moveTo(x + i * cs / 2, y + 22); X.lineTo(x + i * cs / 2 + 10, y + cs - 22); X.stroke(); } }
        else if (l.kind === 'boat') { X.fillStyle = '#f8fafc'; X.beginPath(); X.moveTo(x + 10, y + 16); X.lineTo(x + w - 30, y + 16); X.lineTo(x + w - 4, y + cs / 2); X.lineTo(x + w - 30, y + cs - 16); X.lineTo(x + 10, y + cs - 16); X.closePath(); X.fill(); X.fillStyle = '#0ea5e9'; X.fillRect(x + 22, y + 26, w - 70, cs - 52); }
        else if (l.kind === 'pad') { const c = o.sink % 7, sinking = c > 4.6 && c < 6.6, a = c > 5.4 && c < 6.6 ? 0.15 : sinking ? 0.55 : 1; for (let i = 0; i < l.len; i++) { const cx = x + i * cs + cs / 2, cy = y + cs / 2; X.globalAlpha = a; X.fillStyle = '#16a34a'; X.beginPath(); X.arc(cx, cy, 30, 0.3, 6.0); X.lineTo(cx, cy); X.fill(); X.strokeStyle = '#4ade80'; X.lineWidth = 2; X.stroke(); if (i === 1) { X.fillStyle = '#f9a8d4'; X.beginPath(); X.arc(cx + 8, cy - 8, 6, 0, 7); X.fill(); } X.globalAlpha = 1; } }
        else G.drawVeh(l.kind, x, y, l.len, Math.sign(l.spd));
      }
    }
    // Zug
    const T = G.train;
    if (T.warn > 0 || T.active) { for (const sx of [ox + 14, ox + bw - 14]) { glow(Math.floor(APP.t * 6) % 2 ? '#ef4444' : '#7f1d1d', sx, oy + 9 * cs + cs / 2, 36, 1); } }
    if (T.active) { const y = oy + 9 * cs, tl = 20 * cs; for (let i = 0; i < 5; i++) { const x = ox + T.x - tl / 2 + i * (tl / 5); rr(X, x + 4, y + 8, tl / 5 - 8, cs - 16, 10); X.fillStyle = i === (T.dir > 0 ? 4 : 0) ? '#be123c' : '#e2e8f0'; X.fill(); X.fillStyle = 'rgba(15,23,42,.7)'; for (let k = 0; k < 6; k++) X.fillRect(x + 20 + k * (tl / 5 - 40) / 6, y + 18, (tl / 5 - 40) / 6 - 8, cs - 40); } }
    // Ente
    const d = G.duck, [dx, dy] = G.px(d.x, d.y), hs = d.hop > 0 ? 1 + Math.sin((1 - d.hop / 0.13) * Math.PI) * 0.25 : 1;
    if (d.dead) G.drawDuck(dx, dy, d.face, Math.max(0.1, 1 - d.dead), Math.max(0, 1 - d.dead)); else G.drawDuck(dx, dy, d.face, hs);
    X.restore();
    X.strokeStyle = C.lime; X.lineWidth = 3; X.shadowColor = C.lime; X.shadowBlur = 20; rr(X, ox, oy, bw, G.ROWS * cs, 18); X.stroke(); X.shadowBlur = 0;
    FX.draw();
    // Seiten
    gameTitle('ENTENWEG', C.gold, 40, 120);
    statBlock(40, 210, 'PUNKTE', fmt(G.score), C.gold); statBlock(40, 330, 'LEVEL', String(G.level), C.lime, 40); statBlock(40, 440, 'REKORD', fmt(Math.max(G.score, BEST.get('entenweg'))), C.mute, 32);
    txt('ZEIT', 40, 560, { s: 22, w: 700, c: C.mute }); rr(X, 40, 576, 360, 18, 9); X.fillStyle = '#1e1b4b'; X.fill(); rr(X, 40, 576, 360 * Math.max(0, G.time) / 40, 18, 9); X.fillStyle = G.time < 10 ? C.pink : C.lime; X.fill();
    txt('LEBEN', 1490, 210, { s: 22, w: 700, c: C.mute }); for (let i = 0; i < G.lives; i++) G.drawDuck(1520 + i * 70, 270, 'up', 0.8);
    txt('Bring fünf Enten', 1490, 400, { s: 24, w: 600, c: '#e9d5ff' }); txt('in ihre Nester!', 1490, 432, { s: 24, w: 600, c: '#e9d5ff' });
    txt('Achtung: Seerosen', 1490, 500, { s: 22, w: 500, c: C.mute }); txt('tauchen manchmal ab,', 1490, 528, { s: 22, w: 500, c: C.mute }); txt('rote Lichter = Zug!', 1490, 556, { s: 22, w: 500, c: C.mute });
    txt('◀ ▶ ▲ ▼ hüpfen', 1490, 1030, { s: 22, w: 500, c: 'rgba(233,213,255,.6)' });
    pauseDraw(G); drawScan();
  },
};
