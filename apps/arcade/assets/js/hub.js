// midnox Arcade – Hauptmenü im Synthwave-Look, Bestenliste, Optionen, Namenseingabe, Spielende
'use strict';
const GAMES = [
  { id: 'snake', n: 'NEON SNAKE', sub: 'Fressen, wachsen, nicht in den Schwanz beißen.', col: C.cyan, col2: C.pink, modes: [
    { id: 'snake', n: 'Klassik', d: 'Wände sind tödlich, jedes Level neue Hindernisse' },
    { id: 'snakeendlos', n: 'Endlos', d: 'Keine Wände – raus am Rand, rein auf der anderen Seite' },
    { id: 'snaketurbo', n: 'Turbo', d: 'Doppelte Geschwindigkeit von Anfang an' },
  ] },
  { id: 'irrlicht', n: 'IRRLICHT', sub: 'Sammle das Licht im Labyrinth – die Schatten jagen dich.', col: C.lime, col2: C.violet, modes: [{ id: 'irrlicht', n: 'Labyrinth', d: '' }] },
  { id: 'soon', n: 'BALD MEHR', sub: 'Weitere Spiele kommen mit dem nächsten Update.', col: '#64748b', col2: '#334155', soon: true },
];
const SKY = (() => {
  const c = document.createElement('canvas'); c.width = W; c.height = 660; const g = c.getContext('2d');
  const sky = g.createLinearGradient(0, 0, 0, 660); sky.addColorStop(0, '#05060f'); sky.addColorStop(0.55, '#1a0636'); sky.addColorStop(1, '#4a0d5c'); g.fillStyle = sky; g.fillRect(0, 0, W, 660);
  for (let i = 0; i < 220; i++) { g.fillStyle = 'rgba(255,255,255,' + (Math.random() * 0.7).toFixed(2) + ')'; g.fillRect(Math.random() * W, Math.random() * 480, Math.random() < 0.1 ? 2.5 : 1.5, Math.random() < 0.1 ? 2.5 : 1.5); }
  // Sonne mit Streifen
  const sx = W / 2, sy = 520, r = 230; const sg = g.createLinearGradient(0, sy - r, 0, sy + r); sg.addColorStop(0, '#fde047'); sg.addColorStop(0.5, '#fb7185'); sg.addColorStop(1, '#c026d3');
  g.save(); g.shadowColor = '#f472b6'; g.shadowBlur = 80; g.fillStyle = sg; g.beginPath(); g.arc(sx, sy, r, 0, 7); g.fill(); g.restore();
  g.globalCompositeOperation = 'destination-out'; for (let i = 0; i < 9; i++) { const y = sy + 10 + i * i * 2.6 + i * 10, h = 3 + i * 2.2; g.fillRect(sx - r, y, r * 2, h); } g.globalCompositeOperation = 'source-over';
  // Berge
  const mtn = (col, base, amp, seed) => { const rnd = RNG(seed); g.fillStyle = col; g.beginPath(); g.moveTo(0, 660); let y = base; for (let x = 0; x <= W; x += 40) { y = base - rnd() * amp - (Math.abs(x - W / 2) > 420 ? amp * 0.8 : 0); g.lineTo(x, y); } g.lineTo(W, 660); g.fill(); };
  mtn('#2b0a4d', 640, 120, 7); mtn('#170631', 655, 70, 21);
  g.strokeStyle = '#f0abfc'; g.lineWidth = 2; g.globalAlpha = 0.6; g.beginPath(); g.moveTo(0, 659); g.lineTo(W, 659); g.stroke();
  return c;
})();
function drawSynth(speed) {
  X.drawImage(SKY, 0, 0);
  const hy = 660; const fl = X.createLinearGradient(0, hy, 0, H); fl.addColorStop(0, '#1d0533'); fl.addColorStop(1, '#05060f'); X.fillStyle = fl; X.fillRect(0, hy, W, H - hy);
  X.strokeStyle = '#d946ef'; X.lineWidth = 2; X.shadowColor = '#d946ef'; X.shadowBlur = 10; X.beginPath();
  for (let i = -24; i <= 24; i++) { X.moveTo(W / 2 + i * 14, hy); X.lineTo(W / 2 + i * 260, H); }
  const off = (APP.t * (speed || 0.6)) % 1;
  for (let i = 0; i < 14; i++) { const z = (i + off) / 14, y = hy + Math.pow(z, 2.6) * (H - hy); X.moveTo(0, y); X.lineTo(W, y); }
  X.stroke(); X.shadowBlur = 0;
}
function drawLogo(y, size) {
  txt('midnox', W / 2 - 10, y, { s: size || 120, w: 900, a: 'right', c: '#fff', glow: '#a855f7', gb: 30 });
  const g = X.createLinearGradient(W / 2, y - 100, W / 2 + 600, y); g.addColorStop(0, '#22d3ee'); g.addColorStop(0.5, '#e879f9'); g.addColorStop(1, '#fb7185');
  X.font = 'italic ' + FONT(900, size || 120); X.textAlign = 'left'; X.lineWidth = 8; X.strokeStyle = '#1e0b3d'; X.strokeText('ARCADE', W / 2 + 18, y); X.fillStyle = g; X.shadowColor = '#e879f9'; X.shadowBlur = 30; X.fillText('ARCADE', W / 2 + 18, y); X.shadowBlur = 0;
}

