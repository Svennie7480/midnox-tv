// midnox Netz – Grafik-Extras: Häuserblocks mit Schatten, Lichter bei Nacht, Wolkenschatten,
// Vögel, Flugzeuge, Wasserglitzern, Vignette. Alles Teure wird einmal vorgezeichnet.
'use strict';
Object.assign(R, {
  hq: (() => { try { return localStorage.getItem('netz_gfx') !== 'low'; } catch (e) { return true; } })(),
  setHq(on) { R.hq = on; try { localStorage.setItem('netz_gfx', on ? 'high' : 'low'); } catch (e) {} R.bg = null; },
  sprite(r, stops) {
    const c = document.createElement('canvas'); c.width = c.height = r * 2; const x = c.getContext('2d');
    const g = x.createRadialGradient(r, r, 0, r, r, r); stops.forEach(s => g.addColorStop(s[0], s[1])); x.fillStyle = g; x.fillRect(0, 0, r * 2, r * 2); return c;
  },
  // ---------- Stadt: Straßen, Häuser mit Schatten, Fenster- und Laternenlicht (getrennte Ebene für die Nacht)
  city(x, rnd) {
    const Wm = G.W, Hm = G.H, m = G.map, c = m.center || { x: Wm / 2, y: Hm / 2 };
    const lc = document.createElement('canvas'); lc.width = Wm; lc.height = Hm; const L = lc.getContext('2d');
    const lamp = R._lamp || (R._lamp = R.sprite(14, [[0, 'rgba(255,226,170,1)'], [0.18, 'rgba(255,200,120,0.55)'], [1, 'rgba(255,170,80,0)']]));
    // Bodenstruktur: weiche Flecken + feines Rauschen
    for (let i = 0; i < 14; i++) { const px = rnd() * Wm, py = rnd() * Hm, r = 200 + rnd() * 400, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, rnd() < 0.5 ? 'rgba(90,70,200,0.07)' : 'rgba(30,90,140,0.06)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
    if (!R._noise) { const n = document.createElement('canvas'); n.width = n.height = 128; const nx = n.getContext('2d'); for (let i = 0; i < 1400; i++) { nx.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)'; nx.fillRect(Math.random() * 128, Math.random() * 128, 1.5, 1.5); } R._noise = n; }
    x.fillStyle = x.createPattern(R._noise, 'repeat'); x.fillRect(0, 0, Wm, Hm);
    const ang = (rnd() - 0.5) * 0.24, ca = Math.cos(ang), sa = Math.sin(ang), diag = Math.hypot(Wm, Hm) / 2 + 160;
    const toW = (u, v) => ({ x: c.x + u * ca - v * sa, y: c.y + u * sa + v * ca });
    const roads = m.roads || [], lms = m.landmarks || [], parks = m.parks || [];
    const free = (p, pad) => {
      if (p.x < -40 || p.y < -40 || p.x > Wm + 40 || p.y > Hm + 40) return false;
      if (G.inWater(p, pad)) return false;
      for (const k of parks) if (G.inPoly(p, k.pts)) return false;
      for (const l of lms) if (Math.hypot(p.x - l.x, p.y - (l.y - 30)) < 96) return false;
      for (const r of roads) for (let i = 1; i < r.pts.length; i++) if (G.segDist(p, r.pts[i - 1], r.pts[i]) < r.w / 2 + 12) return false;
      return true;
    };
    const lines = a => { const o = []; let p = -diag, i = 0; while (p < diag) { const maj = i % 4 === 0; o.push({ p, w: maj ? 20 : 11, maj }); p += 105 + rnd() * 75; i++; } return o; };
    const us = lines(), vs = lines(), maxD = Math.hypot(Wm, Hm) / 2;
    const pal = ['#1c1a42', '#201d4b', '#1a1b3e', '#24204f', '#1d2246', '#221c45'];
    [x, L].forEach(q => { q.save(); q.translate(c.x, c.y); q.rotate(ang); });
    // Straßen
    x.lineCap = 'butt';
    for (const [arr, hor] of [[us, false], [vs, true]]) for (const s of arr) {
      x.strokeStyle = s.maj ? 'rgba(150,140,255,0.075)' : 'rgba(150,140,255,0.045)'; x.lineWidth = s.w;
      x.beginPath(); if (hor) { x.moveTo(-diag, s.p); x.lineTo(diag, s.p); } else { x.moveTo(s.p, -diag); x.lineTo(s.p, diag); } x.stroke();
      if (s.maj) for (let t = -diag; t < diag; t += 95) { const u = hor ? t : s.p + s.w / 2 + 4, v = hor ? s.p + s.w / 2 + 4 : t, p = toW(u, v); if (rnd() < 0.7 && free(p, 6)) L.drawImage(lamp, u - 14, v - 14); }
    }
    // Häuser
    for (let i = 0; i < us.length - 1; i++) for (let j = 0; j < vs.length - 1; j++) {
      const u0 = us[i].p + us[i].w / 2 + 4, u1 = us[i + 1].p - us[i + 1].w / 2 - 4, v0 = vs[j].p + vs[j].w / 2 + 4, v1 = vs[j + 1].p - vs[j + 1].w / 2 - 4;
      if (u1 - u0 < 30 || v1 - v0 < 30) continue;
      const cm = toW((u0 + u1) / 2, (v0 + v1) / 2); if (cm.x < -200 || cm.y < -200 || cm.x > Wm + 200 || cm.y > Hm + 200) continue;
      const d = Math.hypot(cm.x - c.x, cm.y - c.y) / maxD, prob = 0.97 - d * 0.6, down = d < 0.28;
      const nu = Math.max(1, Math.round((u1 - u0) / (down ? 48 : 62))), nv = Math.max(1, Math.round((v1 - v0) / (down ? 48 : 62)));
      const lu = (u1 - u0) / nu, lv = (v1 - v0) / nv;
      const park = rnd() < 0.06 + d * 0.08;
      for (let a = 0; a < nu; a++) for (let b = 0; b < nv; b++) {
        const bu = u0 + a * lu, bv = v0 + b * lv, p = toW(bu + lu / 2, bv + lv / 2);
        if (!free(p, 12)) continue;
        if (park || rnd() > prob) {   // Grünfläche mit Bäumen
          if (rnd() < 0.6) for (let t = 0; t < 3; t++) { const tx = bu + 6 + rnd() * (lu - 12), ty = bv + 6 + rnd() * (lv - 12), tr = 5 + rnd() * 6; x.fillStyle = 'rgba(0,0,0,0.3)'; x.beginPath(); x.arc(tx + 3, ty + 4, tr, 0, 7); x.fill(); x.fillStyle = rnd() < 0.5 ? '#173b2c' : '#1a4532'; x.beginPath(); x.arc(tx, ty, tr, 0, 7); x.fill(); x.fillStyle = 'rgba(134,239,172,0.12)'; x.beginPath(); x.arc(tx - tr * 0.3, ty - tr * 0.3, tr * 0.5, 0, 7); x.fill(); }
          continue;
        }
        const ins = 3 + rnd() * 5, bx = bu + ins, by = bv + ins, bw = lu - ins * 2 - 3, bh = lv - ins * 2 - 3; if (bw < 12 || bh < 12) continue;
        const hgt = down ? 6 + rnd() * 12 : 3 + rnd() * 5;
        x.fillStyle = 'rgba(0,0,0,0.38)'; x.fillRect(bx + hgt * 0.7, by + hgt, bw, bh);
        x.fillStyle = pal[Math.floor(rnd() * pal.length)]; x.fillRect(bx, by, bw, bh);
        x.fillStyle = 'rgba(255,255,255,0.055)'; x.fillRect(bx, by, bw, 2); x.fillRect(bx, by, 2, bh);
        x.fillStyle = 'rgba(0,0,0,0.18)'; x.fillRect(bx, by + bh - 2, bw, 2); x.fillRect(bx + bw - 2, by, 2, bh);
        if (rnd() < 0.35) { x.fillStyle = 'rgba(0,0,0,0.22)'; x.fillRect(bx + bw * 0.3, by + bh * 0.3, Math.min(10, bw * 0.3), Math.min(8, bh * 0.3)); }
        // Fenster für die Nacht
        const nW = Math.min(down ? 16 : 8, Math.floor(bw * bh / 120));
        for (let w = 0; w < nW; w++) { if (rnd() < 0.35) continue; const r = rnd(); L.fillStyle = r < 0.12 ? 'rgba(125,211,252,0.85)' : r < 0.2 ? 'rgba(244,114,182,0.75)' : 'rgba(255,214,140,0.9)'; L.fillRect(bx + 3 + rnd() * (bw - 7), by + 3 + rnd() * (bh - 7), 2.6, 2.6); }
      }
    }
    [x, L].forEach(q => q.restore());
    R.lights = lc;
  },
  // ---------- Wolkenschatten, Vögel, Flugzeug, Glitzern (pro Bild)
  ambient(x, night) {
    const t = R.time, Wm = G.W, Hm = G.H, TH = G.map.theme;
    if (TH && R.themeAmb[TH.amb]) { R.themeAmb[TH.amb](x, night, t); if (!R.hq) return; }
    if (!R.hq) return;
    // Glitzerpunkte auf dem Wasser
    if (!R.glint || R.glintMap !== G.mapId) {
      R.glintMap = G.mapId; R.glint = [];
      for (let i = 0; i < 900 && R.glint.length < 110; i++) { const p = { x: Math.random() * Wm, y: Math.random() * Hm }; if (G.inWater(p, -14) && !(G.map.rails || []).some(r => r.pts.some((q, k) => k && G.segDist(p, r.pts[k - 1], q) < r.w))) R.glint.push({ x: p.x, y: p.y, ph: Math.random() * 7, s: 0.6 + Math.random() }); }
    }
    x.fillStyle = TH ? TH.shim : night > 0.5 ? '#fde68a' : '#e0f2fe';
    for (const g of R.glint) { const a = Math.max(0, Math.sin(t * 1.3 * g.s + g.ph)); if (a < 0.55) continue; x.globalAlpha = (a - 0.55) * 1.6 * (0.5 + 0.5 * (1 - night * 0.5)); x.fillRect(g.x - 5 * g.s, g.y - 0.8, 10 * g.s, 1.6); x.fillRect(g.x - 0.8, g.y - 3 * g.s, 1.6, 6 * g.s); }
    x.globalAlpha = 1;
    if (TH) return;
    // Wolkenschatten tagsüber
    const day = 1 - night, cloudy = (R.wxA && (R.wxA.wolken + R.wxA.regen + R.wxA.sturm)) || 0;
    if (day > 0.15) {
      const cs = R._cloud || (R._cloud = R.sprite(128, [[0, 'rgba(4,3,20,0.55)'], [0.6, 'rgba(4,3,20,0.25)'], [1, 'rgba(4,3,20,0)']]));
      x.globalAlpha = Math.min(1, day * (0.35 + cloudy * 0.4));
      for (let i = 0; i < 5; i++) { const sz = 420 + i * 90, px = ((t * (9 + i * 2) + i * 900) % (Wm + sz * 2)) - sz, py = (i * 0.21 + 0.08) * Hm + Math.sin(t * 0.05 + i) * 60; x.drawImage(cs, px - sz / 2, py - sz * 0.35, sz, sz * 0.7); x.drawImage(cs, px - sz * 0.1, py - sz * 0.25, sz * 0.7, sz * 0.5); }
      x.globalAlpha = 1;
    }
    // Vögel am Tag
    if (day > 0.4) {
      if (!R.birds || t > R.birds.end) { const fromL = Math.random() < 0.5, y0 = Hm * (0.15 + Math.random() * 0.6); R.birds = { t0: t, end: t + 38, x0: fromL ? -200 : Wm + 200, y0, vx: (fromL ? 1 : -1) * (Wm + 400) / 30, vy: (Math.random() - 0.5) * 6, n: 4 + Math.floor(Math.random() * 5), wait: 6 + Math.random() * 20 }; }
      const B = R.birds, e = t - B.t0 - B.wait;
      if (e > 0 && e < 30) {
        x.strokeStyle = 'rgba(15,12,35,0.85)'; x.lineWidth = 2.4; x.lineCap = 'round';
        for (let i = 0; i < B.n; i++) { const row = Math.ceil(i / 2), side = i % 2 ? 1 : -1, bx = B.x0 + B.vx * e - Math.sign(B.vx) * row * 26, by = B.y0 + B.vy * e + side * row * 18 + Math.sin(t * 2 + i) * 3, f = Math.sin(t * 9 + i * 1.7) * 6;
          x.beginPath(); x.moveTo(bx - 9, by - f); x.quadraticCurveTo(bx - 4, by - 3, bx, by); x.quadraticCurveTo(bx + 4, by - 3, bx + 9, by - f); x.stroke(); }
      }
    }
    // Flugzeug mit Blinklicht
    if (!R.plane || t > R.plane.end) { const fromL = Math.random() < 0.5; R.plane = { t0: t + 20 + Math.random() * 40, end: 0, x0: fromL ? -100 : Wm + 100, y0: Hm * (0.1 + Math.random() * 0.8), vx: (fromL ? 1 : -1) * (Wm + 200) / 26, vy: (Math.random() - 0.5) * 30 }; R.plane.end = R.plane.t0 + 26; }
    { const P = R.plane, e = t - P.t0; if (e > 0) {
      const px = P.x0 + P.vx * e, py = P.y0 + P.vy * e, a = Math.atan2(P.vy, P.vx);
      x.save(); x.translate(px, py); x.rotate(a);
      if (day > 0.3) { x.globalAlpha = 0.25 * day; x.fillStyle = '#05040f'; x.beginPath(); x.moveTo(26, 40); x.lineTo(-18, 34); x.lineTo(-26, 28); x.lineTo(-22, 40); x.lineTo(-26, 52); x.lineTo(-18, 46); x.closePath(); x.fill(); x.fillRect(-8, 12, 6, 56); x.globalAlpha = 1; }
      x.fillStyle = 'rgba(226,232,240,' + (0.5 + 0.4 * day) + ')'; R.rr(x, -24, -3, 48, 6, 3); x.fill(); x.beginPath(); x.moveTo(-2, -2); x.lineTo(-12, -24); x.lineTo(-4, -24); x.lineTo(8, -2); x.moveTo(-2, 2); x.lineTo(-12, 24); x.lineTo(-4, 24); x.lineTo(8, 2); x.fill(); x.fillRect(-24, -8, 5, 16);
      const bl = Math.sin(t * 6) > 0.7; if (bl) { x.fillStyle = '#f43f5e'; x.beginPath(); x.arc(-10, -24, 3, 0, 7); x.fill(); x.fillStyle = '#ffffff'; x.beginPath(); x.arc(-10, 24, 3, 0, 7); x.fill(); }
      if (night > 0.4) { x.fillStyle = 'rgba(253,230,138,0.8)'; for (let i = 0; i < 6; i++) x.fillRect(-14 + i * 6, -1, 2, 2); }
      x.restore();
    } }
  },
  // ---------- Bildschirm-Feinschliff: Vignette und warmes Licht in der Dämmerung
  post(x, night) {
    const cw = R.cv.width, ch = R.cv.height;
    x.setTransform(1, 0, 0, 1, 0, 0);
    if (!R._vig || R._vigW !== cw || R._vigH !== ch) {
      const v = document.createElement('canvas'); v.width = cw; v.height = ch; const q = v.getContext('2d');
      const g = q.createRadialGradient(cw / 2, ch * 0.52, Math.min(cw, ch) * 0.35, cw / 2, ch / 2, Math.hypot(cw, ch) * 0.62); g.addColorStop(0, 'rgba(4,3,16,0)'); g.addColorStop(1, 'rgba(4,3,16,0.62)'); q.fillStyle = g; q.fillRect(0, 0, cw, ch);
      const t = q.createLinearGradient(0, 0, 0, ch); t.addColorStop(0, 'rgba(4,3,16,0.38)'); t.addColorStop(0.13, 'rgba(4,3,16,0)'); t.addColorStop(0.86, 'rgba(4,3,16,0)'); t.addColorStop(1, 'rgba(4,3,16,0.45)'); q.fillStyle = t; q.fillRect(0, 0, cw, ch);
      R._vig = v; R._vigW = cw; R._vigH = ch;
    }
    const dusk = Math.exp(-Math.pow(night - 0.42, 2) / 0.018);
    if (dusk > 0.02) { const g = R._dusk || (R._dusk = (() => { const c = document.createElement('canvas'); c.width = 4; c.height = 256; const q = c.getContext('2d'); const l = q.createLinearGradient(0, 0, 0, 256); l.addColorStop(0, 'rgba(251,146,60,0.55)'); l.addColorStop(0.55, 'rgba(244,63,94,0.18)'); l.addColorStop(1, 'rgba(124,58,237,0.05)'); q.fillStyle = l; q.fillRect(0, 0, 4, 256); return c; })()); x.globalAlpha = 0.28 * dusk; x.drawImage(g, 0, 0, cw, ch); x.globalAlpha = 1; }
    x.drawImage(R._vig, 0, 0);
  },
  // automatisch auf schnelle Grafik umschalten, wenn das Gerät nicht hinterherkommt
  perf(dt) {
    if (!R.hq || R.perfDone || UI.mode !== 'game') return;
    R.pf = R.pf || { n: 0, s: 0 }; R.pf.n++; R.pf.s += dt;
    if (R.pf.n === 360) { R.perfDone = true; if (R.pf.s / R.pf.n > 1 / 38) { R.setHq(false); toast('Grafik auf „Schnell“ gestellt, damit es flüssig läuft – änderbar unter Optionen'); } }
  },
});
