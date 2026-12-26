// midnox Emby – Wiedergabe: Steuerung des nativen Players, Bedienoberfläche, Fortschritt an Emby.
'use strict';

/** Native Wiedergabe (Android) oder Simulation im Testbrowser. */
const ADAPTER = HAS_ANDROID ? {
  play(o) { Android.play(JSON.stringify(o)); }, pause() { Android.pause(); }, resume() { Android.resume(); },
  seek(ms) { Android.seek(ms); }, stop() { Android.stop(); }, track(t, g, i) { Android.track(t, g, i); },
  speed(r) { Android.speed(r); }, volume(v) { Android.volume(v); }, night(on) { try { Android.night(!!on); } catch (e) {} },
} : {
  // Simulation: läuft in Echtzeit, damit OSD, Fortschritt und Watch-Party im Browser testbar sind.
  t: null, pos: 0, dur: 0, playing: false, rate: 1, last: 0,
  play(o) {
    const A = ADAPTER; clearInterval(A.t); A.pos = o.startMs || 0; A.dur = o.durMs || 600000; A.playing = !o.paused; A.last = performance.now(); A.rate = 1; A.o = o;
    setTimeout(() => { PLAYER.ev({ e: 'tracks', list: (o.fakeTracks || []) }); PLAYER.ev({ e: 'ready' }); }, 250);
    A.t = setInterval(() => {
      const now = performance.now(); if (A.playing) A.pos = Math.min(A.dur, A.pos + (now - A.last) * A.rate); A.last = now;
      PLAYER.ev({ e: 'tick', pos: Math.round(A.pos), dur: A.dur, buf: Math.min(A.dur, A.pos + 20000), playing: A.playing, state: A.pos >= A.dur ? 4 : 3, wantPlay: A.playing });
      if (A.pos >= A.dur && A.playing) { A.playing = false; PLAYER.ev({ e: 'ended' }); }
    }, 250);
  },
  pause() { ADAPTER.playing = false; }, resume() { if (ADAPTER.pos >= ADAPTER.dur) ADAPTER.pos = 0; ADAPTER.playing = true; ADAPTER.last = performance.now(); },
  seek(ms) { ADAPTER.pos = Math.max(0, Math.min(ADAPTER.dur, ms)); }, stop() { clearInterval(ADAPTER.t); ADAPTER.playing = false; },
  track() {}, speed(r) { ADAPTER.rate = r; }, volume() {}, night() {},
};

/** Spul-Vorschaubilder: Emby liefert eine BIF-Datei (Roku-Format), Jellyfin Bilderkacheln (Trickplay). */
const TRICK = {
  id: null, ts: null, urls: null, cache: {}, jfi: null,
  reset() { TRICK.id = null; TRICK.ts = null; TRICK.jfi = null; TRICK.cache = {}; if (TRICK.urls) TRICK.urls.forEach(u => URL.revokeObjectURL(u)); TRICK.urls = null; try { if (HAS_ANDROID && Android.bifClear) Android.bifClear(); } catch (e) {} },
  load(item, msId) {
    TRICK.reset(); if (!item || EMBY.settings().trick === false) return;
    const id = item.Id; TRICK.id = id;
    if (EMBY.jf) { TRICK.loadJf(item, msId); return; }
    const url = EMBY.api + '/Videos/' + id + '/index.bif?Width=320' + (msId ? '&MediaSourceId=' + msId : '') + '&' + EMBY.tq();
    if (HAS_ANDROID) { if (Android.bifLoad) Android.bifLoad(url, id); return; }
    const x = new XMLHttpRequest(); x.open('GET', url); x.responseType = 'arraybuffer';
    x.onload = () => { if (x.status === 200 && TRICK.id === id) TRICK.parse(x.response, id); }; x.send();
  },
  async loadJf(item, msId) {
    let tp = item.Trickplay;
    if (!tp) { try { tp = (await EMBY.item(item.Id)).Trickplay; } catch (e) {} }
    if (!tp || TRICK.id !== item.Id) return;
    const bySrc = tp[msId] || tp[Object.keys(tp)[0]]; if (!bySrc) return;
    const widths = Object.keys(bySrc).map(Number).sort((a, b) => Math.abs(a - 320) - Math.abs(b - 320));
    const w = widths[0]; const i = bySrc[w]; if (!i || !i.ThumbnailCount) return;
    TRICK.jfi = { id: item.Id, ms: msId, w, cols: i.TileWidth || 10, rows: i.TileHeight || 10, n: i.ThumbnailCount, iv: i.Interval || 10000, ar: (i.Width && i.Height) ? i.Width / i.Height : 16 / 9 };
    TRICK.ts = true;
    // erste Kachel vorladen
    const im = new Image(); im.src = TRICK.tile(0);
  },
  tile(k) { const j = TRICK.jfi; return EMBY.api + '/Videos/' + j.id + '/Trickplay/' + j.w + '/' + k + '.jpg?' + (j.ms ? 'MediaSourceId=' + j.ms + '&' : '') + EMBY.tq(); },
  parse(buf, id) {
    const v = new DataView(buf); if (buf.byteLength < 72 || v.getUint32(0) !== 0x89424946) return;
    const n = v.getUint32(12, true); let m = v.getUint32(16, true) || 1000; if (!n || 64 + (n + 1) * 8 > buf.byteLength) return;
    const ts = [], urls = [];
    for (let i = 0; i < n; i++) { ts.push(v.getUint32(64 + i * 8, true) * m); const a = v.getUint32(68 + i * 8, true), b = v.getUint32(76 + i * 8, true); urls.push(URL.createObjectURL(new Blob([buf.slice(a, b)], { type: 'image/jpeg' }))); }
    TRICK.ts = ts; TRICK.urls = urls;
  },
  frame(ms) {
    const j = TRICK.jfi;
    if (j) {
      const n = Math.max(0, Math.min(j.n - 1, Math.floor(ms / j.iv))); const per = j.cols * j.rows; const k = Math.floor(n / per), r = n % per;
      return { url: TRICK.tile(k), pos: (j.cols > 1 ? (r % j.cols) / (j.cols - 1) * 100 : 0) + '% ' + (j.rows > 1 ? Math.floor(r / j.cols) / (j.rows - 1) * 100 : 0) + '%', size: j.cols * 100 + '% ' + j.rows * 100 + '%' };
    }
    const ts = TRICK.ts; if (!ts || !ts.length) return null;
    let lo = 0, hi = ts.length - 1; while (lo < hi) { const mid = (lo + hi + 1) >> 1; if (ts[mid] <= ms) lo = mid; else hi = mid - 1; }
    if (TRICK.urls) return TRICK.urls[lo];
    if (!TRICK.cache[lo]) { try { const b = Android.bifFrame(lo); if (!b) return null; TRICK.cache[lo] = 'data:image/jpeg;base64,' + b; } catch (e) { return null; } }
    return TRICK.cache[lo];
  },
};
window.TRICK = TRICK;

