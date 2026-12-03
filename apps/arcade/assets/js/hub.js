// midnox Arcade – Hauptmenü im Synthwave-Look, Bestenliste, Optionen, Namenseingabe, Spielende
'use strict';
const GAMES = [
  { id: 'snake', n: 'NEON SNAKE', sub: 'Fressen, wachsen, nicht in den Schwanz beißen.', col: C.cyan, sc: () => SNAKE, modes: [
    { id: 'snake', n: 'Klassik', d: 'Wände sind tödlich, jedes Level neue Hindernisse' },
    { id: 'snakeendlos', n: 'Endlos', d: 'Keine Wände – raus am Rand, rein auf der anderen Seite' },
    { id: 'snaketurbo', n: 'Turbo', d: 'Doppelte Geschwindigkeit von Anfang an' },
  ] },
  { id: 'irrlicht', n: 'IRRLICHT', sub: 'Sammle das Licht im Labyrinth – die Schatten jagen dich.', col: C.lime, sc: () => MAZE, modes: [{ id: 'irrlicht', n: 'Labyrinth' }] },
  { id: 'blockfall', n: 'BLOCKFALL', sub: 'Fallende Steine zu vollen Reihen fügen – vier auf einmal geben am meisten.', col: '#60a5fa', sc: () => BF, modes: [{ id: 'blockfall', n: 'Marathon' }] },
  { id: 'mauerbrecher', n: 'MAUERBRECHER', sub: 'Mit Schläger und Kugel die Neonmauer zerlegen. Jedes fünfte Level ein Endgegner.', col: C.pink, sc: () => BR, modes: [{ id: 'mauerbrecher', n: 'Mauer' }] },
  { id: 'sternenfeuer', n: 'STERNENFEUER', sub: 'Gegnerwellen im All, Waffen aufrüsten, Mutterschiffe besiegen.', col: C.orange, sc: () => SF, modes: [{ id: 'sternenfeuer', n: 'Weltraum' }] },
  { id: 'entenweg', n: 'ENTENWEG', sub: 'Bring die Enten über Straße, Schienen und die Trave in ihre Nester.', col: C.gold, sc: () => EW, modes: [{ id: 'entenweg', n: 'Ententeich' }] },
  { id: 'asteroiden', n: 'ASTEROIDENFELD', sub: 'Drehen, Schub geben, Felsbrocken in immer kleinere Teile schießen.', col: C.violet, sc: () => AF, modes: [{ id: 'asteroiden', n: 'Feld' }] },
  { id: 'memory', n: 'MEMORY-DUELL', sub: 'Paare finden – allein in drei Runden oder zu zweit gegeneinander.', col: '#f472b6', sc: () => MM, modes: [
    { id: 'memory', n: 'Allein', d: 'Drei Runden, immer größer – Punkte für wenige Züge und Tempo' },
    { id: 'memoryduo', n: 'Zu zweit', d: 'Abwechselnd aufdecken – wer ein Paar findet, ist nochmal dran', nolb: true },
  ] },
  { id: 'paddle', n: 'PADDLE-DUELL', sub: 'Tischtennis gegen den Computer – bis sieben Punkte, jedes Match wird er besser.', col: '#818cf8', sc: () => PD, modes: [{ id: 'paddle', n: 'Duell' }] },
  { id: 'minen', n: 'MINENFELD', sub: 'Felder aufdecken, Minen mit Fahnen markieren – die Zahlen verraten alles.', col: C.orange, sc: () => MF, modes: [
    { id: 'minenleicht', n: 'Leicht', d: '9 × 9 Felder, 10 Minen' }, { id: 'minenmittel', n: 'Mittel', d: '16 × 10 Felder, 28 Minen' }, { id: 'minenschwer', n: 'Schwer', d: '22 × 12 Felder, 55 Minen' },
  ] },
  { id: 'fusion', n: 'ZAHLENFUSION', sub: 'Schieben, verschmelzen, verdoppeln – schaffst du die 2048?', col: '#c084fc', sc: () => ZF, modes: [{ id: 'fusion', n: '4 × 4' }] },
  { id: 'mond', n: 'MONDLANDUNG', sub: 'Mit wenig Treibstoff sanft auf den Landeplätzen aufsetzen. Kleine Plätze zählen fünffach.', col: C.lime, sc: () => ML, modes: [{ id: 'mond', n: 'Mond' }] },
  { id: 'flug', n: 'NEONFLUG', sub: 'Ein Knopf, ein Jet, endlose Tore über der Neonstadt.', col: C.cyan, sc: () => NF, modes: [{ id: 'flug', n: 'Flug' }] },
  { id: 'ton', n: 'TONFOLGE', sub: 'Hör die Melodie und spiel sie mit den Pfeiltasten nach – jede Runde ein Ton mehr.', col: '#f472b6', sc: () => TF, modes: [{ id: 'ton', n: 'Melodie' }] },
  { id: 'rennen', n: 'NEON-RENNEN', sub: 'Ab in den Sonnenuntergang: Kurven, Hügel, Verkehr – erreich den nächsten Checkpoint.', col: '#fb7185', sc: () => RN, modes: [{ id: 'rennen', n: 'Strecke' }] },
  { id: 'licht', n: 'LICHTRENNER', sub: 'Leuchtspuren-Duell: Schneide den Gegnern den Weg ab, ohne selbst aufzuprallen.', col: C.cyan, sc: () => LR, modes: [{ id: 'licht', n: 'Arena' }] },
  { id: 'bomben', n: 'BOMBENLEGER', sub: 'Bomben legen, Kisten sprengen, drei Gegner ausschalten.', col: C.orange, sc: () => BL, modes: [{ id: 'bomben', n: 'Arena' }] },
  { id: 'flipper', n: 'FLIPPER', sub: 'Neon-Flippertisch: Triff M-I-D-N-O-X für Multiball.', col: C.pink, sc: () => FL, modes: [{ id: 'flipper', n: 'Tisch' }] },
  { id: 'blasen', n: 'BLASEN', sub: 'Zielen, schießen, drei gleiche Blasen platzen lassen.', col: '#38bdf8', sc: () => BS, modes: [{ id: 'blasen', n: 'Blasen' }] },
  { id: 'juwelen', n: 'JUWELEN', sub: 'Zwei Steine tauschen, drei in einer Reihe – zwei Minuten Zeitjagd.', col: '#c084fc', sc: () => JW, modes: [{ id: 'juwelen', n: 'Zeitjagd' }] },
  { id: 'kisten', n: 'KISTENSCHIEBER', sub: 'Zwölf Knobel-Level: Schieb alle Kisten auf die Zielfelder.', col: C.orange, sc: () => KS, modes: [{ id: 'kisten', n: 'Level' }] },
  { id: 'sudoku', n: 'SUDOKU', sub: 'Der Zahlenklassiker in drei Schwierigkeiten – jedes Rätsel neu erzeugt.', col: '#818cf8', sc: () => SD, modes: [
    { id: 'sudokuleicht', n: 'Leicht', d: '40 vorgegebene Zahlen' }, { id: 'sudokumittel', n: 'Mittel', d: '32 vorgegebene Zahlen' }, { id: 'sudokuschwer', n: 'Schwer', d: '26 vorgegebene Zahlen' },
  ] },
  { id: 'patience', n: 'PATIENCE', sub: 'Das Kartenspiel Solitär: Alle Karten nach Farbe auf die Ablagestapel.', col: '#4ade80', sc: () => PT, modes: [{ id: 'patience', n: 'Klassisch' }] },
  { id: 'wort', n: 'WORTRATEN', sub: 'Finde das Wort mit fünf Buchstaben in sechs Versuchen.', col: C.lime, sc: () => WR, modes: [{ id: 'wort', n: 'Wörter' }] },
  { id: 'farbcode', n: 'FARBCODE', sub: 'Knack die geheime Farbkombination in zehn Versuchen.', col: C.pink, sc: () => FC, modes: [{ id: 'farbcode', n: 'Code' }] },
  { id: 'vier', n: 'VIER GEWINNT', sub: 'Vier in einer Reihe – gegen den Computer in drei Stufen oder zu zweit.', col: C.gold, sc: () => VG, modes: [
    { id: 'vierleicht', n: 'Leicht', d: 'Der Computer denkt kurz nach' }, { id: 'viermittel', n: 'Mittel', d: 'Der Computer plant vier Züge voraus' }, { id: 'vierschwer', n: 'Schwer', d: 'Der Computer plant sechs Züge voraus' }, { id: 'vierduo', n: 'Zu zweit', d: 'Abwechselnd an einer Fernbedienung', nolb: true },
  ] },
  { id: 'dame', n: 'DAME', sub: 'Der Brettspiel-Klassiker gegen den Computer – mit jedem Sieg wird er stärker.', col: C.cyan, sc: () => DM, modes: [{ id: 'dame', n: 'Partie' }] },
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
  sel: 0, row: 0, btn: 0, modeSel: -1, ms: 0, tops: {}, cam: 0,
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
      else if (k === 'ok') { AU.fx('ok'); [() => APP.go(BOARD, { gi: HUB.sel }), () => APP.go(OPTS), () => HUB.quit()][HUB.btn](); }
    }
  },
  quit() { try { Android.exit(); } catch (e) {} },
  start(g, m) { HUB.modeSel = -1; APP.go(g.sc(), m.id); },
  update(dt) { HUB.cam = lerp(HUB.cam, HUB.sel, Math.min(1, dt * 9)); },
  draw() {
    drawSynth(0.5); drawLogo(205, 116);
    txt('Retro-Spiele für den Fernseher', W / 2, 268, { s: 30, w: 500, a: 'center', c: '#e9d5ff' });
    const cw = 500, ch = 330, gap = 50, y0 = 610;
    GAMES.forEach((g, i) => {
      const on = HUB.row === 0 && i === HUB.sel, s = on ? 1.06 : 1, cx = W / 2 + (i - HUB.cam) * (cw + gap), cy = y0 + ch / 2;
      if (cx < -cw || cx > W + cw) return;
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
    for (let i = 0; i < GAMES.length; i++) { X.fillStyle = i === HUB.sel ? '#fff' : 'rgba(255,255,255,.3)'; X.beginPath(); X.arc(W / 2 + (i - (GAMES.length - 1) / 2) * 22, 962, i === HUB.sel ? 6 : 4, 0, 7); X.fill(); }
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
    } else if (g.id === 'blockfall') {
      const cols = ['#22d3ee', '#facc15', '#a855f7', '#a3e635', '#f43f5e', '#60a5fa', '#fb923c'], s2 = 26;
      for (let r = 0; r < 3; r++) for (let c = 0; c < 10; c++) if ((c * 7 + r * 3) % 5 !== 0) BF.block(x0 + w / 2 - 130 + c * s2, y0 + h - 20 - (r + 1) * s2, s2, cols[(c + r) % 7]);
      const fy = y0 + 10 + ((t * 60) % (h - 110)); BF.mini('T', x0 + w / 2, fy, s2);
    } else if (g.id === 'mauerbrecher') {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) { rr(X, x0 + 30 + c * 52, y0 + 20 + r * 22, 48, 18, 5); X.fillStyle = BR.ROWC[r]; X.fill(); }
      const bx = x0 + w / 2 + Math.sin(t * 2.3) * 160, by = y0 + 110 + Math.abs(Math.sin(t * 3)) * -40; glow('#ffffff', bx, by, 22, 0.8); X.fillStyle = '#fff'; X.beginPath(); X.arc(bx, by, 7, 0, 7); X.fill();
      rr(X, x0 + w / 2 + Math.sin(t * 2.3) * 160 - 50, y0 + h - 22, 100, 12, 6); X.fillStyle = C.pink; X.fill();
    } else if (g.id === 'sternenfeuer') {
      for (let i = 0; i < 30; i++) { X.fillStyle = 'rgba(255,255,255,.6)'; X.fillRect(x0 + (i * 53) % w, y0 + ((i * 37 + t * 120) % h), 2, 6); }
      X.save(); X.scale(0.7, 0.7); SF.drawShip((x0 + w / 2 + Math.sin(t * 1.5) * 120) / 0.7, (y0 + h - 40) / 0.7, 1); X.restore();
      for (let i = 0; i < 4; i++) { const ex = x0 + 80 + i * 100 + Math.sin(t * 2 + i) * 20, ey = y0 + 45; glow(C.lime, ex, ey, 26, 0.5); X.strokeStyle = C.lime; X.lineWidth = 2; X.strokeRect(ex - 10, ey - 10, 20, 20); }
    } else if (g.id === 'entenweg') {
      X.fillStyle = '#0c4a6e'; X.fillRect(x0, y0, w, 60); X.fillStyle = '#1e1b2e'; X.fillRect(x0, y0 + 60, w, 80); X.fillStyle = '#365314'; X.fillRect(x0, y0 + 140, w, 30);
      rr(X, x0 + ((t * 80) % (w + 120)) - 120, y0 + 14, 120, 32, 14); X.fillStyle = '#a16207'; X.fill();
      rr(X, x0 + w - ((t * 140) % (w + 160)), y0 + 72, 150, 50, 10); X.fillStyle = '#fbbf24'; X.fill();
      EW.drawDuck(x0 + w / 2, y0 + 150 - Math.abs(Math.sin(t * 4)) * 10, 'up', 0.55);
    } else if (g.id === 'asteroiden') {
      for (let i = 0; i < 4; i++) { const rx = x0 + 60 + i * 120, ry = y0 + 50 + (i % 2) * 70; X.save(); X.translate(rx, ry); X.rotate(t * (0.5 + i * 0.2)); X.strokeStyle = ['#22d3ee', '#e879f9', '#a3e635', '#fb923c'][i]; X.lineWidth = 2.5; X.beginPath(); for (let k = 0; k < 9; k++) { const a = k / 9 * 6.283, r = 26 * (0.75 + ((k * 7) % 4) * 0.08); X.lineTo(Math.cos(a) * r, Math.sin(a) * r); } X.closePath(); X.stroke(); X.restore(); }
      AF.drawShip(x0 + w / 2, y0 + h / 2 + 20, t * 1.2, 0.9, true);
    } else if (g.id === 'paddle') {
      X.setLineDash([10, 10]); X.strokeStyle = 'rgba(168,85,247,.6)'; X.lineWidth = 3; X.beginPath(); X.moveTo(x0 + w / 2, y0 + 10); X.lineTo(x0 + w / 2, y0 + h - 10); X.stroke(); X.setLineDash([]);
      const bx = x0 + w / 2 + Math.sin(t * 2.2) * (w / 2 - 50), by = y0 + h / 2 + Math.sin(t * 3.1) * 55; rr(X, x0 + 20, by - 30, 12, 60, 6); X.fillStyle = C.cyan; X.fill(); rr(X, x0 + w - 32, y0 + h / 2 + Math.sin(t * 3.1 - 0.4) * 55 - 30, 12, 60, 6); X.fillStyle = C.pink; X.fill(); glow('#ffffff', bx, by, 24, 0.8); X.fillStyle = '#fff'; X.beginPath(); X.arc(bx, by, 7, 0, 7); X.fill();
    } else if (g.id === 'minen') {
      for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { const open = ((c * 3 + r * 5 + Math.floor(t)) % 7) < 3; rr(X, x0 + 20 + c * 50, y0 + 14 + r * 38, 44, 32, 6); X.fillStyle = open ? 'rgba(30,27,75,.9)' : '#5b21b6'; X.fill(); if (open && (c + r) % 3 === 0) txt(String(1 + (c + r) % 3), x0 + 42 + c * 50, y0 + 38 + r * 38, { s: 20, w: 900, a: 'center', c: ['#22d3ee', '#a3e635', '#f43f5e'][(c + r) % 3] }); if (!open && (c * r) % 5 === 1) txt('🚩', x0 + 42 + c * 50, y0 + 38 + r * 38, { s: 18, a: 'center' }); }
    } else if (g.id === 'fusion') {
      const vals = [2, 4, 8, 16, 32, 64, 128, 256, 512, 1024, 2048]; for (let i = 0; i < 4; i++) { const v = vals[(Math.floor(t * 1.5) + i * 2) % vals.length], x = x0 + 40 + i * 110; rr(X, x, y0 + 40, 96, 96, 14); X.fillStyle = ZF.COLS[v]; X.fill(); txt(String(v), x + 48, y0 + 100, { s: v > 999 ? 26 : 36, w: 900, a: 'center', c: '#fff' }); }
    } else if (g.id === 'mond') {
      X.strokeStyle = C.violet; X.lineWidth = 3; X.beginPath(); for (let i = 0; i <= 12; i++) { const yy = y0 + h - 30 - ((i * 37) % 5) * 10 * (i === 6 || i === 7 ? 0 : 1); i ? X.lineTo(x0 + i * w / 12, yy) : X.moveTo(x0, yy); } X.stroke(); X.strokeStyle = C.lime; X.lineWidth = 5; X.beginPath(); X.moveTo(x0 + w / 2, y0 + h - 30); X.lineTo(x0 + 7 * w / 12, y0 + h - 30); X.stroke();
      const ly = y0 + 30 + ((t * 30) % (h - 80)); glow('#fb923c', x0 + w / 2 + 20, ly + 26, 18, 0.9); X.fillStyle = '#e2e8f0'; X.beginPath(); X.arc(x0 + w / 2 + 20, ly, 12, 0, 7); X.fill(); X.fillStyle = '#facc15'; X.fillRect(x0 + w / 2 + 6, ly + 6, 28, 12);
    } else if (g.id === 'flug') {
      for (let i = 0; i < 3; i++) { const gx = x0 + ((i * 170 - t * 120) % (w + 100) + w + 100) % (w + 100) - 50, gy = y0 + 60 + ((i * 47) % 60); X.strokeStyle = [C.pink, C.cyan, C.violet][i]; X.lineWidth = 3; X.strokeRect(gx - 18, y0, 36, gy - y0 - 30); X.strokeRect(gx - 18, gy + 50, 36, y0 + h - gy - 50); }
      const py = y0 + h / 2 + Math.sin(t * 4) * 30; glow(C.cyan, x0 + 120, py, 30, 0.8); X.fillStyle = '#e0f2fe'; X.beginPath(); X.moveTo(x0 + 140, py); X.lineTo(x0 + 105, py - 12); X.lineTo(x0 + 112, py); X.lineTo(x0 + 105, py + 12); X.fill();
    } else if (g.id === 'ton') {
      TF.PADS.forEach((p, i) => { const on = Math.floor(t * 2.5) % 4 === i, px = x0 + w / 2 + p.x * 60, py = y0 + h / 2 + p.y * 55; X.save(); X.translate(px, py); X.rotate(Math.PI / 4); if (on) glow(p.c, 0, 0, 70, 0.6); rr(X, -24, -24, 48, 48, 10); X.fillStyle = on ? p.c : mixHex(p.c, '#0b0520', 0.7); X.fill(); X.restore(); });
    } else if (g.id === 'rennen') {
      const hz = y0 + 70; X.fillStyle = '#5b1366'; X.fillRect(x0, y0, w, 70); X.fillStyle = '#facc15'; X.beginPath(); X.arc(x0 + w / 2, hz, 40, Math.PI, 0); X.fill(); X.fillStyle = '#12062a'; X.fillRect(x0, hz, w, h - 70);
      for (let i = 0; i < 10; i++) { const z = ((i + t * 3) % 10) / 10, y = hz + z * z * (h - 70), ww = 20 + z * z * 200; X.fillStyle = i % 2 ? '#f472b6' : '#1e1b3a'; X.fillRect(x0 + w / 2 - ww, y, ww * 2, 3 + z * 8); }
      X.strokeStyle = '#22d3ee'; X.lineWidth = 2; X.beginPath(); X.moveTo(x0 + w / 2 - 20, hz); X.lineTo(x0 + w / 2 - 200, y0 + h); X.moveTo(x0 + w / 2 + 20, hz); X.lineTo(x0 + w / 2 + 200, y0 + h); X.stroke(); RN.car(x0 + w / 2 + Math.sin(t * 2) * 30, y0 + h - 8, 120, '#ec4899');
    } else if (g.id === 'licht') {
      const cols = ['#22d3ee', '#ec4899', '#a3e635']; cols.forEach((col, i) => { X.strokeStyle = col; X.lineWidth = 5; X.shadowColor = col; X.shadowBlur = 10; X.beginPath(); const len = ((t * 120 + i * 90) % 520); X.moveTo(x0 + 30, y0 + 30 + i * 50); X.lineTo(x0 + 30 + Math.min(len, 300), y0 + 30 + i * 50); if (len > 300) X.lineTo(x0 + 330, y0 + 30 + i * 50 + Math.min(80, len - 300)); X.stroke(); X.shadowBlur = 0; });
    } else if (g.id === 'bomben') {
      for (let r = 0; r < 4; r++) for (let c = 0; c < 9; c++) { const x = x0 + 18 + c * 50, y = y0 + 12 + r * 40; if (r % 2 && c % 2) { X.fillStyle = '#312e81'; X.fillRect(x, y, 46, 36); } else if ((r * 3 + c) % 4 === 0) { X.fillStyle = '#7c2d12'; X.fillRect(x + 3, y + 3, 40, 30); } }
      X.fillStyle = C.cyan; X.beginPath(); X.arc(x0 + 68, y0 + 112, 16, 0, 7); X.fill(); X.fillStyle = '#0b0520'; X.beginPath(); X.arc(x0 + 168, y0 + 112, 15, 0, 7); X.fill(); glow('#fde047', x0 + 178, y0 + 98, 12, Math.random()); if (Math.sin(t * 3) > 0.5) { glow('#fb923c', x0 + 168, y0 + 112, 60, 0.8); }
    } else if (g.id === 'flipper') {
      X.strokeStyle = C.cyan; X.lineWidth = 3; X.beginPath(); X.ellipse(x0 + w / 2, y0 + 60, 180, 60, 0, Math.PI, 0); X.stroke(); [[180, 60], [280, 60], [230, 100]].forEach(([bx, by]) => { glow(C.pink, x0 + bx, y0 + by, 30, 0.6); X.strokeStyle = C.pink; X.beginPath(); X.arc(x0 + bx, y0 + by, 16, 0, 7); X.stroke(); });
      const a = Math.sin(t * 4) > 0 ? -0.4 : 0.4; X.strokeStyle = '#fff'; X.lineWidth = 10; X.beginPath(); X.moveTo(x0 + 150, y0 + 150); X.lineTo(x0 + 150 + Math.cos(a) * 70, y0 + 150 + Math.sin(a) * 70); X.moveTo(x0 + 310, y0 + 150); X.lineTo(x0 + 310 - Math.cos(a) * 70, y0 + 150 + Math.sin(a) * 70); X.stroke(); glow('#fff', x0 + w / 2 + Math.sin(t * 2) * 80, y0 + 90 + Math.cos(t * 3) * 40, 16, 1);
    } else if (g.id === 'blasen') {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) BS.bubble(x0 + 40 + c * 48 + (r % 2) * 24, y0 + 26 + r * 40, (c * 3 + r * 5) % 5, 22);
      BS.bubble(x0 + w / 2, y0 + h - 30, Math.floor(t) % 5, 22);
    } else if (g.id === 'juwelen') {
      for (let r = 0; r < 2; r++) for (let c = 0; c < 6; c++) JW.gem(x0 + 50 + c * 76, y0 + 50 + r * 76 + (r === 0 && c === 2 ? Math.sin(t * 4) * 6 : 0), (c + r * 2) % 6, 0.8);
    } else if (g.id === 'kisten') {
      for (let c = 0; c < 6; c++) { X.fillStyle = '#312e81'; X.fillRect(x0 + 40 + c * 70, y0 + 20, 64, 30); X.fillRect(x0 + 40 + c * 70, y0 + h - 50, 64, 30); }
      const bx = x0 + 120 + ((t * 40) % 160); X.fillStyle = '#fb923c'; X.fillRect(bx, y0 + 70, 60, 60); X.fillStyle = C.cyan; X.beginPath(); X.arc(bx - 34, y0 + 100, 22, 0, 7); X.fill(); X.strokeStyle = C.pink; X.lineWidth = 3; X.beginPath(); X.arc(x0 + 340, y0 + 100, 14, 0, 7); X.stroke();
    } else if (g.id === 'sudoku') {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 9; c++) { const v = (r * 3 + c + Math.floor(t)) % 9 + 1; if ((r * 7 + c * 3) % 4 === 0) continue; txt(String(v), x0 + 38 + c * 48, y0 + 50 + r * 46, { s: 30, w: (r + c) % 3 ? 600 : 900, a: 'center', c: (r + c) % 3 ? C.cyan : '#fff' }); }
    } else if (g.id === 'patience') {
      for (let i = 0; i < 4; i++) { X.save(); X.translate(x0 + 70 + i * 100, y0 + 30 + Math.sin(t * 2 + i) * 6); X.scale(0.5, 0.5); PT.card({ s: i, r: (i * 4 + 12) % 13, up: true }, 0, 0); X.restore(); }
    } else if (g.id === 'wort') {
      const word = 'MIDNOX'.slice(0, 5), col = ['#16a34a', '#ca8a04', '#334155', '#16a34a', '#16a34a']; for (let i = 0; i < 5; i++) { rr(X, x0 + 40 + i * 86, y0 + 50, 76, 76, 10); X.fillStyle = Math.floor(t * 2) % 6 > i ? col[i] : 'rgba(20,16,50,.9)'; X.fill(); txt('NEONS'[i], x0 + 78 + i * 86, y0 + 104, { s: 44, w: 900, a: 'center', c: '#fff' }); }
    } else if (g.id === 'farbcode') {
      for (let r = 0; r < 3; r++) for (let i = 0; i < 4; i++) FC.peg(x0 + 80 + i * 70, y0 + 40 + r * 52, (i * 2 + r + Math.floor(t)) % 6, 18);
    } else if (g.id === 'vier') {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 7; c++) { const v = (r === 2 && c < 4) || (r === 1 && c % 3 === 1); X.fillStyle = v ? (c % 2 ? C.pink : C.gold) : '#05060f'; X.beginPath(); X.arc(x0 + 50 + c * 60, y0 + 40 + r * 52, 22, 0, 7); X.fill(); }
    } else if (g.id === 'dame') {
      for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) { X.fillStyle = (r + c) % 2 ? '#2a1d5c' : '#d8d2f5'; X.fillRect(x0 + 40 + c * 52, y0 + 20 + r * 50, 52, 50); if ((r + c) % 2 && r !== 1) { X.fillStyle = r ? C.cyan : C.pink; X.beginPath(); X.arc(x0 + 66 + c * 52, y0 + 45 + r * 50, 18, 0, 7); X.fill(); } }
    } else if (g.id === 'memory') {
      for (let i = 0; i < 6; i++) { const cx2 = x0 + 50 + i * 72, cy2 = y0 + h / 2, open = Math.sin(t * 2 + i * 1.3) > 0.4; rr(X, cx2 - 30, cy2 - 40, 60, 80, 10); X.fillStyle = open ? '#f5f3ff' : '#7c3aed'; X.fill(); if (open) txt(MM.MOT[i], cx2, cy2 + 14, { s: 34, a: 'center' }); }
    }
  },
};
function wrap(s, x0, y0, mw, lh) { const words = s.split(' '); let line = '', y = y0; for (const w of words) { const t = line ? line + ' ' + w : w; if (X.measureText(t).width > mw && line) { X.fillText(line, x0, y); line = w; y += lh; } else line = t; } if (line) X.fillText(line, x0, y); }

