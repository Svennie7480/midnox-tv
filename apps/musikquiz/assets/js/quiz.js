// midnox Musik-Quiz – Musikquiz mit Hörproben von Deezer, erweiterbar um weitere Musikrichtungen (genres/)
'use strict';
LB.day = id => 'c-mq' + id.replace(/[^a-z]/g, '');

const MODES = [
  { id: 'mix', n: 'Mix', d: 'Hörproben, Alben und Wissensfragen gemischt', w: { artist: 0.4, title: 0.2, album: 0.15, trivia: 0.25 } },
  { id: 'hoer', n: 'Hör-Quiz', d: 'Nur Musik: Wer ist das? Wie heißt der Song?', w: { artist: 0.65, title: 0.35 } },
  { id: 'wissen', n: 'Wissen', d: 'Fragen zu Künstlern, Alben und Musikgeschichte', w: { trivia: 0.75, album: 0.25 } },
];
const OPT = { genre: META.get('mq_genre', 0), mode: META.get('mq_mode', 0), topic: META.get('mq_topic', 0), players: META.get('mq_players', 1), count: META.get('mq_count', 15) };
if (!GENRES[OPT.genre]) OPT.genre = 0;
let GEN, ARTISTS, TRIVIA, TOPICS, ALBUM_OWNERS;
function useGenre(i) {
  OPT.genre = i; GEN = GENRES[i]; ARTISTS = GEN.artists; TRIVIA = GEN.trivia; TOPICS = GEN.topics;
  if (!TOPICS[OPT.topic]) OPT.topic = 0;
  // Alben, die bei mehreren Künstlern vorkommen (Kollabo-Alben), nicht abfragen
  ALBUM_OWNERS = {};
  for (const a of ARTISTS) for (const al of a.al) { const k = al[0].toLowerCase().replace(/[^a-z0-9]/g, ''); (ALBUM_OWNERS[k] = ALBUM_OWNERS[k] || new Set()).add(a.id); }
}
useGenre(OPT.genre);
const TIME = 20, LB_COUNT = 15;
const lbId = () => GEN.id.slice(0, 4) + MODES[OPT.mode].id + TOPICS[OPT.topic].id;
const pick = a => a[Math.floor(Math.random() * a.length)];
const shuffle = a => { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------------------------------------------------------------- Deezer (JSONP, ohne Anmeldung)
const DZ = {
  n: 0, cache: {},
  call(path) {
    return new Promise((res, rej) => {
      const cb = '__dz' + (++DZ.n), s = document.createElement('script');
      const done = () => { clearTimeout(to); try { delete window[cb]; } catch (e) { window[cb] = undefined; } s.remove(); };
      const to = setTimeout(() => { done(); rej(new Error('timeout')); }, 9000);
      window[cb] = d => { done(); if (d && d.error) rej(new Error(d.error.message || 'deezer')); else res(d); };
      s.onerror = () => { done(); rej(new Error('net')); };
      s.src = 'https://api.deezer.com/' + path + (path.includes('?') ? '&' : '?') + 'output=jsonp&callback=' + cb;
      document.head.appendChild(s);
    });
  },
  async top(a) {
    const c = DZ.cache[a.id]; if (c && Date.now() - c.t < 600000) return c.d;
    const r = await DZ.call('artist/' + a.id + '/top?limit=50');
    let d = (r.data || []).filter(t => t.readable !== false && t.preview && t.artist && t.artist.id === a.id);
    // Bei manchen (v. a. älteren) Künstlern liefert Deezer kaum Top-Titel – dann über die Suche ergänzen
    if (d.length < 8) {
      const s = await DZ.call('search?q=' + encodeURIComponent(a.n) + '&limit=50').catch(() => ({}));
      const have = new Set(d.map(t => t.id));
      d = d.concat((s.data || []).filter(t => !have.has(t.id) && t.readable !== false && t.preview && t.artist && t.artist.id === a.id));
    }
    DZ.cache[a.id] = { t: Date.now(), d }; return d;
  },
};
const cleanTitle = t => t.replace(/\s*[\(\[](feat|ft|with|prod|mit)\.?\s[^\)\]]*[\)\]]/ig, '').replace(/\s+-\s+(remix|remastered|live).*$/i, '').trim();
const titleKey = t => cleanTitle(t).toLowerCase().replace(/[^a-z0-9äöüß]/g, '');

// Bilder (Cover, Künstlerfotos) laden und merken
const IMG = {};
function img(url) { if (!url) return null; let i = IMG[url]; if (!i) { i = IMG[url] = new Image(); i.crossOrigin = 'anonymous'; i.src = url; } return i.complete && i.naturalWidth ? i : null; }

// zuletzt gestellte Fragen nicht so schnell wiederholen
const SEEN = { list: META.get('mq_seen', []), has(k) { return SEEN.list.includes(k); }, add(k) { SEEN.list.push(k); if (SEEN.list.length > 500) SEEN.list.splice(0, SEEN.list.length - 500); META.set('mq_seen', SEEN.list); } };

function pool() {
  const t = TOPICS[OPT.topic].tags;
  const p = t ? ARTISTS.filter(a => a.t.some(x => t.includes(x))) : ARTISTS.slice();
  return p.length >= 4 ? p : ARTISTS.slice();
}
function weightedArtist(p) { const tot = p.reduce((s, a) => s + Math.sqrt(a.fans + 1000), 0); let r = Math.random() * tot; for (const a of p) { r -= Math.sqrt(a.fans + 1000); if (r <= 0) return a; } return p[0]; }
function otherArtists(p, not, n) {
  const ex = new Set(not), ref = ARTISTS.find(a => a.id === not[0]), share = a => ref ? a.t.filter(x => ref.t.includes(x)).length : 0;
  // ähnliche Künstler (gleiche Themen) bevorzugen, damit die Antworten nicht zu leicht sind
  let cand = shuffle(p.filter(a => !ex.has(a.id)));
  const near = cand.filter(a => share(a) > 0); if (near.length >= n) cand = near.concat(cand.filter(a => !share(a)));
  const out = cand.slice(0, n);
  if (out.length < n) out.push(...shuffle(ARTISTS.filter(a => !ex.has(a.id) && !out.includes(a))).slice(0, n - out.length));
  return out;
}

