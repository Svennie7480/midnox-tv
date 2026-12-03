// midnox Leitstelle – Oberfläche, Steuerung (Fernbedienung, Touch, Maus), Menüs, Spielablauf
'use strict';
const $ = s => document.querySelector(s);
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const META = {
  get(k, d) { try { const v = localStorage.getItem(k); return v == null ? d : JSON.parse(v); } catch (e) { return d; } },
  set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} },
};
const SPEEDS = [0, 0.75, 1.5, 3];
const UI = {
  mode: 'title', focus: 'list', sel: 0, selInc: null, selBus: null, dlg: null, dlgSel: 0, menu: null, speed: 1, tts: META.get('lst_tts', true), tips: META.get('lst_tips', true),
  role: META.get('lst_role', 'vm'), tSel: 0, tRow: 1, tBtn: 0, lastT: 0, cardY: 0, hud: {}, city: META.get('lst_city', 0),
};

// ---------------------------------------------------------------- Hilfen
const hhmm = t => SIM.clock(t);
const pct = v => Math.round(v) + ' %';
const eur = v => (v < 0 ? '−' : '') + Math.abs(Math.round(v)).toLocaleString('de-DE') + ' €';
function toast(txt, kind) { const e = $('#toast'); e.innerHTML = txt; e.className = 'on ' + (kind || ''); clearTimeout(toast.t); toast.t = setTimeout(() => { e.className = ''; }, 3200); }
const ROLES = { vm: { n: 'Verkehrsmeister', ic: '🚦', k: '', lb: '' }, info: { n: 'Informationsdisponent', ic: '📱', k: '_i', lb: 'i' }, both: { n: 'Beides (Profi)', ic: '🎧', k: '_x', lb: 'x' } };
const RK = id => id + ROLES[UI.role].k;
function stars(id, raw) { return META.get('lst_stars', {})[raw ? id : RK(id)] || 0; }
function anyStars(id) { const a = META.get('lst_stars', {}); return Math.max(a[id] || 0, a[id + '_i'] || 0, a[id + '_x'] || 0); }
function best(id) { return META.get('lst_best', {})[RK(id)] || 0; }
function starsFor(sh) { return (UI.role === 'info' && sh.starsI) || (UI.role === 'both' && sh.starsX) || sh.stars; }
function allStars() { let n = 0; for (const c of CITIES) for (const sh of c.SHIFTS) n += anyStars(sh.id); return n; }
function cityOpen(ci) { return ci === 0 || META.get('lst_all', false) || allStars() >= CITIES[ci].need; }
function unlocked(i) { return cityOpen(CITYI) && (i === 0 || META.get('lst_all', false) || anyStars(SHIFTS[i - 1].id) > 0); }
function say(txt) {
  if (!UI.tts || UI.mode !== 'game' || S.bot) return;
  try { if (window.Android && Android.say) Android.say(txt); else if (window.speechSynthesis) { const u = new SpeechSynthesisUtterance(txt); u.lang = 'de-DE'; u.rate = 1.1; speechSynthesis.cancel(); speechSynthesis.speak(u); } } catch (e) {}
}

