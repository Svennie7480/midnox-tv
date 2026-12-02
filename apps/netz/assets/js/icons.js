// midnox Netz – Wahrzeichen als Vektorzeichnungen. Jede Funktion: (ctx, cx, by) – by = Unterkante, die Zeichnung geht nach oben.
'use strict';
const IC = (() => {
  const P = (x, pts, fill) => { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.closePath(); if (fill) { x.fillStyle = fill; x.fill(); } };
  const Rc = (x, X, Y, w, h, f) => { x.fillStyle = f; x.fillRect(X, Y, w, h); };
  const win = (x, X, Y, cols, rows, dx, dy, w, h, f) => { x.fillStyle = f; for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) x.fillRect(X + c * dx, Y + r * dy, w, h); };
  const lin = (x, X, Y, w, h, a, b) => { const g = x.createLinearGradient(X, 0, X + w, 0); g.addColorStop(0, a); g.addColorStop(0.5, b); g.addColorStop(1, a); return g; };
  const arc = (x, X, Y, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); };
  const spire = (x, X, Y, w, h, f) => P(x, [[X - w / 2, Y], [X, Y - h], [X + w / 2, Y]], f);
  const brick = '#9a3b26', brickD = '#7c2d12', sand = '#e8d5a6', sandD = '#b9a272', copper = '#5eead4', glassG = (x, X, Y, h) => { const g = x.createLinearGradient(0, Y - h, 0, Y); g.addColorStop(0, 'rgba(186,230,253,0.9)'); g.addColorStop(1, 'rgba(14,116,144,0.6)'); return g; };
  const I = {};

  // ---------------- Hannover
  I.welfenschloss = (x, cx, by) => {   // neugotisches Welfenschloss – Hauptgebäude der Leibniz Universität
    Rc(x, cx - 78, by - 34, 156, 34, sand); Rc(x, cx - 78, by - 38, 156, 5, sandD);
    for (const o of [-78, 62]) { Rc(x, cx + o, by - 48, 16, 48, '#ddc995'); spire(x, cx + o + 8, by - 48, 18, 16, '#475569'); }
    Rc(x, cx - 14, by - 62, 28, 62, '#e9dcb5'); spire(x, cx, by - 62, 32, 30, '#475569');
    for (const o of [-14, 14]) { spire(x, cx + o, by - 62, 6, 14, '#475569'); }
    win(x, cx - 72, by - 28, 6, 2, 9, 12, 4, 7, '#3f3a2e'); win(x, cx + 20, by - 28, 6, 2, 9, 12, 4, 7, '#3f3a2e');
    x.fillStyle = '#3f3a2e'; x.beginPath(); x.arc(cx, by - 40, 6, Math.PI, 0); x.fill(); Rc(x, cx - 6, by - 40, 12, 14, '#3f3a2e');
  };
  I.christuskirche = (x, cx, by) => {  // neugotische Backsteinkirche mit hohem Turm
    Rc(x, cx - 50, by - 30, 70, 30, brick); P(x, [[cx - 52, by - 30], [cx - 15, by - 50], [cx + 22, by - 30]], '#57534e');
    Rc(x, cx + 14, by - 74, 22, 74, brick); for (const o of [14, 36]) spire(x, cx + o, by - 74, 6, 12, '#a8a29e');
    spire(x, cx + 25, by - 74, 22, 50, '#334155');
    win(x, cx - 44, by - 24, 5, 1, 12, 0, 5, 14, '#fcd34d');
    x.fillStyle = '#fcd34d'; x.beginPath(); x.arc(cx + 25, by - 58, 5, 0, 7); x.fill();
  };
  I.lutherkirche = (x, cx, by) => {
    Rc(x, cx - 46, by - 26, 64, 26, '#b45309'); P(x, [[cx - 48, by - 26], [cx - 14, by - 42], [cx + 20, by - 26]], '#44403c');
    Rc(x, cx + 14, by - 64, 20, 64, '#b45309'); spire(x, cx + 24, by - 64, 22, 36, copper);
    win(x, cx - 40, by - 20, 4, 1, 12, 0, 5, 12, '#fde68a'); arc(x, cx + 24, by - 50, 4, '#fde68a');
  };
  I.hbf_hannover = (x, cx, by) => {    // Bahnhofsfassade mit Rundbögen + Ernst-August-Reiterdenkmal davor
    Rc(x, cx - 80, by - 40, 160, 40, '#c8b48a'); Rc(x, cx - 20, by - 54, 40, 54, '#d6c39b');
    x.fillStyle = '#3b3326'; for (let i = 0; i < 7; i++) { const ax = cx - 74 + i * 22; if (Math.abs(ax - cx + 4) < 20) continue; x.beginPath(); x.arc(ax + 6, by - 22, 6, Math.PI, 0); x.fill(); x.fillRect(ax, by - 22, 12, 18); }
    x.beginPath(); x.arc(cx, by - 26, 12, Math.PI, 0); x.fill(); x.fillRect(cx - 12, by - 26, 24, 26);
    arc(x, cx, by - 46, 5, '#f8fafc'); x.strokeStyle = '#111'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx, by - 46); x.lineTo(cx, by - 49); x.moveTo(cx, by - 46); x.lineTo(cx + 2, by - 46); x.stroke();
    // Reiter
    const rx = cx - 52, ry = by + 6; Rc(x, rx - 10, ry - 8, 20, 8, '#6b7280'); x.fillStyle = '#365314';
    x.beginPath(); x.ellipse(rx, ry - 14, 9, 5, 0, 0, 7); x.fill(); x.fillRect(rx - 7, ry - 12, 2, 5); x.fillRect(rx + 5, ry - 12, 2, 5); x.beginPath(); x.ellipse(rx + 9, ry - 19, 3, 4, 0.4, 0, 7); x.fill(); x.fillRect(rx - 2, ry - 26, 4, 9); arc(x, rx, ry - 28, 2.5, '#365314');
  };
  I.hafen = (x, cx, by) => {           // Containerkran + Container
    x.strokeStyle = '#f59e0b'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 30, by); x.lineTo(cx - 30, by - 70); x.moveTo(cx - 6, by); x.lineTo(cx - 6, by - 70); x.moveTo(cx - 50, by - 66); x.lineTo(cx + 40, by - 66); x.stroke();
    x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx + 20, by - 66); x.lineTo(cx + 20, by - 40); x.stroke(); Rc(x, cx + 12, by - 40, 16, 8, '#3b82f6');
    const cols = ['#ef4444', '#22c55e', '#3b82f6', '#eab308', '#a855f7']; for (let i = 0; i < 6; i++) Rc(x, cx + 2 + (i % 3) * 22, by - 10 - Math.floor(i / 3) * 9, 20, 8, cols[i % 5]);
  };
  I.hochhaus = (x, cx, by) => {
    const g = x.createLinearGradient(cx - 16, 0, cx + 16, 0); g.addColorStop(0, '#1e293b'); g.addColorStop(1, '#64748b');
    Rc(x, cx - 16, by - 104, 32, 104, g); win(x, cx - 12, by - 98, 4, 16, 7, 6, 4, 2, 'rgba(253,230,138,0.75)');
    Rc(x, cx - 34, by - 24, 68, 24, '#475569'); win(x, cx - 30, by - 20, 8, 2, 8, 9, 5, 4, 'rgba(253,230,138,0.6)');
  };
  I.sbahn = (x, cx, by) => {
    Rc(x, cx - 40, by - 22, 80, 4, '#94a3b8'); Rc(x, cx - 36, by - 18, 3, 18, '#64748b'); Rc(x, cx + 33, by - 18, 3, 18, '#64748b');
    Rc(x, cx - 2, by - 50, 4, 28, '#94a3b8'); arc(x, cx, by - 56, 11, '#16a34a'); x.fillStyle = '#fff'; x.font = '800 14px system-ui'; x.textAlign = 'center'; x.fillText('S', cx, by - 51);
  };
  // ---------------- Herrenhausen
  I.schloss_herrenhausen = (x, cx, by) => {
    Rc(x, cx - 84, by - 28, 168, 28, '#f3e8c8'); Rc(x, cx - 84, by - 32, 168, 5, '#94a3b8');
    Rc(x, cx - 30, by - 40, 60, 40, '#f8f0d8'); P(x, [[cx - 34, by - 40], [cx, by - 56], [cx + 34, by - 40]], '#f8f0d8');
    x.fillStyle = '#d6c7a0'; for (let i = 0; i < 6; i++) x.fillRect(cx - 26 + i * 10, by - 36, 4, 34);
    win(x, cx - 78, by - 24, 5, 2, 9, 11, 4, 7, '#64748b'); win(x, cx + 38, by - 24, 5, 2, 9, 11, 4, 7, '#64748b');
    Rc(x, cx - 1, by - 72, 2, 16, '#cbd5e1'); Rc(x, cx + 1, by - 72, 12, 8, '#dc2626');
  };
  I.fontaene = (x, cx, by) => {        // Becken – der Strahl wird pro Bild animiert
    x.fillStyle = '#e7e5e4'; x.beginPath(); x.ellipse(cx, by - 6, 40, 11, 0, 0, 7); x.fill();
    x.fillStyle = '#0ea5e9'; x.beginPath(); x.ellipse(cx, by - 7, 34, 8, 0, 0, 7); x.fill();
  };
  I.glashaus = (x, cx, by) => {
    x.fillStyle = glassG(x, cx, by, 50); x.beginPath(); x.moveTo(cx - 60, by); x.lineTo(cx - 60, by - 22); x.quadraticCurveTo(cx - 30, by - 50, cx, by - 52); x.quadraticCurveTo(cx + 30, by - 50, cx + 60, by - 22); x.lineTo(cx + 60, by); x.closePath(); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.45)'; x.lineWidth = 1; for (let i = -5; i <= 5; i++) { x.beginPath(); x.moveTo(cx + i * 11, by); x.lineTo(cx + i * 11, by - 50 + Math.abs(i) * 5); x.stroke(); }
    for (let i = 0; i < 5; i++) arc(x, cx - 40 + i * 20, by - 8, 6, 'rgba(34,197,94,0.7)');
  };
  I.villa = (x, cx, by) => {
    Rc(x, cx - 46, by - 30, 92, 30, '#f1f5f9'); P(x, [[cx - 50, by - 30], [cx, by - 44], [cx + 50, by - 30]], '#94a3b8');
    P(x, [[cx - 18, by - 30], [cx, by - 40], [cx + 18, by - 30]], '#e2e8f0'); x.fillStyle = '#cbd5e1'; for (let i = 0; i < 4; i++) x.fillRect(cx - 15 + i * 9, by - 30, 3, 30);
    win(x, cx - 40, by - 24, 2, 2, 10, 11, 5, 7, '#475569'); win(x, cx + 25, by - 24, 2, 2, 10, 11, 5, 7, '#475569');
  };
  I.orangerie = (x, cx, by) => {
    Rc(x, cx - 80, by - 30, 160, 30, '#f5e6c4'); Rc(x, cx - 82, by - 34, 164, 5, '#a8a29e');
    x.fillStyle = 'rgba(253,230,138,0.85)'; for (let i = 0; i < 11; i++) { const wx = cx - 74 + i * 14; x.beginPath(); x.arc(wx + 4, by - 20, 4, Math.PI, 0); x.fill(); x.fillRect(wx, by - 20, 8, 16); }
  };
  I.tempel = (x, cx, by) => {          // Rundtempel (Leibniztempel / Monopteros)
    Rc(x, cx - 30, by - 8, 60, 8, '#d6d3d1');
    x.fillStyle = '#f5f5f4'; for (let i = 0; i < 6; i++) x.fillRect(cx - 24 + i * 9.2, by - 40, 4, 32);
    Rc(x, cx - 30, by - 46, 60, 7, '#e7e5e4'); x.fillStyle = '#a8a29e'; x.beginPath(); x.ellipse(cx, by - 46, 30, 18, 0, Math.PI, 0); x.fill();
    arc(x, cx, by - 65, 3, '#fbbf24');
  };
  // ---------------- Kiel
  I.rathaus_kiel = (x, cx, by) => {
    Rc(x, cx - 60, by - 30, 90, 30, '#b45309'); P(x, [[cx - 62, by - 30], [cx - 15, by - 44], [cx + 32, by - 30]], '#57534e');
    Rc(x, cx + 22, by - 98, 22, 98, '#c2410c'); Rc(x, cx + 19, by - 70, 28, 4, '#fde68a');
    x.fillStyle = copper; x.beginPath(); x.moveTo(cx + 20, by - 98); x.quadraticCurveTo(cx + 33, by - 118, cx + 46, by - 98); x.fill(); Rc(x, cx + 32, by - 128, 2, 14, copper);
    win(x, cx - 54, by - 24, 7, 2, 11, 11, 5, 6, '#fde68a'); arc(x, cx + 33, by - 84, 6, '#f8fafc');
  };
  I.bahnhof = (x, cx, by) => {
    x.fillStyle = glassG(x, cx, by, 40); x.beginPath(); x.moveTo(cx - 70, by); x.lineTo(cx - 70, by - 20); x.quadraticCurveTo(cx, by - 46, cx + 70, by - 20); x.lineTo(cx + 70, by); x.closePath(); x.fill();
    Rc(x, cx - 24, by - 48, 48, 48, '#c8b48a'); P(x, [[cx - 28, by - 48], [cx, by - 62], [cx + 28, by - 48]], '#a16207');
    arc(x, cx, by - 36, 7, '#f8fafc'); x.fillStyle = '#3b3326'; x.beginPath(); x.arc(cx, by - 14, 9, Math.PI, 0); x.fill(); x.fillRect(cx - 9, by - 14, 18, 14);
  };
  I.schloss_kiel = (x, cx, by) => {
    Rc(x, cx - 70, by - 26, 110, 26, '#e2e8f0'); win(x, cx - 66, by - 22, 12, 2, 9, 10, 5, 6, '#334155');
    Rc(x, cx + 40, by - 40, 34, 40, '#9a3412'); P(x, [[cx + 38, by - 40], [cx + 57, by - 54], [cx + 76, by - 40]], '#44403c'); win(x, cx + 45, by - 34, 3, 2, 9, 14, 4, 8, '#fde68a');
  };
  I.schleuse = (x, cx, by) => {
    Rc(x, cx - 70, by - 22, 140, 22, '#1e3a5f'); Rc(x, cx - 70, by - 26, 140, 4, '#9ca3af'); Rc(x, cx - 70, by - 2, 140, 4, '#9ca3af');
    for (const o of [-48, 44]) { Rc(x, cx + o, by - 30, 6, 32, '#475569'); }
    Rc(x, cx - 6, by - 60, 12, 34, '#f8fafc'); Rc(x, cx - 6, by - 52, 12, 6, '#dc2626'); Rc(x, cx - 8, by - 64, 16, 5, '#334155');
  };
  I.leuchtturm = (x, cx, by) => {
    P(x, [[cx - 12, by], [cx - 7, by - 76], [cx + 7, by - 76], [cx + 12, by]], '#f8fafc');
    x.fillStyle = '#dc2626'; [[0.15, 0.3], [0.5, 0.65]].forEach(([a, b]) => { const y1 = by - 76 * b, y2 = by - 76 * a; x.fillRect(cx - 11 + 4 * a, y1, 22 - 8 * a, y2 - y1); });
    Rc(x, cx - 9, by - 86, 18, 10, 'rgba(253,230,138,0.95)'); P(x, [[cx - 11, by - 86], [cx, by - 96], [cx + 11, by - 86]], '#334155');
  };
  I.ehrenmal = (x, cx, by) => {        // Marine-Ehrenmal Laboe: hoher, gebogener Backsteinturm
    x.fillStyle = brickD; x.beginPath(); x.moveTo(cx - 20, by); x.lineTo(cx - 12, by - 90); x.quadraticCurveTo(cx - 4, by - 112, cx + 14, by - 120); x.lineTo(cx + 10, by - 92); x.lineTo(cx + 14, by); x.closePath(); x.fill();
    Rc(x, cx - 46, by - 14, 92, 14, '#78350f'); x.strokeStyle = 'rgba(253,230,138,0.6)'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 2, by - 100); x.lineTo(cx - 6, by - 10); x.stroke();
  };
  // ---------------- Köln
  I.dom = (x, cx, by) => {             // zwei gotische Türme
    const st = '#57534e', st2 = '#78716c';
    Rc(x, cx - 70, by - 44, 140, 44, st2); P(x, [[cx - 70, by - 44], [cx - 10, by - 64], [cx + 70, by - 44]], '#44403c');
    for (const o of [-44, 20]) { Rc(x, cx + o, by - 110, 24, 110, st); spire(x, cx + o + 12, by - 110, 24, 40, '#3f3a36'); for (const p of [0, 24]) spire(x, cx + o + p, by - 110, 5, 12, st2); win(x, cx + o + 6, by - 100, 2, 4, 7, 22, 4, 14, 'rgba(253,230,138,0.7)'); }
    win(x, cx - 14, by - 36, 3, 1, 10, 0, 5, 20, 'rgba(253,230,138,0.7)');
  };
  I.arena = (x, cx, by) => {
    x.fillStyle = '#e2e8f0'; x.beginPath(); x.ellipse(cx, by - 14, 56, 16, 0, 0, 7); x.fill();
    x.fillStyle = 'rgba(56,189,248,0.6)'; x.beginPath(); x.ellipse(cx, by - 16, 48, 10, 0, 0, 7); x.fill();
    x.strokeStyle = '#cbd5e1'; x.lineWidth = 6; x.beginPath(); x.moveTo(cx - 40, by - 12); x.quadraticCurveTo(cx, by - 120, cx + 40, by - 12); x.stroke();
  };
  I.glasturm = (x, cx, by) => {
    const g = x.createLinearGradient(cx - 20, 0, cx + 20, 0); g.addColorStop(0, '#0f172a'); g.addColorStop(0.5, '#38bdf8'); g.addColorStop(1, '#1e3a5f');
    P(x, [[cx - 20, by], [cx - 20, by - 96], [cx, by - 110], [cx + 20, by - 96], [cx + 20, by]], g);
    win(x, cx - 16, by - 92, 4, 15, 9, 6, 6, 1.5, 'rgba(224,242,254,0.5)');
  };
  I.kranhaus = (x, cx, by) => {        // drei umgedrehte L-Hochhäuser am Rheinauhafen
    for (let i = 0; i < 3; i++) { const ox = cx - 60 + i * 44; Rc(x, ox, by - 60, 12, 60, '#94a3b8'); Rc(x, ox - 4, by - 76, 40, 18, '#cbd5e1'); win(x, ox, by - 73, 6, 2, 6, 7, 3, 3, 'rgba(56,189,248,0.7)'); }
  };
  I.schokomuseum = (x, cx, by) => {
    x.fillStyle = 'rgba(148,163,184,0.85)'; x.beginPath(); x.moveTo(cx - 60, by); x.lineTo(cx - 70, by - 22); x.lineTo(cx + 50, by - 22); x.lineTo(cx + 66, by); x.closePath(); x.fill();
    x.fillStyle = glassG(x, cx, by - 22, 26); x.beginPath(); x.moveTo(cx - 50, by - 22); x.lineTo(cx - 40, by - 46); x.lineTo(cx + 30, by - 46); x.lineTo(cx + 46, by - 22); x.closePath(); x.fill();
    Rc(x, cx - 38, by - 54, 8, 8, '#78350f'); Rc(x, cx - 26, by - 52, 8, 6, '#92400e');
  };
  I.romanisch = (x, cx, by) => {       // Groß St. Martin: Vierungsturm mit vier Ecktürmchen
    Rc(x, cx - 50, by - 28, 100, 28, '#d6cfc0'); P(x, [[cx - 52, by - 28], [cx, by - 40], [cx + 52, by - 28]], '#57534e');
    Rc(x, cx - 18, by - 80, 36, 52, '#e7e0d0'); P(x, [[cx - 20, by - 80], [cx, by - 104], [cx + 20, by - 80]], '#334155');
    for (const o of [-18, 14]) { Rc(x, cx + o, by - 92, 6, 14, '#e7e0d0'); spire(x, cx + o + 3, by - 92, 8, 10, '#334155'); }
    win(x, cx - 12, by - 72, 3, 3, 10, 14, 4, 8, '#57534e');
  };
  // ---------------- München
  I.frauenkirche = (x, cx, by) => {    // Backstein mit zwei "welschen Hauben"
    Rc(x, cx - 66, by - 36, 132, 36, '#b45309'); P(x, [[cx - 66, by - 36], [cx, by - 58], [cx + 66, by - 36]], '#7c2d12');
    for (const o of [-34, 10]) { Rc(x, cx + o, by - 100, 24, 100, '#c2410c'); x.fillStyle = '#14b8a6'; x.beginPath(); x.ellipse(cx + o + 12, by - 106, 13, 10, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(cx + o + 4, by - 112); x.quadraticCurveTo(cx + o + 12, by - 128, cx + o + 20, by - 112); x.fill(); Rc(x, cx + o + 11, by - 134, 2, 10, '#fbbf24'); win(x, cx + o + 8, by - 92, 1, 3, 0, 24, 8, 12, 'rgba(253,230,138,0.6)'); }
  };
  I.neues_rathaus = (x, cx, by) => {
    Rc(x, cx - 70, by - 40, 140, 40, '#78716c'); for (let i = 0; i < 8; i++) spire(x, cx - 66 + i * 19, by - 40, 6, 12, '#57534e');
    Rc(x, cx - 10, by - 104, 20, 104, '#a8a29e'); spire(x, cx, by - 104, 20, 22, '#44403c'); arc(x, cx, by - 82, 6, '#f8fafc');
    win(x, cx - 64, by - 32, 12, 2, 11, 14, 5, 8, 'rgba(253,230,138,0.7)');
  };
  I.chinaturm = (x, cx, by) => {
    for (let i = 0; i < 5; i++) { const w = 54 - i * 9, y = by - 4 - i * 17; Rc(x, cx - w / 2 + 6, y - 12, w - 12, 12, '#92400e'); x.fillStyle = '#15803d'; x.beginPath(); x.moveTo(cx - w / 2, y - 10); x.quadraticCurveTo(cx, y - 18, cx + w / 2, y - 10); x.lineTo(cx + w / 2 - 6, y - 16); x.lineTo(cx - w / 2 + 6, y - 16); x.closePath(); x.fill(); }
    Rc(x, cx - 1, by - 100, 2, 14, '#fbbf24');
  };
  I.olympiaturm = (x, cx, by) => {
    P(x, [[cx - 6, by], [cx - 3, by - 110], [cx + 3, by - 110], [cx + 6, by]], '#cbd5e1');
    Rc(x, cx - 12, by - 106, 24, 12, '#94a3b8'); Rc(x, cx - 1.5, by - 140, 3, 34, '#e2e8f0'); Rc(x, cx - 2, by - 128, 4, 5, '#dc2626');
    x.strokeStyle = 'rgba(203,213,225,0.7)'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(cx + 14, by); x.quadraticCurveTo(cx + 40, by - 36, cx + 80, by - 6); x.moveTo(cx + 26, by); x.quadraticCurveTo(cx + 56, by - 26, cx + 90, by); x.stroke();
    x.fillStyle = 'rgba(186,230,253,0.25)'; x.beginPath(); x.moveTo(cx + 14, by); x.quadraticCurveTo(cx + 40, by - 36, cx + 80, by - 6); x.lineTo(cx + 90, by); x.closePath(); x.fill();
  };
  I.engel = (x, cx, by) => {           // Friedensengel: Säule mit goldenem Engel
    Rc(x, cx - 26, by - 12, 52, 12, '#d6d3d1'); Rc(x, cx - 7, by - 80, 14, 68, '#e7e5e4'); Rc(x, cx - 10, by - 84, 20, 5, '#d6d3d1');
    x.fillStyle = '#fbbf24'; P(x, [[cx, by - 108], [cx + 4, by - 86], [cx - 4, by - 86]], '#fbbf24');
    x.beginPath(); x.ellipse(cx - 8, by - 100, 8, 3, -0.5, 0, 7); x.fill(); x.beginPath(); x.ellipse(cx + 8, by - 100, 8, 3, 0.5, 0, 7); x.fill();
  };
  I.allianz = (x, cx, by) => {
    x.fillStyle = '#e2e8f0'; x.beginPath(); x.ellipse(cx, by - 16, 54, 18, 0, 0, 7); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 1; for (let i = -4; i <= 4; i++) { x.beginPath(); x.ellipse(cx, by - 16, 54 * Math.abs(i) / 4, 18, 0, Math.PI, 0); x.stroke(); }
  };
  I.hbf_modern = (x, cx, by) => {
    Rc(x, cx - 70, by - 30, 140, 30, '#94a3b8'); x.fillStyle = glassG(x, cx, by, 30); x.fillRect(cx - 66, by - 26, 132, 20);
    Rc(x, cx - 70, by - 36, 140, 6, '#475569'); x.fillStyle = '#fff'; x.font = '800 10px system-ui'; x.textAlign = 'center'; x.fillText('HAUPTBAHNHOF', cx, by - 40);
  };
  I.klagesmarkt = (x, cx, by) => {      // Marktstände mit gestreiften Markisen, Bäume am Platz
    for (const o of [-62, 62]) { arc(x, cx + o, by - 30, 14, 'rgba(34,197,94,0.75)'); Rc(x, cx + o - 2, by - 18, 4, 18, '#78350f'); }
    const cols = [['#ef4444', '#fef2f2'], ['#16a34a', '#f0fdf4'], ['#2563eb', '#eff6ff']];
    cols.forEach(([a, b], i) => { const X = cx - 44 + i * 30; Rc(x, X, by - 16, 26, 16, '#a16207');
      for (let k = 0; k < 4; k++) { x.fillStyle = k % 2 ? b : a; x.beginPath(); x.moveTo(X - 3 + k * 8, by - 18); x.lineTo(X + 5 + k * 8, by - 18); x.lineTo(X + 4 + k * 7, by - 28); x.lineTo(X - 1 + k * 7, by - 28); x.closePath(); x.fill(); }
      for (let k = 0; k < 3; k++) arc(x, X + 6 + k * 7, by - 11, 2.6, ['#f97316', '#facc15', '#84cc16'][(i + k) % 3]); });
  };
  I.engelbosteler = (x, cx, by) => {    // Ladenzeile + Stadtbahn
    const fac = ['#f59e0b', '#ef4444', '#a855f7', '#22c55e', '#38bdf8'];
    fac.forEach((f, i) => { const X = cx - 70 + i * 28, h = 44 + (i % 2) * 10; Rc(x, X, by - h, 26, h, f); x.globalAlpha = 0.25; Rc(x, X, by - h, 26, h, '#000'); x.globalAlpha = 1; win(x, X + 4, by - h + 6, 3, Math.floor((h - 20) / 10), 7, 10, 4, 5, 'rgba(253,230,138,0.85)'); Rc(x, X + 2, by - 12, 22, 12, 'rgba(224,242,254,0.8)'); });
    // Stadtbahnwagen
    const ty = by + 2; Rc(x, cx - 58, ty - 14, 116, 14, '#a3e635'); Rc(x, cx - 58, ty - 6, 116, 3, '#3f6212'); win(x, cx - 52, ty - 12, 10, 1, 11, 0, 7, 5, '#1e293b');
    x.strokeStyle = '#94a3b8'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx - 10, ty - 14); x.lineTo(cx, ty - 22); x.lineTo(cx + 10, ty - 14); x.stroke();
  };
  I.schule = (x, cx, by) => {           // Schulgebäude mit Uhr, Fahne und Schulhof
    Rc(x, cx - 62, by - 52, 96, 52, '#c2410c'); Rc(x, cx - 64, by - 56, 100, 5, '#57534e');
    win(x, cx - 56, by - 46, 8, 3, 11, 14, 6, 8, 'rgba(253,230,138,0.85)');
    Rc(x, cx - 22, by - 16, 16, 16, '#3b2f20'); arc(x, cx - 14, by - 64, 8, '#f8fafc'); x.strokeStyle = '#111'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(cx - 14, by - 64); x.lineTo(cx - 14, by - 69); x.moveTo(cx - 14, by - 64); x.lineTo(cx - 10, by - 64); x.stroke();
    Rc(x, cx + 50, by - 70, 2, 70, '#cbd5e1'); Rc(x, cx + 52, by - 70, 14, 4, '#111'); Rc(x, cx + 52, by - 66, 14, 4, '#dc2626'); Rc(x, cx + 52, by - 62, 14, 4, '#facc15');
    x.strokeStyle = 'rgba(203,213,225,0.7)'; x.lineWidth = 1; for (let i = 0; i < 8; i++) { x.beginPath(); x.moveTo(cx + 36 + i * 4, by); x.lineTo(cx + 36 + i * 4, by - 8); x.stroke(); }
    arc(x, cx + 40, by - 3, 3, '#f97316');
  };
  // ---------------- Ostsee & Holstein
  I.seebruecke = (x, cx, by) => {        // Seebrücke mit Teehaus am Ende
    Rc(x, cx, by - 14, 150, 6, '#a8a29e'); x.fillStyle = '#78716c'; for (let i = 0; i < 10; i++) x.fillRect(cx + 4 + i * 15, by - 8, 2, 10);
    Rc(x, cx + 120, by - 40, 46, 26, '#f8fafc'); P(x, [[cx + 116, by - 40], [cx + 143, by - 58], [cx + 170, by - 40]], '#0f766e'); win(x, cx + 125, by - 34, 4, 1, 10, 0, 6, 10, 'rgba(253,230,138,0.85)');
  };
  I.strandkorb = (x, cx, by) => {
    const c = [['#2563eb', '#fff'], ['#dc2626', '#fff'], ['#16a34a', '#fff']];
    c.forEach(([a, b], i) => { const X = cx - 50 + i * 36; x.fillStyle = '#f5e6c4'; x.beginPath(); x.moveTo(X, by); x.lineTo(X, by - 30); x.quadraticCurveTo(X + 14, by - 44, X + 28, by - 30); x.lineTo(X + 28, by); x.closePath(); x.fill(); for (let k = 0; k < 3; k++) { x.fillStyle = k % 2 ? b : a; x.fillRect(X + 3 + k * 7.5, by - 30, 7, 18); } Rc(x, X, by - 8, 28, 8, '#d6c39b'); });
    x.fillStyle = 'rgba(253,230,138,0.25)'; x.beginPath(); x.ellipse(cx, by + 2, 70, 6, 0, 0, 7); x.fill();
  };
  I.musikmuschel = (x, cx, by) => {      // Konzertmuschel im Kurpark
    Rc(x, cx - 44, by - 8, 88, 8, '#d6d3d1');
    x.fillStyle = '#f8fafc'; x.beginPath(); x.moveTo(cx - 40, by - 8); x.quadraticCurveTo(cx - 40, by - 60, cx, by - 62); x.quadraticCurveTo(cx + 40, by - 60, cx + 40, by - 8); x.closePath(); x.fill();
    x.strokeStyle = '#cbd5e1'; x.lineWidth = 1.5; for (let i = 1; i < 4; i++) { x.beginPath(); x.ellipse(cx, by - 8, 40 * i / 4, 54 * i / 4, 0, Math.PI, 0); x.stroke(); }
    for (const o of [-62, 62]) { arc(x, cx + o, by - 24, 14, 'rgba(34,197,94,0.75)'); Rc(x, cx + o - 2, by - 12, 4, 12, '#78350f'); }
  };
  I.rathaus_klein = (x, cx, by) => {
    Rc(x, cx - 50, by - 34, 100, 34, '#e7d3b0'); P(x, [[cx - 54, by - 34], [cx, by - 52], [cx + 54, by - 34]], '#9a3412');
    Rc(x, cx - 8, by - 72, 16, 22, '#e7d3b0'); spire(x, cx, by - 72, 18, 16, '#0f766e'); arc(x, cx, by - 62, 4, '#f8fafc');
    win(x, cx - 44, by - 28, 8, 2, 11.5, 12, 5, 7, '#3f3a2e'); Rc(x, cx - 6, by - 14, 12, 14, '#3b2f20');
  };
  I.kutter = (x, cx, by) => {            // kleiner Hafen mit Fischkuttern
    Rc(x, cx - 60, by - 6, 120, 6, '#78716c');
    for (const [o, c] of [[-40, '#dc2626'], [8, '#2563eb']]) { x.fillStyle = c; x.beginPath(); x.moveTo(cx + o - 18, by - 16); x.lineTo(cx + o + 18, by - 16); x.lineTo(cx + o + 12, by - 6); x.lineTo(cx + o - 14, by - 6); x.closePath(); x.fill(); Rc(x, cx + o - 6, by - 26, 12, 10, '#f8fafc'); Rc(x, cx + o + 6, by - 46, 2, 30, '#94a3b8'); x.strokeStyle = '#94a3b8'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx + o + 7, by - 46); x.lineTo(cx + o + 22, by - 16); x.stroke(); }
    Rc(x, cx + 40, by - 30, 16, 24, '#f8fafc'); Rc(x, cx + 40, by - 22, 16, 5, '#dc2626');
  };
  I.kalkberg = (x, cx, by) => {          // Kalkberg mit Freilichtbühne
    x.fillStyle = '#e7e5e4'; x.beginPath(); x.moveTo(cx - 80, by); x.lineTo(cx - 50, by - 50); x.lineTo(cx - 20, by - 66); x.lineTo(cx + 10, by - 72); x.lineTo(cx + 40, by - 54); x.lineTo(cx + 80, by); x.closePath(); x.fill();
    x.fillStyle = '#a8a29e'; x.beginPath(); x.moveTo(cx - 20, by - 66); x.lineTo(cx - 10, by - 40); x.lineTo(cx + 10, by - 72); x.closePath(); x.fill();
    x.fillStyle = '#57534e'; for (let r = 0; r < 4; r++) { x.beginPath(); x.ellipse(cx, by - 6, 30 + r * 10, 6 + r * 3, 0, Math.PI, 0); x.lineWidth = 2; x.strokeStyle = '#78716c'; x.stroke(); }
    Rc(x, cx - 18, by - 12, 36, 8, '#92400e'); arc(x, cx + 50, by - 60, 7, 'rgba(34,197,94,0.7)'); arc(x, cx - 56, by - 44, 8, 'rgba(34,197,94,0.7)');
  };
  I.marmelade = (x, cx, by) => {         // Marmeladenfabrik mit Schornstein und großem Glas
    Rc(x, cx - 70, by - 40, 110, 40, '#b45309'); for (let i = 0; i < 4; i++) P(x, [[cx - 70 + i * 27.5, by - 40], [cx - 56 + i * 27.5, by - 54], [cx - 42 + i * 27.5, by - 40]], '#7c2d12');
    win(x, cx - 64, by - 32, 9, 2, 11.5, 14, 6, 8, 'rgba(253,230,138,0.8)'); Rc(x, cx + 22, by - 90, 12, 50, '#9a3412'); Rc(x, cx + 20, by - 94, 16, 5, '#57534e');
    Rc(x, cx + 46, by - 40, 30, 40, 'rgba(220,38,38,0.85)'); Rc(x, cx + 44, by - 46, 34, 7, '#f8fafc'); x.fillStyle = '#fca5a5'; x.fillRect(cx + 50, by - 34, 6, 22);
    x.fillStyle = '#facc15'; x.beginPath(); x.ellipse(cx + 61, by - 50, 17, 4, 0, 0, 7); x.fill();
  };
  I.therme = (x, cx, by) => {
    x.fillStyle = glassG(x, cx, by, 36); x.beginPath(); x.moveTo(cx - 64, by); x.lineTo(cx - 64, by - 20); x.quadraticCurveTo(cx, by - 52, cx + 64, by - 20); x.lineTo(cx + 64, by); x.closePath(); x.fill();
    x.fillStyle = '#22d3ee'; x.beginPath(); x.ellipse(cx, by - 6, 46, 5, 0, 0, 7); x.fill();
    x.strokeStyle = 'rgba(255,255,255,0.5)'; x.lineWidth = 2; for (const o of [-20, 0, 20]) { x.beginPath(); x.moveTo(cx + o, by - 56); x.quadraticCurveTo(cx + o + 6, by - 64, cx + o, by - 72); x.quadraticCurveTo(cx + o - 6, by - 80, cx + o, by - 88); x.stroke(); }
  };
  I.segelschiff = (x, cx, by) => {       // Viermastbark
    x.fillStyle = '#111827'; x.beginPath(); x.moveTo(cx - 80, by - 18); x.lineTo(cx + 84, by - 18); x.lineTo(cx + 66, by); x.lineTo(cx - 70, by); x.closePath(); x.fill(); Rc(x, cx - 76, by - 14, 150, 3, '#f8fafc'); Rc(x, cx - 76, by - 9, 150, 2, '#dc2626');
    for (let i = 0; i < 4; i++) { const mx = cx - 52 + i * 34; Rc(x, mx - 1, by - 100, 2.5, 82, '#a16207'); for (let k = 0; k < 4; k++) Rc(x, mx - 13 + k, by - 92 + k * 18, 26 - 2 * k, 2, '#a16207'); }
    x.strokeStyle = 'rgba(203,213,225,0.5)'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx - 80, by - 18); x.lineTo(cx - 52, by - 100); x.lineTo(cx + 50, by - 100); x.lineTo(cx + 84, by - 18); x.stroke();
  };
  // ---------------- Lüneburg & Bremen
  I.wasserturm = (x, cx, by) => {
    Rc(x, cx - 14, by - 86, 28, 86, '#b45309'); x.fillStyle = '#9a3412'; x.beginPath(); x.ellipse(cx, by - 92, 24, 14, 0, 0, 7); x.fill();
    Rc(x, cx - 24, by - 100, 48, 10, '#c2410c'); spire(x, cx, by - 100, 40, 22, copper); win(x, cx - 8, by - 76, 2, 5, 12, 14, 4, 8, 'rgba(253,230,138,0.8)');
    for (const o of [-24, 20]) Rc(x, cx + o, by - 104, 4, 6, '#fde68a');
  };
  I.kran_alt = (x, cx, by) => {          // historischer Holzkran am Hafen
    Rc(x, cx - 18, by - 40, 36, 40, '#78350f'); P(x, [[cx - 22, by - 40], [cx, by - 62], [cx + 22, by - 40]], '#44403c');
    x.strokeStyle = '#92400e'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx + 12, by - 54); x.lineTo(cx + 52, by - 70); x.stroke();
    x.strokeStyle = '#d6d3d1'; x.lineWidth = 1; x.beginPath(); x.moveTo(cx + 50, by - 69); x.lineTo(cx + 50, by - 26); x.stroke(); Rc(x, cx + 44, by - 26, 12, 8, '#a16207');
    arc(x, cx, by - 22, 8, '#a16207'); x.strokeStyle = '#78350f'; x.beginPath(); x.arc(cx, by - 22, 8, 0, 7); x.stroke();
  };
  I.giebel = (x, cx, by) => {            // Backstein-Treppengiebel
    const cols = ['#9a3412', '#b45309', '#7c2d12', '#c2410c'];
    cols.forEach((c, i) => { const X = cx - 66 + i * 33, h = 48 + (i % 2) * 10; Rc(x, X, by - h, 31, h, c); for (let k = 0; k < 3; k++) Rc(x, X + k * 5, by - h - 6 - k * 6, 31 - k * 10, 6, c); win(x, X + 5, by - h + 8, 3, Math.floor((h - 14) / 12), 8, 12, 4, 7, 'rgba(253,230,138,0.8)'); });
  };
  I.saline = (x, cx, by) => {
    Rc(x, cx - 60, by - 30, 100, 30, '#e7e5e4'); P(x, [[cx - 64, by - 30], [cx - 10, by - 48], [cx + 44, by - 30]], '#57534e');
    Rc(x, cx + 46, by - 88, 14, 88, '#9a3412'); x.fillStyle = 'rgba(226,232,240,0.5)'; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(cx + 53 + i * 6, by - 96 - i * 10, 6 + i * 2, 0, 7); x.fill(); }
    win(x, cx - 54, by - 24, 7, 1, 13, 0, 7, 12, '#57534e');
  };
  I.rathaus_bremen = (x, cx, by) => {    // Renaissance-Fassade mit grünem Dach
    Rc(x, cx - 74, by - 42, 148, 42, '#a8a29e'); x.fillStyle = '#57534e'; for (let i = 0; i < 11; i++) { x.beginPath(); x.arc(cx - 66 + i * 13.2, by - 14, 5, Math.PI, 0); x.fill(); x.fillRect(cx - 71 + i * 13.2, by - 14, 10, 14); }
    Rc(x, cx - 74, by - 54, 148, 12, '#15803d'); for (const o of [-46, 0, 46]) { Rc(x, cx + o - 12, by - 74, 24, 22, '#d6d3d1'); P(x, [[cx + o - 14, by - 74], [cx + o, by - 88], [cx + o + 14, by - 74]], '#15803d'); }
    win(x, cx - 68, by - 38, 12, 1, 12, 0, 6, 10, 'rgba(253,230,138,0.7)');
  };
  I.roland = (x, cx, by) => {            // Roland-Statue
    Rc(x, cx - 14, by - 14, 28, 14, '#a8a29e'); Rc(x, cx - 8, by - 76, 16, 62, '#d6d3d1');
    arc(x, cx, by - 82, 7, '#d6d3d1'); P(x, [[cx - 12, by - 60], [cx - 4, by - 70], [cx - 4, by - 40], [cx - 12, by - 46]], '#64748b');
    Rc(x, cx + 7, by - 90, 2.5, 40, '#cbd5e1'); x.fillStyle = '#facc15'; x.beginPath(); x.moveTo(cx - 10, by - 92); x.lineTo(cx + 10, by - 92); x.lineTo(cx, by - 100); x.closePath(); x.fill();
  };
  I.musikanten = (x, cx, by) => {        // Esel, Hund, Katze, Hahn übereinander
    Rc(x, cx - 18, by - 10, 36, 10, '#78716c');
    x.fillStyle = '#9ca3af'; x.beginPath(); x.ellipse(cx, by - 22, 20, 11, 0, 0, 7); x.fill(); x.fillRect(cx - 14, by - 14, 4, 8); x.fillRect(cx + 10, by - 14, 4, 8); x.beginPath(); x.ellipse(cx + 22, by - 30, 6, 9, 0.4, 0, 7); x.fill(); x.fillRect(cx + 22, by - 44, 3, 10); x.fillRect(cx + 26, by - 42, 3, 9);
    x.fillStyle = '#a16207'; x.beginPath(); x.ellipse(cx, by - 40, 13, 7, 0, 0, 7); x.fill(); x.beginPath(); x.arc(cx + 13, by - 46, 5, 0, 7); x.fill();
    x.fillStyle = '#57534e'; x.beginPath(); x.ellipse(cx, by - 52, 8, 6, 0, 0, 7); x.fill(); P(x, [[cx + 4, by - 58], [cx + 8, by - 64], [cx + 9, by - 56]], '#57534e');
    x.fillStyle = '#b91c1c'; x.beginPath(); x.ellipse(cx, by - 64, 6, 5, 0, 0, 7); x.fill(); P(x, [[cx + 5, by - 66], [cx + 11, by - 64], [cx + 5, by - 62]], '#facc15'); P(x, [[cx - 2, by - 70], [cx + 1, by - 75], [cx + 3, by - 69]], '#dc2626');
  };
  I.fachwerk = (x, cx, by) => {          // kleine Fachwerkhäuser (Schnoor)
    for (let i = 0; i < 4; i++) { const X = cx - 64 + i * 32, h = 34 + (i % 2) * 8; Rc(x, X, by - h, 30, h, '#f5f5f4'); P(x, [[X - 2, by - h], [X + 15, by - h - 16], [X + 32, by - h]], '#9a3412');
      x.strokeStyle = '#44403c'; x.lineWidth = 2; x.strokeRect(X, by - h, 30, h); x.beginPath(); x.moveTo(X, by - h / 2); x.lineTo(X + 30, by - h / 2); x.moveTo(X + 15, by - h); x.lineTo(X + 15, by); x.moveTo(X, by - h); x.lineTo(X + 15, by - h / 2); x.stroke(); win(x, X + 4, by - h + 4, 2, 2, 16, h / 2, 6, 6, 'rgba(253,230,138,0.85)'); }
  };
  I.rathaus_barock = (x, cx, by) => {    // Lüneburger Rathaus
    Rc(x, cx - 70, by - 44, 140, 44, '#e7d3b0'); Rc(x, cx - 74, by - 48, 148, 6, '#78716c');
    win(x, cx - 62, by - 38, 10, 2, 13, 16, 6, 10, '#475569');
    Rc(x, cx - 12, by - 82, 24, 34, '#e7d3b0'); x.fillStyle = copper; x.beginPath(); x.ellipse(cx, by - 86, 14, 10, 0, 0, 7); x.fill(); spire(x, cx, by - 90, 8, 24, copper); arc(x, cx, by - 68, 5, '#facc15');
    for (const o of [-60, 60]) { Rc(x, cx + o - 2, by - 60, 4, 12, '#a8a29e'); arc(x, cx + o, by - 62, 4, '#a8a29e'); }
  };
  return I;
})();
