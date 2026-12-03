// midnox Arcade – WORTRATEN, FARBCODE, VIER GEWINNT, DAME
'use strict';

// ================================================================ WORTRATEN: Fünf-Buchstaben-Wort in sechs Versuchen
const WR_WORDS = ('ABEND ACHSE ADLER AFFEN AKTIE ALARM ALBUM ALPEN AMPEL ANGEL ANKER APFEL ARENA ASCHE ATLAS AUGEN BACKE BAGEL BAHNE BALKO BANDE BANJO BARON BASIS BAUER BEERE BERGE BESEN BETON BIBEL BIENE BIRNE BLATT BLECH BLICK BLITZ BLUME BLUSE BODEN BOMBE BONUS BOOTE BRAND BRAUT BRETT BRIEF BRISE BROT­E BRUST BUCHT BUDEL BÜHNE BURSCH CHAOS CHIPS CLOWN COMIC DACHS DAMPF DATEN DAUER DECKE DEICH DELLE DIELE DISCO DOLCH DRAHT DRAMA DRUCK DÜNEN DUNST EBENE ECKEN EIMER EISEN EKZEM ELFEN ENGEL ENKEL ERBSE ERNTE ESSIG ETAGE EULEN FABEL FACKE FADEN FALKE FARBE FASER FAUST FEDER FEIER FELGE FENCH FERNE FESTE FEUER FIBEL FILME FINKE FIRMA FISCH FLAGE FLECK FLIEG FLOTT FLÖTE FLUCH FLUGS FLUSS FOLIE FORUM FOTOS FRAGE FREMD FROST FUCHS FUNKE FUTTER GABEL GALAN GARTE GASSE GEIST GELEE GENIE GERTE GICHT GIEBEL GLANZ GLÜCK GNADE GOLFE GRABE GRAFT GRIFF GRILL GRIPS GROLL GRUFT GRUND GRUPPE GUMMI GURKE GÜRTEL HAFEN HAGEL HALLE HANDY HARFE HASEN HAUBE HAUFE HAUPT HEBEL HECKE HEFTE HEIDE HEMDE HERDE HERZE HEXEN HILFE HIMME HIRSE HOBEL HONIG HOTEL HÜGEL HUMOR HÜTTE IGLUS IMKER INSEL JACKE JUBEL JUWEL KABEL KAKAO KAMEL KAMIN KANAL KANNE KANTE KAPPE KARTE KASSE KATER KEGEL KELLE KERZE KETTE KEULE KINDER KIRCH KISTE KLANG KLAUE KLEID KLIMA KLUFT KNALL KNETE KNOPF KOBRA KOFFER KOHLE KOMMA KORKE KRAFT KRAGE KRANZ KRAUT KREIS KREUZ KRONE KRUME KUGEL KUNST KURVE LACHS LAGER LAMPE LANZE LARVE LASER LATTE LAUNE LEBEN LEHRE LEDER LEINE LEISE LICHT LIEBE LINDE LINIE LIPPE LISTE LOBBY LOTTO LÖWEN LUCHS LÜGEN MAGIE MAGEN MAKEL MALER MANGO MANTEL MARKT MASKE MATTE MAUER MEISE MELKE MENGE MESSE METER MIETE MILCH MINZE MODEL MOTOR MÖWEN MÜNZE MUSIK MUTIG NACHT NADEL NAGEL NARBE NEBEL NEFFE NICHE NOTEN NUDEL OASEN OBERE OLIVE ONKEL OPERN ORDEN ORGEL PAKET PALME PANDA PAPST PARTY PASTA PAUKE PAUSE PEDAL PERLE PFAHL PFERD PFLUG PILOT PINIE PIZZA PLATZ POKAL POLIZ PREIS PRINZ PROBE PUDEL PULLI PUMPE PUPPE PUTEN QUARK QUOTE RADAR RAHMEN RAKET RASEN RATTE RAUCH RAUPE REBEN REGAL REGEN REIHE REISE RIEGE RINDE RITTER ROBBE ROBOT ROMAN ROSEN RUDER RUINE RUMPF SAHNE SALAT SALBE SAMEN SATZE SAUNA SCHAF SCHAL SCHUH SEIFE SEITE SENSE SERIE SIRUP SOCKE SONNE SORGE SPATZ SPECK SPIEL SPION SPORT SPRAY STAAT STADT STAMM STAND STAUB STEIN STERN STIEL STIER STOFF STOCK STROM STUBE STUFE STUHL STURM SUPPE TAFEL TANTE TASSE TAUBE TEICH TENNIS THEMA TIGER TINTE TISCH TITEL TOAST TOMATE TONNE TORTE TRAUM TREND TRIEB TRUPP TULPE TUMOR UFERN UHREN UNTER URLAUB VATER VERSE VIDEO VILLA VOGEL WAAGE WACHS WAGEN WAHL­E WALZE WANNE WAREN WASSER WEIDE WELLE WESPE WETTE WIESE WINDE WINTER WOLKE WUNDE WURST ZANGE ZEBRA ZECHE ZEILE ZELLE ZELTE ZIEGE ZOLLE ZUCKER ZWERG').split(' ').map(w => w.replace(/[^A-ZÄÖÜ]/g, '')).filter(w => w.length === 5 && !'BALKO BAHNE BROTE BUDEL FACKE FENCH FLAGE FLIEG FLUGS GARTE GOLFE GRABE GRAFT HAUFE HEMDE HERZE HIMME KIRCH KORKE KRAGE MELKE NICHE OBERE POLIZ RAKET ROBOT SATZE ZOLLE WAHLE GALAN EKZEM GICHT TUMOR UNTER'.split(' ').includes(w));
const WR = {
  KB: ['QWERTZUIOPÜ', 'ASDFGHJKLÖÄ', '↵YXCVBNM⌫'],
  enter() { const G = WR; G.score = 0; G.streak = 0; G.paused = false; G.psel = 0; G.over = false; G.overT = 0; G.newWord(); AU.play('calm'); },
  newWord() { const G = WR; G.word = WR_WORDS[Math.floor(Math.random() * WR_WORDS.length)]; G.rows = []; G.curr = ''; G.kr = 0; G.kc = 0; G.keys = {}; G.solved = 0; G.msg = ''; G.msgT = 0; G.shake = 0; },
  key(k) {
    const G = WR; if (pauseKey(G, k)) return; if (G.over || G.solved) return;
    const kb = G.KB;
    if (k === 'left') G.kc = (G.kc + kb[G.kr].length - 1) % kb[G.kr].length; else if (k === 'right') G.kc = (G.kc + 1) % kb[G.kr].length;
    else if (k === 'up') { G.kr = (G.kr + 2) % 3; G.kc = Math.min(G.kc, kb[G.kr].length - 1); } else if (k === 'down') { G.kr = (G.kr + 1) % 3; G.kc = Math.min(G.kc, kb[G.kr].length - 1); }
    else if (k === 'ok') { const ch = kb[G.kr][G.kc]; if (ch === '⌫') G.curr = G.curr.slice(0, -1); else if (ch === '↵') G.submit(); else if (G.curr.length < 5) G.curr += ch; AU.fx(ch === '↵' ? 'ok' : 'flip'); return; }
    else if (k === 'rew') { G.curr = G.curr.slice(0, -1); AU.fx('back'); return; }
    else if (k === 'ff') { G.submit(); return; }
    AU.fx('tick');
  },
  pause(on) { WR.paused = on; },
  eval(g, w) { const res = Array(5).fill(0), left = {}; for (let i = 0; i < 5; i++) { if (g[i] === w[i]) res[i] = 2; else left[w[i]] = (left[w[i]] || 0) + 1; } for (let i = 0; i < 5; i++) if (!res[i] && left[g[i]]) { res[i] = 1; left[g[i]]--; } return res; },
  submit() {
    const G = WR; if (G.curr.length < 5) { G.msg = 'Fünf Buchstaben bitte'; G.msgT = 1.5; G.shake = 0.4; AU.fx('miss'); return; }
    const r = G.eval(G.curr, G.word); G.rows.push({ g: G.curr, r, t: 0 }); r.forEach((v, i) => { const ch = G.curr[i]; G.keys[ch] = Math.max(G.keys[ch] == null ? -1 : G.keys[ch], v); }); G.curr = '';
    if (r.every(v => v === 2)) { const pts = (7 - G.rows.length) * 100; G.streak++; G.score += pts + G.streak * 20; G.solved = 0.001; AU.fx('level'); FX.float('RICHTIG! +' + (pts + G.streak * 20), W / 2, 330, C.gold, 56); }
    else if (G.rows.length >= 6) { G.over = true; G.overT = 0; AU.fx('over'); G.msg = 'Gesucht war: ' + G.word; G.msgT = 9; }
    else AU.fx('flip');
  },
  update(dt) {
    const G = WR; if (G.paused) return; G.msgT = Math.max(0, G.msgT - dt); G.shake = Math.max(0, G.shake - dt); for (const r of G.rows) r.t += dt;
    if (G.over) { G.overT += dt; if (G.overT > 3.5) APP.go(OVER, { game: 'wort', id: 'wort', score: G.score, info: G.streak + ' Wörter in Folge · zuletzt: ' + G.word }); return; }
    if (G.solved) { G.solved += dt; if (G.solved > 2.4) G.newWord(); }
  },
  draw() {
    const G = WR, cs = 104, gx = W / 2 - (5 * cs + 4 * 12) / 2, gy = 70, COL = ['#334155', '#ca8a04', '#16a34a'];
    drawSynth(0.1); X.fillStyle = 'rgba(5,6,15,.72)'; X.fillRect(0, 0, W, H);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 5; c++) {
      const row = G.rows[r], cur = r === G.rows.length, ch = row ? row.g[c] : cur ? G.curr[c] || '' : '';
      let x0 = gx + c * (cs + 12) + (cur && G.shake ? Math.sin(G.shake * 60) * 10 : 0), y0 = gy + r * (cs + 12);
      const flip = row ? clamp((row.t - c * 0.12) / 0.25, 0, 1) : 0, sx = row ? Math.abs(Math.cos(flip * Math.PI)) : 1, show = row && flip > 0.5;
      X.save(); X.translate(x0 + cs / 2, y0 + cs / 2); X.scale(1, Math.max(0.05, sx)); rr(X, -cs / 2, -cs / 2, cs, cs, 12);
      X.fillStyle = show ? COL[row.r[c]] : 'rgba(20,16,50,.9)'; X.fill(); X.strokeStyle = show ? 'transparent' : ch ? '#a78bfa' : 'rgba(168,85,247,.35)'; X.lineWidth = 3; X.stroke();
      if (ch) txt(ch, 0, 22, { s: 62, w: 900, a: 'center', c: '#fff' }); X.restore();
    }
    // Tastatur
    const ky = 790, kw = 92, kh = 74;
    G.KB.forEach((row, r) => { const rx = W / 2 - (row.length * (kw + 10)) / 2; for (let c = 0; c < row.length; c++) { const ch = row[c], x0 = rx + c * (kw + 10), y0 = ky + r * (kh + 10), st = G.keys[ch], on = r === G.kr && c === G.kc; rr(X, x0, y0, kw, kh, 12); X.fillStyle = st === 2 ? '#16a34a' : st === 1 ? '#ca8a04' : st === 0 ? '#1e1b2e' : '#3b3570'; X.fill(); if (on) { X.strokeStyle = C.cyan; X.lineWidth = 5; X.shadowColor = C.cyan; X.shadowBlur = 18; X.stroke(); X.shadowBlur = 0; } txt(ch, x0 + kw / 2, y0 + 50, { s: ch === '↵' || ch === '⌫' ? 36 : 34, w: 900, a: 'center', c: st === 0 ? '#64748b' : '#fff' }); } });
    txt('WORTRATEN', 60, 110, { s: 48, w: 900, c: '#fff', glow: C.lime }); statBlock(60, 200, 'PUNKTE', fmt(G.score), C.gold); statBlock(60, 320, 'IN FOLGE', String(G.streak), C.lime, 40); statBlock(60, 430, 'REKORD', fmt(Math.max(G.score, BEST.get('wort'))), C.mute, 32);
    txt('Grün = richtig', 1500, 220, { s: 24, w: 700, c: '#4ade80' }); txt('Gelb = woanders im Wort', 1500, 256, { s: 24, w: 700, c: '#facc15' }); txt('Grau = kommt nicht vor', 1500, 292, { s: 24, w: 700, c: '#94a3b8' });
    txt('↵ = Wort prüfen (oder ⏩)', 1500, 360, { s: 22, w: 500, c: C.mute }); txt('⌫ = löschen (oder ⏪)', 1500, 392, { s: 22, w: 500, c: C.mute });
    if (G.msgT > 0) { rr(X, W / 2 - 330, 720, 660, 56, 28); X.fillStyle = 'rgba(219,39,119,.9)'; X.fill(); txt(G.msg, W / 2, 758, { s: 30, w: 800, a: 'center', c: '#fff' }); }
    FX.draw(); pauseDraw(G); drawScan();
  },
};