const PLAYER = {
  active: false, item: null, info: null, pos: 0, dur: 0, buf: 0, playing: false, state: 1, ready: false,
  audioIndex: null, subIndex: -1, tracks: [], osdOn: false, osdTimer: 0, scrub: null, lastReport: 0, nextItem: null, upNextShown: false,
  party: null, ended: false,

  async open(item, opts) {
    if (window.THEMESONG) THEMESONG.stop();
    opts = opts || {};
    if (window.MUSIC) MUSIC.stop(true);
    if (window.TVP && TVP.active) TVP.stop(true);
    if (window.RECP && RECP.active) RECP.stop(true);
    if (PLAYER.active) await PLAYER.stop('switch');
    PLAYER.active = true; PLAYER.ended = false; PLAYER.ready = false; PLAYER.upNextShown = false; PLAYER.nextItem = null; PLAYER.fallback = false;
    PLAYER.party = opts.party || null; PLAYER.isTrailer = !!opts.trailer; PLAYER.scene = opts.scene || null; PLAYER.cueLog = []; PLAYER.pos = opts.startMs || 0; PLAYER.dur = (item.RunTimeTicks || 0) / 10000;
    document.body.classList.add('playing'); document.documentElement.classList.add('playing');
    PLAYER.buildOsd(); PLAYER.showOsd(true);
    PLAYER.loading(true);
    try {
      if (!item.MediaSources || !item.MediaStreams) item = await EMBY.item(item.Id);
      PLAYER.item = item;
      const s = PLAYER.prefs(item);
      PLAYER.audioIndex = opts.audioIndex != null ? opts.audioIndex : PLAYER.prefAudio(item, s);
      PLAYER.stalls = []; PLAYER.endShown = false; PLAYER.stallAsked = false; PLAYER.tmpBitrate = 0;
      PLAYER.subIndex = opts.subIndex != null ? opts.subIndex : null;
      PLAYER.renderHead();
      await PLAYER.load(opts.startMs || 0, { paused: !!opts.paused });
      if (item.Type === 'Episode') PLAYER.findNext();
    } catch (e) {
      PLAYER.loading(false);
      await UI.alert('Wiedergabe nicht möglich', e.message || String(e));
      PLAYER.close();
    }
  },
  /** PlaybackInfo holen und Stream starten (auch für Ton-/Untertitel-Wechsel). */
  async load(startMs, o) {
    o = o || {};
    const it = PLAYER.item; const s = PLAYER.prefs(it);
    const first = !PLAYER.info;
    const info = await EMBY.playbackInfo(it, { startMs, audioIndex: PLAYER.audioIndex, subIndex: PLAYER.subIndex == null ? undefined : PLAYER.subIndex, mediaSourceId: PLAYER.mediaSourceId, forceTranscode: PLAYER.fallback, maxBitrate: PLAYER.tmpBitrate || 0 });
    if (PLAYER.info && PLAYER.info.method === 'Transcode' && PLAYER.info.playSessionId !== info.playSessionId) EMBY.stopEncoding(PLAYER.info.playSessionId);
    PLAYER.info = info; PLAYER.mediaSourceId = info.src.Id;
    if (!TRICK.id || TRICK.id !== it.Id) TRICK.load(it, info.src.Id);
    if (EMBY.jf && !it._seg) {   // Jellyfin-Segmente als Intro-/Abspann-Marken
      it._seg = true;
      EMBY.segments(it.Id).then(seg => {
        if (!seg.length) return; const ch = it.Chapters = (it.Chapters || []).filter(c => !c.MarkerType);
        for (const x of seg) {
          if (x.type === 'Intro') ch.push({ MarkerType: 'IntroStart', StartPositionTicks: x.start * 10000 }, { MarkerType: 'IntroEnd', StartPositionTicks: x.end * 10000 });
          if (x.type === 'Outro' && !ch.some(c => c.MarkerType === 'CreditsStart')) ch.push({ MarkerType: 'CreditsStart', StartPositionTicks: x.start * 10000 });
        }
      });
    }
    if (!PLAYER.isTrailer) WLOG.begin(it, { party: !!PLAYER.party });
    const streams = info.src.MediaStreams || [];
    if (PLAYER.audioIndex == null) PLAYER.audioIndex = info.src.DefaultAudioStreamIndex != null ? info.src.DefaultAudioStreamIndex : ((streams.find(x => x.Type === 'Audio') || {}).Index);
    if (PLAYER.subIndex == null) PLAYER.subIndex = PLAYER.pickDefaultSub(info.src);
    const subs = [];
    const sub = streams.find(x => x.Type === 'Subtitle' && x.Index === PLAYER.subIndex);
    if (sub && (sub.IsTextSubtitleStream || sub.DeliveryMethod === 'External') && sub.DeliveryMethod !== 'Encode') {
      let u = EMBY.subUrl(it, info.src, sub).replace(/\/Stream\.\w+(\?|$)/, '/Stream.vtt$1');
      subs.push({ url: u, lang: sub.Language || '', label: sub.DisplayTitle || '', mime: 'vtt', index: sub.Index });
    }
    $('#subs').innerHTML = '';
    const fakeTracks = streams.filter(x => x.Type === 'Audio').map((x, i) => ({ type: 'audio', g: i, i: 0, lang: x.Language || '', label: x.DisplayTitle || '', sel: x.Index === PLAYER.audioIndex, ok: true }));
    ADAPTER.play({ url: info.url, hls: info.hls, startMs: startMs, paused: !!o.paused, video: true, textOn: subs.length > 0, textLang: sub ? (sub.Language || 'und') : 'de', audioLang: s.audioLang, subs, durMs: PLAYER.dur || 600000, fakeTracks });
    PLAYER.reportBody = () => ({ ItemId: it.Id, MediaSourceId: info.src.Id, PlaySessionId: info.playSessionId, PositionTicks: Math.round(PLAYER.pos * 10000), IsPaused: !PLAYER.playing, IsMuted: false,
      PlayMethod: info.method, AudioStreamIndex: PLAYER.audioIndex, SubtitleStreamIndex: PLAYER.subIndex == null ? -1 : PLAYER.subIndex, CanSeek: true, PlaybackRate: 1, VolumeLevel: 100,
      RunTimeTicks: it.RunTimeTicks, QueueableMediaTypes: ['Video', 'Audio'], RepeatMode: 'RepeatNone' });
    if (first) PLAYER.rep('start', PLAYER.reportBody());
    PLAYER.lastReport = Date.now();
    PLAYER.renderControls();
  },
  /** Einstellungen plus gemerkte Spuren dieser Serie (2.25). */
  prefs(it) {
    const s = Object.assign({}, EMBY.settings());
    const sp = it && it.SeriesId ? STORE.get('trk_' + it.SeriesId, null) : null;
    if (sp) { if (sp.a) s.audioLang = sp.a; if (sp.s === 'off') s.subMode = 'off'; else if (sp.s) { s.subMode = 'always'; s.subLang = sp.s; } }
    return s;
  },
  prefAudio(it, s) {
    if (!it || !it.SeriesId || !STORE.get('trk_' + it.SeriesId, null)) return null;
    const src = (it.MediaSources || [])[0] || {}; const auds = (src.MediaStreams || it.MediaStreams || []).filter(x => x.Type === 'Audio');
    const w = (s.audioLang || '').toLowerCase(); const m = auds.find(a => { const l = (a.Language || '').toLowerCase(); return l === w || l.slice(0, 2) === w.slice(0, 2) || (w === 'ger' && (l === 'deu' || l === 'de')); });
    return m ? m.Index : null;
  },
  rememberTrack(kind, lang) {
    const it = PLAYER.item; if (!it || !it.SeriesId) return;
    const k = 'trk_' + it.SeriesId; const cur = STORE.get(k, {}) || {}; cur[kind] = lang; STORE.set(k, cur);
    UI.toast('Für „' + (it.SeriesName || 'diese Serie') + '“ gemerkt', { icon: '📌' });
  },
  pickDefaultSub(src) {
    const s = PLAYER.prefs(PLAYER.item); const subs = (src.MediaStreams || []).filter(x => x.Type === 'Subtitle');
    if (!subs.length || s.subMode === 'off') return -1;
    const L = (x) => (x.Language || '').toLowerCase();
    const want = s.subLang || 'ger'; const isWant = (x) => [want, want.slice(0, 2), want === 'ger' ? 'deu' : want, want === 'ger' ? 'de' : want].indexOf(L(x)) >= 0;
    if (s.subMode === 'always') { const m = subs.find(isWant) || (src.DefaultSubtitleStreamIndex != null ? subs.find(x => x.Index === src.DefaultSubtitleStreamIndex) : null); return m ? m.Index : -1; }
    // „smart": nur erzwungene Untertitel – oder wenn die Tonspur nicht in der Wunschsprache ist
    const forced = subs.find(x => x.IsForced && isWant(x)); if (forced) return forced.Index;
    const aud = (src.MediaStreams || []).find(x => x.Index === PLAYER.audioIndex);
    if (aud && aud.Language && !isWant(aud) && ['ger', 'deu', 'de'].indexOf(aud.Language.toLowerCase()) < 0) { const m = subs.find(isWant); if (m) return m.Index; }
    return src.DefaultSubtitleStreamIndex != null && src.DefaultSubtitleStreamIndex >= 0 ? src.DefaultSubtitleStreamIndex : -1;
  },
  async findNext() {
    try {
      const it = PLAYER.item; const eps = await EMBY.episodes(it.SeriesId);
      const list = (eps.Items || []).filter(e => e.LocationType !== 'Virtual');
      const i = list.findIndex(e => e.Id === it.Id);
      PLAYER.nextItem = i >= 0 && i < list.length - 1 ? list[i + 1] : null;
      PLAYER.renderControls();
    } catch (e) {}
  },

  // ---------- Ereignisse vom nativen Player ----------
  ev(e) {
    if (window.RECP && RECP.active) { RECP.ev(e); return; }
    if (window.TVP && TVP.active) { TVP.ev(e); return; }
    if (!PLAYER.active && !(window.MUSIC && MUSIC.active)) return;
    if (window.MUSIC && MUSIC.active && !PLAYER.active) { MUSIC.ev(e); return; }
    switch (e.e) {
      case 'tick':
        PLAYER.pos = e.pos; if (e.dur > 0) PLAYER.dur = e.dur; PLAYER.buf = e.buf; PLAYER.state = e.state;
        if (PLAYER.playing !== e.playing) { PLAYER.playing = e.playing; PLAYER.renderControls(); if (PLAYER.ready) PLAYER.rep('progress', Object.assign(PLAYER.reportBody(), { EventName: e.playing ? 'unpause' : 'pause' })); }
        PLAYER.loading(e.state === 2 && e.wantPlay);
        PLAYER.checkStall(e.state === 2 && e.wantPlay && e.playing !== undefined);
        PLAYER.renderTime();
        PLAYER.checkMarkers();
        if (Date.now() - PLAYER.lastReport > 10000 && PLAYER.ready) { PLAYER.lastReport = Date.now(); PLAYER.rep('progress', Object.assign(PLAYER.reportBody(), { EventName: 'timeupdate' })); }
        if (PLAYER.party) PARTY.localTick();
        PLAYER.checkSleep();
        if (PLAYER.scene && window.SCENE) SCENE.tick();
        if (!PLAYER.scene) WLOG.tick(e.playing);
        break;
      case 'ready':
        if (!PLAYER.ready) { PLAYER.ready = true; PLAYER.loading(false); if (!PLAYER.party) setTimeout(() => PLAYER.hideOsdSoon(), 400); if (PLAYER.party) PARTY.localReady(); }
        break;
      case 'bif': if (e.id === TRICK.id) TRICK.ts = e.ts; break;
      case 'tracks': PLAYER.tracks = e.list || []; PLAYER.applyAudioTrack(); break;
      case 'cues': { if (e.text) { const L = PLAYER.cueLog || (PLAYER.cueLog = []); L.push({ t: PLAYER.pos, text: String(e.text).replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim() }); if (L.length > 80) L.splice(0, L.length - 80); }
        const sEl = $('#subs'); sEl.innerHTML = e.text ? '<span>' + esc(e.text).replace(/&lt;\/?(i|b|u)&gt;/g, '') + '</span>' : ''; break; }
      case 'ended': PLAYER.onEnded(); break;
      case 'error': PLAYER.onError(e); break;
    }
  },
  async onError(e) {
    if (!PLAYER.active) return;
    if (PLAYER.info && PLAYER.info.method !== 'Transcode' && !PLAYER.fallback) {
      PLAYER.fallback = true; UI.toast('Direkte Wiedergabe klappt nicht – der Server wandelt um …', { icon: '⚙️' });
      try { await PLAYER.load(PLAYER.pos); return; } catch (x) { e = { msg: x.message }; }
    }
    PLAYER.loading(false);
    await UI.alert('Wiedergabe abgebrochen', (e.msg || 'Unbekannter Fehler').replace(/^ERROR_CODE_/, ''));
    PLAYER.stop('error');
  },
  applyAudioTrack() {
    if (!PLAYER.info || PLAYER.info.method === 'Transcode') return;
    const auds = (PLAYER.info.src.MediaStreams || []).filter(x => x.Type === 'Audio' && !x.IsExternal);
    const k = auds.findIndex(x => x.Index === PLAYER.audioIndex);
    const nat = PLAYER.tracks.filter(t => t.type === 'audio');
    if (k < 0 || !nat[k] || nat[k].sel) return;
    ADAPTER.track('audio', nat[k].g, nat[k].i);
  },

  // ---------- Steuerung ----------
  /** Fortschritt an Emby melden – nicht bei geteilten Szenen (sonst würde der eigene Fortsetzen-Punkt überschrieben) */
  rep(kind, body) { if (PLAYER.scene) return; return EMBY.report(kind, body); },
  toggle() { if (PLAYER.playing) PLAYER.pause(true); else PLAYER.play(true); },
  pause(local) { ADAPTER.pause(); PLAYER.flash('pause'); if (local && PLAYER.party) PARTY.localAction(false, PLAYER.pos); PLAYER.showOsd(); },
  play(local) { if (PLAYER.ended) { PLAYER.ended = false; } ADAPTER.resume(); PLAYER.flash('play'); if (local && PLAYER.party) PARTY.localAction(true, PLAYER.pos); PLAYER.hideOsdSoon(); },
  seekTo(ms, local) { PLAYER._seekT = Date.now();
    ms = Math.max(0, Math.min(PLAYER.dur ? PLAYER.dur - 1000 : ms, ms)); PLAYER.pos = ms; ADAPTER.seek(ms); PLAYER.renderTime();
    if (local && PLAYER.party) PARTY.localAction(PLAYER.playing, ms);
    PLAYER.rep('progress', Object.assign(PLAYER.reportBody ? PLAYER.reportBody() : {}, { EventName: 'timeupdate' }));
  },
  volume(v) { ADAPTER.volume(Math.max(0, Math.min(1, v))); },
  remote(d) {
    const c = d.Command;
    if (c === 'Pause') PLAYER.pause(true); else if (c === 'Unpause') PLAYER.play(true); else if (c === 'PlayPause') PLAYER.toggle();
    else if (c === 'Stop') PLAYER.stop('remote'); else if (c === 'Seek') PLAYER.seekTo((d.SeekPositionTicks || 0) / 10000, true);
    else if (c === 'NextTrack' && PLAYER.nextItem) PLAYER.playNext(); else if (c === 'FastForward') PLAYER.seekTo(PLAYER.pos + 30000, true); else if (c === 'Rewind') PLAYER.seekTo(PLAYER.pos - 10000, true);
  },
  async stop(reason) {
    if (!PLAYER.active) return;
    const it = PLAYER.item, pos = PLAYER.pos, dur = PLAYER.dur, info = PLAYER.info;
    if (info) { PLAYER.rep('stop', Object.assign(PLAYER.reportBody(), { PositionTicks: Math.round(pos * 10000) })); if (info.method === 'Transcode') EMBY.stopEncoding(info.playSessionId); }
    if (PLAYER.party && reason !== 'switch') PARTY.leave();
    ADAPTER.stop();
    if (!PLAYER.isTrailer && !PLAYER.scene) WLOG.flush(!!(dur && pos / dur > .85) || reason === 'ended');
    TRICK.reset(); PLAYER.active = false; PLAYER.info = null; PLAYER.mediaSourceId = null; PLAYER.tracks = [];
    clearTimeout(PLAYER.osdTimer); clearTimeout(PLAYER.scrubT); clearInterval(PLAYER.upNextT);
    if (reason !== 'switch') PLAYER.close();
    APP.dirty = true;
    if (reason === 'user' || reason === 'error') { PLAYER.sleep = null; }
    const wasScene = PLAYER.scene; PLAYER.scene = null;
    if (reason !== 'switch' && reason !== 'sleep' && !PLAYER.isTrailer && !wasScene && it && dur && (pos / dur > .85 || reason === 'ended') && (it.Type === 'Movie' || it.Type === 'Episode')) setTimeout(() => COMM.afterWatch(it), 400);
  },
  close() {
    document.body.classList.remove('playing'); document.documentElement.classList.remove('playing');
    const o = $('#osd'); o.className = 'off'; o.innerHTML = ''; $('#subs').innerHTML = ''; $('#reacts').innerHTML = '';
    PLAYER.active = false;
    const t = ROUTER.top(); if (t) { if (t.refresh) t.refresh(); NAV.focus(t._focus && t._focus.isConnected ? t._focus : (NAV.cur && NAV.cur.isConnected && t.el.contains(NAV.cur) ? NAV.cur : NAV.first(t.el))); }
  },
  onEnded() {
    if (PLAYER.ended) return; PLAYER.ended = true;
    if (PLAYER.party && !PARTY.isHost()) return;   // Gäste folgen dem Gastgeber
    if (PLAYER.sleep && PLAYER.sleep.end) { PLAYER.sleep = null; UI.toast('Gute Nacht! 🌙', { icon: '💤' }); PLAYER.stop('sleep'); return; }
    if (PLAYER.nextItem && EMBY.settings().autoNext && !PLAYER.party) { PLAYER.autoNext(); return; }
    PLAYER.stop('ended');
  },
  /** Automatisch zur nächsten Folge – nach einigen Folgen ohne Tastendruck erst nachfragen. */
  autoNext() {
    const v = EMBY.settings().still; const lim = v === undefined ? 3 : +v;
    if (window.SAVER && SAVER.last > (PLAYER._chainT || 0)) PLAYER._chain = 0;   // seit dem letzten Wechsel wurde eine Taste gedrückt
    PLAYER._chain = (PLAYER._chain || 0) + 1; PLAYER._chainT = Date.now();
    if (lim && PLAYER._chain > lim) { PLAYER._chain = 0; PLAYER.askStill(); return; }
    PLAYER.playNext();
  },
  askStill() {
    if (PLAYER.playing) ADAPTER.pause();
    let t = 0;
    const p = UI.modal((box, close) => {
      box.classList.add('stillbox');
      box.appendChild(h('div', 'still-ic', '🛋️'));
      box.appendChild(h('h2', '', 'Schaust du noch?'));
      box.appendChild(h('p', '', 'Es liefen ' + ((+EMBY.settings().still || 3) + ' Folgen') + ' hintereinander ohne Tastendruck. Als Nächstes: ' + esc((PLAYER.nextItem && (PLAYER.nextItem.SeriesName ? 'S' + PLAYER.nextItem.ParentIndexNumber + ' F' + PLAYER.nextItem.IndexNumber : PLAYER.nextItem.Name)) || '')));
      const b = h('div', 'btns');
      b.appendChild(onOk(h('div', 'btn pri', ic('play') + 'Weiter gucken'), () => close(true)));
      b.appendChild(onOk(h('div', 'btn', 'Aufhören'), () => close(false)));
      box.appendChild(b);
      t = setTimeout(() => close(false), 90000);
    });
    p.then(v => { clearTimeout(t); if (v) PLAYER.playNext(); else PLAYER.stop('user'); });
  },
  async playNext() {
    const n = PLAYER.nextItem; if (!n) return;
    clearInterval(PLAYER.upNextT);
    await PLAYER.stop('switch'); PLAYER.info = null;
    PLAYER.open(n, { startMs: 0 });
  },

  // ---------- Marken (Intro / Abspann) ----------
  checkMarkers() {
    const it = PLAYER.item; if (!it || !PLAYER.ready) return;
    const ch = it.Chapters || []; const p = PLAYER.pos * 10000;
    const iS = ch.find(c => c.MarkerType === 'IntroStart'), iE = ch.find(c => c.MarkerType === 'IntroEnd');
    const inIntro = iS && iE && p >= iS.StartPositionTicks && p < iE.StartPositionTicks - 20000000;
    const sk = $('#osd .skipper');
    if (inIntro) {
      if (EMBY.settings().autoSkip && !PLAYER._skipped) { PLAYER._skipped = true; PLAYER.seekTo(iE.StartPositionTicks / 10000, true); UI.toast('Intro übersprungen', { icon: '⏭' }); }
      else if (!sk) { const b = onOk(h('div', 'btn pri skipper', ic('next') + 'Intro überspringen'), () => { PLAYER.seekTo(iE.StartPositionTicks / 10000, true); b.remove(); NAV.focus(null); }); $('#osd').appendChild(b); if (!PLAYER.osdOn) NAV.focus(b); }
    } else if (sk) { sk.remove(); if (NAV.cur === sk) NAV.cur = null; }
    // Film: beim Abspann „Fertig" anbieten (2.25)
    if (PLAYER.item && PLAYER.item.Type === 'Movie' && !PLAYER.endShown && !PLAYER.party && PLAYER.dur > 600000) {
      const cS = ch.find(c => c.MarkerType === 'CreditsStart');
      if (cS && PLAYER.pos >= cS.StartPositionTicks / 10000 && PLAYER.pos < PLAYER.dur - 3000) PLAYER.showMovieEnd();
    }
    // „Als Nächstes"
    if (PLAYER.nextItem && !PLAYER.upNextShown && !PLAYER.party && PLAYER.dur > 60000) {
      const cS = ch.find(c => c.MarkerType === 'CreditsStart');
      const at = cS ? cS.StartPositionTicks / 10000 : PLAYER.dur - 25000;
      if (PLAYER.pos >= at && PLAYER.pos < PLAYER.dur - 1500) PLAYER.showUpNext();
    }
  },
  showMovieEnd() {
    PLAYER.endShown = true;
    const box = h('div', 'upnext moviend');
    box.appendChild(h('div', '', '<small>Abspann läuft</small><b>' + esc(PLAYER.item.Name) + '</b>'));
    const b = h('div', 'btns');
    const done = onOk(h('div', 'btn pri', ic('check') + 'Fertig'), async () => { box.remove(); try { await EMBY.setPlayed(PLAYER.item.Id, true); } catch (e) {} PLAYER.stop('ended'); });
    const keep = onOk(h('div', 'btn', 'Abspann ansehen'), () => { box.remove(); NAV.cur = null; });
    b.appendChild(done); b.appendChild(keep); box.appendChild(b);
    $('#osd').appendChild(box); NAV.focus(done);
    setTimeout(() => { if (box.isConnected && NAV.cur !== done && NAV.cur !== keep) box.remove(); }, 20000);
  },
  /** Ruckeln: nach 3 Puffer-Pausen in 2 Minuten eine niedrigere Qualität anbieten (2.25). */
  checkStall(buffering) {
    if (!buffering || !PLAYER.ready || PLAYER.stallAsked || PLAYER.isTrailer || Date.now() - (PLAYER._seekT || 0) < 5000 || PLAYER.scrub != null) { PLAYER._wasBuf = buffering; return; }
    if (!PLAYER._wasBuf) { const now = Date.now(); PLAYER.stalls = (PLAYER.stalls || []).filter(t => now - t < 120000); PLAYER.stalls.push(now);
      if (PLAYER.stalls.length >= 3) { PLAYER.stallAsked = true;
        UI.choose('Ruckelt es?', [{ label: '📉 Qualität auf 8 Mbit/s senken', value: '8000000' }, { label: '📉 Qualität auf 4 Mbit/s senken', value: '4000000' }, { label: 'So lassen', value: '' }], 'Das Netz kommt gerade nicht hinterher. Mit weniger Qualität läuft es flüssiger – das gilt nur für diese Wiedergabe.').then(async v => {
          if (!v) return; PLAYER.tmpBitrate = +v; PLAYER.fallback = true; PLAYER.loading(true); await PLAYER.load(PLAYER.pos); UI.toast('Qualität gesenkt', { icon: '📉' });
        });
      } }
    PLAYER._wasBuf = buffering;
  },
  showUpNext() {
    PLAYER.upNextShown = true; const n = PLAYER.nextItem; const auto = EMBY.settings().autoNext;
    const box = h('div', 'upnext' + (V.spoil(n) ? ' spoil' : ''));
    const im = h('div', 'im'); im.style.backgroundImage = 'url("' + EMBY.land(n, 400) + '")'; const bar = h('i'); im.appendChild(bar); box.appendChild(im);
    const t = h('div', '', '<small>Als Nächstes</small><b>S' + (n.ParentIndexNumber || '?') + ' · F' + (n.IndexNumber || '?') + (V.spoil(n) ? '' : ' ' + esc(n.Name)) + '</b>');
    const b = h('div', 'btns'); const go = onOk(h('div', 'btn pri', ic('play') + 'Jetzt'), () => PLAYER.playNext());
    const no = onOk(h('div', 'btn', 'Abspann'), () => { clearInterval(PLAYER.upNextT); box.remove(); NAV.cur = null; });
    b.appendChild(go); b.appendChild(no); t.appendChild(b); box.appendChild(t);
    $('#osd').appendChild(box); NAV.focus(go);
    if (auto) { let left = 15; bar.style.width = '0%'; PLAYER.upNextT = setInterval(() => { left -= .25; bar.style.width = ((15 - left) / 15 * 100) + '%'; if (left <= 0) { clearInterval(PLAYER.upNextT); PLAYER.autoNext(); } }, 250); }
  },

  // ---------- Bedienoberfläche ----------
  buildOsd() {
    const o = $('#osd'); o.className = ''; o.innerHTML =
      '<div class="scrim"></div><div class="head"><div><div class="t1"></div><div class="t2"></div></div><div class="clock"></div></div>' +
      '<div class="big-state"></div><div class="buffer hidden"><div class="spin"></div></div>' +
      '<div class="foot"><div class="seek f"><div class="b"></div><div class="p"></div><div class="k"></div><div class="thumb"><div class="ti"></div><div class="tip"></div></div></div><div class="times"><span class="tp">0:00</span><span class="tr"></span></div><div class="ctrl"></div></div>';
    const seek = $('.seek', o);
    seek._focus = () => {}; seek._ok = () => PLAYER.toggle();
    PLAYER.seekEl = seek;
  },
  renderHead() {
    const it = PLAYER.item; const o = $('#osd'); if (!it || !o) return;
    $('.t1', o).textContent = it.Type === 'Episode' ? (it.SeriesName || '') : (it.ProductionYear ? 'Film · ' + it.ProductionYear : 'Film');
    $('.t2', o).textContent = it.Type === 'Episode' ? 'S' + (it.ParentIndexNumber || '?') + ' · F' + (it.IndexNumber || '?') + '  ' + it.Name : it.Name;
    PLAYER.renderTime();
  },
  renderControls() {
    const c = $('#osd .ctrl'); if (!c) return;
    const keep = NAV.cur && c.contains(NAV.cur) ? NAV.cur.dataset.k : null;
    c.innerHTML = '';
    const add = (k, html, fn, cls) => { const b = onOk(h('div', 'btn' + (cls ? ' ' + cls : '') + (html.indexOf('<span') < 0 && html.indexOf('svg') >= 0 && html.indexOf('</svg>') === html.length - 6 ? ' icon' : ''), html), fn); b.dataset.k = k; c.appendChild(b); return b; };
    add('pp', ic(PLAYER.playing ? 'pause' : 'play'), () => PLAYER.toggle(), 'pri');
    add('back', ic('back10'), () => PLAYER.seekTo(PLAYER.pos - 10000, true));
    add('fwd', ic('fwd30'), () => PLAYER.seekTo(PLAYER.pos + 30000, true));
    const streams = PLAYER.info ? (PLAYER.info.src.MediaStreams || []) : [];
    const auds = streams.filter(x => x.Type === 'Audio'), subs = streams.filter(x => x.Type === 'Subtitle');
    const a = auds.find(x => x.Index === PLAYER.audioIndex), s = subs.find(x => x.Index === PLAYER.subIndex);
    add('audio', ic('audio') + '<span>' + esc(a ? langName(a.Language) || 'Ton' : 'Ton') + '</span>', () => PLAYER.chooseAudio());
    add('sub', ic('sub') + '<span>' + esc(s ? langName(s.Language) || 'Untertitel' : 'Aus') + '</span>', () => PLAYER.chooseSub());
    if (PLAYER.nextItem && !PLAYER.party) add('next', ic('next') + '<span>Nächste</span>', () => PLAYER.playNext());
    c.appendChild(h('div', 'spacer'));
    if (window.SCENE && !PLAYER.isTrailer && !PLAYER.scene) add('scene', ic('share') + '<span>Szene</span>', () => SCENE.share());
    add('quality', ic('hd') + '<span>' + PLAYER.qualityLabel() + '</span>', () => PLAYER.chooseQuality(), PLAYER.tmpBitrate ? 'on' : '');
    if (!PLAYER.party && !PLAYER.isTrailer) add('party', ic('party') + '<span>Party</span>', () => PARTY.startFromPlayer());
    else add('react', '<span>😂 Reagieren</span>', () => PARTY.reactBar());
    const st = PLAYER.moreState();
    add('more', ic('dots') + (st ? '<i class="dot"></i>' : ''), () => PLAYER.chooseMore(), st ? 'on' : '');
    PLAYER.fitControls(c);
    if (keep) { const k = $('[data-k="' + keep + '"]', c); if (k && PLAYER.osdOn) NAV.focus(k); }
  },
  /** Passt die Leiste nicht in die Breite, werden Beschriftungen nach Wichtigkeit eingeklappt (nur noch Symbol) */
  fitControls(c) {
    const fits = () => c.scrollWidth <= c.clientWidth + 1 && [...c.children].every(b => b.getBoundingClientRect().right <= c.getBoundingClientRect().right + 1);
    if (!c.clientWidth || fits()) return;
    for (const k of ['party', 'scene', 'next', 'quality', 'sub', 'audio']) {
      const b = $('[data-k="' + k + '"]', c); if (!b) continue;
      const sp = $('span', b); if (sp) { b.title = sp.textContent; sp.remove(); b.classList.add('icon'); }
      if (fits()) return;
    }
  },
  renderTime() {
    const o = $('#osd'); if (!o || !PLAYER.seekEl) return;
    const pos = PLAYER.scrub != null ? PLAYER.scrub : PLAYER.pos, dur = PLAYER.dur || 1;
    const pct = Math.max(0, Math.min(100, pos / dur * 100));
    $('.p', PLAYER.seekEl).style.width = (PLAYER.pos / dur * 100) + '%';
    $('.b', PLAYER.seekEl).style.width = Math.min(100, PLAYER.buf / dur * 100) + '%';
    $('.k', PLAYER.seekEl).style.left = pct + '%';
    const th = $('.thumb', PLAYER.seekEl); $('.tip', th).textContent = fmtTime(pos);
    const fu = PLAYER.scrub != null ? TRICK.frame(pos) : null; th.classList.toggle('has', !!fu); th.style.left = (fu ? Math.max(11, Math.min(89, pct)) : pct) + '%';
    if (fu) { const ti = $('.ti', th); const f = typeof fu === 'string' ? { url: fu, pos: 'center', size: 'cover' } : fu; const bg = 'url("' + f.url + '")'; if (ti._bg !== bg) { ti.style.backgroundImage = bg; ti._bg = bg; } ti.style.backgroundPosition = f.pos; ti.style.backgroundSize = f.size; }
    PLAYER.seekEl.classList.toggle('scrub', PLAYER.scrub != null);
    $('.tp', o).textContent = fmtTime(PLAYER.pos);
    $('.tr', o).textContent = PLAYER.dur ? '−' + fmtTime(PLAYER.dur - PLAYER.pos) : '';
    const end = new Date(Date.now() + Math.max(0, PLAYER.dur - PLAYER.pos));
    $('.clock', o).innerHTML = clock() + (PLAYER.dur ? '<small>Ende um ' + clock(end) + '</small>' : '');
  },
  loading(on) { const b = $('#osd .buffer'); if (b) b.classList.toggle('hidden', !on); },
  flash(what) { const b = $('#osd .big-state'); if (!b) return; b.innerHTML = ic(what); b.classList.add('on'); clearTimeout(PLAYER._fl); PLAYER._fl = setTimeout(() => b.classList.remove('on'), 700); },
  showOsd(focusSeek) {
    const o = $('#osd'); if (!o) return;
    o.classList.add('show'); PLAYER.osdOn = true;
    const c = $('#osd .ctrl'); if (c) PLAYER.fitControls(c);
    if (focusSeek || !NAV.cur || !o.contains(NAV.cur)) NAV.focus(PLAYER.seekEl);
    PLAYER.hideOsdSoon();
  },
  hideOsdSoon(ms) { clearTimeout(PLAYER.osdTimer); PLAYER.osdTimer = setTimeout(() => { if (PLAYER.playing && PLAYER.scrub == null && !$('#layer .modal') && !$('.plobby') && !$('.reactbar')) PLAYER.hideOsd(); }, ms || 4500); },
  hideOsd() { const o = $('#osd'); if (!o) return; o.classList.remove('show'); PLAYER.osdOn = false; const keepUi = $('#osd .upnext .f, #osd .skipper'); if (keepUi) NAV.focus(keepUi); else { if (NAV.cur) NAV.cur.classList.remove('focused'); NAV.cur = null; } },
  navRoot() { return $('#osd'); },
  chooseAudio() {
    const auds = (PLAYER.info.src.MediaStreams || []).filter(x => x.Type === 'Audio');
    UI.choose('Tonspur', auds.map(a => ({ label: a.DisplayTitle || langName(a.Language) || ('Spur ' + a.Index), sub: (a.Codec || '').toUpperCase(), value: a.Index, sel: a.Index === PLAYER.audioIndex }))).then(async (v) => {
      if (v == null || v === PLAYER.audioIndex) return;
      PLAYER.audioIndex = v;
      const a = auds.find(x => x.Index === v); if (a && a.Language) PLAYER.rememberTrack('a', a.Language.toLowerCase());
      if (PLAYER.info.method === 'Transcode') { PLAYER.loading(true); await PLAYER.load(PLAYER.pos); } else PLAYER.applyAudioTrack();
      PLAYER.renderControls();
    });
  },
  chooseSub() {
    const subs = (PLAYER.info.src.MediaStreams || []).filter(x => x.Type === 'Subtitle');
    const opts = [{ label: 'Aus', value: -1, sel: PLAYER.subIndex == null || PLAYER.subIndex < 0 }].concat(subs.map(s => ({ label: s.DisplayTitle || langName(s.Language) || ('Spur ' + s.Index), sub: (s.IsExternal ? 'extern · ' : '') + (s.Codec || '').toUpperCase(), value: s.Index, sel: s.Index === PLAYER.subIndex })));
    UI.choose('Untertitel', opts).then(async (v) => {
      if (v == null || v === PLAYER.subIndex) return;
      PLAYER.subIndex = v; PLAYER.loading(true);
      { const x = subs.find(y => y.Index === v); PLAYER.rememberTrack('s', v < 0 ? 'off' : ((x && x.Language) || 'ger').toLowerCase()); }
      const wasPlaying = PLAYER.playing;
      await PLAYER.load(PLAYER.pos, { paused: !wasPlaying });
    });
  },
  /** Anzeige für den Qualitäts-Knopf: Auto, Original oder die gewählte Grenze */
  qualityLabel() {
    if (PLAYER.tmpBitrate) return PLAYER.tmpBitrate >= 1000000 ? Math.round(PLAYER.tmpBitrate / 1000000) + ' Mbit' : 'Niedrig';
    const v = PLAYER.info && (PLAYER.info.src.MediaStreams || []).find(x => x.Type === 'Video');
    const r = v ? (v.Width >= 3200 || v.Height >= 1700 ? '4K' : v.Height >= 1000 || v.Width >= 1800 ? '1080p' : v.Height >= 700 ? '720p' : 'SD') : '';
    return r || 'Auto';
  },
  chooseQuality() {
    const cur = PLAYER.tmpBitrate || 0, info = PLAYER.info;
    const how = !info ? '' : info.method === 'Transcode' ? 'Der Server wandelt gerade um.' : 'Läuft gerade in Originalqualität (direkt).';
    const opts = [{ label: '✨ Automatisch (beste Qualität)', value: 0 }, { label: '4K · bis 40 Mbit/s', value: 40000000 }, { label: '1080p hoch · 20 Mbit/s', value: 20000000 },
      { label: '1080p · 10 Mbit/s', value: 10000000 }, { label: '720p · 6 Mbit/s', value: 6000000 }, { label: '720p sparsam · 3 Mbit/s', value: 3000000 }, { label: '480p · 1,5 Mbit/s (mobil)', value: 1500000 }]
      .map(o => Object.assign(o, { sel: o.value === cur }));
    UI.choose('Wiedergabequalität', opts, how + ' Eine feste Stufe lässt den Server umwandeln – gut bei Ruckeln oder unterwegs.').then(async v => {
      if (v == null || +v === cur) return;
      PLAYER.tmpBitrate = +v; PLAYER.fallback = !!+v;
      PLAYER.loading(true); await PLAYER.load(PLAYER.pos);
      UI.toast(+v ? 'Qualität: ' + opts.find(o => o.value === +v).label : 'Qualität: automatisch', { icon: '🎞️' });
      PLAYER.renderControls();
    });
  },
  /** Kleine Statusanzeige auf dem „Mehr“-Knopf (was gerade aktiv ist) */
  moreState() {
    const a = [];
    if (HUD.night) a.push('🌙');
    if (HUD.clockOn) a.push('🕒');
    if (TICKER.on) a.push('📰');
    if (HUD.at) a.push('⏱ ' + HUD.left());
    const sl = PLAYER.sleep; if (sl) a.push('💤 ' + (sl.end ? 'Ende' : Math.max(1, Math.ceil((sl.at - Date.now()) / 60000)) + ' Min.'));
    return a.join(' ');
  },
  chooseMore() {
    const sl = PLAYER.sleep;
    const opts = [
      { label: (HUD.night ? '✅' : '⬜') + ' 🌙 Nachtmodus – Stimmen deutlicher, laute Stellen leiser', value: 'night' },
      { label: (HUD.clockOn ? '✅' : '⬜') + ' 🕒 Uhr unten links' + (TICKER.on ? ' (bei Ticker im Laufband)' : ''), value: 'clock' },
      { label: (TICKER.on ? '✅' : '⬜') + ' 📰 Nachrichtenticker', value: 'ticker' },
      { label: '📰 Ticker-Themen … (' + TICKER.cats.map(k => TICKER.FEEDS[k].label).join(', ') + ')', value: 'tickercats' },
      { label: '⏱ Timer' + (HUD.at ? ' (noch ' + HUD.left() + ')' : ' …'), value: 'timer' },
      { label: '💤 Einschlaf-Timer' + (sl ? ' (' + (sl.end ? 'am Ende' : 'noch ' + Math.max(1, Math.ceil((sl.at - Date.now()) / 60000)) + ' Min.') + ')' : ' …'), value: 'sleep' },
      { label: 'ⓘ Infos zum Titel', value: 'info' },
    ];
    UI.choose('Mehr', opts).then(v => {
      if (v === 'night') { HUD.setNight(!HUD.night); PLAYER.renderControls(); }
      else if (v === 'clock') { HUD.setClock(!HUD.clockOn); PLAYER.renderControls(); }
      else if (v === 'timer') HUD.choose();
      else if (v === 'ticker') { TICKER.set(!TICKER.on); PLAYER.renderControls(); }
      else if (v === 'tickercats') TICKER.chooseCats();
      else if (v === 'sleep') PLAYER.chooseSleep();
      else if (v === 'info') PLAYER.showInfo();
    });
  },
  chooseSleep() {
    const sl = PLAYER.sleep;
    UI.choose('Einschlaf-Timer', [{ label: 'Aus', value: 0, sel: !sl }, { label: '15 Minuten', value: 15 }, { label: '30 Minuten', value: 30 }, { label: '45 Minuten', value: 45 }, { label: '60 Minuten', value: 60 }, { label: '90 Minuten', value: 90 },
      { label: PLAYER.item && PLAYER.item.Type === 'Episode' ? 'Am Ende dieser Folge' : 'Am Ende des Films', value: -1, sel: !!(sl && sl.end) }], 'Danach wird es leiser und die Wiedergabe stoppt.').then(v => {
      if (v == null) return;
      PLAYER.sleep = v === 0 ? null : v < 0 ? { end: true } : { at: Date.now() + v * 60000 };
      if (v) UI.toast(v < 0 ? 'Stoppt am Ende' : 'Stoppt in ' + v + ' Minuten', { icon: '💤' });
      PLAYER.renderControls();
    });
  },
  checkSleep() {
    const sl = PLAYER.sleep; if (!sl || !sl.at) return;
    const left = sl.at - Date.now();
    if (left <= 0) { PLAYER.sleep = null; ADAPTER.volume(1); UI.toast('Gute Nacht! 🌙', { icon: '💤' }); PLAYER.stop('sleep'); return; }
    if (left < 10000) ADAPTER.volume(Math.max(0.05, left / 10000));
    if (PLAYER.osdOn && Math.floor(left / 60000) !== PLAYER._sleepMin) { PLAYER._sleepMin = Math.floor(left / 60000); PLAYER.renderControls(); }
  },
  showInfo() {
    const i = PLAYER.info; if (!i) return; const st = i.src.MediaStreams || [];
    const v = st.find(x => x.Type === 'Video') || {}; const a = st.find(x => x.Index === PLAYER.audioIndex) || {};
    const m = { DirectPlay: 'Direkt (Originaldatei)', DirectStream: 'Direkt-Stream', Transcode: 'Umwandlung durch den Server' }[i.method];
    UI.alert(PLAYER.item.Name, 'Wiedergabe: ' + m + '\nVideo: ' + (v.DisplayTitle || v.Codec || '–') + '\nTon: ' + (a.DisplayTitle || a.Codec || '–') + '\nContainer: ' + (i.src.Container || '–') + (i.src.Bitrate ? '\nBitrate: ' + Math.round(i.src.Bitrate / 100000) / 10 + ' Mbit/s' : ''));
  },

  // ---------- Tasten im Player ----------
  key(k, repeat) {
    if (PLAYER.party && PARTY.key(k)) return;
    const o = $('#osd'); const inOsd = PLAYER.osdOn;
    const focusInOverlay = NAV.cur && o.contains(NAV.cur) && !NAV.cur.closest('.foot');
    if (k === 'back') {
      if (PLAYER.scrub != null) { PLAYER.scrub = null; PLAYER.renderTime(); return; }
      if (focusInOverlay && NAV.cur.closest('.upnext')) { clearInterval(PLAYER.upNextT); NAV.cur.closest('.upnext').remove(); NAV.cur = null; return; }
      if (inOsd && PLAYER.playing) { PLAYER.hideOsd(); return; }
      PLAYER.stop('user'); return;
    }
    if (k === 'playpause' || k === 'play' || k === 'pause') { if (k === 'play') PLAYER.play(true); else if (k === 'pause') PLAYER.pause(true); else PLAYER.toggle(); return; }
    if (k === 'stop') { PLAYER.stop('user'); return; }
    if (k === 'ff' || k === 'rew') { PLAYER.showOsd(true); PLAYER.scrubBy(k === 'ff' ? 1 : -1, repeat, true); return; }
    if (k === 'next' && PLAYER.nextItem) { PLAYER.playNext(); return; }
    if (!inOsd && !focusInOverlay) {
      if (k === 'left' || k === 'right') { PLAYER.showOsd(true); PLAYER.scrubBy(k === 'right' ? 1 : -1, repeat); return; }
      if (k === 'ok') { PLAYER.toggle(); return; }
      if (k === 'menu' && PLAYER.party) { PARTY.reactBar(); return; }
      PLAYER.showOsd(true); return;
    }
    PLAYER.hideOsdSoon(6000);
    if (NAV.cur === PLAYER.seekEl && (k === 'left' || k === 'right')) { PLAYER.scrubBy(k === 'right' ? 1 : -1, repeat); return; }
    if (k === 'ok') { if (PLAYER.scrub != null) { PLAYER.commitScrub(); return; } if (NAV.cur && NAV.cur._ok) NAV.cur._ok(); return; }
    if (k === 'up' && NAV.cur === PLAYER.seekEl) { const sk = $('#osd .skipper'); if (sk) NAV.focus(sk); return; }
    if (['up', 'down', 'left', 'right'].includes(k)) NAV.move(k);
  },
  scrubBy(dir, repeat, big) {
    const step = big ? 30000 : (repeat > 24 ? 120000 : repeat > 10 ? 60000 : repeat > 3 ? 30000 : 10000);
    PLAYER.scrub = Math.max(0, Math.min(PLAYER.dur - 1000, (PLAYER.scrub != null ? PLAYER.scrub : PLAYER.pos) + dir * step));
    PLAYER.renderTime();
    clearTimeout(PLAYER.scrubT); PLAYER.scrubT = setTimeout(() => PLAYER.commitScrub(), TRICK.ts ? 1600 : 900);
  },
  commitScrub() { clearTimeout(PLAYER.scrubT); if (PLAYER.scrub == null) return; const t = PLAYER.scrub; PLAYER.scrub = null; PLAYER.seekTo(t, true); PLAYER.hideOsdSoon(); },
};

