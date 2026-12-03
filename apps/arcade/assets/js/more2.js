// midnox Arcade – MONDLANDUNG, NEONFLUG, TONFOLGE
'use strict';

// ================================================================ MONDLANDUNG: sanft auf den Landeplätzen aufsetzen
const ML = {
  enter() { const G = ML; G.score = 0; G.lives = 3; G.level = 1; G.paused = false; G.psel = 0; G.over = false; G.overT = 0; G.newLevel(); AU.play('maze'); },
  newLevel() {
    const G = ML, rnd = RNG(G.level * 811 + 5), step = 40, n = W / step + 1, rough = 30 + G.level * 8;
    G.ter = []; let h = 880; for (let i = 0; i < n; i++) { h = clamp(h + (rnd() - 0.5) * rough * 2, 640, 1010); G.ter.push(h); }
    G.pads = []; const specs = [[5, 2], [3, 3], [2, 5]]; const used = [];
    for (const [wd, mult] of specs) { let s; for (let k = 0; k < 40; k++) { s = 2 + Math.floor(rnd() * (n - wd - 4)); if (!used.some(([a, b]) => s < b + 2 && s + wd > a - 2)) break; } used.push([s, s + wd]); const y = G.ter[s]; for (let i = s; i <= s + wd; i++) G.ter[i] = y; G.pads.push({ x0: s * step, x1: (s + wd) * step, y, mult }); }
    G.fuelMax = Math.max(380, 1000 - (G.level - 1) * 70); G.reset(); G.landT = 0;
  },
  reset() { const G = ML; G.lm = { x: 200 + Math.random() * (W - 400), y: 140, vx: (Math.random() - 0.5) * 120, vy: 0, a: 0, fuel: G.fuelMax, thrust: false, dead: 0, landed: false }; G.ready = 1.2; },
  groundAt(x) { const step = 40, i = clamp(Math.floor(x / step), 0, ML.ter.length - 2), f = (x - i * step) / step; return lerp(ML.ter[i], ML.ter[i + 1], f); },
  key(k) { pauseKey(ML, k); },
  pause(on) { if (!ML.over) ML.paused = on; },
  update(dt) {
    const G = ML, L = G.lm; if (G.paused) return;
    if (G.over) { G.overT += dt; if (G.overT > 1.8) APP.go(OVER, { game: 'mond', id: 'mond', score: G.score, info: 'Level ' + G.level + ' erreicht' }); return; }
    if (G.ready > 0) { G.ready -= dt; return; }
    if (L.landed) { G.landT += dt; if (G.landT > 2.2) { G.level++; G.newLevel(); } return; }
    if (L.dead) { L.dead += dt; if (L.dead > 1.8) { if (G.lives <= 0) { G.over = true; G.overT = 0; } else G.reset(); } return; }
    L.a += ((HELD.right ? 1 : 0) - (HELD.left ? 1 : 0)) * 2.4 * dt; L.a = clamp(L.a, -1.6, 1.6);
    L.thrust = !!(HELD.up || HELD.ok) && L.fuel > 0;
    if (L.thrust) { L.vx += Math.sin(L.a) * 170 * dt; L.vy -= Math.cos(L.a) * 170 * dt; L.fuel = Math.max(0, L.fuel - 70 * dt); if (Math.random() < 0.7) FX.p.push({ x: L.x - Math.sin(L.a) * 30, y: L.y + Math.cos(L.a) * 30, vx: -Math.sin(L.a + (Math.random() - 0.5) * 0.5) * 260 + L.vx, vy: Math.cos(L.a + (Math.random() - 0.5) * 0.5) * 260 + L.vy, t: 0, life: 0.4, c: '#fb923c', r: 4 }); if (Math.random() < 0.12) AU.fx('thrust'); }
    L.vy += 62 * dt; L.x += L.vx * dt; L.y += L.vy * dt;
    if (L.x < 20) { L.x = 20; L.vx = Math.abs(L.vx) * 0.5; } if (L.x > W - 20) { L.x = W - 20; L.vx = -Math.abs(L.vx) * 0.5; }
    const gy = Math.min(G.groundAt(L.x - 18), G.groundAt(L.x + 18), G.groundAt(L.x));
    if (L.y + 26 >= gy) {
      const pad = G.pads.find(p => L.x - 18 >= p.x0 && L.x + 18 <= p.x1);
      if (pad && Math.abs(L.vy) < 75 && Math.abs(L.vx) < 45 && Math.abs(L.a) < 0.25) {
        L.y = pad.y - 26; L.landed = true; const pts = 50 * pad.mult + Math.round(L.fuel / 4) + (Math.abs(L.vy) < 30 ? 50 : 0); G.score += pts; AU.fx('level'); FX.burst(L.x, pad.y, C.gold, 30, 260); FX.float((Math.abs(L.vy) < 30 ? 'PERFEKT! ' : 'GELANDET! ') + '+' + pts, L.x, pad.y - 120, C.gold, 44);
      } else { L.dead = 0.001; G.lives--; AU.fx('boom', 1); FX.shake = 22; FX.burst(L.x, L.y, C.orange, 70, 520, 1.2); FX.float(pad ? 'ZU HART!' : 'DANEBEN!', L.x, L.y - 80, C.pink, 44); }
    }
  },
  draw() {
    const G = ML, L = G.lm;
    X.fillStyle = '#02020a'; X.fillRect(0, 0, W, H);
    const rs = RNG(99); for (let i = 0; i < 160; i++) { X.fillStyle = 'rgba(255,255,255,' + (0.2 + rs() * 0.6) + ')'; X.fillRect(rs() * W, rs() * 700, 2, 2); }
    const eg = X.createRadialGradient(1580, 210, 10, 1600, 230, 110); eg.addColorStop(0, '#93c5fd'); eg.addColorStop(0.6, '#1d4ed8'); eg.addColorStop(1, '#0b1033'); X.fillStyle = eg; X.beginPath(); X.arc(1600, 230, 90, 0, 7); X.fill(); X.fillStyle = 'rgba(34,197,94,.6)'; X.beginPath(); X.ellipse(1580, 210, 30, 18, 0.5, 0, 7); X.fill();
    // Gelände
    X.beginPath(); X.moveTo(0, H); G.ter.forEach((h, i) => X.lineTo(i * 40, h)); X.lineTo(W, H); X.closePath(); const tg = X.createLinearGradient(0, 640, 0, H); tg.addColorStop(0, '#1e1b4b'); tg.addColorStop(1, '#05060f'); X.fillStyle = tg; X.fill();
    X.beginPath(); G.ter.forEach((h, i) => i ? X.lineTo(i * 40, h) : X.moveTo(0, h)); X.strokeStyle = C.violet; X.lineWidth = 3; X.shadowColor = C.violet; X.shadowBlur = 14; X.stroke(); X.shadowBlur = 0;
    for (const p of G.pads) { X.strokeStyle = C.lime; X.lineWidth = 6; X.shadowColor = C.lime; X.shadowBlur = 20; X.beginPath(); X.moveTo(p.x0, p.y); X.lineTo(p.x1, p.y); X.stroke(); X.shadowBlur = 0; txt('×' + p.mult, (p.x0 + p.x1) / 2, p.y + 40, { s: 30, w: 900, a: 'center', c: C.lime }); if (Math.sin(APP.t * 4) > 0) { glow(C.lime, p.x0, p.y - 6, 14, 1); glow(C.lime, p.x1, p.y - 6, 14, 1); } }
    // Fähre
    if (!L.dead) { X.save(); X.translate(L.x, L.y); X.rotate(L.a);
      if (L.thrust) { X.globalCompositeOperation = 'lighter'; glow('#fb923c', 0, 34, 34 + Math.random() * 14, 0.9); X.globalCompositeOperation = 'source-over'; }
      X.strokeStyle = '#e2e8f0'; X.lineWidth = 3; X.beginPath(); X.moveTo(-14, 10); X.lineTo(-24, 26); X.moveTo(14, 10); X.lineTo(24, 26); X.moveTo(-30, 26); X.lineTo(-18, 26); X.moveTo(18, 26); X.lineTo(30, 26); X.stroke();
      rr(X, -18, -4, 36, 18, 4); X.fillStyle = '#facc15'; X.fill(); X.beginPath(); X.arc(0, -10, 15, 0, 7); X.fillStyle = '#e2e8f0'; X.fill(); X.fillStyle = '#0e7490'; X.beginPath(); X.arc(0, -11, 7, 0, 7); X.fill();
      X.restore(); }
    FX.draw();
    // Anzeigen
    const ok = (v, lim) => Math.abs(v) < lim ? C.lime : C.pink;
    gameTitle('MONDLANDUNG', C.lime, 40, 70); txt(fmt(G.score), 40, 128, { s: 46, w: 900, c: C.gold }); txt('LEVEL ' + G.level + ' · REKORD ' + fmt(Math.max(G.score, BEST.get('mond'))), 40, 166, { s: 22, w: 700, c: C.mute });
    txt('TREIBSTOFF', 40, 220, { s: 22, w: 700, c: C.mute }); rr(X, 40, 234, 320, 18, 9); X.fillStyle = '#1e1b4b'; X.fill(); rr(X, 40, 234, 320 * L.fuel / G.fuelMax, 18, 9); X.fillStyle = L.fuel < G.fuelMax * 0.2 ? C.pink : C.cyan; X.fill();
    txt('↓ ' + Math.round(L.vy), 40, 300, { s: 32, w: 900, c: ok(L.vy, 75) }); txt('→ ' + Math.round(L.vx), 200, 300, { s: 32, w: 900, c: ok(L.vx, 45) }); txt('∠ ' + Math.round(L.a * 57) + '°', 360, 300, { s: 32, w: 900, c: ok(L.a, 0.25) });
    for (let i = 0; i < G.lives; i++) { X.fillStyle = '#e2e8f0'; X.beginPath(); X.arc(W - 50 - i * 46, 60, 14, 0, 7); X.fill(); }
    txt('◀ ▶ neigen · ▲ oder OK halten = Schub · grüne Werte = sicher landen', W / 2, H - 18, { s: 22, w: 500, a: 'center', c: 'rgba(233,213,255,.55)' });
    if (G.ready > 0) txt('LEVEL ' + G.level, W / 2, 480, { s: 80, w: 900, a: 'center', c: '#fff', glow: C.lime, gb: 30 });
    pauseDraw(G); drawScan();
  },
};

