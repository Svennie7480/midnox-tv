// midnox TV-Server – Senderliste (M3U), Programmführer (XMLTV), Multicast-Weiterleitung und Aufnahmen
'use strict';
require('./dnsfix');
const http = require('http');
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const crypto = require('crypto');
const store = require('./store');
const channels = require('./channels');
const epg = require('./epg');
const mc = require('./multicast');
const rec = require('./recorder');
const magenta = require('./magenta');
const { isHome, clientIp } = require('./net');
const { spawn } = require('child_process');

const PORT = +process.env.PORT || 8099;
const VERSION = require('../package.json').version;
const WEB = path.join(__dirname, '..', 'web');
const cfg = store.load();

// ---------------------------------------------------------------- Hilfen
const send = (res, code, body, type, extra) => {
  res.writeHead(code, Object.assign({ 'Content-Type': type || 'text/plain; charset=utf-8', 'Cache-Control': 'no-store' }, extra));
  res.end(body);
};
const json = (res, obj, code) => send(res, code || 200, JSON.stringify(obj), 'application/json; charset=utf-8');
const readBody = req => new Promise((ok, fail) => {
  let b = '';
  req.on('data', d => { b += d; if (b.length > 2e6) { fail(new Error('zu groß')); req.destroy(); } });
  req.on('end', () => { try { ok(b ? JSON.parse(b) : {}); } catch (e) { fail(e); } });
});
const home = req => isHome(req, store.get().homeNets);
const secret = () => { const c = store.get(); if (!c.secret) { c.secret = crypto.randomBytes(16).toString('hex'); store.save(); } return c.secret; };
const token = () => crypto.createHash('sha256').update(store.get().password + '|' + secret()).digest('hex').slice(0, 32);
function authed(req) {
  const c = store.get();
  if (home(req) && !c.lockHome) return true;
  if (!c.password) return false;
  const m = (req.headers.cookie || '').match(/mxtv=([a-f0-9]+)/);
  return !!m && m[1] === token();
}
// Basis-Adresse, unter der Clients den Server erreichen (für Links in der Senderliste)
const baseUrl = req => (req.headers['x-forwarded-proto'] || 'http') + '://' + (req.headers['x-forwarded-host'] || req.headers.host || ('localhost:' + PORT));

