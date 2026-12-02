// midnox Netz – Spielstand, Erfolge, Ansagen, Tageschallenge, Bestenliste
'use strict';
const META = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};

// ---------------------------------------------------------------- Spielstand
const SAVE = {
  get() { return META.get('netz_save', null); },
  put() { if (UI.mode !== 'game' || UI.bot || G.over) return; META.set('netz_save', G.save()); },
  clear() { try { localStorage.removeItem('netz_save'); } catch (e) {} },
  label(s) { return (MAPS[s.mapId] ? MAPS[s.mapId].name : s.mapId) + ' · Woche ' + (s.week + 1) + ' · ' + s.score + ' Fahrgäste' + (s.creative ? ' · Kreativ' : s.challenge ? ' · Challenge' : s.mission && typeof MIS !== 'undefined' && MIS.get(s.mission) ? ' · Auftrag „' + MIS.get(s.mission).t + '“' : ''); },
};

// ---------------------------------------------------------------- Erfolge
const ACHS = [
  ['linie', '🛣', 'Erste Linie', 'Baue deine erste Linie'],
  ['ring', '⭕', 'Im Kreis', 'Schließe eine Ringlinie'],
  ['p100', '💯', 'Hundert', '100 Fahrgäste in einem Spiel'],
  ['p500', '🚏', 'Gut vernetzt', '500 Fahrgäste in einem Spiel'],
  ['p1000', '🏙', 'Verkehrsbetrieb', '1.000 Fahrgäste in einem Spiel'],
  ['t5000', '🎟', 'Stammkundschaft', '5.000 Fahrgäste insgesamt'],
  ['w5', '📅', 'Durchhalter', 'Woche 5 erreichen'],
  ['w10', '🗓', 'Dauerbetrieb', 'Woche 10 erreichen'],
  ['berlin5', '🏛', 'Hauptstadt-Profi', 'Woche 5 in Berlin'],
  ['herr5', '⛲', 'Barock-Baumeister', 'Woche 5 in Herrenhausen'],
  ['tram', '🚊', 'Schienenverkehr', 'Eine Stadtbahn kaufen'],
  ['faehre', '⛴', 'Leinen los', 'Eine Fährlinie bauen'],
  ['reich', '💰', 'Gut bei Kasse', '1.000 € auf dem Konto'],
  ['sturm', '⛈', 'Sturmfest', '50 Fahrgäste während eines Sturms'],
  ['flotte', '🚌', 'Fuhrpark', '15 Fahrzeuge gleichzeitig im Einsatz'],
  ['staedte', '🧳', 'Weltenbummler', 'In 8 verschiedenen Städten gespielt'],
  ['challenge', '🏁', 'Tagesform', 'Eine Tageschallenge gespielt'],
  ['koop', '📱', 'Teamwork', 'Mit einem Handy-Mitspieler gespielt'],
  ['kreativ', '🎨', 'Stadtplaner', 'Im Kreativmodus 7 Linien gebaut'],
  ['mission', '🎯', 'Auftrag erledigt', 'Einen Kampagnen-Auftrag geschafft'],
  ['stars3', '⭐', 'Glanzleistung', 'Einen Auftrag mit drei Sternen geschafft'],
  ['campaign', '🎖', 'Verkehrsdirektor', 'Alle Aufträge der Kampagne geschafft'],
  ['replay', '🎞', 'Rückblick', 'Einen Zeitraffer angesehen'],
  ['extrem', '🌊', 'Wasserstadt', '100 Fahrgäste in einer Extrem-Stadt'],
];
const ACH = {
  got() { return META.get('netz_ach', {}); },
  give(id) {
    const g = ACH.got(); if (g[id]) return; g[id] = Date.now(); META.set('netz_ach', g);
    const a = ACHS.find(x => x[0] === id); if (a && ACH.onGet) ACH.onGet(a);
    const sp = Object.keys(MAPS).find(k => MAPS[k].unlock === id); if (sp && !META.get('netz_all', false)) setTimeout(() => { toast('🎁 Spezialkarte freigeschaltet: ' + MAPS[sp].name + ' – im Titelbild ganz rechts'); if (window.SND && SND.fanfare) SND.fanfare(); }, 3500);
  },
  stats() { return META.get('netz_stats', { total: 0, cities: [] }); },
  city(id) { const s = ACH.stats(); if (s.cities.indexOf(id) < 0) { s.cities.push(id); META.set('netz_stats', s); } if (s.cities.length >= 8) ACH.give('staedte'); },
  last: 0,
  check() {
    if (UI.mode !== 'game' || UI.bot) return;
    const real = G.lines.filter(l => l.stops.length > 1);
    if (real.length) ACH.give('linie');
    if (G.lines.some(l => l.loop)) ACH.give('ring');
    if (G.creative) { if (real.length >= 7) ACH.give('kreativ'); return; }
    if (G.score > ACH.last) { const s = ACH.stats(); s.total += G.score - ACH.last; META.set('netz_stats', s); if (s.total >= 5000) ACH.give('t5000'); }
    ACH.last = G.score;
    if (G.score >= 100 && G.map.level === 'Extrem') ACH.give('extrem');
    if (G.score >= 100) ACH.give('p100'); if (G.score >= 500) ACH.give('p500'); if (G.score >= 1000) ACH.give('p1000');
    if (G.week >= 4) ACH.give('w5'); if (G.week >= 9) ACH.give('w10');
    if (G.week >= 4 && G.mapId === 'berlin') ACH.give('berlin5'); if (G.week >= 4 && G.mapId === 'herrenhausen') ACH.give('herr5');
    if (G.depot.indexOf('tram') >= 0 || G.lines.some(l => l.buses.some(b => b.v === 'tram'))) ACH.give('tram');
    if (G.lines.some(l => l.ferry && l.stops.length > 1)) ACH.give('faehre');
    if (G.money >= 1000) ACH.give('reich');
    if (G.ach && G.ach.storm >= 50) ACH.give('sturm');
    if (G.lines.reduce((a, l) => a + l.buses.length, 0) >= 15) ACH.give('flotte');
  },
};