// ================================================================ NEONFLUG: mit einem Knopf durch die Tore
const NF = {
  enter() { const G = NF; G.y = 520; G.vy = 0; G.score = 0; G.gates = []; G.stars = []; G.dist = 0; G.speed = 380; G.started = false; G.dead = 0; G.paused = false; G.psel = 0; G.next = 700; G.trail = []; AU.play('snake'); },
  key(k) { const G = NF; if (pauseKey(G, k)) return; if (G.dead) return; if (k === 'ok' || k === 'up') { G.started = true; G.vy = -640; AU.fx('hop'); FX.burst(460, G.y + 14, C.cyan, 4, 160, 0.3); } },
  pause(on) { if (!NF.dead) NF.paused = on; },
  update(dt) {
    const G = NF; if (G.paused) return;
    if (G.dead) { G.dead += dt; if (G.dead > 1.6) APP.go(OVER, { game: 'flug', id: 'flug', score: G.score, info: Math.floor(G.dist / 100) + ' Meter weit geflogen' }); return; }
    if (!G.started) { G.y = 520 + Math.sin(APP.t * 3) * 20; return; }
    G.speed = Math.min(640, 380 + G.dist / 120); G.dist += G.speed * dt;
    G.vy += 1900 * dt; G.y += G.vy * dt;
    G.next -= G.speed * dt; if (G.next <= 0) { const gap = Math.max(220, 320 - G.dist / 400), cy = 250 + Math.random() * (H - 500); G.gates.push({ x: W + 60, cy, gap, passed: false, col: [C.pink, C.cyan, C.violet, C.lime][G.gates.length % 4] }); if (Math.random() < 0.5) G.stars.push({ x: W + 60 + 260, y: 200 + Math.random() * (H - 400) }); G.next = 520; }
    for (const g of G.gates) { g.x -= G.speed * dt; if (!g.passed && g.x < 460) { g.passed = true; G.score += 10; AU.fx('eat', Math.min(6, G.score / 50)); } }
    for (const s of G.stars) { s.x -= G.speed * dt; if (!s.got && Math.hypot(s.x - 460, s.y - G.y) < 50) { s.got = true; G.score += 5; AU.fx('item'); FX.burst(s.x, s.y, C.gold, 16, 260); FX.float('+5', s.x, s.y - 30, C.gold); } }
    G.gates = G.gates.filter(g => g.x > -120); G.stars = G.stars.filter(s => s.x > -60 && !s.got);
    G.trail.unshift({ x: 460, y: G.y }); if (G.trail.length > 18) G.trail.pop(); G.trail.forEach(t => t.x -= G.speed * dt);
    const hit = G.y < 20 || G.y > H - 60 || G.gates.some(g => Math.abs(g.x - 460) < 60 && (G.y - 20 < g.cy - g.gap / 2 || G.y + 20 > g.cy + g.gap / 2));
    if (hit) { G.dead = 0.001; AU.fx('crash'); FX.shake = 20; FX.burst(460, G.y, C.cyan, 50, 450, 1); }
  },
  draw() {
    const G = NF;
    const sky = X.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, '#05060f'); sky.addColorStop(1, '#2e0a4f'); X.fillStyle = sky; X.fillRect(0, 0, W, H);
    // Skyline in zwei Ebenen
    for (const [k, col, hmax] of [[0.2, '#1a0b35', 380], [0.5, '#12062a', 260]]) { const off = (G.dist * k) % 120; X.fillStyle = col; for (let i = -1; i < 18; i++) { const bx = i * 120 - off, bh = 120 + ((i * 7919 + Math.floor((G.dist * k) / 120) * 31 + i) % 7) * (hmax / 7); X.fillRect(bx, H - 60 - bh, 104, bh); X.fillStyle = 'rgba(250,204,21,.25)'; for (let w = 0; w < 6; w++) X.fillRect(bx + 14 + (w % 3) * 28, H - 40 - bh + 20 + Math.floor(w / 3) * 30, 12, 14); X.fillStyle = col; } }
    X.fillStyle = '#d946ef'; X.fillRect(0, H - 60, W, 3); X.fillStyle = '#0b0520'; X.fillRect(0, H - 57, W, 57);
    for (const g of G.gates) { for (const [y0, y1] of [[0, g.cy - g.gap / 2], [g.cy + g.gap / 2, H - 60]]) { X.globalCompositeOperation = 'lighter'; glow(g.col, g.x, y0 < 10 ? y1 - 20 : y0 + 20, 90, 0.4); X.globalCompositeOperation = 'source-over'; rr(X, g.x - 46, y0, 92, y1 - y0, 14); X.fillStyle = 'rgba(15,10,40,.92)'; X.fill(); X.strokeStyle = g.col; X.lineWidth = 4; X.stroke(); } }
    for (const s of G.stars) { glow(C.gold, s.x, s.y, 40, 0.7); txt('★', s.x, s.y + 13, { s: 38, w: 900, a: 'center', c: '#fff' }); }
    X.globalCompositeOperation = 'lighter'; G.trail.forEach((t, i) => glow(C.cyan, t.x, t.y, 26 - i, 0.35 * (1 - i / 18))); X.globalCompositeOperation = 'source-over';
    if (!G.dead) { X.save(); X.translate(460, G.y); X.rotate(clamp(G.vy / 1400, -0.6, 0.8)); X.globalCompositeOperation = 'lighter'; glow(C.cyan, 0, 0, 60, 0.6); X.globalCompositeOperation = 'source-over'; X.beginPath(); X.moveTo(30, 0); X.lineTo(-20, -18); X.lineTo(-10, 0); X.lineTo(-20, 18); X.closePath(); X.fillStyle = '#e0f2fe'; X.fill(); X.strokeStyle = C.cyan; X.lineWidth = 3; X.stroke(); const fl = Math.sin(APP.t * 30) * 0.5 + 0.5; X.fillStyle = 'rgba(251,146,60,.8)'; X.beginPath(); X.moveTo(-12, -6); X.lineTo(-26 - fl * 12, 0); X.lineTo(-12, 6); X.fill(); X.restore(); }
    FX.draw();
    txt(fmt(G.score), W / 2, 110, { s: 90, w: 900, a: 'center', c: '#fff', glow: C.cyan, gb: 30 });
    txt('NEONFLUG', 40, 70, { s: 40, w: 900, c: '#fff', glow: C.cyan }); txt('REKORD ' + fmt(Math.max(G.score, BEST.get('flug'))), W - 40, 70, { s: 26, w: 800, a: 'right', c: C.mute });
    if (!G.started) { txt('OK oder ▲ drücken zum Fliegen', W / 2, 760, { s: 44, w: 900, a: 'center', c: '#fff', glow: C.pink }); txt('Flieg durch die Lücken – jedes Tor 10 Punkte, Sterne 5', W / 2, 820, { s: 28, w: 600, a: 'center', c: '#e9d5ff' }); }
    pauseDraw(G); drawScan();
  },
};