function m3u(req, group, aac) {
  const h = home(req), base = baseUrl(req);
  const lines = ['#EXTM3U url-tvg="' + base + '/epg.xml" x-tvg-url="' + base + '/epg.xml"'];
  let n = 0;
  for (const c of channels.visible(h)) {
    if (group && c.displayGroup !== group) continue;
    n++;
    lines.push('#EXTINF:-1 tvg-id="' + (c.tvgId || c.id) + '" tvg-chno="' + n + '" tvg-name="' + c.name.replace(/"/g, '') + '" tvg-logo="' + (c.logo || '') + '" group-title="' + c.displayGroup + '",' + c.name);
    lines.push(c.type === 'mc' ? base + '/mc/' + c.id + (aac ? '?aac=1' : '') : c.url);
  }
  return lines.join('\n') + '\n';
}

function stateFor(req) {
  const c = store.get(), now = Date.now();
  return {
    version: VERSION, home: home(req), ip: clientIp(req),
    settings: { sources: c.sources, customM3u: c.customM3u, epgMagenta: c.epgMagenta !== false, epgUrls: c.epgUrls, epgDays: c.epgDays, padBefore: c.padBefore, padAfter: c.padAfter, keepDays: c.keepDays, hasPassword: !!c.password, lockHome: !!c.lockHome, mcInterface: c.mcInterface, homeNets: c.homeNets },
    builtin: Object.fromEntries(Object.entries(channels.BUILTIN).map(([k, v]) => [k, v.name])),
    channels: channels.all().map(ch => { const nn = epg.nowNext(ch, now); return { id: ch.id, name: ch.name, url: ch.type === 'mc' ? '' : ch.url, logo: ch.logo, group: ch.displayGroup, tvgId: ch.tvgId, type: ch.type, on: ch.on, homeOnly: ch.homeOnly, source: ch.sourceName, now: nn.now, next: nn.next, epgId: (c.channels[ch.id] || {}).epgId || '', epgName: c.epgMagenta !== false ? ((magenta.match(ch) || {}).name || '') : '' }; }),
    magentaChannels: c.epgMagenta !== false ? magenta.list() : [], rules: c.rules, recordings: rec.list().slice().sort((a, b) => b.start - a.start),
    epg: epg.status(), multicast: mc.status(), disk: rec.disk(), recordingsDir: rec.DIR,
  };
}

// ---------------------------------------------------------------- API
const API = {
  'GET /api/state': (req, res) => json(res, stateFor(req)),
  'GET /api/epg': (req, res, q) => {
    const ch = channels.get(q.get('ch'));
    if (!ch) return json(res, { error: 'Sender unbekannt' }, 404);
    const from = Date.now() - 3 * 3600000;
    json(res, epg.forChannel(ch).filter(p => p.stop > from));
  },
  'GET /api/guide': (req, res, q) => {
    const from = +q.get('from') || Date.now() - 3600000, to = +q.get('to') || from + 6 * 3600000;
    json(res, channels.visible(true).map(c => ({ id: c.id, progs: epg.forChannel(c).filter(p => p.stop > from && p.start < to) })));
  },
  'POST /api/settings': async (req, res) => {
    const b = await readBody(req), c = store.get();
    for (const k of ['customM3u', 'epgMagenta', 'epgUrls', 'epgDays', 'padBefore', 'padAfter', 'keepDays', 'mcInterface', 'homeNets', 'lockHome']) if (k in b) c[k] = b[k];
    if (b.sources) c.sources = Object.assign(c.sources, b.sources);
    if (typeof b.password === 'string') c.password = b.password;
    store.save(true);
    if (b.sources || b.customM3u) { await channels.reload(); epg.update(); }
    else if (b.epgUrls || b.epgDays || 'epgMagenta' in b) epg.update();
    json(res, { ok: true });
  },
  'POST /api/channel': async (req, res) => {
    const b = await readBody(req);
    const patch = {};
    for (const k of ['on', 'name', 'group', 'epgId']) if (k in b) patch[k] = b[k];
    channels.setOverride(b.id, patch);
    json(res, { ok: true });
  },
  'POST /api/channels/bulk': async (req, res) => {
    const b = await readBody(req);
    for (const id of b.ids || []) channels.setOverride(id, { on: !!b.on });
    json(res, { ok: true });
  },
  'POST /api/order': async (req, res) => { const b = await readBody(req); channels.setOrder(b.ids || []); json(res, { ok: true }); },
  'POST /api/reload': async (req, res) => { await channels.reload(); epg.update(); json(res, { ok: true, count: channels.all().length }); },
  'POST /api/epg/update': async (req, res) => { await epg.update(); rec.applyRules(); json(res, { ok: true, status: epg.status() }); },
  'POST /api/rec': async (req, res) => {
    const b = await readBody(req);
    if (!channels.get(b.chId) || !b.start || !b.stop) return json(res, { error: 'Angaben fehlen' }, 400);
    json(res, rec.add({ chId: b.chId, title: b.title || 'Aufnahme', sub: b.sub || '', desc: b.desc || '', cat: b.cat || '', start: +b.start, stop: +b.stop }));
  },
  'POST /api/rec/cancel': async (req, res) => { const b = await readBody(req); json(res, { ok: rec.cancel(b.id) }); },
  'POST /api/rec/delete': async (req, res) => { const b = await readBody(req); json(res, { ok: rec.remove(b.id, !!b.file) }); },
  'POST /api/rule': async (req, res) => { const b = await readBody(req); const r = rec.addRule(b); json(res, r || { error: 'Titel fehlt' }, r ? 200 : 400); },
  'POST /api/rule/delete': async (req, res) => { const b = await readBody(req); rec.removeRule(b.id); json(res, { ok: true }); },
};

// Multicast mit AAC-Ton: Telekom sendet Dolby-Ton (AC-3), den Browser und manche Player nicht abspielen.
// Video bleibt unverändert, nur der Ton wird umgewandelt (kaum CPU-Last).
function aacRelay(c, req, res) {
  const p = spawn('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-nostdin', '-fflags', '+genpts+discardcorrupt', '-analyzeduration', '1500000', '-probesize', '1500000', '-i', 'http://127.0.0.1:' + PORT + '/mc/' + c.id,
    '-map', '0:v:0', '-map', '0:a:0?', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '160k', '-ac', '2', '-f', 'mpegts', 'pipe:1'], { stdio: ['ignore', 'pipe', 'ignore'] });
  res.writeHead(200, { 'Content-Type': 'video/mp2t', 'Cache-Control': 'no-cache', 'Connection': 'close' });
  p.stdout.pipe(res);
  const stop = () => { try { p.kill('SIGKILL'); } catch (e) {} };
  req.on('close', stop); res.on('close', stop);
  p.on('close', () => res.end());
}

// Aufnahme-Datei ausliefern (mit Range, damit Player spulen können)
function serveFile(req, res, file, type) {
  let st;
  try { st = fs.statSync(file); } catch (e) { return send(res, 404, 'Nicht gefunden'); }
  const m = (req.headers.range || '').match(/bytes=(\d*)-(\d*)/);
  if (m) {
    const s = m[1] ? +m[1] : st.size - +m[2], e = m[1] && m[2] ? +m[2] : st.size - 1;
    if (s >= st.size || s < 0) return send(res, 416, '', type, { 'Content-Range': 'bytes */' + st.size });
    res.writeHead(206, { 'Content-Type': type, 'Content-Range': 'bytes ' + s + '-' + e + '/' + st.size, 'Content-Length': e - s + 1, 'Accept-Ranges': 'bytes' });
    fs.createReadStream(file, { start: s, end: e }).pipe(res);
  } else {
    res.writeHead(200, { 'Content-Type': type, 'Content-Length': st.size, 'Accept-Ranges': 'bytes' });
    fs.createReadStream(file).pipe(res);
  }
}

const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png', '.ico': 'image/x-icon', '.json': 'application/json' };

// ---------------------------------------------------------------- Server
const server = http.createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  const p = u.pathname;
  res.setHeader('Access-Control-Allow-Origin', '*');
  try {
    // Öffentlich: Senderliste & Programmführer (externe Clients sehen nur freie Sender, nie Multicast)
    if (p === '/playlist.m3u' || p === '/playlist.m3u8' || p === '/tv.m3u') return send(res, 200, m3u(req, u.searchParams.get('group'), u.searchParams.get('aac')), 'audio/x-mpegurl; charset=utf-8');
    if (p === '/epg.xml' || p === '/epg.xml.gz') {
      const xml = epg.buildXml(channels.visible(home(req)));
      if (p.endsWith('.gz')) return send(res, 200, zlib.gzipSync(xml), 'application/gzip');
      return send(res, 200, xml, 'application/xml; charset=utf-8');
    }
    if (p === '/health') return json(res, { ok: true, version: VERSION });
    if (p.startsWith('/mc/')) {
      if (!home(req)) return send(res, 403, 'Multicast-Sender gibt es nur im Heimnetz.');
      const c = channels.get(p.slice(4).replace(/\.ts$/, ''));
      if (!c || c.type !== 'mc') return send(res, 404, 'Sender unbekannt');
      if (u.searchParams.get('aac')) return aacRelay(c, req, res);
      return mc.serve(c.url, req, res);
    }
    if (p === '/api/login' && req.method === 'POST') {
      const b = await readBody(req), c = store.get();
      if (!c.password || b.password !== c.password) return json(res, { error: 'Falsches Passwort' }, 401);
      return json(res, { ok: true });
    }
    // Ab hier: nur Heimnetz oder angemeldet
    const ok = authed(req);
    if (p === '/' || p === '/index.html') return serveFile(req, res, path.join(WEB, 'index.html'), MIME['.html']);
    if (p.startsWith('/web/')) {
      const f = path.join(WEB, path.normalize(p.slice(5)).replace(/^(\.\.[/\\])+/, ''));
      if (!f.startsWith(WEB)) return send(res, 403, '');
      return serveFile(req, res, f, MIME[path.extname(f)] || 'application/octet-stream');
    }
    if (!ok) return json(res, { error: 'login', hasPassword: !!store.get().password }, 401);
    if (p.startsWith('/rec/')) {
      const r = rec.list().find(x => x.id === p.slice(5));
      if (!r || !r.file) return send(res, 404, 'Nicht gefunden');
      return serveFile(req, res, r.status === 'läuft' ? r.file + '.part' : r.file, 'video/mp2t');
    }
    const h = API[req.method + ' ' + p];
    if (h) return await h(req, res, u.searchParams);
    send(res, 404, 'Nicht gefunden');
  } catch (e) {
    console.log('[server] ' + p + ': ' + e.message);
    if (!res.headersSent) json(res, { error: e.message }, 500); else res.end();
  }
});

// Login setzt das Cookie (separat, damit die Antwort oben schlank bleibt)
server.prependListener('request', (req, res) => {
  if (req.url === '/api/login' && req.method === 'POST') {
    const orig = res.writeHead;
    res.writeHead = function (code, h) {
      if (code === 200) res.setHeader('Set-Cookie', 'mxtv=' + token() + '; Path=/; Max-Age=31536000; HttpOnly; SameSite=Lax');
      return orig.apply(this, arguments);
    };
  }
});

(async () => {
  await channels.reload();
  rec.init(PORT);
  server.listen(PORT, () => console.log('[server] midnox TV-Server ' + VERSION + ' läuft auf Port ' + PORT));
  epg.update().then(() => rec.applyRules());
  setInterval(() => epg.update().then(() => rec.applyRules()), 6 * 3600000);
  setInterval(() => channels.reload(), 24 * 3600000);
})();