// ---------------------------------------------------------------- Spiel starten / beenden
function startShift(i, opt) {
  opt = opt || {};
  const sh = SHIFTS[i];
  if (!opt.role) opt.role = opt.bot ? 'vm' : UI.role;
  SIM.start(sh, opt); INFO.start();
  document.body.classList.toggle('r-info', S.role === 'info'); document.body.classList.toggle('r-both', S.role === 'both');
  R.base = null; R.flakes = null; SND.setStyle(CITY.music);
  S.onFunk = (who, txt, speak) => { UI.hud.log = null; if (!S.bot) { if (speak) { SND.squelch(0.3); } UI.ticker(who, txt); if (speak) say(txt); } };
  S.onIncident = i => { if (S.bot) return; SND.alert(i.urg); if (i.snd && SND[i.snd]) setTimeout(() => SND[i.snd](), 700); UI.hud.list = null; if (S.tut && !UI.dlg && UI.mode === 'game' && !UI.menu) { UI.selInc = i; UI.openDlg(i); } };
  S.onSolved = (i, o, txt, late) => { UI.hud.list = null; if (S.bot) return; if (UI.dlg === i) UI.closeDlg(); if (i.info && !late) { toast((o.q === 'good' ? '✅ ' : o.q === 'bad' ? '❌ ' : '➖ ') + esc(txt), o.q === 'bad' ? 'bad' : o.q === 'good' ? 'good' : ''); if (o.q === 'good') SND.good(); else if (o.q === 'bad') SND.bad(); else SND.click(); SND.type(4); return; } if (late) { SND.bad(); toast('⏰ ' + (i.info ? '' : 'Keine Entscheidung: ') + esc(txt), 'bad'); } else if (o.q === 'good') SND.good(); else if (o.q === 'bad') SND.bad(); else SND.click(); };
  S.onKpi = (k, d, why) => { if (S.bot || !why) return; const p = MAPR; void p; UI.kpiFlash(k, d, why); };
  S.onArrive = null;
  S.onTask = t => { UI.hud.list = null; if (S.bot) return; SND.notify(t.urg); if (S.tut && !UI.dlg && UI.mode === 'game' && !UI.menu && S.role === 'info') { UI.openDlg(t); } };
  S.onInfoKpi = (q, why) => { if (S.bot) return; UI.kpiFlash('info', q === 'good' ? 5 : q === 'bad' ? -9 : 1, q === 'good' ? 'Gute Info' : q === 'bad' ? (why || 'Falsche Info') : 'Ungenau'); };
  S.onEnd = why => { if (!S.bot) setTimeout(() => endShift(why), 400); };
  UI.mode = opt.bot ? 'title' : 'game'; UI.focus = 'list'; UI.sel = 0; UI.selInc = null; UI.selBus = null; UI.dlg = null; UI.speed = 1; UI.hud = {};
  if (!opt.bot) {
    closeMenu(); $('#title').className = ''; document.body.classList.add('ingame');
    SND.room(true);
    UI.ticker('Leitstelle', 'Schicht „' + sh.n + '“ beginnt um ' + hhmm() + '. ' + (sh.tut ? 'Willkommen in der Leitstelle!' : 'Gute Schicht!'));
    if (S.role !== 'vm' && !META.get('lst_info_seen', false)) { META.set('lst_info_seen', true); setTimeout(() => infoHelp(closeMenu), 300); }
    else if (sh.tut && UI.tips && S.role === 'vm') setTimeout(() => menu({ title: '🎓 Willkommen in der Leitstelle', sub: 'Du bist heute Verkehrsmeister. Auf dem großen Bildschirm siehst du das Netz mit allen Bussen – grün ist pünktlich, gelb und rot sind verspätet.', html: '<ul class="help"><li>Rechts laufen die <b>Meldungen</b> ein: Defekte, Sperrungen, Anschlüsse, Notfälle. Jede hat eine Frist.</li><li><b>OK</b> öffnet eine Meldung, dann wählst du, was passiert. Jede Entscheidung kostet etwas: Geld, Reservebusse, Springer oder Pünktlichkeit.</li><li>Mit <b>◀</b> wechselst du auf die Karte und kannst Busse direkt steuern – zum Beispiel eine <b>Kurzwende</b>, wenn einer stark verspätet ist.</li><li>Oben siehst du deine Werte: Pünktlichkeit, Zufriedenheit der Fahrgäste, Stimmung im Personal und das Budget.</li><li>Mit <b>▶</b> (rechts) öffnest du das <b>Budget</b>: Dort kaufst du Fremdbusse, holst Fahrer aus dem Frei, bestellst Kaffee fürs Team und mehr. Übriges Geld zählt am Ende als Punkte.</li></ul>', items: [{ t: 'Los geht’s', ic: '▶', fn: closeMenu }] }), 300);
  }
}
function endShift(why) {
  if (UI.mode !== 'game') return;
  UI.closeDlg(); SND.room(false);
  const sh = S.shift, sc = SIM.score(), ss = starsFor(sh), st = why === 'zuf' && !sh.endless ? 0 : sc >= ss[2] ? 3 : sc >= ss[1] ? 2 : sc >= ss[0] ? 1 : 0;
  const openBefore = CITIES.map((c, n) => cityOpen(n));
  const all = META.get('lst_stars', {}), bs = META.get('lst_best', {}), rec = sc > (bs[RK(sh.id)] || 0);
  if (st > (all[RK(sh.id)] || 0)) { all[RK(sh.id)] = st; META.set('lst_stars', all); }
  if (rec) { bs[RK(sh.id)] = sc; META.set('lst_best', bs); }
  if (st) SND.fanfare(); else SND.over();
  const newCity = CITIES.find((c, n) => !openBefore[n] && cityOpen(n));
  if (newCity) setTimeout(() => toast('🔓 Neue Stadt freigeschaltet: <b>' + esc(newCity.n) + '</b>', 'good'), 1500);
  const k = S.kpi, s = S.stats, i = SHIFTS.indexOf(sh), nx = SHIFTS[i + 1];
  const bar = (n, v, max, col, fmt) => '<div class="kb"><span>' + n + '</span><i><em style="width:' + Math.max(2, Math.min(100, v / max * 100)) + '%;background:' + col + '"></em></i><b>' + fmt + '</b></div>';
  const items = [];
  if (st && nx) items.push({ t: 'Nächste Schicht: ' + nx.n, ic: '▶', fn: () => startShift(i + 1) });
  if (newCity) items.push({ t: 'Ab nach ' + newCity.n, ic: newCity.ic, fn: () => { closeMenu(); UI.city = CITIES.indexOf(newCity); META.set('lst_city', UI.city); UI.tSel = 0; toTitle(); } });
  items.push({ t: 'Schicht wiederholen', ic: '↺', fn: () => startShift(i) }, { t: 'Titelbild', ic: '⌂', fn: toTitle });
  const title = why === 'zuf' ? (sh.endless ? '♾️ Dauerdienst beendet' : '📉 Die Fahrgäste haben genug') : why === 'abbruch' ? 'Schicht abgebrochen' : '📋 Schichtbericht · ' + sh.n;
  menu({ title, sub: hhmm(Math.min(S.t, S.end)) + ' Uhr · ' + (sh.endless ? 'durchgehalten bis ' + hhmm() : 'Dienstende') + (rec ? ' · <b class="rec">Neuer Rekord!</b>' : ''), wide: true,
    html: '<div class="stars big">' + [1, 2, 3].map(n => '<span class="' + (n <= st ? 'on' : '') + '" style="animation-delay:' + n * 0.25 + 's">★</span>').join('') + '</div>' +
      '<div class="score"><b>' + sc.toLocaleString('de-DE') + '</b><small>Punkte</small></div>' +
      '<div class="report"><div>' + bar('Pünktlichkeit', k.punct * 100, 100, '#22c55e', pct(k.punct * 100)) + bar('Zufriedenheit', k.zuf, 100, '#38bdf8', pct(k.zuf)) + (S.role !== 'vm' ? bar('Fahrgastinfo', S.info, 100, '#f472b6', pct(S.info)) : '') + (S.role !== 'info' ? bar('Personal', k.pers, 100, '#a855f7', pct(k.pers)) : '') + bar('Budget übrig', Math.max(0, S.budget), sh.budget, '#f59e0b', eur(S.budget)) + '</div>' +
      '<ul class="stats"><li>' + CITY.ic + ' <b>' + esc(CITY.n) + '</b> · ' + ROLES[S.role].ic + ' ' + ROLES[S.role].n + '</li><li><b>' + s.pax.toLocaleString('de-DE') + '</b> Fahrgäste befördert</li>' +
      (S.role !== 'info' ? '<li><b>' + s.solved + '</b> Meldungen bearbeitet (' + s.good + ' sehr gut), <b>' + s.missed + '</b> verpasst</li>' : '') +
      (S.role !== 'vm' ? '<li><b>' + S.istat.posts + '</b> Beiträge veröffentlicht: ' + S.istat.good + ' richtig, ' + S.istat.bad + ' falsch, ' + S.istat.missed + ' liegen gelassen</li>' : '') +
      '<li>💶 Einnahmen <b>' + eur(s.fare + s.inc) + '</b> (Fahrgeld ' + eur(s.fare) + ') · Ausgaben <b>' + eur(s.exp) + '</b></li><li><b>' + s.ausfall + '</b> Fahrten ausgefallen</li><li><b>+' + Math.round(s.maxLate) + ' min</b> größte Verspätung</li></ul></div>' +
      '<div id="lbe"></div>',
    items, back: false });
  UI.mode = 'end';
  if (sc > 0 && !S.bot) LB.submit(sh.id + ROLES[S.role].lb, sc).then(r => { const e = $('#lbe'); if (e) e.innerHTML = '<div class="lbh"><span>🏅 Bestenliste ' + esc(sh.n) + '</span><span>' + (r && r.rank ? 'Du: Platz ' + r.rank : '') + '</span></div>' + LB.html(r ? r.top : null); });
}
function toTitle() {
  if (CITYI !== UI.city || !CITY) useCity(UI.city);
  closeMenu(); UI.closeDlg(); UI.mode = 'title'; document.body.classList.remove('ingame'); SND.room(false);
  startShift(1, { bot: true }); S.t += 80; for (let i = 0; i < 600; i++) { SIM.step(0.1); INC.step(); BOT.step(); }
  UI.mode = 'title'; paintTitle();
}

// ---------------------------------------------------------------- Bot (Titelbild und Tests)
const BOT = {
  step() {
    const col = S && S.role === 'info';   // in der Rolle Informationsdisponent entscheidet ein Kollege die Meldungen
    if (!S || !(S.bot || col)) return;
    for (const i of S.inc) { if (i.botAt == null) i.botAt = S.t + (col ? 1 + SIM.rnd() * 2.5 : 0.5 + SIM.rnd() * 1.5); if (S.t >= i.botAt) { const av = i.opts.filter(o => !o.hidden && (!o.need || o.need())); const o = (col && SIM.rnd() < 0.3 ? SIM.pick(av) : null) || av.find(o => o.q === 'good') || av[0]; INC.choose(i, o); break; } }
    if (S.bot) INFO.bot();
    for (const b of S.buses) if (b.late > 9 && b.st === 'dwell' && !b.inc && !b.turned && SIM.rnd() < 0.02) ACT.kurzwende(b);
    if (S.reserve > 1 && (!BOT.vt || S.t > BOT.vt)) { for (const st in S.served) if (S.wait[st] > 90) { const id = S.active.find(l => LINES[l].st.includes(st)); S.reserve--; SIM.pay(150, ''); SIM.dispatch(id, st, 1, { kind: 'reserve', until: S.t + 45 }); BOT.vt = S.t + 20; break; } }
  },
};

