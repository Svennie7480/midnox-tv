// DNS-Ersatz: Das Alpine-Image (musl) bricht die Namensauflösung komplett ab, wenn der DNS-Server
// auf die IPv6-Anfrage (AAAA) mit SERVFAIL antwortet – passiert z. B. mit manchen Pi-hole/NAS-DNS.
// Dann fragen wir die IPv4-Adresse direkt beim DNS-Server ab (c-ares, ohne musl).
'use strict';
const dns = require('dns');
const orig = dns.lookup;

dns.lookup = function (host, opts, cb) {
  if (typeof opts === 'function') { cb = opts; opts = {}; }
  if (typeof opts === 'number') opts = { family: opts };
  opts = opts || {};
  orig.call(dns, host, opts, (err, addr, fam) => {
    if (!err || !/EAI_AGAIN|ENOTFOUND|SERVFAIL/.test(err.code || '')) return opts.all ? cb(err, addr) : cb(err, addr, fam);
    dns.resolve4(host, (e4, a4) => {
      const done = (list, family) => opts.all ? cb(null, list.map(address => ({ address, family }))) : cb(null, list[0], family);
      if (!e4 && a4 && a4.length) return done(a4, 4);
      dns.resolve6(host, (e6, a6) => (!e6 && a6 && a6.length) ? done(a6, 6) : cb(err));
    });
  });
};
