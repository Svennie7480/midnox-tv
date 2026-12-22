// midnox Media – Downloads: Filme und Folgen aufs Gerät laden und offline abspielen (2.23).
'use strict';
const DL = {
  ok: typeof window.Dl !== 'undefined',
  cache: [], t: 0,
  list() { if (!DL.ok) return []; try { DL.cache = JSON.parse(Dl.list() || '[]'); } catch (e) { DL.cache = []; } return DL.cache; },
  get(id) { return DL.list().find(d => d.id === id || d.itemId === id); },
  done(id) { const d = DL.cache.find(x => x.itemId === id || x.id === id); return d && d.done ? d : null; },
  gb(b) { return (b / 1073741824).toFixed(b > 10 * 1073741824 ? 0 : 1).replace('.', ',') + ' GB'; },
  free() { try { return Dl.free(); } catch (e) { return 0; } },

  /** Qualität wählen und Download starten. */
  async start(item) {
    if (!DL.ok) { UI.alert('Downloads', 'Downloads gibt es nur in der App auf Handy, Tablet oder Fire TV.'); return false; }
    if (!['Movie', 'Episode', 'Video'].includes(item.Type)) return false;
    let full = item; if (!item.MediaSources) { try { full = await EMBY.item(item.Id); } catch (e) {} }
    const src = (full.MediaSources || [])[0] || {};
    const hrs = (full.RunTimeTicks || 0) / 36e9;
    const est = (mbit) => hrs ? ' · ca. ' + DL.gb(mbit * 1e6 / 8 * hrs * 3600 * 1.05) : '';
    const opts = [
      { label: '📱 Handy – 720p' + est(3.2), value: 'm' },
      { label: '💻 Tablet – 1080p' + est(6.5), value: 'h' },
      { label: '🎬 Original' + (src.Size ? ' · ' + DL.gb(src.Size) : '') + ' (wie auf dem Server)', value: 'o' },
      { label: '🪶 Sparsam – 480p' + est(1.5), value: 's' },
    ];
    const v = await UI.choose('Herunterladen: ' + (item.Type === 'Episode' ? (item.SeriesName || '') + ' · S' + (item.ParentIndexNumber || '?') + ' F' + (item.IndexNumber || '?') : item.Name), opts, 'Frei auf dem Gerät: ' + DL.gb(DL.free()) + '. Handy-Qualität ist für unterwegs meist genau richtig.');
    if (!v) return false;
    return DL.go(full, v, true);
  },
  /** Ohne Rückfrage starten (für mehrere Folgen). q: m/h/o/s */
  go(item, q, toast) {
    const id = item.Id, api = EMBY.api, tq = EMBY.tq();
    const P = { m: [3000000, 1280], h: [6000000, 1920], s: [1300000, 854] }[q];
    const url = q === 'o' ? api + '/Videos/' + id + '/stream?Static=true&' + tq
      : api + '/Videos/' + id + '/stream.mp4?Container=mp4&VideoCodec=h264&AudioCodec=aac&VideoBitrate=' + P[0] + '&AudioBitrate=160000&MaxWidth=' + P[1] + '&MaxAudioChannels=2&AudioStreamIndex=' + DL.audioIdx(item) + '&DeviceId=' + encodeURIComponent(DEVICE.deviceId) + '&' + tq;
    const ep = item.Type === 'Episode';
    const meta = {
      itemId: id, type: item.Type, title: ep ? (item.SeriesName || item.Name) : item.Name, sub: ep ? 'S' + (item.ParentIndexNumber || '?') + ' F' + (item.IndexNumber || '?') + ' · ' + item.Name : (item.ProductionYear ? String(item.ProductionYear) : ''),
      overview: item.Overview || '', runMs: Math.round((item.RunTimeTicks || 0) / 1e4), q, server: EMBY.server ? EMBY.server.id : '', user: EMBY.user ? EMBY.user.id : '',
      seriesId: item.SeriesId || '', season: item.ParentIndexNumber || 0, ep: item.IndexNumber || 0, rating: item.OfficialRating || '',
    };
    const img = ep ? EMBY.land(item, 640) : (EMBY.img(item, 'Backdrop', 960) || EMBY.land(item, 640) || EMBY.img(item, 'Primary', 500));
    const err = Dl.start(id, url, img || '', JSON.stringify(meta));
    if (err) { UI.toast(err, { icon: '⚠️' }); return false; }
    if (toast) UI.toast('Download gestartet: ' + meta.title, { icon: '⬇️' });
    DL.list(); if (window.RAIL) RAIL.build(); return true;
  },
  /** Bevorzugte Tonspur (Einstellung) für umgewandelte Downloads. */
  audioIdx(item) {
    const st = ((item.MediaSources || [])[0] || {}).MediaStreams || item.MediaStreams || [];
    const want = EMBY.settings().audioLang || 'ger';
    const a = st.filter(x => x.Type === 'Audio'); const m = a.find(x => (x.Language || '').toLowerCase().startsWith(want.slice(0, 2))) || a.find(x => x.IsDefault) || a[0];
    return m ? m.Index : '';
  },
  /** Mehrere Folgen einer Serie laden. */
  async series(series, nextEp) {
    if (!DL.ok) return;
    const opts = [{ label: 'Nächste 3 Folgen', value: '3' }, { label: 'Nächste 5 Folgen', value: '5' }, { label: 'Nächste 10 Folgen', value: '10' }, { label: 'Ganze Staffel ' + ((nextEp && nextEp.ParentIndexNumber) || ''), value: 'season' }];
    const n = await UI.choose('Folgen herunterladen', opts, 'Ab ' + (nextEp ? 'S' + nextEp.ParentIndexNumber + ' F' + nextEp.IndexNumber : 'der ersten ungesehenen Folge') + ' · Frei: ' + DL.gb(DL.free()));
    if (!n) return;
    const q = await UI.choose('Qualität', [{ label: '📱 Handy – 720p', value: 'm' }, { label: '💻 Tablet – 1080p', value: 'h' }, { label: '🪶 Sparsam – 480p', value: 's' }, { label: '🎬 Original', value: 'o' }]);
    if (!q) return;
    const all = ((await EMBY.episodes(series.Id)).Items || []);
    let i = nextEp ? all.findIndex(e => e.Id === nextEp.Id) : all.findIndex(e => !(e.UserData || {}).Played); if (i < 0) i = 0;
    const pick = n === 'season' ? all.filter(e => e.ParentIndexNumber === (all[i] || {}).ParentIndexNumber) : all.slice(i, i + (+n));
    let c = 0; for (const e of pick) { if (!DL.done(e.Id) && DL.go(e, q, false)) c++; }
    UI.toast(c + ' Folge' + (c === 1 ? '' : 'n') + ' werden geladen', { icon: '⬇️' });
  },
  /** Offline abspielen (eigener schlanker Player, funktioniert ohne Server). */
  play(d) {
    if (!window.RECP) return;
    RECP.play({ path: d.path, title: d.title, sub: d.sub, start: 0, end: d.runMs || 0, active: false, dl: true, itemId: d.itemId });
  },
  /** Nach dem Abspielen: gesehen beim Server melden, wenn er erreichbar ist. */
  finished(r, pos, dur) {
    if (!r || !r.itemId || !EMBY.user || (window.APP && APP.isOffline) || !dur) return;
    if (pos > dur * 0.9) EMBY.setPlayed(r.itemId, true).then(() => { if (window.APP) APP.dirty = true; }).catch(() => {});
  },
  async manage(d) {
    const opts = [];
    if (d.done) opts.push({ label: '▶ Abspielen', value: 'play' });
    else if (d.active) opts.push({ label: '⏸ Anhalten', value: 'stop' });
    else opts.push({ label: '⬇️ Weiterladen', value: 'resume' });
    opts.push({ label: '🗑 Löschen', value: 'del' });
    const v = await UI.choose(d.title, opts, (d.sub ? d.sub + ' · ' : '') + DL.gb(d.bytes || 0) + (d.err && !d.done ? ' · ' + d.err : ''));
    if (v === 'play') DL.play(d);
    if (v === 'stop') Dl.cancel(d.id);
    if (v === 'resume') { if (!EMBY.user) { UI.toast('Zum Weiterladen muss der Server erreichbar sein', { icon: '📡' }); return; } try { const it = await EMBY.item(d.itemId); DL.go(it, d.q || 'm', true); } catch (e) { UI.toast('Server nicht erreichbar', { icon: '📡' }); } }
    if (v === 'del' && await UI.confirm('Download löschen?', d.title + (d.sub ? ' – ' + d.sub : '') + ' wird vom Gerät gelöscht.', 'Löschen')) { Dl.del(d.id); UI.toast('Gelöscht', { icon: '🗑' }); }
    if (ROUTER.top() && ROUTER.top().name === 'downloads') ROUTER.top().refresh(true);
    if (window.RAIL && EMBY.user) RAIL.build();
  },
  onDone(id, ok) {
    const d = DL.list().find(x => x.id === id);
    if (d) UI.toast(ok ? 'Fertig geladen: ' + d.title + (d.type === 'Episode' ? ' · ' + d.sub.split(' · ')[0] : '') : 'Download abgebrochen: ' + d.title + (d.err ? ' (' + d.err + ')' : ''), { icon: ok ? '✅' : '⚠️' });
    if (ROUTER.top() && ROUTER.top().name === 'downloads') ROUTER.top().refresh(true);
  },
};
window.DL = DL;

