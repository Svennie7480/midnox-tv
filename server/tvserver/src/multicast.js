// Multicast → HTTP (wie udpxy): tritt einer Multicast-Gruppe bei und liefert den MPEG-TS-Strom per HTTP aus.
// Mehrere Zuschauer desselben Senders teilen sich einen Empfang. Braucht im Docker network_mode: host.
'use strict';
const dgram = require('dgram');
const os = require('os');
const store = require('./store');

const groups = new Map();   // "239.35.10.1:10000" -> { sock, clients:Set, bytes, since }

function iface() {
  const cfg = store.get();
  if (cfg.mcInterface) return cfg.mcInterface;
  for (const list of Object.values(os.networkInterfaces())) {
    for (const a of list || []) if (a.family === 'IPv4' && !a.internal && !a.address.startsWith('172.17.')) return a.address;
  }
  return undefined;
}

// RTP-Kopf entfernen (Telekom sendet RTP mit MPEG-TS als Nutzlast); reines UDP-TS bleibt unverändert
function payload(msg) {
  if (msg[0] === 0x47) return msg;
  if ((msg[0] & 0xc0) !== 0x80 || msg.length < 12) return null;
  let off = 12 + (msg[0] & 0x0f) * 4;
  if (msg[0] & 0x10) { if (msg.length < off + 4) return null; off += 4 + msg.readUInt16BE(off + 2) * 4; }
  let end = msg.length;
  if (msg[0] & 0x20) end -= msg[end - 1];   // Padding
  return off < end ? msg.subarray(off, end) : null;
}

// key: "239.35.10.1:10000" oder mit Quelle "87.141.215.251@232.0.10.35:10000"
function parse(key) {
  const m = key.match(/^(?:([0-9.]+)@)?([0-9.]+):(\d+)$/);
  return { src: m[1] || '', addr: m[2], port: +m[3] };
}

function join(g, how) {
  const { src, addr } = parse(g.key);
  const fn = src ? (how === 'drop' ? 'dropSourceSpecificMembership' : 'addSourceSpecificMembership') : (how === 'drop' ? 'dropMembership' : 'addMembership');
  if (src) g.sock[fn](src, addr, iface()); else g.sock[fn](addr, iface());
}

function open(key) {
  const { port } = parse(key);
  const g = { sock: dgram.createSocket({ type: 'udp4', reuseAddr: true }), clients: new Set(), bytes: 0, since: Date.now(), key };
  g.sock.on('message', msg => {
    const p = payload(msg);
    if (!p) return;
    g.bytes += p.length;
    for (const res of g.clients) {
      if (res.writableLength > 8 * 1024 * 1024) { res.destroy(); continue; }   // zu langsamer Client
      res.write(p);
    }
  });
  g.sock.on('error', e => { console.log('[multicast] ' + key + ': ' + e.message); close(key); });
  g.sock.bind(port, () => {
    try { join(g); g.sock.setRecvBufferSize?.(4 * 1024 * 1024); console.log('[multicast] Empfang gestartet: ' + key + ' über ' + (iface() || 'Standard')); }
    catch (e) { console.log('[multicast] Beitritt fehlgeschlagen ' + key + ': ' + e.message); close(key); }
  });
  groups.set(key, g);
  return g;
}

function close(key) {
  const g = groups.get(key);
  if (!g) return;
  groups.delete(key);
  for (const res of g.clients) res.end();
  try { join(g, 'drop'); } catch (e) {}
  try { g.sock.close(); } catch (e) {}
  console.log('[multicast] Empfang beendet: ' + key);
}

function serve(key, req, res) {
  const g = groups.get(key) || open(key);
  res.writeHead(200, { 'Content-Type': 'video/mp2t', 'Cache-Control': 'no-cache', 'Connection': 'close' });
  g.clients.add(res);
  // Kommt nach 6 Sekunden nichts an, ist Multicast an diesem Anschluss nicht verfügbar
  const check = setTimeout(() => { if (!g.bytes && groups.get(key) === g) { console.log('[multicast] keine Daten auf ' + key); res.end(); } }, 6000);
  const done = () => { clearTimeout(check); g.clients.delete(res); if (!g.clients.size) setTimeout(() => { if (!g.clients.size && groups.get(key) === g) close(key); }, 3000); };
  req.on('close', done);
  res.on('close', done);
}

function status() {
  return [...groups.values()].map(g => ({ key: g.key, clients: g.clients.size, mbit: +(g.bytes * 8 / 1e6 / Math.max(1, (Date.now() - g.since) / 1000)).toFixed(1) }));
}

module.exports = { serve, status, payload };