const LANGS = { ger: 'Deutsch', deu: 'Deutsch', de: 'Deutsch', eng: 'Englisch', en: 'Englisch', fre: 'Französisch', fra: 'Französisch', fr: 'Französisch', spa: 'Spanisch', es: 'Spanisch', ita: 'Italienisch', it: 'Italienisch',
  tur: 'Türkisch', tr: 'Türkisch', pol: 'Polnisch', rus: 'Russisch', jpn: 'Japanisch', ja: 'Japanisch', kor: 'Koreanisch', dut: 'Niederländisch', nld: 'Niederländisch', dan: 'Dänisch', swe: 'Schwedisch', nor: 'Norwegisch', und: 'Unbekannt' };
function langName(l) { return l ? (LANGS[String(l).toLowerCase()] || String(l).toUpperCase()) : ''; }
window.PLAYER = PLAYER; window.ADAPTER = ADAPTER;

// ---------------------------------------------------------------- Uhr & Timer (unten links, im OSD schaltbar)
const HUD = {
  clockOn: false, at: 0, mins: 0, iv: 0, night: false,
  init() { try { HUD.clockOn = !!STORE.get('hud_clock', false); HUD.night = !!STORE.get('night_mode', false); } catch (e) {} ADAPTER.night(HUD.night); if (!HUD.iv) HUD.iv = setInterval(HUD.tick, 1000); HUD.tick(); },
  setClock(on) { HUD.clockOn = on; try { STORE.set('hud_clock', on); } catch (e) {} UI.toast(on ? 'Uhr wird unten links angezeigt' : 'Uhr ausgeblendet', { icon: '🕒' }); HUD.tick(); },
  setNight(on) {
    HUD.night = on; try { STORE.set('night_mode', on); } catch (e) {} ADAPTER.night(on);
    UI.toast(on ? 'Nachtmodus an: Stimmen deutlicher, laute Stellen gedämpft' : 'Nachtmodus aus', { icon: on ? '🌙' : '🔊', ms: 3500 });
  },
  left() { const s = Math.max(0, Math.ceil((HUD.at - Date.now()) / 1000)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); },
  choose() {
    const opts = [{ label: 'Aus', value: 0, sel: !HUD.at }].concat([5, 10, 15, 20, 30, 45, 60, 90, 120].map(m => ({ label: m + ' Minuten', value: m, sel: HUD.at && HUD.mins === m })));
    UI.choose('Timer', opts, 'Läuft unten links mit. Wenn er abläuft, gibt es einen Ton und die Wiedergabe hält an.').then(v => {
      if (v == null) return;
      HUD.at = v ? Date.now() + v * 60000 : 0; HUD.mins = v;
      if (v) UI.toast('Timer läuft: ' + v + ' Minuten', { icon: '⏱️' });
      HUD.tick(); if (window.PLAYER && PLAYER.active) PLAYER.renderControls();
    });
  },
  beep() {
    try { const A = window.AudioContext || window.webkitAudioContext; if (!A) return; const c = new A();
      [0, .35, .7].forEach(t => { const o = c.createOscillator(), g = c.createGain(); o.frequency.value = 880; o.connect(g); g.connect(c.destination);
        g.gain.setValueAtTime(0, c.currentTime + t); g.gain.linearRampToValueAtTime(.35, c.currentTime + t + .02); g.gain.linearRampToValueAtTime(0, c.currentTime + t + .28); o.start(c.currentTime + t); o.stop(c.currentTime + t + .3); });
      setTimeout(() => c.close(), 1500); } catch (e) {}
  },
  done() {
    HUD.at = 0; HUD.beep();
    if (window.PLAYER && PLAYER.active && PLAYER.playing) PLAYER.toggle();
    UI.alert('⏱️ Timer abgelaufen', 'Deine ' + HUD.mins + ' Minuten sind um.' + (window.PLAYER && PLAYER.active ? ' Die Wiedergabe ist angehalten.' : ''));
    if (window.PLAYER && PLAYER.active) PLAYER.renderControls();
  },
  tick() {
    if (HUD.at && Date.now() >= HUD.at) HUD.done();
    const el = document.getElementById('hud'); if (!el) return;
    if (!el._c) {   // feste Bausteine: Uhr, Timer, Ticker (der Ticker wird nie neu aufgebaut, sonst springt das Laufband)
      el.innerHTML = '<span class="c"></span><span class="t"></span><div class="bar"><div class="tkc"><b></b><small></small></div><div class="tk"><div class="tkin"></div></div><div class="tkl">midnox<i>NEWS</i></div></div>';
      el._c = el.querySelector('.c'); el._t = el.querySelector('.t'); el._k = el.querySelector('.tk'); el._bar = el.querySelector('.bar');
      el._tc = el.querySelector('.tkc b'); el._td = el.querySelector('.tkc small');
    }
    const tk = TICKER.on && TICKER.ready();
    const on = HUD.clockOn || HUD.at || tk;
    el.classList.toggle('on', !!on); el.classList.toggle('wide', !!tk);
    document.documentElement.classList.toggle('ticker', !!tk && !!on);
    // Mit Ticker: die Uhr sitzt fest im Laufband, die einzelne Uhr unten links wird ausgeblendet (Einstellung bleibt erhalten)
    const solo = HUD.clockOn && !tk;
    el._c.style.display = solo ? '' : 'none'; if (solo) { const c = clock(); if (el._c.textContent !== c) el._c.textContent = c; }
    if (tk) { const c = clock(), n = new Date(), d = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'][n.getDay()] + ' ' + String(n.getDate()).padStart(2, '0') + '.' + String(n.getMonth() + 1).padStart(2, '0') + '.';
      if (el._tc.textContent !== c) el._tc.textContent = c; if (el._td.textContent !== d) el._td.textContent = d; }
    el._t.style.display = HUD.at ? '' : 'none';
    if (HUD.at) { const ls = (HUD.at - Date.now()) / 1000; el._t.textContent = '⏱ ' + HUD.left(); el._t.classList.toggle('urgent', ls <= 60); }
    el._bar.style.display = tk ? '' : 'none';
    if (TICKER.on) TICKER.pump(el._k);
  },
};

