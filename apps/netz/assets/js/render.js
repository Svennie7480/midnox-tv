// midnox Netz – Darstellung (Canvas 2D, Neon-Look, Tag/Nacht)
'use strict';
const R = {
  cv: null, x: null, bg: null, sc: 1, ox: 0, oy: 0, time: 0,
  init(cv) { R.cv = cv; R.x = cv.getContext('2d'); R.resize(); window.addEventListener('resize', R.resize); },
  resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2), w = window.innerWidth, h = window.innerHeight;
    const pw = Math.min(1920, Math.round(w * dpr)), ph = Math.round(pw * h / w);
    R.cv.width = pw; R.cv.height = ph; R.cv.style.width = w + 'px'; R.cv.style.height = h + 'px';
    R.sc = Math.min(pw / W, ph / H); R.ox = (pw - W * R.sc) / 2; R.oy = (ph - H * R.sc) / 2;
    R.bg = null;
  },
  toWorld(cx, cy) { const dpr = R.cv.width / R.cv.clientWidth, c = R.cam || { x: W / 2, y: H / 2, z: 1 }; const vx = (cx * dpr - R.ox) / R.sc, vy = (cy * dpr - R.oy) / R.sc; return { x: (vx - W / 2) / c.z + c.x, y: (vy - H / 2) / c.z + c.y }; },
  toScreen(p) { const dpr = R.cv.width / R.cv.clientWidth, c = R.cam || { x: W / 2, y: H / 2, z: 1 }; return { x: (((p.x - c.x) * c.z + W / 2) * R.sc + R.ox) / dpr, y: (((p.y - c.y) * c.z + H / 2) * R.sc + R.oy) / dpr }; },
  // Kamera gleitet weich zum Ziel; k gleicht die Größe von Haltestellen & Bussen beim Herauszoomen etwas aus
  camStep() {
    const t = G.camTarget();
    if (!R.cam || R.camMap !== G.mapId || R.camReset) { R.cam = { x: t.x, y: t.y, z: t.z }; R.camMap = G.mapId; R.camReset = false; }
    else { R.cam.x += (t.x - R.cam.x) * 0.04; R.cam.y += (t.y - R.cam.y) * 0.04; R.cam.z += (t.z - R.cam.z) * 0.04; }
    R.k = R.cam.z < 1 ? Math.pow(1 / R.cam.z, 0.6) : 1;
  },
  // ---------- statischer Hintergrund (einmal zeichnen)
  drawBg() {
    const W = G.W, H = G.H, TOP = 0, BOT = 0; const c = document.createElement('canvas'); c.width = W; c.height = H; const x = c.getContext('2d');
    const TH = G.map.theme, WC = (TH && TH.water) || { glow: 'rgba(56,189,248,0.10)', sh: '#38bdf8', edge: '#123a5c', mid: '#164a72', deep: 'rgba(10,40,72,0.55)', dash: 'rgba(125,211,252,0.10)', lake0: '#0e3354', lake1: '#1d5a86', label: 'rgba(125,211,252,0.35)' };
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, TH ? TH.ground[0] : '#0c0b1f'); g.addColorStop(1, TH ? TH.ground[1] : '#151233'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // Straßenraster, leicht verdreht und unregelmäßig – wie ein Stadtplan
    let seed = G.mapId === 'hamburg' ? 7 : 3; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
    if (TH) R.decor(x, rnd); else R.city(x, rnd);
    // Parks
    for (let i = 0; i < (G.map.parks || TH ? 0 : 9); i++) { const px = 120 + rnd() * (W - 240), py = TOP + 40 + rnd() * (H - TOP - BOT - 80); if (G.inWater({ x: px, y: py }, 80)) continue; const rg = x.createRadialGradient(px, py, 0, px, py, 70 + rnd() * 60); rg.addColorStop(0, 'rgba(34,197,94,0.10)'); rg.addColorStop(1, 'rgba(34,197,94,0)'); x.fillStyle = rg; x.beginPath(); x.arc(px, py, 130, 0, 7); x.fill(); }
    const ex = R.extra && R.extra[G.mapId];
    if (ex && ex.under) ex.under(x);
    // Wasser
    const water = (w, col, blur) => { x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.strokeStyle = col; x.lineWidth = w; if (blur) { x.shadowColor = WC.sh; x.shadowBlur = blur; } return x; };
    for (const w of G.map.water) {
      const path = () => { x.beginPath(); x.moveTo(w.pts[0][0], w.pts[0][1]); if (w.sharp) { for (let i = 1; i < w.pts.length; i++) x.lineTo(w.pts[i][0], w.pts[i][1]); return; } for (let i = 1; i < w.pts.length - 1; i++) { const mx = (w.pts[i][0] + w.pts[i + 1][0]) / 2, my = (w.pts[i][1] + w.pts[i + 1][1]) / 2; x.quadraticCurveTo(w.pts[i][0], w.pts[i][1], mx, my); } const L = w.pts[w.pts.length - 1]; x.lineTo(L[0], L[1]); };
      water(w.w + 16, WC.glow, 30); if (w.sharp) x.lineJoin = 'miter'; path(); x.stroke(); x.restore();
      water(w.w, WC.edge, 0); if (w.sharp) { x.lineJoin = 'miter'; x.lineCap = 'butt'; } path(); x.stroke(); x.restore();
      water(Math.max(6, w.w - 18), WC.mid, 0); if (w.sharp) { x.lineJoin = 'miter'; x.lineCap = 'butt'; } path(); x.stroke(); x.restore();
      if (w.w > 40) { water(w.w * 0.5, WC.deep, 0); if (w.sharp) { x.lineJoin = 'miter'; x.lineCap = 'butt'; } path(); x.stroke(); x.restore(); }
      water(Math.max(4, w.w - 18), 'rgba(0,0,0,0)', 0); x.strokeStyle = WC.dash; x.lineWidth = 2; x.setLineDash([2, 10]); if (w.sharp) { x.lineJoin = 'miter'; x.lineCap = 'butt'; } path(); x.stroke(); x.restore();
    }
    for (const l of G.map.lakes) { x.save(); x.shadowColor = WC.sh; x.shadowBlur = 30; x.fillStyle = WC.edge; x.beginPath(); x.ellipse(l.x, l.y, l.rx, l.ry, 0, 0, 7); x.fill(); x.restore(); { const g = x.createRadialGradient(l.x, l.y, 0, l.x, l.y, Math.max(l.rx, l.ry)); g.addColorStop(0, WC.lake0); g.addColorStop(0.75, WC.mid); g.addColorStop(1, WC.lake1); x.save(); x.translate(l.x, l.y); x.scale(1, l.ry / l.rx); x.translate(-l.x, -l.y); x.fillStyle = g; x.beginPath(); x.arc(l.x, l.y, l.rx - 10, 0, 7); x.fill(); x.restore(); } x.strokeStyle = WC.dash; x.lineWidth = 2; x.setLineDash([2, 10]); x.beginPath(); x.ellipse(l.x, l.y, l.rx - 22, l.ry - 22, 0, 0, 7); x.stroke(); x.setLineDash([]); }
    // Gewässernamen
    x.font = 'italic 600 22px system-ui, sans-serif'; x.fillStyle = WC.label; x.textAlign = 'center';
    for (const w of G.map.water) { const p = w.pts[Math.floor(w.pts.length / 2) - 1], q = w.pts[Math.floor(w.pts.length / 2)]; x.save(); x.translate((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); let a = Math.atan2(q[1] - p[1], q[0] - p[0]); if (a > Math.PI / 2) a -= Math.PI; if (a < -Math.PI / 2) a += Math.PI; x.rotate(a); x.fillText(w.name.toUpperCase().split('').join(' '), 0, 7); x.restore(); }
    for (const l of G.map.lakes) x.fillText(l.name.toUpperCase(), l.x, l.y + 7);
    if (ex && ex.over) ex.over(x);
    R.bg = c;
  },
  // ---------- Formen
  shape(x, t, cx, cy, r) {
    x.beginPath();
    switch (t) {
      case 0: x.arc(cx, cy, r, 0, Math.PI * 2); break;
      case 1: for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 3; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r * 1.2, cy + Math.sin(a) * r * 1.2 + r * 0.15); } x.closePath(); break;
      case 2: x.rect(cx - r * 0.88, cy - r * 0.88, r * 1.76, r * 1.76); break;
      case 3: for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, rr = i % 2 ? r * 0.5 : r * 1.2; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } x.closePath(); break;
      case 4: x.moveTo(cx, cy - r * 1.2); x.lineTo(cx + r, cy); x.lineTo(cx, cy + r * 1.2); x.lineTo(cx - r, cy); x.closePath(); break;
      case 5: { const a = r * 0.38, b = r; x.moveTo(cx - a, cy - b); x.lineTo(cx + a, cy - b); x.lineTo(cx + a, cy - a); x.lineTo(cx + b, cy - a); x.lineTo(cx + b, cy + a); x.lineTo(cx + a, cy + a); x.lineTo(cx + a, cy + b); x.lineTo(cx - a, cy + b); x.lineTo(cx - a, cy + a); x.lineTo(cx - b, cy + a); x.lineTo(cx - b, cy - a); x.lineTo(cx - a, cy - a); x.closePath(); break; }
      case 6: x.moveTo(cx, cy - r * 1.25); x.bezierCurveTo(cx + r * 1.1, cy - r * 0.1, cx + r * 0.9, cy + r, cx, cy + r); x.bezierCurveTo(cx - r * 0.9, cy + r, cx - r * 1.1, cy - r * 0.1, cx, cy - r * 1.25); break;
      case 7: for (let i = 0; i < 5; i++) { const a = -Math.PI / 2 + i * Math.PI * 2 / 5; x[i ? 'lineTo' : 'moveTo'](cx + Math.cos(a) * r * 1.1, cy + Math.sin(a) * r * 1.1); } x.closePath(); break;
    }
  },
  // ---------- Bild
  frame(ui) {
    const x = R.x; R.time += 1 / 60;
    if (!R.bg) R.drawBg();
    x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = '#07061a'; x.fillRect(0, 0, R.cv.width, R.cv.height);
    R.camStep(); const c = R.cam;
    x.setTransform(R.sc * c.z, 0, 0, R.sc * c.z, R.ox + R.sc * (W / 2 - c.x * c.z), R.oy + R.sc * (H / 2 - c.y * c.z));
    x.drawImage(R.bg, 0, 0);
    // Tageszeit: abends wärmer, nachts dunkler
    const TH = G.map.theme, dp = (G.t % DAY) / DAY; let night = 0.5 - 0.5 * Math.cos(dp * Math.PI * 2); if (TH && TH.night) night = 0.82 + 0.08 * Math.sin(R.time * 0.3); R.night = night;
    if (TH && TH.tint) { x.fillStyle = `rgba(${TH.tint[0] * (1 - night) | 0},${TH.tint[1] * (1 - night) * 0.6 | 0},${(TH.tint[2] * 0.5 + 60 * night) | 0},${0.04 + 0.3 * night})`; } else x.fillStyle = `rgba(${Math.round(40 + 60 * (1 - night))},${Math.round(20 + 10 * night)},${Math.round(80 + 40 * night)},${0.05 + 0.12 * night})`; x.fillRect(0, 0, G.W, G.H);
    if (R.lights && night > 0.3) { x.save(); x.globalCompositeOperation = 'lighter'; x.globalAlpha = Math.min(1, (night - 0.3) / 0.4) * (R.hq ? 0.95 : 0.8); x.drawImage(R.lights, 0, 0); x.restore(); }
    { const ex = R.extra && R.extra[G.mapId]; if (ex && ex.dyn) ex.dyn(x, night); }
    // Wasser glitzert
    x.save(); x.globalAlpha = TH && TH.lava ? 0.6 : 0.25; x.strokeStyle = (TH && TH.shim) || '#7dd3fc'; x.lineWidth = 2; x.setLineDash([6, 38]); x.lineDashOffset = -R.time * 14;
    for (const w of G.map.water) { x.beginPath(); x.moveTo(w.pts[0][0], w.pts[0][1]); for (let i = 1; i < w.pts.length; i++) x.lineTo(w.pts[i][0], w.pts[i][1]); x.stroke(); }
    x.restore();
    R.ambient(x, night, 0); R.lines(x, ui); R.preview(x, ui); R.stops(x, ui); R.buses(x); R.events(x); R.fx(x); R.cursor(x, ui); R.weather(x); R.post(x, night);
  },
  lines(x) {
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (const l of G.lines) {
      if (!l.path || l.path.length < 2) continue;
      const col = LINE_COLORS[l.c];
      const tracePath = () => { x.beginPath(); x.moveTo(l.path[0].x, l.path[0].y); for (let i = 1; i < l.path.length; i++) x.lineTo(l.path[i].x, l.path[i].y); if (l.loop) x.closePath(); };
      const k = R.k; if (l.ferry) x.setLineDash([22 * k, 12 * k]);
      x.save(); x.translate(3 * k, 5 * k); x.globalAlpha = 0.45; x.strokeStyle = '#030210'; x.lineWidth = 14 * k; tracePath(); x.stroke(); x.restore();
      x.globalAlpha = 0.22 + 0.1 * (R.night || 0); x.strokeStyle = col; x.lineWidth = 26 * k; tracePath(); x.stroke();
      x.globalAlpha = 1; x.lineWidth = 11 * k; tracePath(); x.stroke();
      x.globalAlpha = 0.45; x.strokeStyle = '#ffffff'; x.lineWidth = 2 * k; tracePath(); x.stroke(); x.globalAlpha = 1; x.setLineDash([]);
      if (R.hq && !l.ferry) { x.globalAlpha = 0.55; x.strokeStyle = '#ffffff'; x.lineWidth = 4.5 * k; x.setLineDash([0.1, 46 * k]); x.lineDashOffset = -R.time * 38 * k - l.c * 13; tracePath(); x.stroke(); x.setLineDash([]); x.lineDashOffset = 0; x.globalAlpha = 1; }
      // Brücken: Geländer
      G.lineSegs(l).forEach(([a, b], i) => { if (!l.wet[i]) return; const A = G.stopById(a), B = G.stopById(b), m = { x: (A.x + B.x) / 2, y: (A.y + B.y) / 2 }; void m; });
      // Endstationen: T-Balken
      if (!l.loop) [0, 1].forEach(e => {
        const p = e ? l.path[l.path.length - 1] : l.path[0], q = e ? l.path[l.path.length - 2] : l.path[1];
        const a = Math.atan2(p.y - q.y, p.x - q.x), ex = p.x + Math.cos(a) * 34 * k, ey = p.y + Math.sin(a) * 34 * k;
        x.strokeStyle = col; x.lineWidth = 11 * k; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(ex, ey); x.stroke();
        x.lineWidth = 10 * k; x.beginPath(); x.moveTo(ex - Math.sin(a) * 15 * k, ey + Math.cos(a) * 15 * k); x.lineTo(ex + Math.sin(a) * 15 * k, ey - Math.cos(a) * 15 * k); x.stroke();
      });
    }
    // Brückensymbole über dem Wasser
    for (const l of G.lines) G.lineSegs(l).forEach(([a, b], i) => {
      if (!l.wet[i] || l.ferry) return; const pts = G.bend(G.stopById(a), G.stopById(b));
      for (let k = 1; k < pts.length; k++) for (let s = 0; s <= 30; s++) { const p = { x: pts[k - 1].x + (pts[k].x - pts[k - 1].x) * s / 30, y: pts[k - 1].y + (pts[k].y - pts[k - 1].y) * s / 30 }; if (G.inWater(p, -6)) { x.fillStyle = 'rgba(255,255,255,0.85)'; x.beginPath(); x.arc(p.x, p.y, 2.2, 0, 7); x.fill(); } }
    });
  },
  preview(x, ui) {
    if (!ui.draw) return;
    const l = ui.draw.line, endId = ui.draw.end === 0 ? l.stops[0] : l.stops[l.stops.length - 1], A = G.stopById(endId), B = ui.dragPt || ui.cur;
    if (!A || !B || A === B) return;
    const pts = G.bend(A, B), wet = G.wet(pts), bad = wet && G.freeBridges <= 0;
    x.save(); x.lineCap = 'round'; x.lineJoin = 'round'; x.setLineDash([18, 14]); x.lineDashOffset = -R.time * 40;
    x.strokeStyle = bad ? '#ef4444' : LINE_COLORS[l.c]; x.globalAlpha = 0.85; x.lineWidth = 10 * R.k;
    x.beginPath(); x.moveTo(pts[0].x, pts[0].y); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i].x, pts[i].y); x.stroke();
    x.restore();
    if (wet) { const m = pts[1] || pts[0]; x.font = '700 22px system-ui'; x.textAlign = 'center'; x.fillStyle = bad ? '#fca5a5' : '#e0f2fe'; x.fillText(bad ? 'Keine Brücke frei' : '🌉 Brücke (' + G.freeBridges + ' frei)', (pts[0].x + pts[pts.length - 1].x) / 2, (pts[0].y + pts[pts.length - 1].y) / 2 - 22); }
  },
  stops(x, ui) {
    for (const s of G.stops) {
      x.save(); x.translate(s.x, s.y); x.scale(R.k, R.k);
      const age = G.t - s.born, pop = Math.max(0, Math.min(1, age / 0.5)), r = 17 * (pop < 1 ? 0.6 + 0.6 * Math.sin(pop * Math.PI / 2) : 1);
      // Überfüllung: roter Ring
      if (s.over > 0) {
        const f = s.over / (G.overT || 40), pulse = 0.6 + 0.4 * Math.sin(R.time * (6 + f * 10));
        x.save(); x.globalAlpha = 0.25 * pulse; x.fillStyle = '#ef4444'; x.beginPath(); x.arc(0, 0, 40 + f * 30, 0, 7); x.fill(); x.restore();
        x.strokeStyle = '#ef4444'; x.lineWidth = 6; x.lineCap = 'round'; x.beginPath(); x.arc(0, 0, 32, -Math.PI / 2, -Math.PI / 2 + f * Math.PI * 2); x.stroke();
      }
      if (s.hub) { x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 28, 0, 7); x.stroke(); }
      if (s.name) { const gl = R._gold || (R._gold = R.sprite(48, [[0, 'rgba(253,230,138,0.35)'], [1, 'rgba(253,230,138,0)']])); x.globalAlpha = 0.6 + 0.3 * Math.sin(R.time * 2 + s.id); x.drawImage(gl, -48, -48); x.globalAlpha = 1; }
      x.save(); x.translate(3, 5); x.fillStyle = 'rgba(3,2,16,0.55)'; R.shape(x, s.type, 0, 0, r + 2); x.fill(); x.restore();
      x.fillStyle = '#100e26'; x.strokeStyle = s.name ? '#fde68a' : '#f5f3ff'; x.lineWidth = 5;
      R.shape(x, s.type, 0, 0, r); x.fill(); x.stroke();
      x.save(); R.shape(x, s.type, 0, 0, r - 4); x.clip(); x.fillStyle = 'rgba(167,139,250,0.22)'; x.beginPath(); x.arc(-r * 0.5, -r * 0.6, r * 0.9, 0, 7); x.fill(); x.restore();
      if (s.name) { x.font = '800 19px system-ui, sans-serif'; x.textAlign = 'center'; x.lineWidth = 7; x.lineJoin = 'round'; x.strokeStyle = 'rgba(5,4,18,0.95)'; x.strokeText(s.name, 0, 0 + 40); x.fillStyle = '#fde68a'; x.fillText(s.name, 0, 0 + 40); }
      // Wartende als kleine Formen
      const n = s.pax.length, per = 6;
      if (n) { const rows = Math.ceil(n / per), cols = Math.min(n, per); x.fillStyle = 'rgba(7,6,26,0.62)'; R.rr(x, 21, -25, cols * 15 + 3, rows * 15 + 3, 8); x.fill(); }
      for (let i = 0; i < n; i++) {
        const row = Math.floor(i / per), col = i % per, px = 0 + 30 + col * 15, py = 0 - 16 + row * 15;
        x.fillStyle = i >= s.cap ? '#fca5a5' : '#e9e7ff'; R.shape(x, s.pax[i].to, px, py, 5); x.fill();
      }
      x.restore();
    }
  },
  buses(x) {
    for (const l of G.lines) for (const b of l.buses) {
      if (!l.path) continue;
      const v = VEH[b.v] || VEH.solo, col = LINE_COLORS[l.c], len = v.len, wd = b.v === 'mini' ? 18 : b.v === 'doppel' ? 26 : b.v === 'tram' ? 20 : 22;
      x.save(); x.translate(b.x, b.y); x.rotate(b.ang); x.scale(R.k, R.k);
      // Scheinwerfer
      const fwd = b.dir >= 0 || l.loop ? 1 : -1;
      { const sx = 4 * Math.cos(b.ang) + 6 * Math.sin(b.ang), sy = -4 * Math.sin(b.ang) + 6 * Math.cos(b.ang); x.fillStyle = 'rgba(3,2,16,0.5)'; if (b.v === 'faehre') { x.beginPath(); x.ellipse(sx, sy, len / 2 + 4, wd / 2 + 2, 0, 0, 7); x.fill(); } else { R.rr(x, -len / 2 + sx, -wd / 2 + sy, len, wd, 6); x.fill(); } }
      const nl = R.night || 0, hl = 46 + nl * 22;
      const lg = x.createRadialGradient(fwd * len / 2, 0, 0, fwd * len / 2, 0, hl); lg.addColorStop(0, 'rgba(255,248,220,' + (0.25 + 0.22 * nl).toFixed(2) + ')'); lg.addColorStop(1, 'rgba(255,248,220,0)');
      x.fillStyle = lg; x.beginPath(); x.moveTo(fwd * len / 2, 0); x.arc(fwd * len / 2, 0, hl, fwd > 0 ? -0.45 : Math.PI - 0.45, fwd > 0 ? 0.45 : Math.PI + 0.45); x.closePath(); x.fill();
      const TH = G.map.theme, tv = TH && TH.veh && b.v !== 'faehre' && R.vehs[TH.veh];
      if (tv) tv(x, len, wd, col, b, nl);
      x.fillStyle = col; x.shadowColor = b.v === 'ebus' ? '#2dd4bf' : col; x.shadowBlur = tv ? 0 : 14;
      if (tv) {}
      else if (b.v === 'faehre') { x.shadowBlur = 0; x.fillStyle = '#f8fafc'; x.beginPath(); x.moveTo(-len / 2, -wd / 2); x.lineTo(len / 2 - 8, -wd / 2); x.lineTo(len / 2, 0); x.lineTo(len / 2 - 8, wd / 2); x.lineTo(-len / 2, wd / 2); x.closePath(); x.fill(); x.fillStyle = col; x.fillRect(-len / 2, -3, len - 6, 6); x.strokeStyle = 'rgba(224,242,254,0.5)'; x.lineWidth = 2; x.beginPath(); x.moveTo(-len / 2 - 4, -wd / 2); x.lineTo(-len / 2 - 22, -wd / 2 - 6); x.moveTo(-len / 2 - 4, wd / 2); x.lineTo(-len / 2 - 22, wd / 2 + 6); x.stroke(); }
      else if (b.v === 'tram') { R.rr(x, -len / 2, -wd / 2, len / 2 - 2, wd, 7); x.fill(); R.rr(x, 2, -wd / 2, len / 2 - 2, wd, 7); x.fill(); x.shadowBlur = 0; x.fillStyle = 'rgba(0,0,0,0.4)'; x.fillRect(-2, -wd / 2 + 3, 4, wd - 6); x.strokeStyle = '#e2e8f0'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(-12, 0); x.lineTo(-4, -wd / 2 - 7); x.lineTo(6, -wd / 2 - 7); x.stroke(); }
      else { R.rr(x, -len / 2, -wd / 2, len, wd, b.v === 'mini' ? 5 : 6); x.fill(); x.shadowBlur = 0; }
      if (b.v !== 'faehre' && !tv) { const hg = x.createLinearGradient(0, -wd / 2, 0, wd / 2); hg.addColorStop(0, 'rgba(255,255,255,0.32)'); hg.addColorStop(0.45, 'rgba(255,255,255,0)'); hg.addColorStop(1, 'rgba(0,0,0,0.22)'); x.fillStyle = hg; R.rr(x, -len / 2, -wd / 2, len, wd, 6); x.fill();
        x.fillStyle = 'rgba(15,23,42,0.75)'; R.rr(x, fwd > 0 ? len / 2 - 7 : -len / 2 + 2, -wd / 2 + 3, 5, wd - 6, 2); x.fill();
        x.fillStyle = nl > 0.3 ? '#ff2d55' : 'rgba(255,45,85,0.7)'; const tx = fwd > 0 ? -len / 2 : len / 2 - 3; x.fillRect(tx, -wd / 2 + 1, 3, 4); x.fillRect(tx, wd / 2 - 5, 3, 4);
        if (nl > 0.3) { x.globalAlpha = nl * 0.5; const tg = R._tail || (R._tail = R.sprite(16, [[0, 'rgba(255,45,85,0.9)'], [1, 'rgba(255,45,85,0)']])); x.drawImage(tg, tx - 14, -wd / 2 - 11); x.drawImage(tg, tx - 14, wd / 2 - 21); x.globalAlpha = 1; } }
      if (b.v === 'gelenk' && !tv) { x.strokeStyle = 'rgba(0,0,0,0.4)'; x.lineWidth = 3; x.beginPath(); x.moveTo(2, -wd / 2); x.lineTo(2, wd / 2); x.stroke(); }
      if (b.v === 'doppel' && !tv) { x.fillStyle = 'rgba(0,0,0,0.25)'; x.fillRect(-len / 2 + 3, -wd / 2 + 3, len - 6, 5); x.fillRect(-len / 2 + 3, wd / 2 - 8, len - 6, 5); }
      if (b.v === 'ebus' && !tv) { x.fillStyle = '#ecfeff'; x.beginPath(); x.moveTo(-fwd * len / 2 + fwd * 4, -5); x.lineTo(-fwd * len / 2 + fwd * 9, -1); x.lineTo(-fwd * len / 2 + fwd * 6, -1); x.lineTo(-fwd * len / 2 + fwd * 10, 6); x.lineTo(-fwd * len / 2 + fwd * 4, 1); x.lineTo(-fwd * len / 2 + fwd * 7, 1); x.closePath(); x.fill(); }
      // Fahrgäste im Fahrzeug, zwei Reihen
      x.fillStyle = '#ffffff';
      const cols = Math.max(2, Math.ceil(v.cap / 2)), x0 = -len / 2 + 6, step = (len - 12) / (cols - 1);
      b.pax.forEach((p, i) => { const c = i % cols, r = Math.floor(i / cols); R.shape(x, p.to, x0 + c * step, r ? 4.5 : -4.5, v.cap > 12 ? 2.8 : 3.3); x.fill(); });
      x.restore();
    }
  },
  // Wetter über dem ganzen Bild (Bildschirmkoordinaten)
  weather(x) {
    const k0 = G.wx ? G.wx.k : 'klar', k = k0 === 'polar' ? 'schnee' : k0 === 'spuk' ? 'nebel' : k0, cw = R.cv.width, ch = R.cv.height, t = R.time;
    R.wxA = R.wxA || {}; for (const w of ['regen', 'schnee', 'nebel', 'sturm', 'wolken']) R.wxA[w] = (R.wxA[w] || 0) + ((k === w ? 1 : 0) - (R.wxA[w] || 0)) * 0.02;
    x.setTransform(1, 0, 0, 1, 0, 0);
    const A = R.wxA, sc = cw / 1920;
    if (A.wolken + A.regen + A.sturm > 0.02) { x.fillStyle = `rgba(10,10,30,${0.12 * (A.wolken + A.regen + A.sturm * 1.5)})`; x.fillRect(0, 0, cw, ch); }
    const rain = A.regen + A.sturm * 1.6;
    if (rain > 0.03) {
      if (!R.drops) R.drops = Array.from({ length: 220 }, () => ({ x: Math.random(), y: Math.random(), s: 0.6 + Math.random() * 0.6 }));
      const dust = G.map.theme && G.map.theme.dust; x.strokeStyle = dust ? `rgba(180,120,60,${0.45 * Math.min(1, rain)})` : `rgba(186,230,253,${0.35 * Math.min(1, rain)})`; x.lineWidth = 1.4 * sc; x.beginPath();
      const n = Math.floor(R.drops.length * Math.min(1, rain / 1.6) + 40 * Math.min(1, rain));
      for (let i = 0; i < Math.min(n, R.drops.length); i++) { const d = R.drops[i]; d.y += 0.022 * d.s * (1 + A.sturm); d.x += 0.004 * (1 + A.sturm * 2); if (d.y > 1) { d.y = -0.05; d.x = Math.random(); } if (d.x > 1) d.x -= 1; const px = d.x * cw, py = d.y * ch; x.moveTo(px, py); x.lineTo(px - (5 + A.sturm * 8) * sc, py - 18 * sc * d.s); }
      x.stroke();
      if (A.sturm > 0.5) { if (!R.flashT || t > R.flashT + 6 + Math.random() * 6) { if (Math.random() < 0.01) { R.flashT = t; if (window.SND && SND.thunder) SND.thunder(); } } if (R.flashT && t - R.flashT < 0.25) { x.fillStyle = `rgba(255,255,255,${0.35 * (1 - (t - R.flashT) / 0.25)})`; x.fillRect(0, 0, cw, ch); } }
    }
    if (A.schnee > 0.03) {
      if (!R.flakes) R.flakes = Array.from({ length: 160 }, () => ({ x: Math.random(), y: Math.random(), s: 0.5 + Math.random(), p: Math.random() * 7 }));
      x.fillStyle = `rgba(255,255,255,${0.75 * A.schnee})`;
      for (const f of R.flakes) { f.y += 0.0016 * f.s; f.x += Math.sin(t + f.p) * 0.0006; if (f.y > 1) { f.y = -0.02; f.x = Math.random(); } x.beginPath(); x.arc(f.x * cw, f.y * ch, (1.2 + f.s * 1.6) * sc, 0, 7); x.fill(); }
      x.fillStyle = `rgba(226,232,240,${0.05 * A.schnee})`; x.fillRect(0, 0, cw, ch);
    }
    if (A.nebel > 0.03) {
      for (let i = 0; i < 4; i++) { const fx = ((t * 0.01 + i * 0.27) % 1.4 - 0.2) * cw, fy = (0.2 + i * 0.2) * ch; const g = x.createRadialGradient(fx, fy, 0, fx, fy, cw * 0.4); g.addColorStop(0, `rgba(203,213,225,${0.22 * A.nebel})`); g.addColorStop(1, 'rgba(203,213,225,0)'); x.fillStyle = g; x.fillRect(0, 0, cw, ch); }
    }
  },
  // Ereignis-Symbole an Haltestellen und Stau-Baken an Linien
  events(x) {
    for (const e of G.events || []) {
      if (e.k === 'surge') { const s = G.stopById(e.stop); if (!s) continue; const p = 0.5 + 0.5 * Math.sin(R.time * 4); x.save(); x.translate(s.x, s.y); x.scale(R.k, R.k); x.strokeStyle = `rgba(250,204,21,${0.4 + p * 0.4})`; x.lineWidth = 3; x.beginPath(); x.arc(0, 0, 40 + p * 6, 0, 7); x.stroke(); x.font = '30px system-ui'; x.textAlign = 'center'; x.fillText(e.ic, 0, -38); x.restore(); }
      if (e.k === 'jam') { const l = G.lines.find(q => q.c === e.line); if (!l || !l.path) continue; const m = G.at(l, l.len / 2); x.save(); x.translate(m.x, m.y); x.scale(R.k, R.k); x.font = '28px system-ui'; x.textAlign = 'center'; x.fillText('🚧', 0, -16); x.restore(); }
    }
  },
  rr(x, X, Y, w, h, r) { x.beginPath(); x.moveTo(X + r, Y); x.arcTo(X + w, Y, X + w, Y + h, r); x.arcTo(X + w, Y + h, X, Y + h, r); x.arcTo(X, Y + h, X, Y, r); x.arcTo(X, Y, X + w, Y, r); x.closePath(); },
  fx(x) {
    for (const f of G.fx) {
      const k = f.t / f.d;
      if (f.k === 'ring') { x.strokeStyle = f.c; x.globalAlpha = 1 - k; x.lineWidth = 4; x.beginPath(); x.arc(f.x, f.y, 20 + k * 70, 0, 7); x.stroke(); x.globalAlpha = 1; }
      if (f.k === 'pop') { x.globalAlpha = 1 - k; x.fillStyle = f.c; for (let i = 0; i < 6; i++) { const a = i / 6 * Math.PI * 2 + f.x; x.beginPath(); x.arc(f.x + Math.cos(a) * (14 + k * 34), f.y + Math.sin(a) * (14 + k * 34), Math.max(0.1, 3.5 * (1 - k)), 0, 7); x.fill(); } x.font = '800 ' + Math.round(20 * R.k) + 'px system-ui'; x.textAlign = 'center'; x.fillStyle = f.txt ? '#fde68a' : '#ffffff'; x.fillText(f.txt || '+1', f.x, f.y - 30 - k * 30); x.globalAlpha = 1; }
    }
  },
  cursor(x, ui) {
    const s = ui.cur; if (!s || ui.hideCursor) return;
    const p = 0.5 + 0.5 * Math.sin(R.time * 5);
    x.save(); x.strokeStyle = ui.draw ? LINE_COLORS[ui.draw.line.c] : '#c4b5fd'; x.lineWidth = 4; x.globalAlpha = 0.6 + 0.4 * p;
    x.setLineDash([10, 8]); x.lineDashOffset = -R.time * 20;
    x.beginPath(); x.arc(s.x, s.y, (34 + p * 4) * R.k, 0, 7); x.stroke(); x.restore();
  },
};
