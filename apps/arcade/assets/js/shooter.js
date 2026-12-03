// midnox Arcade – STERNENFEUER: Gegnerwellen, Waffen-Upgrades, Endgegner
'use strict';
const SF = {
  enter() {
    const G = SF; G.score = 0; G.lives = 3; G.wave = 0; G.weapon = 1; G.bombs = 2; G.shield = 0; G.paused = false; G.psel = 0; G.over = false; G.overT = 0;
    G.ship = { x: W / 2, y: 940, inv: 2 }; G.shots = []; G.eshots = []; G.en = []; G.items = []; G.queue = []; G.fire = 0; G.boss = null; G.waveT = 1.5; G.extra = false;
    G.stars = []; for (let i = 0; i < 160; i++) G.stars.push({ x: Math.random() * W, y: Math.random() * H, z: 0.2 + Math.random() * 0.8 });
    AU.play('space');
  },
  nextWave() {
    const G = SF; G.wave++; G.queue = []; FX.float('WELLE ' + G.wave, W / 2, 420, C.cyan, 70); AU.fx('level');
    if (G.wave % 5 === 0) { const hp = 70 + G.wave * 12; G.boss = { x: W / 2, y: -160, w: 360, h: 150, hp, max: hp, t: 0, shot: 1.5, ph: 0, hit: 0 }; FX.float('ENDGEGNER!', W / 2, 500, C.pink, 64); return; }
    const n = 8 + G.wave * 2, rnd = RNG(G.wave * 313 + 9);
    for (let i = 0; i < n; i++) {
      const r = rnd(), type = G.wave >= 3 && r < 0.12 + G.wave * 0.01 ? 'tank' : G.wave >= 2 && r < 0.45 ? 'dart' : 'drone';
      const grp = Math.floor(i / 5), side = grp % 2 ? -1 : 1;
      G.queue.push({ at: i * 0.38 + grp * 0.8, type, side, lane: (i % 5), pat: Math.floor(rnd() * 3) });
    }
    G.qT = 0;
  },
  spawn(q) {
    const G = SF, hp = { drone: 1, dart: 1, tank: 5 }[q.type] + Math.floor(G.wave / 6);
    G.en.push({ type: q.type, x: q.side > 0 ? 260 + q.lane * 120 : W - 260 - q.lane * 120, y: -60, t: 0, hp, max: hp, side: q.side, pat: q.pat, shot: 1 + Math.random() * 2.5, hit: 0, bx: 0 });
  },
  key(k) {
    const G = SF; if (pauseKey(G, k)) return; if (G.over) return;
    if (k === 'ok' && G.bombs > 0) { G.bombs--; AU.fx('boom', 1); FX.flash = 0.8; FX.flashC = '#ffffff'; FX.shake = 20; G.eshots = []; for (const e of G.en) G.damage(e, 6); if (G.boss) G.hitBoss(25); }
  },
  pause(on) { if (!SF.over) SF.paused = on; },
  update(dt) {
    const G = SF; if (G.paused) return;
    for (const s of G.stars) { s.y += (60 + 340 * s.z) * dt; if (s.y > H) { s.y = -5; s.x = Math.random() * W; } }
    if (G.over) { G.overT += dt; if (G.overT > 1.8) APP.go(OVER, { game: 'sternenfeuer', id: 'sternenfeuer', score: G.score, info: 'Welle ' + G.wave + ' erreicht' }); return; }
    // Schiff
    const sh = G.ship, sp = 900;
    sh.x = clamp(sh.x + ((HELD.right ? 1 : 0) - (HELD.left ? 1 : 0)) * sp * dt, 80, W - 80);
    sh.y = clamp(sh.y + ((HELD.down ? 1 : 0) - (HELD.up ? 1 : 0)) * sp * 0.8 * dt, 560, 1010);
    sh.inv = Math.max(0, sh.inv - dt); G.shield = Math.max(0, G.shield - dt);
    // Dauerfeuer
    G.fire -= dt; if (G.fire <= 0) { G.fire = 0.11; const lv = G.weapon, spr = lv >= 4 ? [-0.3, -0.15, 0, 0.15, 0.3] : lv === 3 ? [-0.18, 0, 0.18] : lv === 2 ? [-0.03, 0.03] : [0]; spr.forEach((a, i) => G.shots.push({ x: sh.x + (lv === 2 ? (i ? 14 : -14) : 0), y: sh.y - 40, vx: Math.sin(a) * 1400, vy: -Math.cos(a) * 1400 })); if (Math.random() < 0.5) AU.fx('shot'); }
    for (const s of G.shots) { s.x += s.vx * dt; s.y += s.vy * dt; }
    G.shots = G.shots.filter(s => s.y > -30 && s.x > -30 && s.x < W + 30 && !s.dead);
    // Wellen
    if (!G.en.length && !G.queue.length && !G.boss) { G.waveT -= dt; if (G.waveT <= 0) { G.nextWave(); G.waveT = 2.2; } }
    if (G.queue.length) { G.qT += dt; while (G.queue.length && G.queue[0].at <= G.qT) G.spawn(G.queue.shift()); }
    // Gegner
    for (const e of G.en) {
      e.t += dt; e.hit = Math.max(0, e.hit - dt);
      if (e.type === 'drone') { const ty = 140 + (e.pat * 90) + Math.min(1, e.t / 2) * 120; e.y = e.t < 2 ? lerp(-60, ty, e.t / 2) : ty + Math.sin(e.t * 1.6) * 30 + (e.t - 2) * 26; e.x += Math.sin(e.t * 2 + e.pat) * 220 * dt * e.side; }
      else if (e.type === 'dart') { if (e.t < 1.2) { e.y += 260 * dt; } else { if (!e.dive) { e.dive = true; const a = Math.atan2(sh.y - e.y, sh.x - e.x); e.vx = Math.cos(a) * 640; e.vy = Math.sin(a) * 640; } e.x += e.vx * dt; e.y += e.vy * dt; } }
      else { e.y = Math.min(e.y + 90 * dt, 260 + e.pat * 60); e.x += Math.sin(e.t * 0.8) * 120 * dt * e.side; }
      e.shot -= dt; if (e.shot <= 0 && e.y > 0 && e.y < 800) { e.shot = (e.type === 'tank' ? 1.6 : 2.6) * Math.max(0.5, 1 - G.wave * 0.03) + Math.random(); G.enemyFire(e); }
    }
    G.en = G.en.filter(e => e.hp > 0 && e.y < H + 80 && e.x > -100 && e.x < W + 100);
    // Endgegner
    if (G.boss) { const B = G.boss; B.t += dt; B.hit = Math.max(0, B.hit - dt); B.y = Math.min(200, B.y + 120 * dt); B.x = W / 2 + Math.sin(B.t * 0.6) * 560; B.shot -= dt;
      if (B.shot <= 0 && B.y >= 200) { B.ph++; if (B.ph % 3 === 0) { B.shot = 1.6; for (let i = 0; i < 16; i++) { const a = i / 16 * 6.283 + B.t; G.eshots.push({ x: B.x, y: B.y + 40, vx: Math.cos(a) * 300, vy: Math.sin(a) * 300 }); } } else { B.shot = 0.5; for (const o of [-0.25, 0, 0.25]) { const a = Math.atan2(sh.y - B.y, sh.x - B.x) + o; G.eshots.push({ x: B.x, y: B.y + 60, vx: Math.cos(a) * 480, vy: Math.sin(a) * 480 }); } } AU.fx('shot'); } }
    // Treffer der eigenen Schüsse
    for (const s of G.shots) { for (const e of G.en) if (Math.abs(s.x - e.x) < (e.type === 'tank' ? 50 : 34) && Math.abs(s.y - e.y) < 34) { s.dead = true; G.damage(e, 1); break; } const B = G.boss; if (B && !s.dead && Math.abs(s.x - B.x) < B.w / 2 && Math.abs(s.y - B.y) < B.h / 2) { s.dead = true; G.hitBoss(1); } }
    // gegnerische Schüsse und Rammen
    for (const s of G.eshots) { s.x += s.vx * dt; s.y += s.vy * dt; if (Math.hypot(s.x - sh.x, s.y - sh.y) < 22) { s.dead = true; G.hurt(); } }
    G.eshots = G.eshots.filter(s => !s.dead && s.y < H + 20 && s.y > -40 && s.x > -40 && s.x < W + 40);
    for (const e of G.en) if (Math.hypot(e.x - sh.x, e.y - sh.y) < 48) { G.damage(e, 99); G.hurt(); }
    // Gegenstände
    for (const it of G.items) { it.y += 200 * dt; if (Math.hypot(it.x - sh.x, it.y - sh.y) < 60) { it.dead = true; AU.fx('item'); if (it.k === 'P') { G.weapon = Math.min(4, G.weapon + 1); FX.float('WAFFE STUFE ' + G.weapon, sh.x, sh.y - 80, C.cyan); } else if (it.k === 'S') { G.shield = 10; FX.float('SCHILD', sh.x, sh.y - 80, C.lime); } else { G.bombs = Math.min(5, G.bombs + 1); FX.float('+1 BOMBE', sh.x, sh.y - 80, C.orange); } } }
    G.items = G.items.filter(it => !it.dead && it.y < H + 40);
  },
  enemyFire(e) { const G = SF, sh = G.ship; if (e.type === 'tank') { for (const o of [-0.3, 0, 0.3]) G.eshots.push({ x: e.x, y: e.y + 30, vx: Math.sin(o) * 330, vy: Math.cos(o) * 330 }); } else { const a = Math.atan2(sh.y - e.y, sh.x - e.x); G.eshots.push({ x: e.x, y: e.y + 20, vx: Math.cos(a) * 380, vy: Math.sin(a) * 380 }); } },
  damage(e, n) {
    const G = SF; e.hp -= n; e.hit = 0.1;
    if (e.hp <= 0) { const pts = { drone: 10, dart: 15, tank: 40 }[e.type]; G.add(pts); FX.burst(e.x, e.y, e.type === 'tank' ? C.orange : e.type === 'dart' ? C.pink : C.lime, 22, 380); AU.fx('boom', e.type === 'tank' ? 0.6 : 0); const r = Math.random(); if (r < 0.09) G.items.push({ x: e.x, y: e.y, k: 'P' }); else if (r < 0.13) G.items.push({ x: e.x, y: e.y, k: 'S' }); else if (r < 0.16) G.items.push({ x: e.x, y: e.y, k: 'B' }); }
  },
  hitBoss(n) {
    const G = SF, B = G.boss; B.hp -= n; B.hit = 0.06; if (Math.random() < 0.3) FX.burst(B.x + (Math.random() - 0.5) * B.w, B.y + B.h / 2, C.pink, 3, 200);
    if (B.hp <= 0) { G.add(1500); for (let i = 0; i < 6; i++) setTimeout(() => { if (APP.scene === SF) { FX.burst(B.x + (Math.random() - 0.5) * 300, B.y + (Math.random() - 0.5) * 100, i % 2 ? C.pink : C.gold, 40, 500, 1); AU.fx('boom', 1); } }, i * 120); FX.shake = 30; FX.float('ENDGEGNER BESIEGT! +1500', W / 2, 400, C.gold, 56); G.boss = null; G.eshots = []; G.items.push({ x: B.x, y: B.y, k: 'P' }, { x: B.x + 80, y: B.y, k: 'B' }); }
  },
  hurt() {
    const G = SF, sh = G.ship; if (sh.inv > 0) return;
    if (G.shield > 0) { G.shield = 0; sh.inv = 1; AU.fx('metal'); FX.burst(sh.x, sh.y, C.lime, 24, 300); return; }
    G.lives--; G.weapon = Math.max(1, G.weapon - 1); sh.inv = 2.5; AU.fx('die'); FX.shake = 18; FX.burst(sh.x, sh.y, C.cyan, 50, 500, 1); G.eshots = [];
    if (G.lives <= 0) { G.over = true; G.overT = 0; }
  },
  add(n) { const G = SF; G.score += n; if (!G.extra && G.score >= 8000) { G.extra = true; G.lives++; AU.fx('life'); FX.float('+1 LEBEN', W / 2, 300, C.lime, 56); } },
  drawShip(x0, y0, a) {
    X.save(); X.translate(x0, y0); X.globalAlpha = a;
    X.globalCompositeOperation = 'lighter'; glow('#f97316', 0, 44, 30 + Math.random() * 10, 0.8); glow(C.cyan, 0, 0, 70, 0.3); X.globalCompositeOperation = 'source-over';
    X.beginPath(); X.moveTo(0, -42); X.lineTo(14, -10); X.lineTo(40, 22); X.lineTo(40, 34); X.lineTo(12, 26); X.lineTo(0, 36); X.lineTo(-12, 26); X.lineTo(-40, 34); X.lineTo(-40, 22); X.lineTo(-14, -10); X.closePath();
    const g = X.createLinearGradient(0, -42, 0, 36); g.addColorStop(0, '#e0f2fe'); g.addColorStop(1, '#7c3aed'); X.fillStyle = g; X.fill(); X.strokeStyle = C.cyan; X.lineWidth = 2.5; X.stroke();
    X.fillStyle = '#0b0520'; X.beginPath(); X.ellipse(0, -8, 6, 12, 0, 0, 7); X.fill(); X.fillStyle = C.cyan; X.beginPath(); X.ellipse(0, -10, 3, 6, 0, 0, 7); X.fill();
    X.restore(); X.globalAlpha = 1;
  },
  drawEnemy(e) {
    X.save(); X.translate(e.x, e.y); const hit = e.hit > 0;
    if (e.type === 'drone') { X.globalCompositeOperation = 'lighter'; glow(C.lime, 0, 0, 40, 0.4); X.globalCompositeOperation = 'source-over'; X.rotate(e.t * 2); X.beginPath(); for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; X.lineTo(Math.cos(a) * 24, Math.sin(a) * 24); } X.closePath(); X.fillStyle = hit ? '#fff' : '#14532d'; X.fill(); X.strokeStyle = C.lime; X.lineWidth = 3; X.stroke(); X.fillStyle = C.lime; X.beginPath(); X.arc(0, 0, 7, 0, 7); X.fill(); }
    else if (e.type === 'dart') { X.globalCompositeOperation = 'lighter'; glow(C.pink, 0, 0, 40, 0.45); X.globalCompositeOperation = 'source-over'; if (e.dive) X.rotate(Math.atan2(e.vy, e.vx) - Math.PI / 2); X.beginPath(); X.moveTo(0, 30); X.lineTo(22, -22); X.lineTo(0, -10); X.lineTo(-22, -22); X.closePath(); X.fillStyle = hit ? '#fff' : '#500724'; X.fill(); X.strokeStyle = C.pink; X.lineWidth = 3; X.stroke(); }
    else { X.globalCompositeOperation = 'lighter'; glow(C.orange, 0, 0, 70, 0.4); X.globalCompositeOperation = 'source-over'; rr(X, -46, -30, 92, 60, 14); X.fillStyle = hit ? '#fff' : '#431407'; X.fill(); X.strokeStyle = C.orange; X.lineWidth = 3; X.stroke(); X.fillStyle = C.orange; for (const o of [-24, 0, 24]) X.fillRect(o - 4, 24, 8, 14); rr(X, -40, -42, 80 * e.hp / e.max, 6, 3); X.fill(); }
    X.restore();
  },
  draw() {
    const G = SF;
    X.fillStyle = '#03030c'; X.fillRect(0, 0, W, H);
    X.globalCompositeOperation = 'lighter'; glow('#7c3aed', 400, 300 + Math.sin(APP.t * 0.1) * 40, 500, 0.25); glow('#0e7490', 1500, 700, 600, 0.2); glow('#be185d', 1100, 150, 360, 0.15); X.globalCompositeOperation = 'source-over';
    // Planet
    const pg = X.createRadialGradient(1640, 260, 20, 1700, 300, 180); pg.addColorStop(0, '#f0abfc'); pg.addColorStop(0.6, '#7e22ce'); pg.addColorStop(1, '#1e0b3d'); X.fillStyle = pg; X.beginPath(); X.arc(1700, 300, 150, 0, 7); X.fill(); X.strokeStyle = 'rgba(244,114,182,.5)'; X.lineWidth = 6; X.beginPath(); X.ellipse(1700, 300, 240, 40, -0.3, 0, 7); X.stroke();
    for (const s of G.stars) { X.fillStyle = 'rgba(255,255,255,' + (0.3 + s.z * 0.7) + ')'; X.fillRect(s.x, s.y, 1 + s.z * 2, 2 + s.z * 10); }
    // Gegenstände
    for (const it of G.items) { const col = it.k === 'P' ? C.cyan : it.k === 'S' ? C.lime : C.orange; glow(col, it.x, it.y, 46, 0.7); X.fillStyle = '#0b0520'; X.beginPath(); X.arc(it.x, it.y, 20, 0, 7); X.fill(); X.strokeStyle = col; X.lineWidth = 3; X.stroke(); txt(it.k, it.x, it.y + 9, { s: 24, w: 900, a: 'center', c: col }); }
    for (const e of G.en) G.drawEnemy(e);
    if (G.boss) { const B = G.boss; X.globalCompositeOperation = 'lighter'; glow(C.pink, B.x, B.y, 300, 0.35); X.globalCompositeOperation = 'source-over'; X.save(); X.translate(B.x, B.y); X.beginPath(); X.moveTo(-180, -20); X.lineTo(-120, -70); X.lineTo(120, -70); X.lineTo(180, -20); X.lineTo(120, 70); X.lineTo(40, 50); X.lineTo(0, 80); X.lineTo(-40, 50); X.lineTo(-120, 70); X.closePath(); const g = X.createLinearGradient(0, -70, 0, 80); g.addColorStop(0, B.hit > 0 ? '#fff' : '#9d174d'); g.addColorStop(1, '#1e0b3d'); X.fillStyle = g; X.fill(); X.strokeStyle = '#f9a8d4'; X.lineWidth = 4; X.stroke(); for (const o of [-90, 0, 90]) { X.fillStyle = Math.sin(APP.t * 8 + o) > 0 ? '#fde047' : '#f43f5e'; X.beginPath(); X.arc(o, 0, 16, 0, 7); X.fill(); } X.restore(); rr(X, W / 2 - 400, 60, 800, 16, 8); X.fillStyle = '#1e1b4b'; X.fill(); rr(X, W / 2 - 400, 60, 800 * Math.max(0, B.hp) / B.max, 16, 8); X.fillStyle = C.pink; X.fill(); txt('MUTTERSCHIFF', W / 2, 50, { s: 24, w: 900, a: 'center', c: '#fbcfe8' }); }
    X.globalCompositeOperation = 'lighter';
    for (const s of G.shots) { glow(C.cyan, s.x, s.y, 16, 0.9); }
    for (const s of G.eshots) glow(C.pink, s.x, s.y, 22, 1);
    X.globalCompositeOperation = 'source-over';
    X.fillStyle = '#e0f2fe'; for (const s of G.shots) X.fillRect(s.x - 2, s.y - 12, 4, 20);
    X.fillStyle = '#fff'; for (const s of G.eshots) { X.beginPath(); X.arc(s.x, s.y, 6, 0, 7); X.fill(); }
    const sh = G.ship; if (!G.over && (sh.inv <= 0 || Math.sin(APP.t * 30) > 0)) G.drawShip(sh.x, sh.y, 1);
    if (G.shield > 0) { X.strokeStyle = C.lime; X.lineWidth = 3; X.globalAlpha = 0.6 + Math.sin(APP.t * 10) * 0.3; X.beginPath(); X.arc(sh.x, sh.y, 58, 0, 7); X.stroke(); X.globalAlpha = 1; }
    FX.draw();
    gameTitle('STERNENFEUER', C.cyan, 40, 70); txt(fmt(G.score), 40, 130, { s: 48, w: 900, c: C.gold }); txt('WELLE ' + G.wave + ' · REKORD ' + fmt(Math.max(G.score, BEST.get('sternenfeuer'))), 40, 170, { s: 22, w: 700, c: C.mute });
    for (let i = 0; i < G.lives; i++) { X.save(); X.scale(0.5, 0.5); G.drawShip((W - 60 - i * 60) * 2, 60 * 2, 1); X.restore(); }
    txt('💣 ' + G.bombs + '   ⚡ ' + G.weapon, W - 40, 140, { s: 30, w: 800, a: 'right', c: '#fff' });
    txt('◀▶▲▼ fliegen · schießt automatisch · OK Bombe', W / 2, H - 20, { s: 22, w: 500, a: 'center', c: 'rgba(233,213,255,.45)' });
    pauseDraw(G); drawScan();
  },
};