// ---------------------------------------------------------------- Bestenliste
const BOARD = {
  gi: 0, mi: 0, list: null, loading: false,
  ids() { const r = []; GAMES.forEach(g => g.modes.forEach(m => { if (!m.nolb) r.push({ g, m }); })); return r; },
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
    a.sent = true; if (a.nolb) { OVER.list = []; return; }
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
    else if (k === 'ok') { AU.fx('ok'); if (OVER.sel === 0) APP.go(GAMES.find(g => g.id === OVER.a.game).sc(), OVER.a.id); else APP.go(HUB); }
    else if (k === 'back') { AU.fx('back'); APP.go(HUB); }
  },
  update(dt) { OVER.t += dt; },
  draw() {
    drawSynth(0.15); X.fillStyle = 'rgba(5,6,15,.62)'; X.fillRect(0, 0, W, H);
    const a = OVER.a, g = GAMES.find(x => x.id === a.game);
    txt(a.title || 'GAME OVER', W / 2, 170, { s: 110, w: 900, a: 'center', c: '#fff', glow: C.pink, gb: 40 });
    txt(g.n + (a.mode ? ' · ' + a.mode : ''), W / 2, 230, { s: 32, w: 700, a: 'center', c: g.col });
    if (!a.nolb) txt(fmt(a.score * Math.min(1, OVER.t * 1.5)), W / 2, 350, { s: 120, w: 900, a: 'center', c: C.gold, glow: '#f59e0b', gb: 30 });
    if (!a.nolb) txt(OVER.rec ? '🏆 Neuer Rekord auf diesem Gerät!' : 'Rekord: ' + fmt(BEST.get(a.id)), W / 2, 410, { s: 32, w: 700, a: 'center', c: OVER.rec ? C.gold : C.mute });
    if (a.info && !a.nolb) txt(a.info, W / 2, 455, { s: 26, w: 500, a: 'center', c: '#e9d5ff' });
    if (a.nolb) { txt(a.info || '', W / 2, 600, { s: 56, w: 900, a: 'center', c: '#fff' }); } else { const x0 = W / 2 - 430, y0 = 490; rr(X, x0, y0, 860, 400, 26); X.fillStyle = 'rgba(14,10,36,.9)'; X.fill(); X.strokeStyle = 'rgba(168,85,247,.5)'; X.lineWidth = 2; X.stroke();
    txt('🌐 Online-Bestenliste' + (OVER.rank ? ' · du bist Platz ' + OVER.rank + '!' : ''), x0 + 40, y0 + 55, { s: 30, w: 800, c: '#f5d0fe' });
    const me = META.get('arc_name', '');
    if (OVER.list === undefined) txt('wird gesendet …', W / 2, y0 + 220, { s: 30, a: 'center', c: C.mute });
    else if (!OVER.list || !OVER.list.length) txt(OVER.list ? 'Noch keine Einträge' : 'gerade nicht erreichbar', W / 2, y0 + 220, { s: 30, a: 'center', c: C.mute });
    else OVER.list.slice(0, 6).forEach((e, i) => { const y = y0 + 110 + i * 48; txt((i + 1) + '. ' + e.name, x0 + 60, y, { s: 30, w: e.name === me ? 900 : 600, c: e.name === me ? C.pink : '#fff' }); txt(fmt(e.score), x0 + 800, y, { s: 30, w: 800, a: 'right', c: g.col }); }); }
    ['↻ Nochmal spielen', '⌂ Zum Menü'].forEach((b, i) => { const on = OVER.sel === i, bx = W / 2 - 330 + i * 340; rr(X, bx, 930, 320, 74, 37); X.fillStyle = on ? '#db2777' : 'rgba(30,20,70,.9)'; X.fill(); X.strokeStyle = '#fbcfe8'; X.lineWidth = 2; X.stroke(); txt(b, bx + 160, 979, { s: 30, w: on ? 900 : 600, a: 'center', c: '#fff' }); });
    drawScan();
  },
};
