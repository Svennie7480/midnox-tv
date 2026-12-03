// midnox Arcade – FLIPPER: Neon-Flippertisch mit Bumpern, Buchstaben-Zielen und Multiball
'use strict';
const FL = {
  BR: 14, GRAV: 1500,
  enter() {
    const G = FL; G.score = 0; G.balls = 3; G.mult = 1; G.paused = false; G.psel = 0; G.over = false; G.overT = 0;
    G.build(); G.fl = [{ px: 720, py: 940, len: 160, a: 0.5, rest: 0.5, up: -0.45, side: 1, w: 0 }, { px: 1140, py: 940, len: 160, a: Math.PI - 0.5, rest: Math.PI - 0.5, up: Math.PI + 0.45, side: -1, w: 0 }];
    G.lit = [0, 0, 0, 0, 0, 0]; G.ball = []; G.newBall(); AU.play('brick');
  },
  build() {
    const G = FL, S = []; const seg = (x1, y1, x2, y2, o) => S.push(Object.assign({ x1, y1, x2, y2 }, o || {}));
    seg(560, 1080, 560, 300); // links
    const arc = []; for (let i = 0; i <= 18; i++) { const a = Math.PI + i / 18 * Math.PI; arc.push([960 + Math.cos(a) * 400, 300 + Math.sin(a) * 250]); }
    for (let i = 0; i < arc.length - 1; i++) seg(arc[i][0], arc[i][1], arc[i + 1][0], arc[i + 1][1]);
    seg(1360, 300, 1360, 1080); seg(1300, 1080, 1300, 400, { lane: true });
    seg(1300, 400, 1356, 330, { gate: true }); seg(1300, 1060, 1360, 1060);
    seg(560, 800, 712, 930); seg(1300, 800, 1148, 930);
    // Schleudern
    seg(625, 690, 625, 800); seg(625, 800, 690, 842); seg(625, 690, 690, 842, { kick: 1 });
    seg(1235, 690, 1235, 800); seg(1235, 800, 1170, 842); seg(1235, 690, 1170, 842, { kick: 1 });
    // Führungen oben
    seg(700, 160, 700, 230); seg(1160, 160, 1160, 230);
    G.segs = S;
    G.bump = [{ x: 850, y: 380, r: 38 }, { x: 1010, y: 380, r: 38 }, { x: 930, y: 500, r: 38 }].map(b => Object.assign(b, { hit: 0 }));
    G.tg = 'MIDNOX'.split('').map((ch, i) => { const a = Math.PI * 1.15 + i / 5 * Math.PI * 0.7; return { ch, x: 930 + Math.cos(a) * 300, y: 640 + Math.sin(a) * 120 + 40, hit: 0 }; });
  },
  newBall() { const G = FL; G.ball.push({ x: 1330, y: 1020, vx: 0, vy: 0, lane: true }); G.charge = 0; G.save = 8; },
  key(k) { const G = FL; if (pauseKey(G, k)) return; },
  keyUp(k) { const G = FL; if ((k === 'ok' || k === 'down') && G.charge > 0) G.launch(); },
  launch() { const G = FL; for (const b of G.ball) if (b.lane && b.y > 950) { b.vy = -(1700 + G.charge * 1100); AU.fx('power'); } G.charge = 0; },
  pause(on) { if (!FL.over) FL.paused = on; },
  update(dt) {
    const G = FL; if (G.paused) return;
    if (G.over) { G.overT += dt; if (G.overT > 1.8) APP.go(OVER, { game: 'flipper', id: 'flipper', score: G.score, info: 'Multiplikator ×' + G.mult }); return; }
    G.save = Math.max(0, G.save - dt);
    if ((HELD.ok || HELD.down) && G.ball.some(b => b.lane && b.y > 950)) G.charge = Math.min(1, G.charge + dt * 1.2);
    const N = 10, h = dt / N;
    for (let s = 0; s < N; s++) {
      for (const f of G.fl) { const want = (f.side > 0 ? HELD.left : HELD.right) ? f.up : f.rest, old = f.a, sp = 22 * h; f.a = Math.abs(want - f.a) < sp ? want : f.a + Math.sign(want - f.a) * sp; f.w = (f.a - old) / h; }
      for (const b of G.ball) {
        b.vy += G.GRAV * h; b.x += b.vx * h; b.y += b.vy * h;
        if (b.lane && b.x < 1290) b.lane = false;
        for (const sg of G.segs) { if (sg.gate && b.lane) continue; G.collide(b, sg.x1, sg.y1, sg.x2, sg.y2, 0, sg.kick ? 0.4 : 0.55, sg.kick ? 700 : 0, sg); }
        for (const f of G.fl) { const tx = f.px + Math.cos(f.a) * f.len, ty = f.py + Math.sin(f.a) * f.len; G.collide(b, f.px, f.py, tx, ty, 11, 0.35, 0, null, f); }
        for (const bp of G.bump) { const dx = b.x - bp.x, dy = b.y - bp.y, d = Math.hypot(dx, dy); if (d < bp.r + G.BR) { const nx = dx / d, ny = dy / d; b.x = bp.x + nx * (bp.r + G.BR); b.y = bp.y + ny * (bp.r + G.BR); const vn = b.vx * nx + b.vy * ny; b.vx -= 2 * vn * nx; b.vy -= 2 * vn * ny; b.vx += nx * 650; b.vy += ny * 650; if (bp.hit <= 0) { G.add(100); AU.fx('bounce', 12); FX.burst(b.x, b.y, C.pink, 8, 220, 0.4); } bp.hit = 0.15; } }
        for (const t of G.tg) { if (t.hit > 0) continue; if (Math.hypot(b.x - t.x, b.y - t.y) < G.BR + 20) { t.hit = 1; G.add(250); AU.fx('metal'); const i = G.tg.indexOf(t); G.lit[i] = 1; FX.float(t.ch, t.x, t.y - 30, C.cyan, 44); if (G.lit.every(Boolean)) G.allLit(); } }
        const sp = Math.hypot(b.vx, b.vy); if (sp > 3200) { b.vx *= 3200 / sp; b.vy *= 3200 / sp; }
      }
    }
    for (const bp of G.bump) bp.hit = Math.max(0, bp.hit - dt);
    // verlorene Kugeln
    const lost = G.ball.filter(b => b.y > 1100); G.ball = G.ball.filter(b => b.y <= 1100);
    if (lost.length && !G.ball.length) {
      if (G.save > 0) { FX.float('KUGEL GERETTET!', 930, 700, C.lime, 48); AU.fx('item'); G.newBall(); }
      else { G.balls--; AU.fx('die'); FX.shake = 12; if (G.balls <= 0) { G.over = true; G.overT = 0; } else { FX.float('KUGEL ' + (4 - G.balls), 930, 600, '#fff', 56); G.newBall(); } }
    }
  },
  allLit() { const G = FL; G.mult = Math.min(8, G.mult + 1); G.add(2000); AU.fx('level'); FX.flash = 0.5; FX.flashC = C.pink; FX.float('MIDNOX! MULTIBALL · ×' + G.mult, 930, 560, C.gold, 50); G.lit = [0, 0, 0, 0, 0, 0]; setTimeout(() => { for (const t of G.tg) t.hit = 0; }, 1500); for (let i = 0; i < 2; i++) G.ball.push({ x: 930 + (i ? 60 : -60), y: 200, vx: (i ? 300 : -300), vy: 200, lane: false }); },
  add(n) { FL.score += n * FL.mult; },
  collide(b, x1, y1, x2, y2, thick, e, kick, sg, f) {
    const G = FL, dx = x2 - x1, dy = y2 - y1, L2 = dx * dx + dy * dy; let t = ((b.x - x1) * dx + (b.y - y1) * dy) / L2; t = clamp(t, 0, 1);
    const cx = x1 + dx * t, cy = y1 + dy * t, ox = b.x - cx, oy = b.y - cy, d = Math.hypot(ox, oy), R = G.BR + thick;
    if (d >= R || d === 0) return;
    const nx = ox / d, ny = oy / d; b.x = cx + nx * R; b.y = cy + ny * R;
    let svx = 0, svy = 0; if (f) { const rx = cx - f.px, ry = cy - f.py; svx = -f.w * ry; svy = f.w * rx; }
    const rvx = b.vx - svx, rvy = b.vy - svy, vn = rvx * nx + rvy * ny;
    if (vn < 0) { b.vx -= (1 + e) * vn * nx; b.vy -= (1 + e) * vn * ny; if (kick) { b.vx += nx * kick; b.vy += ny * kick; G.add(50); AU.fx('bounce', 5); } else if (f && Math.abs(f.w) > 2) AU.fx('bounce', 0); }
  },
  draw() {
    const G = FL;
    drawBackdrop('#14062b');
    // Tisch
    X.save(); X.beginPath(); X.moveTo(560, 1080); X.lineTo(560, 300); X.ellipse(960, 300, 400, 250, 0, Math.PI, 0); X.lineTo(1360, 1080); X.closePath(); const tg = X.createLinearGradient(0, 50, 0, 1080); tg.addColorStop(0, '#1a0b3d'); tg.addColorStop(1, '#0a0618'); X.fillStyle = tg; X.fill(); X.clip();
    X.strokeStyle = 'rgba(168,85,247,.1)'; X.lineWidth = 1; X.beginPath(); for (let x = 560; x < 1360; x += 40) { X.moveTo(x, 0); X.lineTo(x, 1080); } for (let y = 40; y < 1080; y += 40) { X.moveTo(560, y); X.lineTo(1360, y); } X.stroke();
    X.globalAlpha = 0.18; txt('midnox', 930, 780, { s: 110, w: 900, a: 'center', c: '#c084fc' }); X.globalAlpha = 1;
    X.restore();
    X.lineCap = 'round'; X.strokeStyle = C.cyan; X.lineWidth = 6; X.shadowColor = C.cyan; X.shadowBlur = 18; X.beginPath(); for (const s of G.segs) { if (s.kick) continue; X.moveTo(s.x1, s.y1); X.lineTo(s.x2, s.y2); } X.stroke();
    X.strokeStyle = C.pink; X.shadowColor = C.pink; X.beginPath(); for (const s of G.segs) if (s.kick) { X.moveTo(s.x1, s.y1); X.lineTo(s.x2, s.y2); } X.stroke(); X.shadowBlur = 0;
    for (const bp of G.bump) { X.globalCompositeOperation = 'lighter'; glow(bp.hit > 0 ? '#ffffff' : C.pink, bp.x, bp.y, bp.r * 2.4, bp.hit > 0 ? 0.9 : 0.4); X.globalCompositeOperation = 'source-over'; X.beginPath(); X.arc(bp.x, bp.y, bp.r, 0, 7); X.fillStyle = '#3b0764'; X.fill(); X.lineWidth = 5; X.strokeStyle = C.pink; X.stroke(); X.beginPath(); X.arc(bp.x, bp.y, bp.r * 0.5, 0, 7); X.fillStyle = bp.hit > 0 ? '#fff' : '#f9a8d4'; X.fill(); }
    G.tg.forEach((t, i) => { const on = G.lit[i]; if (on) { X.globalCompositeOperation = 'lighter'; glow(C.cyan, t.x, t.y, 50, 0.7); X.globalCompositeOperation = 'source-over'; } rr(X, t.x - 20, t.y - 20, 40, 40, 8); X.fillStyle = on ? C.cyan : '#1e1b4b'; X.fill(); X.strokeStyle = C.cyan; X.lineWidth = 2; X.stroke(); txt(t.ch, t.x, t.y + 11, { s: 28, w: 900, a: 'center', c: on ? '#0b0520' : C.cyan }); });
    for (const f of G.fl) { const tx = f.px + Math.cos(f.a) * f.len, ty = f.py + Math.sin(f.a) * f.len; X.strokeStyle = '#f5f3ff'; X.lineWidth = 24; X.shadowColor = C.violet; X.shadowBlur = 20; X.beginPath(); X.moveTo(f.px, f.py); X.lineTo(tx, ty); X.stroke(); X.shadowBlur = 0; X.strokeStyle = C.violet; X.lineWidth = 12; X.beginPath(); X.moveTo(f.px, f.py); X.lineTo(tx, ty); X.stroke(); }
    // Abschussfeder
    X.fillStyle = C.orange; rr(X, 1312, 1040 + G.charge * 30, 36, 16, 6); X.fill(); if (G.charge > 0) { rr(X, 1380, 1000 - G.charge * 300, 20, G.charge * 300, 8); X.fillStyle = C.orange; X.fill(); }
    for (const b of G.ball) { X.globalCompositeOperation = 'lighter'; glow('#e0f2fe', b.x, b.y, 40, 0.6); X.globalCompositeOperation = 'source-over'; const g = X.createRadialGradient(b.x - 5, b.y - 5, 2, b.x, b.y, G.BR); g.addColorStop(0, '#fff'); g.addColorStop(1, '#94a3b8'); X.fillStyle = g; X.beginPath(); X.arc(b.x, b.y, G.BR, 0, 7); X.fill(); }
    FX.draw();
    txt('FLIPPER', 60, 110, { s: 52, w: 900, c: '#fff', glow: C.pink }); statBlock(60, 200, 'PUNKTE', fmt(G.score), C.gold); statBlock(60, 320, 'KUGELN', '●'.repeat(Math.max(0, G.balls)), C.cyan, 40); statBlock(60, 430, 'MULTIPLIKATOR', '×' + G.mult, C.pink, 40); statBlock(60, 540, 'REKORD', fmt(Math.max(G.score, BEST.get('flipper'))), C.mute, 32);
    txt('◀ linker Flipper', 1460, 860, { s: 24, w: 600, c: '#e9d5ff' }); txt('▶ rechter Flipper', 1460, 896, { s: 24, w: 600, c: '#e9d5ff' }); txt('OK halten + loslassen:', 1460, 952, { s: 24, w: 600, c: '#e9d5ff' }); txt('Kugel abschießen', 1460, 984, { s: 24, w: 600, c: '#e9d5ff' });
    txt('Triff alle Buchstaben', 1460, 200, { s: 24, w: 700, c: C.cyan }); txt('M I D N O X', 1460, 240, { s: 30, w: 900, c: '#fff' }); txt('für Multiball!', 1460, 280, { s: 24, w: 700, c: C.cyan });
    if (G.save > 0 && !G.ball.some(b => b.lane)) txt('KUGELRETTER ' + Math.ceil(G.save), 930, 1040, { s: 24, w: 900, a: 'center', c: C.lime });
    pauseDraw(G); drawScan();
  },
};
