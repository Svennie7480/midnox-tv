// midnox Netz – Städte, zweite Runde: von sehr leicht (Eutin) bis extrem (Amsterdam, Venedig)
'use strict';
// ---------------------------------------------------------------- neue Wahrzeichen
(() => {
  const P = (x, pts, f) => { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.closePath(); if (f) { x.fillStyle = f; x.fill(); } };
  const Rc = (x, X, Y, w, h, f) => { x.fillStyle = f; x.fillRect(X, Y, w, h); };
  const win = (x, X, Y, cols, rows, dx, dy, w, h, f) => { x.fillStyle = f; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) x.fillRect(X + c * dx, Y + r * dy, w, h); };
  const dome = (x, X, Y, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(X, Y, r, Math.PI, 0); x.closePath(); x.fill(); };
  const spire = (x, X, Y, w, h, f) => P(x, [[X - w / 2, Y], [X, Y - h], [X + w / 2, Y]], f);
  const gable = (x, X, Y, w, h, f, steps) => { const pts = [[X, Y]]; const n = steps || 4; for (let i = 0; i < n; i++) { const yy = Y - h * (i + 1) / n, xx = X + w / 2 * i / n; pts.push([xx, Y - h * i / n], [xx, yy]); } pts.push([X + w / 2, Y - h]); for (let i = n - 1; i >= 0; i--) { const yy = Y - h * (i + 1) / n, xx = X + w - w / 2 * i / n; pts.push([xx, yy], [xx, Y - h * i / n]); } pts.push([X + w, Y]); P(x, pts, f); };
  const brick = '#9a3b26', brickD = '#7c2d12', sand = '#e8d5a6', sandD = '#b9a272', copper = '#5eead4', lamp = '#fcd34d', dark = '#3f3a2e';
  const I = IC;

  I.schloss_eutin = (x, cx, by) => {   // Backsteinschloss mit grünem Turmhelm
    Rc(x, cx - 70, by - 36, 140, 36, brick); Rc(x, cx - 70, by - 40, 140, 5, brickD);
    P(x, [[cx - 72, by - 40], [cx - 60, by - 52], [cx + 60, by - 52], [cx + 72, by - 40]], '#57534e');
    Rc(x, cx - 12, by - 70, 24, 70, '#a8472f'); dome(x, cx, by - 70, 12, copper); spire(x, cx, by - 80, 6, 14, copper);
    win(x, cx - 62, by - 30, 5, 2, 10, 13, 5, 8, lamp); win(x, cx + 16, by - 30, 5, 2, 10, 13, 5, 8, lamp);
  };
  I.wasserkunst = (x, cx, by) => {     // Wismarer Wasserkunst: zwölfeckiger Pavillon mit Haube
    Rc(x, cx - 26, by - 30, 52, 30, '#78716c'); win(x, cx - 20, by - 24, 4, 1, 12, 0, 6, 14, '#d6d3d1');
    P(x, [[cx - 32, by - 30], [cx, by - 48], [cx + 32, by - 30]], '#44403c'); dome(x, cx, by - 48, 10, copper); spire(x, cx, by - 58, 4, 16, copper);
    Rc(x, cx - 40, by - 4, 80, 4, '#57534e');
  };
  I.wassertor = (x, cx, by) => {       // Backsteintor mit Treppengiebel
    Rc(x, cx - 30, by - 44, 60, 44, brick); gable(x, cx - 30, by - 44, 60, 30, brick, 4);
    x.fillStyle = '#1c1917'; x.beginPath(); x.moveTo(cx - 12, by); x.lineTo(cx - 12, by - 22); x.arc(cx, by - 22, 12, Math.PI, 0); x.lineTo(cx + 12, by); x.fill();
    win(x, cx - 20, by - 62, 3, 1, 16, 0, 6, 10, '#f5f5f4');
  };
  I.rathaus_rostock = (x, cx, by) => { // rosa Fassade mit sieben Türmchen
    Rc(x, cx - 70, by - 40, 140, 40, '#f9a8d4'); Rc(x, cx - 70, by - 44, 140, 4, '#db2777');
    for (let i = 0; i < 7; i++) { const X = cx - 60 + i * 20; Rc(x, X - 5, by - 62, 10, 18, '#f472b6'); spire(x, X, by - 62, 12, 14, '#334155'); }
    win(x, cx - 62, by - 34, 9, 2, 15, 14, 6, 9, '#fff7ed'); Rc(x, cx - 70, by - 8, 140, 8, '#be185d');
  };
  I.tor_backstein = (x, cx, by) => {   // Kröpeliner Tor
    Rc(x, cx - 22, by - 80, 44, 80, brick); P(x, [[cx - 24, by - 80], [cx, by - 104], [cx + 24, by - 80]], '#334155');
    for (let i = 0; i < 4; i++) win(x, cx - 14, by - 72 + i * 15, 3, 1, 11, 0, 6, 9, '#f5f5f4');
    x.fillStyle = '#1c1917'; x.beginPath(); x.moveTo(cx - 10, by); x.lineTo(cx - 10, by - 14); x.arc(cx, by - 14, 10, Math.PI, 0); x.lineTo(cx + 10, by); x.fill();
  };
  I.frauenkirche_dd = (x, cx, by) => { // Steinerne Glocke
    Rc(x, cx - 46, by - 34, 92, 34, sand); for (const o of [-46, 32]) { Rc(x, cx + o, by - 52, 14, 52, '#ddc995'); dome(x, cx + o + 7, by - 52, 7, sandD); }
    x.fillStyle = '#d6c08f'; x.beginPath(); x.moveTo(cx - 34, by - 34); x.quadraticCurveTo(cx - 34, by - 92, cx, by - 96); x.quadraticCurveTo(cx + 34, by - 92, cx + 34, by - 34); x.fill();
    Rc(x, cx - 8, by - 112, 16, 18, '#e8d5a6'); dome(x, cx, by - 112, 9, sandD); Rc(x, cx - 1.5, by - 128, 3, 9, '#facc15');
    win(x, cx - 38, by - 26, 7, 1, 12, 0, 5, 14, dark);
  };
  I.zwinger = (x, cx, by) => {        // Kronentor mit Galerie
    Rc(x, cx - 80, by - 22, 160, 22, sand); win(x, cx - 74, by - 18, 13, 1, 12, 0, 6, 12, dark);
    Rc(x, cx - 18, by - 52, 36, 52, '#ecdcb0'); x.fillStyle = dark; x.beginPath(); x.arc(cx, by - 18, 10, Math.PI, 0); x.fill(); Rc(x, cx - 10, by - 18, 20, 18, dark);
    x.fillStyle = copper; x.beginPath(); x.moveTo(cx - 18, by - 52); x.quadraticCurveTo(cx, by - 86, cx + 18, by - 52); x.fill();
    x.fillStyle = '#facc15'; x.beginPath(); x.arc(cx, by - 80, 7, 0, 7); x.fill();
  };
  I.semperoper = (x, cx, by) => {
    x.fillStyle = sand; x.beginPath(); x.moveTo(cx - 70, by); x.lineTo(cx - 70, by - 36); x.quadraticCurveTo(cx, by - 64, cx + 70, by - 36); x.lineTo(cx + 70, by); x.fill();
    win(x, cx - 60, by - 30, 11, 2, 11, 14, 5, 9, lamp);
    Rc(x, cx - 18, by - 64, 36, 30, '#ecdcb0'); x.fillStyle = dark; x.beginPath(); x.arc(cx, by - 46, 10, Math.PI, 0); x.fill();
    x.fillStyle = '#78350f'; P(x, [[cx - 12, by - 66], [cx + 12, by - 66], [cx + 8, by - 76], [cx - 8, by - 76]], '#78350f');
  };
  I.blauwunder = (x, cx, by) => {      // blaue Stahlbrücke
    x.strokeStyle = '#3b82f6'; x.lineWidth = 4;
    x.beginPath(); x.moveTo(cx - 80, by - 12); x.quadraticCurveTo(cx, by - 70, cx + 80, by - 12); x.stroke();
    x.beginPath(); x.moveTo(cx - 80, by - 12); x.lineTo(cx + 80, by - 12); x.stroke();
    x.lineWidth = 2; for (let i = -70; i <= 70; i += 14) { const t = (i + 80) / 160, yy = by - 12 - 4 * 58 * t * (1 - t) * 0.98; x.beginPath(); x.moveTo(cx + i, by - 12); x.lineTo(cx + i, yy); x.stroke(); }
    Rc(x, cx - 86, by - 14, 12, 14, '#64748b'); Rc(x, cx + 74, by - 14, 12, 14, '#64748b');
  };
  I.roemer = (x, cx, by) => {          // drei Treppengiebel
    for (let i = 0; i < 3; i++) { const X = cx - 66 + i * 44; Rc(x, X, by - 40, 44, 40, ['#fecaca', '#fde68a', '#fecaca'][i]); gable(x, X, by - 40, 44, 26, ['#f87171', '#f59e0b', '#f87171'][i], 3); win(x, X + 8, by - 32, 3, 2, 11, 13, 5, 8, '#1e293b'); }
    Rc(x, cx - 66, by - 8, 132, 8, '#7f1d1d');
  };
  I.messeturm = (x, cx, by) => {       // Bleistift
    const g = x.createLinearGradient(cx - 16, 0, cx + 16, 0); g.addColorStop(0, '#be8a6a'); g.addColorStop(0.5, '#e7c1a4'); g.addColorStop(1, '#9a6a4e');
    x.fillStyle = g; x.fillRect(cx - 16, by - 120, 32, 120); P(x, [[cx - 16, by - 120], [cx, by - 150], [cx + 16, by - 120]], '#78716c');
    win(x, cx - 12, by - 114, 4, 14, 7, 8, 3, 4, 'rgba(253,230,138,0.7)');
  };
  I.skyline = (x, cx, by) => {
    const t = [[-58, 70, '#475569'], [-36, 110, '#334155'], [-12, 96, '#1e3a8a'], [10, 130, '#0f766e'], [34, 84, '#475569'], [54, 60, '#334155']];
    for (const [o, h, c] of t) { Rc(x, cx + o, by - h, 20, h, c); win(x, cx + o + 3, by - h + 6, 3, Math.floor(h / 10), 5, 10, 3, 4, 'rgba(253,230,138,0.55)'); }
    Rc(x, cx + 19, by - 142, 2, 12, '#e2e8f0');
  };
  I.centraal = (x, cx, by) => {        // Amsterdam Centraal
    Rc(x, cx - 90, by - 34, 180, 34, '#9f3a22'); win(x, cx - 84, by - 28, 15, 2, 12, 13, 6, 8, '#fde68a');
    for (const o of [-24, 14]) { Rc(x, cx + o, by - 66, 10, 66, '#b45309'); spire(x, cx + o + 5, by - 66, 14, 16, '#334155'); }
    P(x, [[cx - 92, by - 34], [cx - 80, by - 44], [cx + 80, by - 44], [cx + 92, by - 34]], '#44403c');
    x.fillStyle = '#facc15'; x.beginPath(); x.arc(cx - 19, by - 56, 4, 0, 7); x.fill();
  };
  I.rijks = (x, cx, by) => {
    Rc(x, cx - 80, by - 38, 160, 38, '#9a3b26'); for (const o of [-80, -44, 28, 62]) { Rc(x, cx + o, by - 56, 18, 56, '#b45309'); spire(x, cx + o + 9, by - 56, 20, 18, '#334155'); }
    win(x, cx - 70, by - 30, 12, 2, 12, 14, 5, 8, '#fde68a'); x.fillStyle = '#1c1917'; x.beginPath(); x.arc(cx, by - 14, 12, Math.PI, 0); x.fill(); Rc(x, cx - 12, by - 14, 24, 14, '#1c1917');
  };
  I.muehle = (x, cx, by) => {          // Windmühle mit drehenden Flügeln
    P(x, [[cx - 18, by], [cx - 12, by - 54], [cx + 12, by - 54], [cx + 18, by]], '#78350f'); dome(x, cx, by - 54, 13, '#44403c');
    const t = (window.R && R.time) || 0; x.save(); x.translate(cx, by - 56); x.rotate(t * 0.8); x.strokeStyle = '#e7e5e4'; x.lineWidth = 3;
    for (let i = 0; i < 4; i++) { x.rotate(Math.PI / 2); x.beginPath(); x.moveTo(0, 0); x.lineTo(0, -40); x.stroke(); x.fillStyle = 'rgba(231,229,228,0.35)'; x.fillRect(1, -40, 9, 30); }
    x.restore();
  };
  I.grachten = (x, cx, by) => {        // schmale Giebelhäuser
    const c = ['#7c2d12', '#1e3a8a', '#713f12', '#14532d', '#7c2d12'];
    for (let i = 0; i < 5; i++) { const X = cx - 60 + i * 24, h = 46 + (i % 2) * 10; Rc(x, X, by - h, 22, h, c[i]); P(x, [[X, by - h], [X + 11, by - h - 12], [X + 22, by - h]], c[i]); win(x, X + 4, by - h + 6, 2, 3, 9, 12, 5, 7, '#fde68a'); }
  };
  I.markus = (x, cx, by) => {          // Markusdom mit Kuppeln
    Rc(x, cx - 70, by - 34, 140, 34, '#e7d7b3'); for (let i = 0; i < 5; i++) { x.fillStyle = '#b45309'; x.beginPath(); x.arc(cx - 56 + i * 28, by - 18, 9, Math.PI, 0); x.fill(); }
    for (const [o, r] of [[-40, 14], [0, 20], [40, 14]]) { dome(x, cx + o, by - 34, r, '#94a3b8'); Rc(x, cx + o - 1.5, by - 34 - r - 10, 3, 10, '#facc15'); }
  };
  I.campanile = (x, cx, by) => {
    Rc(x, cx - 12, by - 110, 24, 110, '#b45309'); Rc(x, cx - 14, by - 124, 28, 14, '#e7d7b3'); win(x, cx - 9, by - 121, 3, 1, 7, 0, 4, 8, '#1c1917');
    P(x, [[cx - 14, by - 124], [cx, by - 150], [cx + 14, by - 124]], copper); Rc(x, cx - 1.5, by - 158, 3, 8, '#facc15');
  };
  I.rialto = (x, cx, by) => {          // Bogenbrücke mit Arkaden
    x.fillStyle = '#e7e5e4'; x.beginPath(); x.moveTo(cx - 80, by); x.quadraticCurveTo(cx, by - 70, cx + 80, by); x.lineTo(cx + 64, by); x.quadraticCurveTo(cx, by - 44, cx - 64, by); x.fill();
    Rc(x, cx - 26, by - 52, 52, 18, '#d6d3d1'); P(x, [[cx - 30, by - 52], [cx, by - 66], [cx + 30, by - 52]], '#b45309'); win(x, cx - 20, by - 48, 4, 1, 12, 0, 6, 10, '#1c1917');
  };
  I.salute = (x, cx, by) => {          // Santa Maria della Salute
    Rc(x, cx - 50, by - 34, 100, 34, '#f5f5f4'); dome(x, cx, by - 34, 34, '#e2e8f0'); Rc(x, cx - 6, by - 84, 12, 16, '#f5f5f4'); dome(x, cx, by - 84, 7, '#cbd5e1');
    dome(x, cx + 42, by - 34, 10, '#e2e8f0'); win(x, cx - 42, by - 26, 7, 1, 13, 0, 5, 14, '#57534e');
  };
  I.dogenpalast = (x, cx, by) => {
    Rc(x, cx - 80, by - 44, 160, 44, '#fecdd3'); win(x, cx - 74, by - 38, 12, 1, 12.5, 0, 6, 8, '#9f1239');
    x.fillStyle = '#f5f5f4'; for (let i = 0; i < 12; i++) { x.beginPath(); x.arc(cx - 72 + i * 13.3, by - 6, 5, Math.PI, 0); x.fill(); } Rc(x, cx - 80, by - 6, 160, 6, '#e7e5e4');
  };
  I.stazione = (x, cx, by) => {      // flacher Bahnhof Santa Lucia
    Rc(x, cx - 74, by - 26, 148, 26, '#e7e5e4'); Rc(x, cx - 78, by - 32, 156, 7, '#a8a29e'); win(x, cx - 66, by - 20, 9, 1, 15, 0, 9, 14, 'rgba(56,189,248,0.75)');
    Rc(x, cx - 74, by - 3, 148, 3, '#78716c');
  };
  I.gondel = (x, cx, by) => { x.fillStyle = '#0f172a'; x.beginPath(); x.moveTo(cx - 40, by - 14); x.quadraticCurveTo(cx, by, cx + 40, by - 18); x.lineTo(cx + 36, by - 10); x.quadraticCurveTo(cx, by - 2, cx - 36, by - 8); x.fill(); x.strokeStyle = '#facc15'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx + 20, by - 30); x.lineTo(cx + 14, by - 6); x.stroke(); };
})();

