// midnox Leitstelle – Klang: ruhige Leitstand-Musik, Funk, Alarmtöne (alles mit WebAudio erzeugt)
'use strict';
const SND = {
  ctx: null, master: null, music: null, sfx: null, delay: null, on: true, musicOn: true,
  bpm: 72, step: 0, nextT: 0, timer: 0, busy: 0, chord: 0, mood: 0,
  // A-Moll: Am – F – C – G (ruhig, etwas angespannt)
  scale: [45, 48, 50, 52, 55, 57, 60, 62, 64, 67, 69, 72, 74, 76, 79],
  chords: [[45, 52, 57, 60], [41, 48, 53, 57], [48, 55, 60, 64], [43, 50, 55, 59]],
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
  tick() {
    if (SND.paused) return;
    const c = SND.ctx; if (!c || c.state !== 'running') return;
    const e = 60 / SND.bpm / 2;
    while (SND.nextT < c.currentTime + 0.2) {
      const t = SND.nextT, st = SND.step % 64, bar = Math.floor(st / 8);
      if (st % 16 === 0) { SND.chord = Math.floor(SND.step / 16) % 4; SND.pad(SND.chords[SND.chord], t, e * 16, 0.05); }
      const ch = SND.chords[SND.chord];
      if (SND.busy > 0.15 && st % 4 === 0) SND.bass(ch[0], t, 0.09 + SND.busy * 0.05);
      if (SND.busy > 0.45 && st % 2 === 1) SND.hat(t, 0.012 + SND.busy * 0.015);
      if (Math.random() < 0.12 + SND.busy * 0.3 && st % 2 === 0) { const n = ch[1 + Math.floor(Math.random() * 3)] + 12 + (Math.random() < 0.3 ? 12 : 0); SND.pluck(n, t, 0.035, SND.music, 1.4); }
      SND.q.forEach(x => { if (!x.t) x.t = t; }); SND.q = SND.q.filter(x => { if (x.t <= t + 1e-4) { SND.pluck(x.m, t, x.v, SND.sfx, x.d); return false; } return true; });
      SND.nextT += e; SND.step++;
      void bar;
    }
  },
  q: [],
  // Töne auf das Raster legen – klingt musikalisch statt chaotisch
  note(m, v, d) { if (!SND.ctx || !SND.on) return; if (SND.q.length > 6) return; SND.q.push({ m, v: v || 0.08, d: d || 0.9 }); },
  // ---- Effekte
  noiseBuf() { const c = SND.ctx; if (!SND._nz2) { const b = c.createBuffer(1, c.sampleRate * 2, c.sampleRate), d = b.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1; SND._nz2 = b; } return SND._nz2; },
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
  tick() { if (!SND.ctx) return; SND.beep(93, SND.ctx.currentTime, 0.03, 0.025); },
  // Raumton der Leitstelle: leises Lüfterrauschen
  room(on) {
    if (!SND.ctx) return; const c = SND.ctx;
    if (!SND._room) { const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = SND.noiseBuf(); s.loop = true; f.type = 'lowpass'; f.frequency.value = 380; g.gain.value = 0; s.connect(f); f.connect(g); g.connect(SND.master); s.start(); SND._room = g; }
    SND._room.gain.setTargetAtTime(on && SND.on ? 0.05 : 0, c.currentTime, 1);
  },
};
SND.load();