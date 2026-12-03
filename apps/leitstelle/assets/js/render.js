// midnox Leitstelle – Grafik: Netzbildschirm der Leitstelle (Canvas)
'use strict';
const VW = 1920, VH = 1080;              // logische Bildgröße
const MAPR = { x: 36, y: 118, w: MW, h: MH };   // Netzbildschirm
const R = {
  cv: null, x: null, scale: 1, time: 0, base: null, hq: true,
  init() {
    R.cv = document.getElementById('cv'); R.x = R.cv.getContext('2d');
    const fit = () => { const dpr = Math.min(2, window.devicePixelRatio || 1), w = innerWidth, h = innerHeight; R.cv.width = Math.round(w * dpr); R.cv.height = Math.round(h * dpr); R.cv.style.width = w + 'px'; R.cv.style.height = h + 'px'; R.scale = Math.min(w / VW, h / VH) * dpr; R.ox = (R.cv.width - VW * R.scale) / 2; R.oy = (R.cv.height - VH * R.scale) / 2; R.base = null; R.frameC = null; };
    addEventListener('resize', fit); fit();
  },
  rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); },
  // ---------------------------------------------------------------- feste Ebene (einmal gezeichnet)
  buildBase(active) {
    const s = R.scale, c = document.createElement('canvas'); c.width = Math.ceil(MW * s); c.height = Math.ceil(MH * s); const x = c.getContext('2d'); x.scale(s, s);
    let seed = 7; const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    // Land
    const g = x.createLinearGradient(0, 0, MW, MH); g.addColorStop(0, '#0d1126'); g.addColorStop(1, '#0a0c1d'); x.fillStyle = g; x.fillRect(0, 0, MW, MH);
    for (let i = 0; i < 12; i++) { const px = rnd() * MW, py = rnd() * MH, r = 140 + rnd() * 260, gg = x.createRadialGradient(px, py, 0, px, py, r); gg.addColorStop(0, 'rgba(70,80,200,0.07)'); gg.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = gg; x.fillRect(px - r, py - r, r * 2, r * 2); }
    // Straßenraster (Stadtgebiet)
    x.strokeStyle = 'rgba(140,150,255,0.05)'; x.lineWidth = 1;
    for (let i = 0; i < 260; i++) { const px = rnd() * MW, py = rnd() * MH, l = 20 + rnd() * 70, a = Math.floor(rnd() * 4) * Math.PI / 4; x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke(); }
    // Häuserblöcke als feine Punkte
    for (let i = 0; i < 1600; i++) { const px = rnd() * MW, py = rnd() * MH; x.fillStyle = 'rgba(150,160,255,' + (0.03 + rnd() * 0.05).toFixed(3) + ')'; x.fillRect(px, py, 3 + rnd() * 6, 3 + rnd() * 5); }
    // Seen, Meer, breite Flüsse
    for (const lk of LAKES) { x.fillStyle = '#0b2744'; x.beginPath(); lk.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.closePath(); x.fill(); x.strokeStyle = 'rgba(125,211,252,0.25)'; x.lineWidth = 2; x.stroke(); }
    // Parks
    for (const p of PARKS) { x.fillStyle = 'rgba(34,197,94,0.07)'; x.beginPath(); p.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); x.fill(); x.strokeStyle = 'rgba(74,222,128,0.12)'; x.lineWidth = 1; x.stroke(); }
    // Altstadtinsel
    x.fillStyle = 'rgba(167,139,250,0.06)'; x.beginPath(); CORE.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.closePath(); x.fill();
    x.setLineDash([4, 6]); x.strokeStyle = 'rgba(196,181,253,0.25)'; x.lineWidth = 1.5; x.stroke(); x.setLineDash([]);
    // Wasser
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (const w of WATER) {
      const path = () => { x.beginPath(); w.pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); };
      x.save(); x.shadowColor = '#38bdf8'; x.shadowBlur = 18; x.strokeStyle = '#0d2c4d'; x.lineWidth = w.w + 6; path(); x.stroke(); x.restore();
      x.strokeStyle = '#123e66'; x.lineWidth = w.w; path(); x.stroke();
      x.strokeStyle = 'rgba(56,189,248,0.18)'; x.lineWidth = 1.5; x.setLineDash([3, 9]); path(); x.stroke(); x.setLineDash([]);
    }
    // Bahn
    x.strokeStyle = 'rgba(226,232,240,0.22)'; x.lineWidth = 3; x.setLineDash([10, 6]);
    for (const r of RAIL) { x.beginPath(); r.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1])); x.stroke(); }
    x.setLineDash([]);
    // Ortsteile
    x.font = '600 15px system-ui, sans-serif'; x.textAlign = 'center';
    for (const d of DISTRICTS) { x.fillStyle = 'rgba(165,170,230,0.22)'; x.fillText(d[0].toUpperCase().split('').join(' '), d[1], d[2]); }
    x.font = 'italic 600 15px system-ui'; for (const l of LABELS) { x.fillStyle = /park|garten|feld|riede|wiese/i.test(l[0]) ? 'rgba(134,239,172,0.4)' : 'rgba(125,211,252,0.45)'; x.fillText(l[0], l[1], l[2]); }
    // Betriebshof
    x.fillStyle = '#1e2240'; R.rr(x, DEPOT.x - 34, DEPOT.y - 20, 68, 40, 8); x.fill(); x.strokeStyle = 'rgba(253,224,71,0.6)'; x.lineWidth = 2; x.stroke();
    x.fillStyle = '#fde047'; x.font = '800 12px system-ui'; x.fillText('BETRIEBSHOF', DEPOT.x, DEPOT.y + 36); x.font = '20px system-ui'; x.fillText('🏭', DEPOT.x, DEPOT.y + 7);
    // Linien
    const act = new Set(active.map(String));
    for (const id in LINES) {
      const on = act.has(id), L = LINES[id], g = GEO.lines[id];
      const path = () => { x.beginPath(); g.segs.forEach((sg, i) => { if (!i) x.moveTo(sg.p0.x, sg.p0.y); else x.lineTo(sg.p0.x, sg.p0.y); x.lineTo(sg.p1.x, sg.p1.y); }); };
      if (!on) { x.strokeStyle = 'rgba(148,163,184,0.12)'; x.lineWidth = 4; path(); x.stroke(); continue; }
      x.save(); x.shadowColor = L.c; x.shadowBlur = 16; x.strokeStyle = L.c; x.globalAlpha = 0.35; x.lineWidth = 12; path(); x.stroke(); x.restore();
      x.strokeStyle = L.c; x.lineWidth = 7; path(); x.stroke();
      x.strokeStyle = 'rgba(255,255,255,0.35)'; x.lineWidth = 1.5; path(); x.stroke();
    }
    // Linienschilder an den Endstellen
    for (const id of act) { const L = LINES[id]; for (const end of [L.st[0], L.st[L.st.length - 1]]) { const p = ST[end], o = R.badgeOff(end, id); R.badge(x, id, p.x + o.x, p.y + o.y, 1); } }
    // Haltestellen
    for (const k in ST) {
      const p = ST[k], served = active.some(id => LINES[id].st.includes(k)), n = active.filter(id => LINES[id].st.includes(k)).length;
      x.globalAlpha = served ? 1 : 0.3;
      if (n > 1 || p.big) { x.fillStyle = '#f8fafc'; R.rr(x, p.x - 13, p.y - 13, 26, 26, 13); x.fill(); x.fillStyle = '#0b0d1f'; x.beginPath(); x.arc(p.x, p.y, 7, 0, 7); x.fill(); }
      else { x.fillStyle = '#0b0d1f'; x.beginPath(); x.arc(p.x, p.y, 8, 0, 7); x.fill(); x.strokeStyle = '#f8fafc'; x.lineWidth = 3.5; x.stroke(); }
      const lx = p.x + (R.labelOff[k] ? R.labelOff[k][0] : 0), ly = p.y + (R.labelOff[k] ? R.labelOff[k][1] : 30);
      x.font = (p.big ? '800 ' : '600 ') + '15px system-ui, sans-serif'; x.textAlign = R.labelOff[k] && R.labelOff[k][2] || 'center';
      x.lineWidth = 5; x.strokeStyle = 'rgba(6,7,18,0.92)'; x.strokeText(p.n, lx, ly); x.fillStyle = served ? '#e2e8f0' : '#64748b'; x.fillText(p.n, lx, ly);
      if (p.rail) { x.font = '13px system-ui'; x.fillText('🚆', lx + (x.textAlign === 'left' ? -18 : x.measureText(p.n).width / 2 + 14), ly); }
      x.globalAlpha = 1;
    }
    return c;
  },
  labelOff: {},
  badgeOff(st, id) { const L = LINES[id], first = L.st[0] === st, nb = ST[first ? L.st[1] : L.st[L.st.length - 2]], p = ST[st], dx = p.x - nb.x, dy = p.y - nb.y, l = Math.hypot(dx, dy) || 1; const ends = Object.keys(LINES).filter(o => LINES[o].st[0] === st || LINES[o].st[LINES[o].st.length - 1] === st); const i = ends.indexOf(String(id)); return { x: dx / l * 34 + (i - (ends.length - 1) / 2) * 30 * Math.abs(dy / l), y: dy / l * 34 + (i - (ends.length - 1) / 2) * 30 * Math.abs(dx / l) }; },
  badge(x, id, X, Y, a) { const L = LINES[id], w = String(id).length > 2 ? 40 : String(id).length > 1 ? 34 : 26; x.globalAlpha = a; x.fillStyle = L.c; R.rr(x, X - w / 2, Y - 11, w, 22, 6); x.fill(); x.fillStyle = '#fff'; x.font = '900 14px system-ui, sans-serif'; x.textAlign = 'center'; x.fillText(String(id), X, Y + 5); x.globalAlpha = 1; },

  // ---------------------------------------------------------------- jedes Bild
  frame(ui) {
    const x = R.x, s = R.scale; R.time += 1 / 60;
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#04050c'; x.fillRect(0, 0, R.cv.width, R.cv.height);
    x.setTransform(s, 0, 0, s, R.ox, R.oy);
    R.room(x);
    if (!S) return;
    if (!R.base || R.baseFor !== S.shift.id) { R.base = R.buildBase(S.active); R.baseFor = S.shift.id; }
    // Monitor
    x.save(); x.translate(MAPR.x, MAPR.y);
    R.rr(x, 0, 0, MW, MH, 22); x.save(); x.clip();
    x.drawImage(R.base, 0, 0, MW, MH);
    R.daylight(x);
    R.blocks(x); R.waiting(x); R.markers(x, ui); R.buses(x, ui); R.adCars(x); R.fx(x); R.weather(x); R.scan(x);
    x.restore();
    // Rahmen
    x.strokeStyle = 'rgba(124,58,237,0.55)'; x.lineWidth = 2.5; R.rr(x, 0, 0, MW, MH, 22); x.stroke();
    x.strokeStyle = 'rgba(56,189,248,0.18)'; x.lineWidth = 8; R.rr(x, -5, -5, MW + 10, MH + 10, 26); x.stroke();
    x.restore();
    R.link(x, ui);
  },
  room(x) {
    // Leitstand-Hintergrund: dunkler Raum, leichtes Leuchten
    if (!R.roomC) { const c = document.createElement('canvas'); c.width = 480; c.height = 270; const q = c.getContext('2d'); const g = q.createLinearGradient(0, 0, 0, 270); g.addColorStop(0, '#0a0b1f'); g.addColorStop(1, '#04050c'); q.fillStyle = g; q.fillRect(0, 0, 480, 270); const r = q.createRadialGradient(160, 120, 10, 160, 120, 260); r.addColorStop(0, 'rgba(124,58,237,0.18)'); r.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = r; q.fillRect(0, 0, 480, 270); const r2 = q.createRadialGradient(420, 60, 5, 420, 60, 200); r2.addColorStop(0, 'rgba(6,182,212,0.12)'); r2.addColorStop(1, 'rgba(0,0,0,0)'); q.fillStyle = r2; q.fillRect(0, 0, 480, 270); R.roomC = c; }
    x.drawImage(R.roomC, 0, 0, VW, VH);
  },
  daylight(x) {
    const h = SIM.hour(); const n = h < 5 ? 1 : h < 7.5 ? 1 - (h - 5) / 2.5 : h < 16.5 ? 0 : h < 19.5 ? (h - 16.5) / 3 : 1;
    R.night = n;
    if (n > 0.02) { x.fillStyle = 'rgba(2,3,14,' + (0.32 * n).toFixed(3) + ')'; x.fillRect(0, 0, MW, MH); }
    const dusk = Math.max(0, 1 - Math.abs(h - 18) / 1.2) + Math.max(0, 1 - Math.abs(h - 6.6) / 1);
    if (dusk > 0.02) { const g = x.createLinearGradient(0, 0, 0, MH); g.addColorStop(0, 'rgba(251,146,60,' + (0.12 * dusk).toFixed(3) + ')'); g.addColorStop(1, 'rgba(244,63,94,0)'); x.fillStyle = g; x.fillRect(0, 0, MW, MH); }
  },
  blocks(x) {
    for (const b of S.blocks) {
      const A = ST[b.a], B = ST[b.b], mx = (A.x + B.x) / 2, my = (A.y + B.y) / 2, pulse = 0.6 + 0.4 * Math.sin(R.time * 5);
      x.save(); x.strokeStyle = b.mode === 'wait' ? 'rgba(244,63,94,' + pulse + ')' : 'rgba(251,191,36,0.9)'; x.lineWidth = 5; x.setLineDash([10, 8]); x.lineDashOffset = -R.time * 20;
      x.beginPath(); x.moveTo(A.x, A.y); x.lineTo(B.x, B.y); x.stroke(); x.setLineDash([]);
      if (b.mode === 'detour') { x.strokeStyle = 'rgba(251,191,36,0.55)'; x.lineWidth = 3; x.setLineDash([4, 6]); const nx = -(B.y - A.y), ny = B.x - A.x, l = Math.hypot(nx, ny) || 1; x.beginPath(); x.moveTo(A.x, A.y); x.quadraticCurveTo(mx + nx / l * 70, my + ny / l * 70, B.x, B.y); x.stroke(); x.setLineDash([]); }
      x.fillStyle = '#f43f5e'; R.rr(x, mx - 20, my - 14, 40, 28, 6); x.fill(); x.fillStyle = '#fff'; x.font = '18px system-ui'; x.textAlign = 'center'; x.fillText('🚧', mx, my + 6);
      const left = Math.max(0, Math.ceil(b.until - S.t)); x.font = '800 12px system-ui'; x.fillStyle = '#fecdd3'; x.fillText(left + ' min', mx, my + 30);
      x.restore();
    }
  },
  waiting(x) {
    for (const k in S.served) {
      const w = S.wait[k] || 0; if (w < 6) continue; const p = ST[k], h = Math.min(60, w * 0.8), col = w > 60 ? '#f43f5e' : w > 30 ? '#f59e0b' : '#22c55e';
      const X = p.x - 22, Y = p.y - 10;
      x.fillStyle = 'rgba(6,7,18,0.7)'; R.rr(x, X - 4, Y - h - 4, 10, h + 4, 3); x.fill();
      const g = x.createLinearGradient(0, Y - h, 0, Y); g.addColorStop(0, col); g.addColorStop(1, 'rgba(255,255,255,0.2)'); x.fillStyle = g; R.rr(x, X - 2, Y - h - 2, 6, h, 3); x.fill();
      if (w > 30) { x.font = '800 12px system-ui'; x.textAlign = 'center'; x.fillStyle = col; x.fillText(Math.round(w), X + 1, Y - h - 10); }
    }
  },
  busCol(b) { return b.st === 'defect' ? '#f43f5e' : b.late > 6 ? '#f43f5e' : b.late > 3 ? '#f59e0b' : b.late > 1.2 ? '#fde047' : '#22c55e'; },
  buses(x, ui) {
    for (const b of S.buses) {
      const L = LINES[b.L], sel = ui && ui.selBus === b, blink = Math.sin(R.time * 8) > 0;
      x.save(); x.translate(b.x, b.y); x.rotate(b.ang || 0);
      const len = b.veh === 'gelenk' ? 34 : 26, wd = 13;
      // Verspätungs-Halo
      const hc = R.busCol(b); x.globalAlpha = b.late > 3 || b.st === 'defect' ? 0.55 + 0.3 * Math.sin(R.time * 6) : 0.35;
      x.fillStyle = hc; R.rr(x, -len / 2 - 5, -wd / 2 - 5, len + 10, wd + 10, 10); x.fill(); x.globalAlpha = 1;
      x.fillStyle = 'rgba(0,0,0,0.5)'; R.rr(x, -len / 2 + 2, -wd / 2 + 3, len, wd, 5); x.fill();
      x.fillStyle = b.st === 'defect' && blink ? '#7f1d1d' : L.c; R.rr(x, -len / 2, -wd / 2, len, wd, 5); x.fill();
      if (b.kind === 'reserve') { x.strokeStyle = '#fde047'; x.lineWidth = 2; x.setLineDash([4, 3]); R.rr(x, -len / 2, -wd / 2, len, wd, 5); x.stroke(); x.setLineDash([]); }
      else { x.strokeStyle = 'rgba(255,255,255,0.85)'; x.lineWidth = 1.5; R.rr(x, -len / 2, -wd / 2, len, wd, 5); x.stroke(); }
      x.fillStyle = 'rgba(15,23,42,0.75)'; x.fillRect(len / 2 - 6, -wd / 2 + 2, 3, wd - 4);
      if (b.veh === 'gelenk') { x.fillStyle = 'rgba(0,0,0,0.35)'; x.fillRect(-2, -wd / 2, 3, wd); }
      // Auslastung als helle Füllung
      x.fillStyle = 'rgba(255,255,255,0.55)'; x.fillRect(-len / 2 + 3, -1.5, (len - 10) * Math.min(1, b.load / b.cap), 3);
      // Scheinwerfer nachts
      if (R.night > 0.3) { const lg = x.createRadialGradient(len / 2, 0, 0, len / 2, 0, 40); lg.addColorStop(0, 'rgba(255,248,220,' + (0.35 * R.night).toFixed(2) + ')'); lg.addColorStop(1, 'rgba(255,248,220,0)'); x.fillStyle = lg; x.beginPath(); x.moveTo(len / 2, 0); x.arc(len / 2, 0, 40, -0.45, 0.45); x.closePath(); x.fill(); }
      x.restore();
      if (b.st === 'defect' || (b.st === 'hold' && b.holdT > 1e5)) { x.font = '18px system-ui'; x.textAlign = 'center'; x.fillText(b.st === 'defect' ? '⚠️' : '⏸', b.x, b.y - 18); }
      if (sel) {
        const r = 26 + Math.sin(R.time * 6) * 3; x.strokeStyle = '#fff'; x.lineWidth = 2.5; x.beginPath(); x.arc(b.x, b.y, r, 0, 7); x.stroke();
        for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + R.time; x.beginPath(); x.moveTo(b.x + Math.cos(a) * (r + 4), b.y + Math.sin(a) * (r + 4)); x.lineTo(b.x + Math.cos(a) * (r + 12), b.y + Math.sin(a) * (r + 12)); x.stroke(); }
      }
    }
    // Wagennummern, wenn wenig los ist: nur bei Auswahl/Verspätung
    x.font = '800 11px system-ui'; x.textAlign = 'center';
    for (const b of S.buses) if (b.late > 4 || b.st === 'defect' || (ui && ui.selBus === b)) { const t = (b.late > 0.5 ? '+' + Math.round(b.late) : '') ; if (!t) continue; x.fillStyle = 'rgba(6,7,18,0.85)'; R.rr(x, b.x + 12, b.y - 26, 30, 16, 5); x.fill(); x.fillStyle = R.busCol(b); x.fillText(t, b.x + 27, b.y - 14); }
  },
  // Verkehrsmeister im Außendienst: gelbes Auto mit Rundumleuchte
  adCars(x) {
    for (const u of S.ad) {
      const mv = u.ph === 'drive' || u.ph === 'back', ang = mv ? Math.atan2(u.ty - u.fy, u.tx - u.fx) : 0, on = u.ph === 'drive' || u.ph === 'fix';
      x.save(); x.translate(u.x, u.y);
      if (on) { const a = 0.35 + 0.35 * Math.sin(R.time * 10); const g = x.createRadialGradient(0, 0, 0, 0, 0, 26); g.addColorStop(0, 'rgba(251,146,60,' + a.toFixed(2) + ')'); g.addColorStop(1, 'rgba(251,146,60,0)'); x.fillStyle = g; x.beginPath(); x.arc(0, 0, 26, 0, 7); x.fill(); }
      x.rotate(ang); x.fillStyle = 'rgba(0,0,0,0.5)'; R.rr(x, -8, -4, 18, 11, 3); x.fill();
      x.fillStyle = '#facc15'; R.rr(x, -9, -5.5, 18, 11, 3); x.fill(); x.strokeStyle = '#111'; x.lineWidth = 1; x.stroke();
      x.fillStyle = 'rgba(15,23,42,0.8)'; x.fillRect(3, -4, 3, 8);
      x.fillStyle = on && Math.sin(R.time * 14) > 0 ? '#fb923c' : '#7c2d12'; x.fillRect(-2, -2, 4, 4);
      x.restore();
      if (u.ph === 'fix') { x.font = '16px system-ui'; x.textAlign = 'center'; x.fillText('🔧', u.x, u.y - 14); }
    }
  },
  markers(x, ui) {
    for (const i of S.inc.concat(INFO.on() ? S.tasks.filter(t => t.stop || t.seg) : [])) {
      const p = INC.pos(i), sel = ui && ui.selInc === i, col = i.urg >= 3 ? '#f43f5e' : i.urg === 2 ? '#f59e0b' : '#38bdf8';
      const ph = (R.time * 1.2 + i.id * 0.3) % 1;
      x.strokeStyle = col; x.globalAlpha = 1 - ph; x.lineWidth = 3; x.beginPath(); x.arc(p.x, p.y, 16 + ph * (sel ? 70 : 44), 0, 7); x.stroke(); x.globalAlpha = 1;
      x.fillStyle = 'rgba(6,7,18,0.85)'; x.beginPath(); x.arc(p.x, p.y - 40, 19, 0, 7); x.fill(); x.strokeStyle = col; x.lineWidth = 2.5; x.stroke();
      x.beginPath(); x.moveTo(p.x, p.y - 21); x.lineTo(p.x, p.y - 10); x.stroke();
      x.font = '20px system-ui'; x.textAlign = 'center'; x.fillText(i.ic, p.x, p.y - 33);
      if (sel) { x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 1.5; x.setLineDash([6, 6]); x.beginPath(); x.arc(p.x, p.y, 58, 0, 7); x.stroke(); x.setLineDash([]); }
    }
  },
  // Linie vom ausgewählten Ereignis zur Meldungskarte rechts (Leitstand-Optik)
  link(x, ui) {
    if (!ui || !ui.selInc || !ui.cardY) return;
    const p = INC.pos(ui.selInc), X0 = MAPR.x + p.x, Y0 = MAPR.y + p.y - 40, X1 = 1372, Y1 = ui.cardY;
    const g = x.createLinearGradient(X0, 0, X1, 0); g.addColorStop(0, 'rgba(255,255,255,0.0)'); g.addColorStop(0.3, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(167,139,250,0.8)');
    x.strokeStyle = g; x.lineWidth = 1.5; x.setLineDash([3, 5]); x.lineDashOffset = -R.time * 30; x.beginPath(); x.moveTo(X0 + 20, Y0); x.lineTo(1350, Y0); x.lineTo(X1, Y1); x.stroke(); x.setLineDash([]);
  },
  fx(x) {
    S.fx = S.fx.filter(f => (f.t += 1 / 60) < f.d);
    for (const f of S.fx) { const k = f.t / f.d; x.globalAlpha = 1 - k; x.font = '800 16px system-ui'; x.textAlign = 'center'; x.fillStyle = f.c || '#fde68a'; x.fillText(f.txt, f.x, f.y - k * 34); x.globalAlpha = 1; }
  },
  weather(x) {
    const w = S.weather; if (w === 'klar') return;
    if (!R.flakes) R.flakes = Array.from({ length: 140 }, () => ({ x: Math.random() * MW, y: Math.random() * MH, s: 0.5 + Math.random() }));
    if (w === 'schnee' || w === 'eis') { x.fillStyle = 'rgba(255,255,255,0.75)'; for (const f of R.flakes) { f.y += f.s * 0.9; f.x += Math.sin(R.time + f.y / 50) * 0.4; if (f.y > MH) { f.y = -5; f.x = Math.random() * MW; } x.beginPath(); x.arc(f.x, f.y, 1.2 + f.s, 0, 7); x.fill(); } }
    if (w === 'eis' || S.t < S.slowUntil) { x.fillStyle = 'rgba(186,230,253,' + (0.05 + 0.03 * Math.sin(R.time)).toFixed(3) + ')'; x.fillRect(0, 0, MW, MH); }
    if (w === 'regen') { x.strokeStyle = 'rgba(186,230,253,0.3)'; x.lineWidth = 1; for (const f of R.flakes) { f.y += 9 * f.s; if (f.y > MH) { f.y = -10; f.x = Math.random() * MW; } x.beginPath(); x.moveTo(f.x, f.y); x.lineTo(f.x - 3, f.y + 12); x.stroke(); } }
  },
  scan(x) {
    if (!R.scanP) { const c = document.createElement('canvas'); c.width = 4; c.height = 4; const q = c.getContext('2d'); q.fillStyle = 'rgba(255,255,255,0.025)'; q.fillRect(0, 0, 4, 1); R.scanP = x.createPattern(c, 'repeat'); }
    x.fillStyle = R.scanP; x.fillRect(0, 0, MW, MH);
    const y = (R.time * 60) % (MH + 200) - 100, g = x.createLinearGradient(0, y - 80, 0, y + 80); g.addColorStop(0, 'rgba(124,58,237,0)'); g.addColorStop(0.5, 'rgba(124,58,237,0.05)'); g.addColorStop(1, 'rgba(124,58,237,0)'); x.fillStyle = g; x.fillRect(0, y - 80, MW, 160);
    const v = x.createRadialGradient(MW / 2, MH / 2, MH * 0.45, MW / 2, MH / 2, MW * 0.7); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,0.45)'); x.fillStyle = v; x.fillRect(0, 0, MW, MH);
  },
  // Bildschirm- zu Kartenkoordinaten
  toMap(cx, cy) { const s = R.scale, dpr = Math.min(2, window.devicePixelRatio || 1); return { x: (cx * dpr - R.ox) / s - MAPR.x, y: (cy * dpr - R.oy) / s - MAPR.y }; },
  pop(txt, x, y, c) { S.fx.push({ txt, x, y, c, t: 0, d: 1.6 }); },
};