// ---------------------------------------------------------------- Nachrichtenticker (tagesschau, sportschau, NDR, rbb24)
const TICKER = {
  FEEDS: {
    inland: { label: 'Inland', url: 'https://www.tagesschau.de/inland/index~rss2.xml' },
    ausland: { label: 'Ausland', url: 'https://www.tagesschau.de/ausland/index~rss2.xml' },
    sport: { label: 'Sport', url: 'https://www.sportschau.de/index~rss2.xml' },
    sh: { label: 'Schleswig-Holstein', url: 'https://www.ndr.de/nachrichten/schleswig-holstein/index-rss.xml' },
    hh: { label: 'Hamburg', url: 'https://www.ndr.de/nachrichten/hamburg/index-rss.xml' },
    han: { label: 'Hannover', url: 'https://www.ndr.de/nachrichten/niedersachsen/hannover_weser-leinegebiet/index-rss.xml' },
    ber: { label: 'Berlin', url: 'https://www.rbb24.de/aktuell/index.xml/feed=rss.xml' },
    h96: { label: 'Hannover 96', url: 'https://newsfeed.kicker.de/team/hannover-96', must: /Hannover|\b96\b/ },
    fcb: { label: 'FC Bayern', url: 'https://newsfeed.kicker.de/team/fc-bayern-muenchen', must: /Bayern|\bFCB\b/ },
    wetter: { label: 'Wetter' },
    markt: { label: 'Börse' },
  },
  ORTE: { bs: ['Bad Schwartau', 53.919, 10.698], hl: ['Lübeck', 53.866, 10.686], hh: ['Hamburg', 53.551, 9.994], ki: ['Kiel', 54.323, 10.123], h: ['Hannover', 52.376, 9.732], b: ['Berlin', 52.520, 13.405] },
  QUOTES: [['^GDAXI', 'DAX', '', 0], ['BZ=F', 'Brent-Öl', ' $', 2], ['GC=F', 'Gold', ' $', 0], ['EURUSD=X', 'Euro/Dollar', '', 4]],
  WMO: { 0: ['☀️', 'sonnig'], 1: ['🌤️', 'überwiegend sonnig'], 2: ['⛅', 'teils bewölkt'], 3: ['☁️', 'bewölkt'], 45: ['🌫️', 'Nebel'], 48: ['🌫️', 'Reifnebel'], 51: ['🌦️', 'Nieselregen'], 53: ['🌦️', 'Nieselregen'], 55: ['🌧️', 'starker Niesel'],
    56: ['🌧️', 'gefrierender Niesel'], 57: ['🌧️', 'gefrierender Niesel'], 61: ['🌧️', 'leichter Regen'], 63: ['🌧️', 'Regen'], 65: ['🌧️', 'starker Regen'], 66: ['🌧️', 'Eisregen'], 67: ['🌧️', 'Eisregen'],
    71: ['🌨️', 'leichter Schnee'], 73: ['🌨️', 'Schnee'], 75: ['❄️', 'starker Schnee'], 77: ['🌨️', 'Schneegriesel'], 80: ['🌦️', 'Schauer'], 81: ['🌧️', 'Schauer'], 82: ['⛈️', 'heftige Schauer'], 85: ['🌨️', 'Schneeschauer'], 86: ['🌨️', 'Schneeschauer'],
    95: ['⛈️', 'Gewitter'], 96: ['⛈️', 'Gewitter mit Hagel'], 99: ['⛈️', 'Gewitter mit Hagel'] },
  /** Klick-Köder und Service-Meldungen erkennen (Fragen, Tipps, Öffnungszeiten, Überblicke, Liveblogs …) */
  bad(t) {
    if (!t || t.length < 12) return true;
    if (/\?\s*["“”»«']?\s*$/.test(t)) return true;
    const parts = [t].concat(t.split(/:\s+|\s[-–]\s/).slice(1));
    const W = /^(so|wie|was|wo|wann|warum|wieso|weshalb|welche[rsmn]?|wer|wen|wem|diese[rsmn]?|das sind|hier|alles|alle|fünf|sechs|sieben|acht|neun|zehn|\d+)\b/i;
    if (parts.some(x => W.test(x.trim()))) return true;
    return /tipps?\b|öffnungszeit|geöffnet|einkaufen|einkaufsmöglich|im überblick|überblick|aktuell:|nachrichten im|liveblog|live-?ticker|\blive\b|\bquiz|podcast|video|bilder|fotos|bildergalerie|rezept|gewinnspiel|verlosung|ausflugs?tipp|veranstaltung|termine\b|programm\b|kommentar|meinung|interview|alles wichtige|müssen sie wissen|wissen müssen|so läuft|zeitplan|ratgeber|service|checkliste|newsletter|ranking|die besten|die schönsten|kurios|rückblick|nachrichten aus|(fußball|sport)?jahr 20\d\d\b|des jahres\b/i.test(t);
  },
  num(v, d) { return Number(v).toLocaleString('de-DE', { minimumFractionDigits: d, maximumFractionDigits: d }); },
  chg(p) { const up = p >= 0; return '<i class="' + (up ? 'up' : 'dn') + '">' + (up ? '▲ +' : '▼ −') + TICKER.num(Math.abs(p), 1) + ' %</i>'; },
  async getJson(url) { const r = await NET.request('GET', url, { Accept: 'application/json', 'User-Agent': 'Mozilla/5.0' }, null, 15000); if (r.status >= 400) throw new Error(r.status); return JSON.parse(r.text); },
  async wetter() {
    const o = TICKER.ORTE[TICKER.ort] || TICKER.ORTE.bs;
    const d = await TICKER.getJson('https://api.open-meteo.com/v1/forecast?latitude=' + o[1] + '&longitude=' + o[2] + '&current=temperature_2m,weather_code,wind_speed_10m&daily=temperature_2m_max,temperature_2m_min,weather_code,precipitation_probability_max&timezone=Europe%2FBerlin&forecast_days=2');
    const w = c => TICKER.WMO[c] || ['🌡️', ''], c = d.current, dd = d.daily, r = v => Math.round(v);
    const now = w(c.weather_code), mo = w(dd.weather_code[1]);
    return '<em>' + esc(o[0]) + ': ' + now[0] + ' ' + r(c.temperature_2m) + ' °C, ' + now[1] + ', Wind ' + r(c.wind_speed_10m) + ' km/h · heute ' + r(dd.temperature_2m_min[0]) + ' bis ' + r(dd.temperature_2m_max[0]) + ' °C, Regen ' + (dd.precipitation_probability_max[0] || 0) + ' %'
      + ' · morgen ' + mo[0] + ' ' + r(dd.temperature_2m_min[1]) + ' bis ' + r(dd.temperature_2m_max[1]) + ' °C</em>';
  },
  async markt() {
    const parts = [];
    try { const c = await TICKER.getJson('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,ethereum,ripple&vs_currencies=eur&include_24hr_change=true');
      [['bitcoin', 'Bitcoin', 0], ['ethereum', 'Ethereum', 0], ['ripple', 'XRP', 3]].forEach(([id, n, dg]) => { const x = c[id]; if (x) parts.push('<em>' + n + ' ' + TICKER.num(x.eur, dg) + ' € ' + TICKER.chg(x.eur_24h_change || 0) + '</em>'); }); } catch (e) {}
    await Promise.all(TICKER.QUOTES.map(async (q, i) => {
      try { const res = (await TICKER.getJson('https://query1.finance.yahoo.com/v8/finance/chart/' + encodeURIComponent(q[0]) + '?range=5d&interval=1d')).chart.result[0], m = res.meta;
        // Vortages-Schluss aus den Tageskursen (der vorletzte Tag mit Kurs)
        const cl = (((res.indicators || {}).quote || [])[0] || {}).close || []; const ok = cl.filter(v => v != null);
        const pc = ok.length >= 2 ? ok[ok.length - 2] : (m.previousClose || 0); const p = pc ? (m.regularMarketPrice / pc - 1) * 100 : 0;
        parts[100 + i] = '<em>' + q[1] + ' ' + TICKER.num(m.regularMarketPrice, q[3]) + q[2] + ' ' + (pc ? TICKER.chg(p) : '') + '</em>'; } catch (e) {}
    }));
    const order = [100, 0, 2, 101, 102, 1, 103]; const out = order.map(i => parts[i]).filter(Boolean);
    return out.length ? out.join('<em class="sep">·</em>') : '';
  },
  on: false, cats: null, items: [], at: 0, busy: false, pend: null, shown: '', ort: 'bs',
  init() {
    try { TICKER.on = !!STORE.get('ticker_on', false); TICKER.cats = STORE.get('ticker_cats', null); TICKER.ort = STORE.get('ticker_ort', 'bs'); } catch (e) {}
    if (!Array.isArray(TICKER.cats) || !TICKER.cats.length) TICKER.cats = Object.keys(TICKER.FEEDS);
    try { if (!STORE.get('ticker_v2', false)) { ['wetter', 'markt'].forEach(k => { if (!TICKER.cats.includes(k)) TICKER.cats.push(k); }); STORE.set('ticker_v2', true); } } catch (e) {}
    try { if (!STORE.get('ticker_v3', false)) { ['h96', 'fcb'].forEach(k => { if (!TICKER.cats.includes(k)) TICKER.cats.push(k); }); STORE.set('ticker_v3', true); } } catch (e) {}
    TICKER.cats = Object.keys(TICKER.FEEDS).filter(k => TICKER.cats.includes(k));
    if (TICKER.on) TICKER.load();
  },
  ready() { return TICKER.items.length > 0; },
  set(on) {
    TICKER.on = on; try { STORE.set('ticker_on', on); } catch (e) {}
    UI.toast(on ? 'Nachrichtenticker an – unten im Bild' : 'Nachrichtenticker aus', { icon: '📰' });
    if (on) TICKER.load(true); HUD.tick();
  },
  async load(force) {
    if (TICKER.busy || (!force && Date.now() - TICKER.at < 10 * 60000)) return;
    TICKER.busy = true;
    const per = {};
    await Promise.all(TICKER.cats.filter(k => TICKER.FEEDS[k]).map(async k => {
      try {
        if (k === 'wetter' || k === 'markt') { const hh = await TICKER[k](); if (hh) per[k] = [{ h: hh }]; return; }
        const r = await NET.request('GET', TICKER.FEEDS[k].url, { Accept: 'application/rss+xml, application/xml, text/xml' }, null, 15000);
        if (r.status >= 400 || !r.text) return;
        const doc = new DOMParser().parseFromString(r.text, 'text/xml');
        const F = TICKER.FEEDS[k], clean = v => String(v || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        per[k] = [...doc.querySelectorAll('item')].map(it => {
          const t = clean((it.querySelector('title') || {}).textContent), d = clean((it.querySelector('description') || {}).textContent);
          if (F.must && !F.must.test(t + ' ' + d)) return null;
          if (!TICKER.bad(t)) return { t };
          // Frage-Überschrift („Was bedeutet …?“): stattdessen den sachlichen ersten Satz nehmen – Listen, Tipps & Co. fliegen ganz raus
          if (!/\?\s*["“”»«']?\s*$/.test(t)) return null;
          const s1 = (d.match(/^.{40,170}?[^\d\s][.!](?=\s|$)/) || [])[0];
          return s1 && !TICKER.bad(s1) ? { t: s1 } : null;
        }).filter(Boolean).slice(0, 6);
      } catch (e) {}
    }));
    TICKER.busy = false; TICKER.at = Date.now();
    // abwechselnd mischen: Inland, Sport, Hamburg, … – damit jedes Thema regelmäßig drankommt
    const out = [], keys = TICKER.cats.filter(k => per[k] && per[k].length); let i = 0, any = true;
    while (any) { any = false; for (const k of keys) { const x = per[k][i]; if (x) { out.push(Object.assign({ k }, x)); any = true; } } i++; }
    if (out.length) TICKER.items = out;
    HUD.tick();
  },
  html() { return TICKER.items.map(x => '<b class="cat k-' + x.k + '">' + esc(TICKER.FEEDS[x.k].label) + '</b>' + (x.h || '<em>' + esc(x.t) + '</em>')).join(''); },
  /** Laufband füllen; neue Meldungen erst übernehmen, wenn eine Runde durch ist (kein Springen) */
  pump(box) {
    if (Date.now() - TICKER.at > 10 * 60000) TICKER.load();
    const inner = box.firstChild; if (!inner || !TICKER.items.length) return;
    TICKER.speed(inner);
    const h = TICKER.html();
    if (!TICKER.shown) { TICKER.apply(inner, h); return; }
    if (h !== TICKER.shown) TICKER.pend = h;
    if (!inner._it) { inner._it = true; inner.addEventListener('animationiteration', () => { if (TICKER.pend) { const p = TICKER.pend; TICKER.pend = null; TICKER.apply(inner, p); } }); }
  },
  apply(inner, h) {
    TICKER.shown = h; inner.innerHTML = h + h;   // doppelt für eine nahtlose Schleife
    inner._durOk = false; TICKER.speed(inner);
  },
  /** Tempo aus der echten Breite – erst messen, wenn das Band sichtbar ist (unsichtbar ist die Breite 0 → sonst rast es) */
  speed(inner) {
    if (inner._durOk) return;
    const w = inner.scrollWidth / 2; if (!w || !inner.offsetParent) return;
    const px = parseFloat(getComputedStyle(document.documentElement).fontSize) || 10;
    const chars = (inner.textContent || '').length / 2;
    inner.style.animationDuration = Math.max(20, w / (px * 7), chars * 0.16) + 's';   // ca. 7rem/s, mindestens ~6 Zeichen pro Sekunde
    inner.style.animationName = 'none'; void inner.offsetWidth; inner.style.animationName = '';
    inner._durOk = true;
  },
  chooseCats() {
    const opts = Object.keys(TICKER.FEEDS).map(k => ({ label: (TICKER.cats.includes(k) ? '✅ ' : '⬜ ') + TICKER.FEEDS[k].label, value: k }));
    opts.push({ label: '📍 Wetter-Ort: ' + (TICKER.ORTE[TICKER.ort] || TICKER.ORTE.bs)[0] + ' …', value: '_ort' });
    opts.push({ label: '✔️ Fertig', value: '_ok', sel: true });
    UI.choose('📰 Ticker-Themen', opts, 'Antippen zum An- und Abwählen. Quellen: tagesschau, sportschau, NDR, rbb24, kicker, Open-Meteo, CoinGecko und Yahoo Finance. Lockvogel- und Service-Meldungen werden ausgefiltert.').then(v => {
      if (v == null || v === '_ok') { TICKER.load(true); return; }
      if (v === '_ort') {
        UI.choose('📍 Wetter-Ort', Object.keys(TICKER.ORTE).map(k => ({ label: TICKER.ORTE[k][0], value: k, sel: k === TICKER.ort }))).then(o => {
          if (o) { TICKER.ort = o; try { STORE.set('ticker_ort', o); } catch (e) {} }
          TICKER.chooseCats();
        });
        return;
      }
      const i = TICKER.cats.indexOf(v); if (i >= 0) { if (TICKER.cats.length > 1) TICKER.cats.splice(i, 1); } else TICKER.cats.push(v);
      TICKER.cats = Object.keys(TICKER.FEEDS).filter(k => TICKER.cats.includes(k));
      try { STORE.set('ticker_cats', TICKER.cats); } catch (e) {}
      TICKER.chooseCats();
    });
  },
};
window.TICKER = TICKER;
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', () => { TICKER.init(); HUD.init(); }); else { TICKER.init(); HUD.init(); }
