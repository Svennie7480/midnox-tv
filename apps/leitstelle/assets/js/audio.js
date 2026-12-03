// midnox Leitstelle – Klang: ruhige Leitstand-Musik, Funk, Alarmtöne (alles mit WebAudio erzeugt)
'use strict';
const SND = {
  ctx: null, master: null, music: null, sfx: null, delay: null, on: true, musicOn: true,
  bpm: 72, step: 0, nextT: 0, timer: 0, busy: 0, chord: 0, mood: 0,
  // A-Moll: Am – F – C – G (ruhig, etwas angespannt)
  scale: [45, 48, 50, 52, 55, 57, 60, 62, 64, 67, 69, 72, 74, 76, 79],
  chords: [[45, 52, 57, 60], [41, 48, 53, 57], [48, 55, 60, 64], [43, 50, 55, 59]],
  style: 'calm',
  // Musik je Stadt: Akkorde, Tempo, Stil
  STYLES: {
    hl: { bpm: 72, style: 'calm', chords: [[45, 52, 57, 60], [41, 48, 53, 57], [48, 55, 60, 64], [43, 50, 55, 59]] },
    h:  { bpm: 80, style: 'pulse', chords: [[40, 47, 52, 55], [36, 43, 48, 52], [43, 50, 55, 59], [38, 45, 50, 54]] },
    hh: { bpm: 84, style: 'dub', chords: [[38, 45, 50, 53], [34, 41, 46, 50], [41, 48, 53, 57], [36, 43, 48, 52]] },
    m:  { bpm: 92, style: 'warm', chords: [[43, 50, 55, 59], [38, 45, 50, 54], [40, 47, 52, 55], [36, 43, 48, 52]] },
    b:  { bpm: 122, style: 'techno', chords: [[41, 48, 53, 56], [37, 44, 49, 53], [44, 51, 56, 60], [39, 46, 51, 55]] },
  },
  setStyle(id) {
    const st = SND.STYLES[id] || SND.STYLES.hl; if (SND.styleId === id) return; SND.styleId = id;
    SND.bpm = st.bpm; SND.style = st.style; SND.chords = st.chords;
    const root = st.chords[0][0] % 12; SND.scale = [0, 3, 5, 7, 10, 12, 15, 17, 19, 22, 24, 27, 29, 31, 34].map(i => 45 + ((root - 9 + 12) % 12) + i);
    if (SND.delay) SND.delay.delayTime.setTargetAtTime(60 / SND.bpm * 0.75, SND.ctx.currentTime, 0.2);
  },
  load() { try { const s = JSON.parse(localStorage.getItem('lst_snd') || '{}'); if (s.on === false) SND.on = false; if (s.music === false) SND.musicOn = false; } catch (e) {} },
  save() { try { localStorage.setItem('lst_snd', JSON.stringify({ on: SND.on, music: SND.musicOn })); } catch (e) {} },
  init() {
    if (SND.ctx) { if (SND.ctx.state === 'suspended') SND.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return;
    const c = SND.ctx = new AC();
    SND.master = c.createGain(); SND.master.gain.value = SND.on ? 0.8 : 0; SND.master.connect(c.destination);
    const comp = c.createDynamicsCompressor(); comp.threshold.value = -18; comp.ratio.value = 3; comp.connect(SND.master);
    SND.music = c.createGain(); SND.music.gain.value = SND.musicOn ? 0.5 : 0; SND.music.connect(comp);
    SND.sfx = c.createGain(); SND.sfx.gain.value = 0.55; SND.sfx.connect(comp);
    // Raumklang: Echo mit Tiefpass
    SND.delay = c.createDelay(1.5); SND.delay.delayTime.value = 60 / SND.bpm * 0.75;
    const fb = c.createGain(); fb.gain.value = 0.38; const lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400;
    SND.delay.connect(lp); lp.connect(fb); fb.connect(SND.delay);
    const wet = c.createGain(); wet.gain.value = 0.32; lp.connect(wet); wet.connect(comp);
    SND.nextT = c.currentTime + 0.1;
    SND.timer = setInterval(SND.tick, 50);
  },
  // App im Hintergrund oder beendet: Ton komplett anhalten
  mute() { SND.paused = true; try { if (SND.ctx && SND.ctx.state === 'running') SND.ctx.suspend(); } catch (e) {} },
  unmute() { SND.paused = false; try { if (SND.ctx && SND.ctx.state === 'suspended') SND.ctx.resume(); } catch (e) {} },
  setOn(v) { SND.on = v; SND.save(); if (SND.master) SND.master.gain.setTargetAtTime(v ? 0.8 : 0, SND.ctx.currentTime, 0.1); },
  setMusic(v) { SND.musicOn = v; SND.save(); if (SND.music) SND.music.gain.setTargetAtTime(v ? 0.5 : 0, SND.ctx.currentTime, 0.3); },
  hz(m) { return 440 * Math.pow(2, (m - 69) / 12); },
  // ---- Bausteine
  pluck(m, t, vol, dest, dur) {
    const c = SND.ctx, o = c.createOscillator(), o2 = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o2.type = 'triangle'; o.frequency.value = SND.hz(m); o2.frequency.value = SND.hz(m) * 2.005;
    const g2 = c.createGain(); g2.gain.value = 0.18;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.006); g.gain.exponentialRampToValueAtTime(0.0005, t + (dur || 0.9));
    o.connect(g); o2.connect(g2); g2.connect(g); g.connect(dest || SND.sfx); g.connect(SND.delay);
    o.start(t); o2.start(t); o.stop(t + (dur || 0.9) + 0.05); o2.stop(t + (dur || 0.9) + 0.05);
  },
  pad(notes, t, dur, vol) {
    const c = SND.ctx, f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900 + SND.mood * 900; f.Q.value = 0.7;
    const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + dur * 0.35); g.gain.linearRampToValueAtTime(vol * 0.8, t + dur * 0.7); g.gain.linearRampToValueAtTime(0, t + dur + 0.6);
    f.connect(g); g.connect(SND.music);
    notes.forEach((m, i) => { [-6, 6].forEach(det => { const o = c.createOscillator(); o.type = i === 0 ? 'triangle' : 'sawtooth'; o.frequency.value = SND.hz(m + (i === 0 ? -12 : 0)); o.detune.value = det; const og = c.createGain(); og.gain.value = i === 0 ? 0.5 : 0.12; o.connect(og); og.connect(f); o.start(t); o.stop(t + dur + 0.7); }); });
  },
  bass(m, t, vol) {
    const c = SND.ctx, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = SND.hz(m - 12); f.type = 'lowpass'; f.frequency.setValueAtTime(600, t); f.frequency.exponentialRampToValueAtTime(140, t + 0.35);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.5);
    o.connect(f); f.connect(g); g.connect(SND.music); o.start(t); o.stop(t + 0.55);
  },
  hat(t, vol) {
    const c = SND.ctx; if (!SND._nz) { const b = c.createBuffer(1, c.sampleRate * 0.2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; SND._nz = b; }
    const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SND._nz; f.type = 'highpass'; f.frequency.value = 7000;
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.06); s.connect(f); f.connect(g); g.connect(SND.music); s.start(t); s.stop(t + 0.08);
  },
  // ---- Sequenzer (8tel-Raster); busy 0..1 = wie viel in der Stadt los ist
  kick(t, vol) {
    const c = SND.ctx, o = c.createOscillator(), g = c.createGain();
    o.type = 'sine'; o.frequency.setValueAtTime(140, t); o.frequency.exponentialRampToValueAtTime(42, t + 0.14);
    g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.32); o.connect(g); g.connect(SND.music); o.start(t); o.stop(t + 0.34);
  },
  snare(t, vol, hp) {
    const c = SND.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SND.noiseBuf();
    f.type = 'bandpass'; f.frequency.value = hp || 1800; f.Q.value = 0.8; g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.16);
    s.connect(f); f.connect(g); g.connect(SND.music); g.connect(SND.delay); s.start(t, Math.random()); s.stop(t + 0.18);
  },
  stab(notes, t, vol) {
    const c = SND.ctx, f = c.createBiquadFilter(), g = c.createGain(); f.type = 'bandpass'; f.frequency.value = 1100; f.Q.value = 0.9;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t + 0.22);
    f.connect(g); g.connect(SND.music); g.connect(SND.delay);
    notes.forEach(m => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = SND.hz(m + 12); o.connect(f); o.start(t); o.stop(t + 0.25); });
  },
  acid(m, t, vol, open) {
    const c = SND.ctx, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter();
    o.type = 'sawtooth'; o.frequency.value = SND.hz(m - 12); f.type = 'lowpass'; f.Q.value = 9; f.frequency.setValueAtTime(300 + open * 1600, t); f.frequency.exponentialRampToValueAtTime(160, t + 0.18);
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(vol, t + 0.005); g.gain.exponentialRampToValueAtTime(0.001, t + 0.2);
    o.connect(f); f.connect(g); g.connect(SND.music); o.start(t); o.stop(t + 0.22);
  },
  tick() {
    if (SND.paused) return;
    const c = SND.ctx; if (!c || c.state !== 'running') return;
    const e = 60 / SND.bpm / 2, B = SND.busy, sty = SND.style;
    while (SND.nextT < c.currentTime + 0.2) {
      const t = SND.nextT, st = SND.step % 64, b8 = st % 8;
      if (st % 16 === 0) { SND.chord = Math.floor(SND.step / 16) % 4; SND.pad(SND.chords[SND.chord], t, e * 16, sty === 'techno' ? 0.035 : 0.05); }
      const ch = SND.chords[SND.chord];
      if (sty === 'calm') {
        if (B > 0.15 && st % 4 === 0) SND.bass(ch[0], t, 0.09 + B * 0.05);
        if (B > 0.45 && st % 2 === 1) SND.hat(t, 0.012 + B * 0.015);
        if (Math.random() < 0.12 + B * 0.3 && st % 2 === 0) SND.pluck(ch[1 + Math.floor(Math.random() * 3)] + 12 + (Math.random() < 0.3 ? 12 : 0), t, 0.035, SND.music, 1.4);
      } else if (sty === 'pulse') {
        SND.bass(b8 % 2 ? ch[0] + 12 : ch[0], t, (b8 % 2 ? 0.05 : 0.08) + B * 0.04);
        if (B > 0.3 && (b8 === 0 || b8 === 4)) SND.kick(t, 0.12 + B * 0.1);
        if (B > 0.5 && b8 % 2 === 1) SND.hat(t, 0.014 + B * 0.012);
        if (st % 2 === 0 || B > 0.35) { const arp = [ch[1], ch[2], ch[3], ch[2] + 12][Math.floor(st / (B > 0.35 ? 1 : 2)) % 4]; SND.pluck(arp + 12, t, 0.022 + B * 0.012, SND.music, 0.5); }
      } else if (sty === 'dub') {
        if (b8 === 0 || b8 === 3) SND.bass(ch[0], t, 0.11);
        if (b8 === 4) { SND.kick(t, 0.16); SND.snare(t, 0.035 + B * 0.03, 2400); }
        if (b8 % 4 === 2) SND.stab(ch.slice(1), t, 0.02 + B * 0.012);
        if (B > 0.4 && b8 % 2 === 1) SND.hat(t, 0.012);
        if (Math.random() < 0.06 + B * 0.15 && st % 2 === 0) SND.pluck(ch[1 + Math.floor(Math.random() * 3)] + 24, t, 0.03, SND.music, 1.8);
      } else if (sty === 'warm') {
        if (b8 === 0 || b8 === 4) SND.bass(ch[0], t, 0.1); if (b8 === 6) SND.bass(ch[2] - 12, t, 0.07);
        if (B > 0.3 && (b8 === 0 || b8 === 4)) SND.kick(t, 0.1 + B * 0.08); if (B > 0.5 && (b8 === 2 || b8 === 6)) SND.snare(t, 0.03, 1600);
        if (b8 === 2 || b8 === 6) { ch.slice(1).forEach((m, i) => SND.pluck(m + 12, t + i * 0.012, 0.018, SND.music, 0.6)); }
        if (Math.random() < 0.1 + B * 0.2 && b8 % 2 === 1) SND.pluck(ch[1 + Math.floor(Math.random() * 3)] + 24, t, 0.025, SND.music, 0.9);
      } else if (sty === 'techno') {
        if (st % 2 === 0) SND.kick(t, 0.17 + B * 0.08);
        if (st % 2 === 1) { SND.hat(t, 0.016 + B * 0.014); SND.acid([ch[0], ch[0] + 12, ch[0] + 7, ch[0] + 3][(st >> 1) % 4], t, 0.05 + B * 0.03, 0.2 + B * 0.8 * (0.5 + 0.5 * Math.sin(SND.step / 9))); }
        if (B > 0.35 && (b8 === 2 || b8 === 6)) SND.snare(t, 0.04 + B * 0.03, 1500);
        if (st % 16 === 10) SND.stab(ch.slice(1), t, 0.022);
      }
      SND.q.forEach(x => { if (!x.t) x.t = t; }); SND.q = SND.q.filter(x => { if (x.t <= t + 1e-4) { SND.pluck(x.m, t, x.v, SND.sfx, x.d); return false; } return true; });
      SND.nextT += e; SND.step++;
    }
  },
  q: [],
  // Töne auf das Raster legen – klingt musikalisch statt chaotisch
  note(m, v, d) { if (!SND.ctx || !SND.on) return; if (SND.q.length > 6) return; SND.q.push({ m, v: v || 0.08, d: d || 0.9 }); },
  // ---- Effekte
  noiseBuf() { const c = SND.ctx; if (!SND._nz2) { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; SND._nz2 = b; } return SND._nz2; },
  notify(u) { if (!SND.ctx || !SND.on) return; const t = SND.ctx.currentTime; SND.pluck(u >= 2 ? 88 : 84, t, 0.06, SND.sfx, 0.35); SND.pluck(u >= 2 ? 93 : 91, t + 0.09, 0.06, SND.sfx, 0.5); },
  gong() { if (!SND.ctx || !SND.on) return; const t = SND.ctx.currentTime; [[76, 0], [72, 0.38], [67, 0.76]].forEach(([m, d]) => { SND.pluck(m, t + d, 0.14, SND.sfx, 1.8); SND.pluck(m + 12, t + d, 0.03, SND.sfx, 1.2); }); },
  jingle() { if (!SND.ctx) return; const t = SND.ctx.currentTime; [100, 103, 100, 107].forEach((n, i) => SND.pluck(n, t + i * 0.045, 0.02, SND.sfx, 0.12)); },
  coin() { if (!SND.ctx) return; const t = SND.ctx.currentTime; SND.pluck(88, t, 0.03, SND.sfx, 0.25); SND.pluck(93, t + 0.06, 0.03, SND.sfx, 0.35); },
  buy() { if (!SND.ctx) return; const t = SND.ctx.currentTime; [74, 78, 81, 86].forEach((m, i) => SND.pluck(m, t + i * 0.06, 0.07, SND.sfx, 0.6)); },
  whistle() { if (!SND.ctx) return; const c = SND.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); o.type = 'sine'; o.frequency.value = 2400; l.frequency.value = 28; lg.gain.value = 90; l.connect(lg); lg.connect(o.frequency); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.02); g.gain.setValueAtTime(0.05, t + 0.35); g.gain.linearRampToValueAtTime(0, t + 0.45); o.connect(g); g.connect(SND.sfx); o.start(t); l.start(t); o.stop(t + 0.5); l.stop(t + 0.5); },
  thunder() { if (!SND.ctx || !SND.on) return; const c = SND.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SND.noiseBuf(); f.type = 'lowpass'; f.frequency.value = 220; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.35, t + 0.08); g.gain.exponentialRampToValueAtTime(0.001, t + 2.4); s.connect(f); f.connect(g); g.connect(SND.sfx); s.start(t); s.stop(t + 2.5); },
  // Regenrauschen: läuft dauerhaft, Lautstärke folgt dem Wetter
  rain(level) {
    if (!SND.ctx) return; const c = SND.ctx;
    if (!SND._rain) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SND.noiseBuf(); s.loop = true; f.type = 'bandpass'; f.frequency.value = 1600; f.Q.value = 0.5; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(SND.master); s.start(); SND._rain = g; }
    SND._rain.gain.setTargetAtTime(SND.on ? level * 0.06 : 0, c.currentTime, 0.8);
  },
  stopTone(lineIdx, stopIdx) { const ch = SND.chords[SND.chord]; const pool = SND.scale.filter(n => ch.some(c => (n - c) % 12 === 0)); SND.note(pool[(lineIdx * 2 + stopIdx) % pool.length] + 12, 0.05, 0.7); },
  deliver() { if (!SND.ctx) return; const t = SND.ctx.currentTime; SND.pluck(SND.scale[9 + Math.floor(Math.random() * 5)] + 12, t, 0.025, SND.sfx, 0.35); },
  newStop() { if (!SND.ctx) return; const t = SND.ctx.currentTime; SND.pluck(74, t, 0.07, SND.sfx, 1.2); SND.pluck(81, t + 0.12, 0.05, SND.sfx, 1.2); },
  click() { if (!SND.ctx) return; SND.pluck(86, SND.ctx.currentTime, 0.03, SND.sfx, 0.15); },
  connect(i) { if (!SND.ctx) return; const t = SND.ctx.currentTime; SND.pluck(62 + [0, 4, 7, 9, 12, 14, 16][i % 7], t, 0.09, SND.sfx, 0.8); SND.pluck(74 + [0, 4, 7, 9, 12, 14, 16][i % 7], t + 0.08, 0.06, SND.sfx, 0.8); },
  error() { if (!SND.ctx) return; const t = SND.ctx.currentTime; SND.pluck(45, t, 0.12, SND.sfx, 0.3); SND.pluck(44, t + 0.1, 0.1, SND.sfx, 0.3); },
  warn() { if (!SND.ctx) return; const t = SND.ctx.currentTime; SND.pluck(57, t, 0.06, SND.sfx, 0.5); },
  fanfare() { if (!SND.ctx) return; const t = SND.ctx.currentTime; [62, 66, 69, 74, 78, 81].forEach((m, i) => SND.pluck(m, t + i * 0.09, 0.08, SND.sfx, 1.6)); },
  over() { if (!SND.ctx) return; const t = SND.ctx.currentTime; [74, 69, 66, 62, 57, 50].forEach((m, i) => SND.pluck(m, t + i * 0.22, 0.09, SND.sfx, 2)); },
  // ---- Leitstelle
  alert(urg) { if (!SND.ctx || !SND.on) return; const t = SND.ctx.currentTime; const n = urg >= 3 ? [[81, 76], [81, 76], [81, 76]] : urg === 2 ? [[76, 72], [76, 72]] : [[72, 76]]; n.forEach((p, i) => { SND.beep(p[0], t + i * 0.36, 0.16, 0.06); SND.beep(p[1], t + i * 0.36 + 0.17, 0.16, 0.06); }); },
  beep(m, t, d, v) { const c = SND.ctx, o = c.createOscillator(), g = c.createGain(); o.type = 'square'; o.frequency.value = SND.hz(m); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + 0.01); g.gain.setValueAtTime(v, t + d - 0.02); g.gain.linearRampToValueAtTime(0, t + d); const f = c.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600; o.connect(f); f.connect(g); g.connect(SND.sfx); o.start(t); o.stop(t + d + 0.02); },
  squelch(d) { if (!SND.ctx || !SND.on) return; const c = SND.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SND.noiseBuf(); f.type = 'bandpass'; f.frequency.value = 1900; f.Q.value = 1.4; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.07, t + 0.02); g.gain.setValueAtTime(0.05, t + (d || 0.25)); g.gain.linearRampToValueAtTime(0, t + (d || 0.25) + 0.08); s.connect(f); f.connect(g); g.connect(SND.sfx); s.start(t, Math.random()); s.stop(t + (d || 0.25) + 0.1); SND.beep(88, t + (d || 0.25) + 0.1, 0.07, 0.03); },
  good() { if (!SND.ctx) return; const t = SND.ctx.currentTime; [69, 72, 76, 81].forEach((m, i) => SND.pluck(m, t + i * 0.07, 0.07, SND.sfx, 0.9)); },
  bad() { if (!SND.ctx) return; const t = SND.ctx.currentTime; SND.pluck(52, t, 0.1, SND.sfx, 0.6); SND.pluck(51, t + 0.14, 0.09, SND.sfx, 0.8); },
  tock() { if (!SND.ctx) return; SND.beep(93, SND.ctx.currentTime, 0.03, 0.025); },
  siren() { if (!SND.ctx || !SND.on) return; const c = SND.ctx, t = c.currentTime, o = c.createOscillator(), g = c.createGain(), f = c.createBiquadFilter(); o.type = 'triangle'; f.type = 'lowpass'; f.frequency.value = 1800;
    for (let i = 0; i < 6; i++) { o.frequency.setValueAtTime(i % 2 ? 585 : 440, t + i * 0.55); }
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.045, t + 0.4); g.gain.setValueAtTime(0.045, t + 2.6); g.gain.linearRampToValueAtTime(0, t + 3.3); o.connect(f); f.connect(g); g.connect(SND.sfx); g.connect(SND.delay); o.start(t); o.stop(t + 3.4); },
  phone(v) { if (!SND.ctx || !SND.on) return; const c = SND.ctx, t = c.currentTime + 0.05; v = v || 0.035;
    for (let r = 0; r < 2; r++) { const t0 = t + r * 0.55, g = c.createGain(), lfo = c.createOscillator(), lg = c.createGain(); lfo.type = 'square'; lfo.frequency.value = 22; lg.gain.value = v / 2; lfo.connect(lg); lg.connect(g.gain); g.gain.setValueAtTime(v / 2, t0); g.gain.setValueAtTime(0, t0 + 0.4); g.connect(SND.sfx);
      [1180, 1420].forEach(fq => { const o = c.createOscillator(); o.type = 'sine'; o.frequency.value = fq; o.connect(g); o.start(t0); o.stop(t0 + 0.42); }); lfo.start(t0); lfo.stop(t0 + 0.42); } },
  cash() { if (!SND.ctx || !SND.on) return; const t = SND.ctx.currentTime; SND.snare(t, 0.05, 3500); [88, 93, 100].forEach((m, i) => SND.pluck(m, t + 0.05 + i * 0.05, 0.05, SND.sfx, 0.7)); },
  horn() { if (!SND.ctx || !SND.on) return; const c = SND.ctx, t = c.currentTime, f = c.createBiquadFilter(), g = c.createGain(); f.type = 'lowpass'; f.frequency.value = 1400; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.05, t + 0.03); g.gain.setValueAtTime(0.05, t + 0.5); g.gain.linearRampToValueAtTime(0, t + 0.6); f.connect(g); g.connect(SND.sfx);
    [330, 415].forEach(fq => { const o = c.createOscillator(); o.type = 'sawtooth'; o.frequency.value = fq; o.connect(f); o.start(t); o.stop(t + 0.62); }); },
  quack() { if (!SND.ctx || !SND.on) return; const c = SND.ctx; [0, 0.28, 0.5].forEach(d => { const t = c.currentTime + 0.4 + d, o = c.createOscillator(), f = c.createBiquadFilter(), g = c.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(620, t); o.frequency.exponentialRampToValueAtTime(380, t + 0.16); f.type = 'bandpass'; f.frequency.value = 1300; f.Q.value = 3; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.06, t + 0.02); g.gain.exponentialRampToValueAtTime(0.001, t + 0.18); o.connect(f); f.connect(g); g.connect(SND.sfx); o.start(t); o.stop(t + 0.2); }); },
  crash() { if (!SND.ctx || !SND.on) return; const c = SND.ctx, t = c.currentTime, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SND.noiseBuf(); f.type = 'lowpass'; f.frequency.value = 2600; g.gain.setValueAtTime(0.12, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.7); s.connect(f); f.connect(g); g.connect(SND.sfx); s.start(t, Math.random()); s.stop(t + 0.75); [61, 66, 70].forEach((m, i) => SND.pluck(m + 24, t + i * 0.04, 0.03, SND.sfx, 0.5)); },
  type(n) { if (!SND.ctx || !SND.on) return; const t = SND.ctx.currentTime; for (let i = 0; i < (n || 5); i++) SND.snare(t + i * (0.05 + Math.random() * 0.06), 0.02, 3000 + Math.random() * 2000); },
  gong() { if (!SND.ctx || !SND.on) return; const t = SND.ctx.currentTime; SND.pluck(79, t, 0.08, SND.sfx, 1.6); SND.pluck(74, t + 0.32, 0.08, SND.sfx, 2); },
  // Raumton der Leitstelle: Lüfter, ferne Telefone, Tastaturen, Funkgemurmel
  room(on) {
    if (!SND.ctx) return; const c = SND.ctx;
    if (!SND._room) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SND.noiseBuf(); s.loop = true; f.type = 'lowpass'; f.frequency.value = 380; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(SND.master); s.start(); SND._room = g; }
    SND._room.gain.setTargetAtTime(on && SND.on ? 0.05 : 0, c.currentTime, 1);
    SND.roomOn = on; clearTimeout(SND._ambT); if (on) SND.ambient();
  },
  ambient() {
    if (!SND.roomOn) return;
    SND._ambT = setTimeout(SND.ambient, 3500 + Math.random() * 6000);
    if (!SND.ctx || !SND.on || SND.paused || SND.ctx.state !== 'running') return;
    const r = Math.random(), t = SND.ctx.currentTime;
    if (r < 0.35) SND.type(4 + Math.floor(Math.random() * 8));
    else if (r < 0.55) SND.phone(0.008);
    else if (r < 0.85) { // Funkgemurmel von einem Nachbarplatz
      const c = SND.ctx, s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(), l = c.createOscillator(), lg = c.createGain(); s.buffer = SND.noiseBuf();
      f.type = 'bandpass'; f.frequency.value = 900 + Math.random() * 500; f.Q.value = 4; l.frequency.value = 5 + Math.random() * 4; lg.gain.value = 0.006; l.connect(lg); lg.connect(g.gain);
      const d = 0.8 + Math.random() * 1.4; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(0.008, t + 0.05); g.gain.setValueAtTime(0.008, t + d); g.gain.linearRampToValueAtTime(0, t + d + 0.05);
      s.connect(f); f.connect(g); g.connect(SND.sfx); s.start(t, Math.random()); s.stop(t + d + 0.1); l.start(t); l.stop(t + d + 0.1); SND.beep(88, t + d + 0.08, 0.05, 0.008);
    } else SND.pluck(84 + Math.floor(Math.random() * 3) * 3, t, 0.01, SND.sfx, 0.4);
  },
};
SND.load();