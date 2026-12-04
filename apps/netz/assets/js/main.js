// midnox Netz – Steuerung, Menüs, Titelbild, Bot
'use strict';
const $ = s => document.querySelector(s);
const UI = { touch: ('ontouchstart' in window) && navigator.maxTouchPoints > 0, cur: null, draw: null, menu: null, mode: 'title', mapSel: Math.max(0, +(localStorage.getItem('netz_map') || 0)), tSel: 0, last: 0, acc: 0, bot: false, hideCursor: false };
const MAPIDS = ['timmendorf', 'segeberg', 'eutin', 'schwartau', 'travemuende', 'lueneburg', 'wismar', 'bremen', 'luebeck', 'rostock', 'ratzeburg', 'kiel', 'hamburg', 'hannover', 'koeln', 'muenchen', 'dresden', 'herrenhausen', 'frankfurt', 'berlin', 'amsterdam', 'venedig', 'nordpol', 'westen', 'spuk', 'atlantis', 'dino', 'mond'];
const hs = id => +(localStorage.getItem('netz_hs_' + id) || 0);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);

// ---------------------------------------------------------------- Meldungen
let toastT = 0;
function toast(t, bad) { const e = $('#toast'); e.textContent = t; e.className = 'on' + (bad ? ' bad' : ''); clearTimeout(toastT); toastT = setTimeout(() => e.className = '', 2600); }

// ---------------------------------------------------------------- Menüs (Fernbedienung + Touch)
// opts: { title, sub, items:[{t,s,ic,col,off,fn}], back:fn|false, pos:{x,y}, cards:true, bonus }
function menu(o) {
  closeMenu();
  const d = document.createElement('div');
  if (o.pos) { d.className = 'pop'; const p = toScreen(o.pos); d.style.left = Math.min(window.innerWidth - 380, p.x + 50) + 'px'; d.style.top = Math.max(80, Math.min(window.innerHeight - 60 - o.items.length * 62, p.y - 40)) + 'px'; }
  else d.className = 'dim';
  const pn = document.createElement('div'); pn.className = 'panel';
  if (o.title) pn.insertAdjacentHTML('beforeend', '<h2>' + esc(o.title) + '</h2>');
  if (o.sub) pn.insertAdjacentHTML('beforeend', '<div class="sub">' + o.sub + '</div>');
  if (o.html) pn.insertAdjacentHTML('beforeend', o.html);
  const wrap = document.createElement('div'); if (o.cards) wrap.className = 'cards';
  o.items.forEach((it, i) => {
    const e = document.createElement('div');
    if (o.cards) { e.className = 'card'; e.innerHTML = '<div class="big">' + it.ic + '</div><b>' + esc(it.t) + '</b><small>' + esc(it.s || '') + '</small>'; }
    else { e.className = 'it' + (it.off ? ' off' : ''); e.innerHTML = (it.ic != null ? '<span class="ic" style="background:' + (it.col || '#ffffff14') + '">' + it.ic + '</span>' : '') + '<div>' + esc(it.t) + (it.s ? '<small>' + esc(it.s) + '</small>' : '') + '</div>' + (it.price != null ? '<span class="price">' + it.price + ' €</span>' : ''); }
    e.onclick = ev => { ev.stopPropagation(); UI.menu.sel = i; menuKey('ok'); };
    wrap.appendChild(e);
  });
  pn.appendChild(wrap);
  if (o.bonus) pn.insertAdjacentHTML('beforeend', '<div class="bonus">' + o.bonus + '</div>');
  d.appendChild(pn);
  if (!o.pos) d.onclick = () => { if (o.back !== false) menuKey('back'); };
  $('#layer').appendChild(d);
  UI.menu = Object.assign({ el: d, sel: Math.max(0, o.items.findIndex(x => !x.off)) }, o);
  if (o.start != null) UI.menu.sel = o.start;
  paintMenu();
  if (o.html) pn.scrollTop = 0; // Hilfetexte oben beginnen
}
function paintMenu() { const m = UI.menu; if (!m) return; [...m.el.querySelectorAll('.it,.card')].forEach((e, i) => { e.classList.toggle('sel', i === m.sel); if (i === m.sel && e.scrollIntoView) e.scrollIntoView({ block: 'nearest' }); }); }
function closeMenu() { if (UI.menu) { UI.menu.el.remove(); UI.menu = null; } }
function menuKey(k) {
  const m = UI.menu, n = m.items.length;
  const mv = d => { let i = m.sel; for (let j = 0; j < n; j++) { i = (i + d + n) % n; if (!m.items[i].off) break; } m.sel = i; SND.click(); paintMenu(); };
  if (k === (m.cards ? 'left' : 'up')) mv(-1);
  else if (k === (m.cards ? 'right' : 'down')) mv(1);
  else if (k === 'ok') { const it = m.items[m.sel]; if (!it || it.off) { SND.error(); return; } closeMenu(); it.fn && it.fn(); }
  else if (k === 'back' || k === 'menu') { if (m.back === false) return; closeMenu(); if (typeof m.back === 'function') m.back(); }
}
function toScreen(p) { return R.toScreen(p); }