// ---------------------------------------------------------------- Direkte Befehle an einen Bus
const ACT = {
  list(b) {
    const o = [];
    const st = LINES[b.L].st, canTurn = b.st === 'dwell' || b.st === 'run', notEnd = !(b.k === 0 || b.k === st.length - 1);
    if (canTurn && notEnd && b.late > 2) o.push({ t: 'Kurzwende an ' + (b.st === 'run' ? 'der nächsten Haltestelle' : 'dieser Haltestelle'), info: '⏱ Verspätung fast weg · 🙁 restliche Halte fallen aus', fn: () => ACT.kurzwende(b) });
    if (['dwell', 'run'].includes(b.st)) o.push({ t: 'An der nächsten Haltestelle 2 min warten', info: 'gleicht Abstände aus, wenn der Bus zu früh ist', fn: () => { b.holdAt = INC.hereStop(b); b.holdMin = 2; toast('Wagen ' + b.no + ' wartet an der nächsten Haltestelle.'); } });
    if (S.reserve > 0 && b.kind !== 'reserve') o.push({ t: 'Verstärker hinter diesem Bus (45 min)', info: '🚌 −1 Reserve · 💶 150 €', fn: () => { S.reserve--; SIM.pay(150, 'Verstärker'); SIM.dispatch(b.L, INC.hereStop(b), b.dir, { kind: 'reserve', until: S.t + 45 }); toast('Verstärker auf Linie ' + b.L + ' fährt raus.'); } });
    if (b.kind === 'reserve' && b.st !== 'in') o.push({ t: 'Zurück in den Betriebshof', info: '🚌 Reserve +1', fn: () => SIM.pullIn(b, true) });
    o.push({ t: 'Fahrer anfunken: „Alles in Ordnung?“', info: '🙂 Personal +1 (einmal je Fahrer)', fn: () => { if (!b.talked) { b.talked = true; SIM.pers(1); } INC.funk('Wagen ' + b.no, SIM.pick(['Alles bestens, nur viel los.', 'Läuft. Ampeln sind heute gegen mich.', 'Ja, danke der Nachfrage!', 'Kaffee wäre gut, sonst alles okay.', 'Bisschen voll, aber ich komm durch.'])); } });
    return o;
  },
  kurzwende(b) {
    const st = LINES[b.L].st; if (b.st === 'run') { b.turnAt = st[b.k + b.dir]; b.turnHereNext = true; } else b.turnHere = true;
    b.turned = true;
    // Verspätung verringert sich um die Fahrzeit der ausgelassenen Strecke (grob)
    const skip = b.dir > 0 ? st.length - 1 - b.k : b.k; b.late = Math.max(0, b.late - Math.min(b.late, skip * 2.2 + LAYOVER));
    SIM.zuf(-Math.min(4, skip * 0.6), 'Kurzwende'); if (!S.bot) toast('Wagen ' + b.no + ' macht eine Kurzwende.');
    INC.funk('Leitstelle', 'Wagen ' + b.no + ', bitte Kurzwende an der ' + (b.st === 'run' ? 'nächsten' : 'aktuellen') + ' Haltestelle.');
  },
};

// ---------------------------------------------------------------- Budget: Dinge, die man mit dem Geld machen kann
const SHOP = [
  { k: 'bus', ic: '🚌', t: 'Fremdbus anmieten', s: 'Ein Subunternehmer stellt einen Bus mit Fahrer – Reserve +1', eur: 450, max: 2 },
  { k: 'spr', ic: '👤', t: 'Fahrer aus dem Frei holen', s: 'Springer +1 · Personal −2 (Freizeit ist Freizeit)', eur: 260, max: 2 },
  { k: 'cafe', ic: '☕', t: 'Kaffee und Brötchen für alle', s: 'Personal +6 · höchstens einmal pro Stunde', eur: 140, cd: 60 },
  { k: 'info', ic: '📣', t: 'Fahrgastinfo und Entschuldigung', s: 'Anzeiger, App und Durchsagen: Zufriedenheit +5 · alle 45 min', eur: 180, cd: 45 },
  { k: 'taxi', ic: '🚕', t: 'Taxis für die vollste Haltestelle', s: 'Wartende dort −60 % · Zufriedenheit +2 · alle 20 min', eur: 220, cd: 20 },
  { k: 'prio', ic: '🚦', t: 'Ampelvorrang für Busse', s: 'eine Stunde lang alle Busse etwa 8 % schneller', eur: 320, cd: 60 },
  { k: 'werk', ic: '🔧', t: 'Werkstatt in Bereitschaft', s: 'Rest der Schicht: Reparaturen klappen öfter, Wagen kommen schneller zurück', eur: 380, max: 1 },
  { k: 'streu', ic: '🧂', t: 'Streudienst vorsorglich', s: 'nur bei Schnee und Eis: eine Stunde lang kaum Glätte', eur: 340, cd: 60, need: () => S.weather === 'schnee' || S.weather === 'eis' },
  { k: 'lob', ic: '📻', t: 'Lob an alle Fahrer über Funk', s: 'kostet nichts · Personal +2 · alle 90 min', eur: 0, cd: 90 },
];
function shopState(it) {
  const b = S.buy[it.k] || { n: 0, at: -1e9 };
  if (it.need && !it.need()) return 'passt gerade nicht';
  if (it.max && b.n >= it.max) return 'schon ' + (it.max > 1 ? it.max + '× ' : '') + 'genutzt';
  if (it.cd && S.t - b.at < it.cd) return 'wieder in ' + Math.ceil(it.cd - (S.t - b.at)) + ' min';
  if (it.k === 'prio' && S.t < S.prioUntil) return 'läuft noch';
  if (it.eur > 0 && S.budget < it.eur) return 'zu wenig Geld';
  return '';
}
function shopBuy(it) {
  const why = shopState(it); if (why) { SND.bad(); toast(it.ic + ' ' + why, 'bad'); return false; }
  const b = S.buy[it.k] = S.buy[it.k] || { n: 0, at: -1e9 }; b.n++; b.at = S.t;
  if (it.eur) SIM.pay(it.eur, it.t);
  switch (it.k) {
    case 'bus': S.reserve++; INC.funk('Disposition', 'Fremdbus ist angemietet und steht im Betriebshof bereit.'); break;
    case 'spr': S.springer++; SIM.pers(-2); INC.funk('Disposition', 'Ein Kollege kommt aus dem Frei – danke ihm später!'); break;
    case 'cafe': SIM.pers(6, 'Kaffee'); INC.funk('Leitstelle', 'Kaffee und Brötchen stehen in den Pausenräumen. Lasst es euch schmecken!'); break;
    case 'info': SIM.zuf(5, 'Gut informiert'); INC.funk('Kundencenter', 'Störungsinfos laufen auf allen Anzeigern und in der App.'); break;
    case 'taxi': { const k = Object.keys(S.served).sort((a, c) => (S.wait[c] || 0) - (S.wait[a] || 0))[0]; S.wait[k] = (S.wait[k] || 0) * 0.4; SIM.zuf(2, 'Taxis'); INC.funk('Taxizentrale', 'Wir schicken sechs Wagen zur Haltestelle ' + INC.stopName(k) + '.'); break; }
    case 'prio': S.prioUntil = S.t + 60; INC.funk('Verkehrsrechner', 'Busvorrang an allen Ampeln ist für eine Stunde aktiv.'); break;
    case 'werk': S.werkstatt = true; INC.funk('Werkstatt', 'Zwei Mechaniker und ein Werkstattwagen stehen ab sofort bereit.'); break;
    case 'streu': S.slow = Math.min(S.slow, 1.04); S.slowUntil = S.t + 60; INC.funk('Winterdienst', 'Streufahrzeuge sind auf allen Buslinien unterwegs.'); break;
    case 'lob': SIM.pers(2, 'Lob'); INC.funk('Leitstelle', 'An alle Wagen: Danke für euren Einsatz heute, ihr macht das großartig!'); break;
  }
  if (it.eur) SND.cash(); else SND.good();
  return true;
}
function shopMenu(sel) {
  if (!S || UI.mode !== 'game') return;
  const items = SHOP.map(it => { const why = shopState(it); return { t: it.t + (it.eur ? ' · ' + eur(it.eur) : ' · gratis'), s: it.s + (why ? ' · <i>' + why + '</i>' : ''), ic: it.ic, off: !!why, offFn: () => toast(it.ic + ' ' + why, 'bad'), fn: () => { if (shopBuy(it)) shopMenu(UI.menu ? UI.menu.sel : 0); } }; });
  items.push({ t: 'Zurück zur Leitstelle', ic: '←', fn: closeMenu });
  const m = { title: '💶 Budget einsetzen', sub: 'Verfügbar: <b>' + eur(S.budget) + '</b> · Reserve ' + S.reserve + ' 🚌 · Springer ' + S.springer + ' 👤 · Übriges Geld bringt am Ende Punkte.', items, wide: true, sel: sel || 0 };
  menu(m);
}

