// midnox Arcade – PATIENCE (Solitär, eine Karte ziehen)
'use strict';
const PT = {
  CW: 150, CH: 210, SUITS: ['♠', '♥', '♦', '♣'], RANKS: ['A', '2', '3', '4', '5', '6', '7', '8', '9', '10', 'B', 'D', 'K'],
  enter() {
    const G = PT, deck = []; for (let s = 0; s < 4; s++) for (let r = 0; r < 13; r++) deck.push({ s, r, up: false });
    deck.sort(() => Math.random() - 0.5);
    G.tab = []; for (let i = 0; i < 7; i++) { const p = []; for (let k = 0; k <= i; k++) { const c = deck.pop(); c.up = k === i; p.push(c); } G.tab.push(p); }
    G.stock = deck; G.waste = []; G.fnd = [[], [], [], []];
    G.row = 1; G.col = 0; G.depth = 0; G.hold = null; G.score = 0; G.time = 0; G.moves = 0; G.paused = false; G.psel = 0; G.end = 0; G.auto = 0;
    AU.play('calm');
  },
  red(c) { return c.s === 1 || c.s === 2; },
  x(i) { return (W - (7 * PT.CW + 6 * 40)) / 2 + i * (PT.CW + 40); },
  // Auswahlorte: Reihe 0 = Stapel, Ablage, -, 4 Ablagestapel; Reihe 1 = 7 Spalten
  slot() { const G = PT; if (G.row === 0) return G.col === 0 ? { t: 'stock' } : G.col === 1 ? { t: 'waste' } : G.col >= 3 ? { t: 'fnd', i: G.col - 3 } : null; return { t: 'tab', i: G.col }; },
  faceUpRun(i) { const p = PT.tab[i]; let k = p.length; while (k > 0 && p[k - 1].up) k--; return p.length - k; },
  key(k) {
    const G = PT; if (pauseKey(G, k)) return; if (G.end) return;
    if (k === 'left') { G.col = (G.col + 6) % 7; if (G.row === 0 && G.col === 2) G.col = 1; G.depth = 0; AU.fx('tick'); }
    else if (k === 'right') { G.col = (G.col + 1) % 7; if (G.row === 0 && G.col === 2) G.col = 3; G.depth = 0; AU.fx('tick'); }
    else if (k === 'up') { if (G.row === 1 && !G.hold && G.depth < G.faceUpRun(G.col) - 1) G.depth++; else if (G.row === 1) { G.row = 0; if (G.col === 2) G.col = 1; G.depth = 0; } AU.fx('tick'); }
    else if (k === 'down') { if (G.row === 1 && G.depth > 0) G.depth--; else G.row = 1; AU.fx('tick'); }
    else if (k === 'ok') G.act();
    else if (k === 'ff') G.toFoundation();
  },
  pause(on) { PT.paused = on; },
  act() {
    const G = PT, sl = G.slot(); if (!sl) return;
    if (G.hold) { if (G.drop(sl)) { G.moves++; AU.fx('flip'); } else { AU.fx('miss'); } G.hold = null; G.flip(); G.check(); return; }
    if (sl.t === 'stock') { if (G.stock.length) { const c = G.stock.pop(); c.up = true; G.waste.push(c); AU.fx('flip'); } else if (G.waste.length) { G.stock = G.waste.reverse().map(c => (c.up = false, c)); G.waste = []; G.score = Math.max(0, G.score - 50); AU.fx('rot'); } return; }
    if (sl.t === 'waste' && G.waste.length) { G.hold = { from: 'waste', cards: [G.waste[G.waste.length - 1]] }; AU.fx('ok'); return; }
    if (sl.t === 'fnd' && G.fnd[sl.i].length) { G.hold = { from: 'fnd', i: sl.i, cards: [G.fnd[sl.i][G.fnd[sl.i].length - 1]] }; AU.fx('ok'); return; }
    if (sl.t === 'tab') { const p = G.tab[sl.i], n = Math.min(G.depth + 1, G.faceUpRun(sl.i)); if (!n) return; G.hold = { from: 'tab', i: sl.i, cards: p.slice(p.length - n) }; AU.fx('ok'); }
  },
  canOn(c, top) { return top ? top.up && PT.red(top) !== PT.red(c) && top.r === c.r + 1 : c.r === 12; },
  canFnd(c, f) { return f.length ? f[f.length - 1].s === c.s && f[f.length - 1].r === c.r - 1 : c.r === 0; },
  take() { const G = PT, h = G.hold; if (h.from === 'waste') G.waste.pop(); else if (h.from === 'fnd') G.fnd[h.i].pop(); else G.tab[h.i].splice(G.tab[h.i].length - h.cards.length); },
  drop(sl) {
    const G = PT, h = G.hold, c = h.cards[0];
    if (sl.t === 'fnd' && h.cards.length === 1 && G.canFnd(c, G.fnd[sl.i])) { G.take(); G.fnd[sl.i].push(c); G.score += 10; G.fx(sl); return true; }
    if (sl.t === 'tab' && !(h.from === 'tab' && h.i === sl.i)) { const p = G.tab[sl.i]; if (G.canOn(c, p[p.length - 1])) { G.take(); p.push(...h.cards); if (h.from === 'waste') G.score += 5; if (h.from === 'fnd') G.score = Math.max(0, G.score - 15); G.depth = 0; return true; } }
    return false;
  },
  toFoundation() { const G = PT, sl = G.slot(); if (!sl) return; let c = null, from = null; if (sl.t === 'waste' && G.waste.length) { c = G.waste[G.waste.length - 1]; from = { from: 'waste', cards: [c] }; } else if (sl.t === 'tab' && G.tab[sl.i].length && G.tab[sl.i][G.tab[sl.i].length - 1].up) { c = G.tab[sl.i][G.tab[sl.i].length - 1]; from = { from: 'tab', i: sl.i, cards: [c] }; } if (!c) return; for (let f = 0; f < 4; f++) if (G.canFnd(c, G.fnd[f])) { G.hold = from; G.drop({ t: 'fnd', i: f }); G.hold = null; G.flip(); G.check(); AU.fx('flip'); return; } AU.fx('miss'); },
  fx(sl) { const G = PT; FX.burst(G.x(sl.i + 3) + G.CW / 2, 140 + G.CH / 2, C.gold, 12, 220); },
  flip() { const G = PT; for (const p of G.tab) if (p.length && !p[p.length - 1].up) { p[p.length - 1].up = true; G.score += 5; } },
  check() { const G = PT; if (G.fnd.every(f => f.length === 13)) { G.end = 0.001; AU.fx('level'); FX.float('GEWONNEN!', W / 2, 540, C.gold, 90); return; } if (!G.stock.length && !G.waste.length && G.tab.every(p => p.every(c => c.up))) G.auto = 1; },
  update(dt) {
    const G = PT; if (G.paused) return;
    if (G.end) { G.end += dt; if (G.end > 2.5) APP.go(OVER, { game: 'patience', id: 'patience', score: G.score + Math.max(0, Math.round(3000 - G.time * 5)), info: 'Gelöst in ' + Math.floor(G.time / 60) + ':' + String(Math.floor(G.time % 60)).padStart(2, '0') + ' · ' + G.moves + ' Züge', title: 'GELÖST!' }); return; }
    G.time += dt;
    if (G.auto) { G.auto -= dt * 8; if (G.auto <= 0) { G.auto = 1; for (let i = 0; i < 7; i++) { const p = G.tab[i]; if (!p.length) continue; const c = p[p.length - 1]; for (let f = 0; f < 4; f++) if (G.canFnd(c, G.fnd[f])) { p.pop(); G.fnd[f].push(c); G.score += 10; AU.fx('flip'); G.fx({ i: f }); G.check(); return; } } } }
  },
  card(c, x0, y0, sel) {
    const G = PT, w = G.CW, h = G.CH;
    if (sel) { X.shadowColor = C.cyan; X.shadowBlur = 30; }
    rr(X, x0, y0, w, h, 14);
    if (!c.up) { const g = X.createLinearGradient(x0, y0, x0 + w, y0 + h); g.addColorStop(0, '#4c1d95'); g.addColorStop(1, '#be185d'); X.fillStyle = g; X.fill(); X.shadowBlur = 0; X.strokeStyle = 'rgba(255,255,255,.4)'; X.lineWidth = 2; X.stroke(); txt('m', x0 + w / 2, y0 + h / 2 + 22, { s: 64, w: 900, a: 'center', c: 'rgba(255,255,255,.75)' }); return; }
    X.fillStyle = '#f8fafc'; X.fill(); X.shadowBlur = 0; X.strokeStyle = sel ? C.cyan : '#cbd5e1'; X.lineWidth = sel ? 5 : 2; X.stroke();
    const col = G.red(c) ? '#e11d48' : '#1e1b4b', r = G.RANKS[c.r], s = G.SUITS[c.s];
    txt(r, x0 + 12, y0 + 40, { s: 34, w: 900, c: col }); txt(s, x0 + w - 12, y0 + 40, { s: 32, a: 'right', c: col }); txt(s, x0 + w / 2, y0 + h / 2 + 40, { s: 90, a: 'center', c: col });
  },
  slotBox(x0, y0, label, sel) { const G = PT; rr(X, x0, y0, G.CW, G.CH, 14); X.strokeStyle = sel ? C.cyan : 'rgba(168,85,247,.45)'; X.lineWidth = sel ? 5 : 2; X.setLineDash([10, 8]); X.stroke(); X.setLineDash([]); if (label) txt(label, x0 + G.CW / 2, y0 + G.CH / 2 + 18, { s: 48, a: 'center', c: 'rgba(168,85,247,.5)' }); },
  draw() {
    const G = PT, ty = 140, by = 400;
    X.fillStyle = '#0b1a14'; X.fillRect(0, 0, W, H); const g = X.createRadialGradient(W / 2, H / 2, 100, W / 2, H / 2, 1100); g.addColorStop(0, '#1e1b4b'); g.addColorStop(1, '#05060f'); X.fillStyle = g; X.fillRect(0, 0, W, H);
    const sel = (r, c) => G.row === r && G.col === c;
    // obere Reihe
    if (G.stock.length) G.card(G.stock[G.stock.length - 1], G.x(0), ty, sel(0, 0)); else G.slotBox(G.x(0), ty, '↻', sel(0, 0));
    if (G.waste.length) G.card(G.waste[G.waste.length - 1], G.x(1), ty, sel(0, 1) && !G.hold); else G.slotBox(G.x(1), ty, '', sel(0, 1));
    for (let f = 0; f < 4; f++) { const p = G.fnd[f]; if (p.length) G.card(p[p.length - 1], G.x(f + 3), ty, sel(0, f + 3)); else G.slotBox(G.x(f + 3), ty, G.SUITS[f], sel(0, f + 3)); }
    // Spalten
    for (let i = 0; i < 7; i++) { const p = G.tab[i], x0 = G.x(i); if (!p.length) G.slotBox(x0, by, 'K', sel(1, i)); let y = by; const step = p.length > 12 ? 34 : 46;
      p.forEach((c, k) => { const inSel = G.row === 1 && G.col === i && !G.hold && k >= p.length - 1 - G.depth; const held = G.hold && G.hold.from === 'tab' && G.hold.i === i && k >= p.length - G.hold.cards.length; if (held) { y += c.up ? step : 22; return; } G.card(c, x0, y, inSel); y += c.up ? step : 22; });
      if (sel(1, i) && p.length && G.hold) { X.strokeStyle = C.lime; X.lineWidth = 5; rr(X, x0 - 6, y - (p[p.length - 1].up ? step : 22) - 6, G.CW + 12, G.CH + 12, 18); X.stroke(); } }
    // gehaltene Karten am Cursor
    if (G.hold) { const sl = G.slot(), hx = sl ? (sl.t === 'tab' ? G.x(sl.i) : sl.t === 'fnd' ? G.x(sl.i + 3) : G.x(G.col)) : G.x(G.col), hy = G.row === 0 ? ty + 60 : Math.min(860, by + G.tab[G.col].length * 40 + 40); G.hold.cards.forEach((c, k) => G.card(c, hx + 30, hy + k * 40, k === 0)); }
    FX.draw();
    txt('PATIENCE', 60, 80, { s: 44, w: 900, c: '#fff', glow: C.pink }); txt(fmt(G.score) + ' Punkte · ' + G.moves + ' Züge · ⏱ ' + Math.floor(G.time / 60) + ':' + String(Math.floor(G.time % 60)).padStart(2, '0'), W - 60, 80, { s: 28, w: 800, a: 'right', c: C.gold });
    txt('◀ ▶ ▲ ▼ wählen · OK aufnehmen / ablegen / Karte ziehen · ▲ in einer Spalte = mehr Karten · ⏩ direkt auf Ablagestapel', W / 2, H - 16, { s: 20, w: 500, a: 'center', c: 'rgba(233,213,255,.55)' });
    pauseDraw(G); drawScan();
  },
};
