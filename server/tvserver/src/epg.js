// Programmführer (EPG): XMLTV-Quellen laden, auf die eigenen Sender filtern, zusammenführen
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const store = require('./store');
const channels = require('./channels');
const magenta = require('./magenta');

const OUT = path.join(store.DIR, 'epg.xml');
let progs = new Map();   // tvgId -> [{ start, stop, title, sub, desc, cat }]
let lastUpdate = 0, lastError = '', running = false, mgStat = null;

const ent = s => s.replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&apos;/g, "'").replace(/&#(\d+);/g, (m, n) => String.fromCodePoint(+n)).replace(/&amp;/g, '&');
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
const tag = (x, t) => { const m = x.match(new RegExp('<' + t + '(?:\\s[^>]*)?>([\\s\\S]*?)</' + t + '>')); return m ? ent(m[1].trim()) : ''; };

// "20261207201500 +0100" -> ms
function xmltvTime(s) {
  const m = String(s).match(/^(\d{4})(\d\d)(\d\d)(\d\d)(\d\d)(\d\d)?\s*([+-]\d{4})?/);
  if (!m) return 0;
  let t = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +(m[6] || 0));
  if (m[7]) { const sign = m[7][0] === '-' ? -1 : 1; t -= sign * (+m[7].slice(1, 3) * 60 + +m[7].slice(3)) * 60000; }
  return t;
}

async function download(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(120000), headers: { 'User-Agent': 'midnox-tvserver' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  let buf = Buffer.from(await r.arrayBuffer());
  if (buf[0] === 0x1f && buf[1] === 0x8b) buf = zlib.gunzipSync(buf);
  return buf.toString('utf8');
}

// Normalisierte ID, damit "DasErste.de", "daserste.de" und "Das Erste" zueinander finden
const norm = s => String(s || '').toLowerCase().replace(/\.(de|at|ch)$/, '').replace(/[^a-z0-9]/g, '').replace(/hd$/, '');

async function update() {
  if (running) return;
  running = true;
  const cfg = store.get();
  const chans = channels.all().filter(c => c.on);
  const want = new Map();     // normalisierte ID -> echte tvg-ids der Sender
  for (const c of chans) {
    for (const k of [c.tvgId, c.name]) { const n = norm(k); if (n) { if (!want.has(n)) want.set(n, new Set()); want.get(n).add(c.tvgId || c.id); } }
  }
  const now = Date.now(), until = now + (cfg.epgDays || 3) * 86400000, from = now - 6 * 3600000;
  const fresh = new Map();
  const errs = [];
  // 1. Eingebauter Programmführer (MagentaTV)
  if (cfg.epgMagenta !== false) {
    try {
      const g = await magenta.grab(chans, cfg.epgDays || 3);
      for (const [k, ps] of g.map) fresh.set(k, ps.slice());
      mgStat = { ok: g.ok, fail: g.fail, mapped: g.mapped };
      if (!magenta.list().length) errs.push('MagentaTV nicht erreichbar (Internet/DNS des NAS prüfen)');
      else if (g.mapped && !g.ok) errs.push('MagentaTV-Programm nicht erreichbar');
    } catch (e) { errs.push('MagentaTV: ' + e.message); mgStat = null; }
  }
  // 2. Zusätzliche XMLTV-Quellen – füllen Sender auf, für die es noch nichts gibt
  const fromMagenta = new Set(fresh.keys());
  for (const url of cfg.epgUrls || []) {
    try {
      const xml = await download(url);
      // Sender-Namen aus <channel> sammeln, damit auch Namens-Treffer klappen
      const alias = new Map();
      for (const m of xml.matchAll(/<channel\s+id="([^"]+)"[^>]*>([\s\S]*?)<\/channel>/g)) {
        const names = [...m[2].matchAll(/<display-name[^>]*>([^<]+)<\/display-name>/g)].map(x => ent(x[1]));
        alias.set(m[1], [m[1], ...names]);
      }
      let n = 0;
      for (const m of xml.matchAll(/<programme\s([^>]*)>([\s\S]*?)<\/programme>/g)) {
        const a = m[1], ch = (a.match(/channel="([^"]+)"/) || [])[1];
        if (!ch) continue;
        let targets = null;
        for (const k of alias.get(ch) || [ch]) { const t = want.get(norm(k)); if (t) { targets = t; break; } }
        if (!targets) continue;
        const start = xmltvTime((a.match(/start="([^"]+)"/) || [])[1]), stop = xmltvTime((a.match(/stop="([^"]+)"/) || [])[1]);
        if (!start || stop < from || start > until) continue;
        const p = { start, stop: stop || start + 3600000, title: tag(m[2], 'title'), sub: tag(m[2], 'sub-title'), desc: tag(m[2], 'desc'), cat: tag(m[2], 'category') };
        for (const id of targets) {
          if (fromMagenta.has(id)) continue;
          if (!fresh.has(id)) fresh.set(id, []);
          fresh.get(id).push(p);
        }
        n++;
      }
      console.log('[epg] ' + url + ': ' + n + ' Sendungen übernommen');
    } catch (e) { errs.push(url + ': ' + e.message); console.log('[epg] Fehler bei ' + url + ': ' + e.message); }
  }
  for (const arr of fresh.values()) {
    arr.sort((a, b) => a.start - b.start);
    // Dubletten aus mehreren Quellen entfernen
    for (let i = arr.length - 1; i > 0; i--) if (arr[i].start === arr[i - 1].start) arr.splice(i, 1);
  }
  if (fresh.size || (!(cfg.epgUrls || []).length && cfg.epgMagenta === false)) progs = fresh;
  lastUpdate = Date.now();
  lastError = errs.join(' · ');
  writeXml();
  running = false;
}

