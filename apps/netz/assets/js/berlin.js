// midnox Netz – Berlin: Tiergarten, Großer Stern und Wahrzeichen (alles als Vektorgrafik)
'use strict';
R.extra = R.extra || {};
(function () {
  const lm = n => (MAPS.berlin.landmarks.find(l => l.n === n));
  const STAR = { x: 940, y: 650 };
  let seed = 11; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const poly = (x, pts) => { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.closePath(); };
  const sandstone = '#e8d5a6', stoneDark = '#a89366', white = '#f1f5f9';

  // ---------------- unter dem Wasser: Park, Alleen
  function under(x) {
    const park = MAPS.berlin.parks[0];
    x.save();
    poly(x, park.pts); x.clip();
    const g = x.createLinearGradient(400, 430, 1440, 860); g.addColorStop(0, '#0f3b2a'); g.addColorStop(1, '#0c2f24'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    // Baumkronen
    seed = 11;
    for (let i = 0; i < 1400; i++) {
      const px = 400 + rnd() * 1050, py = 420 + rnd() * 450, r = 5 + rnd() * 9;
      x.fillStyle = `rgba(${20 + rnd() * 30 | 0},${110 + rnd() * 70 | 0},${60 + rnd() * 30 | 0},${0.18 + rnd() * 0.22})`;
      x.beginPath(); x.arc(px, py, r, 0, 7); x.fill();
      if (rnd() < 0.3) { x.fillStyle = 'rgba(134,239,172,0.10)'; x.beginPath(); x.arc(px - r * 0.3, py - r * 0.3, r * 0.45, 0, 7); x.fill(); }
    }
    // verschlungene Spazierwege
    x.strokeStyle = 'rgba(214,211,245,0.07)'; x.lineWidth = 2;
    for (let i = 0; i < 18; i++) { x.beginPath(); let px = 420 + rnd() * 1000, py = 440 + rnd() * 400; x.moveTo(px, py); for (let k = 0; k < 4; k++) { const nx = px + (rnd() - 0.5) * 260, ny = py + (rnd() - 0.5) * 160; x.quadraticCurveTo(px + (rnd() - 0.5) * 200, py + (rnd() - 0.5) * 200, nx, ny); px = nx; py = ny; } x.stroke(); }
    x.restore();
    // Parkrand
    x.save(); x.strokeStyle = 'rgba(74,222,128,0.22)'; x.lineWidth = 3; x.shadowColor = '#22c55e'; x.shadowBlur = 18; poly(x, park.pts); x.stroke(); x.restore();
    // Straße des 17. Juni + Großer Stern + Alleen
    const road = (pts, w, a) => { x.strokeStyle = `rgba(253,230,138,${a})`; x.lineWidth = w; x.lineCap = 'round'; x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.stroke(); };
    road([[300, 652], [1180, 652], [1505, 652], [1505, 672]], 12, 0.13);
    road([[STAR.x, STAR.y], [845, 500]], 6, 0.10);            // Spreeweg zum Schloss Bellevue
    road([[STAR.x, STAR.y], [760, 470]], 5, 0.08);            // Altonaer Straße
    road([[STAR.x, STAR.y], [780, 850]], 5, 0.08);            // Hofjägerallee
    road([[STAR.x, STAR.y], [1060, 858]], 5, 0.08);           // Fasanerieallee
    road([[1170, 434], [1170, 856]], 6, 0.09);                // Entlastungsstraße
    x.strokeStyle = 'rgba(253,230,138,0.16)'; x.lineWidth = 12; x.beginPath(); x.arc(STAR.x, STAR.y, 46, 0, 7); x.stroke();
    x.fillStyle = 'rgba(15,59,42,0.9)'; x.beginPath(); x.arc(STAR.x, STAR.y, 38, 0, 7); x.fill();
    x.font = 'italic 700 34px system-ui, sans-serif'; x.textAlign = 'center'; x.fillStyle = 'rgba(134,239,172,0.20)';
    x.fillText('T I E R G A R T E N', 1180, 790);
  }

  // ---------------- Wahrzeichen
  function saeule(x) {
    const l = lm('Siegessäule'), cx = l.x, base = l.y - 22;
    x.save();
    x.fillStyle = '#7f1d1d'; x.fillRect(cx - 20, base - 20, 40, 20);                      // roter Granitsockel
    x.fillStyle = '#9a3412'; x.fillRect(cx - 15, base - 34, 30, 14);                      // Säulenhalle
    const top = base - 104;
    const gr = x.createLinearGradient(cx - 9, 0, cx + 9, 0); gr.addColorStop(0, '#78716c'); gr.addColorStop(0.5, '#e7e5e4'); gr.addColorStop(1, '#57534e');
    x.fillStyle = gr; x.beginPath(); x.moveTo(cx - 10, base - 34); x.lineTo(cx - 7, top); x.lineTo(cx + 7, top); x.lineTo(cx + 10, base - 34); x.closePath(); x.fill();
    x.fillStyle = '#fbbf24'; [0.28, 0.5, 0.72].forEach(f => { const y = base - 34 - (base - 34 - top) * f; x.fillRect(cx - 9.5 + f * 2.5, y - 3, 19 - f * 5, 6); });   // goldene Kanonenrohr-Ringe
    x.fillStyle = '#d6d3d1'; x.fillRect(cx - 11, top - 5, 22, 6);                         // Aussichtsplattform
    // Viktoria ("Goldelse")
    x.fillStyle = '#fcd34d'; x.beginPath(); x.moveTo(cx, top - 34); x.lineTo(cx + 5, top - 8); x.lineTo(cx - 5, top - 8); x.closePath(); x.fill();
    x.beginPath(); x.ellipse(cx - 9, top - 26, 9, 4, -0.6, 0, 7); x.fill(); x.beginPath(); x.ellipse(cx + 9, top - 26, 9, 4, 0.6, 0, 7); x.fill();   // Flügel
    x.fillRect(cx + 4, top - 40, 2, 16);                                                  // Lorbeer-Stab
    x.beginPath(); x.arc(cx, top - 37, 3.5, 0, 7); x.fill();
    x.restore();
  }
  function tor(x) {
    const l = lm('Brandenburger Tor'), cx = l.x, by = l.y - 26, w = 112;
    x.save();
    x.fillStyle = stoneDark; x.fillRect(cx - w / 2 - 4, by - 6, w + 8, 6);               // Stufen
    const ch = 34, cw = 8;
    for (let i = 0; i < 6; i++) { const px = cx - w / 2 + 6 + i * ((w - 12 - cw) / 5); const g = x.createLinearGradient(px, 0, px + cw, 0); g.addColorStop(0, '#c9b685'); g.addColorStop(0.5, '#fff3d1'); g.addColorStop(1, '#b39f6e'); x.fillStyle = g; x.fillRect(px, by - 6 - ch, cw, ch); }
    x.fillStyle = sandstone; x.fillRect(cx - w / 2, by - 6 - ch - 12, w, 12);            // Gebälk
    x.fillStyle = '#d9c590'; x.fillRect(cx - w / 2 + 4, by - 6 - ch - 20, w - 8, 8);     // Attika
    x.fillStyle = sandstone; x.fillRect(cx - 24, by - 6 - ch - 32, 48, 12);              // Aufsatz für die Quadriga
    // Quadriga (Kupfergrün)
    const qy = by - 6 - ch - 32;
    x.fillStyle = '#5eead4';
    for (let i = 0; i < 4; i++) { const hx = cx - 16 + i * 8; x.beginPath(); x.ellipse(hx, qy - 6, 4.5, 3, 0, 0, 7); x.fill(); x.fillRect(hx - 3, qy - 5, 1.5, 5); x.fillRect(hx + 2, qy - 5, 1.5, 5); x.beginPath(); x.ellipse(hx + 4, qy - 10, 2, 3, 0.5, 0, 7); x.fill(); }
    x.fillRect(cx - 4, qy - 22, 3, 14); x.beginPath(); x.arc(cx - 2.5, qy - 24, 3, 0, 7); x.fill();      // Viktoria
    x.fillRect(cx + 1, qy - 30, 1.5, 12); x.fillRect(cx - 2, qy - 31, 8, 2);                              // Feldzeichen
    x.restore();
  }
  function schloss(x) {
    const l = lm('Schloss Bellevue'), cx = l.x, by = l.y - 28;
    x.save();
    // Seitenflügel
    x.fillStyle = '#cbd5e1'; x.fillRect(cx - 84, by - 26, 30, 26); x.fillRect(cx + 54, by - 26, 30, 26);
    x.fillStyle = white; x.fillRect(cx - 56, by - 34, 112, 34);
    x.fillStyle = '#e2e8f0'; x.fillRect(cx - 18, by - 42, 36, 42);                     // Mittelrisalit
    x.fillStyle = white; x.beginPath(); x.moveTo(cx - 22, by - 42); x.lineTo(cx, by - 56); x.lineTo(cx + 22, by - 42); x.closePath(); x.fill();   // Giebel
    x.fillStyle = '#64748b'; x.fillRect(cx - 58, by - 38, 116, 4); x.fillRect(cx - 86, by - 29, 34, 3); x.fillRect(cx + 52, by - 29, 34, 3);   // Dachkanten
    x.fillStyle = '#1e293b';
    for (let r = 0; r < 2; r++) for (let i = 0; i < 12; i++) { const wx = cx - 52 + i * 9.2; if (Math.abs(wx - cx + 2) < 16) continue; x.fillRect(wx, by - 28 + r * 13, 4, 7); }
    for (let i = 0; i < 3; i++) { x.fillRect(cx - 12 + i * 10, by - 36, 4, 8); x.fillRect(cx - 12 + i * 10, by - 22, 4, 10); }
    for (const sx of [-80, -66, 58, 72]) { x.fillRect(cx + sx, by - 20, 4, 8); }
    // Standarte: der Bundespräsident ist da
    x.fillStyle = '#cbd5e1'; x.fillRect(cx - 1, by - 74, 2, 20);
    x.fillStyle = '#facc15'; x.fillRect(cx + 1, by - 74, 14, 10); x.fillStyle = '#111'; x.fillRect(cx + 6, by - 72, 4, 6);
    x.restore();
  }
  function reichstag(x) {
    const l = lm('Reichstag'), cx = l.x, by = l.y - 28;
    x.save();
    x.fillStyle = '#d6cfc0'; x.fillRect(cx - 62, by - 30, 124, 30);
    x.fillStyle = '#c4bba8'; [[-66, 16], [50, 16]].forEach(([o, w2]) => x.fillRect(cx + o, by - 40, w2, 40));   // Ecktürme
    x.fillStyle = '#e7e0d0'; x.fillRect(cx - 22, by - 36, 44, 36);
    x.beginPath(); x.moveTo(cx - 26, by - 36); x.lineTo(cx, by - 48); x.lineTo(cx + 26, by - 36); x.closePath(); x.fill();
    x.fillStyle = '#8a8170'; for (let i = 0; i < 6; i++) x.fillRect(cx - 18 + i * 7, by - 32, 3, 30);
    // gläserne Kuppel
    const g = x.createRadialGradient(cx, by - 50, 2, cx, by - 50, 26); g.addColorStop(0, 'rgba(224,242,254,0.95)'); g.addColorStop(1, 'rgba(56,189,248,0.35)');
    x.fillStyle = g; x.beginPath(); x.arc(cx, by - 46, 24, Math.PI, 0); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.55)'; x.lineWidth = 1;
    for (let i = 1; i < 6; i++) { x.beginPath(); x.ellipse(cx, by - 46, 24 * i / 6, 24, 0, Math.PI, 0); x.stroke(); }
    for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(cx - 24 * Math.sqrt(1 - (i / 4) ** 2), by - 46 - 24 * i / 4); x.lineTo(cx + 24 * Math.sqrt(1 - (i / 4) ** 2), by - 46 - 24 * i / 4); x.stroke(); }
    x.fillStyle = '#000'; x.font = '600 7px system-ui'; x.textAlign = 'center'; x.fillStyle = '#6b6252'; x.fillText('DEM DEUTSCHEN VOLKE', cx, by - 38);
    x.restore();
  }
  function hbf(x) {
    const l = lm('Hauptbahnhof'), cx = l.x, by = l.y - 28;
    x.save();
    // Ost-West-Glashalle (Tonnengewölbe)
    const g = x.createLinearGradient(0, by - 40, 0, by); g.addColorStop(0, 'rgba(186,230,253,0.85)'); g.addColorStop(1, 'rgba(14,116,144,0.6)');
    x.fillStyle = g; x.beginPath(); x.moveTo(cx - 100, by); x.lineTo(cx - 100, by - 18); x.quadraticCurveTo(cx, by - 46, cx + 100, by - 18); x.lineTo(cx + 100, by); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.4)'; x.lineWidth = 1; for (let i = -9; i <= 9; i++) { x.beginPath(); x.moveTo(cx + i * 11, by); x.lineTo(cx + i * 11, by - 32 + Math.abs(i) * 1.4); x.stroke(); }
    // Bügelbauten (Nord-Süd)
    x.fillStyle = '#94a3b8'; x.fillRect(cx - 38, by - 64, 18, 64); x.fillRect(cx + 20, by - 64, 18, 64); x.fillRect(cx - 38, by - 68, 76, 10);
    x.fillStyle = 'rgba(224,242,254,0.7)'; for (let r = 0; r < 6; r++) { x.fillRect(cx - 35, by - 56 + r * 9, 12, 5); x.fillRect(cx + 23, by - 56 + r * 9, 12, 5); }
    x.fillStyle = '#fff'; x.font = '800 9px system-ui'; x.textAlign = 'center'; x.fillText('DB', cx, by - 60);
    x.restore();
  }
  function zoo(x) {
    const l = lm('Zoologischer Garten'), cx = l.x, by = l.y - 28;
    x.save();
    // Elefantentor: zwei Elefanten tragen das Pagodendach
    const ele = (ex, dir) => { x.fillStyle = '#9ca3af'; x.beginPath(); x.ellipse(ex, by - 10, 13, 9, 0, 0, 7); x.fill(); x.fillRect(ex - 10, by - 6, 5, 8); x.fillRect(ex + 5, by - 6, 5, 8); x.beginPath(); x.arc(ex + dir * 12, by - 14, 6, 0, 7); x.fill(); x.strokeStyle = '#9ca3af'; x.lineWidth = 3; x.beginPath(); x.moveTo(ex + dir * 16, by - 12); x.quadraticCurveTo(ex + dir * 20, by - 2, ex + dir * 17, by + 2); x.stroke(); };
    ele(cx - 30, 1); ele(cx + 30, -1);
    x.fillStyle = '#b45309'; x.fillRect(cx - 34, by - 40, 6, 22); x.fillRect(cx + 28, by - 40, 6, 22);
    x.fillStyle = '#15803d'; x.beginPath(); x.moveTo(cx - 52, by - 38); x.quadraticCurveTo(cx, by - 30, cx + 52, by - 38); x.lineTo(cx + 30, by - 52); x.lineTo(cx - 30, by - 52); x.closePath(); x.fill();
    x.fillStyle = '#dc2626'; x.fillRect(cx - 30, by - 58, 60, 7);
    x.fillStyle = '#15803d'; x.beginPath(); x.moveTo(cx - 36, by - 58); x.quadraticCurveTo(cx, by - 52, cx + 36, by - 58); x.lineTo(cx + 16, by - 70); x.lineTo(cx - 16, by - 70); x.closePath(); x.fill();
    x.fillStyle = '#facc15'; x.beginPath(); x.arc(cx, by - 73, 3, 0, 7); x.fill();
    x.restore();
  }
  function potsdamer(x) {
    const l = lm('Potsdamer Platz'), cx = l.x, by = l.y - 28;
    x.save();
    x.fillStyle = '#7c2d12'; x.beginPath(); x.moveTo(cx - 46, by); x.lineTo(cx - 46, by - 72); x.lineTo(cx - 30, by - 80); x.lineTo(cx - 30, by); x.closePath(); x.fill();   // Kollhoff-Turm
    x.fillStyle = 'rgba(253,186,116,0.6)'; for (let r = 0; r < 12; r++) x.fillRect(cx - 43, by - 70 + r * 6, 10, 2);
    const g = x.createLinearGradient(cx - 22, 0, cx + 4, 0); g.addColorStop(0, '#334155'); g.addColorStop(1, '#94a3b8');
    x.fillStyle = g; x.beginPath(); x.moveTo(cx - 22, by); x.lineTo(cx - 22, by - 92); x.quadraticCurveTo(cx - 6, by - 90, cx + 4, by - 70); x.lineTo(cx + 4, by); x.closePath(); x.fill();   // Bahntower
    // Sony-Center-Zeltdach
    x.fillStyle = '#475569'; x.fillRect(cx + 8, by - 22, 44, 22);
    x.strokeStyle = 'rgba(244,114,182,0.9)'; x.lineWidth = 2; x.beginPath(); x.ellipse(cx + 30, by - 24, 26, 7, 0, Math.PI, 0); x.stroke();
    x.beginPath(); x.moveTo(cx + 4, by - 24); x.lineTo(cx + 30, by - 46); x.lineTo(cx + 56, by - 24); x.stroke();
    x.fillStyle = 'rgba(244,114,182,0.25)'; x.beginPath(); x.moveTo(cx + 4, by - 24); x.lineTo(cx + 30, by - 46); x.lineTo(cx + 56, by - 24); x.closePath(); x.fill();
    x.restore();
  }
  function fritz(x) {
    const l = lm('Fritz-Schloss-Park'), cx = l.x - 120, cy = l.y + 4;
    x.save();
    const g = x.createRadialGradient(cx, cy, 0, cx, cy, 80); g.addColorStop(0, 'rgba(34,197,94,0.35)'); g.addColorStop(1, 'rgba(34,197,94,0)');
    x.fillStyle = g; x.beginPath(); x.ellipse(cx, cy, 90, 52, 0, 0, 7); x.fill();
    // Poststadion mit Laufbahn
    x.fillStyle = '#166534'; x.beginPath(); x.ellipse(cx, cy, 38, 22, 0, 0, 7); x.fill();
    x.strokeStyle = '#c2410c'; x.lineWidth = 5; x.beginPath(); x.ellipse(cx, cy, 38, 22, 0, 0, 7); x.stroke();
    x.strokeStyle = 'rgba(255,255,255,0.6)'; x.lineWidth = 1; x.strokeRect(cx - 22, cy - 12, 44, 24); x.beginPath(); x.moveTo(cx, cy - 12); x.lineTo(cx, cy + 12); x.stroke();
    seed = 5; for (let i = 0; i < 26; i++) { const a = rnd() * 7, r = 46 + rnd() * 30; x.fillStyle = `rgba(34,${150 + rnd() * 60 | 0},80,0.5)`; x.beginPath(); x.arc(cx + Math.cos(a) * r * 1.2, cy + Math.sin(a) * r * 0.6, 5 + rnd() * 4, 0, 7); x.fill(); }
    x.restore();
  }
  function deko(x) {
    // Haus der Kulturen der Welt ("Schwangere Auster") am Spreeufer
    x.save(); x.fillStyle = 'rgba(226,232,240,0.75)'; x.beginPath(); x.ellipse(1280, 470, 24, 9, 0, Math.PI, 0); x.fill(); x.fillStyle = 'rgba(148,163,184,0.8)'; x.fillRect(1258, 470, 44, 5); x.restore();
    // Bundeskanzleramt
    x.save(); x.fillStyle = 'rgba(241,245,249,0.8)'; x.fillRect(1356, 470, 26, 22); x.fillStyle = 'rgba(56,189,248,0.6)'; x.beginPath(); x.arc(1369, 478, 6, 0, 7); x.fill(); x.restore();
    // Fernsehturm am Horizont
    x.save(); x.globalAlpha = 0.55; const tx = 1845, ty = 260;
    x.fillStyle = '#94a3b8'; x.beginPath(); x.moveTo(tx - 6, ty + 120); x.lineTo(tx - 3, ty); x.lineTo(tx + 3, ty); x.lineTo(tx + 6, ty + 120); x.closePath(); x.fill();
    const sg = x.createRadialGradient(tx - 4, ty - 4, 2, tx, ty, 15); sg.addColorStop(0, '#f8fafc'); sg.addColorStop(1, '#64748b'); x.fillStyle = sg; x.beginPath(); x.arc(tx, ty, 14, 0, 7); x.fill();
    x.fillStyle = '#94a3b8'; x.fillRect(tx - 1.5, ty - 60, 3, 46); x.fillStyle = '#dc2626'; x.fillRect(tx - 2, ty - 44, 4, 6);
    x.restore();
  }
  function over(x) { deko(x); fritz(x); zoo(x); potsdamer(x); hbf(x); reichstag(x); schloss(x); tor(x); saeule(x); }

  // ---------------- pro Bild: Licht (nachts heller)
  function dyn(x, night) {
    const t = R.time;
    // Laternen auf der Straße des 17. Juni
    if (night > 0.25) {
      const a = (night - 0.25) * 0.9;
      for (let px = 440; px < 1440; px += 40) { if (Math.abs(px - STAR.x) < 52) continue; for (const py of [641, 663]) { const g = x.createRadialGradient(px, py, 0, px, py, 7); g.addColorStop(0, `rgba(253,224,71,${a * 0.8})`); g.addColorStop(1, 'rgba(253,224,71,0)'); x.fillStyle = g; x.fillRect(px - 7, py - 7, 14, 14); } }
    }
    const glow = (gx, gy, r, col, a) => { const g = x.createRadialGradient(gx, gy, 0, gx, gy, r); g.addColorStop(0, col.replace('A', a)); g.addColorStop(1, col.replace('A', 0)); x.fillStyle = g; x.beginPath(); x.arc(gx, gy, r, 0, 7); x.fill(); };
    const s = lm('Siegessäule'); glow(s.x, s.y - 22 - 104 - 26, 34 + Math.sin(t * 2) * 3, 'rgba(251,191,36,A)', 0.25 + night * 0.35);
    const b = lm('Brandenburger Tor'); glow(b.x, b.y - 60, 95, 'rgba(253,230,138,A)', 0.06 + night * 0.18);
    const r = lm('Reichstag'); glow(r.x, r.y - 74, 34, 'rgba(186,230,253,A)', 0.15 + night * 0.4);
    const h = lm('Hauptbahnhof'); glow(h.x, h.y - 50, 90, 'rgba(125,211,252,A)', 0.05 + night * 0.15);
    // rotes Warnlicht am Fernsehturm
    if (Math.sin(t * 3) > 0.6) glow(1845, 216, 9, 'rgba(239,68,68,A)', 0.9);
  }
  R.extra.berlin = { under, over, dyn };
})();
