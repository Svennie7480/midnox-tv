// Einstellungen und Zustand – liegen als JSON in /config (Docker-Volume)
'use strict';
const fs = require('fs');
const path = require('path');

const DIR = process.env.CONFIG_DIR || '/config';
const FILE = path.join(DIR, 'config.json');

const DEFAULTS = {
  // Quellen: eingebaute Listen (Kodinerds = frei empfangbare Streams) und eigene M3U-Adressen
  sources: {
    kn_main: true,       // Deutsche Hauptsender (ARD, ZDF, 3sat, arte …)
    kn_extra: false,     // Online-Sender der Öffentlich-Rechtlichen
    kn_regional: true,   // Dritte Programme (NDR, WDR, BR …)
    kn_atch: false,      // Österreich & Schweiz
    kn_local: false,     // Lokalsender
    multicast: false,    // Telekom-Multicast – nur im Heimnetz
    online: true,        // eingebaute Listen zusätzlich aktuell von GitHub laden
  },
  customM3u: [],         // [{ name, url, homeOnly }]
  epgMagenta: true,      // eingebauter Programmführer (öffentliches MagentaTV-Programm, ca. 330 Sender)
  epgUrls: [],           // zusätzliche XMLTV-Adressen (auch .gz)
  epgDays: 3,
  channels: {},          // Überschreibungen je Sender-ID: { on, num, name, group }
  rules: [],             // Serienaufnahmen: { id, title, channel, padBefore, padAfter }
  recordings: [],        // geplante/laufende/fertige Aufnahmen
  padBefore: 2,          // Minuten Vorlauf
  padAfter: 5,           // Minuten Nachlauf
  keepDays: 0,           // 0 = Aufnahmen nie automatisch löschen
  password: '',          // leer = Weboberfläche nur aus dem Heimnetz
  mcInterface: '',       // IP der Netzwerkkarte für Multicast (leer = automatisch)
  homeNets: [],          // zusätzliche Heimnetze, z. B. "100.64.0.0/10" für Tailscale
};

let data = null;
let saveTimer = null;

function load() {
  try {
    fs.mkdirSync(DIR, { recursive: true });
    const raw = JSON.parse(fs.readFileSync(FILE, 'utf8'));
    data = Object.assign({}, DEFAULTS, raw);
    data.sources = Object.assign({}, DEFAULTS.sources, raw.sources || {});
  } catch (e) {
    data = JSON.parse(JSON.stringify(DEFAULTS));
  }
  return data;
}

function get() { return data || load(); }

function save(now) {
  clearTimeout(saveTimer);
  const write = () => {
    const tmp = FILE + '.tmp';
    fs.writeFileSync(tmp, JSON.stringify(data, null, 2));
    fs.renameSync(tmp, FILE);
  };
  if (now) write(); else saveTimer = setTimeout(write, 300);
}

module.exports = { get, save, load, DIR, DEFAULTS };