// ---------------------------------------------------------------- Fragen bauen
async function qArtist(p) {
  for (let tries = 0; tries < 6; tries++) {
    const a = weightedArtist(p), top = await DZ.top(a);
    const tr = shuffle(top.slice(0, 30)).find(t => !SEEN.has('k' + t.id)) || pick(top);
    if (!tr) continue;
    const contrib = new Set((tr.contributors || []).map(c => c.id).concat([a.id]));
    const opts = otherArtists(p, contrib, 3).map(o => o.n);
    if (opts.length < 3) continue;
    const answers = shuffle([a.n, ...opts]);
    return { type: 'artist', key: 'k' + tr.id, q: GEN.who || 'Wer ist das?', sub: 'Hör genau hin …', opts: answers, ok: answers.indexOf(a.n), audio: tr.preview,
      reveal: { pic: tr.album && tr.album.cover_medium, l1: cleanTitle(tr.title), l2: a.n + (tr.album ? ' · ' + tr.album.title : '') } };
  }
  throw new Error('keine Hörprobe');
}
async function qTitle(p) {
  for (let tries = 0; tries < 6; tries++) {
    const a = weightedArtist(p), top = await DZ.top(a);
    const uniq = []; const seenT = new Set();
    for (const t of top) { const k = titleKey(t.title); if (!k || seenT.has(k) || /remix|instrumental|acoustic|unplugged|live|version|edit\b|skit|intro|outro/i.test(t.title)) continue; seenT.add(k); uniq.push(t); }
    if (uniq.length < 4) continue;
    const tr = shuffle(uniq.slice(0, 30)).find(t => !SEEN.has('k' + t.id)) || pick(uniq);
    const wrong = shuffle(uniq.filter(t => t !== tr)).slice(0, 3).map(t => cleanTitle(t.title));
    const answers = shuffle([cleanTitle(tr.title), ...wrong]);
    return { type: 'title', key: 'k' + tr.id, q: 'Wie heißt dieser Song von ' + a.n + '?', sub: 'Erkennst du den Track?', pic: a.pic, opts: answers, ok: answers.indexOf(cleanTitle(tr.title)), audio: tr.preview,
      reveal: { pic: tr.album && tr.album.cover_medium, l1: cleanTitle(tr.title), l2: a.n + (tr.album ? ' · ' + tr.album.title : '') } };
  }
  throw new Error('keine Titel');
}
function qAlbum(p) {
  const cands = [];
  for (const a of p) for (const al of a.al) { const k = al[0].toLowerCase().replace(/[^a-z0-9]/g, ''); if (ALBUM_OWNERS[k].size === 1 && !/sampler|snippet|tape|ep\b|instrumental|live|best of|remix|greatest|hits\b|collection|singles|megamix|essential|platinum|anthology/i.test(al[0])) cands.push([a, al]); }
  if (!cands.length) return null;
  let c = shuffle(cands).find(([a, al]) => !SEEN.has('a' + a.id + al[0])) || pick(cands);
  const [a, al] = c, opts = otherArtists(p, [a.id], 3).map(o => o.n), answers = shuffle([a.n, ...opts]);
  return { type: 'album', key: 'a' + a.id + al[0], q: 'Von wem ist das Album „' + al[0] + '“?', sub: 'Erschienen ' + al[1], pic: al[2], opts: answers, ok: answers.indexOf(a.n),
    reveal: { pic: a.pic, l1: a.n, l2: '„' + al[0] + '“ (' + al[1] + ')' } };
}
// Schlüssel aus dem Fragetext: gilt über alle Musikrichtungen (auch „Gemischt“) hinweg
const tKey = q => { let h = 5381; for (const ch of q[0]) h = (h * 33 + ch.charCodeAt(0)) | 0; return 't' + (h >>> 0).toString(36); };
function qTrivia() {
  const t = TOPICS[OPT.topic].tags;
  let list = TRIVIA.map((q, i) => [q, i]).filter(([q]) => !t || q[5].split(' ').some(x => t.includes(x)));
  if (list.length < 12) list = TRIVIA.map((q, i) => [q, i]);
  const fresh = list.filter(([q]) => !SEEN.has(tKey(q)));
  const [q] = pick(fresh.length ? fresh : list), answers = shuffle([q[1], q[2], q[3], q[4]]);
  return { type: 'trivia', key: tKey(q), q: q[0], sub: '', opts: answers, ok: answers.indexOf(q[1]), reveal: { l1: q[1], l2: q[6] } };
}
async function makeQuestion(used) {
  const w = MODES[OPT.mode].w, p = pool();
  let r = Math.random(), type = 'trivia';
  for (const k in w) { r -= w[k]; if (r <= 0) { type = k; break; } }
  try {
    let q = null;
    if (type === 'artist') q = await qArtist(p);
    else if (type === 'title') q = await qTitle(p);
    else if (type === 'album') q = qAlbum(p);
    if (!q || used.has(q.key)) q = type === 'trivia' || MODES[OPT.mode].id === 'hoer' ? (MODES[OPT.mode].id === 'hoer' ? await qArtist(p) : qTrivia()) : qTrivia();
    if (q.audio) await preload(q);
    return q;
  } catch (e) {
    if (MODES[OPT.mode].id === 'hoer') { GAME.netErr = true; }
    const q = qTrivia(); q.fallback = true; return q;
  }
}
function preload(q) {
  return new Promise(res => {
    const a = new Audio(); a.preload = 'auto'; a.src = q.audio; q.el = a;
    const done = () => { clearTimeout(t); res(); };
    const t = setTimeout(done, 5000); a.addEventListener('canplaythrough', done, { once: true }); a.addEventListener('error', () => { q.audioErr = true; done(); }, { once: true });
    a.load();
  });
}

