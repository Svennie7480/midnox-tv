// midnox Leitstelle – Simulation: Busse auf Linien, Verspätungen, Fahrgäste, Kennzahlen
'use strict';
const SPEED = 42;          // Kartenpunkte je Minute (Planfahrt)
const LAYOVER = 5;         // Wendezeit an der Endstelle (Minuten)
const DWELL = 0.5;         // geplante Haltezeit
let S = null;              // Zustand der laufenden Schicht

let GEO = null;
function buildGeo() { GEO = (() => {
  // Segmente, die sich Linien teilen, werden nebeneinander gezeichnet (wie auf echten Liniennetzplänen)
  const pairs = {};
  for (const id in LINES) { const st = LINES[id].st; for (let i = 1; i < st.length; i++) { const k = [st[i - 1], st[i]].sort().join('|'); (pairs[k] = pairs[k] || []).push(+id); } }
  const off = (a, b, id) => {
    const k = [a, b].sort().join('|'), list = pairs[k], idx = list.indexOf(+id), n = list.length;
    const A = ST[k.split('|')[0]], B = ST[k.split('|')[1]], dx = B.x - A.x, dy = B.y - A.y, l = Math.hypot(dx, dy) || 1;
    const o = (idx - (n - 1) / 2) * 9; return { x: -dy / l * o, y: dx / l * o };
  };
  const lines = {};
  for (const id in LINES) {
    const st = LINES[id].st, segs = [];
    for (let i = 1; i < st.length; i++) { const A = ST[st[i - 1]], B = ST[st[i]], o = off(st[i - 1], st[i], id); segs.push({ a: st[i - 1], b: st[i], p0: { x: A.x + o.x, y: A.y + o.y }, p1: { x: B.x + o.x, y: B.y + o.y }, len: Math.hypot(B.x - A.x, B.y - A.y) }); }
    const total = segs.reduce((s, g) => s + g.len, 0);
    lines[id] = { segs, total, oneway: total / SPEED + (st.length - 2) * DWELL };
  }
  return { lines, pairs };
})(); }