// ---------- Seite „Downloads" ----------
ROUTER.reg('downloads', async (scr) => {
  BG.set(null); BG.dim(true);
  const el = scr.el; el.style.paddingLeft = '0'; el.classList.add('dlpage');
  const off = !!(window.APP && APP.isOffline) || !EMBY.user;
  if (off) { scr.noRail = true; $('#rail').classList.add('hidden'); }
  const head = h('div', 'libhead', '<h1>Downloads</h1><span class="count"></span>'); el.appendChild(head);
  if (off) head.appendChild(onOk(h('div', 'chip f', '↻ Server erneut versuchen'), () => { ROUTER.drop(9); APP.boot(); }));
  const gw = h('div', 'grid-wrap'); const grid = h('div', 'grid land'); grid.setAttribute('data-vs', 'keep'); grid.setAttribute('data-mem', ''); gw.appendChild(grid); el.appendChild(gw);
  const card = (d) => {
    const c = h('div', 'card land dlcard f'); c.dataset.id = d.id;
    const im = h('div', 'im'); if (d.img) { const i = new Image(); i.onload = () => i.classList.add('ok'); i.src = d.img; im.appendChild(i); } im.appendChild(h('div', 'ph', esc(d.title))); c.appendChild(im);
    const pc = d.done ? 100 : d.total ? Math.floor(d.bytes / d.total * 100) : 0;
    if (!d.done) c.appendChild(h('div', 'dlst ' + (d.active ? 'run' : 'stop'), d.active ? '⬇ ' + (d.total ? pc + ' %' : DL.gb(d.bytes || 0)) : '⏸ ' + (d.err ? 'unterbrochen' : 'angehalten')));
    if (!d.done) c.appendChild(h('div', 'prog', '<i style="width:' + pc + '%"></i>'));
    else c.appendChild(h('div', 'tag dlok', '✓'));
    c.appendChild(h('div', 'cap', '<b>' + esc(d.title) + '</b>' + esc((d.sub || '') + ' · ' + DL.gb(d.bytes || 0))));
    c._ok = () => d.done ? DL.play(d) : DL.manage(d); c._menu = () => DL.manage(d);
    return c;
  };
  const render = () => {
    const list = DL.list();
    const keep = NAV.cur && grid.contains(NAV.cur) ? NAV.cur.dataset.id : null;
    grid.innerHTML = '';
    for (const d of list) grid.appendChild(card(d));
    $('.count', head).textContent = list.length ? list.length + ' Titel · ' + DL.gb(list.reduce((a, d) => a + (d.bytes || 0), 0)) + ' belegt · ' + DL.gb(DL.free()) + ' frei' : '';
    if (!list.length) grid.appendChild(h('div', 'empty', DL.ok ? 'Noch nichts geladen. Auf einem Film oder einer Folge „Herunterladen“ wählen – dann kannst du ihn auch ohne Internet schauen.' : 'Downloads gibt es nur in der App auf Handy, Tablet oder Fire TV.'));
    const k = keep && $('.card[data-id="' + keep + '"]', grid);
    if (k) NAV.focus(k);
    return list.some(d => d.active);
  };
  render();
  const tick = () => { clearTimeout(scr._t); if (ROUTER.top() !== scr) return; if (render()) scr._t = setTimeout(tick, 2000); };
  scr._t = setTimeout(tick, 2000);
  scr.initial = $('.card', grid) || $('.f', head);
  scr.refresh = () => { render(); tick(); };
  scr.enter = () => { BG.dim(true); render(); tick(); };
  scr.leave = () => clearTimeout(scr._t);
});