// ---------------------------------------------------------------- Zeichnen-Helfer
function wrap(s, maxW, size, weight) {
  X.font = FONT(weight || 800, size); const words = String(s).split(' '), lines = []; let cur = '';
  for (const w of words) { const t = cur ? cur + ' ' + w : w; if (X.measureText(t).width > maxW && cur) { lines.push(cur); cur = w; } else cur = t; }
  if (cur) lines.push(cur); return lines;
}
function fitText(s, maxW, size, weight) { X.font = FONT(weight || 800, size); while (size > 18 && X.measureText(s).width > maxW) { size -= 2; X.font = FONT(weight || 800, size); } return size; }
function drawImg(url, x, y, w, h, r) {
  const i = img(url); rr(X, x, y, w, h, r); X.save(); X.clip();
  if (i) X.drawImage(i, x, y, w, h); else { X.fillStyle = '#1b1240'; X.fillRect(x, y, w, h); txt('♪', x + w / 2, y + h / 2 + 30, { s: 80, a: 'center', c: 'rgba(255,255,255,.25)' }); }
  X.restore();
}
function bg() {
  drawBackdrop('#3b0a3a');
  // Lichtkegel und Equalizer im Hintergrund
  const t = APP.t;
  for (let i = 0; i < 3; i++) { const x = W * (0.2 + i * 0.3) + Math.sin(t * 0.4 + i) * 120; glow(i === 1 ? C.pink : C.violet, x, -60, 520, 0.18); }
  X.globalAlpha = 0.16; const n = 48, bw = W / n;
  for (let i = 0; i < n; i++) { const h = 30 + (Math.sin(t * 3 + i * 0.7) * 0.5 + 0.5) * (GAME.playing ? 160 : 50) * (0.6 + 0.4 * Math.sin(i * 1.3)); X.fillStyle = i % 2 ? C.pink : C.violet; X.fillRect(i * bw + 3, H - h, bw - 6, h); }
  X.globalAlpha = 1;
}
function logo(x, y, s) {
  txt('midnox', x - 10 * s, y, { s: 110 * s, w: 900, a: 'right', c: '#fff', glow: C.violet });
  X.font = 'italic ' + FONT(900, 110 * s); X.textAlign = 'left'; const g = X.createLinearGradient(x, 0, x + 640 * s, 0); g.addColorStop(0, '#a78bfa'); g.addColorStop(1, C.pink); X.fillStyle = g; X.fillText('Musik-Quiz', x + 10 * s, y);
}
function vinyl(x, y, r, spin, label) {
  X.save(); X.translate(x, y); X.rotate(spin);
  X.fillStyle = '#0b0b12'; X.beginPath(); X.arc(0, 0, r, 0, 7); X.fill();
  X.strokeStyle = 'rgba(255,255,255,.06)'; X.lineWidth = 2; for (let k = r * 0.42; k < r; k += 9) { X.beginPath(); X.arc(0, 0, k, 0, 7); X.stroke(); }
  X.strokeStyle = 'rgba(255,255,255,.18)'; X.lineWidth = 6; X.beginPath(); X.arc(0, 0, r * 0.8, -0.6, -0.2); X.stroke();
  const g = X.createLinearGradient(-r * 0.36, 0, r * 0.36, 0); g.addColorStop(0, C.violet); g.addColorStop(1, C.pink); X.fillStyle = g; X.beginPath(); X.arc(0, 0, r * 0.36, 0, 7); X.fill();
  X.fillStyle = '#05060f'; X.beginPath(); X.arc(0, 0, 8, 0, 7); X.fill();
  X.restore(); if (label) txt(label, x, y + 26, { s: 72, w: 900, a: 'center', c: '#fff' });
}

