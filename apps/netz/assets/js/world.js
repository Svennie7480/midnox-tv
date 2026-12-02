// midnox Netz – Spielwelt: Karte, Haltestellen, Fahrgäste, Linien, Busse, Routing
'use strict';
const W = 1920, H = 1080, TOP = 96, BOT = 130;
const SHAPES = ['kreis', 'dreieck', 'quadrat', 'stern', 'raute', 'kreuz', 'tropfen', 'fuenfeck'];
const LINE_COLORS = ['#f43f5e', '#3b82f6', '#facc15', '#22c55e', '#a855f7', '#f97316', '#06b6d4'];
const LINE_NAMES = ['Rot', 'Blau', 'Gelb', 'Grün', 'Lila', 'Orange', 'Türkis'];
// Fahrzeuge im Betriebshof
const VEH = {
  mini:   { n: 'Kleinbus',     cap: 4,  sp: 1.25, len: 32, price: 60,  ic: '🚐', d: 'Wendig und schnell, wenig Platz' },
  solo:   { n: 'Linienbus',    cap: 6,  sp: 1.0,  len: 40, price: 90,  ic: '🚌', d: 'Der Klassiker' },
  ebus:   { n: 'E-Bus',        cap: 8,  sp: 1.12, len: 42, price: 160, ic: '⚡', d: 'Leise, zügig, etwas mehr Platz' },
  gelenk: { n: 'Gelenkbus',    cap: 10, sp: 0.92, len: 56, price: 180, ic: '🚍', d: 'Viel Platz, etwas träger' },
  doppel: { n: 'Doppeldecker', cap: 14, sp: 0.85, len: 46, price: 240, ic: '🚎', d: 'Zwei Etagen, gemütliches Tempo' },
  tram:   { n: 'Stadtbahn',    cap: 20, sp: 1.08, len: 74, price: 380, ic: '🚊', d: 'Die große Lösung für volle Linien' },
  faehre: { n: 'Fähre',        cap: 12, sp: 0.8,  len: 52, price: 150, ic: '⛴', d: 'Fährt nur auf Fährlinien – übers Wasser ohne Brücke', ferry: true },
};
const VEH_ORDER = ['mini', 'solo', 'ebus', 'gelenk', 'doppel', 'tram'];
const WEATHER = {
  klar:   { n: 'Klar',   ic: '☀️', sp: 1.0,  pax: 1.0 },
  wolken: { n: 'Wolkig', ic: '⛅', sp: 1.0,  pax: 1.0 },
  regen:  { n: 'Regen',  ic: '🌧', sp: 0.9,  pax: 1.15 },
  schnee: { n: 'Schnee', ic: '❄️', sp: 0.75, pax: 1.1 },
  nebel:  { n: 'Nebel',  ic: '🌫', sp: 0.85, pax: 1.0 },
  sturm:  { n: 'Sturm',  ic: '⛈', sp: 0.8,  pax: 1.2 },
};
const STREETS = {
  luebeck: ['Breite Straße', 'Königstraße', 'Mühlenstraße', 'Kohlmarkt', 'Sandstraße', 'Beckergrube', 'Fackenburger Allee', 'Moislinger Allee', 'Kronsforder Allee', 'Ratzeburger Allee', 'Travemünder Allee', 'Schwartauer Allee', 'Lindenplatz', 'Klingenberg', 'Possehlstraße'],
  hamburg: ['Jungfernstieg', 'Mönckebergstraße', 'Rathausmarkt', 'Landungsbrücken', 'Reeperbahn', 'Dammtor', 'Sternschanze', 'Altona', 'Barmbek', 'Eppendorfer Baum', 'Hoheluft', 'St. Pauli', 'Hafencity', 'Berliner Tor', 'Gänsemarkt'],
  kiel: ['Holstenstraße', 'Dreiecksplatz', 'Kiellinie', 'Wilhelmplatz', 'Exerzierplatz', 'Westring', 'Gaarden', 'Vinetaplatz', 'Knooper Weg', 'Olshausenstraße', 'Sophienblatt', 'Alte Feuerwache', 'Hasseldieksdammer Weg', 'Schrevenpark'],
  hannover: ['Kopernikusstraße', 'Weidendamm', 'Schneiderberg', 'Callinstraße', 'Fenskestraße', 'Kniestraße', 'Lodystraße', 'Nordfeldstraße', 'Strangriede', 'Bodestraße', 'Asternstraße', 'Oberstraße', 'Warstraße', 'Heisenstraße', 'Appelstraße'],
  herrenhausen: ['Herrenhäuser Markt', 'Nienburger Straße', 'Haltenhoffstraße', 'Herrenhäuser Kirchweg', 'Alte Herrenhäuser Straße', 'Am Großen Garten', 'Burgstraße', 'Wilhelm-Busch-Straße', 'Appelstraße', 'Königsworther Platz', 'Schneiderberg'],
  koeln: ['Neumarkt', 'Rudolfplatz', 'Friesenplatz', 'Ebertplatz', 'Heumarkt', 'Appellhofplatz', 'Barbarossaplatz', 'Zülpicher Platz', 'Deutzer Freiheit', 'Severinstraße', 'Ehrenstraße', 'Chlodwigplatz', 'Breslauer Platz', 'Hansaring'],
  muenchen: ['Stachus', 'Odeonsplatz', 'Sendlinger Tor', 'Isartor', 'Giselastraße', 'Münchner Freiheit', 'Universität', 'Max-Weber-Platz', 'Goetheplatz', 'Theresienwiese', 'Lenbachplatz', 'Leopoldstraße', 'Nordbad', 'Hohenzollernplatz'],
  berlin: ['Unter den Linden', 'Friedrichstraße', 'Ernst-Reuter-Platz', 'Hansaplatz', 'Kulturforum', 'Lützowplatz', 'Nollendorfplatz', 'Turmstraße', 'Wittenbergplatz', 'Kurfürstendamm', 'Pariser Platz', 'Alt-Moabit', 'Bundesratufer', 'Lehrter Straße'],
  timmendorf: ['Strandallee', 'Poststraße', 'Kurpromenade', 'Timmendorfer Platz', 'Niendorfer Weg', 'Hemmelsdorf', 'Wohldstraße', 'Bergstraße', 'Am Kurpark'],
  segeberg: ['Kurhausstraße', 'Hamburger Straße', 'Oldesloer Straße', 'Lübecker Straße', 'Kirchstraße', 'Marktplatz', 'Am Kalkberg', 'Seestraße', 'Ihlsee', 'Burgfeldstraße'],
  schwartau: ['Lübecker Straße', 'Eutiner Ring', 'Auguststraße', 'Am Kurpark', 'Rensefelder Weg', 'Cleverbrück', 'Am Riesebusch', 'Elisabethstraße', 'Schwartauer Landstraße', 'Ludwig-Jahn-Straße'],
  travemuende: ['Vorderreihe', 'Kaiserallee', 'Kurgartenstraße', 'Bertlingstraße', 'Am Fahrenberg', 'Priwall', 'Rose', 'Ivendorf', 'Mecklenburger Landstraße', 'Torstraße'],
  lueneburg: ['Am Sande', 'Bardowicker Straße', 'Grapengießerstraße', 'Stintmarkt', 'Lünertorstraße', 'Rote Straße', 'Am Markt', 'Neue Sülze', 'Bahnhofstraße', 'Altenbrückertor', 'Uelzener Straße'],
  bremen: ['Domshof', 'Obernstraße', 'Sögestraße', 'Schlachte', 'Am Brill', 'Ostertor', 'Steintor', 'Neustadt', 'Hohentor', 'Faulenstraße', 'Böttcherstraße', 'Doventor'],
};
const DAY = 22, DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