// ---------------------------------------------------------------- Hauptmenü
const HUB = {
  sel: 0, row: 0, btn: 0, modeSel: -1, ms: 0, tops: {},
  enter() { AU.play('hub'); HUB.modeSel = -1; for (const g of GAMES) if (!g.soon) LB.top(g.modes[0].id).then(r => { HUB.tops[g.id] = r; }); },
  key(k) {
    if (HUB.modeSel >= 0) { // Modusauswahl
      const g = GAMES[HUB.sel], n = g.modes.length;
      if (k === 'up') { HUB.ms = (HUB.ms + n - 1) % n; AU.fx('move'); } else if (k === 'down') { HUB.ms = (HUB.ms + 1) % n; AU.fx('move'); }
      else if (k === 'ok') { AU.fx('start'); HUB.start(g, g.modes[HUB.ms]); } else if (k === 'back') { HUB.modeSel = -1; AU.fx('back'); }
      return;
    }
    if (HUB.row === 0) {
      if (k === 'left') { HUB.sel = (HUB.sel + GAMES.length - 1) % GAMES.length; AU.fx('move'); }
      else if (k === 'right') { HUB.sel = (HUB.sel + 1) % GAMES.length; AU.fx('move'); }
      else if (k === 'down') { HUB.row = 1; AU.fx('move'); }
      else if (k === 'ok' || k === 'playpause') { const g = GAMES[HUB.sel]; if (g.soon) { AU.fx('back'); return; } AU.fx('ok'); if (g.modes.length > 1) { HUB.modeSel = 0; HUB.ms = 0; } else HUB.start(g, g.modes[0]); }
      else if (k === 'back') HUB.quit();
    } else {
      if (k === 'left') { HUB.btn = Math.max(0, HUB.btn - 1); AU.fx('move'); } else if (k === 'right') { HUB.btn = Math.min(2, HUB.btn + 1); AU.fx('move'); }
      else if (k === 'up' || k === 'back') { HUB.row = 0; AU.fx('move'); }
      else if (k === 'ok') { AU.fx('ok'); [() => APP.go(BOARD, { gi: HUB.sel === 2 ? 0 : HUB.sel }), () => APP.go(OPTS), () => HUB.quit()][HUB.btn](); }
    }
  },
  quit() { try { Android.exit(); } catch (e) {} },
  start(g, m) { HUB.modeSel = -1; if (g.id === 'snake') APP.go(SNAKE, m.id); else APP.go(MAZE, m.id); },
  update() {},
  draw() {
    drawSynth(0.5); drawLogo(205, 116);
    txt('Retro-Spiele für den Fernseher', W / 2, 268, { s: 30, w: 500, a: 'center', c: '#e9d5ff' });
    const cw = 500, ch = 330, gap = 50, x0 = (W - (cw * 3 + gap * 2)) / 2, y0 = 610;
    GAMES.forEach((g, i) => {
      const on = HUB.row === 0 && i === HUB.sel, s = on ? 1.06 : 1, cx = x0 + i * (cw + gap) + cw / 2, cy = y0 + ch / 2;
      X.save(); X.translate(cx, cy); X.scale(s, s); X.translate(-cw / 2, -ch / 2);
      rr(X, 0, 0, cw, ch, 28); X.fillStyle = 'rgba(14,10,36,0.92)'; X.fill();
      X.lineWidth = on ? 5 : 2; X.strokeStyle = on ? g.col : 'rgba(168,85,247,0.35)'; if (on) { X.shadowColor = g.col; X.shadowBlur = 35; } X.stroke(); X.shadowBlur = 0;
      // Vorschau
      X.save(); rr(X, 18, 18, cw - 36, 170, 18); X.clip(); X.fillStyle = '#07051a'; X.fillRect(18, 18, cw - 36, 170); HUB.preview(g, 18, 18, cw - 36, 170, on); X.restore();
      txt(g.n, 30, 238, { s: 40, w: 900, c: g.soon ? '#64748b' : '#fff', glow: g.soon ? null : g.col, gb: 14 });
      X.font = FONT(500, 22); X.fillStyle = '#c4b5fd'; X.textAlign = 'left'; wrap(g.sub, 30, 272, cw - 60, 28);
      if (!g.soon) { const b = Math.max(...g.modes.map(m => BEST.get(m.id))), lbl = b ? '🏆 ' + fmt(b) : 'Noch kein Rekord'; X.font = FONT(800, 22); const tw = X.measureText(lbl).width + 30; rr(X, cw - 30 - tw, 30, tw, 40, 20); X.fillStyle = 'rgba(5,6,15,.8)'; X.fill(); X.strokeStyle = 'rgba(250,204,21,.6)'; X.lineWidth = 2; X.stroke(); txt(lbl, cw - 45, 58, { s: 22, w: 800, a: 'right', c: C.gold }); }
      X.restore();
    });
    // Online-Rekorde
    const g = GAMES[HUB.sel], top = HUB.tops[g.id];
    if (!g.soon) { rr(X, W / 2 - 520, 552, 1040, 48, 24); X.fillStyle = 'rgba(10,6,30,.75)'; X.fill(); } if (!g.soon) txt(top && top.length ? '🌐 Weltrekord ' + g.n + ': ' + top[0].name + ' · ' + fmt(top[0].score) : '🌐 Online-Bestenliste: ' + (top ? 'noch frei – sei der Erste!' : 'wird geladen …'), W / 2, 585, { s: 26, w: 600, a: 'center', c: '#f5d0fe' });
    // Knöpfe
    const bt = ['🏅 Bestenliste', '⚙ Optionen', 'Beenden'], bw = 300;
    bt.forEach((b, i) => { const on = HUB.row === 1 && i === HUB.btn, bx = W / 2 - (bw * 3 + 40) / 2 + i * (bw + 20); rr(X, bx, 985, bw, 62, 31); X.fillStyle = on ? '#db2777' : 'rgba(30,20,70,0.85)'; X.fill(); X.lineWidth = 2; X.strokeStyle = on ? '#fbcfe8' : 'rgba(168,85,247,.5)'; X.stroke(); txt(b, bx + bw / 2, 1026, { s: 26, w: on ? 800 : 600, a: 'center', c: '#fff' }); });
    txt('◀ ▶ Spiel wählen  ·  OK spielen  ·  ▼ Bestenliste & Optionen', W / 2, 1072, { s: 20, w: 500, a: 'center', c: 'rgba(233,213,255,.55)' });
    if (HUB.modeSel >= 0) { const gm = GAMES[HUB.sel]; drawMenuBox(gm.n, gm.modes.map(m => m.n), HUB.ms, gm.modes[HUB.ms].d); }
    drawScan();
  },
  preview(g, x0, y0, w, h, on) {
    const t = APP.t;
    if (g.id === 'snake') {
      for (let i = 0; i < 16; i++) { const p = t * 3 - i * 0.28, px = x0 + w / 2 + Math.sin(p) * (w * 0.36), py = y0 + h / 2 + Math.sin(p * 2) * (h * 0.3); X.globalCompositeOperation = 'lighter'; glow(i < 8 ? C.cyan : C.pink, px, py, 26, 0.5); X.globalCompositeOperation = 'source-over'; X.fillStyle = i === 0 ? '#fff' : i < 8 ? C.cyan : C.pink; X.beginPath(); X.arc(px, py, 10 - i * 0.3, 0, 7); X.fill(); }
      const fx = x0 + w / 2 + Math.sin(t * 3 + 1.4) * (w * 0.36), fy = y0 + h / 2 + Math.sin((t * 3 + 1.4) * 2) * (h * 0.3); glow(C.gold, fx, fy, 26, 0.8);
    } else if (g.id === 'irrlicht') {
      X.strokeStyle = C.violet; X.lineWidth = 4; X.shadowColor = C.violet; X.shadowBlur = 10; X.strokeRect(x0 + 30, y0 + 30, w - 60, h - 60); X.strokeRect(x0 + 90, y0 + 75, w - 180, h - 150); X.shadowBlur = 0;
      const per = 2 * (w - 120 + h - 120), d = (t * 160) % per; let px, py; const L = w - 120, Hh = h - 120;
      if (d < L) { px = x0 + 60 + d; py = y0 + 52; } else if (d < L + Hh * 0 + 66) { px = x0 + 60 + L; py = y0 + 52 + (d - L); } else { px = x0 + 60 + L - (d - L - 66); py = y0 + h - 52; } px = clamp(px, x0 + 60, x0 + w - 60);
      for (let i = 0; i < 12; i++) { const dx = x0 + 70 + i * ((w - 140) / 11); if (dx > px + 10) glow('#fef08a', dx, y0 + 52, 10, 0.9); }
      glow(C.cyan, px, py, 40, 0.9); X.fillStyle = '#fff'; X.beginPath(); X.arc(px, py, 9, 0, 7); X.fill();
      const ex = px - 80 - Math.sin(t * 4) * 6; X.fillStyle = '#0b0520'; X.beginPath(); X.arc(ex, py, 16, 0, 7); X.fill(); X.strokeStyle = C.pink; X.lineWidth = 3; X.stroke(); X.fillStyle = C.pink; X.fillRect(ex - 8, py - 4, 6, 3); X.fillRect(ex + 3, py - 4, 6, 3);
    } else { txt('?', x0 + w / 2, y0 + h / 2 + 30, { s: 90, w: 900, a: 'center', c: '#334155' }); }
  },
};
function wrap(s, x0, y0, mw, lh) { const words = s.split(' '); let line = '', y = y0; for (const w of words) { const t = line ? line + ' ' + w : w; if (X.measureText(t).width > mw && line) { X.fillText(line, x0, y); line = w; y += lh; } else line = t; } if (line) X.fillText(line, x0, y); }