// ---------------------------------------------------------------- Karten
const ring = (cx, cy, r, xf, yf, a0, a1, n) => { const o = []; for (let i = 0; i <= n; i++) { const a = a0 + (a1 - a0) * i / n; o.push([Math.round(cx + Math.cos(a) * r * xf), Math.round(cy + Math.sin(a) * r * yf)]); } return o; };
Object.assign(MAPS, {
  eutin: {
    level: 'Sehr leicht', bridges: 5, lines: 4, buses: 4, spawnMul: 0.62, overT: 60,
    name: 'Eutin', sub: 'Rosenstadt am Großen Eutiner See – Schloss, Markt und Freilichtbühne', center: { x: 860, y: 560 },
    water: [], lakes: [{ name: 'Großer Eutiner See', x: 1560, y: 520, rx: 270, ry: 330 }, { name: 'Kleiner See', x: 330, y: 800, rx: 120, ry: 80 }],
    parks: [{ name: 'Schlossgarten', style: 'wald', pts: [[1120, 240], [1280, 230], [1300, 470], [1140, 480]] }],
    roads: [{ pts: [[420, 560], [1220, 560]], w: 8, a: 0.10, name: 'Lübecker Straße' }, { pts: [[860, 220], [880, 920]], w: 6, a: 0.08, name: 'Plöner Straße' }],
    landmarks: [
      { n: 'Schloss Eutin', x: 1080, y: 560, type: 0, day: 0, icon: 'schloss_eutin' },
      { n: 'Marktplatz', x: 760, y: 470, type: 1, day: 0, icon: 'fachwerk' },
      { n: 'Bahnhof', x: 560, y: 780, type: 2, day: 0, icon: 'bahnhof' },
      { n: 'Michaeliskirche', x: 900, y: 760, type: 0, day: 3, icon: 'lutherkirche' },
      { n: 'Freilichtbühne', x: 1230, y: 880, type: 1, day: 6, icon: 'musikmuschel' },
    ],
    anim: [{ k: 'boat', kind: 'segel', pts: [[1460, 360], [1640, 640]], sp: 6 }, { k: 'boat', kind: 'segel', pts: [[1620, 300], [1500, 720]], sp: 4 }],
  },
  wismar: {
    level: 'Leicht', bridges: 4, lines: 3, buses: 4, spawnMul: 0.82, overT: 48,
    name: 'Wismar', sub: 'Hansestadt mit Altem Hafen, Wasserkunst und der Grube mitten durch die Altstadt', center: { x: 900, y: 600 },
    water: [{ name: 'Wismarbucht', w: 220, pts: [[0, 330], [350, 250], [700, 190], [1100, 150], [1920, 130]] }, { name: 'Grube', w: 18, pts: [[760, 290], [800, 480], [880, 680], [960, 880], [1000, 1080]] }],
    lakes: [],
    rails: [{ name: 'Bahn', w: 22, pts: [[1920, 520], [1500, 560], [1240, 640], [1100, 1080]] }],
    parks: [{ name: 'Lindengarten', style: 'wald', pts: [[300, 700], [520, 690], [540, 880], [300, 900]] }],
    roads: [{ pts: [[480, 560], [1220, 600]], w: 8, a: 0.10, name: 'Lübsche Straße' }],
    landmarks: [
      { n: 'Marktplatz', x: 960, y: 560, type: 0, day: 0, icon: 'wasserkunst' },
      { n: 'Alter Hafen', x: 560, y: 430, type: 1, day: 0, icon: 'kutter' },
      { n: 'St. Nikolai', x: 700, y: 620, type: 2, day: 0, icon: 'christuskirche' },
      { n: 'Wassertor', x: 420, y: 520, type: 0, day: 3, icon: 'wassertor' },
      { n: 'Bahnhof', x: 1380, y: 700, type: 1, day: 5, icon: 'bahnhof' },
      { n: 'St. Georgen', x: 1080, y: 820, type: 3, day: 8, icon: 'romanisch' },
    ],
    anim: [{ k: 'boat', kind: 'kahn', pts: [[200, 330], [900, 190]], sp: 9 }, { k: 'boat', kind: 'segel', pts: [[1200, 120], [1800, 140]], sp: 8 }],
  },
  rostock: {
    level: 'Mittel', bridges: 3, lines: 3, buses: 3, spawnMul: 1.0, overT: 40,
    name: 'Rostock', sub: 'Warnow, Stadthafen, Marienkirche und Kröpeliner Tor', center: { x: 920, y: 620 },
    water: [{ name: 'Warnow', w: 150, pts: [[0, 250], [500, 300], [900, 290], [1300, 330], [1700, 260], [1920, 290]] }],
    lakes: [],
    rails: [{ name: 'Bahn', w: 24, pts: [[0, 930], [600, 900], [1100, 920], [1920, 880]] }],
    parks: [{ name: 'Wallanlagen', style: 'wald', pts: [[360, 560], [520, 540], [560, 760], [380, 780]] }],
    roads: [{ pts: [[560, 600], [1340, 620]], w: 8, a: 0.10, name: 'Kröpeliner Straße' }, { pts: [[1000, 400], [1000, 860]], w: 6, a: 0.08, name: 'Steintor' }],
    landmarks: [
      { n: 'Marienkirche', x: 900, y: 540, type: 0, day: 0, icon: 'christuskirche' },
      { n: 'Neuer Markt', x: 1120, y: 680, type: 1, day: 0, icon: 'rathaus_rostock' },
      { n: 'Hauptbahnhof', x: 1000, y: 860, type: 2, day: 0, icon: 'bahnhof' },
      { n: 'Kröpeliner Tor', x: 600, y: 640, type: 1, day: 2, icon: 'tor_backstein' },
      { n: 'Stadthafen', x: 1260, y: 470, type: 3, day: 4, icon: 'hafen' },
      { n: 'Gehlsdorf', x: 1200, y: 160, type: 0, day: 6, icon: 'leuchtturm' },
      { n: 'Universität', x: 760, y: 780, type: 4, day: 8, icon: 'villa' },
    ],
    anim: [{ k: 'boat', kind: 'segel', pts: [[100, 260], [1800, 280]], sp: 10 }, { k: 'boat', kind: 'faehre', pts: [[1150, 400], [1200, 200]], sp: 8 }],
  },
  ratzeburg: {
    level: 'Mittel', bridges: 4, lines: 3, buses: 3, spawnMul: 1.0, overT: 40,
    name: 'Ratzeburg', sub: 'Inselstadt zwischen Ratzeburger See, Domsee und Küchensee', center: { x: 960, y: 600 },
    water: [], lakes: [{ name: 'Ratzeburger See', x: 960, y: 140, rx: 760, ry: 170 }, { name: 'Domsee', x: 480, y: 620, rx: 240, ry: 270 }, { name: 'Küchensee', x: 1460, y: 640, rx: 270, ry: 280 }],
    parks: [{ name: 'Domhof', style: 'wiese', pts: [[880, 380], [1060, 380], [1060, 450], [880, 450]] }],
    roads: [{ pts: [[960, 420], [960, 1040]], w: 8, a: 0.10, name: 'Lange Brücke' }],
    landmarks: [
      { n: 'Dom', x: 940, y: 520, type: 0, day: 0, icon: 'dom' },
      { n: 'Marktplatz', x: 960, y: 720, type: 1, day: 0, icon: 'rathaus_klein' },
      { n: 'Bahnhof', x: 150, y: 860, type: 2, day: 0, icon: 'bahnhof' },
      { n: 'Ruderakademie', x: 1690, y: 330, type: 1, day: 3, icon: 'kutter' },
      { n: 'Barlach-Museum', x: 1060, y: 900, type: 3, day: 5, icon: 'villa' },
      { n: 'St. Georgsberg', x: 300, y: 330, type: 0, day: 7, icon: 'romanisch' },
    ],
    anim: [{ k: 'boat', kind: 'segel', pts: [[500, 150], [1400, 140]], sp: 8 }, { k: 'boat', kind: 'segel', pts: [[1400, 520], [1520, 760]], sp: 5 }],
  },
  dresden: {
    level: 'Schwer', bridges: 3, lines: 3, buses: 3, spawnMul: 1.15, overT: 34,
    name: 'Dresden', sub: 'Elbflorenz – Frauenkirche, Zwinger, Semperoper und das Blaue Wunder', center: { x: 900, y: 640 },
    water: [{ name: 'Elbe', w: 120, pts: [[0, 560], [300, 490], [600, 420], [900, 410], [1200, 460], [1500, 560], [1750, 620], [1920, 600]] }],
    lakes: [{ name: 'Carolasee', x: 1430, y: 900, rx: 60, ry: 26 }],
    rails: [{ name: 'Bahn', w: 26, pts: [[0, 960], [500, 950], [900, 1000], [1920, 1020]] }],
    parks: [{ name: 'Großer Garten', style: 'barock', pts: [[1240, 780], [1640, 780], [1640, 960], [1240, 960]] }],
    roads: [{ pts: [[700, 300], [760, 140]], w: 8, a: 0.10, name: 'Hauptstraße' }, { pts: [[860, 560], [900, 940]], w: 7, a: 0.10, name: 'Prager Straße' }],
    landmarks: [
      { n: 'Frauenkirche', x: 980, y: 640, type: 0, day: 0, icon: 'frauenkirche_dd' },
      { n: 'Zwinger', x: 660, y: 640, type: 1, day: 0, icon: 'zwinger' },
      { n: 'Hauptbahnhof', x: 820, y: 920, type: 2, day: 0, icon: 'hbf_modern' },
      { n: 'Semperoper', x: 760, y: 530, type: 2, day: 2, icon: 'semperoper' },
      { n: 'Goldener Reiter', x: 820, y: 290, type: 3, day: 4, icon: 'engel' },
      { n: 'Blaues Wunder', x: 1800, y: 760, type: 0, day: 6, icon: 'blauwunder' },
      { n: 'Gläserne Manufaktur', x: 1150, y: 760, type: 4, day: 8, icon: 'glasturm' },
      { n: 'Neustadt', x: 1100, y: 240, type: 1, day: 10, icon: 'giebel' },
    ],
    anim: [{ k: 'boat', kind: 'faehre', pts: [[60, 545], [600, 425], [1200, 465], [1880, 600]], sp: 12 }],
  },
  frankfurt: {
    level: 'Sehr schwer', bridges: 2, lines: 3, buses: 3, spawnMul: 1.25, overT: 30,
    name: 'Frankfurt', sub: 'Mainhattan – Skyline, Römer, Messeturm, Gleisfeld und Main', center: { x: 980, y: 560 },
    water: [{ name: 'Main', w: 110, pts: [[0, 660], [400, 630], [800, 670], [1200, 650], [1600, 710], [1920, 690]] }],
    lakes: [],
    rails: [{ name: 'Gleisfeld', w: 34, pts: [[0, 420], [300, 440], [560, 470]] }, { name: 'Bahn', w: 24, pts: [[0, 520], [560, 490]] }, { name: 'Bahn', w: 22, pts: [[560, 480], [700, 900], [760, 1080]] }],
    parks: [{ name: 'Palmengarten', style: 'wald', pts: [[120, 150], [320, 150], [320, 300], [120, 300]] }],
    roads: [{ pts: [[780, 460], [1460, 420]], w: 8, a: 0.10, name: 'Zeil' }, { pts: [[900, 860], [1500, 880]], w: 6, a: 0.08, name: 'Schweizer Straße' }],
    landmarks: [
      { n: 'Römer', x: 1080, y: 540, type: 0, day: 0, icon: 'roemer' },
      { n: 'Hauptbahnhof', x: 640, y: 450, type: 1, day: 0, icon: 'bahnhof' },
      { n: 'Bankenviertel', x: 880, y: 380, type: 2, day: 0, icon: 'skyline' },
      { n: 'Kaiserdom', x: 1240, y: 520, type: 1, day: 2, icon: 'dom' },
      { n: 'Messeturm', x: 400, y: 280, type: 3, day: 4, icon: 'messeturm' },
      { n: 'Sachsenhausen', x: 1240, y: 860, type: 0, day: 6, icon: 'fachwerk' },
      { n: 'Museumsufer', x: 900, y: 790, type: 4, day: 8, icon: 'villa' },
      { n: 'Alte Oper', x: 760, y: 250, type: 2, day: 10, icon: 'semperoper' },
    ],
    anim: [{ k: 'boat', kind: 'kahn', pts: [[60, 660], [800, 665], [1860, 695]], sp: 11 }, { k: 'glow', x: 880, y: 300, r: 80, col: 'rgba(56,189,248,A)', night: true }],
  },
  amsterdam: {
    level: 'Extrem', bridges: 3, lines: 3, buses: 3, spawnMul: 1.3, overT: 28,
    name: 'Amsterdam', sub: 'Grachtengürtel, IJ und Amstel – überall Wasser, jede Strecke kostet Brücken', center: { x: 960, y: 520 },
    water: [
      { name: 'IJ', w: 130, pts: [[0, 160], [600, 140], [1200, 160], [1920, 140]] },
      { name: 'Herengracht', w: 22, pts: ring(960, 230, 230, 1.45, 0.95, 0.12, Math.PI - 0.12, 10) },
      { name: 'Keizersgracht', w: 22, pts: ring(960, 230, 430, 1.45, 0.95, 0.10, Math.PI - 0.10, 12) },
      { name: 'Prinsengracht', w: 24, pts: ring(960, 230, 630, 1.4, 0.95, 0.08, Math.PI - 0.08, 14) },
      { name: 'Amstel', w: 54, pts: [[1500, 1080], [1380, 860], [1250, 680], [1170, 500], [1120, 330]] },
      { name: 'Leidsegracht', w: 16, pts: [[520, 520], [340, 760], [200, 1000]] },
    ],
    lakes: [],
    parks: [{ name: 'Vondelpark', style: 'wald', pts: [[300, 880], [560, 840], [720, 900], [700, 1000], [320, 1010]] }],
    roads: [{ pts: [[960, 330], [960, 640]], w: 7, a: 0.10, name: 'Damrak' }],
    landmarks: [
      { n: 'Centraal Station', x: 960, y: 330, type: 0, day: 0, icon: 'centraal' },
      { n: 'Dam', x: 960, y: 560, type: 1, day: 0, icon: 'rathaus_barock' },
      { n: 'Rijksmuseum', x: 860, y: 950, type: 2, day: 0, icon: 'rijks' },
      { n: 'Westerkerk', x: 520, y: 410, type: 0, day: 2, icon: 'christuskirche' },
      { n: 'Grachtenhäuser', x: 1500, y: 580, type: 3, day: 4, icon: 'grachten' },
      { n: 'De Gooyer', x: 1790, y: 620, type: 1, day: 6, icon: 'muehle' },
      { n: 'Jordaan', x: 210, y: 380, type: 4, day: 8, icon: 'giebel' },
      { n: 'Magere Brug', x: 1520, y: 940, type: 2, day: 10, icon: 'kran_alt' },
    ],
    anim: [{ k: 'boat', kind: 'faehre', pts: [[960, 210], [980, 90]], sp: 6 }, { k: 'boat', kind: 'kahn', pts: [[100, 150], [1800, 145]], sp: 10 }, { k: 'boat', kind: 'segel', pts: ring(960, 230, 430, 1.45, 0.95, 0.3, 2.8, 8), sp: 5 }],
  },
  venedig: {
    level: 'Extrem', bridges: 3, lines: 3, buses: 3, spawnMul: 1.3, overT: 26, ferry: 1, money: 140,
    name: 'Venedig', sub: 'Lagune, Canal Grande und tausend Kanäle – ohne Fähren geht hier nichts', center: { x: 960, y: 560 },
    water: [
      { name: 'Laguna', w: 150, pts: [[0, 110], [700, 120], [1300, 100], [1920, 120]] },
      { name: 'Canale della Giudecca', w: 170, pts: [[0, 850], [700, 830], [1200, 815], [1920, 780]] },
      { name: 'Canal Grande', w: 56, pts: [[200, 150], [380, 330], [640, 400], [880, 340], [1060, 440], [990, 620], [1160, 740], [1480, 780], [1700, 860]] },
      { name: '', w: 14, pts: [[560, 160], [600, 380]] },
      { name: '', w: 14, pts: [[600, 460], [560, 850]] },
      { name: '', w: 14, pts: [[1320, 170], [1260, 750]] },
      { name: '', w: 14, pts: [[1600, 170], [1640, 800]] },
      { name: '', w: 14, pts: [[120, 560], [560, 560]] },
    ],
    lakes: [],
    roads: [],
    landmarks: [
      { n: 'Markusplatz', x: 1440, y: 680, type: 0, day: 0, icon: 'markus' },
      { n: 'Rialto', x: 1080, y: 560, type: 1, day: 0, icon: 'rialto' },
      { n: 'Santa Lucia', x: 230, y: 340, type: 2, day: 0, icon: 'stazione' },
      { n: 'Campanile', x: 1420, y: 500, type: 1, day: 2, icon: 'campanile' },
      { n: 'Salute', x: 1240, y: 960, type: 3, day: 4, icon: 'salute' },
      { n: 'Dogenpalast', x: 1760, y: 620, type: 0, day: 6, icon: 'dogenpalast' },
      { n: 'Arsenale', x: 1800, y: 380, type: 4, day: 8, icon: 'hafen' },
      { n: 'Dorsoduro', x: 330, y: 680, type: 2, day: 10, icon: 'gondel' },
    ],
    anim: [{ k: 'boat', kind: 'gondel', pts: [[400, 340], [640, 405], [880, 345]], sp: 5 }, { k: 'boat', kind: 'gondel', pts: [[1060, 450], [990, 620], [1160, 740]], sp: 4 }, { k: 'boat', kind: 'faehre', pts: [[200, 840], [1800, 790]], sp: 12 }, { k: 'boat', kind: 'segel', pts: [[300, 100], [1500, 110]], sp: 7 }],
  },
});
Object.assign(MAP_SCALE, { eutin: 1.15, wismar: 1.2, rostock: 1.3, ratzeburg: 1.25, dresden: 1.3, frankfurt: 1.3, amsterdam: 1.4, venedig: 1.35 });
Object.assign(STREETS, {
  eutin: ['Lübecker Straße', 'Peterstraße', 'Stolbergstraße', 'Am Rosengarten', 'Bahnhofstraße', 'Plöner Straße', 'Weidestraße', 'Albert-Mahlstedt-Straße', 'Am Schloss', 'Elisabethstraße'],
  wismar: ['Lübsche Straße', 'Krämerstraße', 'Hinter dem Rathaus', 'Dankwartstraße', 'Frische Grube', 'ABC-Straße', 'Mecklenburger Straße', 'Poeler Straße', 'Spiegelberg', 'Bürgermeister-Haupt-Straße'],
  rostock: ['Kröpeliner Straße', 'Lange Straße', 'Doberaner Platz', 'Steintor', 'Am Strande', 'Schröderplatz', 'Holbeinplatz', 'Mühlendamm', 'Patriotischer Weg', 'Hundertmännerstraße', 'Dierkower Damm'],
  ratzeburg: ['Herrenstraße', 'Schrangenstraße', 'Domstraße', 'Bäckerstraße', 'Unter den Linden', 'Seestraße', 'Lüneburger Damm', 'Schweriner Straße', 'Bahnhofsallee', 'Fischerstraße'],
  dresden: ['Altmarkt', 'Postplatz', 'Pirnaischer Platz', 'Albertplatz', 'Bautzner Straße', 'Pillnitzer Straße', 'Neumarkt', 'Schillerplatz', 'Wilsdruffer Straße', 'Louisenstraße', 'Straßburger Platz', 'Ammonstraße'],
  frankfurt: ['Hauptwache', 'Konstablerwache', 'Willy-Brandt-Platz', 'Bockenheimer Warte', 'Eschenheimer Tor', 'Ostendstraße', 'Südbahnhof', 'Westend', 'Nordend', 'Berger Straße', 'Opernplatz', 'Mainkai'],
  amsterdam: ['Leidseplein', 'Rembrandtplein', 'Waterlooplein', 'Nieuwmarkt', 'Spui', 'Kalverstraat', 'Haarlemmerstraat', 'Weteringschans', 'Utrechtsestraat', 'Rozengracht', 'Muntplein', 'Frederiksplein'],
  venedig: ['San Polo', 'Cannaregio', 'Castello', 'San Marco', 'Santa Croce', 'Campo Santo Stefano', 'Fondamenta Nove', 'San Zaccaria', 'Ca’ d’Oro', 'Accademia', 'Zattere', 'San Tomà'],
});