// ---------------------------------------------------------------- Stationsansagen
const ANN = {
  on: META.get('netz_ann', true), last: 0,
  set(v) { ANN.on = v; META.set('netz_ann', v); },
  say(text) {
    if (!ANN.on) return;
    try { if (window.Android && Android.say) { Android.say(text); return; } } catch (e) {}
    try { const u = new SpeechSynthesisUtterance(text); u.lang = 'de-DE'; u.rate = 0.95; speechSynthesis.cancel(); speechSynthesis.speak(u); } catch (e) {}
  },
  arrive(l, b, s) {
    if (!ANN.on || UI.bot || UI.mode !== 'game' || UI.menu) return;
    const now = performance.now(); if (now - ANN.last < 26000 || Math.random() < 0.4) return;
    const n = G.stopById(G.nextStop(l, b)), name = n && (n.name || n.sname); if (!name) return;
    ANN.last = now; if (SND.gong) SND.gong();
    toast('🔔 Linie ' + LINE_NAMES[l.c] + ' – nächster Halt: ' + name);
    setTimeout(() => ANN.say('Nächster Halt: ' + name + '.'), 1100);
  },
};

// ---------------------------------------------------------------- Tageschallenge
const RULES = [
  { id: 'doppelt', ic: '💶', n: 'Doppelte Fahrpreise', d: 'Jeder Fahrgast zahlt das Doppelte' },
  { id: 'schnee', ic: '❄️', n: 'Dauerschnee', d: 'Es schneit die ganze Zeit – alle fahren langsam' },
  { id: 'ansturm', ic: '👥', n: 'Ansturm', d: '30 % mehr Fahrgäste' },
  { id: 'kleinbus', ic: '🚐', n: 'Nur Kleinbusse', d: 'Im Betriebshof gibt es nur Kleinbusse' },
  { id: 'nobridge', ic: '🚫', n: 'Ohne Brücken', d: 'Du startest ohne eine einzige Brücke' },
  { id: 'reich', ic: '🏦', n: 'Startkapital', d: 'Du beginnst mit 400 €' },
];
const CH = {
  day() { const d = new Date(); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); },
  hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; },
  today() { const day = CH.day(), h = CH.hash('netz' + day), ids = MAPIDS.filter(id => MAPS[id].level !== 'Sehr leicht' && !MAPS[id].unlock); return { day, map: ids[h % ids.length], rule: RULES[(h >>> 8) % RULES.length] }; },
  best() { return META.get('netz_ch_' + CH.day(), 0); },
};

// ---------------------------------------------------------------- Online-Bestenliste (midnox.de)
const LB = {
  url: META.get('netz_lb_url', 'https://midnox.de/midnoxtv/netz/index.php'),
  name(ask) {
    let n = META.get('netz_name', '');
    if (!n || ask) { try { n = (prompt('Dein Name für die Bestenliste:', n || '') || n || '').trim().slice(0, 16); } catch (e) {} if (!n) n = 'Spieler'; META.set('netz_name', n); }
    return n;
  },
  sig(o) { return CH.hash(unescape(encodeURIComponent(o.day + '|' + o.name + '|' + o.score + '|' + o.map + '|midnox-netz-2026'))).toString(16); },
  async top(day) { try { const r = await fetch(LB.url + '?day=' + encodeURIComponent(day) + '&t=' + Date.now()); if (!r.ok) throw 0; return await r.json(); } catch (e) { return null; } },
  async submit(o) { o.sig = LB.sig(o); try { const r = await fetch(LB.url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(o) }); if (!r.ok) throw 0; return await r.json(); } catch (e) { return null; } },
  // Rangliste je Stadt (Allzeit): gleicher Server, Kennung c-<stadt>
  city(id) { return 'c-' + id; },
  html(list, me, empty, n) {
    if (!list) return '<div class="lb off">Online-Bestenliste gerade nicht erreichbar</div>';
    if (!list.length) return '<div class="lb off">' + (empty || 'Heute noch keine Einträge – sei der Erste!') + '</div>';
    return '<ol class="lb' + (n > 10 ? ' big' : '') + '">' + list.slice(0, n || 10).map((e, i) => '<li' + (me && e.name === me ? ' class="me"' : '') + '><span>' + (i + 1) + '.</span><b>' + esc(e.name) + '</b><em>' + e.score + '</em></li>').join('') + '</ol>';
  },
};