// ================================================================ FARBCODE: geheime Farbkombination knacken
const FC = {
  COLS: ['#f43f5e', '#22d3ee', '#a3e635', '#facc15', '#a855f7', '#fb923c'], N: 4, TRIES: 10,
  enter() { const G = FC; G.score = 0; G.round = 1; G.paused = false; G.psel = 0; G.over = false; G.overT = 0; G.newCode(); AU.play('calm'); },
  newCode() { const G = FC; G.code = Array.from({ length: G.N }, () => Math.floor(Math.random() * 6)); G.rows = []; G.cur = [0, 1, 2, 3]; G.pos = 0; G.solved = 0; },
  key(k) {
    const G = FC; if (pauseKey(G, k)) return; if (G.over || G.solved) return;
    if (k === 'left') G.pos = (G.pos + G.N - 1) % G.N; else if (k === 'right') G.pos = (G.pos + 1) % G.N;
    else if (k === 'up') G.cur[G.pos] = (G.cur[G.pos] + 1) % 6; else if (k === 'down') G.cur[G.pos] = (G.cur[G.pos] + 5) % 6;
    else if (k === 'ok') return G.submit();
    AU.fx('tick');
  },
  pause(on) { FC.paused = on; },
  submit() {
    const G = FC, g = G.cur.slice(); let black = 0, white = 0; const a = [], b = [];
    for (let i = 0; i < G.N; i++) { if (g[i] === G.code[i]) black++; else { a.push(g[i]); b.push(G.code[i]); } } for (const v of a) { const j = b.indexOf(v); if (j >= 0) { white++; b.splice(j, 1); } }
    G.rows.push({ g, black, white }); AU.fx(black === G.N ? 'level' : 'flip');
    if (black === G.N) { const pts = (G.TRIES + 1 - G.rows.length) * 100 * G.round; G.score += pts; G.solved = 0.001; FX.float('GEKNACKT! +' + pts, W / 2, 500, C.gold, 60); }
    else if (G.rows.length >= G.TRIES) { G.over = true; G.overT = 0; AU.fx('over'); }
  },
  update(dt) {
    const G = FC; if (G.paused) return;
    if (G.over) { G.overT += dt; if (G.overT > 3) APP.go(OVER, { game: 'farbcode', id: 'farbcode', score: G.score, info: (G.round - 1) + ' Codes geknackt' }); return; }
    if (G.solved) { G.solved += dt; if (G.solved > 2) { G.round++; G.newCode(); } }
  },
  peg(x, y, c, r, sel) { const col = FC.COLS[c]; X.globalCompositeOperation = 'lighter'; glow(col, x, y, r * 1.8, 0.3); X.globalCompositeOperation = 'source-over'; const g = X.createRadialGradient(x - r * 0.3, y - r * 0.3, 2, x, y, r); g.addColorStop(0, '#fff'); g.addColorStop(0.35, col); g.addColorStop(1, mixHex(col, '#0b0520', 0.5)); X.fillStyle = g; X.beginPath(); X.arc(x, y, r, 0, 7); X.fill(); if (sel) { X.strokeStyle = '#fff'; X.lineWidth = 4; X.beginPath(); X.arc(x, y, r + 8, 0, 7); X.stroke(); } },
  draw() {
    const G = FC, x0 = W / 2 - 230, y0 = 120, rh = 78;
    drawSynth(0.1); X.fillStyle = 'rgba(5,6,15,.7)'; X.fillRect(0, 0, W, H);
    rr(X, x0 - 40, y0 - 30, 600, rh * G.TRIES + 140, 24); X.fillStyle = 'rgba(14,10,36,.92)'; X.fill(); X.strokeStyle = C.violet; X.lineWidth = 3; X.stroke();
    for (let r = 0; r < G.TRIES; r++) {
      const y = y0 + (G.TRIES - 1 - r) * rh + rh / 2, row = G.rows[r], cur = r === G.rows.length && !G.over && !G.solved;
      if (cur) { rr(X, x0 - 24, y - rh / 2 + 4, 568, rh - 8, 16); X.fillStyle = 'rgba(34,211,238,.1)'; X.fill(); }
      for (let i = 0; i < G.N; i++) { const px = x0 + 40 + i * 92; if (row) G.peg(px, y, row.g[i], 26); else if (cur) G.peg(px, y, G.cur[i], 26, i === G.pos); else { X.fillStyle = 'rgba(255,255,255,.08)'; X.beginPath(); X.arc(px, y, 12, 0, 7); X.fill(); } }
      if (row) for (let i = 0; i < G.N; i++) { const kx = x0 + 440 + (i % 2) * 34, ky = y - 16 + Math.floor(i / 2) * 32; X.beginPath(); X.arc(kx, ky, 11, 0, 7); X.fillStyle = i < row.black ? '#f8fafc' : i < row.black + row.white ? '#facc15' : 'rgba(255,255,255,.1)'; X.fill(); }
    }
    const cy = y0 + G.TRIES * rh + 40; for (let i = 0; i < G.N; i++) { const px = x0 + 40 + i * 92; if (G.over || G.solved) G.peg(px, cy, G.code[i], 26); else { rr(X, px - 26, cy - 26, 52, 52, 12); X.fillStyle = '#334155'; X.fill(); txt('?', px, cy + 14, { s: 36, w: 900, a: 'center', c: '#94a3b8' }); } }
    txt('FARBCODE', 80, 130, { s: 52, w: 900, c: '#fff', glow: C.pink }); statBlock(80, 220, 'PUNKTE', fmt(G.score), C.gold); statBlock(80, 340, 'CODE', String(G.round), C.cyan, 40); statBlock(80, 450, 'REKORD', fmt(Math.max(G.score, BEST.get('farbcode'))), C.mute, 32);
    txt('Knack den Code aus 4 Farben', 1360, 220, { s: 24, w: 700, c: '#e9d5ff' }); txt('⚪ richtige Farbe, richtiger Platz', 1360, 270, { s: 22, w: 500, c: '#f8fafc' }); txt('🟡 richtige Farbe, falscher Platz', 1360, 304, { s: 22, w: 500, c: '#facc15' });
    txt('◀ ▶ Platz · ▲ ▼ Farbe · OK prüfen', 1360, 980, { s: 22, w: 500, c: 'rgba(233,213,255,.6)' });
    FX.draw(); pauseDraw(G); drawScan();
  },
};

