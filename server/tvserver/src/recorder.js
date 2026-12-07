// Aufnahmen: einzeln aus dem Programmführer oder als Serienaufnahme (Regel nach Titel). Aufgenommen wird mit ffmpeg ohne Umwandeln.
'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { spawn } = require('child_process');
const store = require('./store');
const channels = require('./channels');
const epg = require('./epg');

const DIR = process.env.RECORDINGS_DIR || '/recordings';
const running = new Map();   // rec.id -> child process
let port = 8099;

const uid = () => crypto.randomBytes(5).toString('hex');
const safe = s => String(s || 'Aufnahme').replace(/[\\/:*?"<>|]+/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 90) || 'Aufnahme';
const p2 = n => String(n).padStart(2, '0');
function stamp(t) { const d = new Date(t); return d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate()) + ' ' + p2(d.getHours()) + '-' + p2(d.getMinutes()); }
const xml = s => String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

function list() { return store.get().recordings; }

function add(r) {
  const cfg = store.get();
  const dup = cfg.recordings.find(x => x.chId === r.chId && Math.abs(x.start - r.start) < 60000 && x.status !== 'abgebrochen');
  if (dup) return dup;
  const c = channels.get(r.chId);
  const rec = Object.assign({ id: uid(), chName: c ? c.name : '', status: 'geplant', padBefore: cfg.padBefore, padAfter: cfg.padAfter, created: Date.now() }, r);
  cfg.recordings.push(rec);
  store.save();
  return rec;
}

function cancel(id) {
  const cfg = store.get();
  const r = cfg.recordings.find(x => x.id === id);
  if (!r) return false;
  if (running.has(id)) { r.stopNow = true; running.get(id).kill('SIGINT'); }
  else if (r.status === 'geplant') r.status = 'abgebrochen';
  store.save();
  return true;
}

function remove(id, withFile) {
  const cfg = store.get();
  const r = cfg.recordings.find(x => x.id === id);
  if (!r) return false;
  if (running.has(id)) return false;
  if (withFile && r.file) { for (const f of [r.file, r.file.replace(/\.ts$/, '.nfo')]) try { fs.unlinkSync(f); } catch (e) {} try { fs.rmdirSync(path.dirname(r.file)); } catch (e) {} }
  cfg.recordings = cfg.recordings.filter(x => x.id !== id);
  store.save();
  return true;
}

function source(c) {
  if (c.type === 'mc') return 'http://127.0.0.1:' + port + '/mc/' + c.id;
  return c.url;
}

function start(r) {
  const c = channels.get(r.chId);
  if (!c) { r.status = 'fehler'; r.error = 'Sender nicht mehr vorhanden'; store.save(); return; }
  const end = r.stop + (r.padAfter || 0) * 60000;
  const secs = Math.max(30, Math.round((end - Date.now()) / 1000));
  const folder = path.join(DIR, safe(r.title));
  fs.mkdirSync(folder, { recursive: true });
  const base = safe(r.title) + ' (' + stamp(r.start) + ')' + (r.sub ? ' - ' + safe(r.sub) : '');
  let file = path.join(folder, base + '.ts');
  for (let i = 2; fs.existsSync(file) || fs.existsSync(file + '.part'); i++) file = path.join(folder, base + ' (Teil ' + i + ').ts');
  const part = file + '.part';
  const url = source(c);
  const args = ['-hide_banner', '-loglevel', 'warning', '-nostdin'];
  if (/^https?:/.test(url)) args.push('-reconnect', '1', '-reconnect_streamed', '1', '-reconnect_on_network_error', '1', '-reconnect_delay_max', '15', '-rw_timeout', '20000000');
  args.push('-i', url, '-c', 'copy', '-t', String(secs), '-f', 'mpegts', part);
  const p = spawn('ffmpeg', args, { stdio: ['ignore', 'ignore', 'pipe'] });
  let err = '';
  p.stderr.on('data', d => { err = (err + d).slice(-600); });
  running.set(r.id, p);
  Object.assign(r, { status: 'läuft', file, started: Date.now(), error: '' });
  store.save();
  console.log('[aufnahme] Start: ' + base + ' (' + c.name + ')');
  p.on('close', code => {
    running.delete(r.id);
    let size = 0;
    try { size = fs.statSync(part).size; } catch (e) {}
    if (size > 512 * 1024) {
      fs.renameSync(part, file);
      fs.writeFileSync(file.replace(/\.ts$/, '.nfo'), '<?xml version="1.0" encoding="UTF-8"?>\n<movie>\n  <title>' + xml(r.title + (r.sub ? ' – ' + r.sub : '')) + '</title>\n  <plot>' + xml(r.desc) + '</plot>\n  <studio>' + xml(c.name) + '</studio>\n  <premiered>' + new Date(r.start).toISOString().slice(0, 10) + '</premiered>\n  <genre>' + xml(r.cat || 'TV-Aufnahme') + '</genre>\n</movie>\n');
      r.status = 'fertig';
      if (r.stopNow) r.error = 'Vorzeitig gestoppt';
      r.size = size;
      if (code && !r.stopNow && Date.now() < end - 60000) { r.status = 'unvollständig'; r.error = err.trim().split('\n').pop(); }
    } else {
      try { fs.unlinkSync(part); } catch (e) {}
      r.status = r.stopNow ? 'abgebrochen' : 'fehler';
      r.error = err.trim().split('\n').pop() || 'Keine Daten empfangen';
    }
    delete r.stopNow;
    r.ended = Date.now();
    store.save();
    console.log('[aufnahme] Ende: ' + base + ' → ' + r.status);
  });
}

// Serienregeln gegen den Programmführer prüfen und neue Termine einplanen
function applyRules() {
  const cfg = store.get();
  const now = Date.now();
  for (const rule of cfg.rules) {
    const q = rule.title.toLowerCase();
    for (const c of channels.all()) {
      if (!c.on || (rule.chId && rule.chId !== c.id)) continue;
      for (const p of epg.forChannel(c)) {
        if (p.start < now) continue;
        const t = p.title.toLowerCase();
        if (rule.exact ? t !== q : !t.includes(q)) continue;
        add({ chId: c.id, title: p.title, sub: p.sub, desc: p.desc, cat: p.cat, start: p.start, stop: p.stop, ruleId: rule.id });
      }
    }
  }
}

function addRule(r) {
  const cfg = store.get();
  const rule = { id: uid(), title: String(r.title || '').trim(), chId: r.chId || '', exact: !!r.exact };
  if (!rule.title) return null;
  cfg.rules.push(rule);
  store.save();
  applyRules();
  return rule;
}

function removeRule(id) {
  const cfg = store.get();
  cfg.rules = cfg.rules.filter(r => r.id !== id);
  cfg.recordings = cfg.recordings.filter(r => !(r.ruleId === id && r.status === 'geplant'));
  store.save();
}

function tick() {
  const cfg = store.get();
  const now = Date.now();
  for (const r of cfg.recordings) {
    if (r.status !== 'geplant') continue;
    const end = r.stop + (r.padAfter || 0) * 60000;
    if (now >= end) { r.status = 'verpasst'; store.save(); continue; }
    if (now >= r.start - (r.padBefore || 0) * 60000) start(r);
  }
  // Aufräumen: alte Einträge und (optional) alte Dateien
  const keep = cfg.keepDays > 0 ? cfg.keepDays * 86400000 : 0;
  for (const r of [...cfg.recordings]) {
    if (keep && r.status === 'fertig' && r.ended && now - r.ended > keep) remove(r.id, true);
    else if (['verpasst', 'abgebrochen', 'fehler'].includes(r.status) && now - (r.ended || r.stop) > 14 * 86400000) remove(r.id, false);
  }
}

function init(p) {
  port = p;
  // Nach einem Neustart: laufende Aufnahmen gelten als unterbrochen und werden – falls noch Zeit ist – neu gestartet
  for (const r of store.get().recordings) if (r.status === 'läuft') r.status = Date.now() < r.stop ? 'geplant' : 'unvollständig';
  setInterval(tick, 10000);
  setInterval(applyRules, 10 * 60000);
  tick();
}

function disk() {
  try { const s = fs.statfsSync(DIR); return { free: s.bavail * s.bsize, total: s.blocks * s.bsize }; } catch (e) { return null; }
}

module.exports = { init, list, add, cancel, remove, addRule, removeRule, applyRules, disk, DIR, running: () => running.size };
