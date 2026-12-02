// midnox Netz – Spezialkarten: werden durch Erfolge freigeschaltet und sehen ganz anders aus
// Weihnachtsdorf (Schlitten), Mondbasis (Rover), Atlantis (U-Boote), Wilder Westen (Postkutschen),
// Spukstadt (Kürbiskutschen), Dino-Insel (Safari-Jeeps)
'use strict';
Object.assign(WEATHER, {
  polar:  { n: 'Schneetreiben', ic: '❄️', sp: 1.0, pax: 1.1 },
  vakuum: { n: 'Vakuum', ic: '🌑', sp: 1.15, pax: 1.0 },
  tiefsee:{ n: 'Tiefsee', ic: '🫧', sp: 0.95, pax: 1.0 },
  spuk:   { n: 'Geisternebel', ic: '👻', sp: 0.9, pax: 1.1 },
});
const SPECIAL = ['nordpol', 'westen', 'spuk', 'atlantis', 'dino', 'mond'];

// ---------------------------------------------------------------- Wahrzeichen
(() => {
  const P = (x, pts, f) => { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.closePath(); if (f) { x.fillStyle = f; x.fill(); } };
  const Rc = (x, X, Y, w, h, f) => { x.fillStyle = f; x.fillRect(X, Y, w, h); };
  const C = (x, X, Y, r, f) => { x.fillStyle = f; x.beginPath(); x.arc(X, Y, r, 0, 7); x.fill(); };
  const E = (x, X, Y, rx, ry, f) => { x.fillStyle = f; x.beginPath(); x.ellipse(X, Y, rx, ry, 0, 0, 7); x.fill(); };
  const win = (x, X, Y, n, dx, w, h, f) => { x.fillStyle = f; for (let i = 0; i < n; i++) x.fillRect(X + i * dx, Y, w, h); };
  const snowRoof = (x, X, Y, w, h) => { P(x, [[X - 6, Y], [X + w / 2, Y - h], [X + w + 6, Y]], '#7f1d1d'); P(x, [[X - 8, Y + 2], [X + w / 2, Y - h - 2], [X + w + 8, Y + 2], [X + w / 2, Y - h + 8]], '#f8fafc'); };
  const lamp = '#fde68a', I = IC;
  // Weihnachten
  I.santa_haus = (x, cx, by) => { Rc(x, cx - 60, by - 44, 120, 44, '#7c2d12'); for (let i = 0; i < 6; i++) Rc(x, cx - 60, by - 44 + i * 7.5, 120, 1.5, '#5b2109'); snowRoof(x, cx - 60, by - 44, 120, 40); Rc(x, cx + 26, by - 84, 14, 26, '#991b1b'); Rc(x, cx + 24, by - 88, 18, 6, '#f8fafc'); win(x, cx - 48, by - 34, 3, 22, 14, 14, lamp); Rc(x, cx + 22, by - 30, 18, 30, '#3f1d0b'); C(x, cx + 31, by - 36, 6, '#16a34a'); C(x, cx + 31, by - 36, 3, '#7c2d12'); };
  I.werkstatt = (x, cx, by) => { Rc(x, cx - 70, by - 38, 140, 38, '#b45309'); snowRoof(x, cx - 70, by - 38, 140, 30); win(x, cx - 60, by - 28, 5, 26, 16, 12, lamp); for (let i = 0; i < 3; i++) { Rc(x, cx - 40 + i * 30, by - 8, 12, 8, ['#ef4444', '#22c55e', '#3b82f6'][i]); Rc(x, cx - 35 + i * 30, by - 8, 2, 8, '#fde047'); } Rc(x, cx - 50, by - 86, 10, 22, '#57534e'); C(x, cx - 45, by - 96, 7, 'rgba(226,232,240,0.6)'); C(x, cx - 38, by - 108, 9, 'rgba(226,232,240,0.4)'); };
  I.stall = (x, cx, by) => { Rc(x, cx - 60, by - 34, 120, 34, '#92400e'); snowRoof(x, cx - 60, by - 34, 120, 26); Rc(x, cx - 16, by - 26, 32, 26, '#451a03'); x.strokeStyle = '#d6a76e'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 16, by - 26); x.lineTo(cx + 16, by); x.moveTo(cx + 16, by - 26); x.lineTo(cx - 16, by); x.stroke(); x.strokeStyle = '#78350f'; x.lineWidth = 2.5; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(cx + s * 40, by - 52); x.lineTo(cx + s * 34, by - 66); x.moveTo(cx + s * 37, by - 59); x.lineTo(cx + s * 46, by - 64); x.stroke(); } };
  I.post = (x, cx, by) => { Rc(x, cx - 46, by - 46, 92, 46, '#1e3a8a'); snowRoof(x, cx - 46, by - 46, 92, 26); Rc(x, cx - 30, by - 36, 60, 14, '#facc15'); x.fillStyle = '#1e3a8a'; x.font = '800 11px system-ui'; x.textAlign = 'center'; x.fillText('WUNSCHZETTEL', cx, by - 25); win(x, cx - 34, by - 16, 3, 26, 16, 10, lamp); for (let i = 0; i < 5; i++) { x.save(); x.translate(cx + 56 + (i % 2) * 8, by - 10 - i * 8); x.rotate(i * 0.4); Rc(x, -7, -4, 14, 9, '#f8fafc'); x.restore(); } };
  I.lebkuchen = (x, cx, by) => { Rc(x, cx - 44, by - 40, 88, 40, '#b45309'); P(x, [[cx - 54, by - 40], [cx, by - 82], [cx + 54, by - 40]], '#92400e'); x.strokeStyle = '#fff'; x.lineWidth = 3; x.beginPath(); for (let i = 0; i < 9; i++) x.arc(cx - 48 + i * 12, by - 40, 6, 0, Math.PI); x.stroke(); for (let i = 0; i < 5; i++) C(x, cx - 30 + i * 15, by - 56 + Math.abs(i - 2) * 5, 4, ['#ef4444', '#22c55e', '#3b82f6', '#facc15', '#ec4899'][i]); Rc(x, cx - 10, by - 24, 20, 24, '#7c2d12'); C(x, cx - 26, by - 26, 7, lamp); C(x, cx + 26, by - 26, 7, lamp); };
  I.tanne = (x, cx, by) => { Rc(x, cx - 6, by - 16, 12, 16, '#78350f'); for (let i = 0; i < 4; i++) P(x, [[cx - 46 + i * 9, by - 14 - i * 24], [cx, by - 52 - i * 24], [cx + 46 - i * 9, by - 14 - i * 24]], i % 2 ? '#166534' : '#15803d'); const t = (window.R && R.time) || 0; for (let i = 0; i < 14; i++) C(x, cx - 34 + (i * 37) % 68, by - 22 - (i * 13) % 84, 3.2, ['#ef4444', '#facc15', '#3b82f6', '#f472b6'][(i + Math.floor(t * 2)) % 4]); x.fillStyle = '#fde047'; x.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * Math.PI / 5, r = i % 2 ? 5 : 12; x.lineTo(cx + Math.cos(a) * r, by - 124 + Math.sin(a) * r); } x.fill(); };
  I.eisbahn = (x, cx, by) => { E(x, cx, by - 14, 70, 16, '#bae6fd'); x.strokeStyle = 'rgba(255,255,255,0.8)'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(cx - 10, by - 14, 40, 8, 0.2, 0, 4); x.stroke(); for (const s of [-30, 20]) { Rc(x, cx + s, by - 44, 6, 22, '#dc2626'); C(x, cx + s + 3, by - 48, 6, '#fcd34d'); } x.fillStyle = '#fff'; for (let i = 0; i < 6; i++) Rc(x, cx - 70 + i * 28, by - 34, 3, 20, '#94a3b8'); };
  // Mond
  I.lander = (x, cx, by) => { x.strokeStyle = '#cbd5e1'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - 34, by); x.lineTo(cx - 18, by - 28); x.moveTo(cx + 34, by); x.lineTo(cx + 18, by - 28); x.stroke(); Rc(x, cx - 26, by - 42, 52, 16, '#d4a017'); for (let i = 0; i < 6; i++) Rc(x, cx - 26 + i * 9, by - 42, 4, 16, '#b8860b'); P(x, [[cx - 20, by - 42], [cx - 14, by - 70], [cx + 14, by - 70], [cx + 20, by - 42]], '#94a3b8'); C(x, cx, by - 58, 6, '#1e293b'); Rc(x, cx + 12, by - 82, 2, 12, '#e2e8f0'); };
  I.dome = (x, cx, by) => { x.fillStyle = 'rgba(186,230,253,0.35)'; x.beginPath(); x.arc(cx, by, 56, Math.PI, 0); x.fill(); x.strokeStyle = '#e2e8f0'; x.lineWidth = 2; x.beginPath(); x.arc(cx, by, 56, Math.PI, 0); x.stroke(); for (let i = 1; i < 4; i++) { x.beginPath(); x.ellipse(cx, by, 56 * Math.cos(i * 0.4), 56, 0, Math.PI, 0); x.stroke(); } win(x, cx - 40, by - 14, 5, 18, 8, 8, lamp); Rc(x, cx - 60, by - 3, 120, 3, '#94a3b8'); };
  I.rocket = (x, cx, by) => { Rc(x, cx - 34, by - 6, 68, 6, '#475569'); Rc(x, cx + 22, by - 110, 6, 104, '#64748b'); for (let i = 0; i < 9; i++) Rc(x, cx + 14, by - 100 + i * 11, 14, 2, '#64748b'); x.fillStyle = '#f8fafc'; x.beginPath(); x.moveTo(cx - 10, by - 6); x.lineTo(cx - 10, by - 100); x.quadraticCurveTo(cx, by - 130, cx + 10, by - 100); x.lineTo(cx + 10, by - 6); x.fill(); Rc(x, cx - 10, by - 60, 20, 6, '#ef4444'); C(x, cx, by - 84, 4, '#38bdf8'); P(x, [[cx - 10, by - 30], [cx - 20, by - 6], [cx - 10, by - 6]], '#ef4444'); P(x, [[cx + 10, by - 30], [cx + 20, by - 6], [cx + 10, by - 6]], '#ef4444'); };
  I.dish = (x, cx, by) => { Rc(x, cx - 4, by - 40, 8, 40, '#94a3b8'); Rc(x, cx - 24, by - 6, 48, 6, '#64748b'); x.save(); x.translate(cx, by - 50); x.rotate(-0.5 + Math.sin(((window.R && R.time) || 0) * 0.2) * 0.3); x.fillStyle = '#e2e8f0'; x.beginPath(); x.ellipse(0, 0, 40, 14, 0, 0, Math.PI); x.fill(); x.strokeStyle = '#cbd5e1'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, 6); x.lineTo(0, -22); x.stroke(); C(x, 0, -24, 4, '#ef4444'); x.restore(); };
  I.greenhouse = (x, cx, by) => { x.fillStyle = 'rgba(134,239,172,0.3)'; for (const o of [-42, 0, 42]) { x.beginPath(); x.arc(cx + o, by, 26, Math.PI, 0); x.fill(); } for (const o of [-42, 0, 42]) for (let i = 0; i < 3; i++) C(x, cx + o - 10 + i * 10, by - 8 - (i % 2) * 6, 5, '#22c55e'); x.strokeStyle = '#e2e8f0'; x.lineWidth = 1.5; for (const o of [-42, 0, 42]) { x.beginPath(); x.arc(cx + o, by, 26, Math.PI, 0); x.stroke(); } };
  I.mine = (x, cx, by) => { P(x, [[cx - 60, by], [cx - 20, by - 50], [cx + 30, by - 40], [cx + 64, by]], '#52525b'); x.fillStyle = '#18181b'; x.beginPath(); x.arc(cx, by, 18, Math.PI, 0); x.fill(); Rc(x, cx - 50, by - 8, 26, 8, '#a16207'); Rc(x, cx - 46, by - 14, 18, 6, '#67e8f9'); x.strokeStyle = '#facc15'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx + 30, by - 40); x.lineTo(cx + 40, by - 80); x.lineTo(cx + 70, by - 60); x.stroke(); };
  // Atlantis
  I.tempel = (x, cx, by) => { Rc(x, cx - 70, by - 10, 140, 10, '#cbd5e1'); for (let i = 0; i < 6; i++) Rc(x, cx - 60 + i * 23, by - 60, 10, 50, i === 4 ? '#94a3b8' : '#e2e8f0'); P(x, [[cx - 74, by - 60], [cx, by - 92], [cx + 74, by - 60]], '#e2e8f0'); x.strokeStyle = '#fde68a'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx, by - 70); x.lineTo(cx, by - 86); x.moveTo(cx - 8, by - 84); x.lineTo(cx - 8, by - 76); x.lineTo(cx + 8, by - 76); x.lineTo(cx + 8, by - 84); x.stroke(); C(x, cx + 50, by - 30, 10, 'rgba(34,197,94,0.6)'); };
  I.koralle = (x, cx, by) => { const br = (X, Y, a, l, c, d) => { if (d > 3) return; const X2 = X + Math.cos(a) * l, Y2 = Y + Math.sin(a) * l; x.strokeStyle = c; x.lineWidth = 7 - d * 1.5; x.beginPath(); x.moveTo(X, Y); x.lineTo(X2, Y2); x.stroke(); br(X2, Y2, a - 0.5, l * 0.75, c, d + 1); br(X2, Y2, a + 0.45, l * 0.7, c, d + 1); }; x.lineCap = 'round'; br(cx - 30, by, -1.6, 30, '#f472b6', 0); br(cx + 20, by, -1.4, 26, '#fb923c', 0); br(cx + 50, by, -1.8, 20, '#a78bfa', 0); x.lineCap = 'butt'; };
  I.wrack = (x, cx, by) => { x.save(); x.translate(cx, by - 10); x.rotate(-0.15); x.fillStyle = '#57534e'; x.beginPath(); x.moveTo(-70, -10); x.lineTo(60, -18); x.lineTo(76, 0); x.lineTo(50, 14); x.lineTo(-60, 14); x.closePath(); x.fill(); for (let i = 0; i < 5; i++) Rc(x, -60 + i * 24, -12, 3, 24, '#44403c'); Rc(x, -10, -70, 4, 56, '#78716c'); x.fillStyle = 'rgba(203,213,225,0.35)'; x.beginPath(); x.moveTo(-6, -66); x.lineTo(30, -40); x.lineTo(-6, -30); x.fill(); x.restore(); C(x, cx + 20, by - 6, 6, '#a16207'); };
  I.station = (x, cx, by) => { x.fillStyle = '#334155'; x.beginPath(); x.arc(cx, by, 50, Math.PI, 0); x.fill(); x.fillStyle = 'rgba(56,189,248,0.4)'; x.beginPath(); x.arc(cx, by - 4, 40, Math.PI, 0); x.fill(); win(x, cx - 30, by - 22, 4, 17, 8, 8, '#67e8f9'); Rc(x, cx - 3, by - 74, 6, 26, '#64748b'); C(x, cx, by - 76, 5, '#f43f5e'); Rc(x, cx + 50, by - 10, 30, 10, '#475569'); };
  I.muschel = (x, cx, by) => { x.fillStyle = '#fbcfe8'; x.beginPath(); x.moveTo(cx - 40, by); x.quadraticCurveTo(cx, by - 70, cx + 40, by); x.fill(); x.strokeStyle = '#f9a8d4'; x.lineWidth = 2; for (let i = -3; i <= 3; i++) { x.beginPath(); x.moveTo(cx, by); x.lineTo(cx + i * 12, by - 40 + Math.abs(i) * 6); x.stroke(); } const g = x.createRadialGradient(cx, by - 8, 0, cx, by - 8, 14); g.addColorStop(0, '#fff'); g.addColorStop(1, '#e0e7ff'); x.fillStyle = g; x.beginPath(); x.arc(cx, by - 8, 9, 0, 7); x.fill(); };
  I.qualle = (x, cx, by) => { const t = (window.R && R.time) || 0; for (const [o, c, ph] of [[-34, 'rgba(244,114,182,0.7)', 0], [10, 'rgba(129,140,248,0.7)', 2], [44, 'rgba(45,212,191,0.7)', 4]]) { const y = by - 46 + Math.sin(t * 1.2 + ph) * 6; x.fillStyle = c; x.beginPath(); x.arc(cx + o, y, 16, Math.PI, 0); x.fill(); x.strokeStyle = c; x.lineWidth = 2; for (let i = 0; i < 4; i++) { x.beginPath(); x.moveTo(cx + o - 10 + i * 7, y); x.quadraticCurveTo(cx + o - 14 + i * 7 + Math.sin(t * 2 + i) * 4, y + 16, cx + o - 10 + i * 7, y + 30); x.stroke(); } } };
  I.statue = (x, cx, by) => { Rc(x, cx - 26, by - 16, 52, 16, '#94a3b8'); x.fillStyle = '#cbd5e1'; x.beginPath(); x.moveTo(cx - 16, by - 16); x.lineTo(cx - 12, by - 70); x.lineTo(cx + 12, by - 70); x.lineTo(cx + 16, by - 16); x.fill(); C(x, cx, by - 80, 12, '#cbd5e1'); x.strokeStyle = '#cbd5e1'; x.lineWidth = 5; x.beginPath(); x.moveTo(cx + 12, by - 62); x.lineTo(cx + 34, by - 96); x.stroke(); x.strokeStyle = '#fde68a'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx + 34, by - 120); x.lineTo(cx + 34, by - 80); x.moveTo(cx + 26, by - 116); x.lineTo(cx + 26, by - 104); x.lineTo(cx + 42, by - 104); x.lineTo(cx + 42, by - 116); x.stroke(); C(x, cx - 30, by - 4, 8, 'rgba(34,197,94,0.6)'); };
  // Wilder Westen
  const wood = '#8b5a2b', woodD = '#5c3a1a';
  I.saloon = (x, cx, by) => { Rc(x, cx - 60, by - 60, 120, 60, wood); for (let i = 0; i < 8; i++) Rc(x, cx - 60, by - 60 + i * 7.5, 120, 1.2, woodD); Rc(x, cx - 64, by - 30, 128, 4, woodD); Rc(x, cx - 44, by - 74, 88, 16, '#7c2d12'); x.fillStyle = '#fde68a'; x.font = '900 12px Georgia, serif'; x.textAlign = 'center'; x.fillText('SALOON', cx, by - 62); Rc(x, cx - 12, by - 22, 24, 22, '#3f2410'); Rc(x, cx - 11, by - 18, 10, 10, '#a16207'); Rc(x, cx + 1, by - 18, 10, 10, '#a16207'); win(x, cx - 50, by - 52, 4, 28, 14, 14, lamp); };
  I.sheriff = (x, cx, by) => { Rc(x, cx - 46, by - 44, 92, 44, '#a16207'); Rc(x, cx - 50, by - 50, 100, 8, woodD); x.fillStyle = '#facc15'; x.beginPath(); for (let i = 0; i < 12; i++) { const a = -Math.PI / 2 + i * Math.PI / 6, r = i % 2 ? 6 : 13; x.lineTo(cx + Math.cos(a) * r, by - 66 + Math.sin(a) * r); } x.fill(); Rc(x, cx - 10, by - 26, 20, 26, '#3f2410'); for (let i = 0; i < 4; i++) Rc(x, cx + 18 + i * 5, by - 34, 2, 14, '#27272a'); Rc(x, cx + 16, by - 36, 22, 18, 'rgba(0,0,0,0.3)'); };
  I.wasserturm = (x, cx, by) => { x.strokeStyle = woodD; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - 20, by); x.lineTo(cx - 14, by - 50); x.moveTo(cx + 20, by); x.lineTo(cx + 14, by - 50); x.moveTo(cx - 18, by - 10); x.lineTo(cx + 18, by - 40); x.stroke(); Rc(x, cx - 22, by - 86, 44, 36, wood); P(x, [[cx - 26, by - 86], [cx, by - 104], [cx + 26, by - 86]], '#7c2d12'); for (let i = 0; i < 3; i++) Rc(x, cx - 22, by - 78 + i * 12, 44, 2, '#27272a'); Rc(x, cx - 70, by - 18, 50, 18, '#a16207'); Rc(x, cx - 74, by - 22, 58, 5, woodD); };
  I.goldmine = (x, cx, by) => { P(x, [[cx - 70, by], [cx - 30, by - 56], [cx + 20, by - 44], [cx + 70, by]], '#a16207'); Rc(x, cx - 22, by - 40, 44, 40, '#1c1917'); Rc(x, cx - 26, by - 44, 52, 6, woodD); Rc(x, cx - 26, by - 44, 6, 44, woodD); Rc(x, cx + 20, by - 44, 6, 44, woodD); Rc(x, cx + 30, by - 18, 28, 12, '#57534e'); C(x, cx + 34, by - 4, 5, '#27272a'); C(x, cx + 54, by - 4, 5, '#27272a'); for (let i = 0; i < 4; i++) C(x, cx + 36 + i * 6, by - 20, 4, '#facc15'); };
  I.bank = (x, cx, by) => { Rc(x, cx - 56, by - 50, 112, 50, '#d6c3a5'); for (let i = 0; i < 4; i++) Rc(x, cx - 46 + i * 28, by - 46, 8, 46, '#f5f0e6'); P(x, [[cx - 60, by - 50], [cx, by - 74], [cx + 60, by - 50]], '#c4b08f'); x.fillStyle = '#166534'; x.font = '900 14px Georgia'; x.textAlign = 'center'; x.fillText('$', cx, by - 54); };
  I.ranch = (x, cx, by) => { Rc(x, cx - 50, by - 34, 100, 34, '#b91c1c'); P(x, [[cx - 56, by - 34], [cx, by - 64], [cx + 56, by - 34]], '#7f1d1d'); x.strokeStyle = '#f5f5f4'; x.lineWidth = 2; x.strokeRect(cx - 14, by - 26, 28, 26); x.beginPath(); x.moveTo(cx - 14, by - 26); x.lineTo(cx + 14, by); x.moveTo(cx + 14, by - 26); x.lineTo(cx - 14, by); x.stroke(); x.strokeStyle = wood; x.lineWidth = 2; for (let i = 0; i < 2; i++) { x.beginPath(); x.moveTo(cx - 90, by - 8 - i * 8); x.lineTo(cx - 56, by - 8 - i * 8); x.moveTo(cx + 56, by - 8 - i * 8); x.lineTo(cx + 90, by - 8 - i * 8); x.stroke(); } };
  I.holzkirche = (x, cx, by) => { Rc(x, cx - 34, by - 40, 68, 40, '#f5f5f4'); P(x, [[cx - 40, by - 40], [cx, by - 64], [cx + 40, by - 40]], '#78716c'); Rc(x, cx - 10, by - 92, 20, 40, '#f5f5f4'); P(x, [[cx - 12, by - 92], [cx, by - 112], [cx + 12, by - 92]], '#78716c'); Rc(x, cx - 1.5, by - 124, 3, 14, woodD); Rc(x, cx - 6, by - 120, 12, 3, woodD); Rc(x, cx - 8, by - 22, 16, 22, woodD); };
  // Spukstadt
  I.spukschloss = (x, cx, by) => { const st = '#2e2640'; Rc(x, cx - 70, by - 50, 140, 50, st); for (const [o, h] of [[-62, 96], [-20, 120], [30, 84], [62, 104]]) { Rc(x, cx + o - 10, by - h, 20, h, '#382e4e'); P(x, [[cx + o - 14, by - h], [cx + o, by - h - 30], [cx + o + 14, by - h]], '#1c1628'); } win(x, cx - 54, by - 36, 6, 20, 8, 12, '#a3e635'); C(x, cx - 20, by - 96, 5, '#fde047'); x.fillStyle = '#0c0a12'; x.beginPath(); x.arc(cx, by, 16, Math.PI, 0); x.fill(); };
  I.friedhof = (x, cx, by) => { for (let i = 0; i < 5; i++) { const X = cx - 60 + i * 30, h = 20 + (i % 3) * 6; x.fillStyle = '#64748b'; x.beginPath(); x.moveTo(X - 9, by); x.lineTo(X - 9, by - h); x.arc(X, by - h, 9, Math.PI, 0); x.lineTo(X + 9, by); x.fill(); if (i % 2) { Rc(x, X - 1.5, by - h - 2, 3, 12, '#cbd5e1'); Rc(x, X - 5, by - h + 1, 10, 3, '#cbd5e1'); } } x.strokeStyle = '#1e1b2e'; x.lineWidth = 2; for (let i = 0; i < 16; i++) { x.beginPath(); x.moveTo(cx - 80 + i * 10.5, by + 2); x.lineTo(cx - 80 + i * 10.5, by - 14); x.stroke(); } };
  I.hexenhaus = (x, cx, by) => { x.save(); x.translate(cx, by); x.rotate(0.05); Rc(x, -40, -42, 80, 42, '#3f2a1e'); P(x, [[-52, -40], [-6, -100], [6, -92], [52, -40]], '#1f1a2e'); win(x, -28, -30, 2, 40, 14, 14, '#f97316'); Rc(x, -6, -24, 12, 24, '#120c08'); x.restore(); x.strokeStyle = '#78350f'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx + 56, by); x.lineTo(cx + 74, by - 50); x.stroke(); P(x, [[cx + 70, by - 48], [cx + 84, by - 60], [cx + 82, by - 40]], '#a16207'); };
  I.kuerbisfeld = (x, cx, by) => { for (let i = 0; i < 4; i++) { const X = cx - 54 + i * 36, Y = by - 12 - (i % 2) * 8, r = 13 + (i % 2) * 3; E(x, X, Y, r * 1.2, r, '#ea580c'); x.strokeStyle = '#c2410c'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(X, Y, r * 0.5, r, 0, 0, 7); x.stroke(); Rc(x, X - 2, Y - r - 5, 4, 6, '#3f6212'); x.fillStyle = '#fde047'; P(x, [[X - 7, Y - 3], [X - 3, Y - 7], [X - 1, Y - 2]], '#fde047'); P(x, [[X + 7, Y - 3], [X + 3, Y - 7], [X + 1, Y - 2]], '#fde047'); x.fillRect(X - 6, Y + 3, 12, 3); } };
  I.gruft = (x, cx, by) => { Rc(x, cx - 44, by - 40, 88, 40, '#475569'); P(x, [[cx - 50, by - 40], [cx, by - 66], [cx + 50, by - 40]], '#334155'); x.fillStyle = '#020617'; x.beginPath(); x.moveTo(cx - 14, by); x.lineTo(cx - 14, by - 20); x.arc(cx, by - 20, 14, Math.PI, 0); x.lineTo(cx + 14, by); x.fill(); for (const s of [-1, 1]) { C(x, cx + s * 6, by - 18, 2.5, '#ef4444'); } x.strokeStyle = '#1e293b'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 30, by - 48); x.lineTo(cx - 20, by - 30); x.stroke(); };
  I.kessel = (x, cx, by) => { const t = (window.R && R.time) || 0; x.strokeStyle = '#57534e'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - 30, by); x.lineTo(cx - 20, by - 20); x.moveTo(cx + 30, by); x.lineTo(cx + 20, by - 20); x.stroke(); C(x, cx, by - 30, 30, '#1c1917'); E(x, cx, by - 54, 28, 7, '#84cc16'); for (let i = 0; i < 4; i++) { const ph = (t * 0.7 + i * 0.25) % 1; C(x, cx - 15 + i * 10, by - 60 - ph * 40, 6 * (1 - ph) + 1, 'rgba(163,230,53,' + (0.7 * (1 - ph)).toFixed(2) + ')'); } C(x, cx, by - 4, 10, '#f97316'); };
  // Dino-Insel
  I.forschung = (x, cx, by) => { Rc(x, cx - 60, by - 36, 120, 36, '#e2e8f0'); Rc(x, cx - 60, by - 40, 120, 6, '#475569'); win(x, cx - 50, by - 28, 6, 18, 10, 10, '#38bdf8'); Rc(x, cx + 30, by - 80, 4, 44, '#64748b'); C(x, cx + 32, by - 84, 5, '#ef4444'); x.fillStyle = '#16a34a'; x.beginPath(); x.arc(cx - 40, by - 46, 12, Math.PI, 0); x.fill(); Rc(x, cx - 70, by - 12, 18, 12, '#facc15'); };
  I.vulkan = (x, cx, by) => { P(x, [[cx - 90, by], [cx - 22, by - 90], [cx + 22, by - 90], [cx + 90, by]], '#44403c'); P(x, [[cx - 22, by - 90], [cx - 12, by - 70], [cx - 4, by - 84], [cx + 8, by - 66], [cx + 22, by - 90]], '#f97316'); x.strokeStyle = '#f97316'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx + 4, by - 70); x.quadraticCurveTo(cx + 20, by - 40, cx + 14, by); x.stroke(); x.strokeStyle = '#fde047'; x.lineWidth = 1.5; x.stroke(); };
  I.nest = (x, cx, by) => { E(x, cx, by - 10, 46, 16, '#78350f'); x.strokeStyle = '#a16207'; x.lineWidth = 2; for (let i = 0; i < 10; i++) { x.beginPath(); x.moveTo(cx - 44 + i * 9, by - 4); x.lineTo(cx - 36 + i * 9, by - 22); x.stroke(); } for (let i = 0; i < 3; i++) { E(x, cx - 16 + i * 16, by - 20, 9, 12, '#f5f5dc'); C(x, cx - 18 + i * 16, by - 22, 2, '#a3a38a'); } };
  I.wasserfall = (x, cx, by) => { P(x, [[cx - 70, by], [cx - 60, by - 100], [cx - 14, by - 110], [cx - 20, by]], '#57534e'); P(x, [[cx + 20, by], [cx + 14, by - 110], [cx + 60, by - 96], [cx + 70, by]], '#57534e'); const t = (window.R && R.time) || 0; const g = x.createLinearGradient(0, by - 110, 0, by); g.addColorStop(0, '#7dd3fc'); g.addColorStop(1, '#e0f2fe'); x.fillStyle = g; x.fillRect(cx - 18, by - 108, 36, 108); x.strokeStyle = 'rgba(255,255,255,0.7)'; x.lineWidth = 2; for (let i = 0; i < 5; i++) { const y = by - 108 + ((t * 80 + i * 22) % 108); x.beginPath(); x.moveTo(cx - 14 + i * 7, y); x.lineTo(cx - 14 + i * 7, y + 12); x.stroke(); } E(x, cx, by - 2, 34, 6, 'rgba(255,255,255,0.6)'); };
  I.turm = (x, cx, by) => { x.strokeStyle = '#78350f'; x.lineWidth = 4; x.beginPath(); x.moveTo(cx - 22, by); x.lineTo(cx - 14, by - 80); x.moveTo(cx + 22, by); x.lineTo(cx + 14, by - 80); x.moveTo(cx - 20, by - 20); x.lineTo(cx + 18, by - 56); x.moveTo(cx + 20, by - 20); x.lineTo(cx - 18, by - 56); x.stroke(); Rc(x, cx - 24, by - 92, 48, 14, '#a16207'); P(x, [[cx - 30, by - 92], [cx, by - 112], [cx + 30, by - 92]], '#3f6212'); };
  I.fossil = (x, cx, by) => { E(x, cx, by - 8, 70, 14, '#a8a29e'); x.strokeStyle = '#f5f5f4'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - 50, by - 10); x.quadraticCurveTo(cx, by - 22, cx + 44, by - 8); x.stroke(); for (let i = 0; i < 7; i++) { x.beginPath(); x.moveTo(cx - 34 + i * 10, by - 16); x.lineTo(cx - 36 + i * 10, by - 2); x.stroke(); } C(x, cx + 50, by - 10, 7, '#f5f5f4'); C(x, cx + 50, by - 10, 2.5, '#57534e'); x.strokeStyle = '#78350f'; x.lineWidth = 2; x.beginPath(); x.moveTo(cx - 70, by - 30); x.lineTo(cx - 56, by - 14); x.stroke(); };
  I.dinotor = (x, cx, by) => { for (const s of [-1, 1]) { Rc(x, cx + s * 50 - 8, by - 90, 16, 90, '#78350f'); const t = (window.R && R.time) || 0; C(x, cx + s * 50, by - 98, 8 + Math.sin(t * 9 + s) * 2, '#f97316'); C(x, cx + s * 50, by - 98, 4, '#fde047'); } Rc(x, cx - 62, by - 84, 124, 16, '#92400e'); x.fillStyle = '#fde68a'; x.font = '900 11px system-ui'; x.textAlign = 'center'; x.fillText('URZEIT', cx, by - 72); x.strokeStyle = '#3f6212'; x.lineWidth = 3; x.beginPath(); x.moveTo(cx - 42, by - 84); x.quadraticCurveTo(cx - 30, by - 50, cx - 36, by - 30); x.stroke(); };
})();