const MAPS = {
  luebeck: {
    level: 'Mittel', name: 'Lübeck', sub: 'Trave & Wakenitz – die Altstadt liegt auf einer Insel', bridges: 3, lines: 3, buses: 3,
    center: { x: 960, y: 560 },
    water: [
      { name: 'Trave', w: 64, pts: [[620, 0], [640, 160], [700, 300], [720, 420], [700, 560], [720, 700], [800, 840], [980, 920], [1160, 990], [1300, 1080]] },
      { name: 'Wakenitz', w: 46, pts: [[1400, 0], [1330, 180], [1240, 320], [1200, 460], [1220, 620], [1180, 760], [1060, 880], [980, 920]] },
    ],
    lakes: [],
  },
  hamburg: {
    level: 'Schwer', name: 'Hamburg', sub: 'Elbe und Alster – viel Wasser, wenig Brücken', bridges: 3, lines: 3, buses: 3,
    center: { x: 900, y: 470 },
    water: [
      { name: 'Elbe', w: 110, pts: [[0, 760], [300, 740], [600, 790], [900, 770], [1200, 820], [1500, 790], [1920, 840]] },
      { name: 'Alster', w: 34, pts: [[1040, 96], [1010, 250], [980, 380], [970, 470]] },
    ],
    lakes: [{ name: 'Außenalster', x: 990, y: 330, rx: 95, ry: 70 }],
  },
  berlin: {
    name: 'Berlin', sub: 'Tiergarten, Spree & Landwehrkanal – Wahrzeichen statt Bauland', level: 'Sehr schwer', bridges: 2, lines: 3, buses: 3,
    spawnMul: 1.25, overT: 30, center: { x: 980, y: 600 },
    water: [
      { name: 'Spree', w: 50, pts: [[0, 330], [150, 350], [300, 300], [430, 250], [560, 290], [660, 360], [760, 400], [880, 392], [1000, 350], [1100, 300], [1200, 330], [1300, 380], [1390, 430], [1480, 448], [1560, 410], [1660, 370], [1780, 380], [1920, 350]] },
      { name: 'Landwehrkanal', w: 32, pts: [[0, 905], [250, 885], [450, 868], [640, 902], [860, 930], [1100, 915], [1350, 942], [1600, 922], [1920, 962]] },
    ],
    lakes: [{ name: 'Neuer See', x: 690, y: 790, rx: 62, ry: 28 }],
    // Tiergarten: hier entstehen keine normalen Haltestellen
    parks: [{ name: 'Tiergarten', pts: [[420, 480], [560, 455], [700, 445], [790, 470], [1000, 438], [1200, 432], [1330, 470], [1420, 520], [1435, 640], [1425, 780], [1300, 845], [1100, 858], [900, 862], [760, 850], [600, 842], [470, 800], [415, 690]] }],
    landmarks: [
      { n: 'Siegessäule', x: 940, y: 650, type: 0, day: 0, icon: 'saeule' },
      { n: 'Brandenburger Tor', x: 1505, y: 700, type: 2, day: 0, icon: 'tor' },
      { n: 'Schloss Bellevue', x: 845, y: 488, type: 1, day: 0, icon: 'schloss' },
      { n: 'Reichstag', x: 1430, y: 540, type: 0, day: 2, icon: 'reichstag' },
      { n: 'Hauptbahnhof', x: 1235, y: 245, type: 3, day: 4, icon: 'hbf' },
      { n: 'Zoologischer Garten', x: 470, y: 838, type: 1, day: 6, icon: 'zoo' },
      { n: 'Potsdamer Platz', x: 1600, y: 830, type: 4, day: 8, icon: 'potsdamer' },
      { n: 'Fritz-Schloss-Park', x: 1080, y: 150, type: 2, day: 10, icon: 'fritz' },
    ],
  },
};