const SIM = {
  rnd: Math.random,
  pick(a) { return a[Math.floor(SIM.rnd() * a.length)]; },
  hour() { return (S.t / 60) % 24; },
  clock(t) { t = t == null ? S.t : t; const m = Math.floor(t) % 1440; return String(Math.floor(m / 60)).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); },
  name() { return SIM.pick(FIRST) + ' ' + SIM.pick(LAST); },
  wagen() { let n; do { n = 300 + Math.floor(SIM.rnd() * 190); } while (S && S.buses.some(b => b.no === n)); return n; },

  start(shift, opt) {
    opt = opt || {};
    S = {
      shift, t: shift.from * 60, end: shift.to * 60, buses: [], wait: {}, lastBus: {}, inc: [], jobs: [], blocks: [], log: [], fx: [],
      kpi: { punct: 0.93, zuf: 76, pers: 80 }, budget: shift.budget, reserve: shift.reserve, springer: shift.springer,
      stats: { pax: 0, dep: 0, ontime: 0, ausfall: 0, solved: 0, missed: 0, good: 0, bad: 0, maxLate: 0, fare: 0, inc: 0, exp: 0 }, ausfallLog: [], role: opt.role || 'vm', info: 70, tasks: [], feed: [], istat: { posts: 0, good: 0, bad: 0, missed: 0 }, iseq: 0,
      weather: shift.weather || 'klar', slow: 1, slowUntil: 0, iceGrip: shift.ice ? 1.35 : 1, nextInc: shift.from * 60 + (shift.tut ? 12 : 6), nextSpr: shift.from * 60 + 90, seq: 0, buy: {}, prioUntil: 0, ad: [], werkstatt: false, over: false, ended: false, tut: !!shift.tut && !opt.bot, bot: !!opt.bot,
      active: shift.lines.map(String), served: {}, events: (shift.events || []).map(e => Object.assign({ done: false }, e)),
    };
    const nAd = shift.ad || (CITYI >= 2 ? 2 : 1);
    for (let i = 0; i < nAd; i++) S.ad.push({ id: i + 1, x: DEPOT.x + 40 + i * 22, y: DEPOT.y - 30, ph: 'idle', name: SIM.pick(FIRST) });
    for (const id of S.active) for (const s of LINES[id].st) { S.served[s] = true; S.wait[s] = Math.round(2 + SIM.rnd() * 6); S.lastBus[s] = S.t; }
    // Busse gleichmäßig über den Umlauf verteilen
    for (const id of S.active) {
      const L = LINES[id], g = GEO.lines[id], cycle = 2 * (g.oneway + LAYOVER), takt = (shift.takt && shift.takt[id]) || L.takt, n = Math.max(2, Math.ceil(cycle / takt));
      for (let i = 0; i < n; i++) SIM.place(id, (i / n) * cycle, g, L);
    }
  },
  // Bus an einer Position des Umlaufs einsetzen (pos in Minuten ab Abfahrt am ersten Halt)
  place(id, pos, g, L) {
    const b = SIM.newBus(id); const segT = g.segs.map(s => s.len / SPEED + DWELL);
    let dir = 1; if (pos > g.oneway + LAYOVER) { pos -= g.oneway + LAYOVER; dir = -1; }
    const order = dir > 0 ? segT.map((t, i) => i) : segT.map((t, i) => segT.length - 1 - i);
    let k = dir > 0 ? 0 : L.st.length - 1;
    for (const si of order) { if (pos < segT[si]) { b.dir = dir; b.k = k; SIM.depart(b, true); b.u = Math.min(0.95, pos / segT[si]); return b; } pos -= segT[si]; k += dir; }
    b.dir = dir; b.k = k; b.st = 'lay'; b.layT = Math.max(0.5, LAYOVER - pos); return b;
  },
  newBus(id, kind) {
    const L = LINES[id];
    const b = { id: ++(S.seq), no: SIM.wagen(), L: +id, dir: 1, k: 0, u: 0, st: 'dwell', late: (SIM.rnd() - 0.4) * 2, load: Math.round(SIM.rnd() * 25), cap: VEHCAP[L.veh], veh: L.veh, drv: SIM.name(), dwellT: 0.3, holdT: 0, segDur: 1, segPlan: 1, door: 1, kind: kind || 'linie', inc: null, x: 0, y: 0, ang: 0 };
    S.buses.push(b); return b;
  },
  seg(b) { const g = GEO.lines[b.L], i = b.dir > 0 ? b.k : b.k - 1; return g.segs[i]; },
  nextK(b) { return b.k + b.dir; },
  isEnd(b, k) { const n = LINES[b.L].st.length; return k === 0 || k === n - 1; },
  blocked(a, b) { return S.blocks.find(x => ((x.a === a && x.b === b) || (x.a === b && x.b === a)) && S.t < x.until); },
  traffic(b) {
    const h = SIM.hour(); let f = 0.92 + SIM.rnd() * 0.22;
    if (b && b.late > 2) f *= 0.93; else if (b && b.late < -0.5) f *= 1.06;   // Fahrer holen auf bzw. fahren nicht zu früh
    if ((h >= 7 && h < 8.75) || (h >= 16 && h < 18)) f *= 1.12;
    if (S.weather === 'schnee') f *= 1.07; if (S.weather === 'regen') f *= 1.05;
    if (S.t < S.slowUntil) f *= S.slow;
    if (S.t < S.prioUntil) f *= 0.92;       // gekaufter Ampelvorrang
    if (S.shift.storm) f *= 1.05;
    return f;
  },
  depart(b, quiet) {
    const s = SIM.seg(b); if (!s) { b.st = 'lay'; b.layT = 0.5; b.holdT = 0; return; }   // steht an der Endstelle in Fahrtrichtung „hinaus“: wenden
    if (!quiet) { S.stats.dep++; const ok = b.late <= 3; if (ok) S.stats.ontime++; S.kpi.punct = S.kpi.punct * 0.985 + (ok ? 0.015 : 0); if (b.late > S.stats.maxLate) S.stats.maxLate = b.late; }
    const blk = SIM.blocked(s.a, s.b);
    if (blk && blk.mode === 'wait') { b.st = 'block'; b.blk = blk; return; }
    b.segPlan = s.len / SPEED * 1.04; b.segDur = s.len / SPEED * SIM.traffic(b) + (blk ? blk.extra : 0);
    b.st = 'run'; b.u = 0;
  },
  arrive(b) {
    const L = LINES[b.L], stop = L.st[b.k], end = SIM.isEnd(b, b.k);
    // Aussteigen
    const rest = b.dir > 0 ? L.st.length - 1 - b.k : b.k;
    const off = end ? b.load : Math.round(b.load * (0.12 + 0.6 / Math.max(1, rest)));
    b.load -= off; S.stats.pax += off;
    // Einsteigen (nicht an der Endstelle in Richtung Ende)
    let on = 0;
    if (!end || true) { const w = S.wait[stop] || 0; on = Math.floor(Math.min(w, b.cap - b.load)); b.load += on; S.wait[stop] = w - on; if (S.wait[stop] > 0 && b.load >= b.cap) { SIM.zuf(-Math.min(3, S.wait[stop] * 0.03), null); b.full = true; } else b.full = false; }
    S.lastBus[stop] = S.t;
    if (on && !b.noFare) { const f = on * 0.14; S.budget += f; S.stats.fare += f; }
    if (b.holdAt === stop) { b.holdT = b.holdMin; b.holdAt = null; }
    if (b.turnHereNext) { b.turnHereNext = false; b.turnHere = true; }
    b.dwellT = 0.2 + (on + off) * 0.0065 / b.door;
    b.dwellPlan = DWELL; b.st = 'dwell';
    if (S.onArrive) S.onArrive(b, stop, on, off);
  },
  zuf(d, why) { S.kpi.zuf = Math.max(0, Math.min(100, S.kpi.zuf + d)); if (why && S.onKpi) S.onKpi('zuf', d, why); },
  pers(d, why) { S.kpi.pers = Math.max(0, Math.min(100, S.kpi.pers + d)); if (why && S.onKpi) S.onKpi('pers', d, why); },
  pay(eur, why) { S.budget -= eur; if (eur > 0) S.stats.exp += eur; else S.stats.inc -= eur; if (S.onKpi && eur) S.onKpi('eur', -eur, why); },
  // Reserve- oder Verstärkerbus vom Betriebshof zu einer Haltestelle einer Linie schicken
  dispatch(id, stopKey, dir, opt) {
    opt = opt || {};
    const L = LINES[id], k = L.st.indexOf(stopKey); if (k < 0) return null;
    const b = SIM.newBus(id, opt.kind || 'reserve'); b.dir = dir; b.k = k; b.load = opt.load || 0; b.late = opt.late || 0;
    // Betriebsfahrt: vom Betriebshof zur nächstgelegenen Haltestelle der Linie, dann entlang der Linie
    const e = SIM.entry(id); b.st = 'out'; b.path = [{ x: DEPOT.x, y: DEPOT.y }].concat(SIM.along2(id, e, k));
    b.outT = 0; b.outDur = SIM.plen(b.path) / 55 + 1.5; b.x = DEPOT.x; b.y = DEPOT.y;
    if (opt.until) b.until = opt.until;
    if (opt.onArrive) b.onJoin = opt.onArrive;
    return b;
  },
  // Bus fährt ein (zum Betriebshof), wird danach entfernt
  pullIn(b, give) {
    const st = LINES[b.L].st, k = Math.max(0, Math.min(st.length - 1, b.st === 'run' ? b.k + b.dir : b.k));
    b.st = 'in'; b.path = [{ x: b.x, y: b.y }].concat(SIM.along2(b.L, k, SIM.entry(b.L)), [{ x: DEPOT.x, y: DEPOT.y }]); b.outT = 0; b.outDur = SIM.plen(b.path) / 55 + 1; b.give = give;
  },
  entry(id) { const st = LINES[id].st; let best = 0, bd = 1e9; st.forEach((k, i) => { const d = Math.hypot(ST[k].x - DEPOT.x, ST[k].y - DEPOT.y); if (d < bd) { bd = d; best = i; } }); return best; },
  along2(id, a, b) { const st = LINES[id].st, out = [], d = b >= a ? 1 : -1; for (let i = a; ; i += d) { out.push({ x: ST[st[i]].x, y: ST[st[i]].y }); if (i === b) break; } return out; },
  plen(p) { let l = 0; for (let i = 1; i < p.length; i++) l += Math.hypot(p[i].x - p[i - 1].x, p[i].y - p[i - 1].y); return l; },
  adFree() { return S.ad.find(u => u.ph === 'idle') || S.ad.find(u => u.ph === 'back'); },
  adEta(stopKey) { const u = SIM.adFree(); if (!u) return 99; const p = ST[stopKey]; return Math.hypot(p.x - u.x, p.y - u.y) / 70 + 1; },
  // Außendienst zur Haltestelle schicken; der Bus wartet dort, bis repariert ist
  adSend(b, stopKey, fix, done) {
    const u = SIM.adFree(); if (!u) return false; const p = ST[stopKey];
    u.ph = 'drive'; u.t = 0; u.fx = u.x; u.fy = u.y; u.tx = p.x + 14; u.ty = p.y + 14; u.dur = Math.hypot(u.tx - u.fx, u.ty - u.fy) / 70 + 0.8; u.fix = fix; u.done = done; u.bus = b;
    if (b) { const eta = b.st === 'run' ? (1 - b.u) * b.segDur : 0; b.holdAt = stopKey; b.holdMin = fix + Math.max(0, u.dur - eta); if (b.st !== 'run' && LINES[b.L].st[b.k] === stopKey) { b.holdT = b.holdMin; b.holdAt = null; } }
    return true;
  },
  removeBus(b) { S.buses = S.buses.filter(x => x !== b); },
  followBus(b) {   // der nächste Bus derselben Linie hinter b (gleiche Richtung)
    let best = null, bd = 1e9;
    for (const o of S.buses) {
      if (o === b || o.L !== b.L || !['run', 'dwell', 'lay', 'hold', 'block'].includes(o.st)) continue;
      const d = SIM.along(b) - SIM.along(o); const dd = d >= 0 ? d : d + 1e5; if (dd < bd) { bd = dd; best = o; }
    }
    return best;
  },
  along(b) { const g = GEO.lines[b.L], n = LINES[b.L].st.length; const pos = b.k + (b.st === 'run' ? b.u * b.dir : 0); return b.dir > 0 ? pos : 2 * (n - 1) - pos; },
  posOf(b) {
    if (b.st === 'out' || b.st === 'in') {
      const P = b.path, L = SIM.plen(P); let d = Math.min(1, b.outT / b.outDur) * L;
      for (let i = 1; i < P.length; i++) { const sl = Math.hypot(P[i].x - P[i - 1].x, P[i].y - P[i - 1].y); if (d <= sl || i === P.length - 1) { const f = sl ? Math.min(1, d / sl) : 1; return { x: P[i - 1].x + (P[i].x - P[i - 1].x) * f, y: P[i - 1].y + (P[i].y - P[i - 1].y) * f, ang: Math.atan2(P[i].y - P[i - 1].y, P[i].x - P[i - 1].x) }; } d -= sl; }
      return { x: P[P.length - 1].x, y: P[P.length - 1].y, ang: 0 };
    }
    const g = GEO.lines[b.L];
    if (b.st === 'run') { const s = SIM.seg(b), u = b.dir > 0 ? b.u : 1 - b.u; return { x: s.p0.x + (s.p1.x - s.p0.x) * u, y: s.p0.y + (s.p1.y - s.p0.y) * u, ang: Math.atan2((s.p1.y - s.p0.y) * b.dir, (s.p1.x - s.p0.x) * b.dir) }; }
    // an einer Haltestelle: Position am Ende/Anfang des passenden Segments
    const segs = g.segs, i = Math.min(segs.length - 1, Math.max(0, b.dir > 0 ? b.k : b.k - 1));
    const s = segs[i] || segs[0], atStart = (b.dir > 0 && i === b.k) || (b.dir < 0 && i === b.k);
    const p = atStart ? s.p0 : s.p1; return { x: p.x, y: p.y, ang: Math.atan2((s.p1.y - s.p0.y) * b.dir, (s.p1.x - s.p0.x) * b.dir) };
  },

  step(dt) {
    if (!S || S.over) return;
    S.t += dt;
    const h = SIM.hour(), curve = DAYCURVE[Math.floor(h) % 24] + (DAYCURVE[(Math.floor(h) + 1) % 24] - DAYCURVE[Math.floor(h) % 24]) * (h % 1);
    // Fahrgäste kommen an die Haltestellen
    for (const st in S.served) {
      const boost = (S.shift.boost && S.shift.boost[st]) || 1;
      S.wait[st] = (S.wait[st] || 0) + (WEIGHT[st] || 1) * curve * boost * 0.32 * dt * (0.6 + SIM.rnd() * 0.8);
      const w = S.wait[st]; if (w > 30) SIM.zuf(-(w - 30) * 0.0009 * dt, null);
      if (S.t - S.lastBus[st] > 30) SIM.zuf(-0.03 * dt, null);
    }
    // Busse
    for (const b of S.buses.slice()) {
      switch (b.st) {
        case 'run': b.u += dt / b.segDur; b.late += dt * (1 - b.segPlan / b.segDur); if (b.u >= 1) { b.k = SIM.nextK(b); b.u = 0; SIM.arrive(b); } break;
        case 'dwell': b.dwellT -= dt; if ((b.dwellPlan -= dt) < 0) b.late += dt; if (b.dwellT <= 0) {
          if (b.holdT > 0) { b.st = 'hold'; break; }
          if (b.turnHere || SIM.isEnd(b, b.k) && !(b.k === 0 && b.dir > 0 && b.fresh)) { b.turnHere = false; b.st = 'lay'; const lay = Math.max(1.5, LAYOVER - Math.max(0, b.late)); b.late = Math.max(-0.5, b.late - (LAYOVER - lay)); b.layT = lay; if (b.until && S.t > b.until) SIM.pullIn(b, true); break; }
          SIM.depart(b); } break;
        case 'lay': b.layT -= dt; if (b.layT <= 0) { b.dir = b.k === 0 ? 1 : b.k === LINES[b.L].st.length - 1 ? -1 : -b.dir; if (b.fixDir) { b.dir = b.fixDir; b.fixDir = 0; } SIM.depart(b); } break;
        case 'hold': b.holdT -= dt; b.late += dt; if (b.holdT <= 0) { b.holdT = 0; if (b.resume === 'run') { b.st = 'run'; b.resume = null; } else SIM.depart(b); } break;
        case 'block': b.late += dt; if (!b.blk || S.t >= b.blk.until || b.blk.mode !== 'wait') { b.blk = null; SIM.depart(b, true); } break;
        case 'defect': b.late += dt; break;   // wartet auf eine Entscheidung
        case 'out': b.outT += dt; if (b.outT >= b.outDur) { b.st = 'dwell'; b.fresh = false; SIM.arrive(b); if (b.onJoin) { b.onJoin(b); b.onJoin = null; } } break;
        case 'in': b.outT += dt; if (b.outT >= b.outDur) { SIM.removeBus(b); if (b.give) S.reserve++; } break;
      }
      const p = SIM.posOf(b); b.x = p.x; b.y = p.y; b.ang = p.ang;
    }
    // Verkehrsmeister im Außendienst
    for (const u of S.ad) {
      if (u.ph === 'drive' || u.ph === 'back') { u.t += dt; const f = Math.min(1, u.t / u.dur); u.x = u.fx + (u.tx - u.fx) * f; u.y = u.fy + (u.ty - u.fy) * f; if (f >= 1) { if (u.ph === 'drive') { u.ph = 'fix'; u.t = 0; } else u.ph = 'idle'; } }
      else if (u.ph === 'fix') { u.t += dt; if (u.t >= u.fix) { const fn = u.done; u.done = null; if (fn) fn(); u.ph = 'back'; u.t = 0; u.fx = u.x; u.fy = u.y; u.tx = DEPOT.x + 40 + (u.id - 1) * 22; u.ty = DEPOT.y - 30; u.dur = Math.hypot(u.tx - u.fx, u.ty - u.fy) / 70 + 0.5; } }
    }
    // Verspätungen bremsen leicht die Zufriedenheit, Pünktlichkeit hebt sie wieder
    if (S.kpi.punct > 0.88) SIM.zuf(0.035 * dt, null); else if (S.kpi.punct < 0.7) SIM.zuf(-0.03 * dt, null);
    if (S.kpi.pers < 80) S.kpi.pers = Math.min(80, S.kpi.pers + 0.03 * dt);
    // alle 90 Minuten kommt ein Springer aus der Pause zurück (höchstens so viele wie zu Schichtbeginn)
    if (S.t >= S.nextSpr) { S.nextSpr = S.t + 90; if (S.springer < S.shift.springer) { S.springer++; if (S.onFunk) INC.funk('Disposition', 'Ein Springer ist wieder einsatzbereit.'); } }
    S.blocks = S.blocks.filter(x => S.t < x.until);
    // geplante Aufgaben
    for (const j of S.jobs.slice()) if (S.t >= j.at) { S.jobs.splice(S.jobs.indexOf(j), 1); j.fn(); }
    // Ende
    if (!S.shift.endless && S.t >= S.end) { S.over = true; S.ended = true; if (S.onEnd) S.onEnd('ende'); }
    else if (S.kpi.zuf <= 3) { S.over = true; if (S.onEnd) S.onEnd('zuf'); }
  },
  score() {
    const k = S.kpi, dur = (Math.min(S.t, S.end) - S.shift.from * 60) / 60;
    const I = S.istat, end = S.shift.endless ? dur * 300 : 0;
    if (S.role === 'info') return Math.max(0, Math.round(S.info * 45 + k.zuf * 25 + k.punct * 800 + I.good * 45 - I.bad * 45 - I.missed * 30 + end));
    const vm = k.punct * 100 * 25 + k.zuf * 22 + k.pers * 12 + (S.budget > 0 ? S.budget / 4 : S.budget / 2) + S.stats.good * 40 - S.stats.bad * 30 - S.stats.ausfall * 60 + end;
    if (S.role === 'both') return Math.max(0, Math.round(vm + S.info * 25 + I.good * 30 - I.bad * 30 - I.missed * 20));
    return Math.max(0, Math.round(vm));
  },
};