// ---------------------------------------------------------------- Fahrzeuge (von oben, Fahrtrichtung +x)
R.vehs = {
  schlitten(x, len, wd, col, b, night) {
    const t = R.time;
    for (const s of [-1, 1]) { x.strokeStyle = '#facc15'; x.lineWidth = 2.2; x.beginPath(); x.moveTo(-len / 2, s * wd / 2); x.lineTo(len / 2, s * wd / 2); x.quadraticCurveTo(len / 2 + 10, s * wd / 2, len / 2 + 8, s * (wd / 2 - 6)); x.stroke(); }
    x.fillStyle = col; R.rr(x, -len / 2 + 2, -wd / 2 + 2, len - 6, wd - 4, 8); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.25)'; R.rr(x, -len / 2 + 2, -wd / 2 + 2, len - 6, (wd - 4) / 2, 8); x.fill();
    x.fillStyle = '#7f1d1d'; x.beginPath(); x.arc(-len / 2 + 9, 0, wd * 0.28, 0, 7); x.fill();
    // Rentiere
    for (let i = 0; i < 2; i++) for (const s of [-1, 1]) {
      const rx = len / 2 + 16 + i * 22, ry = s * 6, bob = Math.sin(t * 10 + i + s) * 1.5;
      x.strokeStyle = 'rgba(250,204,21,0.6)'; x.lineWidth = 1; x.beginPath(); x.moveTo(len / 2 - 2, s * 4); x.lineTo(rx - 6, ry); x.stroke();
      x.fillStyle = '#92400e'; x.beginPath(); x.ellipse(rx, ry + bob, 8, 4, 0, 0, 7); x.fill();
      x.fillStyle = '#78350f'; x.beginPath(); x.arc(rx + 9, ry + bob, 3, 0, 7); x.fill();
      x.strokeStyle = '#d6a76e'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(rx + 8, ry + bob - 2); x.lineTo(rx + 5, ry + bob - 7); x.moveTo(rx + 8, ry + bob + 2); x.lineTo(rx + 5, ry + bob + 7); x.stroke();
      if (i === 1 && s === -1) { x.fillStyle = '#ef4444'; x.beginPath(); x.arc(rx + 12, ry + bob, 1.8, 0, 7); x.fill(); if (night > 0.3) { x.fillStyle = 'rgba(239,68,68,0.35)'; x.beginPath(); x.arc(rx + 12, ry + bob, 7, 0, 7); x.fill(); } }
    }
  },
  rover(x, len, wd, col) {
    x.fillStyle = '#18181b'; const n = Math.max(3, Math.round(len / 14)); for (let i = 0; i < n; i++) { const X = -len / 2 + 3 + i * (len - 12) / (n - 1); x.fillRect(X, -wd / 2 - 3, 7, 4); x.fillRect(X, wd / 2 - 1, 7, 4); }
    x.fillStyle = '#e5e7eb'; R.rr(x, -len / 2 + 1, -wd / 2 + 1, len - 2, wd - 2, 4); x.fill();
    x.fillStyle = col; x.fillRect(-len / 2 + 1, -wd / 2 + 1, len - 2, 4); x.fillRect(-len / 2 + 1, wd / 2 - 5, len - 2, 4);
    x.fillStyle = '#1e3a8a'; x.fillRect(-len / 2 + 6, -wd / 2 + 6, len * 0.4, wd - 12); x.strokeStyle = '#60a5fa'; x.lineWidth = 0.8; for (let i = 1; i < 4; i++) { x.beginPath(); x.moveTo(-len / 2 + 6 + i * len * 0.1, -wd / 2 + 6); x.lineTo(-len / 2 + 6 + i * len * 0.1, wd / 2 - 6); x.stroke(); }
    x.fillStyle = '#cbd5e1'; x.beginPath(); x.arc(len / 2 - 8, 0, 4, 0, 7); x.fill(); x.fillStyle = '#ef4444'; x.beginPath(); x.arc(len / 2 - 8, 0, 1.5, 0, 7); x.fill();
  },
  uboot(x, len, wd, col, b) {
    const t = R.time;
    x.fillStyle = 'rgba(186,230,253,0.35)'; for (let i = 0; i < 4; i++) { const ph = (t * 1.5 + i * 0.25) % 1; x.beginPath(); x.arc(-len / 2 - 6 - ph * 30, Math.sin(i * 2 + t) * 4, 2 + ph * 2, 0, 7); x.fill(); }
    x.fillStyle = col; x.beginPath(); x.ellipse(0, 0, len / 2, wd / 2, 0, 0, 7); x.fill();
    x.fillStyle = 'rgba(255,255,255,0.25)'; x.beginPath(); x.ellipse(0, -wd / 6, len / 2 - 4, wd / 4, 0, 0, 7); x.fill();
    x.fillStyle = 'rgba(0,0,0,0.35)'; x.beginPath(); x.ellipse(len * 0.08, 0, len * 0.12, wd * 0.22, 0, 0, 7); x.fill();
    x.save(); x.translate(-len / 2, 0); x.rotate(t * 12); x.fillStyle = '#facc15'; x.fillRect(-1.5, -6, 3, 12); x.fillRect(-6, -1.5, 12, 3); x.restore();
  },
  kutsche(x, len, wd, col) {
    const t = R.time;
    x.fillStyle = '#18181b'; for (const X of [-len / 2 + 6, len / 2 - 10]) { x.fillRect(X, -wd / 2 - 3, 6, 3); x.fillRect(X, wd / 2, 6, 3); }
    x.fillStyle = '#7c4a21'; R.rr(x, -len / 2, -wd / 2, len - 4, wd, 4); x.fill();
    x.fillStyle = col; x.fillRect(-len / 2 + 2, -wd / 2 + 2, len - 8, 3); x.fillRect(-len / 2 + 2, wd / 2 - 5, len - 8, 3);
    x.fillStyle = '#a16207'; x.fillRect(-len / 2 + 4, -wd / 2 + 6, 8, wd - 12);
    for (const s of [-1, 1]) { const hx = len / 2 + 14, hy = s * 6, bob = Math.sin(t * 12 + s) * 1.5; x.strokeStyle = '#3f2410'; x.lineWidth = 1; x.beginPath(); x.moveTo(len / 2 - 4, s * 3); x.lineTo(hx - 8, hy); x.stroke(); x.fillStyle = s < 0 ? '#3f2410' : '#e7e5e4'; x.beginPath(); x.ellipse(hx + bob, hy, 10, 4, 0, 0, 7); x.fill(); x.beginPath(); x.ellipse(hx + 11 + bob, hy, 4, 2.5, 0, 0, 7); x.fill(); }
  },
  kuerbis(x, len, wd, col, b, night) {
    const t = R.time;
    x.fillStyle = col; for (const X of [-len / 2 + 6, len / 2 - 12]) { x.beginPath(); x.arc(X, -wd / 2 - 1, 3.5, 0, 7); x.arc(X, wd / 2 + 1, 3.5, 0, 7); x.fill(); }
    x.fillStyle = '#ea580c'; x.beginPath(); x.ellipse(-2, 0, len / 2, wd / 2 + 1, 0, 0, 7); x.fill();
    x.strokeStyle = '#c2410c'; x.lineWidth = 1.5; for (let i = -2; i <= 2; i++) { x.beginPath(); x.ellipse(-2, 0, len / 2 * Math.abs(i) / 2.5 + 2, wd / 2, 0, 0, 7); x.stroke(); }
    if (night > 0.3) { x.fillStyle = 'rgba(253,224,71,0.35)'; x.beginPath(); x.ellipse(-2, 0, len / 2 - 4, wd / 2 - 3, 0, 0, 7); x.fill(); }
    x.fillStyle = '#3f6212'; x.fillRect(-len / 2 - 3, -2, 5, 4);
    const hx = len / 2 + 14, bob = Math.sin(t * 8) * 2; x.fillStyle = 'rgba(226,232,240,0.55)'; x.beginPath(); x.ellipse(hx, bob, 11, 5, 0, 0, 7); x.fill(); x.beginPath(); x.arc(hx + 12, bob, 4, 0, 7); x.fill(); x.fillStyle = '#a3e635'; x.beginPath(); x.arc(hx + 13, bob - 1.5, 1, 0, 7); x.arc(hx + 13, bob + 1.5, 1, 0, 7); x.fill();
  },
  jeep(x, len, wd, col) {
    x.fillStyle = '#18181b'; for (const X of [-len / 2 + 4, len / 2 - 11]) { x.fillRect(X, -wd / 2 - 2, 7, 3); x.fillRect(X, wd / 2 - 1, 7, 3); }
    x.fillStyle = col; R.rr(x, -len / 2, -wd / 2, len, wd, 4); x.fill();
    x.fillStyle = 'rgba(0,0,0,0.3)'; for (let i = 0; i < 4; i++) x.fillRect(-len / 2 + 8 + i * len / 5, -wd / 2, 3, wd);
    x.fillStyle = '#334155'; x.fillRect(len / 2 - 12, -wd / 2 + 2, 3, wd - 4); x.strokeStyle = '#e2e8f0'; x.lineWidth = 2; x.strokeRect(-len / 4, -wd / 2 + 1, len / 3, wd - 2);
    x.fillStyle = '#18181b'; x.beginPath(); x.arc(-len / 2 - 2, 0, 4, 0, 7); x.fill();
  },
};

