// midnox Arcade – MEMORY-DUELL: Paare finden, allein oder zu zweit
'use strict';
const MM = {
  MOT: ['🎧', '💿', '🎹', '🎸', '🎤', '🥁', '🎷', '🎺', '📻', '🎛️', '🚌', '⚓', '🌙', '⭐', '🦆', '🐸', '🍕', '🚀'],
  COLS: 8, ROWS: 4,
  enter(mode) {
    const G = MM; G.mode = mode || 'memory'; G.duo = G.mode === 'memoryduo'; G.round = 1; G.total = 0; G.paused = false; G.psel = 0; G.player = 0; G.pts = [0, 0]; G.newBoard();
    AU.play('calm');
  },
  newBoard() {
    const G = MM; G.COLS = G.duo ? 8 : [4, 6, 8][G.round - 1]; G.ROWS = G.duo ? 4 : [3, 4, 4][G.round - 1];
    const n = G.COLS * G.ROWS / 2, mot = G.MOT.slice().sort(() => Math.random() - 0.5).slice(0, n), deck = mot.concat(mot).sort(() => Math.random() - 0.5);
    G.cards = deck.map((m, i) => ({ m, open: false, done: false, flip: 0, i })); G.sel = 0; G.first = null; G.second = null; G.wait = 0; G.moves = 0; G.time = 0; G.streak = 0; G.done = 0; G.endT = 0;
    const cw = Math.min(190, (1500 - (G.COLS - 1) * 22) / G.COLS), ch = cw * 1.25; G.cw = cw; G.ch = ch; G.ox = (W - (G.COLS * cw + (G.COLS - 1) * 22)) / 2; G.oy = 170 + (850 - (G.ROWS * ch + (G.ROWS - 1) * 22)) / 2;
  },
  key(k) {
    const G = MM; if (pauseKey(G, k, G.mode)) return; if (G.endT > 0) return;
    const c = G.COLS;
    if (k === 'left') G.sel = (G.sel % c === 0) ? G.sel + c - 1 : G.sel - 1;
    else if (k === 'right') G.sel = (G.sel % c === c - 1) ? G.sel - c + 1 : G.sel + 1;
    else if (k === 'up') G.sel = (G.sel - c + G.cards.length) % G.cards.length;
    else if (k === 'down') G.sel = (G.sel + c) % G.cards.length;
    else if (k === 'ok') return G.pick();
    AU.fx('move');
  },
  pause(on) { MM.paused = on; },
  pick() {
    const G = MM, cd = G.cards[G.sel]; if (G.wait > 0 || cd.open || cd.done) { AU.fx('back'); return; }
    cd.open = true; AU.fx('flip');
    if (!G.first) { G.first = cd; return; }
    G.second = cd; G.moves++;
    if (G.first.m === cd.m) {
      G.first.done = cd.done = true; G.streak++; G.done++; AU.fx('match');
      const [x, y] = G.pos(cd.i); FX.burst(x, y, C.gold, 24, 320);
      if (G.duo) { G.pts[G.player]++; FX.float('PAAR! Spieler ' + (G.player + 1) + ' darf weiter', W / 2, 140, G.player ? C.pink : C.cyan, 34); }
      else { const p = 50 + Math.max(0, G.streak - 1) * 25; G.total += p; FX.float('+' + p + (G.streak > 1 ? '  SERIE ' + G.streak : ''), x, y - 40, C.gold, 36); }
      G.first = G.second = null;
      if (G.done === G.cards.length / 2) G.endT = 0.001;
    } else { G.streak = 0; G.wait = 1.1; AU.fx('miss'); }
  },
  pos(i) { const G = MM, c = i % G.COLS, r = Math.floor(i / G.COLS); return [G.ox + c * (G.cw + 22) + G.cw / 2, G.oy + r * (G.ch + 22) + G.ch / 2]; },
  update(dt) {
    const G = MM; if (G.paused) return;
    for (const cd of G.cards) cd.flip = lerp(cd.flip, cd.open || cd.done ? 1 : 0, Math.min(1, dt * 12));
    if (G.endT > 0) {
      G.endT += dt; if (G.endT < 1.6) return;
      if (G.duo) { const [a, b] = G.pts, info = a === b ? 'Unentschieden ' + a + ' : ' + b : 'Spieler ' + (a > b ? 1 : 2) + ' gewinnt ' + Math.max(a, b) + ' : ' + Math.min(a, b); APP.go(OVER, { game: 'memory', id: 'memoryduo', score: 0, info, nolb: true, mode: 'Zu zweit', title: a === b ? 'UNENTSCHIEDEN' : 'SPIELER ' + (a > b ? 1 : 2) + ' GEWINNT' }); return; }
      const bonus = Math.max(0, Math.round((G.cards.length * 40 - G.moves * 12) + Math.max(0, 120 * G.round - G.time) * 3)); G.total += bonus;
      if (G.round < 3) { FX.float('RUNDE ' + G.round + ' GESCHAFFT · BONUS +' + bonus, W / 2, 500, C.gold, 48); AU.fx('level'); G.round++; G.newBoard(); }
      else APP.go(OVER, { game: 'memory', id: 'memory', score: G.total, info: 'Alle drei Runden geschafft', mode: 'Allein' });
      return;
    }
    G.time += dt;
    if (G.wait > 0) { G.wait -= dt; if (G.wait <= 0) { G.first.open = G.second.open = false; G.first = G.second = null; if (G.duo) { G.player = 1 - G.player; FX.float('Spieler ' + (G.player + 1) + ' ist dran', W / 2, 140, G.player ? C.pink : C.cyan, 34); } } }
  },
  draw() {
    const G = MM;
    drawSynth(0.15); X.fillStyle = 'rgba(5,6,15,.55)'; X.fillRect(0, 0, W, H);
    G.cards.forEach((cd, i) => {
      const [x, y] = G.pos(i), sel = i === G.sel, sx = Math.abs(Math.cos(cd.flip * Math.PI)), front = cd.flip > 0.5, w = G.cw, h = G.ch;
      X.save(); X.translate(x, y); if (sel) X.scale(1.06, 1.06); X.scale(Math.max(0.03, sx), 1);
      rr(X, -w / 2, -h / 2, w, h, 18);
      if (front) { X.fillStyle = cd.done ? '#1f1a4d' : '#f5f3ff'; X.fill(); X.lineWidth = 3; X.strokeStyle = cd.done ? C.gold : '#c4b5fd'; X.stroke(); X.globalAlpha = cd.done ? 0.75 : 1; txt(cd.m, 0, h * 0.18, { s: w * 0.5, a: 'center' }); X.globalAlpha = 1; }
      else { const g = X.createLinearGradient(-w / 2, -h / 2, w / 2, h / 2); g.addColorStop(0, '#4c1d95'); g.addColorStop(1, '#be185d'); X.fillStyle = g; X.fill(); X.lineWidth = 3; X.strokeStyle = 'rgba(255,255,255,.4)'; X.stroke(); txt('m', 0, h * 0.14, { s: w * 0.45, w: 900, a: 'center', c: 'rgba(255,255,255,.85)' }); X.strokeStyle = 'rgba(255,255,255,.25)'; X.lineWidth = 2; rr(X, -w / 2 + 10, -h / 2 + 10, w - 20, h - 20, 12); X.stroke(); }
      X.restore();
      if (sel) { X.strokeStyle = G.duo && G.player ? C.pink : C.cyan; X.lineWidth = 5; X.shadowColor = X.strokeStyle; X.shadowBlur = 24; rr(X, x - w / 2 * 1.06 - 6, y - h / 2 * 1.06 - 6, w * 1.06 + 12, h * 1.06 + 12, 22); X.stroke(); X.shadowBlur = 0; }
    });
    FX.draw();
    txt('MEMORY', 60, 90, { s: 52, w: 900, c: '#fff', glow: C.pink });
    if (G.duo) {
      [0, 1].forEach(p => { const on = G.player === p, x0 = p ? W - 420 : 420; rr(X, x0 - 170, 40, 340, 90, 24); X.fillStyle = on ? (p ? '#9d174d' : '#0e7490') : 'rgba(20,16,50,.85)'; X.fill(); X.strokeStyle = p ? C.pink : C.cyan; X.lineWidth = on ? 4 : 2; X.stroke(); txt('SPIELER ' + (p + 1) + '  ·  ' + G.pts[p], x0, 98, { s: 32, w: 900, a: 'center', c: '#fff' }); });
    } else {
      txt('RUNDE ' + G.round + '/3', W / 2, 80, { s: 34, w: 900, a: 'center', c: C.cyan }); txt(fmt(G.total) + ' Punkte · ' + G.moves + ' Züge · ' + Math.floor(G.time) + ' s', W / 2, 125, { s: 28, w: 700, a: 'center', c: C.gold });
      txt('REKORD ' + fmt(BEST.get('memory')), W - 60, 90, { s: 26, w: 700, a: 'right', c: C.mute });
    }
    txt('◀ ▶ ▲ ▼ Karte wählen · OK aufdecken · ZURÜCK Pause', W / 2, H - 22, { s: 22, w: 500, a: 'center', c: 'rgba(233,213,255,.55)' });
    pauseDraw(G); drawScan();
  },
};