// ---------------------------------------------------------------- Spiel starten
// opt: { creative, challenge, load, mission }
function startGame(mapId, opt) {
  opt = opt || {};
  SND.init(); try { localStorage.setItem('netz_map', String(Math.max(0, MAPIDS.indexOf(mapId)))); } catch (e) {}
  if (opt.load) G.load(opt.load); else { G.reset(mapId); SAVE.clear(); }
  G.misDone = false;
  const mis = !opt.load && opt.mission ? MIS.get(opt.mission) : null;
  if (mis) { opt.creative = false; opt.challenge = false; MIS.apply(mis); }
  if (!opt.load && opt.creative) { G.creative = true; G.freeLines = 7; G.freeBridges = 99; G.depot = ['solo', 'solo', 'solo', 'solo', 'solo', 'solo']; }
  if (!opt.load && opt.challenge) {
    const c = CH.today(); G.challenge = c.day; G.rule = c.rule.id;
    if (G.rule === 'kleinbus') G.depot = ['mini', 'mini', 'mini', 'mini'];
    if (G.rule === 'nobridge') G.freeBridges = 0;
    if (G.rule === 'reich') G.money = 400;
    ACH.give('challenge');
  }
  ACH.last = G.score; ACH.city(G.mapId);
  UI.bot = false; UI.bar = null; UI.mode = 'game'; UI.draw = null; R.bg = null; R.camReset = true;
  UI.cur = G.stops[0];
  $('#title').classList.add('gone'); $('#hud').classList.remove('hide'); $('#bar').classList.remove('hide'); $('#side').classList.remove('hide');
  hookEvents();
  if (mis) { MIS.brief(mis, () => { if (!localStorage.getItem('netz_help')) { localStorage.setItem('netz_help', '1'); help(); } }); return; }
  if (opt.load) toast('Weiter geht’s in ' + G.map.name + ' – Woche ' + (G.week + 1) + (G.mission && MIS.cur() ? ' · Auftrag „' + MIS.cur().t + '“' : ''));
  else if (G.challenge) { const r = RULES.find(x => x.id === G.rule); toast('📅 Tageschallenge: ' + G.map.name + ' · ' + r.ic + ' ' + r.n); }
  else if (G.creative) toast('🎨 Kreativmodus – kein Game Over, alles gratis');
  else toast(UI.touch ? 'Zieh mit dem Finger von Haltestelle zu Haltestelle, um eine Linie zu bauen' : 'Wähle eine Haltestelle und drücke OK, um deine erste Linie zu bauen');
  if (!localStorage.getItem('netz_help')) { localStorage.setItem('netz_help', '1'); setTimeout(help, 400); }
}
function hookEvents() {
  let lastDel = 0, lastWarn = 0;
  G.onDeliver = () => { const t = performance.now(); if (t - lastDel > 90) { lastDel = t; if (!UI.bot) { if (G.map.theme && G.map.theme.bells && Math.random() < 0.5) SND.jingle(); else if (Math.random() < 0.35) SND.coin(); else SND.deliver(); } } };
  G.onArrive = (l, b, st) => { if (!UI.bot || Math.random() < 0.3) SND.stopTone(l.c, b.k); ANN.arrive(l, b, st); };
  G.onStop = () => { if (!UI.bot) SND.newStop(); };
  G.onWeek = () => { if (UI.bot) { botUpgrade(); return; } weekMenu(); };
  G.onEvent = e => { if (UI.bot) return; toast(e.ic + ' ' + e.txt); if (e.n === 'Fußballspiel') SND.whistle(); else if (e.k === 'money') SND.coin(); else SND.newStop(); };
  G.onWeather = k => { if (UI.bot) return; const t = { klar: 'Die Sonne kommt raus', wolken: 'Es zieht sich zu', regen: 'Regen – mehr Leute nehmen den Bus, alle fahren etwas langsamer', schnee: 'Schneefall – die Busse kommen nur langsam voran', nebel: 'Dichter Nebel – vorsichtig fahren', sturm: 'Sturm! Volle Busse und langsamer Verkehr' }[k]; toast(WEATHER[k].ic + ' ' + t); };
  G.onLandmark = l => { if (UI.bot) return; SND.fanfare(); toast('Neue Haltestelle: ' + l.name); };
  G.onOver = () => { if (UI.bot) { setTimeout(attract, 1500); return; } gameOver(); };
  G._warn = () => { const t = performance.now(); if (t - lastWarn > 2200) { lastWarn = t; SND.warn(); } };
}

// ---------------------------------------------------------------- Cursor
function moveCursor(dir) {
  const c = UI.cur || G.stops[0]; if (!c) return;
  const v = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[dir];
  let best = null, bs = 1e9;
  for (const s of G.stops) {
    if (s === c) continue;
    const dx = s.x - c.x, dy = s.y - c.y, d = Math.hypot(dx, dy), cos = (dx * v[0] + dy * v[1]) / d;
    if (cos < 0.34) continue;
    const sc = d * (1 + (1 - cos) * 2.2);
    if (sc < bs) { bs = sc; best = s; }
  }
  if (best) { UI.cur = best; SND.click(); return true; }
  return false;
}

// ---------------------------------------------------------------- Bauen
function stopMenu(s) {
  const items = [];
  const ends = G.lines.filter(l => !l.loop && (l.stops[0] === s.id || l.stops[l.stops.length - 1] === s.id));
  ends.forEach(l => items.push({ t: 'Linie ' + LINE_NAMES[l.c] + ' verlängern', ic: '➜', col: LINE_COLORS[l.c], fn: () => startDraw(l, l.stops[0] === s.id && l.stops.length > 1 ? 0 : 1) }));
  const roadVeh = G.depot.some(v => v !== 'faehre');
  if (G.freeFerry > 0) items.push({ t: 'Neue Fährlinie ab hier', s: G.depot.indexOf('faehre') >= 0 ? 'Übers Wasser – ganz ohne Brücke' : 'Erst eine Fähre im Betriebshof kaufen', ic: '⛴', off: G.depot.indexOf('faehre') < 0, fn: () => { const l = G.newLine(s.id, true); if (l) startDraw(l, 1); } });
  if (G.freeLines > 0) items.push({ t: 'Neue Linie ab hier', s: roadVeh ? '' : 'Kein Fahrzeug im Betriebshof – erst eins kaufen (🛒 rechts)', ic: '+', col: LINE_COLORS[[0, 1, 2, 3, 4, 5, 6].find(i => !G.lines.some(l => l.c === i))], off: !roadVeh, fn: () => { const l = G.newLine(s.id); startDraw(l, 1); } });
  const thru = G.lines.filter(l => l.stops.indexOf(s.id) >= 0);
  thru.forEach(l => { if (l.buses.length < 5) items.push({ t: 'Fahrzeug auf Linie ' + LINE_NAMES[l.c] + ' einsetzen', s: l.buses.map(b => VEH[b.v || 'solo'].ic).join(' ') + (G.depot.length ? ' · ' + G.depot.length + ' im Betriebshof' : ' · Betriebshof leer – kaufen'), ic: l.ferry ? '⛴' : '🚌', col: LINE_COLORS[l.c], fn: () => deployMenu(l) }); });
  thru.forEach(l => { if (l.buses.length > 1) items.push({ t: 'Bus von Linie ' + LINE_NAMES[l.c] + ' abziehen', ic: '−', col: LINE_COLORS[l.c], fn: () => { const b = l.buses.pop(); const st = G.stopById(l.stops[b.k]); st.pax.push(...b.pax); G.depot.push(b.v || 'solo'); toast(VEH[b.v || 'solo'].n + ' steht jetzt im Betriebshof'); } }); });
  thru.forEach(l => items.push({ t: 'Haltestelle aus Linie ' + LINE_NAMES[l.c] + ' nehmen', ic: '✂', col: LINE_COLORS[l.c], fn: () => { G.removeStop(l, s.id); SND.click(); } }));
  thru.forEach(l => items.push({ t: (l.ferry ? 'Fährlinie ' : 'Linie ') + LINE_NAMES[l.c] + ' löschen', ic: '✕', col: LINE_COLORS[l.c], fn: () => { G.deleteLine(l); SND.click(); toast('Linie ' + LINE_NAMES[l.c] + ' entfernt'); } }));
  if (!items.length) { toast('Keine Linie frei – lösche eine oder warte auf die nächste Woche', true); SND.error(); return; }
  if (items.length === 1 && !items[0].off) { items[0].fn(); return; }
  menu({ title: s.name || s.sname || '', items, pos: s, back: () => {} });
}
function startDraw(l, end) {
  UI.draw = { line: l, end };
  SND.connect(l.c);
}
function drawTo(s) {
  const d = UI.draw, l = d.line;
  const err = G.extend(l, d.end, s.id);
  if (err === 'same') { finishDraw(); return; }
  if (err) { toast(err, true); SND.error(); return; }
  SND.connect(l.c + l.stops.length);
  G.fx.push({ k: 'ring', x: s.x, y: s.y, t: 0, d: 0.8, c: LINE_COLORS[l.c] });
  if (l.loop) { toast('Ringlinie ' + LINE_NAMES[l.c] + ' geschlossen'); finishDraw(); }
}
function finishDraw() {
  const l = UI.draw && UI.draw.line; UI.draw = null;
  if (l && l.stops.length < 2 && G.lines.indexOf(l) >= 0) { G.deleteLine(l, true); }
  else if (l && !l.buses.length && G.lines.indexOf(l) >= 0) { if (!G.addBus(l)) toast('Linie hat noch keinen Bus – Bus von anderer Linie abziehen', true); }
}

