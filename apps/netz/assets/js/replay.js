// midnox Netz – Zeitraffer (das Netz wächst noch einmal von Tag 1 an) und Liniennetzplan als Bild
'use strict';
const REPLAY = {
  on: false,
  start(done) {
    G.snap();
    const h = (G.hist || []).filter(s => s.L.length || s.n);
    if (h.length < 3) { toast('Für einen Zeitraffer ist das Spiel noch zu kurz', true); SND.error(); if (done) done(); return; }
    closeMenu();
    REPLAY.real = { stops: G.stops, lines: G.lines, t: G.t, wx: G.wx, events: G.events, paused: G.paused, cur: UI.cur };
    REPLAY.all = G.stops.map(s => Object.assign({}, s, { pax: [], over: 0 }));
    REPLAY.h = h; REPLAY.i = 0; REPLAY.k = 0; REPLAY.end = 0;
    REPLAY.dur = Math.max(0.08, Math.min(0.4, 24 / h.length));
    REPLAY.done = done; REPLAY.on = true;
    G.paused = true; G.events = []; G.fx = []; UI.cur = null; UI.draw = null; R.camReset = true;
    $('#hud').classList.add('hide'); $('#bar').classList.add('hide'); $('#side').classList.add('hide');
    $('#replay').className = 'on';
    REPLAY.apply(0); ACH.give('replay');
  },
  apply(i) {
    const sn = REPLAY.h[i], prev = REPLAY.h[i - 1];
    G.stops = REPLAY.all.slice(0, sn.n);
    const ok = new Set(G.stops.map(s => s.id));
    G.lines = sn.L.map(a => ({ c: a[0], loop: !!a[1], ferry: !!a[2], stops: a.slice(3).filter(id => ok.has(id)), buses: [], path: null })).filter(l => l.stops.length > 1);
    G.wx = { k: sn.w || 'klar', t: 99 };
    G.rebuild();
    if (prev) {
      const segs = L => L.reduce((a, x) => a + x.length - 3, 0);
      if (sn.L.length > prev.L.length) SND.connect(sn.L.length); else if (segs(sn.L) > segs(prev.L)) SND.stopTone(sn.L[sn.L.length - 1][0], segs(sn.L)); else if (sn.n > prev.n) SND.newStop();
    }
  },
  step(dt) {
    if (!REPLAY.on) return;
    const h = REPLAY.h;
    if (REPLAY.i >= h.length - 1) { G.t = h[h.length - 1].t; if ((REPLAY.end += dt) > 3.5) REPLAY.stop(); }
    else {
      REPLAY.k += dt;
      if (REPLAY.k >= REPLAY.dur) { REPLAY.k = 0; REPLAY.i++; REPLAY.apply(REPLAY.i); }
      const a = h[REPLAY.i], b = h[Math.min(h.length - 1, REPLAY.i + 1)];
      G.t = a.t + (b.t - a.t) * Math.min(1, REPLAY.k / REPLAY.dur);
    }
    const sn = h[REPLAY.i], day = Math.floor(G.t / DAY);
    const txt = '<b>🎞 Zeitraffer · ' + esc(G.map.name) + '</b><span>Woche ' + (Math.floor(day / 7) + 1) + ' · ' + DAYS[day % 7] + ' · ' + sn.s + ' Fahrgäste · ' + G.lines.length + ' Linien</span><i><em style="width:' + Math.round(100 * REPLAY.i / (h.length - 1)) + '%"></em></i><small>OK oder ZURÜCK beendet den Zeitraffer</small>';
    if (REPLAY.txt !== txt) { REPLAY.txt = txt; $('#replay').innerHTML = txt; }
  },
  stop() {
    if (!REPLAY.on) return;
    REPLAY.on = false; const r = REPLAY.real;
    G.stops = r.stops; G.lines = r.lines; G.t = r.t; G.wx = r.wx; G.events = r.events; G.paused = r.paused; UI.cur = r.cur;
    G.rebuild(); R.camReset = true;
    $('#replay').className = ''; $('#hud').classList.remove('hide'); $('#bar').classList.remove('hide'); $('#side').classList.remove('hide');
    const d = REPLAY.done; REPLAY.done = null; if (d) d();
  },

  // ---------------------------------------------------------------- Liniennetzplan
  plan() {
    const Wd = 1920, Hd = 1080, c = document.createElement('canvas'); c.width = Wd; c.height = Hd; const x = c.getContext('2d');
    if (!R.bg) R.drawBg();
    x.fillStyle = '#07061a'; x.fillRect(0, 0, Wd, Hd);
    const ax = 30, ay = 30, aw = 1430, ah = 1020, z = Math.min(aw / G.W, ah / G.H), ox = ax + (aw - G.W * z) / 2, oy = ay + (ah - G.H * z) / 2;
    x.save(); R.rr(x, ox, oy, G.W * z, G.H * z, 18); x.clip();
    x.drawImage(R.bg, ox, oy, G.W * z, G.H * z); x.fillStyle = 'rgba(7,6,26,0.38)'; x.fillRect(ox, oy, G.W * z, G.H * z);
    x.translate(ox, oy); x.scale(z, z);
    const k = Math.max(1, 0.75 / z);
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (const l of G.lines) {
      if (!l.path || l.path.length < 2) continue;
      const tr = () => { x.beginPath(); x.moveTo(l.path[0].x, l.path[0].y); for (let i = 1; i < l.path.length; i++) x.lineTo(l.path[i].x, l.path[i].y); if (l.loop) x.closePath(); };
      x.setLineDash(l.ferry ? [24 * k, 14 * k] : []);
      x.strokeStyle = LINE_COLORS[l.c]; x.globalAlpha = 0.25; x.lineWidth = 30 * k; tr(); x.stroke();
      x.globalAlpha = 1; x.lineWidth = 13 * k; tr(); x.stroke();
    }
    x.setLineDash([]);
    for (const s of G.stops) {
      const used = G.lines.some(l => l.stops.indexOf(s.id) >= 0);
      x.globalAlpha = used ? 1 : 0.45; x.fillStyle = '#ffffff'; x.strokeStyle = '#100e26'; x.lineWidth = 6 * k;
      R.shape(x, s.type, s.x, s.y, 15 * k); x.fill(); x.stroke();
      const n = s.name || (used ? s.sname : ''); if (!n) continue;
      x.font = (s.name ? '700 ' : '500 ') + Math.round(17 * k) + 'px system-ui, sans-serif'; x.textAlign = 'center';
      x.lineWidth = 5 * k; x.strokeStyle = 'rgba(7,6,26,0.9)'; x.strokeText(n, s.x, s.y + 38 * k); x.fillStyle = s.name ? '#fde68a' : '#e9e7ff'; x.fillText(n, s.x, s.y + 38 * k);
    }
    x.restore(); x.globalAlpha = 1;
    // Legende rechts
    const px = 1490; let y = 70;
    x.textAlign = 'left'; x.fillStyle = '#f5f3ff'; x.font = '900 46px system-ui, sans-serif'; x.fillText('midnox', px, y);
    const mw = x.measureText('midnox ').width; x.fillStyle = '#a78bfa'; x.font = '300 46px system-ui, sans-serif'; x.fillText('Netz', px + mw, y); y += 52;
    x.fillStyle = '#fde68a'; x.font = '800 34px system-ui, sans-serif'; x.fillText(G.map.name, px, y); y += 34;
    x.fillStyle = '#c4b5fd'; x.font = '500 20px system-ui, sans-serif'; x.fillText('Liniennetzplan · ' + new Date().toLocaleDateString('de-DE'), px, y); y += 50;
    const stat = [[G.score, 'Fahrgäste'], [(G.week + 1), 'Wochen'], [G.earned + ' €', 'Einnahmen'], [G.stops.length, 'Haltestellen']];
    stat.forEach((s, i) => { const X = px + (i % 2) * 200, Y = y + Math.floor(i / 2) * 78; x.fillStyle = '#ffffff'; x.font = '800 36px system-ui'; x.fillText(String(s[0]), X, Y); x.fillStyle = '#a5a3c9'; x.font = '500 18px system-ui'; x.fillText(s[1], X, Y + 24); });
    y += 180;
    x.fillStyle = '#e9e7ff'; x.font = '800 22px system-ui'; x.fillText('Linien', px, y); y += 18;
    G.lines.filter(l => l.stops.length > 1).sort((a, b) => a.c - b.c).forEach(l => {
      y += 50; x.fillStyle = LINE_COLORS[l.c]; R.rr(x, px, y - 26, 56, 32, 16); x.fill();
      x.fillStyle = '#0b0a1f'; x.font = '800 18px system-ui'; x.textAlign = 'center'; x.fillText(l.ferry ? '⛴' : String(l.c + 1), px + 28, y - 4); x.textAlign = 'left';
      x.fillStyle = '#f5f3ff'; x.font = '700 21px system-ui'; x.fillText((l.ferry ? 'Fähre ' : 'Linie ') + LINE_NAMES[l.c] + (l.loop ? ' (Ring)' : ''), px + 70, y - 8);
      x.fillStyle = '#a5a3c9'; x.font = '500 16px system-ui'; x.fillText(l.stops.length + ' Halte · ' + (l.carried || 0) + ' Fahrgäste · ' + l.buses.map(b => VEH[b.v || 'solo'].ic).join(''), px + 70, y + 12);
    });
    x.fillStyle = '#6d6a99'; x.font = '500 16px system-ui'; x.fillText('midnox.de', px, Hd - 36);
    return c;
  },
  share(back) {
    let url = '', path = '';
    try {
      const data = REPLAY.plan().toDataURL('image/png');
      if (window.Android && Android.savePlan) { path = Android.savePlan(data.split(',')[1]) || ''; if (COOP.url) url = COOP.url.replace(/\/p$/, '/plan.png'); }
      else { const a = document.createElement('a'); a.href = data; a.download = 'midnox-netz-' + G.mapId + '.png'; document.body.appendChild(a); a.click(); a.remove(); path = 'Downloads'; }
    } catch (e) { toast('Bild konnte nicht erstellt werden', true); if (back) back(); return; }
    SND.coin();
    menu({ title: '🗺 Liniennetzplan gespeichert', sub: path ? 'Gespeichert unter <b>' + esc(path) + '</b>.' : '',
      html: url ? '<div class="coop"><div class="qr">' + COOP.qr(url) + '</div><div><b>Aufs Handy holen</b><p>QR-Code scannen (gleiches WLAN) – der Plan öffnet sich als Bild zum Speichern oder Teilen.</p><p>' + esc(url.replace('http://', '')) + '</p></div></div>' : '',
      items: [{ t: 'Zurück', ic: '←', fn: () => back && back() }], back: () => back && back() });
  },
};
