// midnox Arcade – NEON-RENNEN: Pseudo-3D-Rennen in den Sonnenuntergang
'use strict';
const RN = {
  SEG: 200, RW: 2000, CAMH: 1000, DRAW: 180, LANES: 3,
  enter() {
    const G = RN; G.depth = 1 / Math.tan((100 / 2) * Math.PI / 180);
    G.build(); G.pos = 0; G.x = 0; G.speed = 0; G.max = G.SEG / (1 / 60) * 1.0; G.time = 45; G.lastSi = 0; G.dist = 0; G.score = 0; G.cp = 1; G.over = false; G.overT = 0; G.paused = false; G.psel = 0; G.bump = 0; G.skyOff = 0; G.ready = 2.5;
    AU.play('space');
  },
  build() {
    const G = RN, rnd = RNG(4242); G.segs = [];
    const add = (n, curve, hill) => { const y0 = G.segs.length ? G.segs[G.segs.length - 1].p2.y : 0; for (let i = 0; i < n; i++) { const t = i / n, ease = curve * (t < 0.2 ? t / 0.2 : t > 0.8 ? (1 - t) / 0.2 : 1), y = y0 + hill * (1 - Math.cos(t * Math.PI)) / 2; const k = G.segs.length; G.segs.push({ i: k, p1: { z: k * G.SEG, y: k ? G.segs[k - 1].p2.y : 0 }, p2: { z: (k + 1) * G.SEG, y }, curve: ease, cars: [] }); } };
    add(60, 0, 0);
    for (let s = 0; s < 70; s++) { const r = rnd(); add(40 + Math.floor(rnd() * 60), r < 0.3 ? 0 : (rnd() - 0.5) * 9, (rnd() - 0.5) * 3000 * (rnd() < 0.5 ? 1 : 0)); }
    add(60, 0, -G.segs[G.segs.length - 1].p2.y);
    G.len = G.segs.length * G.SEG;
    for (const sg of G.segs) sg.cp = sg.i > 0 && sg.i % 1400 === 0;
    G.cars = []; for (let i = 0; i < 60; i++) { const z = (200 + Math.floor(rnd() * (G.segs.length - 220))) * G.SEG; G.cars.push({ z, off: (Math.floor(rnd() * 3) - 1) * 0.6, speed: G.SEG * 60 * (0.25 + rnd() * 0.3), col: ['#f43f5e', '#22d3ee', '#a3e635', '#fbbf24', '#a855f7'][Math.floor(rnd() * 5)] }); }
  },
  seg(z) { const G = RN; return G.segs[Math.floor(((z % G.len) + G.len) % G.len / G.SEG)]; },
  key(k) { pauseKey(RN, k); },
  pause(on) { if (!RN.over) RN.paused = on; },
  update(dt) {
    const G = RN; if (G.paused) return;
    if (G.over) { G.overT += dt; if (G.overT > 2) APP.go(OVER, { game: 'rennen', id: 'rennen', score: G.score, info: Math.floor(G.dist / 1000 * 10) / 10 + ' km gefahren · ' + (G.cp - 1) + ' Checkpoints' }); return; }
    if (G.ready > 0) { G.ready -= dt; if (Math.floor(G.ready) !== Math.floor(G.ready + dt) && G.ready > 0) AU.fx('tick'); return; }
    const maxS = G.SEG * 60, pct = G.speed / maxS, sg = G.seg(G.pos + G.CAMH * G.depth);
    const steer = (HELD.right ? 1 : 0) - (HELD.left ? 1 : 0);
    G.x += steer * dt * 2.4 * Math.max(0.3, pct); G.x -= dt * 2 * pct * pct * sg.curve * 0.32;
    const brake = HELD.down, accel = !brake;
    G.speed += (accel ? maxS * 0.22 : -maxS * 0.8) * dt;
    if (Math.abs(G.x) > 1) G.speed -= maxS * 0.5 * dt * (G.speed > maxS * 0.3 ? 1 : 0);
    G.speed = clamp(G.speed - maxS * 0.02 * dt, 0, maxS); G.x = clamp(G.x, -2.2, 2.2);
    G.pos = (G.pos + G.speed * dt) % G.len; G.dist += G.speed * dt / 40; G.score = Math.floor(G.dist / 5);
    G.skyOff += sg.curve * pct * dt * 0.02;
    G.bump = Math.max(0, G.bump - dt);
    // Verkehr
    for (const c of G.cars) {
      c.z = (c.z + c.speed * dt) % G.len;
      const dz = ((c.z - (G.pos + G.CAMH * G.depth)) % G.len + G.len) % G.len;
      if (dz < G.SEG * 1.2 && Math.abs(c.off - G.x) < 0.45 && G.speed > c.speed) { G.speed = c.speed * 0.6; G.bump = 0.5; FX.shake = 16; AU.fx('crash'); }
    }
    // Checkpoints und Zeit
    const si = Math.floor(G.pos / G.SEG);
    if (Math.floor(si / 1400) !== Math.floor(G.lastSi / 1400)) { G.cp++; G.time += 30; AU.fx('level'); FX.float('CHECKPOINT +30 s', W / 2, 360, C.lime, 60); }
    G.lastSi = si;
    G.time -= dt; if (G.time <= 0) { G.time = 0; G.over = true; G.overT = 0; AU.fx('over'); }
    AU.mood = pct > 0.8 ? 1 : 0;
  },
  proj(p, cx, cy, cz, hz) { const G = RN, z = p.z - cz, sc = G.depth / Math.max(1e-3, z); return { x: W / 2 + sc * (p.wx - cx) * W / 2, y: hz - sc * (p.y - cy) * H / 2, w: sc * G.RW * W / 2, sc }; },
  quad(c, x1, y1, w1, x2, y2, w2) { X.fillStyle = c; X.beginPath(); X.moveTo(x1 - w1, y1); X.lineTo(x2 - w2, y2); X.lineTo(x2 + w2, y2); X.lineTo(x1 + w1, y1); X.closePath(); X.fill(); },
  draw() {
    const G = RN, hz = H * 0.5;
    // Himmel, Sonne, Berge (verschieben sich in Kurven)
    const sky = X.createLinearGradient(0, 0, 0, hz); sky.addColorStop(0, '#05060f'); sky.addColorStop(1, '#5b1366'); X.fillStyle = sky; X.fillRect(0, 0, W, hz + 2);
    const sx = W / 2 - G.skyOff * 600 % W; X.save(); const sg = X.createLinearGradient(0, hz - 260, 0, hz); sg.addColorStop(0, '#fde047'); sg.addColorStop(1, '#db2777'); X.fillStyle = sg; X.shadowColor = '#f472b6'; X.shadowBlur = 60; X.beginPath(); X.arc(W / 2, hz - 40, 220, Math.PI, 0); X.fill(); X.restore();
    X.fillStyle = '#5b1366'; for (let i = 0; i < 6; i++) X.fillRect(W / 2 - 230, hz - 140 + i * 22, 460, 3 + i * 2);
    X.fillStyle = '#2b0a4d'; X.beginPath(); X.moveTo(0, hz); for (let x = 0; x <= W + 80; x += 80) { const wx = x + (G.skyOff * 400 % 160); X.lineTo(x, hz - 60 - Math.abs(Math.sin(wx * 0.004) * 120) - Math.abs(Math.sin(wx * 0.011)) * 40); } X.lineTo(W, hz); X.fill();
    X.fillStyle = '#0a0418'; X.fillRect(0, hz, W, H - hz);
    // Straße von hinten nach vorne zeichnen
    const base = G.seg(G.pos), bp = (G.pos % G.SEG) / G.SEG, camY = G.CAMH + lerp(base.p1.y, base.p2.y, bp);
    let x = 0, dx = -base.curve * bp, maxY = H; const list = [];
    for (let n = 0; n < G.DRAW; n++) {
      const s = G.segs[(base.i + n) % G.segs.length], loop = s.i < base.i ? G.len : 0;
      const p1 = G.proj({ z: s.p1.z + loop, y: s.p1.y, wx: G.x * G.RW - x }, 0, camY, G.pos, hz), p2 = G.proj({ z: s.p2.z + loop, y: s.p2.y, wx: G.x * G.RW - x - dx }, 0, camY, G.pos, hz);
      p1.x = W - p1.x; p2.x = W - p2.x;
      x += dx; dx += s.curve;
      list.push({ s, p1, p2, clip: maxY });
      if (p2.y >= maxY || p1.y <= p2.y) continue;
      const alt = Math.floor(s.i / 3) % 2;
      X.fillStyle = alt ? '#12062a' : '#170833'; X.fillRect(0, p2.y, W, p1.y - p2.y);
      if (alt) { X.fillStyle = 'rgba(217,70,239,.35)'; X.fillRect(0, p2.y, W, Math.max(1, (p1.y - p2.y) * 0.12)); }
      G.quad(alt ? '#f472b6' : '#e0f2fe', p1.x, p1.y, p1.w * 1.12, p2.x, p2.y, p2.w * 1.12);
      G.quad(s.cp ? '#3f6212' : alt ? '#1e1b3a' : '#1a1733', p1.x, p1.y, p1.w, p2.x, p2.y, p2.w);
      if (alt) for (const l of [-1 / 3, 1 / 3]) G.quad('#22d3ee', p1.x + p1.w * l * 2, p1.y, p1.w * 0.02, p2.x + p2.w * l * 2, p2.y, p2.w * 0.02);
      maxY = p2.y;
    }
    // Autos (hinten zuerst)
    for (let n = list.length - 1; n > 0; n--) {
      const L = list[n];
      for (const c of G.cars) { const dz = ((c.z - L.s.p1.z) % G.len + G.len) % G.len; if (dz >= G.SEG) continue; const t = dz / G.SEG, sc = lerp(L.p1.sc, L.p2.sc, t), cx = lerp(L.p1.x, L.p2.x, t) + sc * c.off * G.RW * W / 2, cy = lerp(L.p1.y, L.p2.y, t); if (cy > L.clip + 5) continue; G.car(cx, cy, sc * 900 * W / 2 / 1000, c.col); }
    }
    // eigenes Auto
    const bounce = G.bump > 0 ? Math.sin(APP.t * 60) * 6 : Math.sin(APP.t * 30) * (G.speed > 0 ? 1.5 : 0);
    const steer = (HELD.right ? 1 : 0) - (HELD.left ? 1 : 0);
    G.car(W / 2, H - 60 + bounce, 420, '#ec4899', steer, true);
    FX.draw();
    // Anzeigen
    const kmh = Math.round(G.speed / (G.SEG * 60) * 280);
    txt('NEON-RENNEN', 40, 70, { s: 42, w: 900, c: '#fff', glow: C.pink });
    txt(fmt(G.score), 40, 128, { s: 48, w: 900, c: C.gold }); txt('REKORD ' + fmt(Math.max(G.score, BEST.get('rennen'))), 40, 166, { s: 22, w: 700, c: C.mute });
    txt(Math.ceil(G.time) + ' s', W / 2, 90, { s: 80, w: 900, a: 'center', c: G.time < 10 ? C.pink : '#fff', glow: G.time < 10 ? C.pink : C.cyan });
    txt(kmh + ' km/h', W - 40, 90, { s: 54, w: 900, a: 'right', c: C.cyan }); txt('CHECKPOINT ' + G.cp, W - 40, 130, { s: 22, w: 800, a: 'right', c: C.mute });
    if (G.ready > 0) txt(G.ready > 1.5 ? String(Math.ceil(G.ready - 0.5)) : 'LOS!', W / 2, 420, { s: 140, w: 900, a: 'center', c: '#fff', glow: C.pink, gb: 40 });
    txt('◀ ▶ lenken · ▼ bremsen · Gas gibt das Auto selbst', W / 2, H - 14, { s: 20, w: 500, a: 'center', c: 'rgba(233,213,255,.5)' });
    pauseDraw(G); drawScan();
  },
  car(x0, y0, w, col, steer, me) {
    const h = w * 0.42; X.save(); X.translate(x0, y0); if (me && steer) X.rotate(steer * 0.04);
    X.globalCompositeOperation = 'lighter'; glow(col, 0, -h * 0.3, w * 0.7, 0.35); X.globalCompositeOperation = 'source-over';
    X.fillStyle = 'rgba(0,0,0,.45)'; X.beginPath(); X.ellipse(0, 0, w * 0.55, h * 0.12, 0, 0, 7); X.fill();
    rr(X, -w / 2, -h * 0.62, w, h * 0.55, h * 0.12); const g = X.createLinearGradient(0, -h * 0.62, 0, 0); g.addColorStop(0, col); g.addColorStop(1, mixHex(col, '#0b0520', 0.6)); X.fillStyle = g; X.fill();
    X.beginPath(); X.moveTo(-w * 0.32, -h * 0.62); X.lineTo(-w * 0.22, -h); X.lineTo(w * 0.22, -h); X.lineTo(w * 0.32, -h * 0.62); X.closePath(); X.fillStyle = 'rgba(15,23,42,.9)'; X.fill(); X.strokeStyle = col; X.lineWidth = Math.max(1, w * 0.01); X.stroke();
    X.fillStyle = '#ef4444'; rr(X, -w * 0.46, -h * 0.5, w * 0.22, h * 0.1, 4); X.fill(); rr(X, w * 0.24, -h * 0.5, w * 0.22, h * 0.1, 4); X.fill();
    X.globalCompositeOperation = 'lighter'; glow('#ef4444', -w * 0.35, -h * 0.45, w * 0.14, 0.8); glow('#ef4444', w * 0.35, -h * 0.45, w * 0.14, 0.8); X.globalCompositeOperation = 'source-over';
    X.fillStyle = '#0b0520'; rr(X, -w * 0.48, -h * 0.12, w * 0.18, h * 0.16, 4); X.fill(); rr(X, w * 0.3, -h * 0.12, w * 0.18, h * 0.16, 4); X.fill();
    X.restore();
  },
};
