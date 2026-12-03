// midnox Arcade – IRRLICHT: Licht sammeln im Labyrinth, die Schatten jagen dich
'use strict';
const MW = 29, MH = 21;
const DIRS = [{ x: 0, y: -1 }, { x: -1, y: 0 }, { x: 0, y: 1 }, { x: 1, y: 0 }];
const THEMES = [['#22d3ee', '#0e7490'], ['#e879f9', '#86198f'], ['#a3e635', '#3f6212'], ['#fb923c', '#9a3412'], ['#818cf8', '#3730a3']];
const ITEMS = ['🎧', '💿', '🎹', '🎸', '🎤', '🎛️', '📻', '🥁'];

// Labyrinth erzeugen: gespiegelt, ohne Sackgassen, für jedes Level gleich (fester Startwert)
function genMaze(level) {
  const rnd = RNG(level * 9973 + 7), T = []; for (let y = 0; y < MH; y++) T.push(Array(MW).fill('#'));
  const inL = (x, y) => x >= 1 && x <= 13 && y >= 1 && y <= 19;
  const seen = new Set(), st = [[1, 1]]; seen.add('1,1'); T[1][1] = '.';
  while (st.length) { const [x, y] = st[st.length - 1]; const nb = [[2, 0], [-2, 0], [0, 2], [0, -2]].map(([dx, dy]) => [x + dx, y + dy, dx, dy]).filter(([nx, ny]) => inL(nx, ny) && !seen.has(nx + ',' + ny)); if (!nb.length) { st.pop(); continue; } const [nx, ny, dx, dy] = nb[Math.floor(rnd() * nb.length)]; T[y + dy / 2][x + dx / 2] = '.'; T[ny][nx] = '.'; seen.add(nx + ',' + ny); st.push([nx, ny]); }
  for (let y = 1; y <= 19; y += 2) if (rnd() < 0.4) T[y][14] = '.';                       // Verbindungen über die Mitte
  for (let n = 0; n < 16; n++) { const x = 1 + 2 * Math.floor(rnd() * 7), y = 1 + 2 * Math.floor(rnd() * 10), d = Math.floor(rnd() * 4), dx = [1, -1, 0, 0][d], dy = [0, 0, 1, -1][d]; if (inL(x + dx * 2, y + dy * 2) || (x === 13 && dx === 1)) T[y + dy][x + dx] = '.'; } // Schleifen
  const mirror = () => { for (let y = 0; y < MH; y++) for (let x = 0; x < 14; x++) T[y][MW - 1 - x] = T[y][x]; };
  mirror();
  // Haus der Schatten in der Mitte, umgeben von einem Gang
  for (let x = 9; x <= 19; x++) { T[7][x] = '.'; T[13][x] = '.'; } for (let y = 7; y <= 13; y++) { T[y][9] = '.'; T[y][19] = '.'; }
  for (let y = 8; y <= 12; y++) for (let x = 10; x <= 18; x++) T[y][x] = '#';
  for (let y = 9; y <= 11; y++) for (let x = 12; x <= 16; x++) T[y][x] = 'H';
  T[8][14] = '-'; for (let x = 11; x <= 17; x++) T[15][x] = '.';
  T[9][0] = ' '; T[9][MW - 1] = ' '; T[9][1] = '.'; T[9][MW - 2] = '.';           // Tunnel
  // Sackgassen auflösen (symmetrisch)
  const open = (x, y) => y >= 0 && y < MH && x >= 0 && x < MW && T[y][x] !== '#';
  for (let pass = 0; pass < 3; pass++) for (let y = 1; y < MH - 1; y++) for (let x = 1; x <= 14; x++) {
    if (T[y][x] !== '.') continue; const ex = DIRS.filter(d => open(x + d.x, y + d.y)).length; if (ex > 1) continue;
    const opts = DIRS.filter(d => { const nx = x + d.x, ny = y + d.y, fx = x + d.x * 2, fy = y + d.y * 2; return T[ny] && T[ny][nx] === '#' && nx > 0 && nx < MW - 1 && ny > 0 && ny < MH - 1 && !(ny >= 8 && ny <= 12 && nx >= 10 && nx <= 18) && open(fx, fy) && T[fy][fx] !== 'H' && T[fy][fx] !== '-'; });
    if (opts.length) { const d = opts[Math.floor(rnd() * opts.length)]; T[y + d.y][x + d.x] = '.'; T[y + d.y][MW - 1 - (x + d.x)] = '.'; }
  }
  // Erreichbarkeit prüfen: Unerreichbares wird Wand
  const start = [14, 15], q = [start], reach = new Set(['14,15']);
  while (q.length) { const [x, y] = q.shift(); for (const d of DIRS) { let nx = (x + d.x + MW) % MW, ny = y + d.y; if (ny < 0 || ny >= MH) continue; const c = T[ny][nx]; if (c === '#' || c === 'H' || c === '-' || reach.has(nx + ',' + ny)) continue; reach.add(nx + ',' + ny); q.push([nx, ny]); } }
  for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if ((T[y][x] === '.' || T[y][x] === ' ') && !reach.has(x + ',' + y)) T[y][x] = '#';
  // Kraftkugeln
  for (const [px, py] of [[1, 3], [MW - 2, 3], [1, 17], [MW - 2, 17]]) { let best = null, bd = 99; for (let y = 1; y < MH - 1; y++) for (let x = 1; x < MW - 1; x++) if (T[y][x] === '.') { const d = Math.abs(x - px) + Math.abs(y - py); if (d < bd) { bd = d; best = [x, y]; } } if (best) T[best[1]][best[0]] = 'o'; }
  T[15][14] = ' ';
  return T;
}