// ---------------------------------------------------------------- Titelbild
const TITLE = {
  sel: 0,
  items() {
    return [
      ['▶  Spiel starten', () => APP.go(GAME)],
      ['Musik:  ' + GEN.n, null, d => { OPT.topic = 0; useGenre((OPT.genre + d + GENRES.length) % GENRES.length); META.set('mq_genre', OPT.genre); META.set('mq_topic', OPT.topic); AU.play(GEN.music); }],
      ['Modus:  ' + MODES[OPT.mode].n, null, d => { OPT.mode = (OPT.mode + d + MODES.length) % MODES.length; META.set('mq_mode', OPT.mode); }],
      ['Thema:  ' + TOPICS[OPT.topic].n, null, d => { OPT.topic = (OPT.topic + d + TOPICS.length) % TOPICS.length; META.set('mq_topic', OPT.topic); }],
      ['Spieler:  ' + OPT.players, null, d => { OPT.players = clamp(OPT.players + d, 1, 4); META.set('mq_players', OPT.players); }],
      ['Fragen:  ' + OPT.count, null, d => { OPT.count = clamp(OPT.count + d * 5, 10, 30); META.set('mq_count', OPT.count); }],
      ['🏆  Bestenliste', () => APP.go(BOARD)],
      ['Ton: ' + (AU.on ? 'an' : 'aus') + '   ·   Musik: ' + (AU.musicOn ? 'an' : 'aus'), () => { if (AU.on && AU.musicOn) AU.setMusic(false); else if (AU.on) AU.setSfx(false); else { AU.setSfx(true); AU.setMusic(true); } }],
      ['Beenden', () => { try { Android.exit(); } catch (e) {} }],
    ];
  },
  enter() { AU.play(GEN.music); GAME.playing = false; },
  key(k) {
    const it = TITLE.items();
    if (k === 'up') { TITLE.sel = (TITLE.sel + it.length - 1) % it.length; AU.fx('move'); }
    else if (k === 'down') { TITLE.sel = (TITLE.sel + 1) % it.length; AU.fx('move'); }
    else if ((k === 'left' || k === 'right') && it[TITLE.sel][2]) { it[TITLE.sel][2](k === 'left' ? -1 : 1); AU.fx('tick'); }
    else if (k === 'ok') { const x = it[TITLE.sel]; if (x[1]) { AU.fx('ok'); x[1](); } else if (x[2]) { x[2](1); AU.fx('tick'); } }
    else if (k === 'back') { try { Android.exit(); } catch (e) {} }
  },
  update() {},
  draw() {
    bg();
    logo(560, 240, 0.72);
    txt(GEN.n + ': ' + GEN.d, 540, 310, { s: 34, w: 700, a: 'center', c: '#e9d5ff' });
    vinyl(560, 660, 230, APP.t * 1.6);
    txt(ARTISTS.length + ' Künstler · ' + TRIVIA.length + ' Wissensfragen · Hörproben von Deezer', 560, 960, { s: 24, w: 600, a: 'center', c: C.mute });
    const it = TITLE.items(), x0 = 1090, w = 700, y0 = 170, RH = 76;
    rr(X, x0 - 30, y0 - 40, w + 60, it.length * RH + 130, 30); X.fillStyle = 'rgba(14,10,36,.86)'; X.fill(); X.strokeStyle = 'rgba(168,85,247,.5)'; X.lineWidth = 2; X.stroke();
    it.forEach((x, i) => { const y = y0 + i * RH, on = i === TITLE.sel;
      if (on) { rr(X, x0, y, w, 64, 20); const g = X.createLinearGradient(x0, 0, x0 + w, 0); g.addColorStop(0, '#7c3aed'); g.addColorStop(1, '#db2777'); X.fillStyle = g; X.fill(); }
      txt(x[0], x0 + 30, y + 44, { s: 30, w: on ? 900 : 700, c: on ? '#fff' : '#d8d4f5' });
      if (x[2]) txt('◀ ▶', x0 + w - 24, y + 43, { s: 24, w: 700, a: 'right', c: on ? '#fff' : C.mute }); });
    const sel = it[TITLE.sel][0];
    txt(sel.startsWith('Musik') ? (GENRES.length > 1 ? 'Wähle die Musikrichtung' : 'Weitere Musikrichtungen folgen mit den nächsten Updates') : sel.startsWith('Modus') ? MODES[OPT.mode].d : sel.startsWith('Thema') ? 'Fragen und Künstler rund um: ' + TOPICS[OPT.topic].n : sel.startsWith('Spieler') ? (OPT.players > 1 ? 'Ihr wechselt euch ab – jeder hat einen 50:50-Joker' : 'Allein spielen – mit Online-Bestenliste') : sel.startsWith('Fragen') ? (OPT.count === LB_COUNT ? 'Bestenliste zählt bei 15 Fragen' : 'Bestenliste nur bei 15 Fragen') : 'OK = auswählen · ◀ ▶ = ändern',
      x0 + w / 2, y0 + it.length * RH + 50, { s: 24, w: 600, a: 'center', c: C.mute });
    drawScan();
  },
};