// ---------------------------------------------------------------- Bestenliste (gleicher Server wie midnox Netz)
const LB = {
  url: META.get('lst_lb_url', 'https://midnox.de/midnoxtv/netz/index.php'),
  hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; },
  day(id) { return 'c-ls' + id.replace(/[^a-z]/g, ''); },
  name(ask) { let n = META.get('lst_name', ''); if (!n || ask) { try { n = (prompt('Dein Name für die Bestenliste:', n || '') || n || '').trim().slice(0, 16); } catch (e) {} if (!n) n = 'Verkehrsmeister'; META.set('lst_name', n); } return n; },
  async top(id) { try { const r = await fetch(LB.url + '?day=' + LB.day(id) + '&t=' + Date.now()); if (!r.ok) throw 0; return await r.json(); } catch (e) { return null; } },
  async submit(id, score) { const o = { day: LB.day(id), name: LB.name(), score, map: 'leitstelle', rule: '' }; o.sig = LB.hash(unescape(encodeURIComponent(o.day + '|' + o.name + '|' + o.score + '|' + o.map + '|midnox-netz-2026'))).toString(16); try { const r = await fetch(LB.url, { method: 'POST', headers: { 'Content-Type': 'text/plain' }, body: JSON.stringify(o) }); if (!r.ok) throw 0; return await r.json(); } catch (e) { return null; } },
  html(list, n) { const me = META.get('lst_name', ''); if (!list) return '<div class="lb off">Online-Bestenliste gerade nicht erreichbar</div>'; if (!list.length) return '<div class="lb off">Noch keine Einträge – sei der Erste!</div>'; return '<ol class="lb">' + list.slice(0, n || 10).map((e, i) => '<li' + (e.name === me ? ' class="me"' : '') + '><span>' + (i + 1) + '.</span><b>' + esc(e.name) + '</b><em>' + e.score.toLocaleString('de-DE') + '</em></li>').join('') + '</ol>'; },
};

// ---------------------------------------------------------------- Anzeige im Spiel
UI.ticker = (who, txt) => {
  const e = $('#ticker .msg'); e.innerHTML = '<b>' + esc(who) + '</b> ' + esc(txt); e.classList.remove('in'); void e.offsetWidth; e.classList.add('in');
  $('#ticker').classList.add('live'); clearTimeout(UI.tickT); UI.tickT = setTimeout(() => $('#ticker').classList.remove('live'), 3500);
};
UI.kpiFlash = (k, d, why) => {
  const e = $('#k-' + k); if (!e) return; const f = document.createElement('i'); f.className = 'flash ' + (d > 0 ? 'up' : 'dn');
  f.textContent = (d > 0 ? '+' : '−') + (k === 'eur' ? Math.abs(Math.round(d)) + ' €' : Math.abs(Math.round(d))) + ' ' + why; e.appendChild(f); setTimeout(() => f.remove(), 2200);
};
UI.items = () => !S ? [] : S.role === 'info' ? S.tasks : S.role === 'both' ? S.inc.concat(S.tasks) : S.inc;
UI.update = () => {
  if (!S) return;
  const H = UI.hud, k = S.kpi;
  const set = (id, v) => { if (H[id] !== v) { H[id] = v; const e = document.getElementById(id); if (e) e.innerHTML = v; } };
  set('clock', hhmm()); set('shiftn', esc(S.shift.n)); set('wx', { klar: '☀️ klar', schnee: '❄️ Schnee', eis: '🧊 Glatteis', regen: '🌧 Regen' }[S.weather] + (S.t < S.slowUntil ? ' · langsam' : ''));
  const ring = (id, v, col) => { const e = document.getElementById(id); if (!e) return; const r = Math.round(v); if (H[id] === r) return; H[id] = r; e.querySelector('b').textContent = r + '%'; e.querySelector('.fg').style.strokeDashoffset = (113 - 113 * Math.max(0, Math.min(1, v / 100))).toFixed(1); e.classList.toggle('low', v < 50); };
  ring('k-punct', k.punct * 100); ring('k-zuf', k.zuf); ring('k-pers', k.pers); ring('k-info', S.info);
  set('budget', eur(S.budget)); $('#k-eur').classList.toggle('low', S.budget < 300);
  set('nres', String(S.reserve)); set('nspr', String(S.springer)); set('nad', S.ad.filter(u => u.ph === 'idle' || u.ph === 'back').length + '/' + S.ad.length);
  set('speedv', ['❚❚', '1×', '2×', '3×'][UI.speed]);
  if (S.shift.endless) set('endinfo', 'offen'); else { const left = Math.max(0, S.end - S.t); set('endinfo', 'Dienstende ' + hhmm(S.end) + ' · noch ' + Math.floor(left / 60) + ':' + String(Math.floor(left % 60)).padStart(2, '0') + ' h'); }
  // Meldungen
  const IT = UI.items();
  const ids = IT.map(i => i.id + (i === UI.selInc ? '*' : '')).join(',') + '|' + UI.focus;
  if (H.list !== ids) {
    H.list = ids; const L = $('#list');
    L.innerHTML = IT.length ? IT.map((i, n) => '<div class="card u' + i.urg + (i.info ? ' inf' : '') + (UI.focus === 'list' && UI.sel === n ? ' sel' : '') + '" data-i="' + n + '"><span class="ic">' + i.ic + '</span><div><b>' + esc(i.title) + '</b><small>' + esc(i.sub) + '</small><i><em data-id="' + i.id + '"></em></i></div><span class="due" data-due="' + i.id + '"></span></div>').join('')
      : S.role === 'info' ? '<div class="calm">✓ Alles veröffentlicht<small>Behalte Karte, Lagebild und Funk im Blick – die nächste Frage kommt bestimmt.</small></div>' : '<div class="calm">✓ Keine offenen Meldungen<small>Behalte die Verspätungen auf der Karte im Blick.</small></div>';
    $('#incn').textContent = IT.length; $('#side h3').firstChild.textContent = S.role === 'info' ? 'Infoaufgaben ' : S.role === 'both' ? 'Meldungen & Infos ' : 'Meldungen ';
  }
  for (const i of IT) { const e = document.querySelector('em[data-id="' + i.id + '"]'); if (e) { const f = Math.max(0, (i.deadline - S.t) / (i.deadline - i.created)); e.style.width = (f * 100).toFixed(1) + '%'; e.className = f < 0.3 ? 'hot' : ''; } const d = document.querySelector('[data-due="' + i.id + '"]'); if (d) d.textContent = Math.max(0, Math.ceil(i.deadline - S.t)) + "'"; }
  const selCard = document.querySelector('#list .card.sel'); UI.cardY = selCard && UI.selInc ? (selCard.getBoundingClientRect().top + selCard.offsetHeight / 2 - $('#stage').getBoundingClientRect().top) / $('#stage').offsetHeight * VH : 0;
  // Lagebild: je Linie Busse und mittlere Verspätung, dazu Wartende
  const lg0 = S.active.map(id => { const bs = S.buses.filter(b => b.L === +id && b.st !== 'in' && b.st !== 'out'); const av = bs.length ? bs.reduce((a, b) => a + Math.max(0, b.late), 0) / bs.length : 0; const df = bs.filter(b => b.st === 'defect').length; return '<div class="ln"><span class="lb" style="background:' + LINES[id].c + '">' + id + '</span><i><em style="width:' + Math.min(100, av / 10 * 100).toFixed(0) + '%;background:' + (av > 5 ? '#f43f5e' : av > 2.5 ? '#f59e0b' : '#22c55e') + '"></em></i><b>' + (av < 0.5 ? 'pünktlich' : '+' + av.toFixed(1) + ' min') + '</b><small>' + bs.length + ' 🚌' + (df ? ' · ' + df + ' ⚠️' : '') + '</small></div>'; }).join('');
  const waiting = Math.round(Object.values(S.wait).reduce((a, b) => a + b, 0)), hot = Object.keys(S.served).filter(k => S.wait[k] > 40).map(k => ST[k].n);
  const lgh = lg0 + '<div class="wt">👥 <b>' + waiting + '</b> warten an Haltestellen' + (hot.length ? ' · voll: ' + esc(hot.slice(0, 2).join(', ')) : '') + '</div>';
  if (H.lage !== lgh) { H.lage = lgh; $('#lage').innerHTML = lgh; }
  // Funk-Protokoll
  const feed = S.role === 'info';
  const lg = feed ? (S.feed.length ? S.feed.slice(0, 3).map(f => '<li class="fd ' + f.q + '"><span>' + hhmm(f.t) + '</span>' + esc(f.txt) + ' <em>' + (f.likes ? '👍 ' + f.likes + ' ' : '') + (f.angry ? '😡 ' + f.angry : '') + '</em></li>').join('') : '<li>Noch nichts veröffentlicht.</li>') : S.log.slice(0, 5).map(l => '<li><span>' + hhmm(l.t) + '</span><b>' + esc(l.who) + '</b> ' + esc(l.txt) + '</li>').join('');
  if (H.logh !== feed) { H.logh = feed; document.querySelectorAll('#side h3')[2].textContent = feed ? 'Veröffentlicht' : 'Funk'; }
  if (H.log !== lg) { H.log = lg; $('#log').innerHTML = lg; }
  // Bus-Info
  const bi = $('#businfo');
  if (UI.focus === 'map' && UI.selBus && S.buses.includes(UI.selBus)) {
    const b = UI.selBus, L = LINES[b.L], to = ST[b.dir > 0 ? L.st[L.st.length - 1] : L.st[0]].n;
    const stat = { run: 'fährt', dwell: 'hält', lay: 'Wendezeit', hold: 'wartet', block: 'steht vor Sperrung', defect: 'DEFEKT', out: 'fährt aus dem Betriebshof', in: 'rückt ein' }[b.st] || b.st;
    const h = '<div class="bh"><span class="lb" style="background:' + L.c + '">' + b.L + '</span><b>Wagen ' + b.no + '</b><em>→ ' + esc(to) + '</em></div><div class="bl"><span>Verspätung</span><b style="color:' + R.busCol(b) + '">' + (b.late > 0.5 ? '+' + Math.round(b.late) + ' min' : 'pünktlich') + '</b></div><div class="bl"><span>Fahrgäste</span><b>' + b.load + ' / ' + b.cap + '</b></div><div class="bl"><span>Status</span><b>' + stat + '</b></div><div class="bl"><span>Fahrer</span><b>' + esc(b.drv) + '</b></div><small>OK: Befehle · ◀▶▲▼ anderer Bus · ZURÜCK: Meldungen</small>';
    if (H.bi !== h) { H.bi = h; bi.innerHTML = h; }
    const px = (MAPR.x + b.x) / VW * 100, py = (MAPR.y + b.y) / VH * 100;
    bi.style.left = (px > 50 ? px - 22 : px + 2.2) + '%'; bi.style.top = Math.min(70, Math.max(12, py - 8)) + '%'; bi.className = 'on';
  } else if (bi.className) { bi.className = ''; H.bi = null; }
  // Hinweiszeile
  const hint = !UI.dlg && !IT.length && S.role === 'info' ? '◀ Karte: Busse und Störungen ansehen · ⏩ schneller · MENÜ' : UI.dlg ? '▲▼ auswählen · OK entscheiden · ZURÜCK schließen (Zeit läuft langsam weiter)' : UI.focus === 'map' ? '◀▶▲▼ Bus wählen · OK Befehle · ZURÜCK zu den Meldungen' : IT.length ? (S.role === 'info' ? '▲▼ Aufgabe wählen · OK bearbeiten · ◀ Karte prüfen · ⏯ Pause · ⏩ Tempo' : '▲▼ Meldung wählen · OK öffnen · ◀ Karte · ▶ Budget · ⏯ Pause · ⏩ Tempo') : '◀ Karte: Busse steuern · ▶ Budget einsetzen · ⏩ schneller · MENÜ';
  set('hint', hint);
  SND.busy = Math.min(1, IT.length * 0.25 + (1 - k.punct) * 1.5);
};