// ---------------------------------------------------------------- Betriebshof
const price = n => G.creative ? 0 : n;
const pay = n => { if (G.creative) return true; if (G.money < n) return false; G.money -= n; return true; };
function shopMenu(forLine) {
  const was = G.hold; G.hold = true;
  const cnt = id => G.depot.filter(v => v === id).length;
  const depot = VEH_ORDER.concat(['faehre']).filter(id => cnt(id)).map(id => cnt(id) + '× ' + VEH[id].n).join(', ') || 'leer';
  const allowed = G.rule === 'kleinbus' ? ['mini'] : VEH_ORDER;
  const items = allowed.map(id => { const v = VEH[id]; return { t: v.n + (cnt(id) ? ' (' + cnt(id) + ' im Hof)' : ''), s: v.cap + ' Plätze · ' + (v.sp > 1 ? 'schnell' : v.sp < 0.95 ? 'gemütlich' : 'normal') + ' · ' + v.d, ic: v.ic, price: price(v.price), off: !G.creative && G.money < v.price,
    fn: () => { G.buy(id); SND.buy(); toast(v.ic + ' ' + v.n + ' gekauft'); afterBuy(id, forLine, was); } }; });
  if ((G.map.water || []).length && !(G.map.theme && G.map.theme.noFerry)) {
    items.push({ t: 'Fährlinie', s: 'Eine Linie übers Wasser – ohne Brücke. Mit einer Fähre (12 Plätze)', ic: '⛴', price: price(260), off: !G.creative && G.money < 260, fn: () => { if (pay(260)) { G.freeFerry++; G.depot.push('faehre'); SND.buy(); toast('⛴ Fährlinie gekauft – an einer Haltestelle OK → „Neue Fährlinie“'); } G.hold = was; } });
    if (G.lines.some(l => l.ferry) || G.freeFerry) items.push({ t: 'Fähre' + (cnt('faehre') ? ' (' + cnt('faehre') + ' im Hof)' : ''), s: 'Zusätzliche Fähre für eine Fährlinie', ic: '⛴', price: price(150), off: !G.creative && G.money < 150, fn: () => { G.buy('faehre'); SND.buy(); afterBuy('faehre', forLine, was); } });
  }
  if (G.lines.filter(l => !l.ferry).length + G.freeLines < 7) items.push({ t: 'Neue Linie', s: 'Eine weitere Linienfarbe', ic: '〰', price: price(220), off: !G.creative && G.money < 220, fn: () => { if (pay(220)) { G.freeLines++; SND.buy(); toast('Neue Linie verfügbar'); } G.hold = was; } });
  items.push({ t: 'Brücke', s: 'Über Wasser oder Gleise', ic: '🌉', price: price(120), off: !G.creative && G.money < 120, fn: () => { if (pay(120)) { G.freeBridges++; SND.buy(); toast('Brücke gekauft'); } G.hold = was; } });
  const hubStop = UI.cur && !UI.cur.hub ? UI.cur : null;
  items.push({ t: 'Umsteigeknoten', s: hubStop ? 'Für ' + (hubStop.name || hubStop.sname || 'die gewählte Haltestelle') + ' – 12 statt 6 Wartende' : 'Erst eine Haltestelle wählen', ic: '◉', price: price(160), off: !hubStop || (!G.creative && G.money < 160), fn: () => { if (pay(160)) { hubStop.hub = true; hubStop.cap = 12; SND.buy(); toast('Umsteigeknoten gebaut'); } G.hold = was; } });
  items.push({ t: 'Zurück', ic: '←', fn: () => { G.hold = was; } });
  menu({ title: '🛒 Betriebshof · ' + (G.creative ? '∞' : G.money + ' €'), sub: 'Im Hof: ' + depot + '. Jeder Fahrgast bringt Geld – je weiter die Fahrt, desto mehr.', items, back: () => { G.hold = was; } });
}
function afterBuy(id, forLine, was) {
  const fer = id === 'faehre', ls = (forLine ? [forLine] : G.lines.filter(l => l.stops.length > 1 && l.buses.length < 5)).filter(l => !!l.ferry === fer);
  if (!ls.length) { G.hold = was; return; }
  menu({ title: 'Wohin mit dem ' + VEH[id].n + '?', items: ls.map(l => ({ t: 'Linie ' + LINE_NAMES[l.c], s: l.stops.length + ' Haltestellen · ' + l.buses.map(b => VEH[b.v || 'solo'].ic).join(' '), ic: VEH[id].ic, col: LINE_COLORS[l.c], fn: () => { G.addBus(l, id); SND.connect(l.c); toast(VEH[id].n + ' fährt jetzt auf Linie ' + LINE_NAMES[l.c]); G.hold = was; } }))
    .concat([{ t: 'Im Betriebshof lassen', ic: '🅿', fn: () => { G.hold = was; } }]), back: () => { G.hold = was; } });
}
function deployMenu(l) {
  const types = (l.ferry ? ['faehre'] : VEH_ORDER).filter(id => G.depot.indexOf(id) >= 0);
  if (!types.length) { shopMenu(l); return; }
  if (types.length === 1) { G.addBus(l, types[0]); SND.connect(l.c); toast(VEH[types[0]].n + ' fährt jetzt auf Linie ' + LINE_NAMES[l.c]); return; }
  menu({ title: 'Welches Fahrzeug auf Linie ' + LINE_NAMES[l.c] + '?', items: types.map(id => ({ t: VEH[id].n + ' (' + G.depot.filter(v => v === id).length + ')', s: VEH[id].cap + ' Plätze', ic: VEH[id].ic, col: LINE_COLORS[l.c], fn: () => { G.addBus(l, id); SND.connect(l.c); toast(VEH[id].n + ' fährt jetzt auf Linie ' + LINE_NAMES[l.c]); } }))
    .concat([{ t: 'Neues Fahrzeug kaufen …', ic: '🛒', fn: () => shopMenu(l) }]), back: () => {} });
}

function statsMenu() {
  const ls = G.lines.filter(l => l.stops.length > 1).sort((a, b) => (b.earned || 0) - (a.earned || 0));
  const html = ls.length ? '<table class="st"><tr><th>Linie</th><th>Halte</th><th>Fahrzeuge</th><th>Fahrgäste</th><th>Einnahmen</th><th>Auslastung</th></tr>' + ls.map(l => { const o = Math.round((l.occ || 0) * 100); return '<tr><td><span class="dot" style="background:' + LINE_COLORS[l.c] + '"></span>' + (l.ferry ? '⛴ ' : '') + LINE_NAMES[l.c] + '</td><td>' + l.stops.length + '</td><td>' + l.buses.map(b => VEH[b.v || 'solo'].ic).join('') + '</td><td>' + (l.carried || 0) + '</td><td>' + (l.earned || 0) + ' €</td><td><i class="bar"><em style="width:' + o + '%;background:' + (o > 80 ? '#ef4444' : o > 55 ? '#facc15' : '#22c55e') + '"></em></i> ' + o + ' %</td></tr>'; }).join('') + '</table><p class="sub">Über 80 % Auslastung? Dann braucht die Linie ein größeres Fahrzeug.</p>' : '<p class="sub">Noch keine Linie gebaut.</p>';
  menu({ title: '📊 Linien-Statistik', html, items: [{ t: 'Zurück', ic: '←', fn: pauseMenu }], back: pauseMenu });
}