// ---------------------------------------------------------------- Bestenliste
const BOARD = {
  gi: 0, mi: 0, list: null, loading: false,
  ids() { const r = []; GAMES.filter(g => !g.soon).forEach(g => g.modes.forEach(m => r.push({ g, m }))); return r; },
  enter(a) { const ids = BOARD.ids(); BOARD.mi = Math.max(0, ids.findIndex(x => x.g === GAMES[a && a.gi || 0])); BOARD.load(); },
  load() { const it = BOARD.ids()[BOARD.mi]; BOARD.list = undefined; LB.top(it.m.id).then(r => { if (BOARD.ids()[BOARD.mi] === it) BOARD.list = r; }); },
  key(k) { const n = BOARD.ids().length; if (k === 'left') { BOARD.mi = (BOARD.mi + n - 1) % n; BOARD.load(); AU.fx('move'); } else if (k === 'right') { BOARD.mi = (BOARD.mi + 1) % n; BOARD.load(); AU.fx('move'); } else if (k === 'back' || k === 'ok') { AU.fx('back'); APP.go(HUB); } },
  draw() {
    drawSynth(0.3); X.fillStyle = 'rgba(5,6,15,.55)'; X.fillRect(0, 0, W, H);
    const it = BOARD.ids()[BOARD.mi]; txt('🏅 BESTENLISTE', W / 2, 120, { s: 64, w: 900, a: 'center', c: '#fff', glow: C.violet });
    txt('◀  ' + it.g.n + (it.g.modes.length > 1 ? ' · ' + it.m.n : '') + '  ▶', W / 2, 190, { s: 40, w: 800, a: 'center', c: it.g.col });
    const x0 = W / 2 - 520, y0 = 240; rr(X, x0, y0, 1040, 700, 30); X.fillStyle = 'rgba(14,10,36,.92)'; X.fill(); X.strokeStyle = 'rgba(168,85,247,.5)'; X.lineWidth = 2; X.stroke();
    const me = META.get('arc_name', '');
    if (BOARD.list === undefined) txt('Lade …', W / 2, y0 + 360, { s: 34, a: 'center', c: C.mute });
    else if (BOARD.list === null) txt('Online-Bestenliste gerade nicht erreichbar', W / 2, y0 + 360, { s: 32, a: 'center', c: C.mute });
    else if (!BOARD.list.length) txt('Noch keine Einträge – sei der Erste!', W / 2, y0 + 360, { s: 32, a: 'center', c: C.mute });
    else BOARD.list.slice(0, 10).forEach((e, i) => { const y = y0 + 80 + i * 62, mine = e.name === me; if (mine) { rr(X, x0 + 30, y - 44, 980, 58, 14); X.fillStyle = 'rgba(219,39,119,.25)'; X.fill(); } txt((i + 1) + '.', x0 + 90, y, { s: 34, w: 800, a: 'right', c: i < 3 ? ['#facc15', '#e5e7eb', '#fb923c'][i] : C.mute }); txt(e.name, x0 + 120, y, { s: 34, w: 700, c: '#fff' }); txt(fmt(e.score), x0 + 1000, y, { s: 34, w: 800, a: 'right', c: it.g.col }); });
    txt('Dein Rekord auf diesem Gerät: ' + fmt(BEST.get(it.m.id)), W / 2, 990, { s: 28, w: 600, a: 'center', c: C.gold });
    txt('◀ ▶ Spiel wechseln  ·  ZURÜCK zum Menü', W / 2, 1050, { s: 22, a: 'center', c: 'rgba(233,213,255,.6)' });
    drawScan();
  },
};