// ---------------------------------------------------------------- Spiel
const GAME = {
  enter() {
    const G = GAME; AU.play(null);
    G.players = Array.from({ length: OPT.players }, (_, i) => ({ n: OPT.players > 1 ? 'Spieler ' + (i + 1) : 'Du', score: 0, streak: 0, right: 0, asked: 0, joker: true }));
    G.qn = 0; G.cur = 0; G.used = new Set(); G.next = null; G.tok = {}; G.q = null; G.state = 'load'; G.t = 0; G.sel = 0; G.paused = false; G.netErr = false; G.playing = false;
    G.fetchNext();
  },
  leave() { GAME.stopAudio(); GAME.playing = false; },
  fetchNext() { const G = GAME, tok = G.tok; G.nextP = makeQuestion(G.used).then(q => { if (G.tok === tok) G.next = q; }); },
  stopAudio() { const q = GAME.q; if (q && q.el) { try { q.el.pause(); } catch (e) {} } },
  start() {
    const G = GAME; G.q = G.next; G.next = null; G.used.add(G.q.key); SEEN.add(G.q.key);
    G.qn++; G.sel = 0; G.t = TIME; G.chosen = -1; G.hidden = []; G.state = OPT.players > 1 ? 'turn' : 'ask'; G.turnT = 1.3;
    if (G.state === 'ask') G.begin();
    if (G.qn < OPT.count) G.fetchNext();
  },
  begin() {
    const G = GAME, q = G.q; G.state = 'ask'; G.t = TIME; AU.fx('start');
    if (q.el && !q.audioErr) { try { q.el.currentTime = 0; q.el.volume = 1; const p = q.el.play(); if (p && p.catch) p.catch(() => {}); } catch (e) {} G.playing = true; } else G.playing = false;
  },
  answer(i) {
    const G = GAME, q = G.q, pl = G.players[G.cur]; pl.asked++; G.chosen = i; G.state = 'reveal'; G.revealT = 0;
    const ok = i === q.ok;
    if (ok) {
      pl.streak++; pl.right++;
      let pts = 100 + Math.round(100 * G.t / TIME) + (pl.streak >= 3 ? Math.min(100, 25 * (pl.streak - 2)) : 0);
      if (G.hidden.length) pts = Math.round(pts / 2);
      pl.score += pts; G.gain = pts; AU.fx('right'); { const bx = 140 + (i % 2) * 850 + 410, by = 600 + Math.floor(i / 2) * 160 + 65; FX.burst(bx, by, C.gold, 40, 500); FX.float('+' + pts, bx, by - 20, C.gold, 56); }
    } else { pl.streak = 0; G.gain = 0; AU.fx('wrong'); FX.shake = 14; }
    if (q.el && G.playing) { try { q.el.volume = 0.7; } catch (e) {} }
  },
  advance() {
    const G = GAME; G.stopAudio(); G.playing = false;
    if (G.qn >= OPT.count) { APP.go(RESULT, G.players); return; }
    G.cur = (G.cur + 1) % G.players.length;
    G.state = 'load';
  },
  key(k) {
    const G = GAME;
    if (G.paused) {
      if (k === 'up' || k === 'down') { G.pSel = 1 - G.pSel; AU.fx('move'); }
      else if (k === 'ok') { if (G.pSel === 0) { G.paused = false; if (G.q && G.q.el && G.state === 'ask') G.q.el.play().catch(() => {}); } else APP.go(TITLE); AU.fx('ok'); }
      else if (k === 'back') { G.paused = false; if (G.q && G.q.el && G.state === 'ask') G.q.el.play().catch(() => {}); }
      return;
    }
    if (k === 'back') { G.paused = true; G.pSel = 0; if (G.q && G.q.el) { try { G.q.el.pause(); } catch (e) {} } AU.fx('back'); return; }
    if (G.state === 'turn' && k === 'ok') { G.begin(); return; }
    if (G.state === 'reveal' && k === 'ok' && G.revealT > 0.6) { G.advance(); return; }
    if (G.state !== 'ask') return;
    const mv = { left: [-1, 0], right: [1, 0], up: [0, -1], down: [0, 1] }[k];
    if (mv) {
      let c = G.sel % 2, r = Math.floor(G.sel / 2); c = clamp(c + mv[0], 0, 1); r = clamp(r + mv[1], 0, 1);
      const n = r * 2 + c; if (!G.hidden.includes(n)) { G.sel = n; AU.fx('move'); }
    } else if (k === 'ok') G.answer(G.sel);
    else if (k === 'menu' || k === 'playpause') {
      const pl = G.players[G.cur]; if (!pl.joker || G.hidden.length) { AU.fx('miss'); return; }
      pl.joker = false; G.hidden = shuffle([0, 1, 2, 3].filter(i => i !== G.q.ok)).slice(0, 2); if (G.hidden.includes(G.sel)) G.sel = G.q.ok; AU.fx('item');
    }
  },
  update(dt) {
    const G = GAME; if (G.paused) return;
    if (G.state === 'load') { if (G.next) G.start(); return; }
    if (G.state === 'turn') { G.turnT -= dt; if (G.turnT <= 0) G.begin(); return; }
    if (G.state === 'ask') {
      const before = Math.ceil(G.t); G.t = Math.max(0, G.t - dt);
      if (Math.ceil(G.t) !== before && G.t < 5) AU.fx('tick5');
      if (G.t <= 0) G.answer(-1);
    } else if (G.state === 'reveal') { G.revealT += dt; if (G.revealT > 6) G.advance(); }
  },
  draw() {
    const G = GAME; bg();
    // Kopfzeile
    txt('midnox', 40, 72, { s: 44, w: 900, c: '#fff', glow: C.violet }); X.font = 'italic ' + FONT(900, 44); X.textAlign = 'left'; X.fillStyle = C.pink; X.fillText('Musik-Quiz', 205, 72);
    txt('Frage ' + Math.max(1, G.qn) + ' / ' + OPT.count + '   ·   ' + GEN.n + ' · ' + MODES[OPT.mode].n + ' · ' + TOPICS[OPT.topic].n, W / 2, 70, { s: 28, w: 700, a: 'center', c: '#e9d5ff' });
    G.players.forEach((p, i) => { const x = W - 40 - (G.players.length - 1 - i) * 250, on = i === G.cur;
      rr(X, x - 230, 24, 230, 70, 18); X.fillStyle = on ? 'rgba(219,39,119,.35)' : 'rgba(14,10,36,.7)'; X.fill(); if (on) { X.strokeStyle = C.pink; X.lineWidth = 2; X.stroke(); }
      txt(p.n + (p.joker ? '' : ''), x - 215, 52, { s: 20, w: 700, c: '#e9d5ff' }); txt(fmt(p.score), x - 215, 84, { s: 30, w: 900, c: C.gold });
      if (p.streak >= 3) txt('🔥' + p.streak, x - 16, 84, { s: 24, w: 900, a: 'right', c: C.orange });
      txt(p.joker ? '50:50' : '', x - 16, 52, { s: 18, w: 800, a: 'right', c: C.cyan }); });
    if (G.state === 'load' || !G.q) { vinyl(W / 2, 520, 180, APP.t * 4); txt('Lade Frage …', W / 2, 800, { s: 36, w: 700, a: 'center', c: C.mute }); drawScan(); return; }
    const q = G.q;
    if (G.state === 'turn') { txt(G.players[G.cur].n + ' ist dran!', W / 2, 520, { s: 96, w: 900, a: 'center', c: '#fff', glow: C.pink }); txt('OK drücken zum Starten', W / 2, 620, { s: 32, w: 600, a: 'center', c: C.mute }); drawScan(); return; }
    // Bild bzw. Schallplatte links
    const rev = G.state === 'reveal';
    if (q.audio) {
      if (rev && q.reveal.pic) drawImg(q.reveal.pic, 140, 170, 360, 360, 24);
      else { vinyl(320, 350, 180, G.playing ? APP.t * 3.4 : 0, '?'); if (q.audioErr) txt('Hörprobe nicht verfügbar', 320, 580, { s: 22, w: 700, a: 'center', c: C.pink }); }
      if (q.type === 'title' && !rev && q.pic) { drawImg(q.pic, 400, 420, 120, 120, 60); }
    } else if (q.pic) drawImg(rev && q.reveal.pic ? q.reveal.pic : q.pic, 140, 170, 360, 360, 24);
    else { rr(X, 140, 170, 360, 360, 24); X.fillStyle = 'rgba(14,10,36,.75)'; X.fill(); txt('?', 320, 410, { s: 220, w: 900, a: 'center', c: C.violet, glow: C.pink }); }
    // Frage
    const qx = 580, qw = 1200, lines = wrap(q.q, qw, 50, 900);
    lines.slice(0, 3).forEach((l, i) => txt(l, qx, 230 + i * 62, { s: 50, w: 900, c: '#fff' }));
    if (q.sub && !rev) txt(q.sub, qx, 230 + Math.min(3, lines.length) * 62 + 10, { s: 28, w: 600, c: C.mute });
    // Zeitbalken
    const tw = 1200, ty = 470; rr(X, qx, ty, tw, 18, 9); X.fillStyle = 'rgba(255,255,255,.1)'; X.fill();
    const f = G.t / TIME; rr(X, qx, ty, Math.max(18, tw * f), 18, 9); X.fillStyle = f < 0.25 ? '#f43f5e' : f < 0.5 ? C.orange : C.cyan; X.fill();
    txt(Math.ceil(G.t) + ' s', qx + tw, ty - 12, { s: 26, w: 900, a: 'right', c: '#fff' });
    // Antworten
    const bw = 820, bh = 130, gx = 140, gy = 600, gap = 30;
    q.opts.forEach((o, i) => {
      const x = gx + (i % 2) * (bw + gap), y = gy + Math.floor(i / 2) * (bh + gap), on = i === G.sel && G.state === 'ask', hid = G.hidden.includes(i);
      let fill = 'rgba(14,10,36,.85)', stroke = 'rgba(168,85,247,.5)';
      if (rev) { if (i === q.ok) { fill = 'rgba(22,163,74,.85)'; stroke = '#4ade80'; } else if (i === G.chosen) { fill = 'rgba(190,18,60,.85)'; stroke = '#fb7185'; } }
      else if (on) { fill = '#3b1d8f'; stroke = C.cyan; }
      X.globalAlpha = hid ? 0.18 : 1;
      rr(X, x, y, bw, bh, 26); X.fillStyle = fill; X.fill(); X.lineWidth = on ? 5 : 2; X.strokeStyle = stroke; if (on) { X.shadowColor = C.cyan; X.shadowBlur = 22; } X.stroke(); X.shadowBlur = 0;
      txt('ABCD'[i], x + 52, y + bh / 2 + 14, { s: 40, w: 900, a: 'center', c: on || rev && (i === q.ok || i === G.chosen) ? '#fff' : C.pink });
      const s = fitText(o, bw - 130, 40, 800); txt(o, x + 100, y + bh / 2 + s * 0.36, { s, w: 800, c: '#fff' });
      X.globalAlpha = 1;
    });
    // Auflösung
    if (rev) {
      const ok = G.chosen === q.ok;
      rr(X, qx - 30, 140, 1250, 320, 24); X.fillStyle = '#0b0820'; X.fill(); X.strokeStyle = ok ? '#4ade80' : '#fb7185'; X.lineWidth = 3; X.stroke();
      txt(G.chosen < 0 ? '⏱ Zeit abgelaufen!' : ok ? '✔ Richtig!' + (G.gain ? '  +' + G.gain : '') : '✖ Leider falsch', qx + 40, 225, { s: 54, w: 900, c: ok ? '#4ade80' : '#fb7185' });
      txt(q.reveal.l1, qx + 40, 300, { s: fitText(q.reveal.l1, 1120, 44, 900), w: 900, c: '#fff' });
      wrap(q.reveal.l2 || '', 1120, 28, 600).slice(0, 3).forEach((l, i) => txt(l, qx + 40, 352 + i * 36, { s: 28, w: 600, c: '#d8d4f5' }));
      txt('OK = weiter', qx + 1160, 430, { s: 22, w: 600, a: 'right', c: C.mute });
    }
    if (!rev && G.state === 'ask') txt('◀ ▲ ▼ ▶ wählen · OK antworten · ≡ 50:50-Joker · Zurück: Pause', W / 2, H - 22, { s: 22, w: 600, a: 'center', c: 'rgba(216,212,245,.65)' });
    FX.draw();
    if (G.paused) drawMenuBox('PAUSE', ['▶ Weiter', '⌂ Spiel beenden'], G.pSel);
    drawScan();
  },
};