// ---------------------------------------------------------------- Kulisse (statisch) und Lichtebene für die Nacht
R.decor = function (x, rnd) {
  const T = G.map.theme, Wm = G.W, Hm = G.H, m = G.map;
  const lc = document.createElement('canvas'); lc.width = Wm; lc.height = Hm; const L = lc.getContext('2d');
  const free = p => p.x > 10 && p.y > 10 && p.x < Wm - 10 && p.y < Hm - 10 && !G.inWater(p, 18) && !(m.parks || []).some(k => G.inPoly(p, k.pts)) && !(m.landmarks || []).some(l => Math.hypot(p.x - l.x, p.y - (l.y - 30)) < 105);
  const glow = (X, Y, r, c) => { const g = L.createRadialGradient(X, Y, 0, X, Y, r); g.addColorStop(0, c); g.addColorStop(1, 'rgba(0,0,0,0)'); L.fillStyle = g; L.fillRect(X - r, Y - r, r * 2, r * 2); };
  const n = Math.round(Wm * Hm / 9000);
  const pick = () => { for (let k = 0; k < 6; k++) { const p = { x: rnd() * Wm, y: rnd() * Hm }; if (free(p)) return p; } return null; };
  const k = T.decor;
  if (!R._noise) { const nz = document.createElement('canvas'); nz.width = nz.height = 128; const q = nz.getContext('2d'); for (let i = 0; i < 1400; i++) { q.fillStyle = Math.random() < 0.5 ? 'rgba(255,255,255,0.035)' : 'rgba(0,0,0,0.08)'; q.fillRect(Math.random() * 128, Math.random() * 128, 1.5, 1.5); } R._noise = nz; }
  x.fillStyle = x.createPattern(R._noise, 'repeat'); x.fillRect(0, 0, Wm, Hm);
  for (let i = 0; i < 10; i++) { const px = rnd() * Wm, py = rnd() * Hm, r = 200 + rnd() * 380, g = x.createRadialGradient(px, py, 0, px, py, r); g.addColorStop(0, rnd() < 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.10)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(px - r, py - r, r * 2, r * 2); }
  if (k === 'moon') { for (let i = 0; i < 260; i++) { x.fillStyle = 'rgba(255,255,255,' + (0.1 + rnd() * 0.25).toFixed(2) + ')'; x.fillRect(rnd() * Wm, rnd() * Hm, 1.5, 1.5); } }
  for (let i = 0; i < n; i++) {
    const p = pick(); if (!p) continue; const r = rnd(), X = p.x, Y = p.y;
    if (k === 'xmas') {
      if (r < 0.5) { const s = 0.7 + rnd() * 0.7; x.fillStyle = 'rgba(30,41,80,0.25)'; x.beginPath(); x.ellipse(X + 6, Y + 3, 16 * s, 5 * s, 0, 0, 7); x.fill(); for (let j = 0; j < 3; j++) { x.fillStyle = j % 2 ? '#14532d' : '#166534'; x.beginPath(); x.moveTo(X - (16 - j * 4) * s, Y - j * 10 * s); x.lineTo(X, Y - (24 + j * 10) * s); x.lineTo(X + (16 - j * 4) * s, Y - j * 10 * s); x.fill(); x.fillStyle = '#f8fafc'; x.beginPath(); x.moveTo(X - 6 * s, Y - (16 + j * 10) * s); x.lineTo(X, Y - (24 + j * 10) * s); x.lineTo(X + 6 * s, Y - (16 + j * 10) * s); x.fill(); } if (rnd() < 0.3) for (let j = 0; j < 5; j++) L.fillStyle = ['#ef4444', '#facc15', '#22c55e', '#60a5fa'][j % 4], L.fillRect(X - 10 * s + j * 5 * s, Y - 8 * s - (j % 2) * 8 * s, 2.5, 2.5); }
      else if (r < 0.8) { const w = 30 + rnd() * 20, h = 20 + rnd() * 10; x.fillStyle = 'rgba(30,41,80,0.3)'; x.fillRect(X - w / 2 + 5, Y - h + 6, w, h); x.fillStyle = ['#7c2d12', '#991b1b', '#78350f', '#1e3a8a'][Math.floor(rnd() * 4)]; x.fillRect(X - w / 2, Y - h, w, h); x.fillStyle = '#f8fafc'; x.beginPath(); x.moveTo(X - w / 2 - 4, Y - h + 2); x.lineTo(X, Y - h - 16); x.lineTo(X + w / 2 + 4, Y - h + 2); x.fill(); x.fillStyle = '#334155'; x.fillRect(X - 5, Y - 10, 8, 10); for (let j = 0; j < 2; j++) { L.fillStyle = '#ffd27a'; L.fillRect(X - w / 2 + 4 + j * (w - 12), Y - h + 6, 6, 6); } for (let j = 0; j < 7; j++) { L.fillStyle = ['#ef4444', '#facc15', '#22c55e', '#60a5fa'][j % 4]; L.fillRect(X - w / 2 + j * w / 6, Y - h + 1 + (j % 2), 2.4, 2.4); } }
      else if (r < 0.9) { x.fillStyle = '#f8fafc'; x.beginPath(); x.arc(X, Y, 8, 0, 7); x.arc(X, Y - 12, 6, 0, 7); x.fill(); x.fillStyle = '#f97316'; x.fillRect(X, Y - 13, 6, 2); x.fillStyle = '#111827'; x.fillRect(X - 6, Y - 20, 12, 3); x.fillRect(X - 4, Y - 26, 8, 6); }
      else { x.strokeStyle = '#f8fafc'; x.lineWidth = 4; x.beginPath(); x.moveTo(X, Y); x.lineTo(X, Y - 20); x.arc(X + 5, Y - 20, 5, Math.PI, 0); x.stroke(); x.strokeStyle = '#ef4444'; x.lineWidth = 4; x.setLineDash([3, 4]); x.beginPath(); x.moveTo(X, Y); x.lineTo(X, Y - 20); x.stroke(); x.setLineDash([]); }
    } else if (k === 'moon') {
      if (r < 0.6) { const rr = 6 + rnd() * 22; x.fillStyle = 'rgba(0,0,0,0.3)'; x.beginPath(); x.arc(X, Y, rr, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,255,255,0.12)'; x.lineWidth = 2; x.beginPath(); x.arc(X, Y, rr, Math.PI * 0.1, Math.PI * 0.9); x.stroke(); x.strokeStyle = 'rgba(0,0,0,0.3)'; x.beginPath(); x.arc(X, Y, rr, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); }
      else if (r < 0.85) { x.fillStyle = '#52525b'; x.beginPath(); x.moveTo(X - 10, Y); x.lineTo(X - 4, Y - 9); x.lineTo(X + 7, Y - 6); x.lineTo(X + 11, Y); x.fill(); }
      else { x.fillStyle = '#1e3a8a'; x.fillRect(X - 14, Y - 6, 28, 12); x.strokeStyle = '#60a5fa'; x.lineWidth = 1; for (let j = 1; j < 4; j++) { x.beginPath(); x.moveTo(X - 14 + j * 7, Y - 6); x.lineTo(X - 14 + j * 7, Y + 6); x.stroke(); } L.fillStyle = '#f43f5e'; L.fillRect(X - 1, Y - 1, 3, 3); glow(X, Y, 10, 'rgba(244,63,94,0.5)'); }
    } else if (k === 'sea') {
      if (r < 0.35) { x.strokeStyle = ['#15803d', '#16a34a', '#4d7c0f'][Math.floor(rnd() * 3)]; x.lineWidth = 3; x.lineCap = 'round'; const h = 20 + rnd() * 30; for (let j = 0; j < 3; j++) { x.beginPath(); x.moveTo(X + j * 5, Y); x.quadraticCurveTo(X + j * 5 + 8, Y - h / 2, X + j * 5 - 2, Y - h); x.stroke(); } x.lineCap = 'butt'; }
      else if (r < 0.6) { const c = ['#f472b6', '#fb923c', '#a78bfa', '#facc15'][Math.floor(rnd() * 4)]; for (let j = 0; j < 5; j++) { x.fillStyle = c; x.beginPath(); x.arc(X + (rnd() - 0.5) * 20, Y - rnd() * 16, 3 + rnd() * 4, 0, 7); x.fill(); } if (rnd() < 0.5) { L.fillStyle = 'rgba(45,212,191,0.9)'; L.fillRect(X, Y - 8, 2.5, 2.5); glow(X, Y - 8, 12, 'rgba(45,212,191,0.4)'); } }
      else if (r < 0.85) { x.strokeStyle = 'rgba(253,230,138,0.12)'; x.lineWidth = 2; for (let j = 0; j < 3; j++) { x.beginPath(); x.moveTo(X - 20, Y + j * 6); x.quadraticCurveTo(X, Y + j * 6 - 4, X + 20, Y + j * 6); x.stroke(); } }
      else { x.fillStyle = '#475569'; x.beginPath(); x.ellipse(X, Y, 14, 8, 0, 0, 7); x.fill(); x.fillStyle = '#fbcfe8'; x.beginPath(); x.arc(X + 14, Y + 2, 4, Math.PI, 0); x.fill(); }
    } else if (k === 'west') {
      if (r < 0.4) { const h = 18 + rnd() * 20; x.fillStyle = 'rgba(60,30,10,0.3)'; x.beginPath(); x.ellipse(X + 8, Y, 10, 3, 0, 0, 7); x.fill(); x.strokeStyle = '#3f6212'; x.lineCap = 'round'; x.lineWidth = 6; x.beginPath(); x.moveTo(X, Y); x.lineTo(X, Y - h); x.stroke(); x.lineWidth = 4; x.beginPath(); x.moveTo(X, Y - h * 0.4); x.lineTo(X - 7, Y - h * 0.4); x.lineTo(X - 7, Y - h * 0.7); x.moveTo(X, Y - h * 0.55); x.lineTo(X + 7, Y - h * 0.55); x.lineTo(X + 7, Y - h * 0.85); x.stroke(); x.lineCap = 'butt'; }
      else if (r < 0.65) { x.fillStyle = ['#9a3412', '#b45309', '#a16207'][Math.floor(rnd() * 3)]; const w = 14 + rnd() * 30; x.beginPath(); x.moveTo(X - w, Y); x.lineTo(X - w * 0.6, Y - w * 0.5); x.lineTo(X + w * 0.5, Y - w * 0.55); x.lineTo(X + w, Y); x.fill(); x.fillStyle = 'rgba(0,0,0,0.15)'; x.fillRect(X - w * 0.6, Y - w * 0.3, w * 1.2, 2); }
      else if (r < 0.85) { x.strokeStyle = '#78716c'; x.lineWidth = 1.5; for (let j = 0; j < 6; j++) { x.beginPath(); x.arc(X, Y, 4 + j, j, j + 2); x.stroke(); } }
      else { x.fillStyle = '#8b5a2b'; x.fillRect(X - 16, Y - 16, 32, 16); x.fillStyle = '#5c3a1a'; x.fillRect(X - 18, Y - 20, 36, 5); L.fillStyle = '#ffcf7a'; L.fillRect(X - 10, Y - 12, 5, 5); L.fillRect(X + 4, Y - 12, 5, 5); glow(X - 7, Y - 10, 12, 'rgba(255,180,80,0.4)'); }
    } else if (k === 'spooky') {
      if (r < 0.35) { x.strokeStyle = '#0f0b17'; x.lineCap = 'round'; const br = (X1, Y1, a, l, d) => { if (d > 3) return; const X2 = X1 + Math.cos(a) * l, Y2 = Y1 + Math.sin(a) * l; x.lineWidth = 5 - d; x.beginPath(); x.moveTo(X1, Y1); x.lineTo(X2, Y2); x.stroke(); br(X2, Y2, a - 0.6, l * 0.65, d + 1); br(X2, Y2, a + 0.5, l * 0.6, d + 1); }; br(X, Y, -Math.PI / 2 + (rnd() - 0.5) * 0.3, 16 + rnd() * 10, 0); x.lineCap = 'butt'; }
      else if (r < 0.6) { x.fillStyle = '#475569'; x.beginPath(); x.moveTo(X - 6, Y); x.lineTo(X - 6, Y - 10); x.arc(X, Y - 10, 6, Math.PI, 0); x.lineTo(X + 6, Y); x.fill(); x.fillStyle = 'rgba(0,0,0,0.2)'; x.fillRect(X - 3, Y - 10, 6, 1.5); }
      else if (r < 0.8) { x.fillStyle = '#ea580c'; x.beginPath(); x.ellipse(X, Y, 9, 7, 0, 0, 7); x.fill(); x.fillStyle = '#3f6212'; x.fillRect(X - 1, Y - 10, 2, 4); L.fillStyle = '#fde047'; L.beginPath(); L.moveTo(X - 5, Y - 1); L.lineTo(X - 2, Y - 4); L.lineTo(X - 1, Y); L.moveTo(X + 5, Y - 1); L.lineTo(X + 2, Y - 4); L.lineTo(X + 1, Y); L.fill(); L.fillRect(X - 4, Y + 2, 8, 2); glow(X, Y, 18, 'rgba(249,115,22,0.45)'); }
      else { const w = 26 + rnd() * 14, h = 22 + rnd() * 10; x.save(); x.translate(X, Y); x.rotate((rnd() - 0.5) * 0.2); x.fillStyle = '#231a30'; x.fillRect(-w / 2, -h, w, h); x.fillStyle = '#120d1a'; x.beginPath(); x.moveTo(-w / 2 - 4, -h); x.lineTo(0, -h - 16); x.lineTo(w / 2 + 4, -h); x.fill(); x.restore(); L.fillStyle = 'rgba(163,230,53,0.9)'; L.fillRect(X - w / 4, Y - h + 6, 5, 5); glow(X - w / 4 + 2, Y - h + 8, 10, 'rgba(163,230,53,0.35)'); }
    } else if (k === 'dino') {
      if (r < 0.4) { x.strokeStyle = '#78350f'; x.lineWidth = 3; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X + 4, Y - 14, X + 2, Y - 26); x.stroke(); x.strokeStyle = '#15803d'; x.lineWidth = 3; x.lineCap = 'round'; for (let j = 0; j < 6; j++) { const a = j / 6 * Math.PI * 2; x.beginPath(); x.moveTo(X + 2, Y - 26); x.quadraticCurveTo(X + 2 + Math.cos(a) * 10, Y - 30 + Math.sin(a) * 4, X + 2 + Math.cos(a) * 18, Y - 22 + Math.sin(a) * 8); x.stroke(); } x.lineCap = 'butt'; }
      else if (r < 0.75) { x.fillStyle = ['#166534', '#15803d', '#3f6212'][Math.floor(rnd() * 3)]; for (let j = 0; j < 5; j++) { x.save(); x.translate(X, Y); x.rotate(-Math.PI / 2 + (j - 2) * 0.5); x.beginPath(); x.ellipse(9, 0, 10, 3, 0, 0, 7); x.fill(); x.restore(); } }
      else if (r < 0.9) { x.fillStyle = '#57534e'; x.beginPath(); x.ellipse(X, Y, 12, 8, 0, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,0.1)'; x.beginPath(); x.ellipse(X - 3, Y - 3, 5, 3, 0, 0, 7); x.fill(); }
      else { x.strokeStyle = '#f5f5f4'; x.lineWidth = 2; x.beginPath(); x.moveTo(X - 10, Y); x.quadraticCurveTo(X, Y - 6, X + 10, Y); x.stroke(); for (let j = 0; j < 4; j++) { x.beginPath(); x.moveTo(X - 6 + j * 4, Y - 3); x.lineTo(X - 7 + j * 4, Y + 3); x.stroke(); } L.fillStyle = '#f97316'; L.fillRect(X + 14, Y - 6, 3, 3); glow(X + 15, Y - 5, 12, 'rgba(249,115,22,0.5)'); }
    }
  }
  if (k === 'dino') for (const w of m.water || []) for (const p of w.pts) glow(p[0], p[1], w.w * 2.2, 'rgba(249,115,22,0.35)');
  R.lights = lc;
};

// ---------------------------------------------------------------- Bewegte Kulisse je Thema
R.themeAmb = {
  xmas(x, night, t) {
    if (night > 0.35) {   // Nordlicht
      x.save(); x.globalCompositeOperation = 'lighter'; x.lineCap = 'round';
      for (let i = 0; i < 3; i++) { x.globalAlpha = (night - 0.35) * (0.22 - i * 0.05); x.strokeStyle = ['#22c55e', '#2dd4bf', '#a855f7'][i]; x.lineWidth = 70 - i * 15; x.beginPath(); for (let X = -100; X <= G.W + 100; X += 80) { const Y = G.H * (0.12 + i * 0.07) + Math.sin(X / 260 + t * 0.25 + i) * 50 + Math.sin(X / 90 + t * 0.6) * 12; X === -100 ? x.moveTo(X, Y) : x.lineTo(X, Y); } x.stroke(); }
      x.restore();
    }
    const P = R.santa || (R.santa = { t0: t + 8 }); const e = t - P.t0;
    if (e > 22) { R.santa = { t0: t + 25 + Math.random() * 25, y: G.H * (0.15 + Math.random() * 0.5), d: Math.random() < 0.5 ? 1 : -1 }; return; }
    if (e > 0) {
      const d = P.d || 1, X = d > 0 ? -200 + e * (G.W + 400) / 22 : G.W + 200 - e * (G.W + 400) / 22, Y = (P.y || G.H * 0.3) + Math.sin(e * 1.5) * 30;
      x.save(); x.translate(X, Y); x.scale(d * 1.4, 1.4);
      for (let i = 0; i < 14; i++) { const a = 1 - i / 14; x.fillStyle = 'rgba(253,230,138,' + (0.6 * a).toFixed(2) + ')'; x.beginPath(); x.arc(-30 - i * 9, Math.sin(t * 6 + i) * 4, 2.2 * a + 0.5, 0, 7); x.fill(); }
      x.fillStyle = '#b91c1c'; x.beginPath(); x.moveTo(-26, -4); x.lineTo(4, -4); x.lineTo(8, 6); x.lineTo(-22, 6); x.closePath(); x.fill(); x.strokeStyle = '#facc15'; x.lineWidth = 2; x.beginPath(); x.moveTo(-28, 9); x.lineTo(10, 9); x.quadraticCurveTo(16, 9, 14, 3); x.stroke();
      x.fillStyle = '#dc2626'; x.beginPath(); x.arc(-10, -10, 6, 0, 7); x.fill(); x.fillStyle = '#f8fafc'; x.beginPath(); x.arc(-8, -6, 4, 0, 7); x.fill(); x.fillStyle = '#7c2d12'; x.beginPath(); x.arc(-20, -8, 6, 0, 7); x.fill();
      for (let i = 0; i < 3; i++) { const rx = 24 + i * 20, ry = Math.sin(t * 8 + i) * 2; x.fillStyle = '#92400e'; x.beginPath(); x.ellipse(rx, ry, 8, 3.5, 0, 0, 7); x.fill(); x.strokeStyle = '#d6a76e'; x.lineWidth = 1.2; x.beginPath(); x.moveTo(rx + 6, ry - 2); x.lineTo(rx + 8, ry - 9); x.lineTo(rx + 11, ry - 11); x.stroke(); if (i === 2) { x.fillStyle = '#ef4444'; x.beginPath(); x.arc(rx + 10, ry, 2, 0, 7); x.fill(); } }
      x.restore();
    }
  },
  moon(x, night, t) {
    // Erde am Himmel
    const ex = G.W * 0.88, ey = G.H * 0.12, er = 70;
    const g = x.createRadialGradient(ex - 20, ey - 20, 10, ex, ey, er); g.addColorStop(0, '#93c5fd'); g.addColorStop(0.7, '#1d4ed8'); g.addColorStop(1, '#1e3a8a'); x.fillStyle = g; x.beginPath(); x.arc(ex, ey, er, 0, 7); x.fill();
    x.fillStyle = 'rgba(34,197,94,0.7)'; x.beginPath(); x.ellipse(ex - 15, ey + 5, 22, 14, 0.5, 0, 7); x.ellipse(ex + 25, ey - 20, 12, 18, 0.2, 0, 7); x.fill(); x.fillStyle = 'rgba(255,255,255,0.5)'; x.beginPath(); x.ellipse(ex + 5, ey + 30, 30, 6, -0.2, 0, 7); x.fill();
    x.fillStyle = 'rgba(0,0,0,' + (0.25 + 0.4 * night).toFixed(2) + ')'; x.beginPath(); x.arc(ex + 22, ey, er, -Math.PI / 2, Math.PI / 2); x.ellipse(ex + 22, ey, 30, er, 0, Math.PI / 2, -Math.PI / 2); x.fill();
    // Raketenstart
    const rl = (G.map.landmarks || []).find(l => l.icon === 'rocket'); const P = R.launch || (R.launch = { t0: t + 15 });
    if (rl) { const e = t - P.t0; if (e > 9) R.launch = { t0: t + 30 + Math.random() * 30 }; else if (e > 0) { const X = rl.x, Y = rl.y - 28 - e * e * 30; x.fillStyle = '#f8fafc'; R.rr(x, X - 6, Y - 40, 12, 40, 5); x.fill(); const f = x.createLinearGradient(0, Y, 0, Y + 60); f.addColorStop(0, '#fde047'); f.addColorStop(1, 'rgba(249,115,22,0)'); x.fillStyle = f; x.beginPath(); x.moveTo(X - 6, Y); x.lineTo(X, Y + 50 + Math.random() * 20); x.lineTo(X + 6, Y); x.fill(); for (let i = 0; i < 8; i++) { x.fillStyle = 'rgba(203,213,225,' + (0.3 - i * 0.03).toFixed(2) + ')'; x.beginPath(); x.arc(X + Math.sin(i * 3) * 10, Y + 60 + i * 30 * Math.min(1, e), 10 + i * 3, 0, 7); x.fill(); } } }
    // Sternschnuppe
    const S = R.shoot || (R.shoot = { t0: t + 5, x: Math.random() * G.W, y: Math.random() * G.H * 0.4 }); const se = t - S.t0; if (se > 1.2) R.shoot = { t0: t + 6 + Math.random() * 10, x: Math.random() * G.W, y: Math.random() * G.H * 0.5 }; else if (se > 0) { x.strokeStyle = 'rgba(255,255,255,' + (1 - se).toFixed(2) + ')'; x.lineWidth = 2; x.beginPath(); x.moveTo(S.x + se * 500, S.y + se * 200); x.lineTo(S.x + se * 500 - 80, S.y + se * 200 - 32); x.stroke(); }
  },
  sea(x, night, t) {
    // Lichtstrahlen von oben
    x.save(); x.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 6; i++) { const X = ((i * 420 + t * 12) % (G.W + 600)) - 300, g = x.createLinearGradient(X, 0, X + 300, G.H); g.addColorStop(0, 'rgba(125,211,252,' + (0.10 * (1 - night * 0.7)).toFixed(3) + ')'); g.addColorStop(1, 'rgba(125,211,252,0)'); x.fillStyle = g; x.beginPath(); x.moveTo(X, 0); x.lineTo(X + 90, 0); x.lineTo(X + 340, G.H); x.lineTo(X + 200, G.H); x.fill(); }
    x.restore();
    // Fischschwärme
    if (!R.fish) R.fish = Array.from({ length: 4 }, (_, i) => ({ y: G.H * (0.2 + i * 0.18), sp: 40 + Math.random() * 40, d: i % 2 ? -1 : 1, c: ['#fbbf24', '#38bdf8', '#f472b6', '#a3e635'][i], o: Math.random() * 3000 }));
    for (const f of R.fish) { const W2 = G.W + 400, X0 = ((t * f.sp + f.o) % W2) - 200, X = f.d > 0 ? X0 : G.W - X0; for (let j = 0; j < 9; j++) { const fx = X - f.d * (j % 3) * 18 - f.d * Math.floor(j / 3) * 10, fy = f.y + (Math.floor(j / 3) - 1) * 14 + Math.sin(t * 2 + j) * 4; x.fillStyle = f.c; x.beginPath(); x.ellipse(fx, fy, 7, 3.5, 0, 0, 7); x.fill(); x.beginPath(); x.moveTo(fx - f.d * 6, fy); x.lineTo(fx - f.d * 12, fy - 4); x.lineTo(fx - f.d * 12, fy + 4); x.fill(); } }
    // Blasen
    if (!R.bub) R.bub = Array.from({ length: 40 }, () => ({ x: Math.random() * G.W, y: Math.random() * G.H, s: 0.5 + Math.random() }));
    x.strokeStyle = 'rgba(186,230,253,0.45)'; x.lineWidth = 1.2;
    for (const b of R.bub) { b.y -= b.s * 0.6; if (b.y < -10) { b.y = G.H + 10; b.x = Math.random() * G.W; } x.beginPath(); x.arc(b.x + Math.sin(t + b.y / 40) * 6, b.y, 2 + b.s * 2, 0, 7); x.stroke(); }
  },
  west(x, night, t) {
    // Steppenläufer
    if (!R.tumble) R.tumble = Array.from({ length: 3 }, (_, i) => ({ y: G.H * (0.25 + i * 0.25), sp: 60 + Math.random() * 50, o: Math.random() * 3000 }));
    x.strokeStyle = '#a16207'; x.lineWidth = 1.5;
    for (const w of R.tumble) { const X = ((t * w.sp + w.o) % (G.W + 300)) - 150, Y = w.y - Math.abs(Math.sin(t * 3 + w.o)) * 18; x.fillStyle = 'rgba(60,30,10,0.25)'; x.beginPath(); x.ellipse(X, w.y + 10, 12, 3, 0, 0, 7); x.fill(); x.save(); x.translate(X, Y); x.rotate(t * 4 + w.o); for (let j = 0; j < 7; j++) { x.beginPath(); x.arc(0, 0, 4 + j * 1.6, j, j + 2.2); x.stroke(); } x.restore(); }
    // Geier kreisen
    for (let i = 0; i < 3; i++) { const a = t * 0.4 + i * 2.1, X = G.W * 0.7 + Math.cos(a) * 140, Y = G.H * 0.3 + Math.sin(a) * 60, f = Math.sin(t * 5 + i) * 4; x.strokeStyle = '#1c1917'; x.lineWidth = 2.5; x.beginPath(); x.moveTo(X - 14, Y - f); x.quadraticCurveTo(X - 6, Y - 4, X, Y); x.quadraticCurveTo(X + 6, Y - 4, X + 14, Y - f); x.stroke(); }
  },
  spooky(x, night, t) {
    // Vollmond
    const mx = G.W * 0.85, my = G.H * 0.14; const g = x.createRadialGradient(mx, my, 20, mx, my, 200); g.addColorStop(0, 'rgba(254,249,195,0.35)'); g.addColorStop(1, 'rgba(254,249,195,0)'); x.fillStyle = g; x.fillRect(mx - 200, my - 200, 400, 400); x.fillStyle = '#fef9c3'; x.beginPath(); x.arc(mx, my, 60, 0, 7); x.fill(); x.fillStyle = 'rgba(0,0,0,0.08)'; x.beginPath(); x.arc(mx - 18, my - 10, 12, 0, 7); x.arc(mx + 20, my + 16, 8, 0, 7); x.fill();
    // Fledermäuse
    for (let i = 0; i < 7; i++) { const X = ((t * (70 + i * 9) + i * 400) % (G.W + 200)) - 100, Y = G.H * (0.1 + (i % 4) * 0.17) + Math.sin(t * 2 + i) * 30, f = Math.sin(t * 14 + i) * 6; x.fillStyle = '#0b0712'; x.beginPath(); x.moveTo(X, Y); x.quadraticCurveTo(X - 8, Y - 6 - f, X - 16, Y - f); x.quadraticCurveTo(X - 10, Y + 2, X - 4, Y + 3); x.lineTo(X + 4, Y + 3); x.quadraticCurveTo(X + 10, Y + 2, X + 16, Y - f); x.quadraticCurveTo(X + 8, Y - 6 - f, X, Y); x.fill(); }
    // Gespenster
    for (const l of (G.map.landmarks || []).filter(l => l.icon === 'friedhof' || l.icon === 'spukschloss')) { const X = l.x + Math.sin(t * 0.7 + l.x) * 60, Y = l.y - 110 + Math.sin(t * 1.3) * 14, a = 0.35 + 0.25 * Math.sin(t * 2 + l.x); x.fillStyle = 'rgba(241,245,249,' + a.toFixed(2) + ')'; x.beginPath(); x.moveTo(X - 14, Y + 20); x.lineTo(X - 14, Y); x.arc(X, Y, 14, Math.PI, 0); x.lineTo(X + 14, Y + 20); for (let k = 0; k < 4; k++) x.lineTo(X + 14 - k * 9.3 - 4.6, Y + 20 + (k % 2 ? 0 : -6) + Math.sin(t * 6 + k) * 2); x.fill(); x.fillStyle = 'rgba(15,10,25,' + (a + 0.2).toFixed(2) + ')'; x.beginPath(); x.arc(X - 5, Y - 2, 2.5, 0, 7); x.arc(X + 5, Y - 2, 2.5, 0, 7); x.fill(); }
  },
  dino(x, night, t) {
    // Rauch und Funken am Vulkan
    const v = (G.map.landmarks || []).find(l => l.icon === 'vulkan');
    if (v) { const vx = v.x, vy = v.y - 120; for (let i = 0; i < 9; i++) { const ph = (t * 0.15 + i / 9) % 1; x.fillStyle = 'rgba(68,64,60,' + (0.45 * (1 - ph)).toFixed(2) + ')'; x.beginPath(); x.arc(vx + ph * 90 + Math.sin(i) * 10, vy - ph * 160, 14 + ph * 40, 0, 7); x.fill(); } if (Math.sin(t * 0.5) > 0.85) for (let i = 0; i < 10; i++) { const ph = (t * 1.2 + i * 0.1) % 1; x.fillStyle = 'rgba(253,224,71,' + (1 - ph).toFixed(2) + ')'; x.beginPath(); x.arc(vx + Math.cos(i * 2.4) * ph * 70, vy - ph * 110 + ph * ph * 90, 2.5, 0, 7); x.fill(); } }
    // Flugsaurier
    for (let i = 0; i < 2; i++) { const a = t * 0.25 + i * 3, X = G.W * (0.35 + i * 0.3) + Math.cos(a) * 260, Y = G.H * (0.3 + i * 0.25) + Math.sin(a * 1.3) * 120, f = Math.sin(t * 4 + i) * 8, d = -Math.sin(a) > 0 ? 1 : -1; x.save(); x.translate(X, Y); x.scale(d, 1); x.fillStyle = '#44403c'; x.beginPath(); x.moveTo(-26, -f); x.quadraticCurveTo(-10, -6, 0, 0); x.quadraticCurveTo(-10, 4, -26, -f + 2); x.moveTo(26, -f); x.quadraticCurveTo(10, -6, 0, 0); x.quadraticCurveTo(10, 4, 26, -f + 2); x.fill(); x.beginPath(); x.moveTo(-2, -2); x.lineTo(16, -4); x.lineTo(22, -8); x.lineTo(14, 0); x.lineTo(-2, 2); x.fill(); x.restore(); }
    // Langhals zieht am Rand vorbei
    const X = ((t * 14) % (G.W + 600)) - 300, Y = G.H * 0.92; x.fillStyle = 'rgba(41,37,36,0.85)'; x.beginPath(); x.ellipse(X, Y, 70, 28, 0, 0, 7); x.fill(); x.lineCap = 'round'; x.strokeStyle = 'rgba(41,37,36,0.85)'; x.lineWidth = 14; x.beginPath(); x.moveTo(X + 50, Y - 10); x.quadraticCurveTo(X + 110, Y - 60, X + 120, Y - 140); x.stroke(); x.lineWidth = 10; x.beginPath(); x.moveTo(X - 60, Y); x.quadraticCurveTo(X - 120, Y + 10, X - 150, Y - 4); x.stroke(); x.lineCap = 'butt'; x.beginPath(); x.ellipse(X + 126, Y - 144, 14, 8, 0.3, 0, 7); x.fill(); for (let i = 0; i < 4; i++) { const st = Math.sin(t * 2 + i * Math.PI / 2) * 6; x.fillRect(X - 40 + i * 26 + st, Y + 14, 12, 26); }
  },
};

