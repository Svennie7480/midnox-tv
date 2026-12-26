// midnox Media – Szenen teilen: Ausschnitt aus Film/Folge an Freunde schicken (in der App, per QR/WhatsApp-Link)
'use strict';

const SCENE = {
  pend: null,
  mmss(sec) { sec = Math.max(0, Math.round(sec)); const h = Math.floor(sec / 3600), m = Math.floor(sec / 60) % 60, s = sec % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(s).padStart(2, '0'); },
  sub(it) { return it.Type === 'Episode' ? (it.SeriesName || '') + ' · S' + (it.ParentIndexNumber || 0) + ' F' + (it.IndexNumber || 0) + (it.Name ? ' – ' + it.Name : '') : ''; },

  /** Untertitel-Zeile aus dem Ausschnitt (die zuletzt gesprochene vor dem Moment) */
  quote(s, e, at) {
    const L = (PLAYER.cueLog || []).filter(c => c.t >= s * 1000 - 1500 && c.t <= e * 1000 + 500 && c.text.length > 3);
    if (!L.length) return '';
    const before = L.filter(c => c.t <= at * 1000 + 500); const c = (before.length ? before : L)[(before.length ? before : L).length - 1];
    return c.text.length > 158 ? c.text.slice(0, 155) + '…' : c.text;
  },

  /** Standbild aus den Spul-Vorschaubildern als kleines JPEG */
  async frame(ms) {
    try {
      const f = TRICK.frame(ms); if (!f) return '';
      const url = typeof f === 'string' ? f : f.url; if (!url) return '';
      const img = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = url; setTimeout(no, 4000); });
      const cv = document.createElement('canvas'); let sx = 0, sy = 0, sw = img.width, sh = img.height;
      if (typeof f !== 'string' && f.size) {   // Jellyfin: Kachel aus dem Raster schneiden
        const [cw, rh] = f.size.split(' ').map(v => parseFloat(v) / 100); const [px, py] = f.pos.split(' ').map(v => parseFloat(v) / 100);
        sw = img.width / cw; sh = img.height / rh; sx = (img.width - sw) * px; sy = (img.height - sh) * py;
      }
      const W = Math.min(640, Math.round(sw * 2)); cv.width = W; cv.height = Math.round(W * sh / sw);
      const x = cv.getContext('2d'); x.imageSmoothingQuality = 'high'; x.drawImage(img, sx, sy, sw, sh, 0, 0, cv.width, cv.height);
      return cv.toDataURL('image/jpeg', 0.82);
    } catch (e) { return ''; }
  },

  async share() {
    if (!PLAYER.active || !PLAYER.item) return;
    if (!COMM.ok) {   // nicht gleich aufgeben: sofort neu verbinden
      try { const r = await COMM.call('hello'); COMM.me = r.me; COMM.ok = true; COMM.err = ''; }
      catch (e) { UI.alert('Szene teilen', 'Der Community-Server antwortet gerade nicht' + (e && e.message ? ' (' + e.message + ')' : '') + '. Bitte gleich noch einmal versuchen.'); return; }
    }
    const it = PLAYER.item, at = Math.floor(PLAYER.pos / 1000), dur = Math.floor((PLAYER.dur || 0) / 1000) || at + 120;
    const wasPlaying = PLAYER.playing; if (wasPlaying) ADAPTER.pause();
    const len = await UI.choose('🎬 Szene teilen', [
      { label: 'Die letzten 30 Sekunden', value: 'b30', sel: true },
      { label: 'Die letzten 60 Sekunden', value: 'b60' },
      { label: 'Die letzten 2 Minuten', value: 'b120' },
      { label: 'Ab hier 30 Sekunden', value: 'f30' },
      { label: 'Ab hier 60 Sekunden', value: 'f60' },
    ], 'Welcher Ausschnitt? Gerade bist du bei ' + SCENE.mmss(at) + '.');
    if (len == null) { if (wasPlaying) ADAPTER.resume(); return; }
    const n = +len.slice(1), fwd = len[0] === 'f';
    const s = fwd ? at : Math.max(0, at - n), e = fwd ? Math.min(dur, at + n) : at;

    let users = [];
    try { users = ((await COMM.call('online')).list || []).filter(u => u.id !== EMBY.user.id); } catch (e2) {}
    const opts = [{ label: '📱 Nur als Link (WhatsApp, Signal …)', value: '', sel: true }];
    if (users.length > 1) opts.push({ label: '👥 An alle in der Community', value: '*' });
    users.slice(0, 14).forEach(u => opts.push({ label: '🎬 An ' + u.name + (u.ago < 120 ? ' (online)' : ''), value: u.id }));
    const to = await UI.choose('An wen?', opts, 'Freunde mit midnox Media bekommen die Szene direkt auf den Fernseher oder das Handy.');
    if (to == null) { if (wasPlaying) ADAPTER.resume(); return; }
    const toList = to === '*' ? users.map(u => u.id) : (to ? [to] : []);

    const busy = UI.toast('Szene wird vorbereitet …', { icon: '🎬', ms: 8000 });
    const frame = await SCENE.frame(Math.max(0, (fwd ? s + 3 : e - 3)) * 1000);
    const card = { item: it.Id, title: it.Type === 'Episode' ? (it.SeriesName || it.Name) : it.Name, sub: SCENE.sub(it), year: it.ProductionYear || 0,
      s, e, quote: SCENE.quote(s, e, fwd ? s + 5 : at), to: toList, frame };
    let r; try { r = await COMM.call('share_new', { kind: 'scene', card }); } catch (e3) { busy.close(); UI.alert('Szene teilen', e3.message); if (wasPlaying) ADAPTER.resume(); return; }
    busy.close();
    const url = SHARE.base() + '?s=' + r.id;
    const canClip = HAS_ANDROID && window.Android && Android.clip && it.MediaType !== 'Audio';
    if (canClip) SCENE.makeClip(r.id, it, s, e);
    const names = to === '*' ? 'alle in der Community' : (toList.length ? (users.find(u => u.id === to) || {}).name : '');
    await UI.modal((box, close) => {
      box.classList.add('sharebox');
      box.appendChild(h('h2', '', names ? '✅ Szene an ' + esc(names) + ' geschickt' : '🎬 Szene teilen'));
      const q = h('div', 'qr'); q.innerHTML = '<div class="code">' + UI.qr(url) + '</div>';
      q.appendChild(h('div', '', '<p><b>' + esc(card.title) + '</b><br>' + SCENE.mmss(s) + ' – ' + SCENE.mmss(e) + ' · ' + (e - s) + ' Sekunden' + (card.quote ? '<br><i>„' + esc(card.quote) + '“</i>' : '') + '</p>'
        + '<p>' + (names ? 'Zusätzlich' : 'Scanne den Code mit dem Handy und') + ' teile den Link per WhatsApp & Co. – mit midnox Media öffnet er die Szene direkt.</p><p class="url" style="margin-top:1.4rem">' + esc(url) + '</p>'));
      box.appendChild(q);
      if (canClip) { const pr = h('div', 'clipprog', '🎞️ Video wird erstellt … 0 %'); pr.style.cssText = 'margin:1rem 0 0;font-size:1.4rem;color:var(--gold)'; box.appendChild(pr); SCENE.progEl = pr; }
      const b = h('div', 'btns'); b.appendChild(onOk(h('div', 'btn pri', 'Fertig'), () => close(true)));
      if (canClip && Android.shareClip && document.body.classList.contains('touch')) { const vb = onOk(h('div', 'btn pri', '📤 Video teilen'), () => { try { Android.shareClip(r.id, '🎬 „' + card.title + '“ – ' + url); } catch (e4) {} }); vb.style.display = 'none'; b.appendChild(vb); SCENE.vidBtn = vb; SCENE.vidFor = r.id; }
      if (HAS_ANDROID && window.Android && Android.shareText) b.appendChild(onOk(h('div', 'btn', ic('share') + 'Teilen …'), () => { try { Android.shareText('🎬 Schau dir diese Szene an: „' + card.title + '“\n' + url); } catch (e4) {} }));
      box.appendChild(b);
    });
    if (wasPlaying && PLAYER.active) ADAPTER.resume();
  },

  /** 30-Sekunden-Video: Server wandelt in H.264/AAC (HLS) um, das Gerät lädt die Stücke zu midnox.de hoch */
  clips: {},
  async makeClip(id, it, s, e) {
    try {
      const info = await EMBY.playbackInfo(it, { startMs: 0, forceTranscode: true, maxBitrate: 2500000, audioIndex: PLAYER.audioIndex, subIndex: -1, mediaSourceId: PLAYER.mediaSourceId });
      if (!info || !/m3u8/i.test(info.url)) throw new Error('Kein Video-Stream');
      const u = new URL(info.url);
      u.searchParams.set('VideoCodec', 'h264'); u.searchParams.set('AudioCodec', 'aac'); u.searchParams.set('TranscodingMaxAudioChannels', '2'); u.searchParams.set('MaxAudioChannels', '2');
      u.searchParams.delete('StartTimeTicks'); u.searchParams.set('MaxWidth', '1280'); u.searchParams.set('VideoBitrate', '2000000'); u.searchParams.set('AudioBitrate', '128000');
      if (!u.searchParams.get('api_key') && !u.searchParams.get('ApiKey')) u.searchParams.set(EMBY.jf ? 'ApiKey' : 'api_key', EMBY.token);
      const dev = DEVICE.deviceId + '-clip'; u.searchParams.set('DeviceId', dev);   // eigene Geräte-ID: stört die laufende Wiedergabe nicht
      SCENE.clips[id] = { pid: info.playSessionId, dev };
      const hd = Object.assign({}, COMM.hdr()); delete hd['Content-Type'];
      Android.clip(id, u.toString(), s, e, COMM.url() + '?a=scene_seg&id=' + encodeURIComponent(id), JSON.stringify(hd));
    } catch (err) { SCENE.clipDone(id, false, err.message || String(err)); }
  },
  clipProg(id, pct) { if (SCENE.progEl && SCENE.progEl.isConnected) SCENE.progEl.textContent = '🎞️ Video wird erstellt … ' + pct + ' %'; },
  async clipDone(id, ok, msg) {
    const c = SCENE.clips[id] || {}; delete SCENE.clips[id];
    if (c.pid) EMBY.del('/Videos/ActiveEncodings', { DeviceId: c.dev, PlaySessionId: c.pid }).catch(() => {});
    if (ok) { try { await COMM.call('scene_done', {}, '&id=' + encodeURIComponent(id)); } catch (e) { ok = false; msg = e.message; } }
    const t = ok ? '✅ Video fertig – der Link zeigt jetzt die echte Szene' : '⚠️ Video konnte nicht erstellt werden – der Link zeigt das Standbild';
    const hasFile = ok && window.Android && Android.hasClip && Android.hasClip(id);
    if (hasFile && SCENE.vidBtn && SCENE.vidBtn.isConnected && SCENE.vidFor === id) { SCENE.vidBtn.style.display = ''; try { NAV.focus(SCENE.vidBtn); } catch (e) {} }
    if (SCENE.progEl && SCENE.progEl.isConnected) SCENE.progEl.textContent = t + (hasFile ? ' · oder direkt als Video teilen' : ''); else UI.toast(t, { icon: '🎞️', ms: 5000 });
    if (!ok) console.warn('Szenen-Video', msg);
  },

  /** Link aus WhatsApp & Co. (midnox://szene/ID) – wartet, bis Anmeldung und Community bereit sind */
  link(id) {
    SCENE.pend = id; const t0 = Date.now();
    const go = async () => {
      if (SCENE.pend !== id) return;
      if (!(window.EMBY && EMBY.user && COMM.ok)) { if (Date.now() - t0 < 90000) setTimeout(go, 1000); else UI.alert('Szene', 'Bitte zuerst in midnox Media anmelden – dann den Link noch einmal öffnen.'); return; }
      SCENE.pend = null; SCENE.open(id);
    };
    go();
  },
  async open(id) {
    let r; try { r = await COMM.call('scene', null, '&id=' + encodeURIComponent(id)); } catch (e) { UI.alert('Szene', e.message || 'Diese Szene gibt es nicht mehr.'); return; }
    SCENE.play(r.scene, id);
  },
  async play(sc, id) {
    let item; try { item = await EMBY.item(sc.item); } catch (e) { item = null; }
    if (!item || !item.Id) { UI.alert('Szene', '„' + (sc.title || 'Dieser Titel') + '“ gibt es auf deinem Server leider nicht.'); return; }
    if (window.KIDS && KIDS.on && !KIDS.allow(item)) { UI.alert('Szene', 'Dieser Titel ist für dein Profil gesperrt.'); return; }
    await PLAYER.open(item, { startMs: sc.s * 1000, scene: Object.assign({ id, done: false }, sc) });
    UI.toast((sc.quote ? '„' + sc.quote + '“' : (sc.e - sc.s) + ' Sekunden ab ' + SCENE.mmss(sc.s)), { title: '🎬 Szene von ' + (sc.name || sc.from || 'einem Freund'), icon: '🎬', ms: 6000 });
  },

  tick() {
    const sc = PLAYER.scene; if (!sc) return;
    const p = PLAYER.pos / 1000;
    if (sc.done && p < sc.e - 2) sc.done = false;
    if (!sc.done && p >= sc.e && PLAYER.ready) { sc.done = true; ADAPTER.pause(); SCENE.endCard(); }
  },
  async endCard() {
    const sc = PLAYER.scene; if (!sc) return;
    const v = await UI.modal((box, close) => {
      box.classList.add('stillbox');
      box.appendChild(h('div', 'still-ic', '🎬'));
      box.appendChild(h('h2', '', 'Das war die Szene' + (sc.name || sc.from ? ' von ' + esc(sc.name || sc.from) : '')));
      box.appendChild(h('p', '', esc(sc.title || '') + (sc.sub ? ' · ' + esc(sc.sub) : '')));
      const b = h('div', 'btns');
      b.appendChild(onOk(h('div', 'btn pri', ic('play') + 'Ab hier weiterschauen'), () => close('go')));
      b.appendChild(onOk(h('div', 'btn', '↻ Nochmal'), () => close('again')));
      b.appendChild(onOk(h('div', 'btn', 'Schließen'), () => close('stop')));
      box.appendChild(b);
    });
    if (!PLAYER.active || PLAYER.scene !== sc) return;
    if (v === 'again') { sc.done = false; PLAYER.seekTo(sc.s * 1000); ADAPTER.resume(); }
    else if (v === 'go') { PLAYER.scene = null; PLAYER.rep('start', PLAYER.reportBody()); PLAYER.renderControls(); ADAPTER.resume(); }
    else PLAYER.stop('user');
  },

  /** Neue Szenen für mich (aus dem Community-Feed) */
  handle(list) {
    const seen = STORE.get('scenesSeen', []); const fresh = Date.now() / 1000 - 6 * 3600;
    for (const x of list || []) {
      if (seen.indexOf(x.id) >= 0) continue; seen.push(x.id);
      if (x.t < fresh || !SCENE._init) continue;
      SCENE.invite = { x, until: Date.now() + 25000 };
      const t = UI.toast(x.quote ? '„' + x.quote + '“' : x.title + (x.sub ? ' · ' + x.sub : ''), { title: '🎬 ' + x.from + ' schickt dir eine Szene', icon: '🎬', hint: (document.body.classList.contains('touch') ? 'Antippen' : 'MENU-Taste') + ': jetzt ansehen', ms: 25000, cls: 'tap' });
      if (t && t.el) t.el.addEventListener('click', () => { SCENE.invite = null; t.close(); SCENE.open(x.id); });
    }
    SCENE._init = true; STORE.set('scenesSeen', seen.slice(-120));
  },
  menuAction() {
    if (SCENE.invite && SCENE.invite.until > Date.now()) { const x = SCENE.invite.x; SCENE.invite = null; SCENE.open(x.id); return true; }
    return false;
  },
};
window.SCENE = SCENE;