const MAZE = {
  CS: 46, OX: 293, OY: 92,
  enter() {
    const M = MAZE; M.score = 0; M.lives = 3; M.level = 1; M.extra = false; M.got = []; M.paused = false; M.psel = 0;
    M.newLevel(); AU.play('maze');
  },
  newLevel() {
    const M = MAZE; M.T = genMaze(M.level); M.theme = THEMES[(M.level - 1) % THEMES.length];
    M.dots = 0; for (const r of M.T) for (const c of r) if (c === '.' || c === 'o') M.dots++;
    M.dotsTotal = M.dots; M.eatenDots = 0; M.bonus = null; M.bonusDone = [];
    // Abstandskarte zur Haustür für die zurückkehrenden Augen
    M.home = M.distMap(14, 7);
    M.layer = M.renderMaze(false); M.layerFlash = M.renderMaze(true);
    M.resetPositions(); M.clearT = 0; M.lvlShow = 2.2;
  },
  resetPositions() {
    const M = MAZE, lv = M.level;
    M.pl = { x: 14, y: 15, dir: { x: -1, y: 0 }, want: { x: -1, y: 0 }, face: { x: -1, y: 0 }, trail: [], dead: 0 };
    const rel = [0, 2.5, 6, 10].map(v => Math.max(0, v - (lv - 1) * 0.8));
    M.en = [
      { n: 'Jäger', c: '#ec4899', x: 14, y: 7, dir: { x: -1, y: 0 }, st: 'active', home: [MW - 2, -3] },
      { n: 'Lauerer', c: '#fb923c', x: 13, y: 10, dir: { x: 0, y: -1 }, st: 'house', rel: rel[1], home: [1, -3] },
      { n: 'Streuner', c: '#a3e635', x: 14, y: 10, dir: { x: 0, y: 1 }, st: 'house', rel: rel[2], home: [1, MH + 2] },
      { n: 'Wächter', c: '#a855f7', x: 15, y: 10, dir: { x: 0, y: -1 }, st: 'house', rel: rel[3], home: [MW - 2, MH + 2] },
    ];
    M.fright = 0; M.chain = 0; M.modeT = 0; M.modeI = 0; M.ready = 2.2; M.t = 0;
  },
  SCHED: [6, 20, 6, 20, 4, 1e9],
  isScatter() { return MAZE.modeI % 2 === 0; },
  tile(x, y) { if (y < 0 || y >= MH) return '#'; return MAZE.T[y][((x % MW) + MW) % MW]; },
  freeFor(e, x, y) { const c = MAZE.tile(x, y); if (c === '#') return false; if (c === 'H' || c === '-') return e && (e.st === 'eyes' || e.st === 'leave'); return true; },
  distMap(tx, ty) { const D = {}, q = [[tx, ty]]; D[tx + ',' + ty] = 0; while (q.length) { const [x, y] = q.shift(); for (const d of DIRS) { const nx = (x + d.x + MW) % MW, ny = y + d.y; if (ny < 0 || ny >= MH) continue; const c = MAZE.T[ny][nx]; if (c === '#' || c === 'H' || c === '-' || D[nx + ',' + ny] != null) continue; D[nx + ',' + ny] = D[x + ',' + y] + 1; q.push([nx, ny]); } } return D; },
  speeds() { const lv = Math.min(10, MAZE.level - 1); return { pl: 7.4 + lv * 0.18, en: 6.8 + lv * 0.2, fr: 4.2, eyes: 15, tun: 4 }; },

  // Bewegung auf dem Raster: an jeder Feldmitte wird neu entschieden
  move(e, sp, dt, decide, onTile) {
    let dist = sp * dt, guard = 0;
    while (dist > 1e-6 && guard++ < 8) {
      const rx = Math.round(e.x), ry = Math.round(e.y), atC = Math.abs(e.x - rx) < 1e-4 && Math.abs(e.y - ry) < 1e-4;
      if (atC) { e.x = rx; e.y = ry; decide(e); if (!e.dir.x && !e.dir.y) return; }
      let nx, ny;
      if (atC) { nx = e.x + e.dir.x; ny = e.y + e.dir.y; }
      else { nx = e.dir.x > 0 ? Math.floor(e.x) + 1 : e.dir.x < 0 ? Math.ceil(e.x) - 1 : Math.round(e.x); ny = e.dir.y > 0 ? Math.floor(e.y) + 1 : e.dir.y < 0 ? Math.ceil(e.y) - 1 : Math.round(e.y); }
      const d = Math.abs(nx - e.x) + Math.abs(ny - e.y), step = Math.min(dist, d);
      e.x += e.dir.x * step; e.y += e.dir.y * step; dist -= step;
      if (e.x < -0.5) e.x += MW; else if (e.x > MW - 0.5) e.x -= MW;
      if (step >= d - 1e-6) { e.x = ((Math.round(e.x) % MW) + MW) % MW; e.y = Math.round(e.y); if (onTile) onTile(e); }
    }
  },
  key(k) {
    const M = MAZE;
    if (M.paused) { if (k === 'up' || k === 'down') { M.psel = (M.psel + (k === 'up' ? 2 : 1)) % 3; AU.fx('move'); } else if (k === 'ok') { AU.fx('ok'); if (M.psel === 0) M.paused = false; else if (M.psel === 1) APP.go(MAZE); else APP.go(HUB); } else if (k === 'back' || k === 'playpause' || k === 'menu') M.paused = false; return; }
    if (k === 'back' || k === 'playpause' || k === 'menu') { M.paused = true; M.psel = 0; AU.fx('back'); return; }
    const D = { up: DIRS[0], left: DIRS[1], down: DIRS[2], right: DIRS[3] }[k]; if (!D) return;
    const p = M.pl; p.want = D;
    if (D.x === -p.dir.x && D.y === -p.dir.y && (p.dir.x || p.dir.y)) { p.dir = D; p.face = D; }   // sofort umdrehen
  },
  pause(on) { MAZE.paused = on; },
  update(dt) {
    const M = MAZE; if (M.paused) return;
    if (M.clearT > 0) { M.clearT -= dt; if (M.clearT <= 0) { M.level++; M.newLevel(); AU.play('maze'); } return; }
    if (M.pl.dead > 0) { M.pl.dead += dt; if (M.pl.dead > 1.9) { if (M.lives <= 0) { APP.go(OVER, { game: 'irrlicht', id: 'irrlicht', score: M.score, info: 'Level ' + M.level + ' erreicht' }); return; } M.resetPositions(); AU.play('maze'); } return; }
    if (M.ready > 0) { M.ready -= dt; M.lvlShow -= dt; return; }
    M.t += dt; const sp = M.speeds();
    // Wechsel zwischen Ausschwärmen und Jagen
    if (M.fright > 0) { M.fright -= dt; if (M.fright <= 0) { M.chain = 0; for (const e of M.en) e.fr = false; AU.play('maze'); } }
    else { M.modeT += dt; if (M.modeT >= M.SCHED[M.modeI]) { M.modeT = 0; M.modeI = Math.min(M.SCHED.length - 1, M.modeI + 1); for (const e of M.en) if (e.st === 'active') e.rev = true; } }
    // Spieler
    const p = M.pl;
    M.move(p, sp.pl, dt, e => { if (M.freeFor(null, e.x + e.want.x, e.y + e.want.y)) e.dir = e.want; else if (!M.freeFor(null, e.x + e.dir.x, e.y + e.dir.y)) e.dir = { x: 0, y: 0 }; if (e.dir.x || e.dir.y) e.face = e.dir; }, e => M.eat(e.x, e.y));
    p.trail.unshift({ x: p.x, y: p.y }); if (p.trail.length > 14) p.trail.pop();
    // Schatten
    for (const e of M.en) M.enemy(e, dt, sp);
    // Bonus
    if (M.bonus) { M.bonus.t -= dt; if (M.bonus.t <= 0) M.bonus = null; }
    // Berührungen
    for (const e of M.en) {
      if (e.st !== 'active') continue;
      let dx = Math.abs(e.x - p.x); dx = Math.min(dx, MW - dx);
      if (dx + Math.abs(e.y - p.y) < 0.6) {
        if (e.fr) { M.chain++; const pts = 100 * Math.pow(2, M.chain - 1); M.add(pts); e.st = 'eyes'; e.fr = false; const [sx, sy] = M.px(e.x, e.y); FX.burst(sx, sy, e.c, 30, 380); FX.float('+' + pts, sx, sy - 20, '#93c5fd', 40); AU.fx('eatghost'); FX.shake = 6; }
        else { M.die(); return; }
      }
    }
  },
  enemy(e, dt, sp) {
    const M = MAZE, p = M.pl;
    if (e.st === 'house') { e.rel -= dt; e.y = 10 + Math.sin(M.t * 5 + e.x) * 0.35; if (e.rel <= 0) { e.st = 'leave'; e.y = 10; } return; }
    if (e.st === 'leave') { const s = 3.5 * dt; if (Math.abs(e.x - 14) > 0.01) e.x += Math.sign(14 - e.x) * Math.min(s, Math.abs(14 - e.x)); else if (e.y > 7) { e.x = 14; e.y = Math.max(7, e.y - s); } else { e.st = 'active'; e.y = 7; e.dir = Math.random() < 0.5 ? DIRS[1] : DIRS[3]; if (M.fright <= 0) e.fr = false; } return; }
    if (e.st === 'eyes') {
      if (Math.abs(e.x - 14) < 0.05 && Math.abs(e.y - 7) < 0.05) { e.x = 14; e.y = 7; e.st = 'enter'; }
      else { M.move(e, sp.eyes, dt, en => { let best = null, bd = 1e9; for (const d of DIRS) { const nx = (en.x + d.x + MW) % MW, ny = en.y + d.y, v = M.home[nx + ',' + ny]; if (v != null && v < bd) { bd = v; best = d; } } en.dir = best || { x: 0, y: 0 }; }); return; }
    }
    if (e.st === 'enter') { e.y += 6 * dt; if (e.y >= 10) { e.y = 10; e.st = 'leave'; } return; }
    // aktiv
    if (e.rev) { e.rev = false; e.dir = { x: -e.dir.x, y: -e.dir.y }; }
    const tunnel = Math.round(e.y) === 9 && (e.x < 4 || e.x > MW - 5);
    const s = tunnel ? sp.tun : e.fr ? sp.fr : sp.en * (M.dots < 20 && e.n === 'Jäger' ? 1.08 : 1);
    M.move(e, s, dt, en => {
      const opts = DIRS.filter(d => !(d.x === -en.dir.x && d.y === -en.dir.y) && M.freeFor(en, en.x + d.x, en.y + d.y) && !(d.y === -1 && M.tile(en.x, en.y - 1) === '-'));
      const all = opts.length ? opts : DIRS.filter(d => M.freeFor(en, en.x + d.x, en.y + d.y) && M.tile(en.x + d.x, en.y + d.y) !== '-');
      if (!all.length) { en.dir = { x: -en.dir.x, y: -en.dir.y }; return; }
      if (en.fr) { en.dir = all[Math.floor(Math.random() * all.length)]; return; }
      const [tx, ty] = M.target(en);
      let best = all[0], bd = 1e9; for (const d of all) { const nx = en.x + d.x, ny = en.y + d.y, v = (nx - tx) * (nx - tx) + (ny - ty) * (ny - ty); if (v < bd) { bd = v; best = d; } } en.dir = best;
    });
  },
  // Jeder Schatten jagt auf seine eigene Art
  target(e) {
    const M = MAZE, p = M.pl, px = Math.round(p.x), py = Math.round(p.y);
    if (M.isScatter()) return e.home;
    if (e.n === 'Jäger') return [px, py];
    if (e.n === 'Lauerer') return [px + p.face.x * 4, py + p.face.y * 4];
    if (e.n === 'Streuner') return Math.hypot(e.x - px, e.y - py) > 7 ? [px, py] : e.home;
    // Wächter bewacht die Kraftkugel, die dem Spieler am nächsten ist
    let best = null, bd = 1e9; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (M.T[y][x] === 'o') { const d = Math.abs(x - px) + Math.abs(y - py); if (d < bd) { bd = d; best = [x, y]; } }
    return best && bd < 12 ? best : [px, py];
  },
  eat(x, y) {
    const M = MAZE, c = M.T[y] && M.T[y][x]; const [sx, sy] = M.px(x, y);
    if (c === '.') { M.T[y][x] = ' '; M.dots--; M.eatenDots++; M.add(5); AU.fx('dot', M.eatenDots % 2); if (Math.random() < 0.3) FX.burst(sx, sy, '#fde68a', 3, 120, 0.3); }
    else if (c === 'o') { M.T[y][x] = ' '; M.dots--; M.eatenDots++; M.add(25); M.frightOn(); FX.burst(sx, sy, C.cyan, 30, 420); }
    if (M.eatenDots === 60 || M.eatenDots === 150) M.bonus = { t: 9, ic: ITEMS[(M.level - 1 + (M.eatenDots > 100 ? 1 : 0)) % ITEMS.length], pts: 100 + (M.level - 1) * 100 };
    if (M.bonus && x === 14 && y === 15) { M.add(M.bonus.pts); FX.float('+' + M.bonus.pts, sx, sy - 30, C.gold, 40); FX.burst(sx, sy, C.gold, 24, 300); M.got.push(M.bonus.ic); AU.fx('item'); M.bonus = null; }
    if (M.dots <= 0) { M.clearT = 2.4; AU.fx('level'); AU.play(null); M.add(500 + M.level * 100); FX.float('LEVEL GESCHAFFT!', W / 2, H / 2, C.gold, 70); }
  },
  frightOn() {
    const M = MAZE, dur = Math.max(2, 7 - (M.level - 1) * 0.6); M.fright = dur; M.chain = 0; AU.fx('power'); AU.play('fright'); FX.flash = 0.2; FX.flashC = C.cyan;
    for (const e of M.en) if (e.st === 'active' || e.st === 'house' || e.st === 'leave') { e.fr = true; if (e.st === 'active') e.rev = true; }
  },
  add(n) { const M = MAZE; M.score += n; if (!M.extra && M.score >= 10000) { M.extra = true; M.lives++; AU.fx('life'); FX.float('+1 LEBEN', W / 2, 200, C.lime, 60); } },
  die() { const M = MAZE; M.lives--; M.pl.dead = 0.001; AU.play(null); AU.fx('die'); FX.shake = 18; const [sx, sy] = M.px(M.pl.x, M.pl.y); FX.burst(sx, sy, C.cyan, 60, 500, 1.2); },
  px(x, y) { return [MAZE.OX + x * MAZE.CS + MAZE.CS / 2, MAZE.OY + y * MAZE.CS + MAZE.CS / 2]; },

  // Labyrinth einmal vorzeichnen (Neonkanten)
  renderMaze(flash) {
    const M = MAZE, cs = M.CS, c = document.createElement('canvas'); c.width = MW * cs + 40; c.height = MH * cs + 40; const g = c.getContext('2d'); g.translate(20, 20);
    const wall = (x, y) => y < 0 || y >= MH || x < 0 || x >= MW ? null : M.T[y][x] === '#';
    const col = flash ? '#ffffff' : M.theme[0];
    g.fillStyle = flash ? '#3b2a6e' : '#0d0828';
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) if (M.T[y][x] === '#') g.fillRect(x * cs, y * cs, cs, cs);
    g.strokeStyle = col; g.lineWidth = 4; g.lineCap = 'round'; g.shadowColor = col; g.shadowBlur = 16;
    const ins = 9; g.beginPath();
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) {
      if (M.T[y][x] !== '#') continue; const x0 = x * cs, y0 = y * cs, x1 = x0 + cs, y1 = y0 + cs;
      if (wall(x, y - 1) === false) { g.moveTo(x0 + (wall(x - 1, y) ? 0 : ins), y0 + ins); g.lineTo(x1 - (wall(x + 1, y) ? 0 : ins), y0 + ins); }
      if (wall(x, y + 1) === false) { g.moveTo(x0 + (wall(x - 1, y) ? 0 : ins), y1 - ins); g.lineTo(x1 - (wall(x + 1, y) ? 0 : ins), y1 - ins); }
      if (wall(x - 1, y) === false) { g.moveTo(x0 + ins, y0 + (wall(x, y - 1) ? 0 : ins)); g.lineTo(x0 + ins, y1 - (wall(x, y + 1) ? 0 : ins)); }
      if (wall(x + 1, y) === false) { g.moveTo(x1 - ins, y0 + (wall(x, y - 1) ? 0 : ins)); g.lineTo(x1 - ins, y1 - (wall(x, y + 1) ? 0 : ins)); }
    }
    g.stroke(); g.lineWidth = 2; g.shadowBlur = 0; g.strokeStyle = flash ? '#fff' : M.theme[1]; g.stroke();
    // Haus
    g.strokeStyle = '#f472b6'; g.lineWidth = 3; g.shadowColor = '#f472b6'; g.shadowBlur = 12; g.strokeRect(11.5 * cs, 8.5 * cs, 6 * cs, 4 * cs); g.shadowBlur = 0;
    g.fillStyle = '#f9a8d4'; g.fillRect(13.6 * cs, 8.4 * cs, 1.8 * cs, 6);
    return c;
  },

  draw() {
    const M = MAZE, cs = M.CS, ox = M.OX, oy = M.OY;
    drawBackdrop('#12082c');
    const fl = M.clearT > 0 && Math.floor(M.clearT * 6) % 2 === 0;
    X.drawImage(fl ? M.layerFlash : M.layer, ox - 20, oy - 20);
    // Lichtpunkte
    X.globalCompositeOperation = 'lighter';
    const pp = 0.7 + Math.sin(APP.t * 6) * 0.3;
    for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const c = M.T[y][x]; if (c === '.') glow('#fde68a', ox + x * cs + cs / 2, oy + y * cs + cs / 2, 11, 0.9); else if (c === 'o') glow('#fef9c3', ox + x * cs + cs / 2, oy + y * cs + cs / 2, 30 * pp + 8, 1); }
    X.globalCompositeOperation = 'source-over';
    X.fillStyle = '#fffbeb'; for (let y = 0; y < MH; y++) for (let x = 0; x < MW; x++) { const c = M.T[y][x]; if (c === '.') X.fillRect(ox + x * cs + cs / 2 - 2.5, oy + y * cs + cs / 2 - 2.5, 5, 5); else if (c === 'o') { X.beginPath(); X.arc(ox + x * cs + cs / 2, oy + y * cs + cs / 2, 9 * pp + 4, 0, 7); X.fill(); } }
    if (M.bonus && (M.bonus.t > 2 || Math.sin(APP.t * 20) > 0)) { const [bx, by] = M.px(14, 15); glow(C.gold, bx, by, 40, 0.6); txt(M.bonus.ic, bx, by + 14, { s: 38, a: 'center' }); }
    // Schatten
    for (const e of M.en) M.drawEnemy(e);
    // Irrlicht
    M.drawPlayer();
    FX.draw();
    // Seitenleisten
    const lx = 40; txt('IRRLICHT', lx, 120, { s: 44, w: 900, c: '#fff', glow: C.lime });
    txt('PUNKTE', lx, 200, { s: 22, w: 700, c: C.mute }); txt(fmt(M.score), lx, 250, { s: 48, w: 900, c: C.gold });
    txt('REKORD', lx, 310, { s: 22, w: 700, c: C.mute }); txt(fmt(Math.max(M.score, BEST.get('irrlicht'))), lx, 350, { s: 34, w: 800, c: '#e9d5ff' });
    txt('LEVEL', lx, 420, { s: 22, w: 700, c: C.mute }); txt(String(M.level), lx, 470, { s: 48, w: 900, c: M.theme[0] });
    txt('LICHT', lx, 540, { s: 22, w: 700, c: C.mute }); rr(X, lx, 556, 200, 16, 8); X.fillStyle = '#1e1b4b'; X.fill(); rr(X, lx, 556, 200 * (1 - M.dots / M.dotsTotal), 16, 8); X.fillStyle = '#fde68a'; X.fill();
    const rx = 1660; txt('LEBEN', rx, 200, { s: 22, w: 700, c: C.mute }); for (let i = 0; i < M.lives; i++) { glow(C.cyan, rx + 24 + i * 52, 240, 30, 0.8); X.fillStyle = '#fff'; X.beginPath(); X.arc(rx + 24 + i * 52, 240, 9, 0, 7); X.fill(); }
    txt('GESAMMELT', rx, 320, { s: 22, w: 700, c: C.mute }); M.got.slice(-8).forEach((ic, i) => txt(ic, rx + (i % 4) * 54, 375 + Math.floor(i / 4) * 56, { s: 38 }));
    if (M.fright > 0) { txt('KRAFT', rx, 520, { s: 22, w: 700, c: C.mute }); rr(X, rx, 536, 200, 16, 8); X.fillStyle = '#1e1b4b'; X.fill(); rr(X, rx, 536, 200 * M.fright / Math.max(2, 7 - (M.level - 1) * 0.6), 16, 8); X.fillStyle = C.blue; X.fill(); }
    txt('Steuern: ◀ ▶ ▲ ▼', rx, 1000, { s: 20, w: 500, c: 'rgba(233,213,255,.5)' }); txt('Pause: ZURÜCK', rx, 1030, { s: 20, w: 500, c: 'rgba(233,213,255,.5)' });
    if (M.ready > 0 && !M.pl.dead) { const [bx, by] = M.px(14, 12); txt(M.lvlShow > 0 && M.level > 1 ? 'LEVEL ' + M.level : 'BEREIT?', bx, by + 2, { s: 54, w: 900, a: 'center', c: '#fff', glow: C.pink, gb: 30 }); }
    if (M.paused) drawMenuBox('PAUSE', ['▶ Weiter', '↻ Neu starten', '⌂ Zum Menü'], M.psel);
    drawScan();
  },
  drawPlayer() {
    const M = MAZE, p = M.pl, [x0, y0] = M.px(p.x, p.y), t = APP.t;
    if (p.dead) { const k = Math.max(0, 1 - p.dead / 1.2); glow(C.cyan, x0, y0, 70 * k + 1, k); return; }
    X.globalCompositeOperation = 'lighter';
    p.trail.forEach((q, i) => { if (Math.abs(q.x - p.x) > 2) return; const [tx, ty] = M.px(q.x, q.y); glow(i % 2 ? '#67e8f9' : '#a5f3fc', tx + Math.sin(t * 20 + i) * 3, ty + Math.cos(t * 17 + i) * 3, 22 - i, 0.35 * (1 - i / 14)); });
    glow(C.cyan, x0, y0, 64 + Math.sin(t * 9) * 6, 0.85);
    X.globalCompositeOperation = 'source-over';
    X.fillStyle = '#ecfeff'; X.beginPath(); X.arc(x0, y0, 15, 0, 7); X.fill();
    const f = p.face; for (const s of [-1, 1]) { const ex = x0 + f.x * 5 + -f.y * 6 * s, ey = y0 + f.y * 5 + f.x * 6 * s - (f.x ? 2 : 0); X.fillStyle = '#083344'; X.beginPath(); X.ellipse(ex, ey, 3, 4.5, 0, 0, 7); X.fill(); }
  },
  drawEnemy(e) {
    const M = MAZE, [x0, y0] = M.px(e.x, e.y), t = APP.t, dir = e.dir;
    const fr = e.fr && (e.st === 'active' || e.st === 'house' || e.st === 'leave'), ending = fr && M.fright < 2 && Math.sin(t * 18) > 0;
    if (e.st !== 'eyes' && e.st !== 'enter') {
      const col = fr ? (ending ? '#ffffff' : '#60a5fa') : e.c;
      X.globalCompositeOperation = 'lighter'; glow(col.length === 7 ? col : '#ffffff', x0, y0, 46, 0.45); X.globalCompositeOperation = 'source-over';
      // Körper: Zackenkrone oben, Rauchfäden unten
      X.beginPath(); const r = 19;
      for (let i = 0; i <= 8; i++) { const a = Math.PI + (i / 8) * Math.PI, rr2 = i % 2 ? r + 6 : r; X.lineTo(x0 + Math.cos(a) * rr2, y0 - 2 + Math.sin(a) * rr2); }
      for (let i = 0; i <= 6; i++) { const xx = x0 + r - (i / 6) * r * 2, yy = y0 + 14 + Math.sin(t * 12 + i * 1.7 + e.x) * 4 + (i % 2 ? 6 : 0); X.lineTo(xx, yy); }
      X.closePath(); X.fillStyle = fr ? (ending ? '#e0e7ff' : '#1e3a8a') : '#0b0520'; X.fill(); X.lineWidth = 3; X.strokeStyle = col; X.stroke();
    }
    // Augen
    if (fr && e.st !== 'eyes') { X.fillStyle = ending ? '#1e3a8a' : '#fff'; X.fillRect(x0 - 9, y0 - 6, 5, 5); X.fillRect(x0 + 4, y0 - 6, 5, 5); X.strokeStyle = ending ? '#1e3a8a' : '#fff'; X.lineWidth = 2; X.beginPath(); for (let i = 0; i <= 6; i++) X.lineTo(x0 - 10 + i * 3.4, y0 + 6 + (i % 2 ? -3 : 0)); X.stroke(); return; }
    const ec = e.st === 'eyes' || e.st === 'enter' ? '#ffffff' : e.c;
    for (const s of [-1, 1]) { const ex = x0 + s * 8, ey = y0 - 4; X.save(); X.translate(ex, ey); X.rotate(s * 0.35); X.fillStyle = ec; X.fillRect(-6, -3, 12, 6); X.restore(); X.fillStyle = '#05060f'; X.beginPath(); X.arc(ex + dir.x * 3, ey + dir.y * 2, 2.4, 0, 7); X.fill(); }
  },
};