// ---------------------------------------------------------------- Ergebnis
const RESULT = {
  enter(players) {
    const R = RESULT; R.pl = players.slice().sort((a, b) => b.score - a.score); R.sel = 0; R.top = null; R.sent = false; R.rank = null;
    AU.play(GEN.music); AU.fx('level');
    R.lbOk = OPT.players === 1 && OPT.count === LB_COUNT && players[0].score > 0;
    if (R.lbOk) { const best = BEST.get(lbId()); R.record = players[0].score > best; BEST.set(lbId(), players[0].score); }
    if (window.MIDNOX_SCORE && OPT.players === 1 && OPT.count === LB_COUNT) window.MIDNOX_SCORE(lbId(), players[0].score, GEN.n + ' · ' + MODES[OPT.mode].n + ' · ' + TOPICS[OPT.topic].n);
    LB.top(lbId()).then(j => { R.top = j; });
  },
  items() { const it = [['↻ Nochmal', () => APP.go(GAME)], ['⌂ Menü', () => APP.go(TITLE)]]; if (RESULT.lbOk && !RESULT.sent) it.unshift(['🏆 In die Bestenliste eintragen', () => APP.go(NAME, RESULT.pl[0].score)]); return it; },
  key(k) {
    const it = RESULT.items();
    if (k === 'up' || k === 'left') { RESULT.sel = (RESULT.sel + it.length - 1) % it.length; AU.fx('move'); }
    else if (k === 'down' || k === 'right') { RESULT.sel = (RESULT.sel + 1) % it.length; AU.fx('move'); }
    else if (k === 'ok') { AU.fx('ok'); it[Math.min(RESULT.sel, it.length - 1)][1](); }
    else if (k === 'back') APP.go(TITLE);
  },
  update() {},
  draw() {
    const R = RESULT; bg();
    logo(W / 2, 150, 0.7);
    txt('Ergebnis', W / 2, 240, { s: 56, w: 900, a: 'center', c: '#fff' });
    R.pl.forEach((p, i) => { const y = 330 + i * 92;
      rr(X, 200, y - 58, 760, 80, 20); X.fillStyle = i === 0 ? 'rgba(250,204,21,.18)' : 'rgba(14,10,36,.8)'; X.fill();
      txt(['🥇', '🥈', '🥉', '4.'][i], 250, y, { s: 40, w: 900, a: 'center' }); txt(p.n, 300, y, { s: 36, w: 800 });
      txt(p.right + ' / ' + p.asked + ' richtig', 640, y, { s: 26, w: 600, c: C.mute }); txt(fmt(p.score), 930, y, { s: 40, w: 900, a: 'right', c: C.gold }); });
    if (R.record) txt('🏆 Neuer persönlicher Rekord!', 580, 330 + R.pl.length * 92 + 20, { s: 34, w: 900, a: 'center', c: C.gold, glow: C.pink });
    if (R.rank) txt('Platz ' + R.rank + ' in der Bestenliste', 580, 330 + R.pl.length * 92 + 70, { s: 30, w: 800, a: 'center', c: C.cyan });
    // Bestenliste rechts
    rr(X, 1040, 270, 680, 640, 24); X.fillStyle = 'rgba(14,10,36,.85)'; X.fill();
    txt('🏆 Bestenliste', 1080, 330, { s: 36, w: 900, c: '#fff' }); txt(GEN.n + ' · ' + MODES[OPT.mode].n + ' · ' + TOPICS[OPT.topic].n + ' · 15 Fragen', 1080, 370, { s: 22, w: 600, c: C.mute });
    const top = Array.isArray(R.top) ? R.top : (R.top && R.top.top) || [];
    if (!R.top) txt(OPT.count === LB_COUNT ? 'Lade …' : 'Bestenliste zählt nur bei 15 Fragen', 1080, 430, { s: 26, w: 600, c: C.mute });
    top.slice(0, 10).forEach((e, i) => { const y = 430 + i * 46; txt((i + 1) + '.', 1110, y, { s: 26, w: 800, a: 'right', c: C.mute }); txt(e.name, 1130, y, { s: 26, w: 700 }); txt(fmt(e.score), 1680, y, { s: 26, w: 900, a: 'right', c: C.gold }); });
    if (R.top && !top.length) txt('Noch keine Einträge – sei der Erste!', 1080, 430, { s: 26, w: 600, c: C.mute });
    const it = R.items(); it.forEach((x, i) => { const w = 500, x0 = W / 2 - (it.length * (w + 20)) / 2 + i * (w + 20), y = 960, on = i === Math.min(R.sel, it.length - 1);
      rr(X, x0, y, w, 76, 38); X.fillStyle = on ? '#db2777' : 'rgba(30,20,70,.9)'; X.fill(); txt(x[0], x0 + w / 2, y + 50, { s: 28, w: 800, a: 'center', c: '#fff' }); });
    FX.draw(); drawScan();
  },
};