// ---------------------------------------------------------------- Pause, Woche, Ende
function pauseMenu() {
  G.paused = true;
  menu({
    title: 'Pause', sub: G.map.name + ' · Woche ' + (G.week + 1) + ' · ' + G.score + ' Fahrgäste' + (MIS.cur() ? ' · Auftrag „' + esc(MIS.cur().t) + '“' : ''),
    items: [
      { t: 'Weiterspielen', ic: '▶', fn: () => G.paused = false },
      { t: 'Betriebshof', s: G.money + ' € · Fahrzeuge, Linien und Brücken kaufen', ic: '🛒', fn: () => { G.paused = false; shopMenu(); } },
      { t: 'Tempo: ' + (G.hold ? 'Pause' : G.speed + '×'), s: 'Auch rechts am Rand: ▶ an der Haltestelle ganz rechts', ic: '⏩', fn: () => { cycleSpeed(); pauseMenu(); } },
      { t: 'Musik: ' + (SND.musicOn ? 'an' : 'aus'), ic: '♫', fn: () => { SND.setMusic(!SND.musicOn); pauseMenu(); } },
      { t: 'Klänge: ' + (SND.on ? 'an' : 'aus'), ic: '♪', fn: () => { SND.setOn(!SND.on); pauseMenu(); } },
      { t: 'Linien-Statistik', s: 'Fahrgäste, Einnahmen und Auslastung je Linie', ic: '📊', fn: statsMenu },
      { t: 'Zeitraffer bis jetzt', s: 'Sieh dein Netz wachsen', ic: '🎞', fn: () => REPLAY.start(pauseMenu) },
      { t: 'Liniennetzplan als Bild', s: 'Speichern und aufs Handy holen', ic: '🗺', fn: () => REPLAY.share(pauseMenu) },
      { t: 'Ansagen: ' + (ANN.on ? 'an' : 'aus'), s: '„Nächster Halt …“ mit Gong', ic: '🔔', fn: () => { ANN.set(!ANN.on); pauseMenu(); } },
      { t: '📱 Mitspieler per Handy', s: 'QR-Code scannen, gleiches WLAN', ic: '📱', fn: () => { if (window.COOP) COOP.show(pauseMenu); } },
      { t: 'So geht’s', ic: '?', fn: () => help(pauseMenu) },
      { t: 'Speichern & zum Titelbild', s: 'Später genau hier weiterspielen', ic: '💾', fn: () => { SAVE.put(); toTitle(); } },
      { t: 'Beenden', ic: '⏻', fn: quit },
    ], back: () => G.paused = false,
  });
}
function cycleSpeed() { setSpeed(G.hold ? 1 : G.speed >= 3 ? 1 : G.speed + 1); }
// 0 = Pause (Bauen geht weiter), 1–3 = Tempo
function setSpeed(v) { if (v === 0) { G.hold = true; toast('Pause'); } else { G.hold = false; G.speed = v; toast('Tempo ' + v + '×'); } SND.click(); }
// Tempo-Leiste unten: ◀▶ wählen, OK setzen, ▲/ZURÜCK zurück zur Karte
function barKey(k) {
  if (k === 'up') { UI.bar = Math.max(0, UI.bar - 1); SND.click(); }
  else if (k === 'down') { UI.bar = Math.min(4, UI.bar + 1); SND.click(); }
  else if (k === 'ok') { if (UI.bar === 4) shopMenu(); else setSpeed(UI.bar); }
  else if (k === 'left' || k === 'back') { UI.bar = null; SND.click(); }
  else if (k === 'menu' || k === 'playpause') { UI.bar = null; pauseMenu(); }
}
function weekMenu() {
  SND.fanfare(); UI.draw = null;
  G.freeBuses++;
  const ups = G.upgrades();
  menu({
    title: 'Woche ' + (G.week + 1) + ' beginnt', sub: G.score + ' Fahrgäste bisher. Die Stadt wächst – such dir eine Verstärkung aus.',
    cards: true, back: false, bonus: '+ 1 Bus gibt es jede Woche dazu',
    items: ups.map(u => ({ t: u.t, s: u.d, ic: u.ic, fn: () => applyUp(u.id) })),
  });
}
function applyUp(id) {
  const done = () => { G.upgradePending = false; };
  if (id === 'line') { G.freeLines++; toast('Neue Linie verfügbar'); }
  if (id === 'bridge') { G.freeBridges += 2; toast('2 Brücken dazu'); }
  if (id === 'bus') { G.freeBuses++; toast('2 Linienbusse im Betriebshof – über eine Haltestelle einsetzen'); }
  if (id === 'geld') { G.money += 150; SND.coin(); toast('+150 € Zuschuss'); }
  if (id === 'hub') {
    const s = G.stops.slice().sort((a, b) => (b.pax.length + b.over) - (a.pax.length + a.over)).find(x => !x.hub);
    if (s) { s.hub = true; s.cap = 12; UI.cur = s; toast('Größte Haltestelle ist jetzt Umsteigeknoten (12 Plätze)'); }
  }
  if (id === 'big') {
    G.depot.push('gelenk'); toast('Gelenkbus steht im Betriebshof'); done(); return;
    const ls = [];
    menu({ title: 'Wer bekommt den Gelenkbus?', items: ls.map(l => ({ t: 'Linie ' + LINE_NAMES[l.c], s: l.stops.length + ' Haltestellen · ' + l.buses.reduce((a, b) => a + b.pax.length, 0) + ' Fahrgäste an Bord', ic: '🚌', col: LINE_COLORS[l.c], fn: () => { const b = l.buses.find(x => !x.big); b.big = true; b.cap = 10; toast('Gelenkbus auf Linie ' + LINE_NAMES[l.c]); done(); } })), back: false });
    return;
  }
  done();
}
function gameOver() {
  if (G.mission && !G.misDone && MIS.cur()) { MIS.fail(MIS.cur(), 'over'); return; }
  SND.over(); UI.draw = null; SAVE.clear();
  const ch = !!G.challenge, old = ch ? CH.best() : hs(G.mapId), rec = G.score > old, rank = !ch && !G.creative && G.score > 0;
  if (rec) { if (ch) META.set('netz_ch_' + CH.day(), G.score); else localStorage.setItem('netz_hs_' + G.mapId, G.score); }
  const s = G.overStop; if (s) UI.cur = s;
  const stats = '<div class="stats"><div><b>' + G.score + '</b><small>Fahrgäste</small></div><div><b>' + G.earned + ' €</b><small>Einnahmen</small></div><div><b>' + (G.week + 1) + '</b><small>Wochen</small></div><div><b>' + G.stops.length + '</b><small>Haltestellen</small></div><div><b>' + Math.max(old, G.score) + '</b><small>' + (ch ? 'Heute bestes' : 'Rekord') + '</small></div></div>';
  function again() {
    menu({
      title: (s && (s.name || s.sname) ? (s.name || s.sname) + ' ist' : 'Haltestelle') + ' überfüllt', sub: 'In ' + G.map.name + ' warten zu viele Fahrgäste – das Netz ist zusammengebrochen.',
      html: (rec ? '<div class="rec">★ Neuer Rekord!</div>' : '') + stats + (ch ? '<div id="lbx"><div class="lb off">Bestenliste wird geladen …</div></div>' : '') + (rank ? '<div id="lbc"><div class="lb off">Rangliste ' + esc(G.map.name) + ' wird geladen …</div></div>' : ''),
      items: [{ t: 'Nochmal ' + G.map.name, ic: '↺', fn: () => startGame(G.mapId, { challenge: ch }) }, { t: 'Zeitraffer ansehen', s: 'Dein Netz wächst noch einmal von Tag 1 an', ic: '🎞', fn: () => REPLAY.start(again) }, { t: 'Liniennetzplan als Bild', s: 'Speichern und aufs Handy holen', ic: '🗺', fn: () => REPLAY.share(again) }, { t: 'Titelbild', ic: '⌂', fn: toTitle }], back: false,
    });
    if (ch) { if (!again.lb) { const name = LB.name(); again.lb = LB.submit({ day: G.challenge, name, score: G.score, map: G.mapId, rule: G.rule }); } again.lb.then(r => { const name = META.get('netz_name', ''); const e = document.getElementById('lbx'); if (e) e.innerHTML = (r && r.rank ? '<div class="rec">Platz ' + r.rank + ' heute</div>' : '') + LB.html(r ? r.top : null, name); }); }
  }
  if (rank) { const mapId = G.mapId, mapName = G.map.name, score = G.score; again.lbc = new Promise(res => setTimeout(() => res(LB.submit({ day: LB.city(mapId), name: LB.name(), score, map: mapId, rule: '' })), 1500));
    const show = () => again.lbc.then(r => { const e = document.getElementById('lbc'); if (e) e.innerHTML = '<div class="lbh"><span>🏅 Rangliste ' + esc(mapName) + '</span><span>' + (r && r.rank ? 'Du: Platz ' + r.rank : '') + '</span></div>' + LB.html(r ? r.top : null, META.get('netz_name', ''), 'Noch keine Einträge'); });
    const a0 = again; again = function () { a0(); show(); }; again.lbc = a0.lbc; }
  setTimeout(again, 1400);
}
function rankMenu(i) {
  const id = MAPIDS[i], m = MAPS[id], n = MAPIDS.length;
  const items = [{ t: 'Nächste Stadt', s: MAPS[MAPIDS[(i + 1) % n]].name, ic: '▶', fn: () => rankMenu((i + 1) % n) }, { t: 'Vorherige Stadt', s: MAPS[MAPIDS[(i - 1 + n) % n]].name, ic: '◀', fn: () => rankMenu((i - 1 + n) % n) }, { t: 'Name ändern: ' + (META.get('netz_name', '') || '–'), ic: '✎', fn: () => { LB.name(true); rankMenu(i); } }, { t: 'Zurück', ic: '←', fn: () => { UI.mapSel = i; paintTitle(); } }];
  menu({ title: '🏅 Rangliste · ' + m.name, sub: 'Die besten Spieler dieser Stadt – zählt automatisch nach jedem Spiel (nicht im Kreativmodus). Dein Rekord hier: ' + hs(id), html: '<div id="lbr"><div class="lb off">Wird geladen …</div></div>', items, back: () => { UI.mapSel = i; paintTitle(); } });
  LB.top(LB.city(id)).then(list => { const e = document.getElementById('lbr'); if (e) e.innerHTML = LB.html(list, META.get('netz_name', ''), 'Noch keine Einträge – sei der Erste!', 20); });
}
function help(after) {
  menu({
    title: 'So geht’s', html: '<ul class="help">' +
      '<li>Fahrgäste wollen zu einer Haltestelle <b>mit ihrer Form</b> (●, ▲, ■ …).</li>' +
      '<li>Mit <b>◀▲▼▶</b> eine Haltestelle wählen, <b>OK</b> → Linie bauen. Dann Ziel wählen und <b>OK</b> drücken – so oft du willst. <b>ZURÜCK</b> beendet den Bau.</li>' +
      '<li>Fährst du zum anderen Ende der Linie, wird sie zum <b>Ring</b>.</li>' +
      '<li>Über Wasser und Bahngleise brauchst du <b>Brücken</b>. Fahrgäste steigen selbst um.</li>' +
      '<li>In Parks und Gärten entstehen keine Haltestellen – <b>Wahrzeichen</b> kommen nach und nach als eigene Haltestellen dazu.</li>' +
      '<li>Warten zu viele an einer Haltestelle, läuft ein <b>roter Ring</b> – ist er voll, ist das Spiel vorbei.</li>' +
      '<li>Jeder Fahrgast zahlt – je weiter er fährt, desto mehr. Mit dem Geld kaufst du im <b>Betriebshof</b> Fahrzeuge, Linien und Brücken.</li>' +
      '<li>Achte auf <b>Ereignisse</b> (Fußball, Konzert, Weihnachtsmarkt, Stau), den <b>Berufsverkehr</b> und das <b>Wetter</b> – bei Schnee fahren alle langsamer.</li>' +
      '<li><b>Fährlinien</b> (im Betriebshof) fahren übers Wasser – ganz ohne Brücke.</li>' +
      '<li>In der <b>Kampagne</b> (Titelbild) warten Aufträge mit Zeitlimit – je schneller, desto mehr Sterne. Nach jedem Spiel gibt es einen <b>Zeitraffer</b> und den <b>Liniennetzplan</b> als Bild.</li>' +
      '<li>Dein Spiel wird automatisch gespeichert – im Titelbild geht es mit <b>Weiterspielen</b> weiter.</li>' +
      '<li>Die Stadt wächst: Mit jeder Woche zoomt die Karte weiter heraus.</li>' +
      '<li>Jede Woche gibt es Verstärkung.</li>' +
      '<li>Tempo & Betriebshof: rechts am Rand (▶ an der Haltestelle ganz rechts) oder <b>⏩</b>. Am Handy: Haltestelle antippen = Menü, ziehen = Linie bauen.'+'  <b>⏯</b> pausiert – bauen geht trotzdem. <b>MENU</b> öffnet das Menü.</li></ul>',
    items: [{ t: 'Los geht’s', ic: '▶', fn: () => after && after() }], back: () => after && after(),
  });
}
function quit() { SND.mute(); try { if (window.Android && Android.exit) { Android.exit(); return; } } catch (e) {} toTitle(); }

