// Eingebauter Programmführer: holt das öffentliche TV-Programm von web.magentatv.de (ohne Login, ca. 330 Sender).
'use strict';
const fs = require('fs');
const path = require('path');
const store = require('./store');

const API = 'https://api.prod.sngtv.magentatv.de/EPG/JSON/';
const CACHE = path.join(store.DIR, 'cache', 'magenta_channels.json');
let session = null;      // { headers, until }
let mgChannels = [];     // [{ id, name }]

// Namen vereinheitlichen: "Das Erste HD" = "Das Erste", "NDR Fernsehen Hamburg" = "NDR Hamburg"
const norm = s => String(s || '').toLowerCase().replace(/\b(u?hd|sd)\b/g, '').replace(/fernsehen/g, '').replace(/[^a-z0-9äöü]/g, '');

// Sender, deren Namen sich zu stark unterscheiden
const ALIAS = {
  wdr: 'WDR Fernsehen Köln', wdrbergischesland: 'WDR Fernsehen Wuppertal', wdrmünsterland: 'WDR Fernsehen Münster', wdrostwestfalen: 'WDR Fernsehen Bielefeld',
  wdrsüdwestfalen: 'WDR Fernsehen Siegen', wdrruhr: 'WDR Fernsehen Essen', swrbadenwürttemberg: 'SWR Fernsehen BW', swrrheinlandpfalz: 'SWR Fernsehen RP',
  folxtv: 'FOLX MUSIC TELEVISION', zwei2musictv: 'ZWEI MUSIC TELEVISION', one1musictv: 'ONE MUSIC TELEVISION', deutschesmusik: 'DMF',
  br: 'BR Fernsehen Süd', brsüd: 'BR Fernsehen Süd', brnord: 'BR Fernsehen Nord', hr: 'hr-fernsehen', rbb: 'rbb fernsehen Berlin', rbbberlin: 'rbb fernsehen Berlin', rbbbrandenburg: 'rbb fernsehen Brandenburg',
  mdr: 'MDR-Fernsehen Sachsen', mdrsachsen: 'MDR-Fernsehen Sachsen', mdrsachsenanhalt: 'MDR-Fernsehen Sachsen-Anhalt', mdrthüringen: 'MDR-Fernsehen Thüringen',
  ndr: 'NDR Fernsehen Hamburg', sr: 'SR Fernsehen', radiobremen: 'Radio Bremen TV', euronewsdeutsch: 'Euronews Deutsch', one: 'ONE', schlagerdeluxe: 'SCHLAGER DELUXE',
  sat1: 'SAT.1', sat1gold: 'SAT.1 GOLD', rtlplus: 'RTLup', pro7maxx: 'ProSieben MAXX', kabel1doku: 'Kabel Eins Doku', zdfinfokanal: 'ZDFinfo', ardone: 'ONE', bayernsüd: 'BR Fernsehen Süd', tagesschau24: 'tagesschau24', togoplus: 'TOGGO plus', prosieben: 'ProSieben', pro7: 'ProSieben', rtl2: 'RTLZWEI', rtlii: 'RTLZWEI', kabel1: 'Kabel Eins', kabeleins: 'Kabel Eins', superrtl: 'Super RTL', ntv: 'ntv', tele5: 'TELE 5', sport1: 'SPORT1',
};

async function post(url, body, headers, raw) {
  const r = await fetch(API + url, { method: 'POST', headers: Object.assign({ 'Content-Type': 'application/json', 'User-Agent': 'Mozilla/5.0 midnox-tvserver' }, headers), body: raw ? body : JSON.stringify(body), signal: AbortSignal.timeout(30000) });
  if (!r.ok) throw new Error('MagentaTV HTTP ' + r.status);
  return r;
}

async function login() {
  if (session && session.until > Date.now()) return session.headers;
  const r = await post('Authenticate?SID=firstup&T=Windows_chrome_118', '{"terminalid":"00:00:00:00:00:00","mac":"00:00:00:00:00:00","terminaltype":"WEBTV","utcEnable":1,"timezone":"Etc/GMT0","userType":3,"terminalvendor":"Unknown"}', {}, true);
  const j = await r.json();
  if (!j.csrfToken) throw new Error('MagentaTV: kein Zugangsschlüssel erhalten');
  const sc = r.headers.getSetCookie ? r.headers.getSetCookie() : [];
  const cookie = ['JSESSIONID', 'CSESSIONID', 'CSRFSESSION'].map(n => { const c = sc.find(x => x.startsWith(n + '=')); return c ? c.split(';')[0] : null; }).filter(Boolean).join('; ');
  session = { headers: { X_CSRFTOKEN: j.csrfToken, Cookie: cookie }, until: Date.now() + 30 * 60000 };
  return session.headers;
}

