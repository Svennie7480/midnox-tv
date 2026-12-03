// midnox Arcade – MAUERBRECHER: Kugel gegen Neonblöcke
'use strict';
const BR = {
  FX0: 360, FX1: 1560, FY0: 110, FY1: 1065, BW: 100, BH: 36,
  ROWC: ['#f43f5e', '#fb923c', '#facc15', '#a3e635', '#22d3ee', '#60a5fa', '#a855f7', '#ec4899'],
  enter() {
    const G = BR; G.score = 0; G.lives = 3; G.level = 1; G.paused = false; G.psel = 0; G.over = false; G.overT = 0;
    G.newLevel(); AU.play('brick');
  },
  newLevel() {
    const G = BR, lv = G.level, rnd = RNG(lv * 4211 + 3), pat = (lv - 1) % 6; G.bricks = [];
    const add = (c, r, hp) => G.bricks.push({ x: G.FX0 + c * G.BW, y: 190 + r * G.BH, w: G.BW, h: G.BH, hp, max: hp, col: hp < 0 ? '#94a3b8' : hp > 1 ? '#cbd5e1' : G.ROWC[r % 8], hit: 0 });
    const rows = Math.min(9, 5 + Math.floor(lv / 2)), metal = lv >= 3 ? Math.min(0.25, (lv - 2) * 0.04) : 0, gold = lv >= 6 ? 0.05 : 0;
    const hpOf = () => { const r = rnd(); return r < gold ? -1 : r < gold + metal ? 3 : 1; };
    for (let r = 0; r < rows; r++) for (let c = 0; c < 12; c++) {
      let on = true;
      if (pat === 1) on = Math.abs(c - 5.5) <= r * 0.75 + 0.5;
      else if (pat === 2) on = (c + r) % 2 === 0;
      else if (pat === 3) on = Math.abs(c - 5.5) + Math.abs(r - (rows - 1) / 2) * 1.3 <= 5;
      else if (pat === 4) on = c === 1 || c === 10 || (r < rows * 0.6 && (Math.abs(c - 1 - r) < 1 || Math.abs(c - 10 + r) < 1)); // M wie midnox
      else if (pat === 5) on = (r + Math.round(Math.sin(c * 0.9) * 1.5)) % 3 !== 0;
      if (on) add(c, r, hpOf());
    }
    G.boss = lv % 5 === 0 ? { x: W / 2 - 150, y: 170, w: 300, h: 80, hp: 12 + lv * 2, max: 12 + lv * 2, t: 0, shot: 2, hit: 0 } : null;
    if (G.boss) G.bricks = G.bricks.filter(b => b.y > 300);
    G.items = []; G.bolts = []; G.shots = []; G.pw = { wide: 0, laser: 0, slow: 0, small: 0 }; G.stun = 0;
    G.resetBall(); G.ready = 1.6;
  },
  resetBall() { const G = BR; G.pad = { x: W / 2, y: 1010, w: 190, v: 0 }; G.balls = [{ x: W / 2, y: 990, vx: 0, vy: 0, stuck: true, trail: [] }]; G.stuckT = 0; },
  ballSpeed() { return Math.min(1150, 640 + (BR.level - 1) * 28) * (BR.pw.slow > 0 ? 0.65 : 1); },
  padW() { return 190 * (BR.pw.wide > 0 ? 1.55 : 1) * (BR.pw.small > 0 ? 0.6 : 1); },
  launch() { const G = BR; for (const b of G.balls) if (b.stuck) { b.stuck = false; const a = -Math.PI / 2 + (Math.random() - 0.5) * 0.5, s = G.ballSpeed(); b.vx = Math.cos(a) * s; b.vy = Math.sin(a) * s; AU.fx('bounce', 12); } },
  key(k, rep) {
    const G = BR; if (pauseKey(G, k)) return; if (G.over || G.ready > 0) return;
    if (k === 'ok' || k === 'up') { if (G.balls.some(b => b.stuck)) G.launch(); else if (G.pw.laser > 0 && G.bolts.length < 6) { G.bolts.push({ x: G.pad.x - G.pad.w / 2 + 14, y: G.pad.y - 14 }, { x: G.pad.x + G.pad.w / 2 - 14, y: G.pad.y - 14 }); AU.fx('shot'); } }
  },
  pause(on) { if (!BR.over) BR.paused = on; },
  update(dt) {
    const G = BR; if (G.paused) return;
    if (G.over) { G.overT += dt; if (G.overT > 1.6) APP.go(OVER, { game: 'mauerbrecher', id: 'mauerbrecher', score: G.score, info: 'Level ' + G.level + ' erreicht' }); return; }
    if (G.ready > 0) { G.ready -= dt; }
    for (const k in G.pw) G.pw[k] = Math.max(0, G.pw[k] - dt);
    // Schläger (gehaltene Tasten)
    const p = G.pad; p.w = lerp(p.w, G.padW(), 0.2); G.stun = Math.max(0, G.stun - dt);
    const dir = G.stun > 0 ? 0 : (HELD.right ? 1 : 0) - (HELD.left ? 1 : 0);
    p.v = dir ? clamp(p.v + dir * 5200 * dt, -1250, 1250) : p.v * Math.pow(0.0005, dt);
    p.x = clamp(p.x + p.v * dt, G.FX0 + p.w / 2, G.FX1 - p.w / 2); if (p.x <= G.FX0 + p.w / 2 + 0.5 || p.x >= G.FX1 - p.w / 2 - 0.5) p.v = 0;
    // Kugeln
    for (const b of G.balls) {
      if (b.stuck) { b.x = p.x; b.y = p.y - 22; G.stuckT += dt; if (G.stuckT > 4 && G.ready <= 0) G.launch(); continue; }
      const sp = Math.hypot(b.vx, b.vy), steps = Math.ceil(sp * dt / 6);
      for (let i = 0; i < steps; i++) G.stepBall(b, dt / steps);
      b.trail.unshift({ x: b.x, y: b.y }); if (b.trail.length > 10) b.trail.pop();
    }
    const lost = G.balls.filter(b => b.y > H + 30); G.balls = G.balls.filter(b => b.y <= H + 30);
    if (lost.length && !G.balls.length) { G.lives--; AU.fx('die'); FX.shake = 14; if (G.lives <= 0) { G.over = true; G.overT = 0; return; } G.resetBall(); G.pw = { wide: 0, laser: 0, slow: 0, small: 0 }; G.items = []; }
    // Laser
    for (const s of G.bolts) { s.y -= 1500 * dt; for (const br of G.bricks) if (s.x > br.x && s.x < br.x + br.w && s.y > br.y && s.y < br.y + br.h) { s.dead = true; G.hitBrick(br); break; } if (G.boss && !s.dead && s.x > G.boss.x && s.x < G.boss.x + G.boss.w && s.y < G.boss.y + G.boss.h) { s.dead = true; G.hitBoss(); } }
    G.bolts = G.bolts.filter(s => !s.dead && s.y > G.FY0);
    // Gegenstände
    for (const it of G.items) { it.y += 230 * dt; if (it.y > p.y - 16 && it.y < p.y + 20 && Math.abs(it.x - p.x) < p.w / 2 + 20) { it.dead = true; G.catchItem(it); } }
    G.items = G.items.filter(it => !it.dead && it.y < H + 40);
    // Endgegner
    if (G.boss) { const B = G.boss; B.t += dt; B.x = W / 2 - B.w / 2 + Math.sin(B.t * (0.7 + G.level * 0.03)) * 400; B.hit = Math.max(0, B.hit - dt); B.shot -= dt; if (B.shot <= 0) { B.shot = Math.max(0.6, 1.6 - G.level * 0.05); G.shots.push({ x: B.x + B.w / 2, y: B.y + B.h, vx: (p.x - B.x - B.w / 2) * 0.6, vy: 420 }); AU.fx('shot'); } }
    for (const s of G.shots) { s.x += s.vx * dt; s.y += s.vy * dt; if (s.y > p.y - 12 && s.y < p.y + 14 && Math.abs(s.x - p.x) < p.w / 2) { s.dead = true; G.stun = 1; FX.burst(s.x, s.y, C.pink, 20, 300); AU.fx('crash'); } }
    G.shots = G.shots.filter(s => !s.dead && s.y < H);
    for (const br of G.bricks) br.hit = Math.max(0, br.hit - dt);
    if (!G.bricks.some(b => b.hp > 0) && !G.boss && G.ready <= 0) { G.score += 500; AU.fx('level'); FX.float('MAUER GEFALLEN! +500', W / 2, 560, C.gold, 60); G.level++; G.newLevel(); }
  },
  stepBall(b, dt) {
    const G = BR, r = 11; b.x += b.vx * dt; b.y += b.vy * dt;
    if (b.x < G.FX0 + r) { b.x = G.FX0 + r; b.vx = Math.abs(b.vx); AU.fx('bounce'); } if (b.x > G.FX1 - r) { b.x = G.FX1 - r; b.vx = -Math.abs(b.vx); AU.fx('bounce'); }
    if (b.y < G.FY0 + r) { b.y = G.FY0 + r; b.vy = Math.abs(b.vy); AU.fx('bounce'); }
    const p = G.pad;
    if (b.vy > 0 && b.y + r > p.y - 10 && b.y < p.y + 12 && Math.abs(b.x - p.x) < p.w / 2 + r) {
      const off = clamp((b.x - p.x) / (p.w / 2), -1, 1), a = -Math.PI / 2 + off * 1.05, s = Math.min(G.ballSpeed() * 1.25, Math.hypot(b.vx, b.vy) * 1.01 + 2);
      b.vx = Math.cos(a) * s + p.v * 0.08; b.vy = -Math.abs(Math.sin(a) * s); b.y = p.y - 10 - r; AU.fx('bounce', 7); FX.burst(b.x, b.y + r, C.cyan, 5, 150, 0.3);
    }
    for (const br of G.bricks) {
      if (br.hp === 0) continue;
      if (b.x + r < br.x || b.x - r > br.x + br.w || b.y + r < br.y || b.y - r > br.y + br.h) continue;
      const ox = Math.min(b.x + r - br.x, br.x + br.w - (b.x - r)), oy = Math.min(b.y + r - br.y, br.y + br.h - (b.y - r));
      if (ox < oy) { b.vx = b.x < br.x + br.w / 2 ? -Math.abs(b.vx) : Math.abs(b.vx); } else { b.vy = b.y < br.y + br.h / 2 ? -Math.abs(b.vy) : Math.abs(b.vy); }
      G.hitBrick(br); break;
    }
    const B = G.boss;
    if (B && b.x + r > B.x && b.x - r < B.x + B.w && b.y + r > B.y && b.y - r < B.y + B.h) { const ox = Math.min(b.x + r - B.x, B.x + B.w - (b.x - r)), oy = Math.min(b.y + r - B.y, B.y + B.h - (b.y - r)); if (ox < oy) b.vx = b.x < B.x + B.w / 2 ? -Math.abs(b.vx) : Math.abs(b.vx); else b.vy = b.y < B.y + B.h / 2 ? -Math.abs(b.vy) : Math.abs(b.vy); G.hitBoss(); }
    if (Math.abs(b.vy) < 160) b.vy = (b.vy < 0 ? -1 : 1) * 160;   // nie zu flach
  },
  hitBrick(br) {
    const G = BR; br.hit = 0.15;
    if (br.hp < 0) { AU.fx('metal'); return; }
    br.hp--; const cx = br.x + br.w / 2, cy = br.y + br.h / 2;
    if (br.hp > 0) { AU.fx('metal'); G.score += 5; return; }
    G.score += br.max > 1 ? 30 : 10 + G.level; AU.fx('brick', Math.floor((cy - 190) / 36)); FX.burst(cx, cy, br.col, 14, 260);
    br.hp = 0; G.bricks = G.bricks.filter(x => x !== br);
    if (Math.random() < 0.17) { const r = Math.random(), k = r < 0.22 ? 'wide' : r < 0.44 ? 'multi' : r < 0.64 ? 'laser' : r < 0.8 ? 'slow' : r < 0.93 ? 'small' : 'life'; G.items.push({ x: cx, y: cy, k }); }
  },
  hitBoss() {
    const G = BR, B = G.boss; if (B.hit > 0.08) return; B.hit = 0.15; B.hp--; G.score += 50; AU.fx('metal'); FX.burst(B.x + B.w / 2, B.y + B.h, C.pink, 10, 250); FX.shake = 4;
    if (B.hp <= 0) { G.score += 1000; AU.fx('boom', 1); FX.burst(B.x + B.w / 2, B.y + B.h / 2, C.pink, 80, 600, 1.2); FX.float('KERN ZERSTÖRT! +1000', W / 2, 400, C.gold, 56); FX.shake = 24; FX.flash = 0.6; FX.flashC = C.pink; G.boss = null; }
  },
  catchItem(it) {
    const G = BR; AU.fx('item'); const p = G.pad;
    const label = { wide: '↔ BREITER', multi: '●●● MEHRFACH', laser: '⚡ LASER (OK)', slow: '⏳ LANGSAM', small: '↘ KLEINER', life: '+1 LEBEN' }[it.k];
    FX.float(label, p.x, p.y - 60, it.k === 'small' ? C.pink : C.cyan, 36);
    if (it.k === 'wide') { G.pw.wide = 14; G.pw.small = 0; } else if (it.k === 'small') { G.pw.small = 10; G.pw.wide = 0; }
    else if (it.k === 'laser') G.pw.laser = 12; else if (it.k === 'slow') { G.pw.slow = 9; for (const b of G.balls) { b.vx *= 0.7; b.vy *= 0.7; } }
    else if (it.k === 'life') { G.lives++; AU.fx('life'); }
    else if (it.k === 'multi') { const src = G.balls.find(b => !b.stuck) || G.balls[0]; if (src && !src.stuck) for (const a of [-0.5, 0.5]) { const s = Math.hypot(src.vx, src.vy), an = Math.atan2(src.vy, src.vx) + a; G.balls.push({ x: src.x, y: src.y, vx: Math.cos(an) * s, vy: Math.sin(an) * s, trail: [] }); } }
  },
  draw() {
    const G = BR;
    drawBackdrop('#1a0730');
    X.fillStyle = 'rgba(8,6,24,.9)'; X.fillRect(G.FX0, G.FY0, G.FX1 - G.FX0, G.FY1 - G.FY0);
    X.strokeStyle = 'rgba(217,70,239,.12)'; X.lineWidth = 1; X.beginPath(); for (let x = G.FX0; x <= G.FX1; x += 60) { X.moveTo(x, G.FY0); X.lineTo(x, G.FY1); } for (let y = G.FY0 + ((APP.t * 30) % 60); y < G.FY1; y += 60) { X.moveTo(G.FX0, y); X.lineTo(G.FX1, y); } X.stroke();
    X.strokeStyle = C.pink; X.lineWidth = 4; X.shadowColor = C.pink; X.shadowBlur = 24; X.beginPath(); X.moveTo(G.FX0 - 2, G.FY1); X.lineTo(G.FX0 - 2, G.FY0 - 2); X.lineTo(G.FX1 + 2, G.FY0 - 2); X.lineTo(G.FX1 + 2, G.FY1); X.stroke(); X.shadowBlur = 0;
    // Blöcke
    for (const b of G.bricks) {
      const x0 = b.x + 3, y0 = b.y + 3, w = b.w - 6, h = b.h - 6, col = b.hit > 0 ? '#ffffff' : b.col;
      const g = X.createLinearGradient(x0, y0, x0, y0 + h); g.addColorStop(0, col); g.addColorStop(1, mixHex(b.col, '#0b0520', 0.6));
      rr(X, x0, y0, w, h, 8); X.fillStyle = g; X.fill(); X.lineWidth = 2; X.strokeStyle = b.hp < 0 ? '#facc15' : 'rgba(255,255,255,.6)'; X.stroke();
      X.fillStyle = 'rgba(255,255,255,.25)'; X.fillRect(x0 + 8, y0 + 4, w - 16, 4);
      if (b.max > 1 && b.hp > 0) for (let i = 0; i < b.hp; i++) { X.fillStyle = '#334155'; X.beginPath(); X.arc(x0 + w / 2 - (b.hp - 1) * 9 + i * 18, y0 + h / 2 + 2, 4, 0, 7); X.fill(); }
      if (b.hp < 0) txt('★', x0 + w / 2, y0 + h - 6, { s: 20, w: 900, a: 'center', c: '#facc15' });
    }
    // Endgegner
    if (G.boss) { const B = G.boss; X.globalCompositeOperation = 'lighter'; glow(C.pink, B.x + B.w / 2, B.y + B.h / 2, 220, 0.4); X.globalCompositeOperation = 'source-over'; rr(X, B.x, B.y, B.w, B.h, 24); const g = X.createLinearGradient(B.x, B.y, B.x, B.y + B.h); g.addColorStop(0, B.hit > 0 ? '#fff' : '#db2777'); g.addColorStop(1, '#3b0764'); X.fillStyle = g; X.fill(); X.strokeStyle = '#fbcfe8'; X.lineWidth = 3; X.stroke(); for (let i = 0; i < 3; i++) { X.fillStyle = Math.sin(APP.t * 6 + i) > 0 ? '#fde047' : '#f97316'; X.beginPath(); X.arc(B.x + 75 + i * 75, B.y + 40, 12, 0, 7); X.fill(); } rr(X, B.x, B.y - 22, B.w, 10, 5); X.fillStyle = '#1e1b4b'; X.fill(); rr(X, B.x, B.y - 22, B.w * B.hp / B.max, 10, 5); X.fillStyle = C.pink; X.fill(); }
    for (const s of G.shots) { glow(C.pink, s.x, s.y, 26, 0.9); X.fillStyle = '#fff'; X.beginPath(); X.arc(s.x, s.y, 6, 0, 7); X.fill(); }
    // Gegenstände
    for (const it of G.items) { const col = it.k === 'small' ? C.pink : it.k === 'life' ? C.lime : C.cyan; glow(col, it.x, it.y, 40, 0.6); rr(X, it.x - 30, it.y - 14, 60, 28, 14); X.fillStyle = col; X.fill(); txt({ wide: '↔', multi: '●●', laser: '⚡', slow: '⏳', small: '↘', life: '+1' }[it.k], it.x, it.y + 9, { s: 20, w: 900, a: 'center', c: '#0b0520' }); }
    for (const s of G.bolts) { X.fillStyle = C.cyan; X.fillRect(s.x - 2, s.y - 18, 4, 18); glow(C.cyan, s.x, s.y - 8, 18, 0.8); }
    // Schläger
    const p = G.pad, pw = p.w; X.globalCompositeOperation = 'lighter'; glow(G.stun > 0 ? C.pink : C.cyan, p.x, p.y, pw * 0.7, 0.35); X.globalCompositeOperation = 'source-over';
    rr(X, p.x - pw / 2, p.y - 10, pw, 22, 11); const pg = X.createLinearGradient(p.x - pw / 2, 0, p.x + pw / 2, 0); pg.addColorStop(0, '#a855f7'); pg.addColorStop(0.5, G.stun > 0 ? '#fda4af' : '#e0f2fe'); pg.addColorStop(1, '#ec4899'); X.fillStyle = pg; X.fill(); X.strokeStyle = '#fff'; X.lineWidth = 2; X.stroke();
    if (G.pw.laser > 0) { X.fillStyle = C.cyan; X.fillRect(p.x - pw / 2 + 10, p.y - 18, 8, 10); X.fillRect(p.x + pw / 2 - 18, p.y - 18, 8, 10); }
    // Kugeln
    X.globalCompositeOperation = 'lighter'; for (const b of G.balls) b.trail.forEach((t, i) => glow('#e0f2fe', t.x, t.y, 22 - i * 1.6, 0.3 * (1 - i / 10))); for (const b of G.balls) glow('#ffffff', b.x, b.y, 40, 0.6); X.globalCompositeOperation = 'source-over';
    for (const b of G.balls) { X.fillStyle = '#fff'; X.beginPath(); X.arc(b.x, b.y, 11, 0, 7); X.fill(); }
    FX.draw();
    // Seiten
    gameTitle('MAUER-', C.pink, 40, 130); gameTitle('BRECHER', C.pink, 40, 180);
    statBlock(40, 260, 'PUNKTE', fmt(G.score), C.gold); statBlock(40, 380, 'LEVEL', String(G.level) + (G.level % 5 === 0 ? ' ☠' : ''), C.pink, 40); statBlock(40, 490, 'REKORD', fmt(Math.max(G.score, BEST.get('mauerbrecher'))), C.mute, 32);
    txt('LEBEN', 1610, 260, { s: 22, w: 700, c: C.mute }); for (let i = 0; i < G.lives; i++) { rr(X, 1610 + i * 74, 280, 60, 16, 8); X.fillStyle = C.cyan; X.fill(); }
    let py = 380; for (const [k, l, col] of [['wide', '↔ Breit', C.cyan], ['laser', '⚡ Laser', C.cyan], ['slow', '⏳ Langsam', C.cyan], ['small', '↘ Klein', C.pink]]) if (G.pw[k] > 0) { txt(l + ' ' + Math.ceil(G.pw[k]), 1610, py, { s: 26, w: 800, c: col }); py += 44; }
    txt('◀ ▶ Schläger', 1610, 980, { s: 22, w: 500, c: 'rgba(233,213,255,.6)' }); txt('OK Start / Laser', 1610, 1012, { s: 22, w: 500, c: 'rgba(233,213,255,.6)' }); txt('ZURÜCK Pause', 1610, 1044, { s: 22, w: 500, c: 'rgba(233,213,255,.6)' });
    if (G.ready > 0) txt(G.boss ? 'ENDGEGNER!' : 'LEVEL ' + G.level, W / 2, 640, { s: 80, w: 900, a: 'center', c: '#fff', glow: G.boss ? C.pink : C.violet, gb: 30 });
    else if (G.balls.some(b => b.stuck)) txt('OK drücken zum Abschlagen', W / 2, 900, { s: 32, w: 700, a: 'center', c: '#e9d5ff' });
    pauseDraw(G); drawScan();
  },
};
