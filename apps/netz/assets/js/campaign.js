// midnox Netz – Kampagne: Aufträge Stadt für Stadt, mit Zeitlimit und Sternen
'use strict';
// Ziele: pax (Fahrgäste gesamt), to (Fahrgäste zu einer Haltestelle), link (zwei Haltestellen auf einer Linie), money (Einnahmen)
// by = Tage Zeit, s3/s2 = bis zu welchem Tag es 3 bzw. 2 Sterne gibt. setup: Startbedingungen.
const CAMP = [
  { ch: 'Erste Schicht', ic: '🌅', ms: [
    { id: 'm1', map: 'timmendorf', t: 'Erste Schicht', d: 'Die Saison beginnt. Bring die ersten Badegäste ans Ziel.', goals: [{ k: 'pax', n: 30 }], by: 8 },
    { id: 'm2', map: 'timmendorf', t: 'Ab zur Seebrücke', d: 'Alle wollen auf die Seebrücke – sorg dafür, dass sie hinkommen.', goals: [{ k: 'to', stop: 'Seebrücke', n: 12 }, { k: 'pax', n: 50 }], by: 12 },
    { id: 'm3', map: 'segeberg', t: 'Karl-May-Wochenende', d: 'Am Kalkberg wird gespielt. Die Zuschauer kommen mit dem Bus.', goals: [{ k: 'to', stop: 'Kalkberg', n: 15 }], by: 9 },
    { id: 'm4', map: 'eutin', t: 'Schlossfestspiele', d: 'Die Festspielgäste kommen mit dem Zug. Verbinde Bahnhof und Schloss direkt.', goals: [{ k: 'link', a: 'Bahnhof', b: 'Schloss Eutin' }, { k: 'pax', n: 60 }], by: 12 },
  ] },
  { ch: 'Rund um Lübeck', ic: '⚓', ms: [
    { id: 'm5', map: 'schwartau', t: 'Marmeladen-Express', d: 'Werksverkehr: Die Marmeladenfabrik braucht eine direkte Linie zum Bahnhof.', goals: [{ k: 'link', a: 'Marmeladenfabrik', b: 'Bahnhof' }, { k: 'to', stop: 'Marmeladenfabrik', n: 15 }], by: 12 },
    { id: 'm6', map: 'travemuende', t: 'Hafenverkehr', d: 'Die Fähren bringen Urlauber. Verdien genug für die neue Saison.', goals: [{ k: 'money', n: 250 }], by: 14 },
    { id: 'm7', map: 'lueneburg', t: 'Knappe Kasse', d: 'Die Stadt hat nur eine einzige Brücke bezahlt. Mach das Beste draus.', goals: [{ k: 'pax', n: 100 }], by: 16, setup: { bridges: 1 } },
    { id: 'm8', map: 'wismar', t: 'Hansetag', d: 'Am Alten Hafen ist Hansetag – die Leute strömen ans Wasser.', goals: [{ k: 'to', stop: 'Alter Hafen', n: 20 }, { k: 'pax', n: 90 }], by: 16 },
    { id: 'm9', map: 'bremen', t: 'Heimspiel', d: 'Ab Tag 8 steht das Weserstadion im Netz. Bring die Fans ins Stadion.', goals: [{ k: 'to', stop: 'Weserstadion', n: 20 }], by: 18 },
  ] },
  { ch: 'Hansestädte', ic: '🏰', ms: [
    { id: 'm10', map: 'luebeck', t: 'Altstadtinsel', d: 'Nur zwei Linienfarben, keine neuen – Lübeck muss mit wenig auskommen.', goals: [{ k: 'pax', n: 140 }], by: 21, setup: { lines: 2, noLines: true } },
    { id: 'm11', map: 'rostock', t: 'Hanse Sail', d: 'Die Windjammer liegen im Stadthafen. Tausende wollen sie sehen.', goals: [{ k: 'to', stop: 'Stadthafen', n: 25 }, { k: 'pax', n: 120 }], by: 18 },
    { id: 'm12', map: 'ratzeburg', t: 'Inselstadt', d: 'Der Dom auf der Insel braucht eine Linie zum Bahnhof am anderen Ufer.', goals: [{ k: 'link', a: 'Dom', b: 'Bahnhof' }, { k: 'pax', n: 110 }], by: 18 },
    { id: 'm13', map: 'kiel', t: 'Kieler Woche', d: 'Segelwoche! 30 % mehr Fahrgäste – halt das Netz zusammen.', goals: [{ k: 'pax', n: 150 }], by: 21, setup: { rule: 'ansturm' } },
  ] },
  { ch: 'Großstadt', ic: '🏙', ms: [
    { id: 'm14', map: 'hamburg', t: 'Hafenfähre', d: 'Viel Wasser, wenig Brücken. Mit Fähren verdienst du gutes Geld.', goals: [{ k: 'money', n: 500 }], by: 21 },
    { id: 'm15', map: 'hannover', t: 'Schulweg', d: 'Ab Tag 7 gibt es die Schule auf dem Loh. Die Schüler müssen pünktlich hin.', goals: [{ k: 'to', stop: 'Schule auf dem Loh', n: 25 }], by: 18 },
    { id: 'm16', map: 'koeln', t: 'Dom und Deutz', d: 'Verbinde den Dom mit der Arena auf der anderen Rheinseite.', goals: [{ k: 'link', a: 'Kölner Dom', b: 'Arena' }, { k: 'pax', n: 180 }], by: 21 },
    { id: 'm17', map: 'muenchen', t: 'Wiesn-Ansturm', d: 'Oktoberfest: mehr Fahrgäste als je zuvor.', goals: [{ k: 'pax', n: 220 }], by: 28, setup: { rule: 'ansturm' } },
    { id: 'm18', map: 'dresden', t: 'Elbflorenz', d: 'Opernabend und Ausflug zum Blauen Wunder – alles an einem Wochenende.', goals: [{ k: 'to', stop: 'Semperoper', n: 20 }, { k: 'link', a: 'Frauenkirche', b: 'Blaues Wunder' }], by: 24 },
  ] },
  { ch: 'Meisterprüfung', ic: '🎖', ms: [
    { id: 'm19', map: 'herrenhausen', t: 'Gartenfest', d: 'Kleines Fest im Großen Garten. Alle wollen zur Großen Fontäne.', goals: [{ k: 'to', stop: 'Große Fontäne', n: 30 }, { k: 'pax', n: 200 }], by: 28 },
    { id: 'm20', map: 'frankfurt', t: 'Mainhattan', d: 'Die Bankenstadt will Gewinn sehen – mit nur zwei Brücken.', goals: [{ k: 'money', n: 800 }], by: 28 },
    { id: 'm21', map: 'berlin', t: 'Hauptstadt', d: 'Brandenburger Tor und Hauptbahnhof gehören auf eine Linie.', goals: [{ k: 'link', a: 'Brandenburger Tor', b: 'Hauptbahnhof' }, { k: 'pax', n: 300 }], by: 35 },
    { id: 'm22', map: 'amsterdam', t: 'Grachtengürtel', d: 'Vom Centraal Station bis zum Rijksmuseum – quer durch alle Grachten.', goals: [{ k: 'link', a: 'Centraal Station', b: 'Rijksmuseum' }, { k: 'pax', n: 220 }], by: 28 },
    { id: 'm23', map: 'venedig', t: 'Serenissima', d: 'Das Finale: Karneval in Venedig. Alle wollen zum Markusplatz.', goals: [{ k: 'to', stop: 'Markusplatz', n: 30 }, { k: 'pax', n: 250 }], by: 35 },
  ] },
];