// Namenseingabe für die Bestenliste
const NCH = ' ABCDEFGHIJKLMNOPQRSTUVWXYZÄÖÜ0123456789-';
const NAME = {
  enter(score) { NAME.score = score; const n = (META.get('mq_name', 'RAPFAN') + '          ').slice(0, 10); NAME.buf = n.split('').map(c => Math.max(0, NCH.indexOf(c))); NAME.pos = 0; },
  key(k) {
    const N = NAME;
    if (k === 'left') N.pos = Math.max(0, N.pos - 1); else if (k === 'right') N.pos = Math.min(10, N.pos + 1);
    else if (k === 'up' && N.pos < 10) N.buf[N.pos] = (N.buf[N.pos] + 1) % NCH.length; else if (k === 'down' && N.pos < 10) N.buf[N.pos] = (N.buf[N.pos] + NCH.length - 1) % NCH.length;
    else if (k === 'ok' && N.pos < 10) N.pos++;
    else if (k === 'ok' || k === 'playpause') N.finish();
    else if (k === 'back') { APP.go(RESULT_BACK); return; }
    AU.fx('tick');
  },
  finish() {
    const n = NAME.buf.map(i => NCH[i]).join('').trim() || 'MUSIKFAN'; META.set('mq_name', n); AU.fx('level');
    RESULT.sent = true; RESULT.sel = 0; const sc = NAME.score;
    LB.submit(lbId(), n, sc).then(j => { if (j) { RESULT.rank = j.rank; if (j.top) RESULT.top = j.top; } });
    APP.scene = RESULT;
  },
  update() {},
  draw() {
    bg(); logo(W / 2, 170, 0.6);
    txt('Dein Name für die Bestenliste', W / 2, 300, { s: 56, w: 900, a: 'center', c: '#fff', glow: C.pink });
    txt(fmt(NAME.score) + ' Punkte', W / 2, 370, { s: 40, w: 800, a: 'center', c: C.gold });
    const bw = 104, x0 = W / 2 - (bw * 10 + 9 * 14) / 2;
    NAME.buf.forEach((ci, i) => { const x = x0 + i * (bw + 14), on = i === NAME.pos; rr(X, x, 450, bw, 140, 18); X.fillStyle = on ? '#3b1d8f' : 'rgba(20,14,50,.9)'; X.fill(); X.lineWidth = on ? 4 : 2; X.strokeStyle = on ? C.cyan : 'rgba(168,85,247,.5)'; X.stroke();
      const ch = NCH[ci]; txt(ch === ' ' ? '·' : ch, x + bw / 2, 550, { s: 84, w: 900, a: 'center', c: ch === ' ' ? '#475569' : '#fff' });
      if (on) { txt('▲', x + bw / 2, 438, { s: 28, a: 'center', c: C.cyan }); txt('▼', x + bw / 2, 628, { s: 28, a: 'center', c: C.cyan }); } });
    const on = NAME.pos === 10; rr(X, W / 2 - 170, 690, 340, 84, 42); X.fillStyle = on ? '#db2777' : 'rgba(30,20,70,.9)'; X.fill(); txt('✔ EINTRAGEN', W / 2, 746, { s: 34, w: 900, a: 'center', c: '#fff' });
    txt('▲ ▼ Buchstabe · ◀ ▶ Stelle · OK weiter', W / 2, 850, { s: 28, w: 500, a: 'center', c: C.mute });
    drawScan();
  },
};
const RESULT_BACK = { enter() { APP.scene = RESULT; } };