function fmt(t) {
  const d = new Date(t), p = n => String(n).padStart(2, '0');
  return d.getUTCFullYear() + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + p(d.getUTCHours()) + p(d.getUTCMinutes()) + '00 +0000';
}

// Eine XMLTV-Datei für alle aktiven Sender (für Emby, Jellyfin, midnox Live, TiviMate …)
function buildXml(chans) {
  const out = ['<?xml version="1.0" encoding="UTF-8"?>', '<tv generator-info-name="midnox TV-Server">'];
  for (const c of chans) {
    out.push('  <channel id="' + esc(c.tvgId || c.id) + '"><display-name>' + esc(c.name) + '</display-name>' + (c.logo ? '<icon src="' + esc(c.logo) + '"/>' : '') + '</channel>');
  }
  const done = new Set();
  for (const c of chans) {
    const id = c.tvgId || c.id;
    if (done.has(id)) continue;
    done.add(id);
    for (const p of progs.get(id) || []) {
      out.push('  <programme start="' + fmt(p.start) + '" stop="' + fmt(p.stop) + '" channel="' + esc(id) + '"><title lang="de">' + esc(p.title) + '</title>' +
        (p.sub ? '<sub-title lang="de">' + esc(p.sub) + '</sub-title>' : '') + (p.desc ? '<desc lang="de">' + esc(p.desc) + '</desc>' : '') + (p.year ? '<date>' + esc(p.year) + '</date>' : '') + (p.cat ? '<category lang="de">' + esc(p.cat) + '</category>' : '') + (p.img ? '<icon src="' + esc(p.img) + '"/>' : '') +
        (p.season || p.episode ? '<episode-num system="xmltv_ns">' + (p.season ? p.season - 1 : '') + '.' + (p.episode ? p.episode - 1 : '') + '.</episode-num><episode-num system="onscreen">' + (p.season ? 'S' + p.season : '') + (p.episode ? 'E' + p.episode : '') + '</episode-num>' : '') + '</programme>');
    }
  }
  out.push('</tv>');
  return out.join('\n');
}

function writeXml() {
  try { fs.writeFileSync(OUT, buildXml(channels.all().filter(c => c.on))); } catch (e) { console.log('[epg] Schreiben fehlgeschlagen: ' + e.message); }
}

function forChannel(c) { return progs.get(c.tvgId || c.id) || []; }

function nowNext(c, t) {
  const arr = forChannel(c); t = t || Date.now();
  const i = arr.findIndex(p => p.start <= t && p.stop > t);
  return { now: i >= 0 ? arr[i] : null, next: i >= 0 ? arr[i + 1] || null : arr.find(p => p.start > t) || null };
}

function status() {
  const on = channels.all().filter(c => c.on);
  return { lastUpdate, lastError, running, channels: on.length, withEpg: on.filter(c => forChannel(c).length).length, magenta: mgStat };
}

module.exports = { update, buildXml, forChannel, nowNext, status, xmltvTime };
