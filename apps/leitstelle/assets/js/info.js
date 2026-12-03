// midnox Leitstelle – Informationsdisponent: Homepage, App und Social Media aktuell halten
'use strict';
const INFO = {
  on() { return S && (S.role === 'info' || S.role === 'both'); },
  shuffle(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(SIM.rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; },
  LN(id) { return 'Linie ' + id; },
  // ---------------------------------------------------------------- Wahrheit: was ist gerade wirklich los?
  delay(id) { const bs = S.buses.filter(b => b.L === +id && b.st !== 'in' && b.st !== 'out'); return bs.length ? bs.reduce((a, b) => a + Math.max(0, b.late), 0) / bs.length : 0; },
  blocksOf(id) { const st = LINES[id].st; return S.blocks.filter(x => S.t < x.until && st.some((s, i) => i && ((st[i - 1] === x.a && s === x.b) || (st[i - 1] === x.b && s === x.a)))); },
  linesOf(blk) { return S.active.filter(id => { const st = LINES[id].st; return st.some((s, i) => i && ((st[i - 1] === blk.a && s === blk.b) || (st[i - 1] === blk.b && s === blk.a))); }); },
  trouble(id) {
    if (S.buses.some(b => b.L === +id && b.st === 'defect')) return 'eine Fahrzeugstörung';
    const bl = INFO.blocksOf(id)[0]; if (bl) return (bl.mode === 'wait' ? 'eine Sperrung' : 'eine Umleitung') + ' wegen ' + (bl.why || 'einer Störung');
    const af = S.ausfallLog.filter(a => a.L === +id && S.t - a.t < 30).pop(); if (af) return 'Fahrtausfälle wegen ' + af.why;
    if (INFO.delay(id) > 4) return 'Verspätungen durch starken Verkehr';
    return null;
  },
  // ---------------------------------------------------------------- Aufgaben
  add(t) {
    if (!INFO.on()) return null;
    const i = Object.assign({ info: true, id: 'i' + (++S.iseq), created: S.t, urg: 1 }, t);
    i.deadline = S.t + (t.dl || 8) * (S.shift.tut ? 1.6 : 1);
    i.opts = t.opts.filter(Boolean);
    S.tasks.push(i); if (S.onTask) S.onTask(i);
    return i;
  },
  // eine Option, die einen Beitrag veröffentlicht; check() bewertet zum Zeitpunkt der Entscheidung
  post(txt, check, extra) { return Object.assign({ t: txt, info: '🌐 Homepage · 📱 App · 💬 Social Media', post: txt, check }, extra || {}); },
  apply(q, txt, why) {
    const I = S.istat;
    if (q === 'good') { I.good++; S.info = Math.min(100, S.info + 5); SIM.zuf(1.5, null); }
    else if (q === 'ok') { S.info = Math.min(100, S.info + 1); }
    else if (q === 'bad') { I.bad++; S.info = Math.max(0, S.info - 9); SIM.zuf(-3, why || 'Falsche Info'); }
    if (S.onInfoKpi) S.onInfoKpi(q, why);
  },
  publish(txt, q, ch) {
    S.istat.posts++;
    S.feed.unshift({ t: S.t, txt, q, ch: ch || '🌐📱', likes: 0, angry: 0, grow: q === 'good' ? 1 : q === 'bad' ? -1 : 0.3 });
    if (S.feed.length > 20) S.feed.pop();
  },
  choose(i, o) {
    if (!S.tasks.includes(i)) return;
    S.tasks.splice(S.tasks.indexOf(i), 1);
    const q = o.check ? o.check() : o.q || 'ok';
    let msg = o.run ? o.run(q) : '';
    if (o.post) { INFO.publish(o.post, q, o.ch); if (!msg) msg = q === 'good' ? 'Veröffentlicht – passt genau.' : q === 'bad' ? 'Veröffentlicht – aber das stimmt so nicht!' : 'Veröffentlicht – etwas ungenau.'; }
    INFO.apply(q, msg, o.why);
    if (S.onSolved) S.onSolved(i, { q }, msg);
  },
  expire(i) {
    S.tasks.splice(S.tasks.indexOf(i), 1);
    const o = i.opts.find(x => x.def);
    S.istat.missed++; S.info = Math.max(0, S.info - (i.soft ? 2 : 5)); if (!i.soft) SIM.zuf(-2, 'Keine Info für Fahrgäste');
    if (o && o.run) o.run('bad');
    if (S.onSolved) S.onSolved(i, { q: i.soft ? 'ok' : 'bad' }, i.soft ? 'Nicht beantwortet.' : 'Keine Info veröffentlicht – die Fahrgäste sind verärgert.', true);
  },

  // ---------------------------------------------------------------- Arten von Aufgaben
  sperrung(blks) {
    const blk = blks[0], ls = [...new Set(blks.flatMap(INFO.linesOf))]; if (!ls.length) return;
    let where, A = INC.stopName(blk.a), B = INC.stopName(blk.b), hub = null;
    if (blks.length > 1) { hub = [blk.a, blk.b].find(k => blks.every(x => x.a === k || x.b === k)) || blk.a; where = 'rund um die Haltestelle ' + INC.stopName(hub); }
    else where = 'zwischen ' + A + ' und ' + B;
    blk.where = where; blk.lines = ls;
    const dur = Math.max(5, Math.round((blk.until - S.t) / 5) * 5), why = blk.why || 'einer Störung';
    const other = S.active.filter(id => !ls.includes(id));
    const W = where.charAt(0).toUpperCase() + where.slice(1);
    const txt = (mode, lines) => mode === 'wait' ? '🚧 ' + lines.map(INFO.LN).join(', ') + ': ' + W + ' ist die Strecke wegen ' + why + ' gesperrt. Busse stehen, bitte mit Wartezeit rechnen (ca. ' + dur + ' Min).' : '↪️ ' + lines.map(INFO.LN).join(', ') + ': Umleitung ' + where + ' wegen ' + why + ', ca. ' + dur + ' Min. Ein paar Minuten Verspätung.';
    const live = () => blks.some(x => S.blocks.includes(x) && S.t < x.until), m0 = blk.mode, m1 = blk.mode === 'wait' ? 'detour' : 'wait';
    const opts = [
      INFO.post(txt(m0, ls), () => !live() ? 'ok' : blk.mode === m0 ? 'good' : 'bad', { why: 'Falsche Störungsart', after: () => { blk.posted = true; } }),
      INFO.post(txt(m1, ls), () => !live() ? 'ok' : blk.mode === m1 ? 'good' : 'bad', { why: 'Falsche Störungsart', after: () => { blk.posted = true; } }),
      other.length ? INFO.post(txt(m0, [SIM.pick(other)]), () => 'bad', { why: 'Falsche Linie gemeldet' }) : null,
      INFO.post('⚠️ Im gesamten Netz kann es gerade zu Verzögerungen kommen. Wir bitten um Verständnis.', () => 'ok'),
    ].filter(Boolean);
    INFO.shuffle(opts); opts.forEach(o => { const r = o.after; if (r) o.run = q => { if (q !== 'bad') r(); return ''; }; });
    opts.push({ t: 'Nicht veröffentlichen', hidden: true, def: true });
    const seg = hub ? null : GEO.lines[ls[0]].segs.find(g => (g.a === blk.a && g.b === blk.b) || (g.a === blk.b && g.b === blk.a));
    INFO.add({ kind: 'sperrung', blk, ic: '🚧', urg: 2, seg, stop: hub || (seg ? null : blk.a), title: 'Störung veröffentlichen', sub: (hub ? 'rund um ' + INC.stopName(hub) : A + ' – ' + B) + ' · ' + ls.map(INFO.LN).join(', '),
      src: 'Lage', funk: 'Im Netz: ' + W + ' ist etwas los. Schau auf die Karte (rot gestrichelt = Busse stehen, gelb = Umleitung) und ins Funkprotokoll – dann veröffentliche die richtige Meldung.', tip: 'Prüfe auf der Karte: Steht der Verkehr (rot) oder fahren die Busse um (gelb)? Und welche Linien fahren über diese Strecke?', dl: 8, opts });
  },
  entwarnung(blk) {
    const ls = blk.lines && blk.lines.length ? blk.lines : INFO.linesOf(blk); if (!ls.length) return;
    const where = blk.where || 'zwischen ' + INC.stopName(blk.a) + ' und ' + INC.stopName(blk.b);
    INFO.add({ kind: 'entwarnung', ic: '✅', urg: 0, soft: true, stop: blk.a, title: 'Entwarnung', sub: 'Die Störung ' + where + ' ist vorbei',
      src: 'Lage', funk: 'Die Störung ' + where + ' ist aufgehoben. Die Fahrgäste lesen noch die alte Meldung.', tip: 'Eine veraltete Störungsmeldung ärgert die Leute fast so sehr wie gar keine.', dl: 8,
      opts: [INFO.post('✅ ' + ls.map(INFO.LN).join(', ') + ': Die Störung ' + where + ' ist beendet. Alle Haltestellen werden wieder bedient.', () => 'good'), { t: 'Alte Meldung einfach stehen lassen', hidden: true, def: true }] });
  },
  verspaetung(id) {
    const a = Math.max(3, Math.round(INFO.delay(id)));
    const claim = n => INFO.post('🕒 ' + INFO.LN(id) + ': Derzeit Verspätungen von etwa ' + n + ' Minuten. Bitte etwas mehr Zeit einplanen.', () => { const d = Math.abs(n - INFO.delay(id)); return d <= 3 ? 'good' : d <= 6 ? 'ok' : 'bad'; }, { why: 'Falsche Verspätung gemeldet' });
    const opts = INFO.shuffle([claim(a), claim(a + 8), claim(a >= 10 ? a - 7 : a + 16)]);
    opts.push({ t: 'Nichts veröffentlichen', hidden: true, def: true });
    S.lastDelayPost[id] = S.t;
    INFO.add({ kind: 'verspaetung', ic: '🕒', urg: 1, stop: LINES[id].st[Math.floor(LINES[id].st.length / 2)], title: 'Verspätungen auf Linie ' + id, sub: 'Wie viel ist es wirklich?',
      src: 'Echtzeit', funk: 'Die Echtzeitdaten zeigen Verspätungen auf Linie ' + id + '. Wie viele Minuten sind es im Schnitt? Schau ins Lagebild rechts – und veröffentliche die passende Zahl.', tip: 'Im Lagebild steht für jede Linie die mittlere Verspätung. Die Meldung sollte auf etwa drei Minuten genau stimmen.', dl: 8, opts });
  },
  ausfall(id, why) {
    if (!S.active.includes(String(id))) return;
    const other = S.active.filter(x => x !== String(id)), WR = ['Streik', 'Unwetter', 'eines Brandes im Betriebshof', 'Bauarbeiten'];
    const t = (L, w) => '❌ ' + INFO.LN(L) + ': Wegen ' + w + ' fallen einzelne Fahrten aus. Bitte den nächsten Bus nehmen – wir entschuldigen uns!';
    const opts = INFO.shuffle([INFO.post(t(id, why), () => 'good'), INFO.post(t(id, SIM.pick(WR)), () => 'bad', { why: 'Falscher Grund' }), other.length ? INFO.post(t(SIM.pick(other), why), () => 'bad', { why: 'Falsche Linie gemeldet' }) : null].filter(Boolean));
    opts.push({ t: 'Nichts veröffentlichen', hidden: true, def: true });
    INFO.add({ kind: 'ausfall', ic: '❌', urg: 1, stop: LINES[id].st[Math.floor(LINES[id].st.length / 2)], title: 'Fahrtausfall auf Linie ' + id, sub: 'Was ist passiert?',
      src: 'Disposition', funk: 'Auf Linie ' + id + ' ist eben ein Umlauf ausgefallen. Lies im Funkprotokoll nach, warum – und informiere die Fahrgäste.', tip: 'Der Grund steht im Funk: Defekt, fehlende Ablösung oder ein kranker Fahrer?', dl: 8, opts });
  },
  beschwerde() {
    const st = Object.keys(S.served).sort((a, b) => (S.wait[b] || 0) - (S.wait[a] || 0))[Math.floor(SIM.rnd() * 4)]; if (!st) return;
    const id = SIM.pick(S.active.filter(x => LINES[x].st.includes(st))); if (!id) return;
    const user = '@' + SIM.pick(['lena_unterwegs', 'pendlerpeter', 'kai.k', 'oma_inge_online', 'studi_mo', 'nachtschicht_nina', 'radfahrer_rolf', 'tim2009']);
    const mins = 10 + Math.floor(SIM.rnd() * 20);
    const why = INFO.trouble(id);
    const opts = INFO.shuffle([
      { t: 'Störung erklären', info: 'nennt den Grund auf Linie ' + id, post: 'Das tut uns leid! Auf Linie ' + id + ' gibt es gerade ' + (why || 'eine Störung') + '. Wir arbeiten daran, dass es schnell wieder läuft. 🙏', check: () => INFO.trouble(id) ? 'good' : 'bad', why: 'Erfundene Störung', ch: '💬' },
      { t: 'Auf die Echtzeit verweisen', info: 'kein besonderer Grund', post: 'Sorry für die Wartezeit! Auf Linie ' + id + ' läuft alles nach Plan, der nächste Bus kommt laut Echtzeit in wenigen Minuten. 🚌', check: () => INFO.trouble(id) ? 'bad' : 'good', why: 'Störung verschwiegen', ch: '💬' },
      { t: 'Standardantwort', info: 'unverbindlich', post: 'Danke für deinen Hinweis! Wir geben das an die Kolleginnen und Kollegen weiter.', check: () => 'ok', ch: '💬' },
      { t: 'Witzig antworten (Schnecken-GIF 🐌)', info: '🎲 kann viral gehen – oder nach hinten los', post: '🐌 Wir geben heute alles – manchmal ist alles eben etwas langsamer. 😅', check: () => SIM.rnd() < 0.3 ? 'good' : 'bad', why: 'Unpassender Humor', ch: '💬' },
    ]);
    opts.push({ t: 'Ignorieren', hidden: true, def: true });
    INFO.add({ kind: 'beschwerde', ic: '😡', urg: 1, stop: st, title: 'Beschwerde von ' + user, sub: 'Linie ' + id + ' · ' + INC.stopName(st),
      src: user, social: true, funk: user + ': Stehe seit ' + mins + ' Minuten an der Haltestelle ' + INC.stopName(st) + ' und die ' + id + ' kommt einfach nicht!!! Was ist da los?? 😡', tip: 'Ist auf Linie ' + id + ' wirklich etwas los? Schau auf die Karte, ins Lagebild und ins Funkprotokoll, bevor du antwortest.', dl: 9, opts });
  },
  frage() {
    const id = SIM.pick(S.active); if (!id) return;
    const user = '@' + SIM.pick(['fan_aus_der_kurve', 'messebesucherin', 'tourist_tom', 'mama_von_drei', 'azubi_ali']);
    const why = INFO.trouble(id);
    const opts = INFO.shuffle([
      { t: 'Ja, alles planmäßig', post: 'Ja! Linie ' + id + ' fährt gerade ganz normal. Gute Fahrt! 🚌', check: () => INFO.trouble(id) ? 'bad' : 'good', why: 'Falsche Auskunft', ch: '💬' },
      { t: 'Nein, Einschränkungen nennen', post: 'Leider nicht ganz: Auf Linie ' + id + ' gibt es gerade ' + (why || 'Einschränkungen') + '. Plane bitte etwas mehr Zeit ein.', check: () => INFO.trouble(id) ? 'good' : 'bad', why: 'Falsche Auskunft', ch: '💬' },
      { t: 'Auf die App verweisen', post: 'Aktuelle Infos findest du jederzeit in unserer App unter „Echtzeit“.', check: () => 'ok', ch: '💬' },
    ]);
    opts.push({ t: 'Ignorieren', hidden: true, def: true });
    INFO.add({ kind: 'frage', ic: '❓', urg: 0, soft: true, stop: LINES[id].st[0], title: 'Frage von ' + user, sub: 'Fährt Linie ' + id + ' normal?', src: user, social: true,
      funk: user + ': Kurze Frage – fährt die ' + id + ' gerade normal? Muss pünktlich ankommen! 🙏', tip: 'Gibt es auf dieser Linie gerade eine Störung, eine Umleitung, Ausfälle oder viel Verspätung?', dl: 9, opts });
  },
  lob() {
    const b = SIM.pick(S.buses.filter(x => x.kind === 'linie')); if (!b) return;
    const user = '@' + SIM.pick(['sonnenschein_sabine', 'herr_meier', 'jonas_fährt_bus', 'die_frau_mit_hut']);
    INFO.add({ kind: 'lob', ic: '💛', urg: 0, soft: true, bus: null, stop: INC.hereStop(b), title: 'Lob von ' + user, sub: 'Für den Fahrer von Wagen ' + b.no, src: user, social: true,
      funk: user + ': Großes Lob an den Fahrer der ' + b.L + ' (Wagen ' + b.no + ')! Hat extra auf mich gewartet und war super freundlich. 👍', dl: 10,
      opts: [
        { t: 'Bedanken und Lob weitergeben', info: '🙂 Personal +3', post: 'Danke dir! Wir geben das Lob sehr gern an unseren Kollegen weiter. ❤️', check: () => 'good', run() { SIM.pers(3, 'Lob weitergegeben'); return 'Das Lob ist beim Fahrer angekommen.'; }, ch: '💬' },
        { t: 'Nur liken', info: 'kurz und nett', check: () => 'ok', run() { return 'Gelikt.'; } },
        { t: 'Ignorieren', hidden: true, def: true },
      ] });
  },
  hinweis(inc) {
    const st = inc.stop; if (!st) return;
    INFO.add({ kind: 'hinweis', ic: '📢', urg: 1, stop: st, title: 'Hinweis: viel los an ' + INC.stopName(st), sub: 'Fahrgäste vorwarnen', src: 'Lage',
      funk: 'An der Haltestelle ' + INC.stopName(st) + ' wird es gleich sehr voll. Ein Hinweis auf Homepage und Social Media hilft, den Andrang zu verteilen.', dl: 8,
      opts: INFO.shuffle([
        INFO.post('📢 Haltestelle ' + INC.stopName(st) + ': Gleich sehr viele Fahrgäste. Wenn es geht, eine Haltestelle weiter einsteigen oder etwas später fahren.', () => 'good'),
        INFO.post('📢 Heute ist es überall sehr voll. Viel Spaß!', () => 'ok'),
      ]).concat([{ t: 'Kein Hinweis', hidden: true, def: true }]) });
  },
  wetter() {
    const w = S.shift.storm ? 'Sturm und Hochwasser' : S.weather === 'schnee' ? 'Schneefall' : S.weather === 'eis' ? 'Glätte' : S.weather === 'regen' ? 'Starkregen' : S.shift.hot ? 'Hitze' : null; if (!w) return;
    INFO.add({ kind: 'wetter', ic: S.shift.hot ? '☀️' : '❄️', urg: 0, title: 'Wetterhinweis: ' + w, sub: 'Für den ganzen Tag', src: 'Wetterdienst',
      funk: 'Der Wetterdienst meldet ' + w + ' für heute. Ein kurzer Hinweis für alle Fahrgäste wäre gut.', dl: 10,
      opts: INFO.shuffle([
        INFO.post('🌦 Wegen ' + w + ' kann es heute im ganzen Netz zu Verspätungen kommen. Bitte etwas mehr Zeit einplanen – und kommt gut an!', () => 'good'),
        INFO.post('☀️ Bestes Wetter heute – alle Busse fahren pünktlich!', () => 'bad', { why: 'Falsche Wetterinfo' }),
      ]).concat([{ t: 'Kein Hinweis', hidden: true, def: true }]) });
  },

  // ---------------------------------------------------------------- Ablauf
  start() {
    S.lastDelayPost = {}; S.nextSocial = S.t + 6; S.nextDelayCheck = S.t + 8; S.seenBlocks = new Set(); S.posted = [];
    S.onAusfall = (L, why) => { if (INFO.on()) INFO.ausfall(L, why); };
    S.onEvent = i => { if (INFO.on()) INFO.hinweis(i); };
    if (INFO.on()) S.jobs.push({ at: S.t + 3, fn: () => INFO.wetter() });
  },
  step() {
    if (!INFO.on()) return;
    for (const i of S.tasks.slice()) { if (i.blk && S.t >= i.blk.until) { S.tasks.splice(S.tasks.indexOf(i), 1); if (UI.dlg === i) UI.closeDlg(); continue; } if (S.t >= i.deadline) INFO.expire(i); }
    // neue Sperrungen und Umleitungen
    const nb = S.blocks.filter(b => !S.seenBlocks.has(b));
    if (nb.length) { const groups = {}; for (const b of nb) { S.seenBlocks.add(b); b.lines = INFO.linesOf(b); (groups[b.why || '?'] = groups[b.why || '?'] || []).push(b); } for (const k in groups) { INFO.sperrung(groups[k]); S.posted.push(groups[k][0]); } }
    // beendete Störungen, die veröffentlicht waren
    for (const b of S.posted.slice()) if (S.t >= b.until) { S.posted.splice(S.posted.indexOf(b), 1); if (b.posted) INFO.entwarnung(b); }
    // Verspätungen
    if (S.t >= S.nextDelayCheck) {
      S.nextDelayCheck = S.t + 5;
      for (const id of S.active) if (INFO.delay(id) >= 6 && S.t - (S.lastDelayPost[id] || -1e9) > 45 && !S.tasks.some(x => x.kind === 'verspaetung')) { INFO.verspaetung(id); break; }
    }
    // Social Media
    if (S.t >= S.nextSocial && S.tasks.length < 4) {
      const rate = (S.shift.tut ? 20 : 15 - Math.min(4, (60 - Math.min(60, S.kpi.zuf)) / 12)) * (S.role === 'both' ? 1.5 : 1);
      S.nextSocial = S.t + rate * (0.6 + SIM.rnd() * 0.8);
      const r = SIM.rnd(); if (r < 0.55) INFO.beschwerde(); else if (r < 0.8) INFO.frage(); else INFO.lob();
    }
    // Info-Stimmung pendelt langsam Richtung 60
    S.info += (60 - S.info) * 0.0008;
    // Reaktionen im Feed
    for (const f of S.feed) { if (S.t - f.t > 40) continue; if (f.grow > 0) f.likes += SIM.rnd() < 0.08 * f.grow ? 1 + Math.floor(SIM.rnd() * 3) : 0; else if (f.grow < 0) f.angry += SIM.rnd() < 0.1 ? 1 + Math.floor(SIM.rnd() * 3) : 0; }
  },
  // automatische Wahl (Titelbild und Tests): meistens richtig
  bot() {
    for (const i of S.tasks) { if (i.botAt == null) i.botAt = S.t + 1 + SIM.rnd() * 3; if (S.t >= i.botAt) { const vis = i.opts.filter(o => !o.hidden); const good = vis.filter(o => (o.check ? o.check() : o.q) === 'good'); INFO.choose(i, SIM.rnd() < 0.8 && good.length ? good[0] : SIM.pick(vis)); break; } }
  },
};
