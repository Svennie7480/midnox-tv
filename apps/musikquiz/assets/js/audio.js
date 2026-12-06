// midnox Arcade – Klang: Synthwave- und Chiptune-Musik, Effekte (alles mit WebAudio erzeugt)
'use strict';
const AU = {
  ctx: null, master: null, mus: null, sfx: null, rev: null, on: META.get('mq_sfx', true), musicOn: META.get('mq_music', true),
  track: null, step: 0, nextT: 0, timer: 0, mood: 0,
  hz: m => 440 * Math.pow(2, (m - 69) / 12),
  init() {
    if (AU.ctx) { if (AU.ctx.state === 'suspended') AU.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = AU.ctx = new AC();
    AU.master = c.createGain(); AU.master.gain.value = 0.8; AU.master.connect(c.destination);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -14; comp.ratio.value = 4; comp.connect(AU.master);
    AU.mus = c.createGain(); AU.mus.gain.value = AU.musicOn ? 0.5 : 0; AU.mus.connect(comp);
    AU.sfx = c.createGain(); AU.sfx.gain.value = AU.on ? 0.7 : 0; AU.sfx.connect(comp);
    // Echo für Weite
    const d = c.createDelay(1); d.delayTime.value = 0.36; const fb = c.createGain(); fb.gain.value = 0.32; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
    d.connect(lp); lp.connect(fb); fb.connect(d); lp.connect(comp); AU.rev = c.createGain(); AU.rev.gain.value = 0.35; AU.rev.connect(d);
    AU.nb = c.createBuffer(1, c.sampleRate, c.sampleRate); const ch = AU.nb.getChannelData(0); for (let i = 0; i < ch.length; i++) ch[i] = Math.random() * 2 - 1;
    AU.nextT = c.currentTime + 0.1; AU.timer = setInterval(AU.tick, 40);
  },
  suspend() { if (AU.ctx) AU.ctx.suspend(); },
  resume() { if (AU.ctx) AU.ctx.resume(); },
  setSfx(on) { AU.on = on; META.set('mq_sfx', on); if (AU.sfx) AU.sfx.gain.value = on ? 0.7 : 0; },
  setMusic(on) { AU.musicOn = on; META.set('mq_music', on); if (AU.mus) AU.mus.gain.setTargetAtTime(on ? 0.5 : 0, AU.ctx.currentTime, 0.1); },
  play(name) { if (AU.track === name) return; AU.track = name; AU.step = 0; if (AU.ctx) AU.nextT = AU.ctx.currentTime + 0.08; },

  // ---------------------------------------------------------------- Bausteine
  osc(type, m, t, d, v, dest, o) {
    o = o || {}; const c = AU.ctx, os = c.createOscillator(), g = c.createGain(); os.type = type; os.frequency.setValueAtTime(typeof m === 'number' && m < 200 ? AU.hz(m) : m, t);
    if (o.slide) os.frequency.exponentialRampToValueAtTime(Math.max(20, o.slide), t + d);
    if (o.det) os.detune.value = o.det;
    let node = os;
    if (o.lp) { const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.setValueAtTime(o.lp, t); if (o.lpEnd) f.frequency.exponentialRampToValueAtTime(o.lpEnd, t + d); f.Q.value = o.q || 1; os.connect(f); node = f; }
    node.connect(g); g.connect(dest || AU.sfx); if (o.rev) g.connect(AU.rev);
    const a = o.a || 0.005; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + a); g.gain.exponentialRampToValueAtTime(0.0008, t + d);
    os.start(t); os.stop(t + d + 0.05);
  },
  noise(t, d, v, f, dest, type) { const c = AU.ctx, s = c.createBufferSource(), fl = c.createBiquadFilter(), g = c.createGain(); s.buffer = AU.nb; fl.type = type || 'highpass'; fl.frequency.value = f || 6000; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.0008, t + d); s.connect(fl); fl.connect(g); g.connect(dest || AU.sfx); s.start(t, Math.random() * 0.5); s.stop(t + d + 0.02); },
  kick(t, v) { const c = AU.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(40, t + 0.12); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.3); o.connect(g); g.connect(AU.mus); o.start(t); o.stop(t + 0.32); },

  // ---------------------------------------------------------------- Musikstücke
  TR: {
    // Hauptmenü: Synthwave, A-Moll
    hub: { bpm: 100, ch: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], f(st, t, ch, e) {
      const b = st % 16;
      if (b === 0) ch.forEach(m => AU.osc('sawtooth', m, t, e * 15, 0.03, AU.mus, { lp: 1400, det: m % 2 ? 8 : -8, a: 0.3, rev: 1 }));
      if (b % 2 === 0) AU.osc('sawtooth', ch[0] - 24, t, e * 1.6, 0.12, AU.mus, { lp: 500, lpEnd: 160, q: 4 });
      AU.osc('square', ch[(st % 3)] + 12 + (b >= 8 ? 12 : 0), t, e * 0.9, 0.025, AU.mus, { lp: 3000, rev: 1 });
      if (b % 4 === 0) AU.kick(t, 0.45); if (b === 4 || b === 12) AU.noise(t, 0.25, 0.12, 1500, AU.mus, 'bandpass');
      if (b % 2 === 1) AU.noise(t, 0.04, 0.035, 8000, AU.mus);
    } },
    // Snake: schneller Chiptune, E-Moll
    snake: { bpm: 132, ch: [[52, 55, 59], [48, 52, 55], [50, 54, 57], [47, 50, 54]], f(st, t, ch, e) {
      const b = st % 16, mel = [0, 2, 1, 2, 0, 1, 2, 1, 0, 2, 1, 2, 3, 2, 1, 2];
      AU.osc('triangle', ch[0] - 12 + (b % 4 === 2 ? 12 : 0), t, e * 0.9, 0.16, AU.mus);
      if (b % 2 === 0 || AU.mood > 0.5) AU.osc('square', (ch[mel[b] % 3] || ch[0]) + 12 + (mel[b] === 3 ? 12 : 0), t, e * 0.6, 0.035, AU.mus, { lp: 3500 });
      if (b % 4 === 0) AU.kick(t, 0.35); if (b === 4 || b === 12) AU.noise(t, 0.12, 0.08, 2500, AU.mus, 'bandpass');
      AU.noise(t, 0.03, b % 2 ? 0.03 : 0.015, 9000, AU.mus);
    } },
    // Irrlicht: düsterer Synth, D-Moll
    maze: { bpm: 116, ch: [[50, 53, 57], [46, 50, 53], [43, 46, 50], [45, 49, 52]], f(st, t, ch, e) {
      const b = st % 16;
      AU.osc('sawtooth', ch[0] - 24 + (b % 2 ? 12 : 0), t, e * 0.8, 0.09, AU.mus, { lp: 700, lpEnd: 200, q: 6 });
      if (b % 4 === 0) AU.kick(t, 0.4); if (b === 8) AU.noise(t, 0.3, 0.07, 1200, AU.mus, 'bandpass');
      if (b % 3 === 0) AU.osc('square', ch[(b / 3) % 3 | 0] + 24, t, e * 1.5, 0.018, AU.mus, { lp: 2500, rev: 1 });
      if (b === 0) AU.osc('sine', ch[2] + 12, t, e * 14, 0.04, AU.mus, { a: 0.4, rev: 1 });
    } },
    // Blockfall: treibender Arpeggio-Puls, C-Moll
    block: { bpm: 124, ch: [[48, 51, 55], [44, 48, 51], [46, 50, 53], [43, 47, 50]], f(st, t, ch, e) {
      const b = st % 16, arp = [0, 1, 2, 1, 2, 0, 1, 2];
      AU.osc('square', ch[arp[b % 8]] + 24, t, e * 0.8, 0.026, AU.mus, { lp: 2600 + AU.mood * 2000 });
      if (b % 2 === 0) AU.osc('sawtooth', ch[0] - 12, t, e * 1.7, 0.08, AU.mus, { lp: 600, lpEnd: 180, q: 3 });
      if (b % 4 === 0) AU.kick(t, 0.4); if (b === 4 || b === 12) AU.noise(t, 0.15, 0.07, 2000, AU.mus, 'bandpass'); if (b % 2) AU.noise(t, 0.03, 0.025, 9000, AU.mus);
      if (b === 0) ch.forEach(m => AU.osc('triangle', m + 12, t, e * 14, 0.02, AU.mus, { a: 0.2, rev: 1 }));
    } },
    // Mauerbrecher: funkiger Bass, F-Dur/D-Moll
    brick: { bpm: 112, ch: [[50, 53, 57], [46, 50, 53], [53, 57, 60], [48, 52, 55]], f(st, t, ch, e) {
      const b = st % 16, bp = [0, 0, 12, 0, 7, 0, 12, 10];
      AU.osc('square', ch[0] - 24 + bp[b % 8], t, e * 0.7, 0.1, AU.mus, { lp: 900, lpEnd: 250, q: 5 });
      if (b === 2 || b === 6 || b === 10 || b === 14) ch.forEach(m => AU.osc('square', m + 12, t, e * 0.4, 0.014, AU.mus, { lp: 2500, rev: 1 }));
      if (b % 4 === 0) AU.kick(t, 0.4); if (b === 4 || b === 12) AU.noise(t, 0.2, 0.09, 1600, AU.mus, 'bandpass'); AU.noise(t, 0.025, b % 2 ? 0.03 : 0.012, 9000, AU.mus);
    } },
    // Sternenfeuer und Asteroiden: schneller Space-Synth
    space: { bpm: 140, ch: [[45, 48, 52], [41, 45, 48], [43, 47, 50], [40, 44, 47]], f(st, t, ch, e) {
      const b = st % 16;
      AU.osc('sawtooth', ch[0] - 24 + (b % 2 ? 12 : 0), t, e * 0.8, 0.08, AU.mus, { lp: 1000, lpEnd: 220, q: 4 });
      if (b % 2 === 0) AU.osc('square', ch[(b / 2) % 3 | 0] + 24, t, e * 0.6, 0.02, AU.mus, { lp: 3500, rev: 1 });
      if (b % 4 === 0) AU.kick(t, 0.45); if (b === 4 || b === 12) AU.noise(t, 0.18, 0.1, 1800, AU.mus, 'bandpass'); AU.noise(t, 0.02, 0.03, 9500, AU.mus);
      if (b === 0) AU.osc('sawtooth', ch[2] + 12, t, e * 15, 0.02, AU.mus, { lp: 1800, a: 0.5, rev: 1 });
    } },
    // Entenweg: fröhlich, G-Dur
    frog: { bpm: 118, ch: [[55, 59, 62], [52, 55, 59], [48, 52, 55], [50, 54, 57]], f(st, t, ch, e) {
      const b = st % 16, mel = [2, -1, 1, -1, 0, 1, 2, -1, 3, -1, 2, 1, 0, -1, 1, -1];
      AU.osc('triangle', ch[0] - 12 + (b % 4 === 2 ? 7 : 0), t, e * 0.9, b % 4 === 0 || b % 4 === 2 ? 0.14 : 0, AU.mus);
      if (mel[b] >= 0) AU.osc('square', (mel[b] === 3 ? ch[0] + 12 : ch[mel[b]]) + 12, t, e * 0.8, 0.03, AU.mus, { lp: 3000 });
      if (b % 4 === 0) AU.kick(t, 0.3); if (b % 4 === 2) AU.noise(t, 0.05, 0.04, 7000, AU.mus);
    } },
    // Musik-Quiz (Deutschrap): Boom-Bap, 88 BPM, C-Moll mit dunklem Klavier
    rap: { bpm: 88, ch: [[48, 51, 55], [44, 48, 51], [46, 50, 53], [43, 47, 50]], f(st, t, ch, e) {
      const b = st % 16;
      if (b === 0 || b === 7 || b === 10) AU.kick(t, 0.55);
      if (b === 4 || b === 12) { AU.noise(t, 0.22, 0.16, 1700, AU.mus, 'bandpass'); AU.noise(t, 0.08, 0.06, 5000, AU.mus); }
      if (b % 2 === 0) AU.noise(t, 0.035, b % 4 === 2 ? 0.035 : 0.02, 8500, AU.mus);
      if (b === 0 || b === 3 || b === 8 || b === 11) AU.osc('sine', ch[0] - 24, t, e * 2.5, 0.22, AU.mus, { slide: AU.hz(ch[0] - 24) * 0.97 });
      if (b === 0 || b === 6 || b === 8) ch.forEach((m, i) => AU.osc('triangle', m + 12, t + i * 0.012, e * 3, 0.03, AU.mus, { lp: 2000, rev: 1 }));
      if (b === 14 && Math.random() < 0.5) AU.osc('triangle', ch[2] + 24, t, e * 2, 0.025, AU.mus, { rev: 1 });
    } },
    // Musik-Quiz (90er Hits): Eurodance, 132 BPM, A-Moll – Offbeat-Bass, Stabs und Hi-Hats
    euro: { bpm: 132, ch: [[57, 60, 64], [53, 57, 60], [48, 52, 55], [55, 59, 62]], f(st, t, ch, e) {
      const b = st % 16;
      if (b % 4 === 0) AU.kick(t, 0.5);
      if (b % 4 === 2) { AU.osc('sawtooth', ch[0] - 24, t, e * 1.6, 0.13, AU.mus, { lp: 900, lpEnd: 220, q: 6 }); AU.noise(t, 0.06, 0.05, 7000, AU.mus); }
      if (b === 4 || b === 12) AU.noise(t, 0.18, 0.1, 1800, AU.mus, 'bandpass');
      if (b === 0 || b === 3 || b === 6 || b === 10) ch.forEach(m => AU.osc('sawtooth', m + 12, t, e * 1.2, 0.022, AU.mus, { lp: 2800, det: m % 2 ? 9 : -9, rev: 1 }));
      if (b % 2 === 1) AU.osc('square', ch[(b >> 1) % 3] + 24, t, e * 0.5, 0.012, AU.mus, { lp: 4000 });
      if (b === 0) AU.osc('triangle', ch[2] + 12, t, e * 15, 0.02, AU.mus, { a: 0.3, rev: 1 });
    } },
    // Musik-Quiz Techno/EDM: 128 BPM, A-Moll, treibender Bass und Acid-Linie
    techno: { bpm: 128, ch: [[45, 48, 52], [45, 48, 52], [41, 45, 48], [43, 47, 50]], f(st, t, ch, e) {
      const b = st % 16;
      if (b % 4 === 0) AU.kick(t, 0.55);
      if (b % 4 === 2) AU.noise(t, 0.05, 0.06, 8000, AU.mus);
      if (b === 4 || b === 12) AU.noise(t, 0.12, 0.07, 2500, AU.mus, 'bandpass');
      if (b % 2 === 1) AU.osc('sawtooth', ch[0] - 12 + (b % 6 === 1 ? 12 : 0), t, e * 0.8, 0.05, AU.mus, { lp: 600 + (st % 64) * 40, lpEnd: 200, q: 12 });
      if (b === 0 && st % 32 === 0) AU.osc('triangle', ch[1] + 12, t, e * 30, 0.018, AU.mus, { a: 0.6, rev: 1 });
    } },
    // Musik-Quiz Schlager/Party: Discofox, 124 BPM, C-Dur
    schlager: { bpm: 124, ch: [[60, 64, 67], [57, 60, 64], [53, 57, 60], [55, 59, 62]], f(st, t, ch, e) {
      const b = st % 16;
      if (b % 4 === 0) AU.kick(t, 0.45);
      if (b === 4 || b === 12) AU.noise(t, 0.14, 0.09, 2200, AU.mus, 'bandpass');
      if (b % 2 === 1) AU.noise(t, 0.03, 0.03, 9000, AU.mus);
      if (b % 4 === 0 || b % 4 === 3) AU.osc('triangle', ch[0] - 24 + (b % 8 === 3 ? 7 : 0), t, e * 1.5, 0.12, AU.mus, { lp: 1200 });
      if (b === 2 || b === 6 || b === 10 || b === 14) ch.forEach(m => AU.osc('square', m, t, e * 0.9, 0.012, AU.mus, { lp: 2500, rev: 1 }));
      if (b === 0) AU.osc('sine', ch[2] + 12, t, e * 6, 0.02, AU.mus, { a: 0.05, rev: 1 });
    } },
    // Musik-Quiz Volksmusik: Polka, 2/4, F-Dur – Bass auf eins, Nachschlag auf und
    polka: { bpm: 112, ch: [[53, 57, 60], [53, 57, 60], [48, 52, 55], [48, 52, 55]], f(st, t, ch, e) {
      const b = st % 4;
      if (b === 0) AU.osc('triangle', ch[0] - 24 + (st % 8 === 4 ? 7 : 0), t, e * 1.4, 0.16, AU.mus, { lp: 900 });
      if (b === 2) ch.forEach(m => AU.osc('square', m, t, e * 0.8, 0.014, AU.mus, { lp: 2200 }));
      if (st % 8 === 0) AU.osc('sawtooth', ch[(st >> 3) % 3] + 12, t, e * 3, 0.016, AU.mus, { lp: 3000, rev: 1 });
    } },
    // Musik-Quiz Punk: 172 BPM, E – Powerchords und schnelle Snare
    punk: { bpm: 172, ch: [[40, 47, 52], [45, 52, 57], [43, 50, 55], [38, 45, 50]], f(st, t, ch, e) {
      const b = st % 8;
      if (b % 4 === 0) AU.kick(t, 0.5);
      if (b % 4 === 2) AU.noise(t, 0.12, 0.1, 1800, AU.mus, 'bandpass');
      AU.noise(t, 0.02, 0.02, 9000, AU.mus);
      if (b % 2 === 0) ch.forEach(m => AU.osc('sawtooth', m, t, e * 1.6, 0.02, AU.mus, { lp: 1600, det: m % 2 ? 7 : -7 }));
    } },
    // Memory: ruhig, Es-Dur
    calm: { bpm: 84, ch: [[51, 55, 58], [48, 51, 55], [44, 48, 51], [46, 50, 53]], f(st, t, ch, e) {
      const b = st % 16;
      if (b === 0) ch.forEach(m => AU.osc('sine', m + 12, t, e * 15, 0.035, AU.mus, { a: 0.4, rev: 1 }));
      if (b % 4 === 0) AU.osc('triangle', ch[0] - 12, t, e * 3.5, 0.1, AU.mus);
      if (b % 2 === 0 && Math.random() < 0.6) AU.osc('triangle', ch[(Math.random() * 3) | 0] + 24, t, e * 2, 0.03, AU.mus, { rev: 1 });
    } },
    // Irrlicht mit Kraftkugel: hektisch
    fright: { bpm: 150, ch: [[62, 65, 69], [62, 65, 69], [60, 64, 67], [60, 64, 67]], f(st, t, ch, e) {
      const b = st % 8; AU.osc('square', ch[b % 3] + (b >= 4 ? 12 : 0), t, e * 0.7, 0.04, AU.mus, { lp: 4000 });
      AU.osc('triangle', ch[0] - 24, t, e * 0.8, 0.12, AU.mus); if (b % 2 === 0) AU.kick(t, 0.3);
    } },
  },
  tick() {
    const c = AU.ctx; if (!c || c.state !== 'running') return;
    const tr = AU.TR[AU.track]; if (!tr) { AU.nextT = c.currentTime + 0.05; return; }
    const e = 60 / tr.bpm / 4;
    while (AU.nextT < c.currentTime + 0.15) {
      const ch = tr.ch[Math.floor(AU.step / 16) % tr.ch.length];
      if (AU.musicOn) try { tr.f(AU.step, AU.nextT, ch, e); } catch (er) {}
      AU.nextT += e; AU.step++;
    }
  },

  // ---------------------------------------------------------------- Effekte
  fx(name, p) {
    const c = AU.ctx; if (!c || !AU.on) return; const t = c.currentTime + 0.005; p = p || 0;
    switch (name) {
      case 'right': [76, 79, 84, 88].forEach((m, i) => AU.osc('square', m, t + i * 0.06, 0.16, 0.06, AU.sfx, { rev: 1 })); break;
      case 'wrong': AU.osc('sawtooth', 160, t, 0.45, 0.09, AU.sfx, { lp: 900 }); AU.osc('sawtooth', 152, t, 0.45, 0.07, AU.sfx, { lp: 900 }); break;
      case 'tick5': AU.osc('square', 96, t, 0.04, 0.04, AU.sfx, { lp: 5000 }); break;
      case 'move': AU.osc('square', 84, t, 0.05, 0.05, AU.sfx, { lp: 4000 }); break;
      case 'ok': AU.osc('square', 76, t, 0.08, 0.06); AU.osc('square', 83, t + 0.07, 0.12, 0.06, AU.sfx, { rev: 1 }); break;
      case 'back': AU.osc('square', 72, t, 0.08, 0.05); AU.osc('square', 67, t + 0.06, 0.1, 0.05); break;
      case 'eat': AU.osc('square', 72 + Math.min(12, p * 2), t, 0.07, 0.08, AU.sfx, { slide: AU.hz(84 + Math.min(12, p * 2)) }); break;
      case 'gold': [79, 83, 86, 91].forEach((m, i) => AU.osc('square', m, t + i * 0.05, 0.12, 0.06, AU.sfx, { rev: 1 })); break;
      case 'power': AU.osc('sawtooth', 300, t, 0.5, 0.08, AU.sfx, { slide: 1200, lp: 3000 }); AU.osc('square', 88, t + 0.2, 0.3, 0.04, AU.sfx, { rev: 1 }); break;
      case 'dot': AU.osc('triangle', p ? 81 : 76, t, 0.05, 0.07); break;
      case 'eatghost': AU.osc('square', 200, t, 0.35, 0.08, AU.sfx, { slide: 1600 }); AU.osc('square', 96, t + 0.3, 0.15, 0.05, AU.sfx, { rev: 1 }); break;
      case 'die': AU.osc('sawtooth', 600, t, 1.2, 0.12, AU.sfx, { slide: 50, lp: 2500 }); AU.noise(t, 0.6, 0.15, 400, AU.sfx, 'lowpass'); break;
      case 'crash': AU.noise(t, 0.5, 0.3, 900, AU.sfx, 'lowpass'); AU.osc('square', 220, t, 0.5, 0.1, AU.sfx, { slide: 40 }); break;
      case 'level': [72, 76, 79, 84, 88, 91].forEach((m, i) => AU.osc('square', m, t + i * 0.07, 0.2, 0.06, AU.sfx, { rev: 1 })); break;
      case 'life': [84, 88, 91, 96].forEach((m, i) => AU.osc('triangle', m, t + i * 0.09, 0.2, 0.1, AU.sfx, { rev: 1 })); break;
      case 'over': [67, 63, 60, 55].forEach((m, i) => AU.osc('square', m, t + i * 0.22, 0.4, 0.07, AU.sfx, { lp: 2000, rev: 1 })); break;
      case 'item': AU.osc('triangle', 79, t, 0.1, 0.1); AU.osc('triangle', 86, t + 0.08, 0.2, 0.1, AU.sfx, { rev: 1 }); break;
      case 'start': [60, 64, 67, 72, 76, 79, 84].forEach((m, i) => AU.osc('square', m, t + i * 0.06, 0.12, 0.05, AU.sfx, { rev: 1 })); break;
      case 'rot': AU.osc('square', 79, t, 0.04, 0.04); break;
      case 'drop': AU.noise(t, 0.12, 0.12, 600, AU.sfx, 'lowpass'); AU.osc('square', 55, t, 0.08, 0.06); break;
      case 'line': [72, 79, 84, 91].slice(0, 1 + p).forEach((m, i) => AU.osc('square', m, t + i * 0.05, 0.18, 0.07, AU.sfx, { rev: 1 })); AU.noise(t, 0.3, 0.06 + p * 0.03, 3000); break;
      case 'bounce': AU.osc('square', 60 + (p || 0), t, 0.06, 0.06, AU.sfx, { lp: 3000 }); break;
      case 'brick': AU.osc('square', 76 + (p || 0) % 12, t, 0.07, 0.06, AU.sfx, { rev: 1 }); break;
      case 'metal': AU.osc('triangle', 96, t, 0.15, 0.06, AU.sfx, { rev: 1 }); AU.osc('square', 89, t, 0.05, 0.03); break;
      case 'shot': AU.osc('square', 1400, t, 0.06, 0.025, AU.sfx, { slide: 500, lp: 4000 }); break;
      case 'boom': AU.noise(t, 0.35 + (p || 0) * 0.3, 0.14 + (p || 0) * 0.08, 700, AU.sfx, 'lowpass'); AU.osc('sawtooth', 210, t, 0.3, 0.06, AU.sfx, { slide: 40 }); break;
      case 'hop': AU.osc('square', 330, t, 0.07, 0.05, AU.sfx, { slide: 520 }); break;
      case 'splash': AU.noise(t, 0.4, 0.15, 1200, AU.sfx, 'bandpass'); break;
      case 'quack': [0, 0.18].forEach(d => AU.osc('sawtooth', 620, t + d, 0.12, 0.06, AU.sfx, { slide: 380, lp: 1600, q: 4 })); break;
      case 'thrust': AU.noise(t, 0.12, 0.04, 400, AU.sfx, 'lowpass'); break;
      case 'flip': AU.osc('triangle', 84, t, 0.06, 0.06); break;
      case 'match': [79, 84, 88].forEach((m, i) => AU.osc('triangle', m, t + i * 0.07, 0.25, 0.08, AU.sfx, { rev: 1 })); break;
      case 'miss': AU.osc('triangle', 64, t, 0.2, 0.06); AU.osc('triangle', 61, t + 0.12, 0.25, 0.06); break;
      case 'tick': AU.osc('square', 96, t, 0.03, 0.03); break;
    }
  },
};