// ---------------------------------------------------------------- Titelbild + Vorführ-Bot
function toTitle() {
  closeMenu(); UI.mode = 'title'; UI.draw = null; $('#toast').className = '';
  $('#title').classList.remove('gone'); $('#hud').classList.add('hide'); $('#bar').classList.add('hide'); $('#side').classList.add('hide');
  paintTitle(); attract();
}
const REQ = { 'Sehr leicht': 80, 'Leicht': 120, 'Mittel': 150, 'Schwer': 150, 'Sehr schwer': 150, 'Extrem': 150 };
function lockText(i) { const id = MAPIDS[i], u = MAPS[id].unlock; if (u) { const a = ACHS.find(x => x[0] === u); return 'Freischalten: Erfolg „' + a[2] + '“ – ' + a[3]; } const p = MAPIDS[i - 1]; return 'Freischalten: ' + (REQ[MAPS[p].level] || 120) + ' Fahrgäste in ' + MAPS[p].name; }
function unlocked(i) { if (META.get('netz_all', false) || i <= 0) return true; const id = MAPIDS[i]; if (hs(id) > 0) return true; if (MAPS[id].unlock) return !!ACH.got()[MAPS[id].unlock]; const p = MAPIDS[i - 1]; return hs(p) >= (REQ[MAPS[p].level] || 120); }
UI.mode2 = META.get('netz_mode', 'spiel');
function titleButtons() {
  const sv = SAVE.get(), b = [];
  if (sv) b.push(['cont', '▶ Weiterspielen']);
  b.push(['camp', '🎖 Kampagne ' + MIS.total() + '★'], ['rank', '🏅 Rangliste'], ['chal', '📅 Tageschallenge'], ['mode', UI.mode2 === 'kreativ' ? '🎨 Modus: Kreativ' : '🎮 Modus: Spiel'], ['ach', '🏆 Erfolge'], ['more', '⚙ Optionen'], ['quit', 'Beenden']);
  return b;
}
function paintTitle() {
  $('#maps').innerHTML = MAPIDS.map((id, i) => { const ok = unlocked(i) || UI.mode2 === 'kreativ'; return '<div class="map' + (MAPS[id].unlock ? ' special' : '') + (UI.tSel === 0 && UI.mapSel === i ? ' sel' : '') + (ok ? '' : ' lock') + '" data-i="' + i + '"><span class="lv lv' + (MAPS[id].level || '').replace(/ /g, '') + '">' + (MAPS[id].level || '') + '</span><b>' + (ok ? '' : '🔒 ') + MAPS[id].name + '</b><p>' + MAPS[id].sub + '</p><div class="hs">' + (ok ? (hs(id) ? '★ Rekord: ' + hs(id) + ' Fahrgäste' : 'Noch kein Rekord') : lockText(i)) + '</div></div>'; }).join('');
  const tb = titleButtons(); UI.tbSel = Math.min(UI.tbSel, tb.length - 1);
  $('#tbtns').innerHTML = tb.map((b, i) => '<div class="tb' + (UI.tSel === 1 && UI.tbSel === i ? ' sel' : '') + '" data-b="' + b[0] + '">' + b[1] + '</div>').join('');
  const sv = SAVE.get(); $('#savehint').textContent = sv ? 'Gespeichert: ' + SAVE.label(sv) : '';
  { const card = document.querySelector('.map'); if (card) { const w = card.offsetWidth + parseFloat(getComputedStyle($('#maps')).gap || 0), vis = $('#mapsw').clientWidth; $('#maps').style.transform = 'translateX(' + Math.round(vis / 2 - w / 2 - UI.mapSel * w) + 'px)'; } }
  [...document.querySelectorAll('.map')].forEach(e => e.onclick = () => { UI.mapSel = +e.dataset.i; UI.tSel = 0; titleKey('ok'); });
  [...document.querySelectorAll('.tb')].forEach((e, i) => e.onclick = () => { UI.tSel = 1; UI.tbSel = i; titleKey('ok'); });
}
UI.tbSel = 0;
function titleKey(k) {
  SND.init();
  const tb = titleButtons();
  if (k === 'down' && UI.tSel === 0) { UI.tSel = 1; SND.click(); }
  else if (k === 'up' && UI.tSel === 1) { UI.tSel = 0; SND.click(); }
  else if (k === 'left' || k === 'right') { const d = k === 'left' ? -1 : 1; if (UI.tSel === 0) UI.mapSel = (UI.mapSel + d + MAPIDS.length) % MAPIDS.length; else UI.tbSel = (UI.tbSel + d + tb.length) % tb.length; SND.click(); if (UI.tSel === 0) attract(); }
  else if (k === 'ok') {
    if (UI.tSel === 0) {
      if (!unlocked(UI.mapSel) && UI.mode2 !== 'kreativ') { SND.error(); const p = MAPIDS[UI.mapSel - 1]; toast('🔒 ' + lockText(UI.mapSel) + ' – oder unter Optionen alle freischalten', true); void p; return; }
      startGame(MAPIDS[UI.mapSel], { creative: UI.mode2 === 'kreativ' }); return;
    }
    const b = tb[UI.tbSel][0];
    if (b === 'cont') { const sv = SAVE.get(); if (sv) { startGame(sv.mapId, { load: sv }); return; } }
    if (b === 'chal') { challengeMenu(); return; }
    if (b === 'camp') { campMenu(); return; }
    if (b === 'rank') { rankMenu(UI.mapSel || 0); return; }
    if (b === 'mode') { UI.mode2 = UI.mode2 === 'kreativ' ? 'spiel' : 'kreativ'; META.set('netz_mode', UI.mode2); toast(UI.mode2 === 'kreativ' ? '🎨 Kreativmodus: kein Game Over, alles gratis, alle Städte offen' : '🎮 Normales Spiel'); }
    if (b === 'ach') { achMenu(); return; }
    if (b === 'more') { optionsMenu(); return; }
    if (b === 'quit') quit();
  } else if (k === 'back') { quit(); return; }
  paintTitle();
}
function optionsMenu() {
  menu({ title: '⚙ Optionen', items: [
    { t: 'So geht’s', ic: '?', fn: () => help(optionsMenu) },
    { t: 'Musik: ' + (SND.musicOn ? 'an' : 'aus'), ic: '♫', fn: () => { SND.setMusic(!SND.musicOn); optionsMenu(); } },
    { t: 'Klänge: ' + (SND.on ? 'an' : 'aus'), ic: '♪', fn: () => { SND.setOn(!SND.on); optionsMenu(); } },
    { t: 'Ansagen: ' + (ANN.on ? 'an' : 'aus'), s: '„Nächster Halt …“ mit Gong', ic: '🔔', fn: () => { ANN.set(!ANN.on); optionsMenu(); } },
    { t: 'Grafik: ' + (R.hq ? 'Hoch' : 'Schnell'), s: 'Hoch: Wolken, Vögel, Glitzern, Lichtpunkte auf den Linien. Schnell: für ältere Fire-TV-Sticks', ic: '✨', fn: () => { R.setHq(!R.hq); R.perfDone = true; optionsMenu(); } },
    { t: 'Städte: ' + (META.get('netz_all', false) ? 'alle offen' : 'nach und nach freischalten'), s: 'Alle Städte sofort spielbar machen', ic: '🔓', fn: () => { META.set('netz_all', !META.get('netz_all', false)); paintTitle(); optionsMenu(); } },
    { t: '📱 Mitspieler per Handy', s: 'QR-Code fürs Handy – im Spiel auch im Pausenmenü', ic: '📱', fn: () => COOP.show(optionsMenu) },
    { t: 'Name für die Bestenliste: ' + (META.get('netz_name', '') || '–'), ic: '✎', fn: () => { LB.name(true); optionsMenu(); } },
    { t: 'Zurück', ic: '←', fn: () => paintTitle() },
  ], back: () => paintTitle() });
}
function achMenu() {
  const g = ACH.got(), n = ACHS.filter(a => g[a[0]]).length, st = ACH.stats();
  const html = '<div class="achs">' + ACHS.map(a => '<div class="ach' + (g[a[0]] ? ' on' : '') + '"><span>' + (g[a[0]] ? a[1] : '🔒') + '</span><div><b>' + esc(a[2]) + '</b><small>' + esc(a[3]) + '</small></div></div>').join('') + '</div>';
  menu({ title: '🏆 Erfolge · ' + n + ' von ' + ACHS.length, sub: st.total + ' Fahrgäste insgesamt · ' + st.cities.length + ' Städte gespielt', html, items: [{ t: 'Zurück', ic: '←', fn: () => paintTitle() }], back: () => paintTitle() });
}
function challengeMenu() {
  const c = CH.today(), m = MAPS[c.map];
  menu({ title: '📅 Tageschallenge · ' + c.day.split('-').reverse().join('.'), sub: 'Heute für alle gleich: <b>' + esc(m.name) + '</b> mit der Sonderregel <b>' + c.rule.ic + ' ' + esc(c.rule.n) + '</b> – ' + esc(c.rule.d) + '. Dein bestes Ergebnis heute: <b>' + CH.best() + '</b> Fahrgäste.',
    html: '<div id="lbx"><div class="lb off">Bestenliste wird geladen …</div></div>',
    items: [{ t: 'Los geht’s', ic: '▶', fn: () => startGame(c.map, { challenge: true }) }, { t: 'Zurück', ic: '←', fn: () => paintTitle() }], back: () => paintTitle() });
  LB.top(c.day).then(l => { const e = document.getElementById('lbx'); if (e) e.innerHTML = LB.html(l, META.get('netz_name', '')); });
}
function attract() { if (UI.mode !== 'title') return; G.reset(MAPIDS[UI.mapSel]); R.bg = null; R.camReset = true; UI.bot = true; UI.cur = null; G.speed = 2; hookEvents(); }
// einfacher Bot: verbindet neue Haltestellen mit dem nächsten Linienende
let botT = 0;
function botStep(dt) {
  if ((botT -= dt) > 0) return; botT = 0.8; botBuy();
  const onLine = new Set(); G.lines.forEach(l => l.stops.forEach(id => onLine.add(id)));
  const loose = G.stops.filter(s => !onLine.has(s.id)); if (!loose.length) return;
  const s = loose[0];
  if (G.freeLines > 0 && G.freeBuses > 0 && (G.lines.length < 2 || Math.random() < 0.45)) {
    const o = loose.filter(x => x !== s && x.type !== s.type).sort((a, b) => G.dist(a, s) - G.dist(b, s))[0] || G.stops.filter(x => x !== s).sort((a, b) => G.dist(a, s) - G.dist(b, s))[0];
    if (!o) return; const l = G.newLine(s.id); if (G.extend(l, 1, o.id)) G.deleteLine(l, true); return;
  }
  let best = null, bd = 1e9;
  for (const l of G.lines) { if (l.loop) continue; [0, 1].forEach(e => { const a = G.stopById(e ? l.stops[l.stops.length - 1] : l.stops[0]); const pts = G.bend(a, s); const d = G.dist(a, s) * (G.wet(pts) ? (G.freeBridges > 0 ? 1.6 : 99) : 1) * (1 + l.stops.length * 0.06); if (d < bd) { bd = d; best = [l, e]; } }); }
  if (best && bd < 5000) { G.extend(best[0], best[1], s.id); if (best[0].buses.length < 1 + Math.floor(best[0].stops.length / 4)) G.addBus(best[0]); }
}
function botBuy() { if (G.money >= 180 && G.lines.length) { const l = G.lines.slice().sort((a, b) => b.stops.length / (b.buses.length + 1) - a.stops.length / (a.buses.length + 1))[0]; const id = G.money > 400 ? 'doppel' : G.money > 300 ? 'gelenk' : 'solo'; if (l.buses.length < 4 && G.buy(id)) G.addBus(l, id); } }
function botUpgrade() { G.freeBuses++; const u = G.upgrades()[0]; if (u.id === 'line') G.freeLines++; else if (u.id === 'bridge') G.freeBridges += 2; else if (u.id === 'bus') G.freeBuses++; else if (u.id === 'hub') { const s = G.stops.find(x => !x.hub); if (s) { s.hub = true; s.cap = 12; } } else if (u.id === 'geld') G.money += 150; else G.depot.push('gelenk'); G.upgradePending = false; }

