// Heimnetz-Erkennung: private Adressbereiche + eigene Netze aus den Einstellungen
'use strict';

function ipToInt(ip) {
  const p = ip.split('.').map(Number);
  if (p.length !== 4 || p.some(n => !(n >= 0 && n <= 255))) return null;
  return ((p[0] << 24) >>> 0) + (p[1] << 16) + (p[2] << 8) + p[3];
}

function inCidr(ip, cidr) {
  const [base, bits] = cidr.split('/');
  const a = ipToInt(ip), b = ipToInt(base), n = Number(bits);
  if (a == null || b == null || !(n >= 0 && n <= 32)) return false;
  const mask = n === 0 ? 0 : (0xffffffff << (32 - n)) >>> 0;
  return ((a & mask) >>> 0) === ((b & mask) >>> 0);
}

const PRIVATE = ['10.0.0.0/8', '172.16.0.0/12', '192.168.0.0/16', '127.0.0.0/8', '169.254.0.0/16'];

function clientIp(req) {
  let ip = (req.socket.remoteAddress || '').replace(/^::ffff:/, '');
  if (ip === '::1') ip = '127.0.0.1';
  return ip;
}

// Bewusst KEIN X-Forwarded-For: sonst könnte sich jeder von außen als Heimnetz ausgeben
// Kommt die Anfrage über einen Reverse-Proxy (z. B. von außen über die Domain), gilt sie als extern.
function isHome(req, extra) {
  if (req.headers['x-forwarded-for'] || req.headers['x-real-ip'] || req.headers['forwarded']) return false;
  const ip = clientIp(req);
  if (ip.includes(':')) return /^(fe80|fc|fd)/i.test(ip);
  return PRIVATE.concat(extra || []).some(c => inCidr(ip, c));
}

module.exports = { isHome, clientIp, inCidr };
