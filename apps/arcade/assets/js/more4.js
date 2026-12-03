// midnox Arcade – JUWELENTAUSCH, KISTENSCHIEBER, SUDOKU
'use strict';

// ================================================================ JUWELENTAUSCH: drei in einer Reihe
const JW = {
  N: 8, CS: 108, OX: 528, OY: 120, TYPES: [['#f43f5e', 'circle'], ['#22d3ee', 'diamond'], ['#a3e635', 'square'], ['#facc15', 'tri'], ['#a855f7', 'hex'], ['#fb923c', 'star']],
  enter() {
    const G = JW; G.g = []; for (let y = 0; y < G.N; y++) { G.g.push([]); for (let x = 0; x < G.N; x++) { let t; do t = Math.floor(Math.random() * 6); while ((x > 1 && G.g[y][x - 1].t === t && G.g[y][x - 2].t === t) || (y > 1 && G.g[y - 1][x].t === t && G.g[y - 2][x].t === t)); G.g[y].push({ t, y: y - 10, sp: 0 }); } }
    G.cx = 3; G.cy = 3; G.sel = false; G.score = 0; G.time = 120; G.busy = 0; G.combo = 0; G.paused = false; G.psel = 0; G.end = 0; G.idle = 0; G.hint = null; G.swapBack = null;
    AU.play('calm');
  },
  key(k) {
    const G = JW; if (pauseKey(G, k)) return; if (G.end) return; G.idle = 0; G.hint = null;
    const D = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[k];
    if (k === 'ok') { G.sel = !G.sel; AU.fx(G.sel ? 'ok' : 'back'); return; }
    if (!D) return;
    if (G.sel && !G.busy) { const nx = G.cx + D[0], ny = G.cy + D[1]; if (nx < 0 || ny < 0 || nx >= G.N || ny >= G.N) return; G.sel = false; G.trySwap(G.cx, G.cy, nx, ny); G.cx = nx; G.cy = ny; return; }
    G.cx = clamp(G.cx + D[0], 0, G.N - 1); G.cy = clamp(G.cy + D[1], 0, G.N - 1); AU.fx('tick');
  },
  pause(on) { JW.paused = on; },
  swap(a, b, c, d) { const G = JW, t = G.g[b][a]; G.g[b][a] = G.g[d][c]; G.g[d][c] = t; },
  trySwap(a, b, c, d) { const G = JW; G.swap(a, b, c, d); G.combo = 0; if (!G.matches().length) { G.swap(a, b, c, d); AU.fx('miss'); FX.shake = 4; return; } AU.fx('rot'); G.made = [c, d]; G.resolve(); },
  matches() {
    const G = JW, out = [];
    for (let y = 0; y < G.N; y++) for (let x = 0; x < G.N;) { let e = x; while (e + 1 < G.N && G.g[y][e + 1] && G.g[y][x] && G.g[y][e + 1].t === G.g[y][x].t) e++; if (e - x >= 2) out.push({ cells: Array.from({ length: e - x + 1 }, (_, i) => [x + i, y]) }); x = e + 1; }
    for (let x = 0; x < G.N; x++) for (let y = 0; y < G.N;) { let e = y; while (e + 1 < G.N && G.g[e + 1][x] && G.g[y][x] && G.g[e + 1][x].t === G.g[y][x].t) e++; if (e - y >= 2) out.push({ cells: Array.from({ length: e - y + 1 }, (_, i) => [x, y + i]) }); y = e + 1; }
    return out;
  },
  resolve() {
    const G = JW, ms = G.matches(); if (!ms.length) { G.busy = 0; if (!G.findMove()) G.shuffle(); return; }
    G.combo++; const kill = new Set(); let line = null;
    for (const m of ms) { m.cells.forEach(([x, y]) => kill.add(x + ',' + y)); if (m.cells.length >= 4 && G.made) line = { at: G.made, t: G.g[G.made[1]][G.made[0]].t }; }
    // Spezialsteine lösen ganze Reihe und Spalte aus
    for (const k of Array.from(kill)) { const [x, y] = k.split(',').map(Number), gm = G.g[y][x]; if (gm && gm.line) for (let i = 0; i < G.N; i++) { kill.add(i + ',' + y); kill.add(x + ',' + i); } }
    const pts = kill.size * 10 * G.combo; G.score += pts;
    for (const k of kill) { const [x, y] = k.split(',').map(Number), gm = G.g[y][x]; if (!gm) continue; const [px, py] = G.px(x, y); FX.burst(px, py, G.TYPES[gm.t][0], 8, 260); G.g[y][x] = null; }
    if (line && !G.g[line.at[1]][line.at[0]]) G.g[line.at[1]][line.at[0]] = { t: line.t, y: line.at[1], line: true };
    AU.fx('line', Math.min(3, G.combo - 1)); FX.float('+' + pts + (G.combo > 1 ? '  KETTE ×' + G.combo : ''), W / 2, 90 + 0, G.combo > 1 ? C.gold : '#fff', 40);
    if (G.combo > 2) G.time = Math.min(120, G.time + 2);
    // nachrutschen
    for (let x = 0; x < G.N; x++) { const col = []; for (let y = G.N - 1; y >= 0; y--) if (G.g[y][x]) col.push(G.g[y][x]); for (let y = G.N - 1, i = 0; y >= 0; y--, i++) { if (i < col.length) G.g[y][x] = col[i]; else G.g[y][x] = { t: Math.floor(Math.random() * 6), y: -1 - (i - col.length), sp: 0 }; } }
    G.made = null; G.busy = 0.35;
  },
  findMove() { const G = JW; for (let y = 0; y < G.N; y++) for (let x = 0; x < G.N; x++) for (const [dx, dy] of [[1, 0], [0, 1]]) { const nx = x + dx, ny = y + dy; if (nx >= G.N || ny >= G.N) continue; G.swap(x, y, nx, ny); const ok = G.matches().length; G.swap(x, y, nx, ny); if (ok) return [x, y, nx, ny]; } return null; },
  shuffle() { const G = JW; FX.float('NEU GEMISCHT', W / 2, 540, C.cyan, 56); do { const all = G.g.flat(); all.sort(() => Math.random() - 0.5); for (let y = 0; y < G.N; y++) for (let x = 0; x < G.N; x++) G.g[y][x] = all[y * G.N + x]; } while (G.matches().length || !G.findMove()); },
  px(x, y) { return [JW.OX + x * JW.CS + JW.CS / 2, JW.OY + y * JW.CS + JW.CS / 2]; },
  update(dt) {
    const G = JW; if (G.paused) return;
    for (let y = 0; y < G.N; y++) for (let x = 0; x < G.N; x++) { const gm = G.g[y][x]; if (!gm) continue; if (gm.y < y) { gm.sp = (gm.sp || 0) + 40 * dt; gm.y = Math.min(y, gm.y + gm.sp * dt); } else { gm.y = y; gm.sp = 0; } }
    if (G.end) { G.end += dt; if (G.end > 2) APP.go(OVER, { game: 'juwelen', id: 'juwelen', score: G.score, info: 'Zeitjagd vorbei' }); return; }
    G.time -= dt; if (G.time <= 0) { G.time = 0; G.end = 0.001; AU.fx('over'); return; }
    if (G.busy > 0) { G.busy -= dt; const settled = G.g.every((r, y) => r.every(gm => gm && Math.abs(gm.y - y) < 0.01)); if (G.busy <= 0 && settled) G.resolve(); else if (G.busy <= 0) G.busy = 0.05; }
    G.idle += dt; if (G.idle > 7 && !G.hint) G.hint = G.findMove();
  },
  gem(x, y, t, s, line) {
    const [col, sh] = JW.TYPES[t]; X.save(); X.translate(x, y); X.scale(s, s);
    X.globalCompositeOperation = 'lighter'; glow(col, 0, 0, 60, 0.25); X.globalCompositeOperation = 'source-over';
    X.beginPath();
    if (sh === 'circle') X.arc(0, 0, 36, 0, 7);
    else if (sh === 'diamond') { X.moveTo(0, -42); X.lineTo(36, 0); X.lineTo(0, 42); X.lineTo(-36, 0); }
    else if (sh === 'square') rr(X, -33, -33, 66, 66, 12);
    else if (sh === 'tri') { X.moveTo(0, -40); X.lineTo(40, 32); X.lineTo(-40, 32); }
    else if (sh === 'hex') for (let i = 0; i < 6; i++) X.lineTo(Math.cos(i / 6 * 6.283) * 38, Math.sin(i / 6 * 6.283) * 38);
    else for (let i = 0; i < 10; i++) { const r = i % 2 ? 18 : 40, a = -Math.PI / 2 + i / 10 * 6.283; X.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
    X.closePath(); const g = X.createLinearGradient(-30, -40, 30, 40); g.addColorStop(0, '#ffffff'); g.addColorStop(0.35, col); g.addColorStop(1, mixHex(col, '#0b0520', 0.55)); X.fillStyle = g; X.fill(); X.strokeStyle = 'rgba(255,255,255,.7)'; X.lineWidth = 2; X.stroke();
    if (line) { X.strokeStyle = '#fff'; X.lineWidth = 5; X.beginPath(); X.moveTo(-26, 0); X.lineTo(26, 0); X.moveTo(0, -26); X.lineTo(0, 26); X.stroke(); }
    X.restore();
  },
  draw() {
    const G = JW, cs = G.CS;
    drawSynth(0.15); X.fillStyle = 'rgba(5,6,15,.6)'; X.fillRect(0, 0, W, H);
    rr(X, G.OX - 14, G.OY - 14, G.N * cs + 28, G.N * cs + 28, 24); X.fillStyle = 'rgba(14,10,36,.9)'; X.fill(); X.strokeStyle = C.violet; X.lineWidth = 3; X.shadowColor = C.violet; X.shadowBlur = 22; X.stroke(); X.shadowBlur = 0;
    for (let y = 0; y < G.N; y++) for (let x = 0; x < G.N; x++) { if ((x + y) % 2) { X.fillStyle = 'rgba(255,255,255,.03)'; X.fillRect(G.OX + x * cs, G.OY + y * cs, cs, cs); } }
    X.save(); X.beginPath(); X.rect(G.OX, G.OY, G.N * cs, G.N * cs); X.clip();
    for (let y = 0; y < G.N; y++) for (let x = 0; x < G.N; x++) { const gm = G.g[y][x]; if (!gm) continue; const [px] = G.px(x, 0), py = G.OY + gm.y * cs + cs / 2; const h = G.hint && ((G.hint[0] === x && G.hint[1] === y) || (G.hint[2] === x && G.hint[3] === y)); G.gem(px, py, gm.t, h ? 1 + Math.sin(APP.t * 8) * 0.1 : 1, gm.line); }
    X.restore();
    const [sx, sy] = G.px(G.cx, G.cy); X.strokeStyle = G.sel ? C.gold : '#fff'; X.lineWidth = G.sel ? 6 : 4; X.shadowColor = X.strokeStyle; X.shadowBlur = 20; rr(X, sx - cs / 2 + 4, sy - cs / 2 + 4, cs - 8, cs - 8, 16); X.stroke(); X.shadowBlur = 0;
    if (G.sel) for (const [dx, dy, a] of [[1, 0, '▶'], [-1, 0, '◀'], [0, 1, '▼'], [0, -1, '▲']]) txt(a, sx + dx * 66, sy + dy * 66 + 10, { s: 26, w: 900, a: 'center', c: C.gold });
    FX.draw();
    txt('JUWELEN', 80, 130, { s: 52, w: 900, c: '#fff', glow: C.violet }); statBlock(80, 220, 'PUNKTE', fmt(G.score), C.gold); statBlock(80, 340, 'REKORD', fmt(Math.max(G.score, BEST.get('juwelen'))), C.mute, 32);
    txt('ZEIT', 80, 470, { s: 22, w: 700, c: C.mute }); txt(Math.ceil(G.time) + ' s', 80, 540, { s: 64, w: 900, c: G.time < 15 ? C.pink : '#fff' });
    txt('OK wählt einen Stein,', 1440, 880, { s: 24, w: 600, c: '#e9d5ff' }); txt('dann Pfeil = tauschen', 1440, 914, { s: 24, w: 600, c: '#e9d5ff' }); txt('4 in einer Reihe = Kreuzstein', 1440, 960, { s: 22, w: 500, c: C.mute }); txt('Ketten geben Extrazeit', 1440, 992, { s: 22, w: 500, c: C.mute });
    if (G.end) txt('ZEIT UM!', W / 2, 560, { s: 100, w: 900, a: 'center', c: '#fff', glow: C.pink, gb: 40 });
    pauseDraw(G); drawScan();
  },
};

// ================================================================ KISTENSCHIEBER: Kisten auf die Zielfelder
const KS_LEVELS = ["#######\n#@ $ .#\n#######", "######\n#    #\n#@$$ #\n#  ..#\n######", "#######\n#     #\n# $#$ #\n#@ .. #\n#######", "########\n#  .   #\n# $$$  #\n#@ ..  #\n########", "  #####\n###   #\n#  $# #\n# .$ .#\n#@ ## #\n#     #\n#######", "#######\n#. .  #\n# $$  #\n#  @  #\n#  $ .#\n#     #\n#######", "########\n#   #  #\n# $ $  #\n#  ##$ #\n#  . . #\n#@   . #\n########", "  ######\n  #  . #\n### $$ #\n#  .#  #\n# $  . #\n#@ #   #\n########", "#########\n#   #   #\n# $ . $ #\n#  ###  #\n#. $@  .#\n#       #\n#########", "########\n#.     #\n#.$ $ @#\n#.$ $  #\n#.     #\n########", "  #######\n###  .  #\n#  $ #$ #\n# #. $. #\n#@  ##  #\n#########", "##########\n#   ##   #\n# $    $ #\n#  .  .  #\n#  .  .  #\n# $    $ #\n#@  ##   #\n##########"];
const KS = {
  enter() { const G = KS; G.lv = 0; G.score = 0; G.paused = false; G.psel = 0; G.load(); AU.play('calm'); },
  load() {
    const G = KS, rows = KS_LEVELS[G.lv].split('\n'); G.H = rows.length; G.W = Math.max(...rows.map(r => r.length)); G.wall = new Set(); G.goal = new Set(); G.box = []; G.moves = 0; G.hist = []; G.done = 0;
    rows.forEach((r, y) => { for (let x = 0; x < G.W; x++) { const c = r[x] || ' ', k = x + ',' + y; if (c === '#') G.wall.add(k); if ('.*+'.includes(c)) G.goal.add(k); if ('$*'.includes(c)) G.box.push({ x, y, dx: x, dy: y }); if ('@+'.includes(c)) G.p = { x, y, dx: x, dy: y, face: [0, 1] }; } });
    G.cs = Math.min(110, Math.floor(Math.min(1300 / G.W, 820 / G.H))); G.ox = (W - G.W * G.cs) / 2; G.oy = 170 + (840 - G.H * G.cs) / 2;
  },
  key(k) {
    const G = KS; if (pauseKey(G, k)) return; if (G.done) return;
    if (k === 'rew') { const h = G.hist.pop(); if (h) { G.p.x = h.p[0]; G.p.y = h.p[1]; G.box.forEach((b, i) => { b.x = h.b[i][0]; b.y = h.b[i][1]; }); G.moves = Math.max(0, G.moves - 1); AU.fx('back'); } return; }
    if (k === 'ff') { G.load(); AU.fx('back'); return; }
    const D = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[k]; if (!D) return;
    const nx = G.p.x + D[0], ny = G.p.y + D[1]; G.p.face = D; if (G.wall.has(nx + ',' + ny)) return;
    const b = G.box.find(b => b.x === nx && b.y === ny);
    if (b) { const bx = nx + D[0], by = ny + D[1]; if (G.wall.has(bx + ',' + by) || G.box.some(o => o.x === bx && o.y === by)) { AU.fx('bounce'); return; } G.hist.push({ p: [G.p.x, G.p.y], b: G.box.map(o => [o.x, o.y]) }); b.x = bx; b.y = by; AU.fx(G.goal.has(bx + ',' + by) ? 'item' : 'drop'); }
    else G.hist.push({ p: [G.p.x, G.p.y], b: G.box.map(o => [o.x, o.y]) });
    G.p.x = nx; G.p.y = ny; G.moves++;
    if (G.box.every(o => G.goal.has(o.x + ',' + o.y))) { G.done = 0.001; const pts = Math.max(100, 1000 - G.moves * 10) + G.lv * 100; G.score += pts; AU.fx('level'); FX.float('GESCHAFFT! +' + pts, W / 2, 500, C.gold, 60); }
  },
  pause(on) { KS.paused = on; },
  update(dt) {
    const G = KS; if (G.paused) return;
    const ease = o => { o.dx = lerp(o.dx, o.x, Math.min(1, dt * 18)); o.dy = lerp(o.dy, o.y, Math.min(1, dt * 18)); };
    ease(G.p); G.box.forEach(ease);
    if (G.done) { G.done += dt; if (G.done > 1.8) { if (G.lv + 1 >= KS_LEVELS.length) APP.go(OVER, { game: 'kisten', id: 'kisten', score: G.score, info: 'Alle ' + KS_LEVELS.length + ' Level gelöst!', title: 'GESCHAFFT!' }); else { G.lv++; G.load(); } } }
  },
  draw() {
    const G = KS, cs = G.cs;
    drawBackdrop('#0f172a');
    for (let y = 0; y < G.H; y++) for (let x = 0; x < G.W; x++) { const k = x + ',' + y, x0 = G.ox + x * cs, y0 = G.oy + y * cs;
      if (G.wall.has(k)) { rr(X, x0 + 2, y0 + 2, cs - 4, cs - 4, 10); X.fillStyle = '#312e81'; X.fill(); X.strokeStyle = '#818cf8'; X.lineWidth = 2; X.stroke(); }
      else { X.fillStyle = (x + y) % 2 ? '#16133a' : '#1a1642'; X.fillRect(x0, y0, cs, cs); }
      if (G.goal.has(k)) { glow(C.pink, x0 + cs / 2, y0 + cs / 2, cs * 0.5, 0.5); X.strokeStyle = C.pink; X.lineWidth = 4; X.beginPath(); X.arc(x0 + cs / 2, y0 + cs / 2, cs * 0.2, 0, 7); X.stroke(); } }
    for (const b of G.box) { const on = G.goal.has(b.x + ',' + b.y), x0 = G.ox + b.dx * cs, y0 = G.oy + b.dy * cs; if (on) { X.globalCompositeOperation = 'lighter'; glow(C.lime, x0 + cs / 2, y0 + cs / 2, cs * 0.9, 0.5); X.globalCompositeOperation = 'source-over'; } rr(X, x0 + 8, y0 + 8, cs - 16, cs - 16, 10); const g = X.createLinearGradient(x0, y0, x0, y0 + cs); g.addColorStop(0, on ? '#a3e635' : '#fb923c'); g.addColorStop(1, on ? '#3f6212' : '#7c2d12'); X.fillStyle = g; X.fill(); X.strokeStyle = 'rgba(255,255,255,.7)'; X.lineWidth = 3; X.stroke(); X.strokeStyle = 'rgba(0,0,0,.3)'; X.beginPath(); X.moveTo(x0 + 16, y0 + 16); X.lineTo(x0 + cs - 16, y0 + cs - 16); X.moveTo(x0 + cs - 16, y0 + 16); X.lineTo(x0 + 16, y0 + cs - 16); X.stroke(); }
    const px = G.ox + G.p.dx * cs + cs / 2, py = G.oy + G.p.dy * cs + cs / 2; X.globalCompositeOperation = 'lighter'; glow(C.cyan, px, py, cs * 0.8, 0.5); X.globalCompositeOperation = 'source-over'; X.fillStyle = C.cyan; X.beginPath(); X.arc(px, py, cs * 0.3, 0, 7); X.fill(); X.fillStyle = '#0b0520'; for (const s of [-1, 1]) { X.beginPath(); X.arc(px + G.p.face[0] * cs * 0.08 + -G.p.face[1] * cs * 0.1 * s, py + G.p.face[1] * cs * 0.08 + G.p.face[0] * cs * 0.1 * s, cs * 0.05, 0, 7); X.fill(); }
    FX.draw();
    txt('KISTENSCHIEBER', W / 2, 80, { s: 52, w: 900, a: 'center', c: '#fff', glow: C.orange });
    txt('LEVEL ' + (G.lv + 1) + ' / ' + KS_LEVELS.length + '   ·   ' + G.moves + ' Züge   ·   ' + fmt(G.score) + ' Punkte', W / 2, 132, { s: 30, w: 800, a: 'center', c: C.gold });
    txt('◀ ▶ ▲ ▼ laufen und schieben · ⏪ Zug zurück · ⏩ Level neu', W / 2, H - 18, { s: 22, w: 500, a: 'center', c: 'rgba(233,213,255,.55)' });
    pauseDraw(G); drawScan();
  },
};

// ================================================================ SUDOKU
const SD = {
  DIFF: { sudokuleicht: [40, 'Leicht', 3000], sudokumittel: [32, 'Mittel', 6000], sudokuschwer: [26, 'Schwer', 10000] },
  enter(mode) {
    const G = SD; G.mode = mode || 'sudokuleicht'; const d = G.DIFF[G.mode]; G.base = d[2];
    G.sol = G.full(); G.puz = G.sol.slice(); const order = [...Array(81).keys()].sort(() => Math.random() - 0.5); let clues = 81;
    for (const i of order) { if (clues <= d[0]) break; const v = G.puz[i]; G.puz[i] = 0; if (G.count(G.puz.slice(), 2) !== 1) G.puz[i] = v; else clues--; }
    G.giv = G.puz.map(v => v > 0); G.cur = 40; G.pick = -1; G.pv = 5; G.err = 0; G.time = 0; G.paused = false; G.psel = 0; G.end = 0; G.wrong = new Set(); AU.play('calm');
  },
  ok(b, i, v) { const r = Math.floor(i / 9), c = i % 9; for (let k = 0; k < 9; k++) { if (b[r * 9 + k] === v || b[k * 9 + c] === v) return false; } const br = r - r % 3, bc = c - c % 3; for (let y = 0; y < 3; y++) for (let x = 0; x < 3; x++) if (b[(br + y) * 9 + bc + x] === v) return false; return true; },
  full() { const b = Array(81).fill(0), go = i => { if (i === 81) return true; const vs = [1, 2, 3, 4, 5, 6, 7, 8, 9].sort(() => Math.random() - 0.5); for (const v of vs) if (SD.ok(b, i, v)) { b[i] = v; if (go(i + 1)) return true; b[i] = 0; } return false; }; go(0); return b; },
  count(b, lim) { let n = 0; const go = () => { let i = b.indexOf(0); if (i < 0) { n++; return n >= lim; } for (let v = 1; v <= 9; v++) if (SD.ok(b, i, v)) { b[i] = v; if (go()) return true; b[i] = 0; } return false; }; go(); return n; },
  key(k) {
    const G = SD;
    if (G.pick >= 0) { if (k === 'left') G.pv = (G.pv + 9) % 10; else if (k === 'right') G.pv = (G.pv + 1) % 10; else if (k === 'ok') { G.place(G.pick, G.pv); G.pick = -1; } else if (k === 'back' || k === 'up' || k === 'down') G.pick = -1; AU.fx('tick'); return; }
    if (pauseKey(G, k, G.mode)) return; if (G.end) return;
    const r = Math.floor(G.cur / 9), c = G.cur % 9;
    if (k === 'left') G.cur = r * 9 + (c + 8) % 9; else if (k === 'right') G.cur = r * 9 + (c + 1) % 9; else if (k === 'up') G.cur = ((r + 8) % 9) * 9 + c; else if (k === 'down') G.cur = ((r + 1) % 9) * 9 + c;
    else if (k === 'ok') { if (G.giv[G.cur]) { AU.fx('back'); return; } G.pick = G.cur; G.pv = G.puz[G.cur] || 1; AU.fx('ok'); return; }
    AU.fx('tick');
  },
  place(i, v) {
    const G = SD; G.wrong.delete(i);
    if (v === 0) { G.puz[i] = 0; return; }
    G.puz[i] = v;
    if (G.sol[i] !== v) { G.err++; G.wrong.add(i); AU.fx('miss'); FX.shake = 6; if (G.err >= 3) { G.end = 0.001; AU.fx('over'); } return; }
    AU.fx('flip'); const [x, y] = G.pos(i); FX.burst(x, y, C.cyan, 6, 160, 0.4);
    if (G.puz.every((p, j) => p === G.sol[j])) { G.end = 0.001; AU.fx('level'); FX.float('GELÖST!', W / 2, 540, C.gold, 80); }
  },
  pause(on) { SD.paused = on; },
  pos(i) { const cs = 100, ox = (W - 900) / 2, oy = 120; return [ox + (i % 9) * cs + cs / 2, oy + Math.floor(i / 9) * cs + cs / 2]; },
  update(dt) {
    const G = SD; if (G.paused || G.pick >= 0) return;
    if (G.end) { G.end += dt; if (G.end > 2) { const won = G.err < 3; APP.go(OVER, { game: 'sudoku', id: G.mode, mode: G.DIFF[G.mode][1], score: won ? Math.max(200, Math.round(G.base - G.time * G.base / 1800) - G.err * 200) : 0, info: won ? 'Gelöst in ' + Math.floor(G.time / 60) + ':' + String(Math.floor(G.time % 60)).padStart(2, '0') : 'Drei Fehler', title: won ? 'GELÖST!' : 'GAME OVER' }); } return; }
    G.time += dt;
  },
  draw() {
    const G = SD, cs = 100, ox = (W - 900) / 2, oy = 120, cr = Math.floor(G.cur / 9), cc = G.cur % 9, cv = G.puz[G.cur];
    drawSynth(0.1); X.fillStyle = 'rgba(5,6,15,.7)'; X.fillRect(0, 0, W, H);
    rr(X, ox - 12, oy - 12, 924, 924, 20); X.fillStyle = 'rgba(14,10,36,.95)'; X.fill();
    for (let i = 0; i < 81; i++) { const r = Math.floor(i / 9), c = i % 9, x0 = ox + c * cs, y0 = oy + r * cs;
      const rel = r === cr || c === cc || (Math.floor(r / 3) === Math.floor(cr / 3) && Math.floor(c / 3) === Math.floor(cc / 3));
      X.fillStyle = i === G.cur ? 'rgba(34,211,238,.25)' : cv && G.puz[i] === cv ? 'rgba(168,85,247,.25)' : rel ? 'rgba(255,255,255,.05)' : 'transparent'; X.fillRect(x0 + 1, y0 + 1, cs - 2, cs - 2);
      if (G.puz[i]) txt(String(G.puz[i]), x0 + cs / 2, y0 + cs / 2 + 22, { s: 60, w: G.giv[i] ? 900 : 600, a: 'center', c: G.wrong.has(i) ? C.pink : G.giv[i] ? '#f5f3ff' : C.cyan }); }
    X.strokeStyle = 'rgba(168,85,247,.35)'; X.lineWidth = 1; X.beginPath(); for (let i = 1; i < 9; i++) { X.moveTo(ox + i * cs, oy); X.lineTo(ox + i * cs, oy + 900); X.moveTo(ox, oy + i * cs); X.lineTo(ox + 900, oy + i * cs); } X.stroke();
    X.strokeStyle = C.violet; X.lineWidth = 4; X.shadowColor = C.violet; X.shadowBlur = 12; X.beginPath(); for (let i = 0; i <= 3; i++) { X.moveTo(ox + i * 300, oy); X.lineTo(ox + i * 300, oy + 900); X.moveTo(ox, oy + i * 300); X.lineTo(ox + 900, oy + i * 300); } X.stroke(); X.shadowBlur = 0;
    const [sx, sy] = G.pos(G.cur); X.strokeStyle = C.cyan; X.lineWidth = 5; rr(X, sx - cs / 2 + 3, sy - cs / 2 + 3, cs - 6, cs - 6, 10); X.stroke();
    if (G.pick >= 0) { const py = Math.min(sy + 70, 960), w = 10 * 76 + 20, px0 = clamp(sx - w / 2, 20, W - w - 20); rr(X, px0, py, w, 96, 20); X.fillStyle = '#1c1845'; X.fill(); X.strokeStyle = C.cyan; X.lineWidth = 3; X.stroke(); for (let v = 0; v < 10; v++) { const on = v === G.pv, bx = px0 + 10 + v * 76; rr(X, bx + 4, py + 10, 68, 76, 12); X.fillStyle = on ? '#0891b2' : 'rgba(255,255,255,.06)'; X.fill(); txt(v ? String(v) : '⌫', bx + 38, py + 66, { s: 44, w: 900, a: 'center', c: '#fff' }); } }
    FX.draw();
    txt('SUDOKU', 80, 130, { s: 52, w: 900, c: '#fff', glow: C.violet }); txt(G.DIFF[G.mode][1], 80, 172, { s: 28, w: 800, c: C.cyan });
    txt('⏱ ' + Math.floor(G.time / 60) + ':' + String(Math.floor(G.time % 60)).padStart(2, '0'), 80, 260, { s: 44, w: 900, c: '#fff' }); txt('Fehler ' + '✕'.repeat(G.err) + '·'.repeat(3 - G.err), 80, 320, { s: 34, w: 900, c: G.err ? C.pink : C.mute });
    txt('OK auf ein Feld:', 1460, 860, { s: 24, w: 600, c: '#e9d5ff' }); txt('◀ ▶ Zahl wählen, OK setzen', 1460, 894, { s: 24, w: 600, c: '#e9d5ff' }); txt('Drei Fehler = vorbei', 1460, 940, { s: 22, w: 500, c: C.mute });
    pauseDraw(G); drawScan();
  },
};