// ================================================================ TONFOLGE: Melodien nachspielen
const TF = {
  PADS: [{ k: 'up', c: '#22d3ee', m: 76, x: 0, y: -1 }, { k: 'right', c: '#ec4899', m: 72, x: 1, y: 0 }, { k: 'down', c: '#facc15', m: 64, x: 0, y: 1 }, { k: 'left', c: '#a3e635', m: 67, x: -1, y: 0 }],
  enter() { const G = TF; G.seq = []; G.score = 0; G.paused = false; G.psel = 0; G.end = 0; G.lit = [0, 0, 0, 0]; G.round(); AU.play(null); },
  round() { const G = TF; G.seq.push(Math.floor(Math.random() * 4)); G.phase = 'show'; G.pi = 0; G.t = -0.9; G.inp = 0; },
  gap() { return Math.max(0.22, 0.62 - TF.seq.length * 0.025); },
  tone(i, d) { const c = AU.ctx; if (!c || !AU.on) return; const t = c.currentTime + 0.01, m = TF.PADS[i].m; AU.osc('triangle', m, t, d || 0.4, 0.16, AU.sfx, { rev: 1 }); AU.osc('square', m + 12, t, (d || 0.4) * 0.6, 0.03, AU.sfx, { lp: 2500 }); },
  key(k) {
    const G = TF; if (pauseKey(G, k)) return; if (G.end || G.phase !== 'input') return;
    const i = G.PADS.findIndex(p => p.k === k); if (i < 0) return;
    G.lit[i] = 0.3; G.tone(i, 0.3);
    if (i !== G.seq[G.inp]) { G.end = 0.001; AU.fx('die'); FX.shake = 18; const j = G.seq[G.inp]; G.lit[j] = 2; return; }
    G.inp++;
    if (G.inp >= G.seq.length) { G.score += G.seq.length * 10; FX.float('+' + G.seq.length * 10, W / 2, 540, C.gold, 50); G.phase = 'good'; G.t = 0; }
  },
  pause(on) { TF.paused = on; },
  update(dt) {
    const G = TF; if (G.paused) return;
    for (let i = 0; i < 4; i++) G.lit[i] = Math.max(0, G.lit[i] - dt);
    if (G.end) { G.end += dt; if (G.end > 2) APP.go(OVER, { game: 'ton', id: 'ton', score: G.score, info: 'Längste Folge: ' + (G.seq.length - 1) + ' Töne' }); return; }
    G.t += dt;
    if (G.phase === 'show' && G.t >= 0) { const g = G.gap(); if (G.t >= g) { G.t = 0; if (G.pi < G.seq.length) { const i = G.seq[G.pi++]; G.lit[i] = g * 0.8; G.tone(i, g * 0.8); } else { G.phase = 'input'; G.inp = 0; } } }
    if (G.phase === 'good' && G.t > 0.8) G.round();
  },
  draw() {
    const G = TF, cx = W / 2, cy = 560, d = 230;
    drawSynth(0.2); X.fillStyle = 'rgba(5,6,15,.55)'; X.fillRect(0, 0, W, H);
    G.PADS.forEach((p, i) => {
      const x = cx + p.x * d, y = cy + p.y * d, on = G.lit[i] > 0, r = 150;
      X.save(); X.translate(x, y); X.rotate(Math.PI / 4);
      if (on) { X.globalCompositeOperation = 'lighter'; glow(p.c, 0, 0, 300, 0.7); X.globalCompositeOperation = 'source-over'; }
      rr(X, -r / 2 - 20, -r / 2 - 20, r + 40, r + 40, 34); X.fillStyle = on ? p.c : mixHex(p.c, '#0b0520', 0.72); X.fill(); X.lineWidth = 4; X.strokeStyle = p.c; X.stroke();
      X.restore();
      txt({ up: '▲', right: '▶', down: '▼', left: '◀' }[p.k], x, y + 20, { s: 56, w: 900, a: 'center', c: on ? '#0b0520' : p.c });
    });
    X.beginPath(); X.arc(cx, cy, 92, 0, 7); X.fillStyle = '#0b0520'; X.fill(); X.strokeStyle = C.violet; X.lineWidth = 4; X.stroke();
    txt(String(G.seq.length), cx, cy + 22, { s: 70, w: 900, a: 'center', c: '#fff' });
    txt('TONFOLGE', W / 2, 100, { s: 56, w: 900, a: 'center', c: '#fff', glow: C.pink });
    txt(G.end ? 'Falscher Ton!' : G.phase === 'input' ? 'Du bist dran – spiel die Folge nach' : G.phase === 'good' ? 'Richtig!' : 'Hör gut zu …', W / 2, 160, { s: 34, w: 700, a: 'center', c: G.end ? C.pink : G.phase === 'input' ? C.lime : '#e9d5ff' });
    txt(fmt(G.score) + ' Punkte · Rekord ' + fmt(Math.max(G.score, BEST.get('ton'))), W / 2, 1000, { s: 30, w: 800, a: 'center', c: C.gold });
    if (G.phase === 'input') for (let i = 0; i < G.seq.length; i++) { X.fillStyle = i < G.inp ? C.lime : 'rgba(255,255,255,.25)'; X.beginPath(); X.arc(W / 2 + (i - (G.seq.length - 1) / 2) * 26, 930, 8, 0, 7); X.fill(); }
    pauseDraw(G); drawScan();
  },
};