// ---------------------------------------------------------------- Tasten
function key(k) {
  SND.init();
  if (REPLAY.on) { if (k === 'ok' || k === 'back' || k === 'menu') REPLAY.stop(); return; }
  if (UI.menu) { menuKey(k); return; }
  if (UI.mode === 'title') { titleKey(k); return; }
  if (G.over) return;
  if (UI.bar != null) { barKey(k); return; }
  if (['up', 'down', 'left', 'right'].indexOf(k) >= 0) { if (!moveCursor(k) && k === 'right') { UI.bar = G.hold ? 0 : G.speed; SND.click(); } return; }
  if (k === 'ok') { const s = UI.cur; if (!s) return; if (UI.draw) drawTo(s); else stopMenu(s); return; }
  if (k === 'back') { if (UI.draw) { finishDraw(); SND.click(); } else pauseMenu(); return; }
  if (k === 'playpause' || k === 'play' || k === 'pause') { setSpeed(G.hold ? (G.speed || 1) : 0); return; }
  if (k === 'menu') { if (UI.draw) finishDraw(); pauseMenu(); return; }
  if (k === 'ff') { cycleSpeed(); return; }
  if (k === 'rew') { setSpeed(1); }
}
window.TV = { key };
document.getElementById('speeds').addEventListener('click', e => { const t = e.target.closest('.sp'); if (t && UI.mode === 'game') { SND.init(); if (+t.dataset.v === 4) shopMenu(); else setSpeed(+t.dataset.v); } });
window.APP_RESUME = () => { SND.unmute(); };
window.APP_PAUSE = () => { SND.mute(); SAVE.put(); if (UI.mode === 'game' && !UI.menu && !G.over) pauseMenu(); };
const KEYMAP = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', ' ': 'ok', Escape: 'back', Backspace: 'back', m: 'menu', f: 'ff', p: 'playpause', MediaPlayPause: 'playpause', MediaFastForward: 'ff', MediaRewind: 'rew' };
document.addEventListener('keydown', e => { const k = KEYMAP[e.key]; if (k) { e.preventDefault(); key(k); } });
// ---------------------------------------------------------------- Finger & Maus
function stopAt(cx, cy, r) { const p = R.toWorld(cx, cy); let best = null, bd = (r || 60) * R.k; for (const s of G.stops) { const d = G.dist(s, p); if (d < bd) { bd = d; best = s; } } return best; }
const cvEl = document.getElementById('cv');
cvEl.addEventListener('pointerdown', e => {
  SND.init(); if (e.pointerType !== 'mouse') UI.touch = true;
  if (REPLAY.on) { REPLAY.stop(); return; }
  if (UI.mode !== 'game' || UI.menu || G.over) return;
  const s = stopAt(e.clientX, e.clientY, 70);
  if (!s) { if (UI.draw) { finishDraw(); SND.click(); } return; }
  UI.cur = s; UI.drag = { s, moved: false, x0: e.clientX, y0: e.clientY, mine: false };
  try { cvEl.setPointerCapture(e.pointerId); } catch (x) {}
});
cvEl.addEventListener('pointermove', e => {
  const d = UI.drag; if (!d) return;
  if (!d.moved && Math.hypot(e.clientX - d.x0, e.clientY - d.y0) < 14) return;
  if (!d.moved) {
    d.moved = true;
    if (!UI.draw) {
      const l = G.lines.find(q => !q.loop && (q.stops[0] === d.s.id || q.stops[q.stops.length - 1] === d.s.id));
      if (l) startDraw(l, l.stops[0] === d.s.id && l.stops.length > 1 ? 0 : 1);
      else if (G.freeLines > 0 && G.depot.length > 0) startDraw(G.newLine(d.s.id), 1);
      else { toast(G.freeLines <= 0 ? 'Keine Linie frei – im Betriebshof kaufen' : 'Kein Fahrzeug frei – im Betriebshof kaufen', true); SND.error(); UI.drag = null; return; }
      d.mine = true;
    }
  }
  UI.dragPt = R.toWorld(e.clientX, e.clientY);
  const t = stopAt(e.clientX, e.clientY, 46);
  if (t && UI.draw) { const l = UI.draw.line, end = UI.draw.end === 0 ? l.stops[0] : l.stops[l.stops.length - 1]; if (t.id !== end && (l.stops.indexOf(t.id) < 0 || (t.id === (UI.draw.end === 0 ? l.stops[l.stops.length - 1] : l.stops[0]) && l.stops.length >= 3))) { UI.cur = t; drawTo(t); } }
});
function pointerEnd() {
  const d = UI.drag; UI.drag = null; UI.dragPt = null; if (!d) return;
  if (!d.moved) { key('ok'); return; }
  if (UI.draw) finishDraw();
}
cvEl.addEventListener('pointerup', pointerEnd);
cvEl.addEventListener('pointercancel', pointerEnd);