// Karten werden vergrößert: mehr Platz, die Kamera zoomt im Lauf des Spiels heraus
const MAP_SCALE = { timmendorf: 1.15, segeberg: 1.15, schwartau: 1.2, travemuende: 1.2, lueneburg: 1.2, bremen: 1.25, luebeck: 1.35, hamburg: 1.35, kiel: 1.3, hannover: 1.35, herrenhausen: 1.25, koeln: 1.3, muenchen: 1.3, berlin: 1 };
function scaleMap(m, S) {
  if (m._scaled) return; m._scaled = true; m.S = S; m.W = Math.round(W * S); m.H = Math.round(H * S);
  if (S === 1) return;
  const sp = a => a.map(p => [p[0] * S, p[1] * S]);
  m.center = { x: m.center.x * S, y: m.center.y * S };
  (m.water || []).forEach(w => { w.pts = sp(w.pts); w.w *= S; });
  (m.rails || []).forEach(w => { w.pts = sp(w.pts); w.w *= S; });
  (m.lakes || []).forEach(l => { l.x *= S; l.y *= S; l.rx *= S; l.ry *= S; });
  (m.parks || []).forEach(k => { k.pts = sp(k.pts); });
  (m.roads || []).forEach(r => { r.pts = sp(r.pts); r.w *= S; });
  (m.landmarks || []).forEach(l => { l.x *= S; l.y *= S; });
  (m.anim || []).forEach(a => { if (a.pts) a.pts = sp(a.pts); if (a.x != null) { a.x *= S; a.y *= S; } if (a.r) a.r *= S; if (a.sp) a.sp *= S; });
}