// ================================================================ VIER GEWINNT
const VG = {
  CS: 120, LV: { vierleicht: [2, 'Leicht'], viermittel: [4, 'Mittel'], vierschwer: [6, 'Schwer'], vierduo: [0, 'Zu zweit'] },
  enter(mode) { const G = VG; G.mode = mode || 'viermittel'; G.duo = G.mode === 'vierduo'; G.depth = G.LV[G.mode][0]; G.wins = 0; G.score = 0; G.paused = false; G.psel = 0; G.newGame(); AU.play('calm'); },
  newGame() { const G = VG; G.b = Array.from({ length: 6 }, () => Array(7).fill(0)); G.col = 3; G.turn = 1; G.drop = null; G.win = null; G.endT = 0; G.think = 0; G.moves = 0; },
  key(k) {
    const G = VG; if (pauseKey(G, k, G.mode)) return; if (G.win || G.drop || (!G.duo && G.turn === 2)) return;
    if (k === 'left') { G.col = (G.col + 6) % 7; AU.fx('tick'); } else if (k === 'right') { G.col = (G.col + 1) % 7; AU.fx('tick'); } else if (k === 'ok' || k === 'down') G.play(G.col);
  },
  pause(on) { VG.paused = on; },
  rowFor(b, c) { for (let r = 5; r >= 0; r--) if (!b[r][c]) return r; return -1; },
  play(c) { const G = VG, r = G.rowFor(G.b, c); if (r < 0) { AU.fx('miss'); return; } G.drop = { c, r, y: -1, p: G.turn }; AU.fx('rot'); },
  lines(b, p) { const L = []; for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) for (const [dr, dc] of [[0, 1], [1, 0], [1, 1], [1, -1]]) { const cells = []; for (let i = 0; i < 4; i++) { const rr2 = r + dr * i, cc = c + dc * i; if (rr2 < 0 || rr2 > 5 || cc < 0 || cc > 6) break; cells.push([rr2, cc]); } if (cells.length === 4) L.push(cells); } return L; },
  winner(b) { for (const l of VG.ALL) { const v = b[l[0][0]][l[0][1]]; if (v && l.every(([r, c]) => b[r][c] === v)) return { p: v, cells: l }; } return null; },
  score4(b) { let s = 0; for (const l of VG.ALL) { let a = 0, h = 0; for (const [r, c] of l) { if (b[r][c] === 2) a++; else if (b[r][c] === 1) h++; } if (a && h) continue; s += [0, 1, 6, 40, 10000][a] - [0, 1, 7, 50, 10000][h]; } for (let r = 0; r < 6; r++) s += (b[r][3] === 2 ? 4 : b[r][3] === 1 ? -4 : 0); return s; },
  mm(b, d, al, be, max) {
    const w = VG.winner(b); if (w) return w.p === 2 ? 100000 + d : -100000 - d; if (d === 0) return VG.score4(b);
    const cols = [3, 2, 4, 1, 5, 0, 6].filter(c => !b[0][c]); if (!cols.length) return 0;
    if (max) { let v = -1e9; for (const c of cols) { const r = VG.rowFor(b, c); b[r][c] = 2; v = Math.max(v, VG.mm(b, d - 1, al, be, false)); b[r][c] = 0; al = Math.max(al, v); if (al >= be) break; } return v; }
    let v = 1e9; for (const c of cols) { const r = VG.rowFor(b, c); b[r][c] = 1; v = Math.min(v, VG.mm(b, d - 1, al, be, true)); b[r][c] = 0; be = Math.min(be, v); if (al >= be) break; } return v;
  },
  cpu() { const G = VG, b = G.b; let best = -1e9, bc = 3; const cols = [3, 2, 4, 1, 5, 0, 6].filter(c => !b[0][c]); for (const c of cols) { const r = G.rowFor(b, c); b[r][c] = 2; let v = G.mm(b, G.depth - 1, -1e9, 1e9, false); b[r][c] = 0; if (G.depth <= 2) v += Math.random() * 60; if (v > best) { best = v; bc = c; } } G.col = bc; G.play(bc); },
  update(dt) {
    const G = VG; if (G.paused) return;
    if (G.drop) { const d = G.drop; d.y += dt * 14; if (d.y >= d.r) { G.b[d.r][d.c] = d.p; G.drop = null; G.moves++; AU.fx('drop'); FX.shake = 3; const w = G.winner(G.b); if (w) { G.win = w; G.endT = 0.001; AU.fx(w.p === 1 || G.duo ? 'level' : 'over'); } else if (G.moves >= 42) { G.win = { p: 0, cells: [] }; G.endT = 0.001; } else { G.turn = 3 - G.turn; if (!G.duo && G.turn === 2) G.think = 0.5; } } }
    if (G.think > 0) { G.think -= dt; if (G.think <= 0) G.cpu(); }
    if (G.endT) { G.endT += dt; if (G.endT > 2.4) {
      const p = G.win.p;
      if (G.duo) { APP.go(OVER, { game: 'vier', id: 'vierduo', score: 0, nolb: true, mode: 'Zu zweit', info: p ? 'Spieler ' + p + ' hat vier in einer Reihe' : 'Brett voll – niemand hat gewonnen', title: p ? 'SPIELER ' + p + ' GEWINNT' : 'UNENTSCHIEDEN' }); return; }
      if (p === 1) { G.wins++; G.score += 1000 * [0, 0, 1, 0, 2, 0, 3][G.depth] + (42 - G.moves) * 20; FX.float('GEWONNEN!', W / 2, 500, C.gold, 70); G.newGame(); }
      else if (p === 0) { G.score += 200; G.newGame(); }
      else APP.go(OVER, { game: 'vier', id: G.mode, mode: G.LV[G.mode][1], score: G.score, info: G.wins + ' Siege in Folge gegen den Computer' });
    } }
  },
  draw() {
    const G = VG, cs = G.CS, bx = (W - 7 * cs) / 2, by = 260;
    drawSynth(0.1); X.fillStyle = 'rgba(5,6,15,.6)'; X.fillRect(0, 0, W, H);
    const pc = p => p === 1 ? C.pink : C.gold;
    if (!G.win && !G.drop && (G.duo || G.turn === 1)) { const x = bx + G.col * cs + cs / 2; glow(pc(G.turn), x, by - 70, 60, 0.6); X.fillStyle = pc(G.turn); X.beginPath(); X.arc(x, by - 70, 46, 0, 7); X.fill(); }
    rr(X, bx - 20, by - 20, 7 * cs + 40, 6 * cs + 40, 28); X.fillStyle = '#1e1b4b'; X.fill(); X.strokeStyle = C.violet; X.lineWidth = 4; X.shadowColor = C.violet; X.shadowBlur = 24; X.stroke(); X.shadowBlur = 0;
    const winSet = new Set(G.win ? G.win.cells.map(([r, c]) => r + ',' + c) : []);
    for (let r = 0; r < 6; r++) for (let c = 0; c < 7; c++) { const x = bx + c * cs + cs / 2, y = by + r * cs + cs / 2, v = G.b[r][c]; X.fillStyle = '#05060f'; X.beginPath(); X.arc(x, y, 48, 0, 7); X.fill(); if (v) { const on = winSet.has(r + ',' + c) && Math.sin(APP.t * 10) > 0; X.globalCompositeOperation = 'lighter'; glow(pc(v), x, y, 70, on ? 0.9 : 0.3); X.globalCompositeOperation = 'source-over'; const g = X.createRadialGradient(x - 14, y - 14, 4, x, y, 46); g.addColorStop(0, '#fff'); g.addColorStop(0.3, pc(v)); g.addColorStop(1, mixHex(pc(v), '#0b0520', 0.5)); X.fillStyle = g; X.beginPath(); X.arc(x, y, 46, 0, 7); X.fill(); } }
    if (G.drop) { const d = G.drop, x = bx + d.c * cs + cs / 2, y = by + d.y * cs + cs / 2; X.fillStyle = pc(d.p); X.beginPath(); X.arc(x, y, 46, 0, 7); X.fill(); }
    FX.draw();
    txt('VIER GEWINNT', W / 2, 80, { s: 52, w: 900, a: 'center', c: '#fff', glow: C.violet });
    txt(G.duo ? (G.win ? '' : 'Spieler ' + G.turn + ' ist dran') : G.LV[G.mode][1] + ' · ' + G.wins + ' Siege · ' + fmt(G.score) + ' Punkte', W / 2, 130, { s: 30, w: 800, a: 'center', c: G.duo ? pc(G.turn) : C.gold });
    if (!G.duo && G.turn === 2 && !G.win) txt('Computer denkt …', W / 2, 180, { s: 26, w: 600, a: 'center', c: C.gold });
    txt('◀ ▶ Spalte · OK einwerfen', W / 2, H - 16, { s: 22, w: 500, a: 'center', c: 'rgba(233,213,255,.55)' });
    pauseDraw(G); drawScan();
  },
};
VG.ALL = VG.lines();

