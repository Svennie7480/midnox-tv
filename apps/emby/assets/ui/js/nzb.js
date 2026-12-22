// midnox Media – Brücke zu midnox NZB (2.24). Nur für Administratoren des Emby/Jellyfin-Servers sichtbar,
// nie im Kinder- oder Senioren-Modus. Alles bleibt in midnox NZB; hier wird nur angezeigt, gesucht und weitergereicht.
'use strict';
const NZB = {
  cfg() { return Object.assign({ on: false, url: 'http://192.168.178.53:8742', key: '' }, STORE.get('nzbBridge', {})); },
  save(c) { STORE.set('nzbBridge', c); },
  /** Darf dieses Profil die Brücke sehen? */
  allowed() { return !!(EMBY.user && EMBY.user.admin && !(window.KIDS && KIDS.on) && !(window.SENIOR && SENIOR.on())); },
  on() { const c = NZB.cfg(); return NZB.allowed() && c.on && !!c.url; },
  canSearch() { return NZB.on() && !!NZB.cfg().key; },
  async tv() { return NET.json('GET', NZB.cfg().url.replace(/\/+$/, '') + '/api/tv', { Accept: 'application/json' }, null, 6000); },
  async ext(body, timeout) {
    const c = NZB.cfg();
    const r = await NET.json('POST', c.url.replace(/\/+$/, '') + '/api/ext', { 'Content-Type': 'application/json', 'X-Api-Key': c.key, Accept: 'application/json' }, body, timeout || 45000);
    if (!r || r.ok === false) throw new Error((r && r.msg) || 'midnox NZB antwortet nicht');
    return r;
  },
  nice(n) {
    n = String(n || ''); if (/ /.test(n) && !/\./.test(n)) return n;
    const s = n.match(/^(.+?)[._ ](S\d\dE\d\d)/i); if (s) return s[1].replace(/[._]/g, ' ') + ' · ' + s[2].toUpperCase();
    const m = n.match(/^(.+)[._ ]\(?((?:19|20)\d\d)\)?(?:[._ ]|$)/); if (m) return m[1].replace(/[._]/g, ' ') + ' (' + m[2] + ')';
    return n.replace(/[._]/g, ' ');
  },
  tags(n) { const t = []; n = String(n || ''); const q = n.match(/2160p|1080p|720p/i); if (q) t.push(q[0]); const c = n.match(/AV1|x265|HEVC|H\.?265|x264|H\.?264/i); if (c) t.push(c[0].toUpperCase()); if (/remux/i.test(n)) t.push('REMUX'); return t; },
  gb(b) { return b ? (b / 1073741824).toFixed(1).replace('.', ',') + ' GB' : ''; },
  ST: { downloading: 'lädt', queued: 'wartet', pp: 'Nachbearbeitung', pp_wait: 'wartet aufs Entpacken', pp_verify: 'prüft', pp_repair: 'repariert', pp_extract: 'entpackt', pp_move: 'verschiebt' },

  /** Startseiten-Reihe „Wird gerade geladen" – erscheint nur, wenn midnox NZB gerade etwas lädt. */
  homeRow(focus) {
    if (!NZB.on()) return null;
    const r = h('div', 'row nzbrow'); r.setAttribute('data-mem', ''); r.setAttribute('data-vsi', ''); r.style.display = 'none';
    const title = h('h2', '', '⬇ Wird gerade geladen <small>midnox NZB</small>'); r.appendChild(title);
    const tr = h('div', 'track'); r.appendChild(tr);
    let last = '';
    const fill = async () => {
      if (!r.isConnected && last) return;
      let d = null; try { d = await NZB.tv(); } catch (e) { d = null; }
      const act = (d && d.active) || [];
      const sig = JSON.stringify(act.map(a => [a.name, Math.floor(a.pct), a.status]));
      if (sig !== last) {
        const had = NAV.cur && tr.contains(NAV.cur) ? NAV.cur.dataset.n : null;
        last = sig; tr.innerHTML = '';
        for (const a of act.slice(0, 12)) {
          const c = h('div', 'card land nzbcard f' + (a.status === 'downloading' ? ' run' : '')); c.dataset.n = a.name;
          c.innerHTML = '<div class="nz"><div class="t">' + esc(NZB.nice(a.name)) + '</div><div class="tg">' + NZB.tags(a.name).map(x => '<i>' + esc(x) + '</i>').join('') + '</div>'
            + '<div class="bar"><em style="width:' + Math.min(100, a.pct || 0) + '%"></em></div><div class="m"><b>' + Math.floor(a.pct || 0) + ' %</b><span>' + esc(NZB.ST[a.status] || a.status) + (a.status === 'downloading' && a.eta ? ' · noch ' + fmtTime(a.eta * 1000) : '') + '</span><span>' + NZB.gb(a.size) + '</span></div></div>';
          c._ok = () => UI.alert(NZB.nice(a.name), (NZB.ST[a.status] || a.status) + ' · ' + Math.floor(a.pct || 0) + ' % von ' + NZB.gb(a.size) + (d.speed ? '\nGeschwindigkeit: ' + (d.speed / 1048576).toFixed(1).replace('.', ',') + ' MB/s' : '') + (d.eta ? '\nAlles fertig in ca. ' + fmtTime(d.eta * 1000) : '') + '\n\n' + a.name);
          c._menu = null; if (focus) c._focus = () => focus(null);
          tr.appendChild(c);
        }
        title.innerHTML = '⬇ Wird gerade geladen <small>midnox NZB' + (d && d.speed ? ' · ' + (d.speed / 1048576).toFixed(1).replace('.', ',') + ' MB/s' : '') + (d && d.queue > act.length ? ' · ' + d.queue + ' in der Warteschlange' : '') + '</small>';
        r.style.display = act.length ? '' : 'none';
        if (had) { const k = Array.from(tr.children).find(x => x.dataset.n === had); if (k) NAV.focus(k); }
      }
      clearTimeout(r._t); r._t = setTimeout(() => { if (r.isConnected) fill(); }, act.length ? 8000 : 60000);
    };
    setTimeout(fill, 50);
    return r;
  },

  /** In der Suche: Knopf „Bei midnox NZB suchen". */
  searchRow(term) {
    if (!NZB.canSearch() || !term || term.length < 2) return null;
    const r = h('div', 'row'); r.setAttribute('data-mem', ''); r.setAttribute('data-vsi', '');
    r.appendChild(h('h2', '', 'Nicht dabei? <small>nur für dich als Admin</small>'));
    const tr = h('div', 'track');
    const b = h('div', 'card nzbsearch f', '<span>⬇</span><div><b>Bei midnox NZB suchen</b><small>„' + esc(term) + '“ beim Indexer suchen und laden</small></div>');
    b._ok = () => NZB.search(term); b._menu = null; tr.appendChild(b); r.appendChild(tr);
    return r;
  },
  async search(term) {
    UI.toast('midnox NZB sucht „' + term + '“ …', { icon: '🔎' });
    let r; try { r = await NZB.ext({ action: 'search', q: term }, 60000); } catch (e) { UI.alert('midnox NZB', e.message || String(e)); return; }
    const items = (r.items || []).slice().sort((a, b) => {
      const s = (x) => (/2160p/i.test(x.title) ? 2 : /1080p/i.test(x.title) ? 1 : 0) * 10 + (/AV1/i.test(x.title) ? 3 : /x265|HEVC|H\.?265/i.test(x.title) ? 2 : 0);
      return s(b) - s(a) || (b.date || 0) - (a.date || 0);
    });
    const opts = items.slice(0, 40).map((x, i) => ({ label: NZB.nice(x.title) + '  ·  ' + [NZB.tags(x.title).join(' '), NZB.gb(x.size)].filter(Boolean).join(' · '), value: String(i) }));
    opts.unshift({ label: '📌 Vormerken – automatisch laden, sobald es eine gute Version gibt (deutsch, AV1, kein Telesync)', value: 'watch' });
    const v = await UI.choose('midnox NZB: „' + term + '“', opts, items.length ? items.length + ' Treffer · sortiert nach Qualität (2160p/AV1 zuerst)' : 'Noch nichts gefunden' + ((r.errors || []).length ? ' · ' + r.errors.join(' · ') : '') + ' – du kannst den Titel vormerken.');
    if (v == null) return;
    if (v === 'watch') {
      const m = /^(.*?)[\s(]*((?:19|20)\d\d)\)?\s*$/.exec(term) || [];
      try { await NZB.ext({ action: 'watch_add', title: (m[1] || term).trim(), year: m[2] || '' }, 30000); UI.toast('Vorgemerkt: ' + term + ' – midnox NZB lädt, sobald es passt', { icon: '📌' }); }
      catch (e) { UI.alert('Vormerken hat nicht geklappt', e.message || String(e)); }
      return;
    }
    const it = items[+v];
    if (!(await UI.confirm('Laden?', it.title + '\n' + NZB.gb(it.size), 'Laden'))) return;
    try { const g = await NZB.ext({ action: 'grab', link: it.link, title: it.title }, 60000); UI.toast(g.dup ? 'midnox NZB: ' + g.dup : 'midnox NZB lädt: ' + NZB.nice(it.title), { icon: g.dup ? '⚠️' : '⬇' }); APP.dirty = true; }
    catch (e) { UI.alert('Laden hat nicht geklappt', e.message || String(e)); }
  },

  /** Einstellungen (nur im Bereich „Server", nur für Admins). */
  settingsRows(row, setVal) {
    if (!NZB.allowed()) return;
    const c = NZB.cfg();
    const state = (e) => { const cc = NZB.cfg(); if (!cc.on) { setVal(e, 'Aus – nur für Admins sichtbar'); return; } setVal(e, 'An · prüfe …'); NZB.tv().then(d => setVal(e, 'An · verbunden mit midnox NZB ' + (d.version || '') + (cc.key ? '' : ' · Suche braucht noch den API-Schlüssel'))).catch(() => setVal(e, 'An · midnox NZB nicht erreichbar')); };
    const onRow = row('midnox NZB verbinden', '', async (e) => { const cc = NZB.cfg(); const v = await UI.choose('midnox NZB', [{ label: 'An – Downloads auf der Startseite, Suche beim Indexer', value: '1', sel: cc.on }, { label: 'Aus', value: '0', sel: !cc.on }], 'Nur Administratoren des Servers sehen das. Andere Profile, Kinder- und Senioren-Modus nie.'); if (v == null) return; cc.on = v === '1'; NZB.save(cc); state(e); APP.dirty = true; }, 'download');
    state(onRow);
    row('midnox NZB – Adresse', c.url, async (e) => { const cc = NZB.cfg(); const v = await TEXT.ask('Adresse von midnox NZB', { value: cc.url }); if (v) { cc.url = v.trim().replace(/\/+$/, ''); if (!/^https?:\/\//.test(cc.url)) cc.url = 'http://' + cc.url; NZB.save(cc); setVal(e, cc.url); state(onRow); } }, 'server');
    row('midnox NZB – API-Schlüssel', c.key ? '•••• gespeichert' : 'fehlt – in midnox NZB unter Einstellungen → Browser-Erweiterung', async (e) => { const cc = NZB.cfg(); const v = await TEXT.ask('API-Schlüssel von midnox NZB', { value: '' }); if (v != null && v.trim()) { cc.key = v.trim(); NZB.save(cc); try { await NZB.ext({ action: 'ping' }, 8000); setVal(e, '•••• gespeichert · passt'); } catch (x) { setVal(e, '•••• gespeichert · ' + (x.message || 'prüfen')); } state(onRow); } }, 'eye');
  },
};
window.NZB = NZB;