// ---------------------------------------------------------------- Dialog: Meldung bearbeiten
UI.openDlg = i => {
  UI.dlg = i; UI.dlgSel = Math.max(0, i.opts.findIndex(o => !o.hidden && (!o.need || o.need()))); SND.squelch(0.15);
  UI.paintDlg();
};
UI.paintDlg = () => {
  const i = UI.dlg; if (!i) return;
  const opts = i.opts.filter(o => !o.hidden);
  const qcol = { good: 'g', ok: 'o', bad: 'b' };
  $('#dlg').innerHTML = '<div class="dh u' + i.urg + '"><span class="ic">' + i.ic + '</span><div><b>' + esc(i.title) + '</b><small>' + esc(i.sub) + '</small></div><span class="cd" id="dcd"></span></div>' +
    (i.info ? (i.social ? '<div class="funk soc"><div class="av">' + esc(i.src.slice(1, 2).toUpperCase()) + '</div><p>' + esc(i.funk.slice(i.funk.indexOf(':') + 1).trim()) + '</p><small>' + esc(i.src) + ' · ' + hhmm(i.created) + ' · Social Media</small></div>' : '<div class="funk lage"><div class="av">ℹ</div><p>' + esc(i.funk) + '</p><small>' + esc(i.src || 'Lage') + ' · ' + hhmm(i.created) + '</small></div>') :
    '<div class="funk"><div class="wave">' + '<i></i>'.repeat(14) + '</div><p>„' + esc(i.funk.slice(i.funk.indexOf(':') + 1).trim()) + '“</p><small>' + esc(i.funk.split(':')[0]) + ' · ' + hhmm(i.created) + '</small></div>') +
    (i.tip && (S.tut || UI.tips) ? '<div class="tip">💡 ' + esc(i.tip) + '</div>' : '') +
    '<div class="opts">' + opts.map((o, n) => { const ok = !o.need || o.need(); return '<div class="opt' + (n === UI.dlgSel ? ' sel' : '') + (ok ? '' : ' off') + ' ' + (S.tut ? qcol[o.q] || '' : '') + '" data-o="' + n + '"><b>' + esc(o.t) + '</b>' + (o.post && o.post !== o.t ? '<q>' + esc(o.post) + '</q>' : '') + '<small>' + esc(o.info || '') + (ok ? '' : ' · nicht verfügbar') + '</small></div>'; }).join('') + '</div>';
  $('#dlg').className = 'on';
};
UI.closeDlg = () => { UI.dlg = null; $('#dlg').className = ''; UI.hud.list = null; };
UI.choose = n => {
  const i = UI.dlg, opts = i.opts.filter(o => !o.hidden), o = opts[n]; if (!o) return;
  if (o.need && !o.need()) { SND.bad(); toast(S.reserve <= 0 && /Reserve/.test(o.info) ? 'Keine Reservebusse mehr im Betriebshof' : S.springer <= 0 && /Springer/.test(o.info) ? 'Kein Springer mehr verfügbar' : 'Gerade nicht möglich', 'bad'); return; }
  UI.closeDlg(); if (i.info) INFO.choose(i, o); else INC.choose(i, o); UI.selInc = null; UI.sel = Math.min(UI.sel, Math.max(0, UI.items().length - 1));
};