// ================================================================ DAME gegen den Computer
const DM = {
  CS: 116,
  enter() { const G = DM; G.score = 0; G.wins = 0; G.depth = 3; G.paused = false; G.psel = 0; G.newGame(); AU.play('calm'); },
  newGame() {
    const G = DM; G.b = Array.from({ length: 8 }, (_, r) => Array.from({ length: 8 }, (_, c) => (r + c) % 2 ? (r < 3 ? -1 : r > 4 ? 1 : 0) : 0));
    G.cr = 5; G.cc = 0; G.sel = null; G.turn = 1; G.chain = null; G.think = 0; G.endT = 0; G.result = 0; G.last = null;
  },
  // Spieler 1 = du (unten, positiv), Spieler -1 = Computer; Wert 2 = Dame
  moves(b, side, only) {
    const caps = [], steps = [];
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const v = b[r][c]; if (!v || Math.sign(v) !== side) continue; if (only && (only[0] !== r || only[1] !== c)) continue; const king = Math.abs(v) === 2;
      for (const [dr, dc] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) { const fwd = dr === -side; const r1 = r + dr, c1 = c + dc, r2 = r + 2 * dr, c2 = c + 2 * dc;
        if (r2 >= 0 && r2 < 8 && c2 >= 0 && c2 < 8 && b[r1][c1] && Math.sign(b[r1][c1]) === -side && !b[r2][c2]) caps.push({ f: [r, c], t: [r2, c2], cap: [r1, c1] });
        if ((fwd || king) && r1 >= 0 && r1 < 8 && c1 >= 0 && c1 < 8 && !b[r1][c1]) steps.push({ f: [r, c], t: [r1, c1] }); } }
    return caps.length ? caps : only ? [] : steps;
  },
  apply(b, m) { const v = b[m.f[0]][m.f[1]]; b[m.f[0]][m.f[1]] = 0; b[m.t[0]][m.t[1]] = v; if (m.cap) b[m.cap[0]][m.cap[1]] = 0; let prom = false; if (Math.abs(v) === 1 && (m.t[0] === 0 && v > 0 || m.t[0] === 7 && v < 0)) { b[m.t[0]][m.t[1]] = v * 2; prom = true; } return prom; },
  copy(b) { return b.map(r => r.slice()); },
  evalB(b) { let s = 0; for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const v = b[r][c]; if (!v) continue; const w = Math.abs(v) === 2 ? 3 : 1, adv = v < 0 ? r * 0.05 : (7 - r) * 0.05; s += (v < 0 ? 1 : -1) * (w + adv + (c > 1 && c < 6 ? 0.05 : 0)); } return s; },
  // vollständige Züge inklusive Mehrfachsprünge
  full(b, side) {
    const out = [], rec = (bb, m, path) => { const nb = DM.copy(bb), prom = DM.apply(nb, m), p2 = path.concat([m]); if (m.cap && !prom) { const more = DM.moves(nb, side, m.t).filter(x => x.cap); if (more.length) { for (const x of more) rec(nb, x, p2); return; } } out.push({ path: p2, b: nb }); };
    for (const m of DM.moves(b, side)) rec(b, m, []); return out;
  },
  mm(b, d, al, be, side) { const ms = DM.full(b, side); if (!ms.length) return side < 0 ? -1000 - d : 1000 + d; if (d === 0) return DM.evalB(b); if (side < 0) { let v = -1e9; for (const m of ms) { v = Math.max(v, DM.mm(m.b, d - 1, al, be, 1)); al = Math.max(al, v); if (al >= be) break; } return v; } let v = 1e9; for (const m of ms) { v = Math.min(v, DM.mm(m.b, d - 1, al, be, -1)); be = Math.min(be, v); if (al >= be) break; } return v; },
  key(k) {
    const G = DM; if (pauseKey(G, k)) return; if (G.endT || G.turn !== 1) return;
    if (k === 'left') G.cc = (G.cc + 7) % 8; else if (k === 'right') G.cc = (G.cc + 1) % 8; else if (k === 'up') G.cr = (G.cr + 7) % 8; else if (k === 'down') G.cr = (G.cr + 1) % 8;
    else if (k === 'ok') return G.click();
    AU.fx('tick');
  },
  pause(on) { DM.paused = on; },
  legal() { const G = DM; return G.moves(G.b, 1, G.chain); },
  click() {
    const G = DM, ms = G.legal(), r = G.cr, c = G.cc;
    if (G.sel) { const m = ms.find(m => m.f[0] === G.sel[0] && m.f[1] === G.sel[1] && m.t[0] === r && m.t[1] === c); if (m) { const prom = G.apply(G.b, m); G.last = m; AU.fx(m.cap ? 'eatghost' : 'flip'); if (m.cap) { const [x, y] = G.px(m.cap[0], m.cap[1]); FX.burst(x, y, C.gold, 20, 260); }
        if (m.cap && !prom && G.moves(G.b, 1, m.t).some(x => x.cap)) { G.chain = m.t; G.sel = m.t; return; }
        G.chain = null; G.sel = null; G.endTurn(); return; }
      if (G.chain) { AU.fx('miss'); return; } }
    if (ms.some(m => m.f[0] === r && m.f[1] === c)) { G.sel = [r, c]; AU.fx('ok'); } else { G.sel = null; AU.fx('miss'); if (ms.some(m => m.cap)) FX.float('Schlagen ist Pflicht!', W / 2, 140, C.pink, 34); }
  },
  endTurn() { const G = DM; G.turn = -G.turn; if (!G.full(G.b, G.turn).length) { G.result = -G.turn; G.endT = 0.001; AU.fx(G.result === 1 ? 'level' : 'over'); return; } if (G.turn === -1) G.think = 0.6; },
  cpu() { const G = DM, ms = G.full(G.b, -1); let best = -1e9, bm = ms[0]; for (const m of ms) { const v = G.mm(m.b, G.depth - 1, -1e9, 1e9, 1) + Math.random() * 0.05; if (v > best) { best = v; bm = m; } } G.b = bm.b; G.last = bm.path[bm.path.length - 1]; for (const p of bm.path) if (p.cap) { const [x, y] = G.px(p.cap[0], p.cap[1]); FX.burst(x, y, C.pink, 20, 260); } AU.fx(bm.path.some(p => p.cap) ? 'eatghost' : 'flip'); G.endTurn(); },
  px(r, c) { const G = DM, ox = (W - 8 * G.CS) / 2, oy = 70; return [ox + c * G.CS + G.CS / 2, oy + r * G.CS + G.CS / 2]; },
  update(dt) {
    const G = DM; if (G.paused) return;
    if (G.think > 0) { G.think -= dt; if (G.think <= 0) G.cpu(); }
    if (G.endT) { G.endT += dt; if (G.endT > 2.4) { if (G.result === 1) { let n = 0; G.b.forEach(r => r.forEach(v => { if (v > 0) n++; })); G.wins++; G.score += 1000 + n * 100; G.depth = Math.min(6, G.depth + 1); FX.float('GEWONNEN! Der Computer wird stärker.', W / 2, 500, C.gold, 48); G.newGame(); } else APP.go(OVER, { game: 'dame', id: 'dame', score: G.score, info: G.wins + ' Siege gegen den Computer' }); } }
  },
  draw() {
    const G = DM, cs = G.CS, ox = (W - 8 * cs) / 2, oy = 70, ms = G.turn === 1 && !G.endT ? G.legal() : [];
    drawSynth(0.1); X.fillStyle = 'rgba(5,6,15,.6)'; X.fillRect(0, 0, W, H);
    rr(X, ox - 16, oy - 16, 8 * cs + 32, 8 * cs + 32, 20); X.fillStyle = '#1e1b4b'; X.fill(); X.strokeStyle = C.violet; X.lineWidth = 4; X.shadowColor = C.violet; X.shadowBlur = 20; X.stroke(); X.shadowBlur = 0;
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { X.fillStyle = (r + c) % 2 ? '#2a1d5c' : '#d8d2f5'; X.fillRect(ox + c * cs, oy + r * cs, cs, cs); }
    if (G.last) for (const p of [G.last.f, G.last.t]) { X.fillStyle = 'rgba(250,204,21,.18)'; X.fillRect(ox + p[1] * cs, oy + p[0] * cs, cs, cs); }
    if (G.sel) for (const m of ms) if (m.f[0] === G.sel[0] && m.f[1] === G.sel[1]) { const [x, y] = G.px(m.t[0], m.t[1]); glow(C.lime, x, y, 40, 0.8); }
    const movable = new Set(ms.map(m => m.f[0] + ',' + m.f[1]));
    for (let r = 0; r < 8; r++) for (let c = 0; c < 8; c++) { const v = G.b[r][c]; if (!v) continue; const [x, y] = G.px(r, c), col = v > 0 ? C.cyan : C.pink, sel = G.sel && G.sel[0] === r && G.sel[1] === c;
      if (sel || movable.has(r + ',' + c)) { X.globalCompositeOperation = 'lighter'; glow(col, x, y, 66, sel ? 0.7 : 0.3); X.globalCompositeOperation = 'source-over'; }
      X.fillStyle = 'rgba(0,0,0,.4)'; X.beginPath(); X.arc(x + 3, y + 5, 42, 0, 7); X.fill(); const g = X.createRadialGradient(x - 12, y - 12, 4, x, y, 42); g.addColorStop(0, '#fff'); g.addColorStop(0.35, col); g.addColorStop(1, mixHex(col, '#0b0520', 0.5)); X.fillStyle = g; X.beginPath(); X.arc(x, y, 42, 0, 7); X.fill(); X.strokeStyle = 'rgba(255,255,255,.5)'; X.lineWidth = 3; X.beginPath(); X.arc(x, y, 30, 0, 7); X.stroke();
      if (Math.abs(v) === 2) txt('♛', x, y + 16, { s: 46, w: 900, a: 'center', c: '#fff' }); }
    const [cx, cy] = G.px(G.cr, G.cc); X.strokeStyle = G.sel ? C.lime : C.gold; X.lineWidth = 6; rr(X, cx - cs / 2 + 4, cy - cs / 2 + 4, cs - 8, cs - 8, 12); X.stroke();
    FX.draw();
    txt('DAME', 80, 130, { s: 56, w: 900, c: '#fff', glow: C.cyan }); statBlock(80, 220, 'PUNKTE', fmt(G.score), C.gold); statBlock(80, 340, 'SIEGE', String(G.wins), C.cyan, 40); statBlock(80, 450, 'STÄRKE', '★'.repeat(G.depth - 2), C.pink, 36);
    txt(G.endT ? (G.result === 1 ? 'Du gewinnst!' : 'Der Computer gewinnt') : G.turn === 1 ? 'Du bist dran (Cyan)' : 'Computer denkt …', 1480, 220, { s: 28, w: 800, c: G.turn === 1 ? C.cyan : C.pink });
    txt('OK: Stein wählen,', 1480, 860, { s: 24, w: 600, c: '#e9d5ff' }); txt('dann Zielfeld + OK', 1480, 894, { s: 24, w: 600, c: '#e9d5ff' }); txt('Schlagen ist Pflicht,', 1480, 940, { s: 22, w: 500, c: C.mute }); txt('auch rückwärts', 1480, 970, { s: 22, w: 500, c: C.mute });
    pauseDraw(G); drawScan();
  },
};