// ---------------------------------------------------------------- Optionen
const OPTS = {
  sel: 0,
  items() { return ['Musik: ' + (AU.musicOn ? 'an' : 'aus'), 'Effekte: ' + (AU.on ? 'an' : 'aus'), 'Name: ' + (META.get('arc_name', '') || '—') + ' ändern', 'Zurück']; },
  enter() { OPTS.sel = 0; },
  key(k) {
    const n = OPTS.items().length;
    if (k === 'up') { OPTS.sel = (OPTS.sel + n - 1) % n; AU.fx('move'); } else if (k === 'down') { OPTS.sel = (OPTS.sel + 1) % n; AU.fx('move'); }
    else if (k === 'back') { AU.fx('back'); APP.go(HUB); }
    else if (k === 'ok') { AU.fx('ok'); if (OPTS.sel === 0) AU.setMusic(!AU.musicOn); else if (OPTS.sel === 1) AU.setSfx(!AU.on); else if (OPTS.sel === 2) APP.go(NAME, { back: OPTS }); else APP.go(HUB); }
  },
  draw() { drawSynth(0.3); drawMenuBox('⚙ Optionen', OPTS.items(), OPTS.sel); drawScan(); },
};

// ---------------------------------------------------------------- Namenseingabe wie am Automaten
const CHARS = ' ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ0123456789-.!';
const NAME = {
  a: null, buf: [], pos: 0,
  enter(a) { NAME.a = a || {}; const n = (META.get('arc_name', '') || 'SPIELER').toUpperCase().slice(0, 10); NAME.buf = n.padEnd(10, ' ').split('').map(ch => Math.max(0, CHARS.indexOf(ch))); NAME.pos = 0; },
  done() { const n = NAME.buf.map(i => CHARS[i]).join('').trim() || 'SPIELER'; META.set('arc_name', n); AU.fx('ok'); const a = NAME.a; if (a.then) a.then(n); else APP.go(a.back || HUB); },
  key(k) {
    if (k === 'left') { NAME.pos = Math.max(0, NAME.pos - 1); AU.fx('move'); } else if (k === 'right') { NAME.pos = Math.min(10, NAME.pos + 1); AU.fx('move'); }
    else if (k === 'up' && NAME.pos < 10) { NAME.buf[NAME.pos] = (NAME.buf[NAME.pos] + 1) % CHARS.length; AU.fx('tick'); }
    else if (k === 'down' && NAME.pos < 10) { NAME.buf[NAME.pos] = (NAME.buf[NAME.pos] + CHARS.length - 1) % CHARS.length; AU.fx('tick'); }
    else if (k === 'ok') { if (NAME.pos < 10) { NAME.pos++; AU.fx('move'); } else NAME.done(); }
    else if (k === 'playpause' || k === 'menu') NAME.done();
    else if (k === 'back') { if (NAME.a.then) NAME.done(); else APP.go(NAME.a.back || HUB); }
  },
  draw() {
    drawSynth(0.3); X.fillStyle = 'rgba(5,6,15,.6)'; X.fillRect(0, 0, W, H);
    txt('DEIN NAME', W / 2, 260, { s: 72, w: 900, a: 'center', c: '#fff', glow: C.pink });
    txt('für die Online-Bestenliste', W / 2, 315, { s: 30, w: 500, a: 'center', c: '#e9d5ff' });
    const bw = 104, x0 = W / 2 - (bw * 10 + 9 * 14) / 2;
    NAME.buf.forEach((ci, i) => { const x = x0 + i * (bw + 14), on = i === NAME.pos; rr(X, x, 420, bw, 140, 18); X.fillStyle = on ? '#3b1d8f' : 'rgba(20,14,50,.9)'; X.fill(); X.lineWidth = on ? 4 : 2; X.strokeStyle = on ? C.cyan : 'rgba(168,85,247,.5)'; if (on) { X.shadowColor = C.cyan; X.shadowBlur = 25; } X.stroke(); X.shadowBlur = 0; const ch = CHARS[ci]; txt(ch === ' ' ? '·' : ch, x + bw / 2, 520, { s: 84, w: 900, a: 'center', c: ch === ' ' ? '#475569' : '#fff' }); if (on) { txt('▲', x + bw / 2, 405, { s: 28, a: 'center', c: C.cyan }); txt('▼', x + bw / 2, 600, { s: 28, a: 'center', c: C.cyan }); } });
    const on = NAME.pos === 10; rr(X, W / 2 - 170, 680, 340, 84, 42); X.fillStyle = on ? '#db2777' : 'rgba(30,20,70,.9)'; X.fill(); X.strokeStyle = '#fbcfe8'; X.lineWidth = 2; X.stroke(); txt('✔ FERTIG', W / 2, 736, { s: 36, w: 900, a: 'center', c: '#fff' });
    txt('▲ ▼ Buchstabe  ·  ◀ ▶ Stelle  ·  OK weiter  ·  ⏯ fertig', W / 2, 880, { s: 28, w: 500, a: 'center', c: 'rgba(233,213,255,.7)' });
    drawScan();
  },
};