// ---------------------------------------------------------------- HUD
const hudC = {};
function setT(id, v) { if (hudC[id] !== v) { hudC[id] = v; $(id).textContent = v; } }
function hud() {
  MIS.hud();
  { const cn = UI.mode === 'game' && !REPLAY.on ? G.map.name : ''; if (hudC.city !== cn) { hudC.city = cn; $('#cityn').textContent = cn; } }
  if (UI.mode !== 'game') return;
  const day = Math.floor(G.t / DAY);
  setT('#day', DAYS[day % 7]); setT('#week', 'Woche ' + (G.week + 1)); setT('#score', String(G.score));
  $('#dayring').style.strokeDashoffset = (113.1 * (1 - (G.t % DAY) / DAY)).toFixed(1);
  setT('#money', G.creative ? '∞' : String(G.money)); setT('#wxic', WEATHER[G.wx.k].ic); setT('#wxn', WEATHER[G.wx.k].n);
  $('#rushtag').classList.toggle('on', G.rush() && !UI.menu && G.stops.length > 4);
  setT('#nbus', String(G.freeBuses)); setT('#nbr', String(G.freeBridges));
  const sk = (G.hold ? 0 : G.speed) + '|' + UI.bar; if (hudC.spd !== sk) { hudC.spd = sk; [...document.querySelectorAll('.sp')].forEach(e => { const v = +e.dataset.v; e.classList.toggle('on', v === (G.hold ? 0 : G.speed)); e.classList.toggle('cur', UI.bar === v); }); $('#speeds').classList.toggle('foc', UI.bar != null); }
  $('#pausetag').classList.toggle('on', !!G.hold && !UI.menu);
  const sl = [0, 1, 2, 3, 4, 5, 6].map(i => { const l = G.lines.find(x => x.c === i); if (l) return 'u' + i + l.buses.length; return 'f'; });
  const total = G.lines.length + G.freeLines, key2 = sl.join() + total;
  if (hudC.slots !== key2) { hudC.slots = key2; let h = '', n = 0; G.lines.slice().sort((a, b) => a.c - b.c).forEach(l => { h += '<div class="slot used" style="background:' + LINE_COLORS[l.c] + ';color:' + LINE_COLORS[l.c] + '"><span style="color:#0009">' + l.buses.length + '</span></div>'; n++; }); for (let i = 0; i < G.freeLines; i++, n++) h += '<div class="slot free"></div>'; for (; n < 7; n++) h += '<div class="slot lock"></div>'; $('#slots').innerHTML = h; }
  const hint = UI.bar != null ? '<b>▲▼</b> Tempo oder Betriebshof · <b>OK</b> wählen · <b>◀</b> zurück zur Karte' : UI.draw ? 'Ziel wählen · <b>OK</b> verbinden · <b>ZURÜCK</b> fertig' : (UI.touch ? 'Haltestelle <b>antippen</b>: Menü · von Haltestelle zu Haltestelle <b>ziehen</b>: Linie bauen' : '<b>OK</b> bauen · <b>▶</b> ganz rechts: Tempo & Betriebshof · <b>MENU</b> Menü');
  if (hudC.hint !== hint) { hudC.hint = hint; $('#hint').innerHTML = hint; }
}