// ---------------------------------------------------------------- Karten
const THEME = {
  nordpol: { decor: 'xmas', veh: 'schlitten', amb: 'xmas', wx: 'polar', ground: ['#8ea4c8', '#6f85ad'], tint: [200, 220, 255], shim: '#ffffff', bells: true, water: { glow: 'rgba(224,242,254,0.35)', sh: '#e0f2fe', edge: '#4f7fb3', mid: '#86b6e0', deep: 'rgba(30,70,130,0.45)', dash: 'rgba(255,255,255,0.4)', lake0: '#6ea2d4', lake1: '#a5cdee', label: 'rgba(20,45,90,0.6)' } },
  mond:    { decor: 'moon', veh: 'rover', amb: 'moon', wx: 'vakuum', ground: ['#3b3b45', '#26262e'], noFerry: true, shim: '#a1a1aa', noSky: true, water: { glow: 'rgba(0,0,0,0.4)', sh: '#000', edge: '#0c0c10', mid: '#17171d', deep: 'rgba(0,0,0,0.55)', dash: 'rgba(255,255,255,0.05)', lake0: '#121216', lake1: '#2a2a32', label: 'rgba(212,212,232,0.35)' } },
  atlantis:{ decor: 'sea', veh: 'uboot', amb: 'sea', wx: 'tiefsee', ground: ['#0b4c5c', '#073742'], noFerry: true, shim: '#67e8f9', noSky: true, water: { glow: 'rgba(0,0,0,0.35)', sh: '#000', edge: '#021820', mid: '#04232d', deep: 'rgba(0,4,10,0.6)', dash: 'rgba(80,220,255,0.12)', lake0: '#02141a', lake1: '#063140', label: 'rgba(120,220,255,0.4)' } },
  westen:  { decor: 'west', veh: 'kutsche', amb: 'west', wxPool: ['klar', 'klar', 'klar', 'wolken', 'sturm'], dust: true, ground: ['#b07a45', '#8c5a2f'], shim: '#e0f2fe', water: { glow: 'rgba(60,30,10,0.4)', sh: '#3f1d0b', edge: '#5a3a1e', mid: '#2f7393', deep: 'rgba(15,55,85,0.5)', dash: 'rgba(200,240,255,0.25)', lake0: '#235f7c', lake1: '#3b88ad', label: 'rgba(255,236,200,0.65)' } },
  spuk:    { decor: 'spooky', veh: 'kuerbis', amb: 'spooky', wx: 'spuk', night: true, ground: ['#2a1f38', '#1a1326'], shim: '#a3e635', water: { glow: 'rgba(132,204,22,0.18)', sh: '#65a30d', edge: '#1c2a17', mid: '#2f4a22', deep: 'rgba(8,20,6,0.55)', dash: 'rgba(163,230,53,0.2)', lake0: '#1a2e14', lake1: '#3a5a2a', label: 'rgba(190,242,100,0.4)' } },
  dino:    { decor: 'dino', veh: 'jeep', amb: 'dino', wxPool: ['klar', 'klar', 'wolken', 'regen', 'nebel'], ground: ['#2f5a26', '#1f3f1a'], noFerry: true, shim: '#fde047', lava: true, water: { glow: 'rgba(249,115,22,0.45)', sh: '#f97316', edge: '#7c1d06', mid: '#ea580c', deep: 'rgba(253,224,71,0.75)', dash: 'rgba(254,240,138,0.6)', lake0: '#fde047', lake1: '#c2410c', label: 'rgba(254,215,170,0.8)' } },
};
Object.assign(MAPS, {
  nordpol: {
    level: 'Spezial', unlock: 'p100', theme: THEME.nordpol, bridges: 4, lines: 3, buses: 3, spawnMul: 1.0, overT: 40, money: 120,
    name: 'Weihnachtsdorf', sub: 'Am Nordpol fahren Rentierschlitten – Wichtelwerkstatt, Lebkuchenhaus und Nordlicht', center: { x: 900, y: 560 },
    water: [{ name: 'Eisspalte', w: 50, pts: [[0, 700], [400, 640], [700, 720], [1000, 650]] }, { name: 'Gletscherspalte', w: 46, pts: [[1300, 1080], [1350, 800], [1500, 620], [1920, 560]] }],
    lakes: [{ name: 'Gefrorener See', x: 1500, y: 300, rx: 220, ry: 130 }],
    parks: [{ name: 'Tannenwald', style: 'wald', pts: [[150, 200], [380, 180], [400, 420], [160, 440]] }],
    roads: [], landmarks: [
      { n: 'Weihnachtsmann', x: 900, y: 450, type: 0, day: 0, icon: 'santa_haus' },
      { n: 'Wichtelwerkstatt', x: 600, y: 400, type: 1, day: 0, icon: 'werkstatt' },
      { n: 'Rentierstall', x: 1150, y: 560, type: 2, day: 0, icon: 'stall' },
      { n: 'Postamt', x: 420, y: 880, type: 1, day: 3, icon: 'post' },
      { n: 'Lebkuchenhaus', x: 820, y: 900, type: 3, day: 5, icon: 'lebkuchen' },
      { n: 'Riesentanne', x: 1150, y: 830, type: 0, day: 7, icon: 'tanne' },
      { n: 'Eisbahn', x: 1500, y: 500, type: 4, day: 9, icon: 'eisbahn' },
    ], anim: [],
  },
  westen: {
    level: 'Spezial', unlock: 'w5', theme: THEME.westen, bridges: 3, lines: 3, buses: 3, spawnMul: 1.05, overT: 38,
    name: 'Goldgräberstadt', sub: 'Wilder Westen mit Postkutschen, Canyon-Fluss, Eisenbahn, Saloon und Goldmine', center: { x: 900, y: 560 },
    water: [{ name: 'Rio Colorado', w: 90, pts: [[0, 800], [400, 760], [800, 820], [1200, 700], [1600, 760], [1920, 720]] }],
    rails: [{ name: 'Eisenbahn', w: 24, pts: [[0, 350], [700, 330], [1300, 380], [1920, 340]] }],
    lakes: [{ name: 'Wasserloch', x: 1700, y: 560, rx: 90, ry: 50 }],
    roads: [{ pts: [[500, 560], [1400, 560]], w: 16, a: 0.12, name: 'Main Street' }], landmarks: [
      { n: 'Saloon', x: 900, y: 520, type: 0, day: 0, icon: 'saloon' },
      { n: 'Sheriff', x: 620, y: 500, type: 1, day: 0, icon: 'sheriff' },
      { n: 'Bahnhof', x: 1000, y: 260, type: 2, day: 0, icon: 'wasserturm' },
      { n: 'Goldmine', x: 320, y: 950, type: 3, day: 3, icon: 'goldmine' },
      { n: 'Bank', x: 1250, y: 520, type: 1, day: 5, icon: 'bank' },
      { n: 'Ranch', x: 1550, y: 920, type: 0, day: 7, icon: 'ranch' },
      { n: 'Kapelle', x: 480, y: 200, type: 4, day: 9, icon: 'holzkirche' },
    ], anim: [],
  },
  spuk: {
    level: 'Spezial', unlock: 'mission', theme: THEME.spuk, bridges: 3, lines: 3, buses: 3, spawnMul: 1.05, overT: 38,
    name: 'Spukstadt', sub: 'Ewige Geisterstunde: Kürbiskutschen, Moor, Friedhof, Hexenhaus und Fledermäuse', center: { x: 900, y: 560 },
    water: [{ name: 'Moor', w: 70, pts: [[0, 600], [300, 560], [600, 640], [900, 600]] }, { name: 'Nebelbach', w: 55, pts: [[1300, 0], [1250, 300], [1350, 600], [1300, 1080]] }],
    lakes: [{ name: 'Moorsee', x: 1650, y: 820, rx: 180, ry: 110 }],
    roads: [], landmarks: [
      { n: 'Spukschloss', x: 880, y: 360, type: 0, day: 0, icon: 'spukschloss' },
      { n: 'Friedhof', x: 600, y: 820, type: 1, day: 0, icon: 'friedhof' },
      { n: 'Hexenhaus', x: 1050, y: 760, type: 2, day: 0, icon: 'hexenhaus' },
      { n: 'Kürbisfeld', x: 300, y: 360, type: 1, day: 3, icon: 'kuerbisfeld' },
      { n: 'Vampirgruft', x: 1620, y: 420, type: 3, day: 5, icon: 'gruft' },
      { n: 'Hexenkessel', x: 520, y: 200, type: 0, day: 7, icon: 'kessel' },
      { n: 'Geistermühle', x: 1760, y: 620, type: 4, day: 9, icon: 'muehle' },
    ], anim: [],
  },
  atlantis: {
    level: 'Spezial', unlock: 'extrem', theme: THEME.atlantis, bridges: 4, lines: 3, buses: 3, spawnMul: 1.05, overT: 38,
    name: 'Atlantis', sub: 'Unter dem Meer: U-Boote zwischen Korallen, Tempel, Schiffswrack und Tiefseegräben', center: { x: 900, y: 560 },
    water: [{ name: 'Tiefseegraben', w: 70, pts: [[0, 450], [400, 500], [800, 430], [1100, 480]] }, { name: 'Marianengraben', w: 60, pts: [[1500, 0], [1450, 400], [1550, 700], [1450, 1080]] }],
    lakes: [{ name: 'Abgrund', x: 500, y: 850, rx: 160, ry: 90 }],
    roads: [], landmarks: [
      { n: 'Poseidon-Tempel', x: 950, y: 660, type: 0, day: 0, icon: 'tempel' },
      { n: 'Korallenriff', x: 650, y: 300, type: 1, day: 0, icon: 'koralle' },
      { n: 'U-Boot-Station', x: 1250, y: 720, type: 2, day: 0, icon: 'station' },
      { n: 'Schiffswrack', x: 260, y: 660, type: 1, day: 3, icon: 'wrack' },
      { n: 'Perlenmuschel', x: 1760, y: 500, type: 3, day: 5, icon: 'muschel' },
      { n: 'Quallengarten', x: 1200, y: 260, type: 0, day: 7, icon: 'qualle' },
      { n: 'Versunkene Statue', x: 860, y: 920, type: 4, day: 9, icon: 'statue' },
    ], anim: [],
  },
  dino: {
    level: 'Spezial', unlock: 'p500', theme: THEME.dino, bridges: 4, lines: 3, buses: 3, spawnMul: 1.1, overT: 36,
    name: 'Dino-Insel', sub: 'Safari-Jeeps zwischen Lavaflüssen, Vulkan, Dino-Nest und Flugsauriern', center: { x: 900, y: 600 },
    water: [{ name: 'Lavastrom', w: 55, pts: [[0, 250], [400, 320], [800, 260], [1000, 350]] }, { name: 'Glutfluss', w: 60, pts: [[1400, 1080], [1300, 800], [1450, 500], [1920, 420]] }],
    lakes: [{ name: 'Lavasee', x: 500, y: 800, rx: 130, ry: 90 }],
    parks: [{ name: 'Urwald', style: 'wald', pts: [[1600, 620], [1880, 600], [1900, 900], [1640, 920]] }],
    roads: [], landmarks: [
      { n: 'Forschungsstation', x: 900, y: 600, type: 0, day: 0, icon: 'forschung' },
      { n: 'Vulkan', x: 1680, y: 300, type: 1, day: 0, icon: 'vulkan' },
      { n: 'Dino-Nest', x: 1100, y: 860, type: 2, day: 0, icon: 'nest' },
      { n: 'Wasserfall', x: 280, y: 560, type: 1, day: 3, icon: 'wasserfall' },
      { n: 'Aussichtsturm', x: 680, y: 440, type: 3, day: 5, icon: 'turm' },
      { n: 'Fossilien', x: 800, y: 960, type: 0, day: 7, icon: 'fossil' },
      { n: 'Urzeit-Tor', x: 1200, y: 320, type: 4, day: 9, icon: 'dinotor' },
    ], anim: [],
  },
  mond: {
    level: 'Spezial', unlock: 'p1000', theme: THEME.mond, bridges: 4, lines: 3, buses: 3, spawnMul: 1.1, overT: 36,
    name: 'Mondbasis Luna', sub: 'Mond-Rover zwischen Kratern und Rillen, Raketenstarts und die Erde am Himmel', center: { x: 900, y: 560 },
    water: [{ name: 'Rima Ariadaeus', w: 45, pts: [[0, 300], [500, 380], [900, 330], [1300, 420]] }, { name: 'Rima Hyginus', w: 50, pts: [[1100, 1080], [1200, 800], [1500, 700], [1920, 760]] }],
    lakes: [{ name: 'Kopernikus', x: 480, y: 760, rx: 170, ry: 150 }, { name: 'Tycho', x: 1600, y: 300, rx: 150, ry: 140 }, { name: 'Kepler', x: 1100, y: 620, rx: 70, ry: 60 }],
    roads: [], landmarks: [
      { n: 'Landefähre', x: 900, y: 540, type: 0, day: 0, icon: 'lander' },
      { n: 'Habitat', x: 740, y: 600, type: 1, day: 0, icon: 'dome' },
      { n: 'Startrampe', x: 1380, y: 560, type: 2, day: 0, icon: 'rocket' },
      { n: 'Radioteleskop', x: 260, y: 500, type: 1, day: 3, icon: 'dish' },
      { n: 'Gewächshaus', x: 960, y: 880, type: 3, day: 5, icon: 'greenhouse' },
      { n: 'Helium-Mine', x: 1720, y: 540, type: 0, day: 7, icon: 'mine' },
      { n: 'Krater-Labor', x: 700, y: 200, type: 4, day: 9, icon: 'station' },
    ], anim: [],
  },
});
Object.assign(MAP_SCALE, { nordpol: 1.25, westen: 1.25, spuk: 1.25, atlantis: 1.3, dino: 1.3, mond: 1.3 });
Object.assign(STREETS, {
  nordpol: ['Zuckerstangenweg', 'Lebkuchengasse', 'Schneeflockenplatz', 'Rentierallee', 'Glöckchenweg', 'Plätzchenstraße', 'Wunschzettelweg', 'Polarstern', 'Eiszapfenweg', 'Mistelzweig', 'Rudolfplatz', 'Schlittenbahn'],
  westen: ['Main Street', 'Goldgräberweg', 'Cactus Row', 'Sheriff-Gasse', 'Mesa-Platz', 'Pferdetränke', 'Postkutschen-Halt', 'Dusty Road', 'Coyote Creek', 'Silberader', 'Ranch Road', 'Rodeo-Platz'],
  spuk: ['Gruselgasse', 'Spinnweg', 'Nebelpfad', 'Krähenallee', 'Knochenplatz', 'Mondscheinweg', 'Fledermausgasse', 'Moorweg', 'Geisterstunde', 'Totenkopfplatz', 'Schauerweg', 'Irrlichtpfad'],
  atlantis: ['Seestern-Weg', 'Korallengasse', 'Perlenplatz', 'Tangallee', 'Muschelbucht', 'Neptunring', 'Seepferdchen-Steig', 'Ankerplatz', 'Riffkante', 'Krakengrund', 'Delfinweg', 'Lagunenhof'],
  dino: ['Farnweg', 'Raptorgasse', 'Bernsteinplatz', 'Lianenpfad', 'Urzeitallee', 'Saurierweg', 'Vulkanblick', 'Knochenfeld', 'Schachtelhalm', 'Dschungelpfad', 'Ammonitenweg', 'Mammutbaum'],
  mond: ['Mare Imbrium', 'Krater Ost', 'Sektor 7', 'Apollo-Ring', 'Mare Serenitatis', 'Basis Nord', 'Mondstaub-Allee', 'Gagarin-Platz', 'Rille Süd', 'Hangar 3', 'Armstrong-Weg', 'Station Gamma'],
});