// ---------------------------------------------------------------- Bestenliste ansehen
const BOARD = {
  enter() { BOARD.m = OPT.mode; BOARD.t = OPT.topic; BOARD.load(); },
  load() { BOARD.data = null; const id = GEN.id.slice(0, 4) + MODES[BOARD.m].id + TOPICS[BOARD.t].id; LB.top(id).then(j => { BOARD.data = j || []; }); },
  key(k) {
    if (k === 'left' || k === 'right') { BOARD.t = (BOARD.t + (k === 'left' ? TOPICS.length - 1 : 1)) % TOPICS.length; BOARD.load(); AU.fx('move'); }
    else if (k === 'up' || k === 'down') { BOARD.m = (BOARD.m + (k === 'up' ? MODES.length - 1 : 1)) % MODES.length; BOARD.load(); AU.fx('move'); }
    else if (k === 'back' || k === 'ok') APP.go(TITLE);
  },
  update() {},
  draw() {
    bg(); logo(W / 2, 140, 0.6);
    txt('🏆 Bestenliste', W / 2, 240, { s: 60, w: 900, a: 'center', c: '#fff', glow: C.pink });
    txt(GEN.n + '   ·   ▲ ▼ ' + MODES[BOARD.m].n + '   ·   ◀ ▶ ' + TOPICS[BOARD.t].n + '   ·   15 Fragen', W / 2, 300, { s: 30, w: 700, a: 'center', c: C.cyan });
    rr(X, 460, 340, 1000, 640, 24); X.fillStyle = 'rgba(14,10,36,.85)'; X.fill();
    const top = Array.isArray(BOARD.data) ? BOARD.data : (BOARD.data && BOARD.data.top) || [];
    if (!BOARD.data) txt('Lade …', W / 2, 640, { s: 32, w: 600, a: 'center', c: C.mute });
    else if (!top.length) txt('Noch keine Einträge', W / 2, 640, { s: 32, w: 600, a: 'center', c: C.mute });
    top.slice(0, 12).forEach((e, i) => { const y = 400 + i * 48; txt(['🥇', '🥈', '🥉'][i] || (i + 1) + '.', 540, y, { s: 28, w: 800, a: 'center', c: C.mute }); txt(e.name, 600, y, { s: 30, w: 700 }); txt(fmt(e.score), 1400, y, { s: 30, w: 900, a: 'right', c: C.gold }); });
    txt('OK / Zurück = Menü', W / 2, H - 40, { s: 24, w: 600, a: 'center', c: C.mute });
    drawScan();
  },
};


// Maus und Finger (Browser, Tablet)
cv.addEventListener('pointerdown', e => {
  const r = cv.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * W, y = (e.clientY - r.top) / r.height * H, S = APP.scene; AU.init();
  if (S === TITLE) { const n = TITLE.items().length, i = Math.floor((y - 170) / 76); if (x > 1060 && x < 1820 && i >= 0 && i < n) { const it = TITLE.items()[i]; if (TITLE.sel === i || !it[2]) { TITLE.sel = i; TITLE.key(it[2] ? (x > 1600 ? 'right' : 'ok') : 'ok'); } else { TITLE.sel = i; AU.fx('move'); } } }
  else if (S === GAME) {
    const G = GAME; if (G.paused) { G.key('ok'); return; }
    if (G.state === 'turn' || G.state === 'reveal') { G.key('ok'); return; }
    if (G.state !== 'ask') return;
    for (let i = 0; i < 4; i++) { const bx = 140 + (i % 2) * 850, by = 600 + Math.floor(i / 2) * 160; if (x >= bx && x <= bx + 820 && y >= by && y <= by + 130 && !G.hidden.includes(i)) { G.sel = i; G.answer(i); return; } }
  }
  else if (S === RESULT) { const it = RESULT.items(); it.forEach((b, i) => { const w = 500, x0 = W / 2 - (it.length * (w + 20)) / 2 + i * (w + 20); if (x >= x0 && x <= x0 + w && y >= 950) { RESULT.sel = i; RESULT.key('ok'); } }); }
  else if (S === BOARD) BOARD.key('ok');
});
window.APP_PAUSE = () => { if (APP.scene === GAME && !GAME.paused) { GAME.paused = true; GAME.pSel = 0; if (GAME.q && GAME.q.el) try { GAME.q.el.pause(); } catch (e) {} } AU.suspend(); };
APP.go(TITLE);
