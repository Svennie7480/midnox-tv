// midnox Netz – Mitspielen per Handy (LAN, QR-Code). Der Fernseher hält das Spiel, Handys senden Befehle.
'use strict';
const COOP = {
  base: null, url: '', seq: 0, players: {}, notes: {}, pushT: 0, mapKey: '', mapData: null,
  init() {
    try { if (window.Android && Android.port && Android.port() > 0) { COOP.base = 'http://127.0.0.1:' + Android.port(); COOP.url = 'http://' + Android.ip() + ':' + Android.port() + '/p'; COOP.poll(); } } catch (e) {}
  },
  async poll() {
    for (;;) {
      try { const r = await fetch(COOP.base + '/tvpoll?since=' + COOP.seq); const j = await r.json(); COOP.seq = j.seq; for (const e of j.evs) COOP.on(e); }
      catch (e) { await new Promise(r => setTimeout(r, 2000)); }
    }
  },
  count() { return Object.keys(COOP.players).length; },
  on(e) {
    if (e.t === 'join' || e.t === 'rejoin') {
      const nm = (e.d && e.d.name) || COOP.players[e.pid] || ('Spieler ' + (COOP.count() + 2));
      if (!COOP.players[e.pid]) { if (UI.mode === 'game') toast('📱 ' + nm + ' spielt jetzt mit'); SND.connect(3); }
      COOP.players[e.pid] = nm; if (UI.mode === 'game') ACH.give('koop'); COOP.push(true);
    } else if (e.t === 'ev') COOP.cmd(e.pid, e.d);
  },
  msg(pid, t, bad) { COOP.notes[pid] = { t, bad: !!bad, at: Date.now() }; if (bad) SND.error(); },
  cmd(pid, d) {
    if (!d) return;
    const who = COOP.players[pid] || 'Mitspieler';
    if (d.c === 'name') { COOP.players[pid] = String(d.name || who).slice(0, 16); COOP.push(true); return; }
    if (UI.mode !== 'game' || G.over) { COOP.msg(pid, 'Gerade läuft kein Spiel', true); COOP.push(true); return; }
    if (UI.menu && !UI.menu.pos && d.c !== 'speed') { COOP.msg(pid, 'Am Fernseher ist gerade ein Menü offen', true); COOP.push(true); return; }
    if (d.c === 'link') {
      const a = G.stopById(d.a), b = G.stopById(d.b); if (!a || !b || a === b) return;
      let l = d.line != null ? G.lines.find(x => x.c === d.line) : null;
      if (!l) l = G.lines.find(q => !q.loop && (q.stops[0] === a.id || q.stops[q.stops.length - 1] === a.id));
      let fresh = false;
      if (!l) {
        if (G.freeLines <= 0) { COOP.msg(pid, 'Keine Linie frei – im Betriebshof kaufen', true); COOP.push(true); return; }
        if (!G.depot.some(v => v !== 'faehre')) { COOP.msg(pid, 'Kein Fahrzeug frei – im Betriebshof kaufen', true); COOP.push(true); return; }
        l = G.newLine(a.id); fresh = true;
      }
      const end = l.stops[0] === a.id && l.stops.length > 1 ? 0 : 1, endId = end === 0 ? l.stops[0] : l.stops[l.stops.length - 1];
      if (endId !== a.id) { COOP.msg(pid, 'Linien nur an ihren Enden verlängern', true); COOP.push(true); return; }
      const err = G.extend(l, end, b.id);
      if (err && err !== 'same') { if (fresh && l.stops.length < 2) G.deleteLine(l, true); COOP.msg(pid, err, true); COOP.push(true); return; }
      if (!l.buses.length) G.addBus(l);
      SND.connect(l.c + l.stops.length); G.fx.push({ k: 'ring', x: b.x, y: b.y, t: 0, d: 0.8, c: LINE_COLORS[l.c] });
      toast('📱 ' + who + ': Linie ' + LINE_NAMES[l.c] + ' bis ' + (b.name || b.sname));
      COOP.msg(pid, 'Linie ' + LINE_NAMES[l.c] + ' bis ' + (b.name || b.sname));
    }
    else if (d.c === 'veh') { const l = G.lines.find(x => x.c === d.line); if (l && l.buses.length < 5 && G.addBus(l, d.v)) { SND.connect(l.c); toast('📱 ' + who + ': ' + VEH[l.buses[l.buses.length - 1].v].n + ' auf Linie ' + LINE_NAMES[l.c]); COOP.msg(pid, 'Fahrzeug eingesetzt'); } else COOP.msg(pid, 'Kein passendes Fahrzeug im Betriebshof', true); }
    else if (d.c === 'pull') { const l = G.lines.find(x => x.c === d.line); if (l && l.buses.length > 1) { const b = l.buses.pop(); const st = G.stopById(l.stops[b.k]); if (st) st.pax.push(...b.pax); G.depot.push(b.v || 'solo'); COOP.msg(pid, 'Fahrzeug in den Betriebshof'); } }
    else if (d.c === 'buy') { const v = VEH[d.v]; if (v && (G.rule !== 'kleinbus' || d.v === 'mini' || d.v === 'faehre') && G.buy(d.v)) { SND.buy(); toast('📱 ' + who + ' kauft: ' + v.ic + ' ' + v.n); COOP.msg(pid, v.n + ' gekauft – jetzt auf einer Linie einsetzen'); } else COOP.msg(pid, 'Nicht genug Geld', true); }
    else if (d.c === 'rm') { const l = G.lines.find(x => x.c === d.line); if (l) { G.removeStop(l, d.s); COOP.msg(pid, 'Haltestelle aus Linie genommen'); } }
    else if (d.c === 'del') { const l = G.lines.find(x => x.c === d.line); if (l) { G.deleteLine(l); toast('📱 ' + who + ' hat Linie ' + LINE_NAMES[l.c] + ' gelöscht'); } }
    else if (d.c === 'speed') { setSpeed(+d.v); }
    COOP.push(true);
  },
  mapInfo() {
    if (COOP.mapKey === G.mapId) return COOP.mapData;
    const m = G.map, r = a => a.map(p => [Math.round(p[0]), Math.round(p[1])]);
    COOP.mapKey = G.mapId;
    COOP.mapData = { id: G.mapId, name: m.name, W: G.W, H: G.H,
      water: (m.water || []).map(w => ({ w: Math.round(w.w), pts: r(w.pts) })), rails: (m.rails || []).map(w => ({ w: Math.round(w.w), pts: r(w.pts) })),
      lakes: (m.lakes || []).map(l => [Math.round(l.x), Math.round(l.y), Math.round(l.rx), Math.round(l.ry)]), parks: (m.parks || []).map(p => r(p.pts)) };
    return COOP.mapData;
  },
  state() {
    if (UI.mode !== 'game') return { mode: 'title' };
    const notes = {}; for (const k in COOP.notes) if (Date.now() - COOP.notes[k].at < 5000) notes[k] = COOP.notes[k];
    const dep = {}; G.depot.forEach(v => dep[v] = (dep[v] || 0) + 1);
    return { mode: 'game', map: COOP.mapInfo(), over: G.over, score: G.score, week: G.week + 1, day: DAYS[Math.floor(G.t / DAY) % 7], money: G.creative ? -1 : G.money,
      speed: G.hold ? 0 : G.speed, wx: WEATHER[G.wx.k].ic, freeLines: G.freeLines, depot: dep, rule: G.rule,
      stops: G.stops.map(s => [s.id, Math.round(s.x), Math.round(s.y), s.type, s.pax.length, s.name || s.sname || '', s.cap, s.over > 0 ? Math.round(s.over / G.overT * 100) : 0, s.name ? 1 : 0]),
      lines: G.lines.map(l => [l.c, l.stops, l.loop ? 1 : 0, l.ferry ? 1 : 0, l.buses.map(b => b.v || 'solo')]),
      buses: G.lines.flatMap(l => l.buses.map(b => [l.c, Math.round(b.x), Math.round(b.y)])), notes };
  },
  push(force) {
    if (!COOP.base || !COOP.count()) return;
    const now = performance.now(); if (!force && now - COOP.pushT < 600) return; COOP.pushT = now;
    fetch(COOP.base + '/push?to=all', { method: 'POST', body: JSON.stringify(COOP.state()) }).catch(() => {});
  },
  qr(url) { try { const q = qrcode(0, 'M'); q.addData(url); q.make(); return q.createSvgTag({ cellSize: 4, margin: 1, scalable: true }); } catch (e) { return ''; } },
  show(back) {
    if (!COOP.base) { menu({ title: '📱 Mitspieler per Handy', sub: 'Das geht nur in der App auf dem Fernseher – dort erscheint ein QR-Code für die Handys.', items: [{ t: 'Zurück', ic: '←', fn: () => back && back() }], back: () => back && back() }); return; }
    const names = Object.values(COOP.players);
    menu({ title: '📱 Mitspieler per Handy', sub: 'QR-Code mit dem Handy scannen (gleiches WLAN, keine App nötig). Am Handy baust du Linien per Finger, setzt Fahrzeuge ein und kaufst im Betriebshof.',
      html: '<div class="coop"><div class="qr">' + COOP.qr(COOP.url) + '</div><div><b>' + esc(COOP.url.replace('http://', '')) + '</b><p>' + (names.length ? 'Dabei: ' + names.map(esc).join(', ') : 'Noch niemand verbunden') + '</p></div></div>',
      items: [{ t: 'Zurück zum Spiel', ic: '▶', fn: () => { if (back === pauseMenu) G.paused = false; else back && back(); } }], back: () => { if (back === pauseMenu) G.paused = false; else back && back(); } });
  },
};