async function loadChannels() {
  try {
    const h = await login();
    const j = await (await post('AllChannel', { channelNamespace: 2, filterlist: [{ key: 'IsHide', value: '-1' }], metaDataVer: 'Channel/1.1', properties: [{ include: '/channellist/logicalChannel/contentId,/channellist/logicalChannel/name', name: 'logicalChannel' }], returnSatChannel: 0 }, h)).json();
    const list = (j.channellist || []).map(c => ({ id: String(c.contentId), name: c.name })).filter(c => !/^(Testkanal|Meine Aufnahmen)/.test(c.name));
    if (list.length) { mgChannels = list; fs.mkdirSync(path.dirname(CACHE), { recursive: true }); fs.writeFileSync(CACHE, JSON.stringify(list)); }
  } catch (e) {
    console.log('[magenta] Senderliste nicht ladbar: ' + e.message);
    if (!mgChannels.length) try { mgChannels = JSON.parse(fs.readFileSync(CACHE, 'utf8')); } catch (e2) {}
  }
  return mgChannels;
}

// Passenden MagentaTV-Sender für einen eigenen Sender finden (eigene Zuordnung hat Vorrang)
function match(c) {
  const o = store.get().channels[c.id] || {};
  if (o.epgId === '-') return null;
  if (o.epgId) return mgChannels.find(m => m.id === o.epgId) || null;
  const by = new Map(mgChannels.map(m => [norm(m.name), m]));
  for (const k of [c.name, c.origName, (c.tvgId || '').replace(/\.(de|at|ch)(@.*)?$/i, '')]) {
    const n = norm(k);
    if (!n) continue;
    if (by.has(n)) return by.get(n);
    if (ALIAS[n]) return mgChannels.find(m => m.name === ALIAS[n]) || null;
  }
  return null;
}

// "2026-12-07 20:15:00 UTC+01:00" -> ms
function parseTime(s) {
  const m = String(s).match(/^(\d{4})-(\d\d)-(\d\d) (\d\d):(\d\d):(\d\d)(?: UTC([+-])(\d\d):(\d\d))?/);
  if (!m) return 0;
  let t = Date.UTC(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]);
  if (m[7]) t -= (m[7] === '-' ? -1 : 1) * (+m[8] * 60 + +m[9]) * 60000;
  return t;
}

const day = d => { const p = n => String(n).padStart(2, '0'); return d.getUTCFullYear() + p(d.getUTCMonth() + 1) + p(d.getUTCDate()) + p(d.getUTCHours()) + '0000'; };

async function programmes(mgId, from, to) {
  const h = await login();
  const j = await (await post('PlayBillList', {
    count: -1, isFillProgram: 1, offset: 0, type: 2, channelid: mgId, begintime: day(new Date(from)), endtime: day(new Date(to)),
    properties: [{ include: 'endtime,genres,id,name,starttime,channelid,pictures,introduce,subName,seasonNum,subNum,producedate,country', name: 'playbill' }],
  }, h)).json();
  return (j.playbilllist || []).map(p => ({
    start: parseTime(p.starttime), stop: parseTime(p.endtime), title: p.name || '', sub: p.subName || '', desc: p.introduce || '',
    cat: (p.genres || '').split(',')[0].trim(), img: (p.pictures && p.pictures[0] && p.pictures[0].href || '').replace(/^http:/, 'https:'),
    season: +p.seasonNum || 0, episode: +p.subNum || 0, year: (p.producedate || '').slice(0, 4),
  })).filter(p => p.start && p.stop > p.start && p.title && !/^Sendepause$/i.test(p.title));
}

// Programm für alle zugeordneten Sender holen; liefert Map(Sender-Schlüssel -> Sendungen)
async function grab(chans, days) {
  if (!mgChannels.length) await loadChannels();
  const from = Date.now() - 6 * 3600000, to = Date.now() + days * 86400000;
  const jobs = new Map();   // mgId -> [eigene Schlüssel]
  for (const c of chans) { const m = match(c); if (m) { if (!jobs.has(m.id)) jobs.set(m.id, []); jobs.get(m.id).push(c.tvgId || c.id); } }
  const out = new Map();
  const ids = [...jobs.keys()];
  let ok = 0, fail = 0;
  // nacheinander abfragen: parallele Anfragen in einer Sitzung liefern beim Dienst oft leere Listen
  for (const id of ids) {
    let ps = null;
    for (let tries = 0; tries < 3 && !(ps && ps.length); tries++) {
      try { ps = await programmes(id, from, to); }
      catch (e) { if (/401|403/.test(e.message)) session = null; }
      if (!(ps && ps.length)) await new Promise(r => setTimeout(r, 800 * (tries + 1)));
    }
    if (ps && ps.length) { for (const k of jobs.get(id)) out.set(k, ps); ok++; } else fail++;
    await new Promise(r => setTimeout(r, 120));
  }
  console.log('[magenta] Programm für ' + ok + ' Sender geladen' + (fail ? ', ' + fail + ' Fehler' : ''));
  return { map: out, ok, fail, mapped: jobs.size };
}

module.exports = { grab, loadChannels, match, list: () => mgChannels, parseTime };