// ---------------------------------------------------------------- Spielende
const OVER = {
  a: null, list: undefined, rank: 0, sel: 0, t: 0, rec: false,
  enter(a) {
    OVER.a = a; OVER.list = undefined; OVER.rank = 0; OVER.sel = 0; OVER.t = 0;
    if (a.rec == null) { a.rec = BEST.set(a.id, a.score); AU.play(null); AU.fx('over'); }
    OVER.rec = a.rec;
    if (a.sent) return;
    a.sent = true;
    if (a.score > 0) {
      const name = META.get('arc_name', '');
      if (!name) setTimeout(() => { if (APP.scene === OVER) APP.go(NAME, { then: n => { APP.go(OVER, a); OVER.submit(n); } }); }, 1600);
      else OVER.submit(name);
    } else LB.top(a.id).then(t => { OVER.list = t; });
  },
  submit(n) {
    const a = OVER.a; OVER.list = undefined;
    LB.submit(a.id, n, Math.min(100000, a.score)).then(r => { if (r && r.top) { OVER.list = r.top; OVER.rank = r.rank || 0; } else LB.top(a.id).then(t => { OVER.list = t; }); });
  },
  key(k) {
    if (OVER.t < 0.8) return;
    if (k === 'up' || k === 'down') { OVER.sel = 1 - OVER.sel; AU.fx('move'); }
    else if (k === 'ok') { AU.fx('ok'); if (OVER.sel === 0) { if (OVER.a.game === 'snake') APP.go(SNAKE, OVER.a.id); else APP.go(MAZE, OVER.a.id); } else APP.go(HUB); }
    else if (k === 'back') { AU.fx('back'); APP.go(HUB); }
  },
  update(dt) { OVER.t += dt; },
  draw() {
    drawSynth(0.15); X.fillStyle = 'rgba(5,6,15,.62)'; X.fillRect(0, 0, W, H);
    const a = OVER.a, g = GAMES.find(x => x.id === a.game);
    txt('GAME OVER', W / 2, 170, { s: 110, w: 900, a: 'center', c: '#fff', glow: C.pink, gb: 40 });
    txt(g.n + (a.mode ? ' · ' + a.mode : ''), W / 2, 230, { s: 32, w: 700, a: 'center', c: g.col });
    txt(fmt(a.score * Math.min(1, OVER.t * 1.5)), W / 2, 350, { s: 120, w: 900, a: 'center', c: C.gold, glow: '#f59e0b', gb: 30 });
    txt(OVER.rec ? '🏆 Neuer Rekord auf diesem Gerät!' : 'Rekord: ' + fmt(BEST.get(a.id)), W / 2, 410, { s: 32, w: 700, a: 'center', c: OVER.rec ? C.gold : C.mute });
    if (a.info) txt(a.info, W / 2, 455, { s: 26, w: 500, a: 'center', c: '#e9d5ff' });
    const x0 = W / 2 - 430, y0 = 490; rr(X, x0, y0, 860, 400, 26); X.fillStyle = 'rgba(14,10,36,.9)'; X.fill(); X.strokeStyle = 'rgba(168,85,247,.5)'; X.lineWidth = 2; X.stroke();
    txt('🌐 Online-Bestenliste' + (OVER.rank ? ' · du bist Platz ' + OVER.rank + '!' : ''), x0 + 40, y0 + 55, { s: 30, w: 800, c: '#f5d0fe' });
    const me = META.get('arc_name', '');
    if (OVER.list === undefined) txt('wird gesendet …', W / 2, y0 + 220, { s: 30, a: 'center', c: C.mute });
    else if (!OVER.list || !OVER.list.length) txt(OVER.list ? 'Noch keine Einträge' : 'gerade nicht erreichbar', W / 2, y0 + 220, { s: 30, a: 'center', c: C.mute });
    else OVER.list.slice(0, 6).forEach((e, i) => { const y = y0 + 110 + i * 48; txt((i + 1) + '. ' + e.name, x0 + 60, y, { s: 30, w: e.name === me ? 900 : 600, c: e.name === me ? C.pink : '#fff' }); txt(fmt(e.score), x0 + 800, y, { s: 30, w: 800, a: 'right', c: g.col }); });
    ['↻ Nochmal spielen', '⌂ Zum Menü'].forEach((b, i) => { const on = OVER.sel === i, bx = W / 2 - 330 + i * 340; rr(X, bx, 930, 320, 74, 37); X.fillStyle = on ? '#db2777' : 'rgba(30,20,70,.9)'; X.fill(); X.strokeStyle = '#fbcfe8'; X.lineWidth = 2; X.stroke(); txt(b, bx + 160, 979, { s: 30, w: on ? 900 : 600, a: 'center', c: '#fff' }); });
    drawScan();
  },
};