// ---------------------------------------------------------------- Menüs (Titel, Pause, Bericht)
function menu(m) {
  m.items = m.items.filter(Boolean); UI.menu = m; m.sel = m.sel || 0;
  const items = m.items.map((it, n) => '<div class="mi' + (n === m.sel ? ' sel' : '') + (it.off ? ' off' : '') + '" data-n="' + n + '"><span class="ic">' + (it.ic || '') + '</span><div><b>' + it.t + '</b>' + (it.s ? '<small>' + it.s + '</small>' : '') + '</div></div>').join('');
  $('#menu').innerHTML = '<div class="box' + (m.wide ? ' wide' : '') + '"><h2>' + m.title + '</h2>' + (m.sub ? '<p class="sub">' + m.sub + '</p>' : '') + (m.html || '') + '<div class="items">' + items + '</div></div>';
  $('#menu').className = 'on';
}
function closeMenu() { UI.menu = null; $('#menu').className = ''; $('#menu').innerHTML = ''; }
function menuKey(k) {
  const m = UI.menu; const n = m.items.length;
  if (k === 'up' || k === 'left') { m.sel = (m.sel - 1 + n) % n; SND.click(); }
  else if (k === 'down' || k === 'right') { m.sel = (m.sel + 1) % n; SND.click(); }
  else if (k === 'ok') { const it = m.items[m.sel]; if (it.off) { SND.bad(); if (it.offFn) it.offFn(); return; } SND.click(); it.fn(); return; }
  else if (k === 'back' || k === 'menu') { if (m.back === false) return; if (typeof m.back === 'function') m.back(); else closeMenu(); return; }
  document.querySelectorAll('#menu .mi').forEach((e, i) => e.classList.toggle('sel', i === m.sel));
  const s = document.querySelector('#menu .mi.sel'); if (s && s.scrollIntoView) s.scrollIntoView({ block: 'nearest' });
}
function pauseMenu() {
  const back = () => { closeMenu(); };
  menu({ title: '⏸ Pause', sub: S.shift.n + ' · ' + hhmm() + ' Uhr', items: [
    { t: 'Weiter', ic: '▶', fn: back },
    { t: 'Budget einsetzen', s: eur(S.budget) + ' verfügbar', ic: '💶', fn: () => shopMenu() },
    { t: 'Tempo: ' + ['Pause', 'normal', 'schnell', 'sehr schnell'][UI.speed], ic: '⏩', fn: () => { UI.speed = UI.speed % 3 + 1; pauseMenu(); } },
    { t: 'Funk vorlesen: ' + (UI.tts ? 'an' : 'aus'), ic: '🗣', fn: () => { UI.tts = !UI.tts; META.set('lst_tts', UI.tts); pauseMenu(); } },
    { t: 'Tipps in Meldungen: ' + (UI.tips ? 'an' : 'aus'), ic: '💡', fn: () => { UI.tips = !UI.tips; META.set('lst_tips', UI.tips); pauseMenu(); } },
    { t: 'Musik: ' + (SND.musicOn ? 'an' : 'aus'), ic: '🎵', fn: () => { SND.setMusic(!SND.musicOn); pauseMenu(); } },
    { t: 'Töne: ' + (SND.on ? 'an' : 'aus'), ic: '🔊', fn: () => { SND.setOn(!SND.on); pauseMenu(); } },
    { t: 'So funktioniert’s', ic: '❓', fn: () => help(pauseMenu) },
    S.role !== 'vm' && { t: 'So geht die Fahrgastinfo', ic: '📱', fn: () => infoHelp(pauseMenu) },
    { t: 'Schicht beenden', s: 'mit Schichtbericht', ic: '⏹', fn: () => { closeMenu(); S.over = true; endShift('abbruch'); } },
    { t: 'Zum Titelbild', ic: '⌂', fn: toTitle },
  ], back });
}
function infoHelp(back) {
  menu({ title: '📱 Informationsdisponent', sub: 'Heute sitzt du am Platz für die Fahrgastinformation. Ein Kollege entscheidet die Störungen – du sorgst dafür, dass alle Bescheid wissen.', wide: true, html: '<ul class="help">' +
    '<li>Rechts laufen deine <b>Infoaufgaben</b> ein: Sperrungen und Umleitungen, Verspätungen, Ausfälle, Wetter, Andrang – und Beschwerden, Fragen und Lob aus Social Media.</li>' +
    '<li>Zu jeder Aufgabe gibt es mehrere <b>fertige Beiträge</b> für Homepage, App und Social Media. <b>Nur einer stimmt genau</b> – die anderen nennen die falsche Linie, den falschen Grund oder die falsche Minutenzahl.</li>' +
    '<li><b>Prüfe vorher:</b> Auf der Karte siehst du Sperrungen (rot gestrichelt: Busse stehen, gelb: Umleitung). Im <b>Lagebild</b> steht die Verspätung jeder Linie. Das <b>Funkprotokoll</b> unten im Laufband und in der Karte verrät die Gründe.</li>' +
    '<li>Bei Beschwerden: Gibt es auf der Linie wirklich ein Problem, erkläre es. Läuft alles nach Plan, erfinde keine Störung.</li>' +
    '<li>Richtige Infos heben die <b>Fahrgastinfo</b> (rosa Ring) und die Zufriedenheit. Falsche oder fehlende Infos kosten beides. Ist eine Störung vorbei, gib Entwarnung!</li></ul>',
    items: [{ t: 'Los geht’s', ic: '▶', fn: () => (back ? back() : closeMenu()) }], back: () => (back ? back() : closeMenu()) });
}
function help(back) {
  menu({ title: '❓ So funktioniert die Leitstelle', wide: true, html: '<ul class="help">' +
    '<li><b>Ziel:</b> Halte den Betrieb bis Dienstende am Laufen – pünktlich, mit zufriedenen Fahrgästen, einem motivierten Team und ohne das Budget zu sprengen.</li>' +
    '<li><b>Karte:</b> Jeder Bus hat einen farbigen Schein: <span style="color:#22c55e">grün</span> pünktlich, <span style="color:#fde047">gelb</span> leicht, <span style="color:#f59e0b">orange</span> deutlich, <span style="color:#f43f5e">rot</span> stark verspätet. Die Balken an den Haltestellen zeigen, wie viele Leute warten.</li>' +
    '<li><b>Meldungen:</b> Defekte, fehlende Ablösungen, Sperrungen, verspätete Züge, Andrang, Notfälle. Jede Meldung hat eine Frist – entscheidest du nicht, passiert das Schlechteste.</li>' +
    '<li><b>Mittel:</b> 🚌 Reservebusse im Betriebshof (für Ersatz und Verstärker), 👤 Springer (Fahrer in Bereitschaft), 🚗 Verkehrsmeister im Außendienst (kleine Reparaturen direkt an der Haltestelle: Türen, Drucker, Anzeigen, Entwerter), 💶 Budget. Verstärker kommen nach ihrer Zeit zurück.</li>' +
    '<li><b>Budget:</b> Mit ▶ (oder im Menü) kaufst du Fremdbusse, holst Fahrer aus dem Frei, spendierst Kaffee, schickst Taxis zu vollen Haltestellen, schaltest Ampelvorrang oder holst die Werkstatt in Bereitschaft. Der Prüfdienst bringt Geld rein. Übriges Geld zählt als Punkte.</li>' +
    '<li><b>Rollen:</b> Auf dem Startbildschirm wählst du <b>Verkehrsmeister</b> (Betrieb steuern), <b>Informationsdisponent</b> (Homepage, App und Social Media aktuell halten – ein Kollege steuert) oder <b>Beides</b>. Jede Rolle hat eigene Sterne und eine eigene Bestenliste.</li>' +
    '<li><b>Geld:</b> Jede Schicht startet mit einem Budget von der Verwaltung – du musst haushalten. Einnahmen kommen aus dem Fahrgeld (jeder Fahrgast bringt etwas), aus Kontrollen, Sonderfahrten und Werbepartnern.</li>' +
    '<li><b>Städte:</b> Mit Sternen schaltest du Hannover, Hamburg, München und Berlin frei – jede Stadt mit eigenem Netz, eigenen Schichten und eigener Musik.</li>' +
    '<li><b>Selbst eingreifen:</b> Mit ◀ auf die Karte, Bus wählen, OK. <b>Kurzwende</b> holt stark verspätete Busse zurück in den Takt (die letzten Halte fallen dafür aus).</li>' +
    '<li><b>Tempo:</b> ⏯ Pause, ⏩ schneller, ⏪ langsamer – oder im Menü.</li>' +
    '<li><b>Wertung:</b> Pünktlichkeit, Zufriedenheit, Personal, Restbudget und gute Entscheidungen ergeben die Punkte – und bis zu drei Sterne. Mit einem Stern schaltest du die nächste Schicht frei.</li></ul>',
    items: [{ t: 'Verstanden', ic: '✓', fn: () => (back ? back() : closeMenu()) }], back: () => (back ? back() : closeMenu()) });
}