const G = {
  // ---------- Zustand
  reset(mapId) {
    const m = MAPS[mapId] || MAPS.luebeck;
    scaleMap(m, MAP_SCALE[mapId] || 1.3);
    Object.assign(G, {
      mapId: mapId in MAPS ? mapId : 'luebeck', map: m, t: 0, speed: 1, paused: false, over: false,
      depot: [], freeFerry: 0, creative: false, rule: null, challenge: null, ach: { storm: 0 }, money: m.money || (m.level === 'Sehr leicht' ? 160 : m.level === 'Leicht' ? 130 : 100), earned: 0,
      wx: { k: 'klar', t: DAY * (1 + Math.random()) }, events: [], nextEvT: DAY * (0.8 + Math.random() * 0.6), jam: {},
      stops: [], lines: [], score: 0, week: 0, nextStopT: 2, uid: 1,
      freeLines: m.lines, freeBuses: m.buses, freeBridges: m.bridges, bigBuses: 0, hubs: 0,
      W: m.W, H: m.H, S: m.S, cam: null, hold: false,
      fx: [], msg: null, upgradePending: false, overStop: null, delivered: [0, 0, 0, 0, 0, 0, 0, 0],
      hist: [], histT: 0, mission: null, noLines: false,
    });
    if (m.ferry) { G.freeFerry = m.ferry; G.depot.push('faehre'); }
    const c = m.center;
    G.overT = m.overT || 40; G.lmDone = {};
    if (m.landmarks) G.landmarksDue();
    else { const types = [0, 1, 2]; types.sort(() => Math.random() - 0.5); for (let i = 0; i < 3; i++) G.addStop(types[i], 200, c); }
    G.route();
  },
  // ---------- Kamera: startet nah an der Innenstadt, zoomt bis Woche 6 auf die ganze Karte
  camTarget() {
    const zEnd = Math.max(W / G.W, H / G.H), z0 = Math.max(zEnd, 1.55);
    const p = Math.min(1, G.t / (DAY * 7 * 6)), e = 1 - Math.pow(1 - p, 2);
    let z = z0 + (zEnd - z0) * e;
    const c = G.map.center, wc = { x: G.W / 2, y: G.H / 2 };
    let cx = c.x + (wc.x - c.x) * e, cy = c.y + (wc.y - c.y) * e;
    // alle Haltestellen müssen sichtbar bleiben
    if (G.stops.length) {
      let a = 1e9, b = 1e9, cc = -1e9, d = -1e9; for (const s of G.stops) { a = Math.min(a, s.x); b = Math.min(b, s.y); cc = Math.max(cc, s.x); d = Math.max(d, s.y); }
      a -= 110; cc += 170; b -= 80; d += 70;
      const sw = W - 120, sh = H - TOP - BOT - 40;
      z = Math.max(zEnd, Math.min(z, sw / (cc - a), sh / (d - b)));
      const hw = W / 2 / z, hh = H / 2 / z;
      if (a < cx - hw + 60 / z) cx = a + hw - 60 / z; if (cc > cx + hw - 60 / z) cx = cc - hw + 60 / z;
      if (b < cy - hh + (TOP + 20) / z) cy = b + hh - (TOP + 20) / z; if (d > cy + hh - (BOT + 20) / z) cy = d - hh + (BOT + 20) / z;
    }
    const hw = W / 2 / z, hh = H / 2 / z;
    cx = G.W <= hw * 2 ? G.W / 2 : Math.max(hw, Math.min(G.W - hw, cx));
    cy = G.H <= hh * 2 ? G.H / 2 : Math.max(hh, Math.min(G.H - hh, cy));
    return { x: cx, y: cy, z };
  },
  // sichtbarer, freier Bereich (ohne Kopf- und Fußleiste) in Weltkoordinaten
  viewRect(c) {
    c = c || G.camTarget();
    const r = { x0: c.x - (W / 2 - 70) / c.z, x1: c.x + (W / 2 - 200) / c.z, y0: c.y - (H / 2 - TOP - 50) / c.z, y1: c.y + (H / 2 - BOT - 40) / c.z };
    r.x0 = Math.max(r.x0, 70); r.y0 = Math.max(r.y0, 70); r.x1 = Math.min(r.x1, G.W - 90); r.y1 = Math.min(r.y1, G.H - 70);
    return r;
  },
  // ---------- Geometrie
  dist(a, b) { return Math.hypot(a.x - b.x, a.y - b.y); },
  segDist(p, a, b) { const dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy; let t = l ? ((p.x - a[0]) * dx + (p.y - a[1]) * dy) / l : 0; t = Math.max(0, Math.min(1, t)); return Math.hypot(p.x - a[0] - t * dx, p.y - a[1] - t * dy); },
  inWater(p, pad) {
    for (const w of G.barriers()) for (let i = 1; i < w.pts.length; i++) if (G.segDist(p, w.pts[i - 1], w.pts[i]) < w.w / 2 + pad) return true;
    for (const l of G.map.lakes) { const dx = (p.x - l.x) / (l.rx + pad), dy = (p.y - l.y) / (l.ry + pad); if (dx * dx + dy * dy < 1) return true; }
    return false;
  },
  // Wasser und Bahngleise: beides braucht eine Brücke
  barriers() { return G.map._bar || (G.map._bar = (G.map.water || []).concat(G.map.rails || [])); },
  inPoly(p, pts) { let o = false; for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) { const a = pts[i], b = pts[j]; if ((a[1] > p.y) !== (b[1] > p.y) && p.x < (b[0] - a[0]) * (p.y - a[1]) / (b[1] - a[1]) + a[0]) o = !o; } return o; },
  // Park oder Wahrzeichen: kein Platz für normale Haltestellen
  blocked(p) {
    for (const k of G.map.parks || []) if (G.inPoly(p, k.pts)) return true;
    for (const l of G.map.landmarks || []) if (Math.hypot(p.x - l.x, p.y - (l.y - 30)) < 115) return true;
    return false;
  },
  landmarksDue() {
    let added = null;
    for (const l of G.map.landmarks || []) {
      if (G.lmDone[l.n] || G.t < l.day * DAY) continue;
      G.lmDone[l.n] = true;
      const st = { id: G.uid++, x: l.x, y: l.y, type: l.type, pax: [], over: 0, cap: 6, born: G.t, spawnT: 4 + Math.random() * 5, hub: false, name: l.n };
      G.stops.push(st); G.fx.push({ k: 'ring', x: st.x, y: st.y, t: 0, d: 1.6, c: '#facc15' }); added = st;
    }
    if (added) G.route();
    return added;
  },
  cross(a, b, c, d) { const o = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return o(a, b, c) * o(a, b, d) < 0 && o(c, d, a) * o(c, d, b) < 0; },
  // Kreuzt die Strecke a→b Wasser? (zählt Flüsse und Seen)
  wet(pts) {
    for (let i = 1; i < pts.length; i++) {
      const a = [pts[i - 1].x, pts[i - 1].y], b = [pts[i].x, pts[i].y];
      for (const w of G.barriers()) for (let j = 1; j < w.pts.length; j++) if (G.cross(a, b, w.pts[j - 1], w.pts[j])) return true;
      for (let s = 0; s <= 20; s++) { const p = { x: a[0] + (b[0] - a[0]) * s / 20, y: a[1] + (b[1] - a[1]) * s / 20 }; for (const l of G.map.lakes) { const dx = (p.x - l.x) / l.rx, dy = (p.y - l.y) / l.ry; if (dx * dx + dy * dy < 1) return true; } }
    }
    return false;
  },
  // Metro-Stil: gerade + 45° (oktilinear)
  bend(a, b) {
    const dx = b.x - a.x, dy = b.y - a.y, ax = Math.abs(dx), ay = Math.abs(dy);
    if (ax < 2 || ay < 2 || Math.abs(ax - ay) < 2) return [a, b];
    const m = ax > ay ? { x: a.x + Math.sign(dx) * (ax - ay), y: a.y } : { x: a.x, y: a.y + Math.sign(dy) * (ay - ax) };
    return [a, m, b];
  },
  // ---------- Haltestellen
  addStop(type, radius, near) {
    const c = near || G.map.center;
    const R = radius || Math.min(820 * G.S, 250 + G.t / DAY * 34 * G.S);
    const vr = G.viewRect();
    for (let tries = 0; tries < 400; tries++) {
      const ang = Math.random() * Math.PI * 2, r = Math.sqrt(Math.random()) * R;
      const p = { x: Math.round(c.x + Math.cos(ang) * r * 1.45), y: Math.round(c.y + Math.sin(ang) * r * 0.85) };
      if (p.x < vr.x0 || p.x > vr.x1 || p.y < vr.y0 || p.y > vr.y1) continue;
      if (G.inWater(p, 34) || G.blocked(p)) continue;
      if (G.stops.some(s => G.dist(s, p) < 125)) continue;
      if (type == null) {
        const have = new Set(G.stops.map(s => s.type)), r2 = Math.random(), wk = G.t / DAY / 7;
        if (r2 < 0.05 + Math.min(0.06, wk * 0.01) && G.stops.length > 6) { const rare = [3, 4, 5, 6, 7].filter(x => !have.has(x)); type = rare.length ? rare[Math.floor(Math.random() * rare.length)] : [3, 4, 5, 6, 7][Math.floor(Math.random() * 5)]; }
        else type = r2 < 0.55 ? 0 : r2 < 0.8 ? 1 : 2;
      }
      const used = new Set(G.stops.map(q => q.sname)), pool = (STREETS[G.mapId] || []).filter(n => !used.has(n));
      const s = { id: G.uid++, x: p.x, y: p.y, type, pax: [], over: 0, cap: 6, born: G.t, spawnT: 3 + Math.random() * 6, hub: false, sname: pool.length ? pool[Math.floor(Math.random() * pool.length)] : 'Haltestelle ' + G.uid };
      G.stops.push(s);
      G.fx.push({ k: 'ring', x: s.x, y: s.y, t: 0, d: 1.2, c: '#ffffff' });
      return s;
    }
    return null;
  },
  types() { return [...new Set(G.stops.map(s => s.type))]; },
  spawnPax(s) {
    const ts = G.types().filter(t => t !== s.type); if (!ts.length) return;
    // seltene Formen seltener als Ziel
    const w = ts.map(t => t < 3 ? 1 : 0.35), sum = w.reduce((a, b) => a + b, 0); let r = Math.random() * sum, d = ts[0];
    for (let i = 0; i < ts.length; i++) { r -= w[i]; if (r <= 0) { d = ts[i]; break; } }
    s.pax.push({ to: d, t: G.t, ox: s.x, oy: s.y });
  },
  // ---------- Linien
  stopById(id) { return G.stops.find(s => s.id === id); },
  newLine(stopId, ferry) {
    if (ferry ? G.freeFerry <= 0 : G.freeLines <= 0) return null;
    const used = G.lines.map(l => l.c);
    const c = [0, 1, 2, 3, 4, 5, 6].find(i => used.indexOf(i) < 0);
    if (c == null) return null;
    const l = { c, stops: [stopId], loop: false, buses: [], path: null, ferry: !!ferry, carried: 0, earned: 0, occ: 0 };
    G.lines.push(l); if (ferry) G.freeFerry--; else G.freeLines--;
    return l;
  },
  lineSegs(l) { const out = []; for (let i = 1; i < l.stops.length; i++) out.push([l.stops[i - 1], l.stops[i]]); if (l.loop) out.push([l.stops[l.stops.length - 1], l.stops[0]]); return out; },
  bridgesUsed() { let n = 0; for (const l of G.lines) if (!l.ferry) for (const [a, b] of G.lineSegs(l)) if (G.wet(G.bend(G.stopById(a), G.stopById(b)))) n++; return n; },
  // Haltestelle an ein Ende anhängen. @return Fehlertext oder ''
  extend(l, end, stopId) {
    const endId = end === 0 ? l.stops[0] : l.stops[l.stops.length - 1];
    if (stopId === endId) return 'same';
    if (l.loop) return 'Diese Linie ist ein Ring';
    const other = end === 0 ? l.stops[l.stops.length - 1] : l.stops[0];
    const a = G.stopById(endId), b = G.stopById(stopId);
    if (l.stops.indexOf(stopId) >= 0) {
      if (stopId === other && l.stops.length >= 3) { const w = !l.ferry && G.wet(G.bend(a, b)); if (w && G.freeBridges <= 0) return 'Keine Brücke mehr frei'; if (w) G.freeBridges--; l.loop = true; G.rebuild(); return ''; }
      return 'Haltestelle liegt schon auf dieser Linie';
    }
    if (!l.ferry && G.wet(G.bend(a, b))) { if (G.freeBridges <= 0) return 'Keine Brücke mehr frei – Wasser im Weg'; G.freeBridges--; }
    if (end === 0) l.stops.unshift(stopId); else l.stops.push(stopId);
    if (l.stops.length === 2 && !l.buses.length) G.addBus(l);
    G.rebuild();
    return '';
  },
  removeStop(l, stopId) {
    const i = l.stops.indexOf(stopId); if (i < 0) return;
    // Brücken der wegfallenden Strecken zurückgeben
    const before = G.bridgesUsed();
    l.stops.splice(i, 1);
    if (l.loop && l.stops.length < 3) l.loop = false;
    if (l.stops.length < 2) { G.deleteLine(l, true); return; }
    G.rebuild();
    G.freeBridges += Math.max(0, before - G.bridgesUsed());
    G.repairBuses(l);
  },
  deleteLine(l, quiet) {
    const before = G.bridgesUsed();
    for (const b of l.buses) { const s = G.stopById(l.stops[Math.min(b.k, l.stops.length - 1)]) || G.stops[0]; if (s) s.pax.push(...b.pax); G.depot.push(b.v || 'solo'); void G.freeBuses++; if (b.big) G.bigBuses++; }
    l.buses = [];
    G.lines.splice(G.lines.indexOf(l), 1); G.freeLines++;
    G.freeBridges += Math.max(0, before - G.bridgesUsed());
    G.rebuild();
  },
  addBus(l, type) {
    if (l.stops.length < 2) return false;
    const ok = id => l.ferry ? id === 'faehre' : id !== 'faehre';
    let i = type && ok(type) ? G.depot.indexOf(type) : -1; if (i < 0) i = G.depot.findIndex(ok); if (i < 0) return false;
    const v = G.depot.splice(i, 1)[0] || 'solo';
    const k = l.buses.length % 2 === 0 ? 0 : l.stops.length - 1;
    l.buses.push({ k, dir: k === 0 ? 1 : -1, s: 0, state: 'dwell', wait: 0.5, pax: [], cap: VEH[v].cap, v, big: VEH[v].cap >= 10, ang: 0, x: 0, y: 0 });
    G.rebuild();
    const b = l.buses[l.buses.length - 1]; b.s = l.stopS[k] || 0;
    return true;
  },
  repairBuses(l) {
    for (const b of l.buses) { b.k = Math.max(0, Math.min(b.k, l.stops.length - 1)); b.s = l.stopS[b.k]; b.state = 'dwell'; b.wait = 0.3; if (!l.loop) { if (b.k === 0) b.dir = 1; if (b.k === l.stops.length - 1) b.dir = -1; } }
  },
  // ---------- Pfade berechnen (mit Parallelversatz bei gemeinsamen Strecken)
  rebuild() {
    const shared = {};
    for (const l of G.lines) for (const [a, b] of G.lineSegs(l)) { const k = Math.min(a, b) + '-' + Math.max(a, b); (shared[k] = shared[k] || []).push(l.c); }
    for (const l of G.lines) {
      const pts = [], stopS = [];
      const segs = G.lineSegs(l);
      let s = 0;
      const push = p => { if (pts.length) { const q = pts[pts.length - 1]; const d = Math.hypot(p.x - q.x, p.y - q.y); if (d < 0.5) return; s += d; } pts.push({ x: p.x, y: p.y, s }); };
      segs.forEach(([a, b], i) => {
        const A = G.stopById(a), B = G.stopById(b);
        const key = Math.min(a, b) + '-' + Math.max(a, b), grp = shared[key], n = grp.length, j = grp.indexOf(l.c);
        const off = (j - (n - 1) / 2) * 11 * (a < b ? 1 : -1);
        const raw = a < b ? G.bend(A, B) : G.bend(B, A).reverse();
        const op = G.offset(raw, off);
        if (i === 0) stopS.push(0);
        op.forEach((p, k2) => { if (k2 === 0 && i > 0) return; push(p); });
        stopS.push(s);
      });
      if (!segs.length) { const A = G.stopById(l.stops[0]); push(A); stopS.push(0); }
      l.path = pts; l.len = s; l.stopS = stopS;
      l.wet = segs.map(([a, b]) => G.wet(G.bend(G.stopById(a), G.stopById(b))));
    }
    G.route();
  },
  offset(pts, d) {
    if (!d) return pts.map(p => ({ x: p.x, y: p.y }));
    const nrm = (a, b) => { const dx = b.x - a.x, dy = b.y - a.y, l = Math.hypot(dx, dy) || 1; return { x: -dy / l, y: dx / l }; };
    const out = [];
    for (let i = 0; i < pts.length; i++) {
      let n;
      if (i === 0) n = nrm(pts[0], pts[1]); else if (i === pts.length - 1) n = nrm(pts[i - 1], pts[i]);
      else { const n1 = nrm(pts[i - 1], pts[i]), n2 = nrm(pts[i], pts[i + 1]); n = { x: n1.x + n2.x, y: n1.y + n2.y }; const l = Math.hypot(n.x, n.y) || 1; const dot = (n1.x * n.x + n1.y * n.y) / l; n = { x: n.x / l / Math.max(0.5, dot), y: n.y / l / Math.max(0.5, dot) }; }
      out.push({ x: pts[i].x + n.x * d, y: pts[i].y + n.y * d });
    }
    return out;
  },
  at(l, s) {
    const p = l.path; if (!p || !p.length) return { x: 0, y: 0, a: 0 };
    if (l.loop) s = ((s % l.len) + l.len) % l.len; else s = Math.max(0, Math.min(l.len, s));
    let lo = 0, hi = p.length - 1;
    while (hi - lo > 1) { const m = (lo + hi) >> 1; if (p[m].s <= s) lo = m; else hi = m; }
    const a = p[lo], b = p[hi], f = b.s - a.s ? (s - a.s) / (b.s - a.s) : 0;
    return { x: a.x + (b.x - a.x) * f, y: a.y + (b.y - a.y) * f, a: Math.atan2(b.y - a.y, b.x - a.x) };
  },
  // ---------- Routing: für jede Form die Anzahl Halte bis zur nächsten Haltestelle dieser Form
  route() {
    const adj = {}; G.stops.forEach(s => adj[s.id] = new Set());
    for (const l of G.lines) for (const [a, b] of G.lineSegs(l)) { adj[a].add(b); adj[b].add(a); }
    G.adj = adj; G.dist2 = {};
    for (const t of G.types()) {
      const d = {}; const q = [];
      G.stops.forEach(s => { if (s.type === t) { d[s.id] = 0; q.push(s.id); } });
      while (q.length) { const x = q.shift(); for (const y of adj[x]) if (d[y] == null) { d[y] = d[x] + 1; q.push(y); } }
      G.dist2[t] = d;
    }
  },
  dd(stopId, t) { const d = G.dist2[t]; return d && d[stopId] != null ? d[stopId] : 1e9; },
  nextStop(l, b) {
    const n = l.stops.length;
    if (l.loop) return l.stops[(b.k + b.dir + n) % n];
    let k = b.k + b.dir; if (k < 0 || k >= n) k = b.k - b.dir;
    return l.stops[Math.max(0, Math.min(n - 1, k))];
  },
  // ---------- Simulation
  step(dt) {
    if (G.over || G.paused || G.hold || G.upgradePending) return;
    G.t += dt;
    const day = Math.floor(G.t / DAY), wk = Math.floor(day / 7);
    if (wk > G.week) { G.week = wk; G.upgradePending = true; if (G.onWeek) G.onWeek(); return; }
    G.weatherStep(dt); G.eventStep(dt);
    if ((G.histT -= dt) <= 0) { G.histT = DAY / 2; G.snap(); }
    // neue Haltestellen
    if (G.map.landmarks) { const lm = G.landmarksDue(); if (lm && G.onLandmark) G.onLandmark(lm); }
    G.nextStopT -= dt;
    if (G.nextStopT <= 0) { if (G.addStop() && G.onStop) G.onStop(); G.nextStopT = Math.max(9, 24 - G.week * 1.6) * (0.7 + Math.random() * 0.6); G.route(); }
    // Fahrgäste
    const rate = (1 + G.week * 0.18 + G.t / DAY * 0.012) * (G.map.spawnMul || 1) * (G.rule === 'ansturm' ? 1.3 : 1) * WEATHER[G.wx.k].pax * (G.rush() ? 1.5 : 1);
    for (const s of G.stops) {
      s.spawnT -= dt * rate;
      if (s.spawnT <= 0) { G.spawnPax(s); s.spawnT = (G.t - s.born < 8 ? 6 : 9) + Math.random() * 9; }
      if (s.pax.length > s.cap) { s.over += dt; if (G.creative && s.over > G.overT - 1) s.over = G.overT - 1; if (s.over >= G.overT) { G.over = true; G.overStop = s; if (G.onOver) G.onOver(); return; } }
      else s.over = Math.max(0, s.over - dt * 0.6);
    }
    // Busse
    for (const l of G.lines) {
      if (l.stops.length < 2) continue;
      for (const b of l.buses) G.moveBus(l, b, dt);
    }
    G.fx = G.fx.filter(f => (f.t += dt) < f.d);
  },
  moveBus(l, b, dt) {
    const spd = 105 * (VEH[b.v] || VEH.solo).sp * WEATHER[G.wx.k].sp * (G.jam[l.c] > G.t ? 0.5 : 1) * (G.S || 1) ** 0.3;
    if (b.state === 'dwell') { b.wait -= dt; if (b.wait > 0) { const p = G.at(l, b.s); b.x = p.x; b.y = p.y; return; } b.state = 'move'; }
    const n = l.stops.length;
    let tk = b.k + b.dir;
    if (l.loop) tk = (tk + n) % n;
    let target = l.stopS[tk];
    if (l.loop) { if (b.dir > 0 && tk === 0) target = l.len; if (b.dir < 0 && b.k === 0) { if (b.s < 1) b.s = l.len; target = l.stopS[tk]; } }
    // weich anfahren und abbremsen
    const rem = Math.abs(target - b.s), v = spd * Math.min(1, 0.35 + rem / 70);
    const mv = v * dt;
    if (mv >= rem) {
      b.s = target; if (l.loop && b.s >= l.len) b.s = 0;
      b.k = tk; G.arrive(l, b);
    } else b.s += mv * Math.sign(target - b.s);
    const p = G.at(l, b.s); b.x = p.x; b.y = p.y;
    const p2 = G.at(l, b.s + 2 * (b.dir || 1)); const ang = Math.atan2(p2.y - p.y, p2.x - p.x); if (Math.hypot(p2.y - p.y, p2.x - p.x) > 0.3) b.ang = ang;
  },
  arrive(l, b) {
    const n = l.stops.length, s = G.stopById(l.stops[b.k]);
    if (!l.loop) { if (b.k === 0) b.dir = 1; else if (b.k === n - 1) b.dir = -1; }
    let moved = 0;
    // aussteigen
    const nx = G.nextStop(l, b);
    b.pax = b.pax.filter(p => {
      if (p.to === s.type) {
        const km = p.ox != null ? Math.hypot(p.ox - s.x, p.oy - s.y) / (G.S || 1) / 100 : 3;
        const fare = Math.max(1, Math.round(0.6 + km * 0.5));
        const f2 = G.rule === 'doppelt' ? fare * 2 : fare; G.score++; G.delivered[p.to]++; s.got = (s.got || 0) + 1; G.money += f2; G.earned += f2; l.carried = (l.carried || 0) + 1; l.earned = (l.earned || 0) + f2; moved++; if (G.wx.k === 'sturm') G.ach.storm++;
        G.fx.push({ k: 'pop', x: s.x, y: s.y, t: 0, d: 1.1, c: LINE_COLORS[l.c], txt: '+' + fare + ' €' }); return false;
      }
      if (G.dd(nx, p.to) >= G.dd(s.id, p.to)) { s.pax.push({ to: p.to, t: G.t }); moved++; return false; }
      return true;
    });
    // einsteigen
    s.pax = s.pax.filter(p => {
      if (b.pax.length >= b.cap) return true;
      if (G.dd(nx, p.to) < G.dd(s.id, p.to)) { b.pax.push(p); moved++; return false; }
      return true;
    });
    if (moved && G.onDeliver) G.onDeliver(l, s, moved);
    if (G.onArrive) G.onArrive(l, b, s);
    const cap = l.buses.reduce((a, q) => a + q.cap, 0) || 1; l.occ = (l.occ || 0) * 0.9 + 0.1 * (l.buses.reduce((a, q) => a + q.pax.length, 0) / cap);
    b.state = 'dwell'; b.wait = 0.35 + moved * 0.12;
  },
  // ---------- Zeitraffer: Netzzustand alle halben Tage festhalten
  snap() {
    const L = G.lines.filter(l => l.stops.length > 1).map(l => [l.c, l.loop ? 1 : 0, l.ferry ? 1 : 0].concat(l.stops));
    const h = G.hist || (G.hist = []), last = h[h.length - 1];
    if (last && Math.abs(last.t - G.t) < 1) h.pop();
    h.push({ t: Math.round(G.t * 10) / 10, n: G.stops.length, L, s: G.score, w: G.wx.k });
  },
  // ---------- Berufsverkehr: morgens und am Nachmittag
  rush() { const d = (G.t % DAY) / DAY; return (d > 0.27 && d < 0.36) || (d > 0.66 && d < 0.75); },
  // ---------- Wetter (Dezember: öfter Schnee)
  weatherStep(dt) {
    const th = G.map.theme; if (th && th.wx) { if (G.wx.k !== th.wx) G.wx = { k: th.wx, t: 1e9 }; return; }
    if ((G.wx.t -= dt) > 0) return;
    const pool = (th && th.wxPool) || ['klar', 'klar', 'wolken', 'wolken', 'regen', 'regen', 'schnee', 'schnee', 'nebel', 'sturm'];
    let k = pool[Math.floor(Math.random() * pool.length)]; if (k === G.wx.k) k = 'wolken'; if (G.rule === 'schnee') k = 'schnee';
    G.wx = { k, t: DAY * (0.7 + Math.random() * 1.1) };
    if (G.onWeather) G.onWeather(k);
  },
  // ---------- Ereignisse
  eventStep(dt) {
    for (const e of G.events) {
      e.t -= dt;
      if (e.k === 'surge' && e.left > 0 && (e.acc = (e.acc || 0) + dt) > e.every) { e.acc = 0; e.left--; const s = G.stopById(e.stop); if (s) G.spawnPax(s); }
    }
    G.events = G.events.filter(e => e.t > 0);
    if ((G.nextEvT -= dt) > 0 || G.stops.length < 4) return;
    G.nextEvT = DAY * (0.9 + Math.random() * 1.0);
    const r = Math.random(), named = G.stops.filter(s => s.name), pick = a => a[Math.floor(Math.random() * a.length)];
    const find = re => named.find(s => re.test(s.name));
    let ev = null;
    if (r < 0.22) { const s = find(/stadion|arena/i) || pick(G.stops); ev = { k: 'surge', ic: '⚽', n: 'Fußballspiel', txt: 'Fußballspiel an ' + (s.name || 'einer Haltestelle') + ' – gleich wird es voll!', stop: s.id, left: 12, every: 0.9, t: 20 }; }
    else if (r < 0.40) { const s = find(/kurpark|musik|kalkberg|platz|markt/i) || pick(G.stops); ev = { k: 'surge', ic: '🎵', n: 'Konzert', txt: 'Konzert ' + (s.name ? 'am ' + s.name : 'in der Stadt') + ' – viele wollen danach heim', stop: s.id, left: 10, every: 1.0, t: 18 }; }
    else if (r < 0.55) { const s = find(/rathaus|markt|platz|sande/i) || pick(G.stops); ev = { k: 'surge', ic: '🎄', n: 'Weihnachtsmarkt', txt: 'Weihnachtsmarkt ' + (s.name ? 'am ' + s.name : '') + ' – Glühwein-Ansturm!', stop: s.id, left: 9, every: 1.3, t: 20 }; }
    else if (r < 0.68) { const s = find(/schule|uni|schloss/i) || pick(G.stops); ev = { k: 'surge', ic: '🎒', n: 'Schulschluss', txt: 'Schulschluss ' + (s.name ? 'an ' + s.name : '') + ' – alle wollen los', stop: s.id, left: 8, every: 0.7, t: 12 }; }
    else if (r < 0.84 && G.lines.length) { const l = pick(G.lines); G.jam[l.c] = G.t + DAY * 0.8; ev = { k: 'jam', ic: '🚧', n: 'Stau', txt: 'Baustelle & Stau – Linie ' + LINE_NAMES[l.c] + ' fährt eine Weile langsamer', line: l.c, t: DAY * 0.8 }; }
    else { const g = 50 + G.week * 15; G.money += g; ev = { k: 'money', ic: '💶', n: 'Fördergeld', txt: 'Fördergeld vom Land: +' + g + ' €', t: 4 }; }
    G.events.push(ev);
    if (G.onEvent) G.onEvent(ev);
  },
  buy(id) {
    const v = VEH[id]; if (!v || (!G.creative && G.money < v.price)) return false;
    if (!G.creative) G.money -= v.price; G.depot.push(id); return true;
  },
  // ---------- Spielstand
  KEYS: ['mapId', 't', 'speed', 'score', 'week', 'nextStopT', 'uid', 'freeLines', 'freeBridges', 'freeFerry', 'depot', 'money', 'earned', 'wx', 'events', 'nextEvT', 'jam', 'lmDone', 'delivered', 'creative', 'rule', 'ach', 'challenge', 'hist', 'mission', 'noLines'],
  save() {
    const o = {}; for (const k of G.KEYS) o[k] = G[k];
    o.stops = G.stops.map(s => ({ id: s.id, x: s.x, y: s.y, type: s.type, pax: s.pax, over: s.over, cap: s.cap, born: s.born, spawnT: s.spawnT, hub: s.hub, name: s.name, sname: s.sname, got: s.got || 0 }));
    o.lines = G.lines.map(l => ({ c: l.c, stops: l.stops, loop: l.loop, ferry: l.ferry, carried: l.carried, earned: l.earned, occ: l.occ, buses: l.buses.map(b => ({ k: b.k, dir: b.dir, s: b.s, state: b.state, wait: b.wait, pax: b.pax, cap: b.cap, v: b.v })) }));
    o.v = 1; o.at = Date.now();
    return o;
  },
  load(o) {
    G.reset(o.mapId);
    for (const k of G.KEYS) if (o[k] !== undefined) G[k] = o[k];
    G.overT = G.map.overT || 40;
    G.stops = o.stops; G.lines = o.lines.map(l => Object.assign(l, { path: null, buses: l.buses.map(b => Object.assign(b, { big: b.cap >= 10, ang: 0, x: 0, y: 0 })) }));
    G.over = false; G.paused = false; G.hold = false; G.upgradePending = false; G.fx = [];
    G.rebuild();
  },
  // ---------- Wochen-Belohnungen
  upgrades() {
    const o = [];
    if (!G.noLines && G.lines.length + G.freeLines < 7) o.push({ id: 'line', t: 'Neue Linie', d: 'Eine weitere Buslinie mit eigener Farbe', ic: '〰' });
    o.push({ id: 'bridge', t: '2 Brücken', d: 'Strecken über die Trave, Elbe & Co.', ic: '🌉' });
    o.push({ id: 'big', t: 'Gelenkbus', d: 'Ein Gelenkbus (10 Plätze) für den Betriebshof', ic: '🚍' });
    o.push({ id: 'geld', t: '150 € Zuschuss', d: 'Geld für den Betriebshof', ic: '💶' });
    o.push({ id: 'hub', t: 'Umsteigeknoten', d: 'Eine Haltestelle fasst 12 statt 6 Wartende', ic: '◉' });
    o.push({ id: 'bus', t: 'Extra-Bus', d: 'Noch ein Bus für eine Linie', ic: '+' });
    o.sort(() => Math.random() - 0.5);
    return o.slice(0, 3);
  },
};

// Busse im Betriebshof: freeBuses bleibt als Zähler erhalten (++ legt einen Linienbus dazu)
Object.defineProperty(G, 'freeBuses', { get() { return (G.depot || []).length; }, set(v) { G.depot = G.depot || []; while (G.depot.length < v) G.depot.push('solo'); while (G.depot.length > v) G.depot.pop(); }, configurable: true });