// ---------------------------------------------------------------- Schleife
function loop(ts) {
  const dt = Math.min(0.1, (ts - (UI.last || ts)) / 1000); UI.last = ts;
  // beim Bauen läuft die Zeit langsamer – entspannter mit der Fernbedienung
  const sp = UI.bot ? 2 : UI.draw ? Math.min(0.35, G.speed) : G.speed;
  if (!UI.menu || UI.bot || UI.menu.pos) {
    let rest = dt * sp;
    while (rest > 0) { const d = Math.min(1 / 30, rest); G.step(d); rest -= d; if (UI.bot) botStep(d); }
  }
  REPLAY.step(dt);
  if (UI.mode === 'game' && !REPLAY.on && G.stops.some(s => s.over > 4)) G._warn && G._warn();
  if (UI.mode === 'game' && !UI.bot && G.mission) { UI.misT = (UI.misT || 0) + dt; if (UI.misT > 0.5) { UI.misT = 0; MIS.check(); } }
  if (UI.mode === 'game' && !UI.bot) { UI.saveT = (UI.saveT || 0) + dt; if (UI.saveT > 15) { UI.saveT = 0; SAVE.put(); } UI.achT = (UI.achT || 0) + dt; if (UI.achT > 2) { UI.achT = 0; ACH.check(); } }
  if (SND.ctx) SND.rain(UI.mode === 'game' && G.wx ? (G.wx.k === 'regen' ? 0.6 : G.wx.k === 'sturm' ? 1 : 0) : 0);
  SND.busy = Math.min(1, G.lines.length * 0.14 + G.stops.length * 0.012 + G.week * 0.05);
  SND.mood = 0.5 - 0.5 * Math.cos((G.t % DAY) / DAY * Math.PI * 2);
  R.perf(dt); UI.hideCursor = !!UI.touch; R.frame(UI); hud(); COOP.push();
  requestAnimationFrame(loop);
}
R.init(document.getElementById('cv'));
COOP.init();
ACH.onGet = a => { if (UI.bot) return; SND.fanfare(); setTimeout(() => toast('🏆 Erfolg: ' + a[1] + ' ' + a[2] + ' – ' + a[3]), 300); };
if (UI.touch) document.body.classList.add('touch');
toTitle();
requestAnimationFrame(loop);
