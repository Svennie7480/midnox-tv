// midnox Arcade – ASTEROIDENFELD: drehen, schubsen, Felsbrocken zerlegen
'use strict';
const AF = {
  enter() {
    const G = AF; G.score = 0; G.lives = 3; G.wave = 0; G.paused = false; G.psel = 0; G.over = false; G.overT = 0; G.nextLife = 10000;
    G.ship = G.newShip(); G.rocks = []; G.shots = []; G.ufo = null; G.ushots = []; G.waveT = 1; G.fireT = 0; G.ufoT = 18;
    G.stars = []; for (let i = 0; i < 140; i++) G.stars.push({ x: Math.random() * W, y: Math.random() * H, s: Math.random() });
    AU.play('space');
  },
  newShip() { return { x: W / 2, y: H / 2, a: -Math.PI / 2, vx: 0, vy: 0, inv: 2.5, thrust: false, dead: 0 }; },
  rock(x, y, size, sp) { const n = 9 + Math.floor(Math.random() * 4), pts = []; for (let i = 0; i < n; i++) pts.push(0.72 + Math.random() * 0.36); const a = Math.random() * 6.283, v = (sp || 1) * (60 + Math.random() * 70) * (1 + (3 - size) * 0.35); return { x, y, size, r: [0, 22, 44, 78][size], vx: Math.cos(a) * v, vy: Math.sin(a) * v, rot: 0, vr: (Math.random() - 0.5) * 1.5, pts, hue: ['#22d3ee', '#e879f9', '#a3e635', '#fb923c'][Math.floor(Math.random() * 4)] }; },
  nextWave() { const G = AF; G.wave++; const n = Math.min(12, 3 + G.wave); for (let i = 0; i < n; i++) { let x, y; do { x = Math.random() * W; y = Math.random() * H; } while (Math.hypot(x - G.ship.x, y - G.ship.y) < 380); G.rocks.push(G.rock(x, y, 3, 1 + G.wave * 0.06)); } FX.float('WELLE ' + G.wave, W / 2, 320, C.cyan, 64); AU.fx('level'); },
  key(k, rep) { const G = AF; if (pauseKey(G, k)) return; if (G.over) return; if (k === 'down' && !rep && !G.ship.dead) G.hyper(); },
  keyUp() {},
  pause(on) { if (!AF.over) AF.paused = on; },
  hyper() { const G = AF, s = G.ship; FX.burst(s.x, s.y, C.violet, 30, 300); s.x = 100 + Math.random() * (W - 200); s.y = 100 + Math.random() * (H - 200); s.vx = s.vy = 0; s.inv = 1; AU.fx('power'); FX.burst(s.x, s.y, C.violet, 30, 300); },
  wrap(o, m) { if (o.x < -m) o.x += W + 2 * m; else if (o.x > W + m) o.x -= W + 2 * m; if (o.y < -m) o.y += H + 2 * m; else if (o.y > H + m) o.y -= H + 2 * m; },
  update(dt) {
    const G = AF; if (G.paused) return;
    if (G.over) { G.overT += dt; if (G.overT > 1.8) APP.go(OVER, { game: 'asteroiden', id: 'asteroiden', score: G.score, info: 'Welle ' + G.wave + ' erreicht' }); return; }
    const s = G.ship;
    if (s.dead) { s.dead += dt; if (s.dead > 2) { if (G.lives <= 0) { G.over = true; G.overT = 0; } else { const ns = G.newShip(); Object.assign(s, ns); } } }
    else {
      const turn = (HELD.right ? 1 : 0) - (HELD.left ? 1 : 0); s.a += turn * 4.4 * dt;
      s.thrust = !!HELD.up; if (s.thrust) { s.vx += Math.cos(s.a) * 620 * dt; s.vy += Math.sin(s.a) * 620 * dt; if (Math.random() < 0.6) FX.p.push({ x: s.x - Math.cos(s.a) * 26, y: s.y - Math.sin(s.a) * 26, vx: -Math.cos(s.a + (Math.random() - 0.5) * 0.6) * 300 + s.vx, vy: -Math.sin(s.a + (Math.random() - 0.5) * 0.6) * 300 + s.vy, t: 0, life: 0.35, c: '#fb923c', r: 4 }); if (Math.random() < 0.15) AU.fx('thrust'); }
      const sp = Math.hypot(s.vx, s.vy); if (sp > 700) { s.vx *= 700 / sp; s.vy *= 700 / sp; }
      s.vx *= Math.pow(0.55, dt); s.vy *= Math.pow(0.55, dt); s.x += s.vx * dt; s.y += s.vy * dt; G.wrap(s, 20); s.inv = Math.max(0, s.inv - dt);
      G.fireT -= dt; if (HELD.ok && G.fireT <= 0 && G.shots.length < 8) { G.fireT = 0.16; G.shots.push({ x: s.x + Math.cos(s.a) * 28, y: s.y + Math.sin(s.a) * 28, vx: Math.cos(s.a) * 1100 + s.vx, vy: Math.sin(s.a) * 1100 + s.vy, t: 0 }); AU.fx('shot'); }
    }
    for (const b of G.shots) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; G.wrap(b, 5); }
    G.shots = G.shots.filter(b => b.t < 0.85 && !b.dead);
    for (const r of G.rocks) { r.x += r.vx * dt; r.y += r.vy * dt; r.rot += r.vr * dt; G.wrap(r, r.r); }
    // Treffer
    for (const b of G.shots) for (const r of G.rocks) if (!r.dead && Math.hypot(b.x - r.x, b.y - r.y) < r.r) { b.dead = true; G.split(r); break; }
    G.rocks = G.rocks.filter(r => !r.dead);
    if (!s.dead && s.inv <= 0) for (const r of G.rocks) if (Math.hypot(s.x - r.x, s.y - r.y) < r.r + 16) { G.crash(); G.split(r); break; }
    // UFO
    G.ufoT -= dt;
    if (!G.ufo && G.ufoT <= 0 && G.wave >= 2) { const l = Math.random() < 0.5; G.ufo = { x: l ? -60 : W + 60, y: 150 + Math.random() * (H - 300), vx: (l ? 1 : -1) * 220, t: 0, shot: 1.2, small: G.score > 15000 && Math.random() < 0.5 }; G.ufoT = 20 + Math.random() * 10; }
    if (G.ufo) { const u = G.ufo; u.t += dt; u.x += u.vx * dt; u.y += Math.sin(u.t * 2) * 80 * dt; u.shot -= dt; if (u.shot <= 0 && !s.dead) { u.shot = 1.1; const a = Math.atan2(s.y - u.y, s.x - u.x) + (Math.random() - 0.5) * (u.small ? 0.2 : 0.8); G.ushots.push({ x: u.x, y: u.y, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, t: 0 }); AU.fx('shot'); } if (u.x < -100 || u.x > W + 100) G.ufo = null;
      for (const b of G.shots) if (G.ufo && Math.hypot(b.x - u.x, b.y - u.y) < (u.small ? 22 : 36)) { b.dead = true; G.add(u.small ? 1000 : 300); FX.burst(u.x, u.y, C.pink, 40, 400); AU.fx('boom', 1); FX.float('+' + (u.small ? 1000 : 300), u.x, u.y - 30, C.gold); G.ufo = null; } }
    for (const b of G.ushots) { b.t += dt; b.x += b.vx * dt; b.y += b.vy * dt; if (!s.dead && s.inv <= 0 && Math.hypot(b.x - s.x, b.y - s.y) < 18) { b.dead = true; G.crash(); } }
    G.ushots = G.ushots.filter(b => b.t < 1.6 && !b.dead);
    if (!G.rocks.length) { G.waveT -= dt; if (G.waveT <= 0) { G.nextWave(); G.waveT = 2; } }
  },
  split(r) {
    const G = AF; r.dead = true; G.add([0, 100, 50, 20][r.size]); FX.burst(r.x, r.y, r.hue, 8 + r.size * 6, 200 + r.size * 60); AU.fx('boom', r.size === 3 ? 0.8 : 0.2); FX.shake = r.size * 2;
    if (r.size > 1) for (let i = 0; i < 2; i++) { const n = G.rock(r.x, r.y, r.size - 1, 1 + G.wave * 0.06); n.hue = r.hue; G.rocks.push(n); }
  },
  crash() { const G = AF, s = G.ship; if (s.dead) return; s.dead = 0.001; G.lives--; AU.fx('die'); FX.shake = 20; FX.burst(s.x, s.y, C.cyan, 60, 450, 1.2); },
  add(n) { const G = AF; G.score += n; if (G.score >= G.nextLife) { G.nextLife += 10000; G.lives++; AU.fx('life'); FX.float('+1 LEBEN', W / 2, 260, C.lime, 56); } },
  drawShip(x0, y0, a, sc, thrust) {
    X.save(); X.translate(x0, y0); X.rotate(a); X.scale(sc, sc);
    if (thrust) { X.globalCompositeOperation = 'lighter'; glow('#fb923c', -26, 0, 30 + Math.random() * 12, 0.9); X.globalCompositeOperation = 'source-over'; }
    X.beginPath(); X.moveTo(28, 0); X.lineTo(-18, -17); X.lineTo(-10, 0); X.lineTo(-18, 17); X.closePath();
    X.strokeStyle = C.cyan; X.lineWidth = 3; X.shadowColor = C.cyan; X.shadowBlur = 14; X.stroke(); X.shadowBlur = 0; X.fillStyle = 'rgba(34,211,238,.15)'; X.fill();
    X.restore();
  },
  draw() {
    const G = AF;
    X.fillStyle = '#02020a'; X.fillRect(0, 0, W, H);
    X.globalCompositeOperation = 'lighter'; glow('#4c1d95', 500, 700, 600, 0.25); glow('#0e7490', 1500, 300, 500, 0.2); X.globalCompositeOperation = 'source-over';
    for (const st of G.stars) { X.fillStyle = 'rgba(255,255,255,' + (0.2 + 0.6 * st.s * (0.6 + 0.4 * Math.sin(APP.t * 2 + st.x))) + ')'; X.fillRect(st.x, st.y, 1.5 + st.s, 1.5 + st.s); }
    // Felsbrocken als Neonvektoren
    X.lineWidth = 3; X.lineJoin = 'round';
    for (const r of G.rocks) { X.save(); X.translate(r.x, r.y); X.rotate(r.rot); X.beginPath(); r.pts.forEach((k, i) => { const a = i / r.pts.length * 6.283; X.lineTo(Math.cos(a) * r.r * k, Math.sin(a) * r.r * k); }); X.closePath(); X.fillStyle = 'rgba(15,10,40,.75)'; X.fill(); X.strokeStyle = r.hue; X.shadowColor = r.hue; X.shadowBlur = 12; X.stroke(); X.shadowBlur = 0; X.restore(); }
    if (G.ufo) { const u = G.ufo, k = u.small ? 0.6 : 1; X.save(); X.translate(u.x, u.y); X.scale(k, k); X.strokeStyle = C.pink; X.shadowColor = C.pink; X.shadowBlur = 16; X.lineWidth = 3; X.beginPath(); X.ellipse(0, 0, 44, 14, 0, 0, 7); X.stroke(); X.beginPath(); X.arc(0, -8, 18, Math.PI, 0); X.stroke(); X.shadowBlur = 0; for (let i = -2; i <= 2; i++) { X.fillStyle = Math.sin(APP.t * 10 + i) > 0 ? '#fde047' : C.pink; X.beginPath(); X.arc(i * 16, 2, 3, 0, 7); X.fill(); } X.restore(); }
    X.globalCompositeOperation = 'lighter'; for (const b of G.shots) glow(C.cyan, b.x, b.y, 14, 1); for (const b of G.ushots) glow(C.pink, b.x, b.y, 16, 1); X.globalCompositeOperation = 'source-over';
    X.fillStyle = '#fff'; for (const b of G.shots.concat(G.ushots)) { X.beginPath(); X.arc(b.x, b.y, 3.5, 0, 7); X.fill(); }
    const s = G.ship; if (!s.dead && (s.inv <= 0 || Math.sin(APP.t * 25) > 0)) G.drawShip(s.x, s.y, s.a, 1, s.thrust);
    FX.draw();
    gameTitle('ASTEROIDENFELD', C.violet, 40, 70); txt(fmt(G.score), 40, 130, { s: 48, w: 900, c: C.gold }); txt('WELLE ' + G.wave + ' · REKORD ' + fmt(Math.max(G.score, BEST.get('asteroiden'))), 40, 170, { s: 22, w: 700, c: C.mute });
    for (let i = 0; i < G.lives; i++) G.drawShip(W - 60 - i * 50, 70, -Math.PI / 2, 0.8, false);
    txt('◀ ▶ drehen · ▲ Schub · OK halten = feuern · ▼ Hyperraum', W / 2, H - 20, { s: 22, w: 500, a: 'center', c: 'rgba(233,213,255,.45)' });
    pauseDraw(G); drawScan();
  },
};
