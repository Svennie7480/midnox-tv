/* Station Zero: turn-based exploration, deterministic incidents and persistent mission consequences. */
(function (root, factory) {
  if (typeof module === "object") module.exports = factory();
  else root.AbyssSurvival = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const LEVELS = {
    story: { name: "Story", cost: 0.6, interval: 6, budget: 48, threat: 0.65, damage: 0.6, digits: 3 },
    normal: { name: "Normal", cost: 1, interval: 5, budget: 42, threat: 1, damage: 1, digits: 3 },
    hard: { name: "Schwer", cost: 1.3, interval: 4, budget: 36, threat: 1.25, damage: 1.3, digits: 4 },
    nightmare: { name: "Albtraum", cost: 1.6, interval: 3, budget: 32, threat: 1.5, damage: 1.6, digits: 4 },
  };
  const ITEMS = {
    battery: { name: "Batterie", description: "+18 Energie" },
    oxygen: { name: "Luftreserve", description: "+24 Luft" },
    kit: { name: "Werkzeug", description: "Bei Lecks und blockierten Türen einsetzbar" },
    medkit: { name: "Med-Kit", description: "Versorgt die am stärksten verletzte Person" },
    keycard: { name: "Archivkarte", description: "Öffnet das Forschungsarchiv" },
  };
  const CREW = { mara: "Mara", jonas: "Jonas", lia: "Lia" };
  const CLUES = {
    log: { title: "Lücken im Stationslog", text: "Losgelöste Zeitstempel erscheinen vor Ankunft von Abyss Sieben." },
    sample: { title: "Probe K-17", text: "Die Probe reagierte bereits auf Impulse, bevor sie Licht abgab." },
    medical: { title: "Schlafprotokoll", text: "Drei Besatzungsmitglieder beschrieben denselben Rhythmus im Traum." },
    archive: { title: "Versiegelte Forschungsakte", text: "Die Projektleitung ließ das Signal beobachten. Der Ursprung blieb ungeklärt." },
    dock: { title: "Letzter Schleusenbericht", text: "Die äußere Kamera zeichnete Bewegungen auf, obwohl der Strahler aus war." },
    decoded: { title: "Archivkopie", text: "Die gesicherte Akte enthält ein Signal mit einem zukünftigen Zeitstempel." },
  };
  const ROOMS = {
    bridge: {
      name: "Kontrollraum", img: "bridge", links: ["corridor"], items: ["battery"], clue: "log",
      text: "Die Anzeigen registrieren einen zweiten Kontakt. Auf einem Bildschirm läuft ein altes Stationslog.",
      coords: [1, 0],
    },
    corridor: {
      name: "Verbindungsgang", img: "corridor", links: ["bridge", "reactor", "lab", "medbay", "dock"],
      items: ["kit"], text: "Die Luft schmeckt metallisch. Hinter der Wand ziehen unregelmäßige Schwingungen vorbei.",
      coords: [1, 1],
    },
    reactor: {
      name: "Maschinenraum", img: "reactor", links: ["corridor"], items: ["battery"],
      text: "Die Energieversorgung läuft im Notbetrieb. Ein isoliertes Relaissystem wartet auf eine neue Konfiguration.",
      coords: [0, 1],
    },
    lab: {
      name: "Forschungslabor", img: "lab", links: ["corridor", "archive"], items: ["keycard"], clue: "sample",
      text: "Die Probenkammer pulsiert schwach. Auf dem Tisch liegt die Zugangskarte zum versiegelten Archiv.",
      coords: [2, 1],
    },
    medbay: {
      name: "Krankenstation", img: "lab", visual: "medbay", links: ["corridor"], items: ["medkit"], clue: "medical",
      text: "Die medizinische Konsole zeigt ungewöhnliche Schlafprotokolle. Ein Notfallkoffer ist noch versiegelt.",
      coords: [0, 2],
    },
    dock: {
      name: "Schleuse", img: "dock", links: ["corridor"], items: ["oxygen", "kit"], clue: "dock",
      text: "Das Rettungsfahrzeug ist angekoppelt. Im Versorgungsschrank liegen Notvorräte.",
      coords: [1, 2],
    },
    archive: {
      name: "Forschungsarchiv", img: "bridge", visual: "archive", links: ["lab"], items: [], clue: "archive",
      text: "Ein physisches Datenterminal schützt die letzte Forschungsakte mit einem Zahlencode.",
      coords: [2, 2],
    },
  };
  const ACHIEVEMENTS = {
    horror_contact: { title: "Hinter dem Glas", description: "Das erste Horror-Manöver bestehen." },
    horror_survivor: { title: "Sie folgen euch", description: "Alle drei Horror-Begegnungen bestehen." },
    horror_final: { title: "Die letzte Antwort", description: "Alle Finale-Phasen ohne Fehlschlag abschließen." },
    explorer: { title: "Jeder Winkel", description: "Alle sieben Räume erkunden." },
    engineer: { title: "Strom aus der Tiefe", description: "Das Relais-System stabilisieren." },
    investigator: { title: "Was sie verschwiegen", description: "Die Forschungsakte entschlüsseln." },
    survivor: { title: "Aus der Dunkelheit", description: "Beide Stationsziele erreichen." },
    medic: { title: "Niemand bleibt zurück", description: "Eine verletzte Person versorgen." },
    shadow: { title: "Unter dem Radar", description: "Eine Begegnung mit dem Wesen durch Verstecken überstehen." },
    nightmare: { title: "Tiefe der Angst", description: "Beide Stationsziele auf Albtraum erreichen." },
  };

  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const uniq = (arr, id) => { if (!arr.includes(id)) arr.push(id); };
  const n = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
  const level = s => LEVELS[s.difficulty];
  function random(seed, salt) {
    let v = ((seed >>> 0) ^ Math.imul(salt + 1, 0x9e3779b9)) >>> 0;
    v = Math.imul(v ^ (v >>> 16), 0x85ebca6b) >>> 0;
    v = Math.imul(v ^ (v >>> 13), 0xc2b2ae35) >>> 0;
    return (v ^ (v >>> 16)) >>> 0;
  }
  function allowed(state) {
    return !!state && !state.ended && !["choice", "scan", "stay", "hold", "escape", "emergency"].includes(state.scene);
  }
  function fresh(difficulty) {
    if (!LEVELS[difficulty]) throw Error("Unbekannter Schwierigkeitsgrad");
    return {
      version: 1, difficulty, active: false, location: "bridge", step: 0, threat: 9, hull: 100,
      visited: ["bridge"], searched: [], completed: [], clues: [], inventory: {},
      injury: { mara: 0, jonas: 0, lia: 0 }, log: [], event: null, lastEvent: "", puzzle: null,
      achievements: [], incidents: 0, quiet: 0, finished: false, forced: false,
      notice: "Stationsziele: Energieversorgung stabilisieren und die Forschungsakte sichern.",
    };
  }
  function restore(state) {
    if (!state.station) return null;
    const s = state.station;
    if (s.version !== 1 || !LEVELS[s.difficulty] || !ROOMS[s.location] ||
        !n(s.step, 80) || !n(s.threat, 100) || !n(s.hull, 100)) throw Error("Ungültiges Stationsprotokoll");
    for (const [key, valid] of [
      ["visited", ROOMS], ["searched", ROOMS], ["completed", { reactor: 1, archive: 1 }],
      ["clues", CLUES], ["achievements", ACHIEVEMENTS]
    ]) {
      if (!Array.isArray(s[key]) || s[key].some(id => !Object.prototype.hasOwnProperty.call(valid, id)))
        throw Error("Ungültige Stationsdaten");
      s[key] = [...new Set(s[key])];
    }
    if (!s.inventory || Object.keys(s.inventory).some(k => !ITEMS[k] || !n(s.inventory[k], 2)))
      throw Error("Ungültiges Inventar");
    if (!s.injury || Object.keys(CREW).some(k => !n(s.injury[k], 3))) throw Error("Ungültiger Crew-Zustand");
    if (!Array.isArray(s.log) || s.log.some(x => typeof x !== "string")) throw Error("Ungültiges Protokoll");
    if (!n(s.incidents, 80) || !n(s.quiet, 3)) throw Error("Ungültige Aktionsdaten");
    if (s.event && (!EVENTS[s.event.id] || !CREW[s.event.crew])) throw Error("Ungültiger Zwischenfall");
    if (s.puzzle) {
      const p = s.puzzle;
      if (!["reactor", "archive"].includes(p.id) || s.location !== p.id ||
          !Array.isArray(p.target) || !Array.isArray(p.input) || !n(p.attempts, 2))
        throw Error("Ungültiges Manöver");
      if (p.id === "reactor" && (p.target.length !== 4 || p.input.length !== 4 ||
          [...p.target, ...p.input].some(x => x !== 0 && x !== 1))) throw Error("Ungültige Relais");
      if (p.id === "archive" && (p.target.length !== level(s).digits || p.input.length > p.target.length ||
          [...p.target, ...p.input].some(x => !n(x, 9)))) throw Error("Ungültiger Code");
    }
    if (s.forced || state.ended) s.active = false;
    return s;
  }
  function enter(state, difficulty = "normal") {
    if (!allowed(state)) throw Error("In dieser Missionsphase ist die Station nicht mehr erreichbar.");
    const s = restore(state) || (state.station = fresh(difficulty));
    if (s.forced) throw Error("Die Station musste geräumt werden.");
    s.active = true;
    return s;
  }
  function leave(state) {
    const s = must(state);
    if (s.event || s.puzzle) throw Error("Schließe zuerst das aktuelle Manöver ab.");
    s.active = false;
    return s;
  }
  function must(state) {
    const s = state && state.station;
    if (!s || !s.active || state.ended) throw Error("Die Station ist nicht geöffnet.");
    return s;
  }
  function log(s, message) {
    s.notice = message;
    s.log.push(message);
    if (s.log.length > 40) s.log.shift();
  }
  function stat(state, id, amount) {
    state[id] = clamp(state[id] + amount, 0, ["energy", "air"].includes(id) ? 100 : 20);
  }
  function take(s, item) {
    if (!(s.inventory[item] > 0)) throw Error("Gegenstand fehlt: " + ITEMS[item].name);
    s.inventory[item]--;
  }
  function add(s, item) { s.inventory[item] = Math.min(2, (s.inventory[item] || 0) + 1); }
  function award(s, id) { uniq(s.achievements, id); }
  function clue(s, id) { if (id) uniq(s.clues, id); }
  function injure(state, who, damage) {
    const s = state.station;
    s.injury[who] = clamp(s.injury[who] + damage, 0, 3);
    state.loyalty[who] = clamp(state.loyalty[who] - damage, 0, 10);
    stat(state, "trust", -damage);
  }
  function harm(s, damage) { s.hull = clamp(s.hull - Math.ceil(damage * level(s).damage), 0, 100); }
  function threat(s, change) { s.threat = clamp(s.threat + Math.round(change * level(s).threat), 0, 100); }
  function check(state) {
    const s = state.station;
    if (s.visited.length === Object.keys(ROOMS).length) award(s, "explorer");
    if (s.completed.length === 2 && !s.finished) {
      s.finished = true;
      stat(state, "trust", 2);
      stat(state, "knowledge", 2);
      award(s, "survivor");
      if (s.difficulty === "nightmare") award(s, "nightmare");
      log(s, "Stationsziele erfüllt. Die Crew besitzt eine gesicherte Akte und stabile Ersatzenergie.");
    }
    if (state.air <= 23 || state.energy <= 18 || s.hull <= 15 || s.step >= level(s).budget) {
      s.forced = true;
      s.active = false;
      s.event = null;
      s.puzzle = null;
      log(s, "Räumung: Die verbleibenden Reserven erlauben keine weitere Erkundung. Die Mission geht weiter.");
    }
  }
  function eventFor(state) {
    const s = state.station, r = random(state.seed, s.step + 47);
    const pool = s.threat >= 64 ? ["contact", "contact", "leak", "panic"] :
      ["leak", "blackout", "contact", "panic", "jam"];
    let id = pool[r % pool.length];
    if (id === s.lastEvent) id = pool.find(x => x !== id);
    return { id, crew: Object.keys(CREW)[(r >>> 5) % 3] };
  }
  function tick(state, energy, air, noise) {
    const s = state.station, d = level(s);
    stat(state, "energy", -Math.ceil(energy * d.cost));
    stat(state, "air", -Math.ceil(air * d.cost));
    threat(s, noise);
    s.step++;
    check(state);
    if (!s.active || s.event || s.puzzle) return;
    if (s.step % d.interval === 0 || (s.threat >= 82 && s.step % 2 === 0)) {
      s.event = eventFor(state);
      s.incidents++;
      s.lastEvent = s.event.id;
    }
  }
  function idle(state) {
    const s = must(state);
    if (s.event || s.puzzle) throw Error("Eine Entscheidung oder ein Manöver ist noch offen.");
    return s;
  }
  function canMove(state, id) {
    const s = state.station;
    return !!s && !!ROOMS[id] && ROOMS[s.location].links.includes(id) &&
      (id !== "archive" || !!s.inventory.keycard);
  }
  function move(state, id) {
    const s = idle(state);
    if (!canMove(state, id)) throw Error("Dieser Weg ist nicht zugänglich.");
    s.location = id;
    uniq(s.visited, id);
    log(s, ROOMS[id].name + " erreicht. Jede Bewegung verbraucht Reserven.");
    tick(state, 1, 1, 6);
    return s;
  }
  function search(state) {
    const s = idle(state), room = ROOMS[s.location];
    if (s.searched.includes(s.location)) throw Error("Dieser Raum wurde bereits durchsucht.");
    uniq(s.searched, s.location);
    room.items.forEach(id => add(s, id));
    clue(s, room.clue);
    const found = room.items.map(id => ITEMS[id].name).concat(room.clue ? [CLUES[room.clue].title] : []);
    log(s, "Gefunden: " + (found.length ? found.join(" · ") : "keine Vorräte") + ".");
    if (room.clue) stat(state, "knowledge", 1);
    tick(state, 0, 1, 4);
    return s;
  }
  function use(state, item) {
    const s = idle(state);
    if (item === "battery") {
      take(s, item); stat(state, "energy", 18); log(s, "Ersatzbatterie eingesetzt: +18 Energie.");
    } else if (item === "oxygen") {
      take(s, item); stat(state, "air", 24); log(s, "Luftreserve freigegeben: +24 Luft.");
    } else if (item === "medkit") {
      const who = Object.keys(CREW).sort((a, b) => s.injury[b] - s.injury[a])[0];
      if (!s.injury[who]) throw Error("Niemand ist verletzt.");
      take(s, item); s.injury[who] = Math.max(0, s.injury[who] - 2);
      state.loyalty[who] = clamp(state.loyalty[who] + 1, 0, 10);
      stat(state, "trust", 1); award(s, "medic"); log(s, CREW[who] + " wurde versorgt.");
    } else throw Error("Dieser Gegenstand wird bei einem passenden Zwischenfall verwendet.");
    tick(state, 0, 0, 1);
    return s;
  }
  function quiet(state) {
    const s = idle(state);
    if (s.quiet >= 3) throw Error("Keine weitere stille Pause möglich.");
    s.quiet++;
    log(s, "Licht und Geräusche reduziert. Der Kontakt zieht vorübergehend weiter.");
    tick(state, 0, 2, -24);
    return s;
  }
  function toggleRelay(input, i) {
    const out = input.slice();
    out[i] ^= 1;
    out[(i + 1) % 4] ^= 1;
    return out;
  }
  function beginPuzzle(state) {
    const s = idle(state), id = s.location;
    if (!["reactor", "archive"].includes(id) || s.completed.includes(id))
      throw Error("Hier ist kein offenes Manöver.");
    let input = id === "reactor" ? [0, 0, 0, 0] : [];
    let target = [];
    if (id === "reactor") {
      target = input.slice();
      const r = random(state.seed, 103);
      target = toggleRelay(target, r % 4);
      if (s.difficulty !== "story") target = toggleRelay(target, ((r % 4) + 1 + ((r >>> 6) % 3)) % 4);
      if (target.every(v => v === 0)) target = toggleRelay(target, 0);
    } else {
      for (let i = 0; i < level(s).digits; i++) target.push(random(state.seed, 201 + i) % 10);
    }
    s.puzzle = { id, input, target, attempts: 0 };
    log(s, id === "reactor" ? "Relaissteuerung übernommen." : "Code des Datenarchivs wird analysiert.");
    return s;
  }
  function puzzleInput(state, key) {
    const s = must(state), p = s.puzzle;
    if (!p || s.event) throw Error("Kein aktives Manöver.");
    if (key === "cancel") {
      s.puzzle = null;
      log(s, "Manöver abgebrochen.");
      tick(state, 0, 1, 0);
    } else if (key === "clear") {
      p.input = p.id === "reactor" ? [0, 0, 0, 0] : [];
    } else if (key === "submit") {
      if (p.input.length !== p.target.length) throw Error("Die Eingabe ist noch unvollständig.");
      if (p.input.every((v, i) => v === p.target[i])) {
        uniq(s.completed, p.id);
        if (p.id === "reactor") {
          stat(state, "energy", s.injury.jonas >= 2 ? 10 : 24);
          s.hull = clamp(s.hull + 16, 0, 100); award(s, "engineer");
          log(s, "Energieversorgung stabilisiert. Ersatzkreise und Strukturüberwachung sind wieder online.");
        } else {
          clue(s, "decoded"); award(s, "investigator"); stat(state, "knowledge", 4);
          state.flags.backup = true;
          log(s, "Forschungsakte kopiert und gesichert. Die Spur ist Teil deiner Mission.");
        }
        s.puzzle = null;
        tick(state, 0, 1, 3);
      } else {
        p.attempts++;
        log(s, "Fehlversuch: Notreserve belastet. Die Zielkonfiguration bleibt sichtbar.");
        if (p.attempts >= 2) {
          s.puzzle = null;
          harm(s, 7);
          log(s, "Manöver unterbrochen. Neuer Versuch möglich, solange Reserven reichen.");
        } else p.input = p.id === "reactor" ? [0, 0, 0, 0] : [];
        tick(state, 4, 2, 9);
      }
    } else if (/^\d$/.test(key)) {
      const i = Number(key);
      if (p.id === "reactor" && i < 4) p.input = toggleRelay(p.input, i);
      else if (p.id === "archive" && p.input.length < p.target.length) p.input.push(i);
      else throw Error("Ungültige Eingabe.");
    } else throw Error("Ungültige Eingabe.");
    return s;
  }
  // Events use explicit, discoverable actions. An unavailable inventory option cannot be executed.
  const EVENTS = {
    leak: {
      title: "Wassereinbruch", text: "Ein dünner Wasserfilm läuft aus einem fiktiven Verbindungselement.",
      cue: "rushing", options: [
        { id: "seal", title: "Werkzeug einsetzen", sub: "Leck eindämmen, Werkzeug verbrauchen", item: "kit" },
        { id: "isolate", title: "Sektor isolieren", sub: "Reserveluft und Hülle werden belastet" },
        { id: "retreat", title: "Schnell zurückweichen", sub: "Hüllenschaden und Risiko für die Crew" },
      ],
      hints: { captain: "Isolieren schützt die Crew, kostet aber Strukturreserve.",
        tech: "Mit einem Werkzeug lässt sich der Schaden vermeiden.", science: "Lauter Rückzug erhöht den Kontaktpegel." },
    },
    blackout: {
      title: "Licht fällt aus", text: "Die Leuchten erlöschen. Etwas kratzt auf der anderen Seite der Wand.",
      cue: "disconnect", options: [
        { id: "power", title: "Batterie einsetzen", sub: "Licht und Energie wiederherstellen", item: "battery" },
        { id: "dark", title: "Im Dunkeln abwarten", sub: "Leiser, kostet Luft und Teamgeist" },
        { id: "bypass", title: "Notkreis freigeben", sub: "Kostet Energie und erhöht den Kontaktpegel" },
      ],
      hints: { captain: "Dunkelheit kann die Crew verunsichern.", tech: "Die Batterie lädt die Notbeleuchtung.",
        science: "Stille vermindert den Kontaktpegel." },
    },
    contact: {
      title: "Etwas ist an der Außenwand", text: "Ein Schatten quert das Sichtfenster. Er reagiert auf jede Bewegung.",
      cue: "creature", options: [
        { id: "hide", title: "Licht dämpfen und still bleiben", sub: "Kontakt senken, etwas Luft verbrauchen" },
        { id: "record", title: "Das Wesen beobachten", sub: "Erkenntnisse gewinnen, Verletzungsrisiko" },
        { id: "retreat", title: "Den Bereich verlassen", sub: "Rückzug kostet Energie und Vertrauen" },
      ],
      hints: { captain: "Still bleiben ist der sicherste Weg.", tech: "Licht und Bewegung verstärken den Kontakt.",
        science: "Eine Beobachtung liefert Belege, ist aber riskant." },
    },
    panic: {
      title: "Panik in der Crew", text: "Eine Person verliert kurz die Orientierung. Das Team wartet auf deine Entscheidung.",
      cue: "pulse", options: [
        { id: "support", title: "Crew beruhigen", sub: "Vertrauen stärken, Zeit und Luft kosten" },
        { id: "medic", title: "Med-Kit einsetzen", sub: "Versorgen und Stabilität zurückgeben", item: "medkit" },
        { id: "continue", title: "Ohne Pause weiter", sub: "Spart Luft, erhöht Belastung und Misstrauen" },
      ],
      hints: { captain: "Wer sich unterstützt fühlt, folgt später leichter einer Entscheidung.",
        tech: "Eine Ruhepause kostet wenig Reserve.", science: "Das Med-Kit ist bei Verletzungen besonders wertvoll." },
    },
    jam: {
      title: "Schleusentor blockiert", text: "Eine virtuelle Sicherungsverriegelung bleibt im Notzustand hängen.",
      cue: "groan", options: [
        { id: "repair", title: "Werkzeug verwenden", sub: "Schonend öffnen, Werkzeug verbrauchen", item: "kit" },
        { id: "overload", title: "Notreserve einsetzen", sub: "Kostet Energie und schadet der Hülle" },
        { id: "wait", title: "Druckausgleich abwarten", sub: "Kostet Luft, bleibt relativ leise" },
      ],
      hints: { captain: "Ein beschädigtes Tor schwächt die Struktur.",
        tech: "Ein Werkzeug vermeidet den Reserveschaden.", science: "Leise warten vermindert das Signal." },
    },
  };
  function eventOptions(state) {
    const s = state.station;
    return s && s.event ? EVENTS[s.event.id].options.map(x => ({
      ...x, enabled: !x.item || !!s.inventory[x.item],
    })) : [];
  }
  function resolve(state, id) {
    const s = must(state), e = s.event;
    if (!e || s.puzzle) throw Error("Kein Zwischenfall offen.");
    const option = eventOptions(state).find(o => o.id === id);
    if (!option || !option.enabled) throw Error("Diese Entscheidung ist nicht verfügbar.");
    if (option.item) take(s, option.item);
    const who = e.crew, pick = e.id + ":" + id;
    let message = option.title + ".";
    if (pick === "leak:seal") { harm(s, 1); threat(s, -7); message += " Das Leck ist eingedämmt."; }
    else if (pick === "leak:isolate") { harm(s, 7); stat(state, "air", -5); }
    else if (pick === "leak:retreat") { harm(s, 12); injure(state, who, 1); threat(s, 10); }
    else if (pick === "blackout:power") { stat(state, "energy", 12); threat(s, -4); }
    else if (pick === "blackout:dark") { stat(state, "air", -3); stat(state, "trust", -1); threat(s, -18); }
    else if (pick === "blackout:bypass") { stat(state, "energy", -6); threat(s, 12); }
    else if (pick === "contact:hide") { stat(state, "air", -2); threat(s, -26); award(s, "shadow"); }
    else if (pick === "contact:record") {
      stat(state, "knowledge", 2); threat(s, 22); harm(s, 6); injure(state, who, 1);
      message += " " + CREW[who] + " wurde verletzt.";
    } else if (pick === "contact:retreat") { stat(state, "energy", -4); stat(state, "trust", -1); threat(s, -7); }
    else if (pick === "panic:support") {
      stat(state, "air", -3); stat(state, "trust", 2);
      state.loyalty[who] = clamp(state.loyalty[who] + 1, 0, 10); threat(s, -5);
    } else if (pick === "panic:medic") {
      const before = s.injury[who]; s.injury[who] = Math.max(0, before - 2);
      if (before) award(s, "medic"); stat(state, "trust", 2);
    } else if (pick === "panic:continue") { injure(state, who, 1); threat(s, 9); }
    else if (pick === "jam:repair") { threat(s, -7); }
    else if (pick === "jam:overload") { stat(state, "energy", -7); harm(s, 6); threat(s, 8); }
    else if (pick === "jam:wait") { stat(state, "air", -4); threat(s, -10); }
    log(s, message);
    s.event = null;
    check(state);
    return s;
  }
  function status(state) {
    const s = state.station;
    return {
      visited: s.visited.length, searched: s.searched.length, completed: s.completed.length,
      incidents: s.incidents, clues: s.clues.length, hull: s.hull, actions: level(s).budget - s.step,
    };
  }
  function emptyArchive() { return { version: 1, endings: [], clues: [], achievements: [] }; }
  function archiveRead(data, finales) {
    const a = emptyArchive();
    if (!data || data.version !== 1) return a;
    for (const [key, valid] of [["endings", finales], ["clues", CLUES], ["achievements", ACHIEVEMENTS]]) {
      if (Array.isArray(data[key])) a[key] = [...new Set(data[key].filter(id => Object.prototype.hasOwnProperty.call(valid, id)))];
    }
    return a;
  }
  function archiveUpdate(a, state) {
    if (state.ended && state.ending) uniq(a.endings, state.ending.key);
    if (state.station) {
      state.station.clues.forEach(id => uniq(a.clues, id));
      state.station.achievements.forEach(id => uniq(a.achievements, id));
    }
    return a;
  }
  return {
    LEVELS, ROOMS, ITEMS, CLUES, EVENTS, CREW, ACHIEVEMENTS,
    allowed, fresh, restore, enter, leave, canMove, move, search, use, quiet, beginPuzzle, puzzleInput,
    toggleRelay, eventOptions, resolve, status, archiveRead, archiveUpdate,
  };
});