// ---------------------------------------------------------------- Titelbild
function paintTitle() {
  const tot = allStars();
  const tabs = CITIES.map((c, n) => { const op = cityOpen(n), st = c.SHIFTS.reduce((a, x) => a + stars(x.id), 0); return '<div class="ct' + (n === CITYI ? ' on' : '') + (UI.tRow === 0 && n === CITYI ? ' sel' : '') + (op ? '' : ' lock') + '" data-c="' + n + '"><span>' + c.ic + '</span><div><b>' + (op ? '' : '🔒 ') + esc(c.n) + '</b><small>' + (op ? c.diff + ' · ' + st + '/' + c.SHIFTS.length * 3 + ' ★' : 'ab ' + c.need + ' ★ (du: ' + tot + ')') + '</small></div></div>'; }).join('');
  const cityLock = !cityOpen(CITYI);
  const cards = SHIFTS.map((s, i) => {
    const ok = unlocked(i), st = stars(s.id), bs = best(s.id);
    const ss = starsFor(s); void ss;
    return '<div class="sh' + (UI.tRow === 1 && i === UI.tSel ? ' sel' : '') + (ok ? '' : ' lock') + '" data-s="' + i + '"><div class="si">' + s.ic + '</div><b>' + (ok ? '' : '🔒 ') + esc(s.n) + '</b>' +
      '<div class="tm">' + (s.endless ? 'ab ' + hhmm(s.from * 60) + ' · offenes Ende' : hhmm(s.from * 60) + ' – ' + hhmm(s.to * 60) + ' Uhr') + '</div>' +
      '<div class="lns">' + s.lines.map(l => '<span style="background:' + LINES[l].c + '">' + l + '</span>').join('') + '</div>' +
      '<p>' + esc(s.sub) + '</p><div class="st">' + [1, 2, 3].map(n => '<i class="' + (n <= st ? 'on' : '') + '">★</i>').join('') + (bs ? '<em>Rekord ' + bs.toLocaleString('de-DE') + '</em>' : '') + '</div>' +
      (ok ? '' : '<div class="lk">' + (cityLock ? esc(CITY.n) + ' braucht ' + CITY.need + ' Sterne' : 'Erst „' + esc(SHIFTS[i - 1].n) + '“ mit einem Stern schaffen') + '</div>') + '</div>';
  }).join('');
  const btns = [['start', '▶ Schicht starten'], ['role', ROLES[UI.role].ic + ' Rolle: ' + ROLES[UI.role].n], ['help', '❓ So geht’s'], ['lb', '🏅 Bestenliste'], ['opt', '⚙ Optionen'], ['quit', 'Beenden']];
  $('#title').innerHTML = '<div class="tl"><b>midnox</b> <span>Leitstelle</span></div><p class="claim">' + esc(CITY.sub) + ' · <b class="rl">' + ROLES[UI.role].ic + ' ' + ROLES[UI.role].n + '</b></p>' +
    '<div class="cities">' + tabs + '</div>' +
    '<div class="shifts" id="shifts">' + cards + '</div><div class="tb">' + btns.map((b, n) => '<span class="btn' + (UI.tRow === 2 && n === UI.tBtn ? ' sel' : '') + '" data-b="' + b[0] + '">' + b[1] + '</span>').join('') + '</div><div class="foot">▲ Stadt wählen · ◀▶ Schicht wählen · OK starten · ▼ weitere Optionen · midnox.de</div>';
  $('#title').className = 'on';
  const sel = document.querySelector('#shifts .sh.sel') || document.querySelectorAll('#shifts .sh')[UI.tSel]; if (sel) { const box = $('#shifts'); box.scrollLeft = sel.offsetLeft - box.offsetWidth / 2 + sel.offsetWidth / 2; }
}
function setCity(n) {
  n = (n + CITIES.length) % CITIES.length; if (n === CITYI) return;
  UI.city = n; META.set('lst_city', n); UI.tSel = 0; useCity(n); SND.setStyle(CITY.music); toTitle();
}
function titleAct(b) {
  if (b === 'start') { if (!unlocked(UI.tSel)) { SND.bad(); toast(cityOpen(CITYI) ? '🔒 Erst die Schicht davor mit mindestens einem Stern schaffen – oder unter Optionen alle freischalten' : '🔒 ' + esc(CITY.n) + ' braucht insgesamt ' + CITY.need + ' Sterne – du hast ' + allStars() + '. Oder unter Optionen alles freischalten.', 'bad'); return; } SND.good(); startShift(UI.tSel); return; }
  if (b === 'role') { const r = Object.keys(ROLES); UI.role = r[(r.indexOf(UI.role) + 1) % r.length]; META.set('lst_role', UI.role); SND.click(); toast(ROLES[UI.role].ic + ' ' + ROLES[UI.role].n + (UI.role === 'info' ? ': Du hältst Homepage, App und Social Media aktuell – ein Kollege entscheidet die Meldungen.' : UI.role === 'both' ? ': Leitstelle und Fahrgastinfo gleichzeitig – für Profis.' : ': Du steuerst den Betrieb.')); paintTitle(); return; }
  if (b === 'help') { help(() => { closeMenu(); paintTitle(); }); return; }
  if (b === 'lb') { lbMenu(UI.tSel); return; }
  if (b === 'opt') { optMenu(); return; }
  if (b === 'quit') { SND.mute(); try { Android.exit(); } catch (e) { window.close(); } }
}
function lbMenu(i) {
  const s = SHIFTS[i], n = SHIFTS.length;
  menu({ title: '🏅 ' + esc(CITY.n) + ' · ' + s.n + ' <small class="rl">' + ROLES[UI.role].ic + ' ' + ROLES[UI.role].n + '</small>', sub: 'Die besten Verkehrsmeister dieser Schicht. Dein Rekord: ' + best(s.id).toLocaleString('de-DE'), html: '<div id="lbr"><div class="lb off">Wird geladen …</div></div>',
    items: [{ t: 'Nächste Schicht', ic: '▶', fn: () => lbMenu((i + 1) % n) }, { t: 'Vorherige Schicht', ic: '◀', fn: () => lbMenu((i - 1 + n) % n) }, { t: 'Name ändern: ' + esc(META.get('lst_name', '') || '–'), ic: '✎', fn: () => { LB.name(true); lbMenu(i); } }, { t: 'Zurück', ic: '←', fn: () => { closeMenu(); paintTitle(); } }],
    back: () => { closeMenu(); paintTitle(); } });
  LB.top(s.id + ROLES[UI.role].lb).then(l => { const e = $('#lbr'); if (e) e.innerHTML = LB.html(l, 15); });
}
function optMenu() {
  const back = () => { closeMenu(); paintTitle(); };
  menu({ title: '⚙ Optionen', items: [
    { t: 'Funk vorlesen: ' + (UI.tts ? 'an' : 'aus'), s: 'Meldungen werden per Sprachausgabe vorgelesen', ic: '🗣', fn: () => { UI.tts = !UI.tts; META.set('lst_tts', UI.tts); optMenu(); } },
    { t: 'Tipps in Meldungen: ' + (UI.tips ? 'an' : 'aus'), ic: '💡', fn: () => { UI.tips = !UI.tips; META.set('lst_tips', UI.tips); optMenu(); } },
    { t: 'Musik: ' + (SND.musicOn ? 'an' : 'aus'), ic: '🎵', fn: () => { SND.setMusic(!SND.musicOn); optMenu(); } },
    { t: 'Töne: ' + (SND.on ? 'an' : 'aus'), ic: '🔊', fn: () => { SND.setOn(!SND.on); optMenu(); } },
    { t: 'Alle Städte und Schichten: ' + (META.get('lst_all', false) ? 'offen' : 'nach und nach'), ic: '🔓', fn: () => { META.set('lst_all', !META.get('lst_all', false)); optMenu(); } },
    { t: 'Zurück', ic: '←', fn: back },
  ], back });
}