const MIS = {
  list: CAMP.reduce((a, c, ci) => a.concat(c.ms.map(m => Object.assign(m, { chi: ci, s3: m.s3 || Math.ceil(m.by * 0.6), s2: m.s2 || Math.ceil(m.by * 0.8) }))), []),
  get(id) { return MIS.list.find(m => m.id === id); },
  stars() { return META.get('netz_camp', {}); },
  total() { const s = MIS.stars(); return MIS.list.reduce((a, m) => a + (s[m.id] || 0), 0); },
  open(i) { return i <= 0 || META.get('netz_all', false) || !!MIS.stars()[MIS.list[i - 1].id]; },
  cur() { return G.mission ? MIS.get(G.mission) : null; },
  stop(name) { return G.stops.find(s => s.name === name); },
  val(g) {
    if (g.k === 'pax') return [G.score, g.n];
    if (g.k === 'money') return [G.earned, g.n];
    if (g.k === 'to') { const s = MIS.stop(g.stop); return [s ? s.got || 0 : 0, g.n]; }
    if (g.k === 'link') { const a = MIS.stop(g.a), b = MIS.stop(g.b); return [a && b && G.lines.some(l => l.stops.indexOf(a.id) >= 0 && l.stops.indexOf(b.id) >= 0) ? 1 : 0, 1]; }
    return [0, 1];
  },
  text(g) {
    if (g.k === 'pax') return g.n + ' Fahrgäste befördern';
    if (g.k === 'money') return g.n + ' € einnehmen';
    if (g.k === 'to') return g.n + ' Fahrgäste zur Haltestelle ' + g.stop;
    if (g.k === 'link') return g.a + ' und ' + g.b + ' auf einer Linie';
    return '';
  },
  day() { return G.t / DAY; },
  // im Spiel aufrufen: setzt Startbedingungen
  apply(m) {
    G.mission = m.id; const s = m.setup || {};
    if (s.bridges != null) G.freeBridges = s.bridges;
    if (s.lines != null) G.freeLines = s.lines;
    if (s.noLines) G.noLines = true;
    if (s.rule) G.rule = s.rule;
    if (s.money != null) G.money = s.money;
  },
  brief(m, after) {
    const c = CAMP[m.chi], st = MIS.stars()[m.id] || 0;
    menu({ title: c.ic + ' ' + m.t, sub: esc(MAPS[m.map].name) + ' · ' + esc(m.d),
      html: '<ul class="goals">' + m.goals.map(g => '<li>🎯 ' + esc(MIS.text(g)) + '</li>').join('') + '<li>⏱ Zeit: ' + m.by + ' Tage · ★★★ bis Tag ' + m.s3 + ', ★★ bis Tag ' + m.s2 + '</li></ul>' + (st ? '<div class="rec">Bisher: ' + '★'.repeat(st) + '☆'.repeat(3 - st) + '</div>' : ''),
      items: [{ t: 'Los geht’s', ic: '▶', fn: after }], back: after });
  },
  // jede halbe Sekunde
  check() {
    const m = MIS.cur(); if (!m || G.over || UI.bot || G.misDone) return;
    if (m.goals.every(g => { const v = MIS.val(g); return v[0] >= v[1]; })) { MIS.win(m); return; }
    if (MIS.day() >= m.by) MIS.fail(m, 'time');
  },
  win(m) {
    G.misDone = true; G.paused = true; UI.draw = null; SAVE.clear();
    const d = MIS.day(), st = d <= m.s3 ? 3 : d <= m.s2 ? 2 : 1, all = MIS.stars(), old = all[m.id] || 0;
    if (st > old) { all[m.id] = st; META.set('netz_camp', all); }
    SND.fanfare(); ACH.give('mission'); if (st === 3) ACH.give('stars3'); if (MIS.list.every(x => MIS.stars()[x.id])) ACH.give('campaign');
    const i = MIS.list.indexOf(m), nx = MIS.list[i + 1];
    const items = [];
    if (nx) items.push({ t: 'Nächster Auftrag: ' + nx.t, s: MAPS[nx.map].name, ic: '▶', fn: () => MIS.start(nx) });
    items.push({ t: 'Hier frei weiterspielen', s: 'Ohne Auftrag, bis das Netz voll ist', ic: '🚌', fn: () => { G.mission = null; G.paused = false; } });
    items.push({ t: 'Zeitraffer ansehen', ic: '🎞', fn: () => REPLAY.start(() => MIS.win2(m, st, items)) });
    items.push({ t: 'Kampagne', ic: '🎖', fn: () => { toTitle(); campMenu(); } }, { t: 'Titelbild', ic: '⌂', fn: toTitle });
    setTimeout(() => MIS.win2(m, st, items), 600);
  },
  win2(m, st, items) {
    menu({ title: '🎉 Auftrag erfüllt: ' + m.t, sub: 'Geschafft an Tag ' + Math.ceil(MIS.day()) + ' von ' + m.by + ' · ' + G.score + ' Fahrgäste · ' + G.earned + ' € eingenommen',
      html: '<div class="stars">' + [1, 2, 3].map(i => '<span class="' + (i <= st ? 'on' : '') + '" style="animation-delay:' + (i * 0.25) + 's">★</span>').join('') + '</div>', items, back: false });
  },
  fail(m, why) {
    G.over = true; G.misDone = true; UI.draw = null; SAVE.clear(); SND.over();
    const items = [{ t: 'Nochmal versuchen', ic: '↺', fn: () => MIS.start(m) }, { t: 'Zeitraffer ansehen', ic: '🎞', fn: () => REPLAY.start(again) }, { t: 'Kampagne', ic: '🎖', fn: () => { toTitle(); campMenu(); } }, { t: 'Titelbild', ic: '⌂', fn: toTitle }];
    const s = G.overStop;
    function again() {
      menu({ title: why === 'time' ? '⏱ Zeit abgelaufen' : ((s && (s.name || s.sname)) || 'Haltestelle') + ' ist überfüllt', sub: 'Auftrag „' + m.t + '“ nicht geschafft.',
        html: '<ul class="goals">' + m.goals.map(g => { const v = MIS.val(g); return '<li>' + (v[0] >= v[1] ? '✅ ' : '❌ ') + esc(MIS.text(g)) + (g.k === 'link' ? '' : ' · ' + Math.min(v[0], v[1]) + '/' + v[1]) + '</li>'; }).join('') + '</ul>', items, back: false });
    }
    setTimeout(again, why === 'time' ? 300 : 1400);
  },
  start(m) { startGame(m.map, { mission: m.id }); },
  hud() {
    const e = $('#mission'), m = UI.mode === 'game' && !REPLAY.on ? MIS.cur() : null;
    if (!m) { if (hudC.mis !== '') { hudC.mis = ''; e.className = ''; e.innerHTML = ''; } return; }
    const d = Math.floor(MIS.day()) + 1, rows = m.goals.map(g => { const v = MIS.val(g), ok = v[0] >= v[1]; return '<div class="g' + (ok ? ' ok' : '') + '"><span>' + (ok ? '✅' : '🎯') + ' ' + esc(g.k === 'link' ? g.a + ' ↔ ' + g.b : g.k === 'to' ? g.stop : g.k === 'money' ? 'Einnahmen' : 'Fahrgäste') + '</span>' + (g.k === 'link' ? '' : '<b>' + Math.min(v[0], v[1]) + (g.k === 'money' ? ' €' : '') + ' / ' + v[1] + '</b><i><em style="width:' + Math.round(100 * Math.min(1, v[0] / v[1])) + '%"></em></i>') + '</div>'; }).join('');
    const st = d <= m.s3 ? '★★★' : d <= m.s2 ? '★★☆' : '★☆☆';
    const h = '<h4>' + esc(m.t) + '</h4>' + rows + '<div class="dl' + (m.by - d < 3 ? ' warn' : '') + '">⏱ Tag ' + Math.min(d, m.by) + ' von ' + m.by + ' <span>' + st + '</span></div>';
    if (hudC.mis !== h) { hudC.mis = h; e.innerHTML = h; e.className = 'on'; }
  },
};

function campMenu() {
  const all = MIS.stars(); let first = -1;
  const items = MIS.list.map((m, i) => {
    const st = all[m.id] || 0, ok = MIS.open(i); if (first < 0 && ok && !st) first = i;
    const c = CAMP[m.chi];
    return { t: (i + 1) + '. ' + m.t + ' · ' + MAPS[m.map].name, s: c.ic + ' ' + c.ch + (ok ? ' · ' + m.goals.map(MIS.text).join(' · ') : ' · erst den Auftrag davor schaffen'), ic: ok ? (st ? '★'.repeat(st) : '▶') : '🔒', col: st === 3 ? '#a16207' : st ? '#3f3f46' : '#4c1d95', off: !ok,
      fn: () => MIS.start(m) };
  });
  items.push({ t: 'Zurück', ic: '←', fn: () => paintTitle() });
  menu({ title: '🎖 Kampagne · ' + MIS.total() + ' von ' + MIS.list.length * 3 + ' ★', sub: 'Aufträge Stadt für Stadt – von Timmendorf bis Venedig. Je schneller du ein Ziel erreichst, desto mehr Sterne.', items, start: Math.max(0, first < 0 ? 0 : first), back: () => paintTitle() });
}
