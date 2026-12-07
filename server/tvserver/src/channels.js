// Senderlisten: eingebaute Quellen + eigene M3U-Listen einlesen und zu einer Senderliste zusammenführen
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const store = require('./store');

const DEF_DIR = path.join(__dirname, '..', 'defaults');
const RAW = 'https://raw.githubusercontent.com/jnk22/';
const BUILTIN = {
  kn_main: { name: 'Hauptsender', file: 'clean_tv_main.m3u', url: RAW + 'kodinerds-iptv/master/iptv/clean/clean_tv_main.m3u' },
  kn_regional: { name: 'Regionalprogramme', file: 'clean_tv_regional.m3u', url: RAW + 'kodinerds-iptv/master/iptv/clean/clean_tv_regional.m3u' },
  kn_extra: { name: 'Online-Sender ARD/ZDF', file: 'clean_tv_extra.m3u', url: RAW + 'kodinerds-iptv/master/iptv/clean/clean_tv_extra.m3u' },
  kn_atch: { name: 'Österreich & Schweiz', file: 'clean_tv_atch.m3u', url: RAW + 'kodinerds-iptv/master/iptv/clean/clean_tv_atch.m3u' },
  kn_local: { name: 'Lokalsender', file: 'clean_tv_local.m3u', url: RAW + 'kodinerds-iptv/master/iptv/clean/clean_tv_local.m3u' },
  // Adressen wie in der „Live TV“-Liste der FRITZ!Box (Telekom, teils Source-Specific Multicast)
  multicast: { name: 'Telekom Multicast', file: 'telekom_multicast.m3u', url: '', homeOnly: true },
};

const CACHE_DIR = path.join(store.DIR, 'cache');
let list = [];          // aktuelle Senderliste (sortiert)
let byId = new Map();
let lastLoad = 0;

function attr(line, key) {
  const m = line.match(new RegExp(key + '="([^"]*)"'));
  return m ? m[1] : '';
}

function parseM3u(text, src) {
  const out = [];
  const lines = text.split(/\r?\n/);
  let cur = null;
  for (let l of lines) {
    l = l.trim();
    if (!l) continue;
    if (l.startsWith('#EXTINF')) {
      const name = l.slice(l.lastIndexOf(',') + 1).trim();
      cur = { name: name || attr(l, 'tvg-name'), tvgId: attr(l, 'tvg-id'), logo: attr(l, 'tvg-logo'), group: attr(l, 'group-title') };
    } else if (l.startsWith('#')) {
      continue;
    } else if (cur) {
      let url = l, type = 'hls';
      // rtp://@239.35.10.1:10000 (normal) oder rtp://87.141.215.251@232.0.10.35:10000 (mit Quelle = SSM)
      const mc = url.match(/^(?:rtp|udp):\/\/(?:([0-9.]+)?@)?([0-9.]+):(\d+)/);
      if (mc) { type = 'mc'; url = (mc[1] ? mc[1] + '@' : '') + mc[2] + ':' + mc[3]; }
      else if (!/\.m3u8(\?|$)/i.test(url)) type = 'stream';
      const id = crypto.createHash('sha1').update(src.key + '|' + url).digest('hex').slice(0, 10);
      out.push(Object.assign(cur, { id, url, type, source: src.key, sourceName: src.name, homeOnly: !!src.homeOnly || type === 'mc' }));
      cur = null;
    }
  }
  return out;
}

async function fetchText(url) {
  const r = await fetch(url, { signal: AbortSignal.timeout(20000), headers: { 'User-Agent': 'midnox-tvserver' } });
  if (!r.ok) throw new Error('HTTP ' + r.status);
  return r.text();
}

// Eingebaute Liste: online aktualisieren (mit Cache), sonst die mitgelieferte Kopie
async function builtinText(key, online) {
  const b = BUILTIN[key];
  const cache = path.join(CACHE_DIR, b.file);
  if (online && b.url) {
    try {
      const t = await fetchText(b.url);
      if (t.includes('#EXTINF')) { fs.mkdirSync(CACHE_DIR, { recursive: true }); fs.writeFileSync(cache, t); return t; }
    } catch (e) { console.log('[sender] ' + b.name + ': online nicht erreichbar (' + e.message + '), nutze Kopie'); }
  }
  for (const f of [cache, path.join(DEF_DIR, b.file)]) { try { return fs.readFileSync(f, 'utf8'); } catch (e) {} }
  return '';
}

async function reload() {
  const cfg = store.get();
  const all = [];
  for (const key of Object.keys(BUILTIN)) {
    if (!cfg.sources[key]) continue;
    const text = await builtinText(key, cfg.sources.online);
    all.push(...parseM3u(text, Object.assign({ key }, BUILTIN[key])));
  }
  for (const [i, c] of (cfg.customM3u || []).entries()) {
    if (!c.url) continue;
    try {
      const text = /^https?:/.test(c.url) ? await fetchText(c.url) : fs.readFileSync(c.url, 'utf8');
      all.push(...parseM3u(text, { key: 'custom' + i, name: c.name || 'Eigene Liste', homeOnly: !!c.homeOnly }));
    } catch (e) { console.log('[sender] Eigene Liste ' + (c.name || c.url) + ': ' + e.message); }
  }
  // doppelte IDs entfernen
  const seen = new Set();
  const uniq = all.filter(c => !seen.has(c.id) && seen.add(c.id));
  // Standard-Reihenfolge = Reihenfolge der Quellen; eigene Nummern aus den Einstellungen
  uniq.forEach((c, i) => {
    const o = cfg.channels[c.id] || {};
    c.on = o.on !== undefined ? o.on : true;
    c.num = o.num || 1000 + i;
    c.origName = c.name;
    if (o.name) c.name = o.name;
    if (o.group) c.group = o.group;
    c.displayGroup = c.group && !/^(IPTV-|Entertain)/.test(c.group) ? c.group : c.sourceName;
  });
  uniq.sort((a, b) => a.num - b.num);
  list = uniq;
  byId = new Map(list.map(c => [c.id, c]));
  lastLoad = Date.now();
  console.log('[sender] ' + list.length + ' Sender geladen');
  return list;
}

function all() { return list; }
function get(id) { return byId.get(id); }

// Sender, die dieser Client sehen darf (externe Clients bekommen keine Heimnetz-Sender)
function visible(home) { return list.filter(c => c.on && (home || !c.homeOnly)); }

function setOverride(id, patch) {
  const cfg = store.get();
  cfg.channels[id] = Object.assign({}, cfg.channels[id], patch);
  store.save();
  const c = byId.get(id);
  if (c) Object.assign(c, patch);
}

// Neue Reihenfolge: Array von IDs → Nummern 1..n
function setOrder(ids) {
  const cfg = store.get();
  ids.forEach((id, i) => { cfg.channels[id] = Object.assign({}, cfg.channels[id], { num: i + 1 }); const c = byId.get(id); if (c) c.num = i + 1; });
  list.sort((a, b) => a.num - b.num);
  store.save();
}

module.exports = { reload, all, get, visible, setOverride, setOrder, parseM3u, BUILTIN, lastLoad: () => lastLoad };