// ---------------------------------------------------------------- Tasten
const TV = {
  key(k) {
    SND.init();
    if (UI.menu) { menuKey(k); return; }
    if (UI.mode === 'title') {
      if (UI.tRow === 0) {
        if (k === 'left') { setCity(CITYI - 1); SND.click(); return; }
        else if (k === 'right') { setCity(CITYI + 1); SND.click(); return; }
        else if (k === 'down' || k === 'ok') { UI.tRow = 1; SND.click(); }
        else if (k === 'back') { titleAct('quit'); return; }
      } else if (UI.tRow === 1) {
        if (k === 'left') { UI.tSel = Math.max(0, UI.tSel - 1); SND.click(); }
        else if (k === 'right') { UI.tSel = Math.min(SHIFTS.length - 1, UI.tSel + 1); SND.click(); }
        else if (k === 'up') { UI.tRow = 0; SND.click(); }
        else if (k === 'down') { UI.tRow = 2; UI.tBtn = 0; SND.click(); }
        else if (k === 'ok') { titleAct('start'); return; }
        else if (k === 'back') { titleAct('quit'); return; }
      } else {
        if (k === 'left') UI.tBtn = Math.max(0, UI.tBtn - 1); else if (k === 'right') UI.tBtn = Math.min(5, UI.tBtn + 1);
        else if (k === 'up' || k === 'back') UI.tRow = 1;
        else if (k === 'ok') { titleAct(['start', 'role', 'help', 'lb', 'opt', 'quit'][UI.tBtn]); return; }
        SND.click();
      }
      paintTitle(); return;
    }
    if (UI.mode !== 'game') return;
    if (k === 'playpause') { UI.speed = UI.speed ? 0 : 1; toast(UI.speed ? '▶ weiter' : '⏸ Pause'); return; }
    if (k === 'ff') { UI.speed = Math.min(3, UI.speed + 1); toast('Tempo ' + ['Pause', '1×', '2×', '3×'][UI.speed]); return; }
    if (k === 'rew') { UI.speed = Math.max(0, UI.speed - 1); toast('Tempo ' + ['Pause', '1×', '2×', '3×'][UI.speed]); return; }
    if (k === 'menu') { pauseMenu(); return; }
    if (UI.dlg) {
      const opts = UI.dlg.opts.filter(o => !o.hidden), n = opts.length;
      if (k === 'up') UI.dlgSel = (UI.dlgSel - 1 + n) % n; else if (k === 'down') UI.dlgSel = (UI.dlgSel + 1) % n;
      else if (k === 'ok') { UI.choose(UI.dlgSel); return; } else if (k === 'back') { UI.closeDlg(); return; }
      SND.click(); UI.paintDlg(); return;
    }
    if (UI.focus === 'map') {
      if (k === 'back') { UI.focus = 'list'; UI.selBus = null; UI.hud.list = null; return; }
      if (k === 'ok' && UI.selBus) { busMenu(UI.selBus); return; }
      const dir = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[k]; if (!dir) return;
      const b0 = UI.selBus; let best = null, bd = 1e9;
      for (const b of S.buses) { if (b === b0 || b.st === 'in') continue; const dx = b.x - b0.x, dy = b.y - b0.y, along = dx * dir[0] + dy * dir[1]; if (along <= 4) continue; const side = Math.abs(dx * dir[1] - dy * dir[0]); const d = along + side * 2.2; if (d < bd) { bd = d; best = b; } }
      if (best) { UI.selBus = best; SND.click(); } else if (k === 'right') { UI.focus = 'list'; UI.selBus = null; UI.hud.list = null; }
      return;
    }
    // Meldungsliste
    const IT = UI.items(), n = IT.length;
    if (k === 'up') { if (n) { UI.sel = (UI.sel - 1 + n) % n; SND.click(); } }
    else if (k === 'down') { if (n) { UI.sel = (UI.sel + 1) % n; SND.click(); } }
    else if (k === 'ok') { if (n) { UI.openDlg(IT[Math.min(UI.sel, n - 1)]); } return; }
    else if (k === 'left') { UI.focus = 'map'; const p = UI.selInc ? INC.pos(UI.selInc) : { x: MW / 2, y: MH / 2 }; let best = null, bd = 1e9; for (const b of S.buses) { const d = Math.hypot(b.x - p.x, b.y - p.y) - (b.late > 3 ? 120 : 0); if (d < bd) { bd = d; best = b; } } UI.selBus = best; UI.selInc = null; UI.hud.list = null; SND.click(); return; }
    else if (k === 'right') { SND.click(); shopMenu(); return; }
    else if (k === 'back') { pauseMenu(); return; }
    UI.selInc = IT[Math.min(UI.sel, n - 1)] || null; UI.hud.list = null;
  },
};
function busMenu(b) {
  const acts = ACT.list(b);
  menu({ title: '<span class="lbx" style="background:' + LINES[b.L].c + '">' + b.L + '</span> Wagen ' + b.no, sub: esc(b.drv) + ' · ' + (b.late > 0.5 ? '+' + Math.round(b.late) + ' min' : 'pünktlich') + ' · ' + b.load + '/' + b.cap + ' Fahrgäste', items: acts.map(a => ({ t: a.t, s: a.info, ic: '›', fn: () => { closeMenu(); a.fn(); SND.squelch(0.15); } })).concat([{ t: 'Abbrechen', ic: '←', fn: closeMenu }]) });
}

// ---------------------------------------------------------------- Touch / Maus
function bindPointer() {
  document.addEventListener('click', e => {
    SND.init();
    const mi = e.target.closest('#menu .mi'); if (mi && UI.menu) { UI.menu.sel = +mi.dataset.n; menuKey('ok'); return; }
    if (UI.mode === 'title') { const ct = e.target.closest('.ct'); if (ct) { UI.tRow = 0; setCity(+ct.dataset.c); paintTitle(); return; } const sh = e.target.closest('.sh'); if (sh) { if (UI.tSel === +sh.dataset.s && UI.tRow === 1) titleAct('start'); else { UI.tSel = +sh.dataset.s; UI.tRow = 1; paintTitle(); } return; } const bt = e.target.closest('.btn'); if (bt) { titleAct(bt.dataset.b); return; } return; }
    if (UI.mode !== 'game') return;
    const op = e.target.closest('#dlg .opt'); if (op && UI.dlg) { UI.choose(+op.dataset.o); return; }
    if (e.target.closest('#dlg')) return;
    if (UI.dlg) { UI.closeDlg(); return; }
    const cd = e.target.closest('#list .card'); if (cd) { const IT = UI.items(); UI.focus = 'list'; UI.sel = +cd.dataset.i; UI.selInc = IT[UI.sel]; UI.openDlg(IT[UI.sel]); return; }
    const sp = e.target.closest('#speed'); if (sp) { UI.speed = (UI.speed + 1) % 4; return; }
    const pm = e.target.closest('#pausebtn'); if (pm) { pauseMenu(); return; }
    if (e.target.closest('#k-eur')) { shopMenu(); return; }
    if (e.target.id === 'cv') { const p = R.toMap(e.clientX, e.clientY); let best = null, bd = 40; for (const b of S.buses) { const d = Math.hypot(b.x - p.x, b.y - p.y); if (d < bd) { bd = d; best = b; } } if (best) { UI.focus = 'map'; UI.selBus = best; busMenu(best); } }
  });
}

// ---------------------------------------------------------------- Hauptschleife
function loop(ts) {
  const dt = Math.min(0.1, (ts - (UI.lastT || ts)) / 1000); UI.lastT = ts;
  if (S && !S.over && !UI.menu) {
    let mins = dt * (S.bot ? 1.2 : SPEEDS[UI.speed]) * (UI.dlg ? 0.25 : 1);
    while (mins > 0) { const d = Math.min(0.2, mins); SIM.step(d); INC.step(); INFO.step(); BOT.step(); mins -= d; }
  }
  if (UI.mode === 'title' && S && S.bot && (S.over || S.t > S.end - 5)) { startShift(1, { bot: true }); S.t += 60; }
  if (UI.mode === 'game') {
    if (UI.focus === 'list') { const IT = UI.items(); UI.selInc = IT[Math.min(UI.sel, IT.length - 1)] || null; }
    if (UI.selBus && !S.buses.includes(UI.selBus)) UI.selBus = null;
    if (UI.dlg) { const e = $('#dcd'); if (e) { const left = Math.max(0, UI.dlg.deadline - S.t); e.textContent = Math.ceil(left) + "'"; e.className = 'cd' + (left < 1 ? ' hot' : ''); } if (UI.dlg.bus && UI.dlg.opts.length) { /* aktualisiert Optionen bei Ressourcenwechsel */ } }
    UI.update();
  }
  R.frame(UI.mode === 'game' ? UI : null);
  requestAnimationFrame(loop);
}
window.APP_PAUSE = () => { SND.mute(); if (UI.mode === 'game' && !UI.menu) pauseMenu(); };
window.APP_RESUME = () => SND.unmute();
addEventListener('keydown', e => { const m = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', ' ': 'ok', Escape: 'back', Backspace: 'back', m: 'menu', p: 'playpause', f: 'ff', r: 'rew' }[e.key]; if (m) { e.preventDefault(); TV.key(m); } });

useCity(UI.city); SND.setStyle(CITY.music); R.init(); R.labelOff = CITY.LBL; bindPointer(); toTitle(); requestAnimationFrame(loop);
