/* ABYSS 0.6 — optional, deterministic horror encounters and three-part climax. */
(function (root, factory) {
  if (typeof module === "object") module.exports = factory();
  else root.AbyssHorror = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const LIMITS = { story: 50, normal: 35, hard: 25, nightmare: 18 };
  const SYMBOLS = ["KREIS", "DREIECK", "QUADRAT", "KREUZ"];
  const INCIDENTS = ["glass", "echo", "pursuit"];
  const FINAL = ["signal", "sacrifice", "silence"];
  const DEFINITIONS = {
    glass: {
      title: "Hinter dem Glas", image: "corridor", creature: true, cue: "glass",
      text: "Etwas schlägt gegen das Sichtfenster. Der Kontakt schiebt sich am Glas entlang. Das Terminal zeigt ein Sperrmuster.",
      instruction: "Wähle die angezeigten Symbole der Reihe nach. Jede falsche Eingabe kostet Zeit.",
    },
    echo: {
      title: "Die falsche Stimme", image: "bridge", creature: false, cue: "disconnect",
      text: "Ein zweiter, fremder Impuls überlagert den Funk. Drei Kanäle melden sich gleichzeitig.",
      instruction: "Der stabile Kanal trägt genau dieselbe Kennung wie der Referenzimpuls.",
    },
    pursuit: {
      title: "Es folgt euch", image: "dock", creature: true, cue: "creature",
      text: "Die Kamera zeigt eine Form, die immer näher kommt. Auf dem fiktiven Leitsystem springen drei Routenanzeigen an.",
      instruction: "Wähle den Korridor mit der kleinsten Kontaktzahl.",
    },
    signal: {
      title: "Ein letzter Impuls", image: "organism", creature: true, cue: "glass",
      text: "Der Kontakt kehrt zurück. Die fremde Form zieht am Sichtfenster vorbei. Die letzte Signalanzeige kippt.",
      instruction: "Bestätige das Sperrmuster. Ein Fehler kostet wertvolle Sekunden.",
    },
    sacrifice: {
      title: "Was zählt", image: "bridge", creature: false, cue: "groan",
      text: "Die Station sendet einen letzten Datenblock. Gleichzeitig bricht die Verbindung zu einem Crewterminal ab.",
      instruction: "Du kannst nur eine Priorität setzen. Jede Wahl hat Folgen für die Mission.",
    },
    silence: {
      title: "Die Tiefe antwortet", image: "organism", creature: true, cue: "creature",
      text: "Drei Echos. Zwei kopieren eure Bewegung. Ein einziges verliert kontinuierlich an Stärke.",
      instruction: "Wähle das Echo mit der kleinsten Kontaktzahl. Die letzte Entscheidung bestimmt eure Reserven.",
    },
  };
  const PRIORITIES = [
    { id: "crew", title: "Crewverbindung sichern", detail: "+3 Vertrauen · −6 Energie" },
    { id: "data", title: "Forschungsblock sichern", detail: "+3 Erkenntnisse · −6 Luft" },
    { id: "quiet", title: "Übertragung stumm schalten", detail: "−2 Erkenntnisse · +3 Luft" },
  ];
  const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
  const integer = (v, max) => Number.isInteger(v) && v >= 0 && v <= max;
  const ids = [...INCIDENTS, ...FINAL];
  function random(seed, salt) {
    let v = (seed ^ Math.imul(salt + 1, 0x9e3779b9)) >>> 0;
    v = Math.imul(v ^ (v >>> 16), 0x85ebca6b) >>> 0;
    return (v ^ (v >>> 13)) >>> 0;
  }
  function change(state, values) {
    for (const [key, amount] of Object.entries(values))
      state[key] = clamp(state[key] + amount, 0, key === "energy" || key === "air" ? 100 : 20);
  }
  function create(state) {
    if (!state.station) throw Error("Horror-Modus benötigt die Station.");
    state.horror = { version: 1, seen: [], records: [], active: null, nextStep: 2,
      finalChoice: null, finalDone: false, finalScene: null };
    return state.horror;
  }
  function restore(state) {
    if (!state || !state.horror) return null;
    const h = state.horror;
    if (!state.station || h.version !== 1 || !Array.isArray(h.seen) || !Array.isArray(h.records) ||
        h.seen.some(id => !INCIDENTS.includes(id)) || new Set(h.seen).size !== h.seen.length ||
        !integer(h.nextStep, 80) || h.records.length > 6 ||
        h.records.some(r => !ids.includes(r.id) || !["success", "failure", "crew", "data", "quiet"].includes(r.outcome)) ||
        typeof h.finalDone !== "boolean" ||
        (h.finalScene !== null && !["hold", "escape", "emergency"].includes(h.finalScene)) ||
        (h.finalChoice !== null && h.finalChoice !== "end")) throw Error("Ungültiges Horror-Protokoll");
    const a = h.active;
    if (a) {
      if (!ids.includes(a.id) || !integer(a.remaining, LIMITS.story) || !integer(a.limit, LIMITS.story) ||
          a.limit !== LIMITS[state.station.difficulty] || a.remaining > a.limit || !integer(a.cursor, 4) ||
          !integer(a.errors, 20) || !Array.isArray(a.target) || !Array.isArray(a.values) ||
          a.target.some(n => !integer(n, 3)) || a.values.some(n => !integer(n, 99)) ||
          (a.result !== null && typeof a.result !== "string") ||
          (a.id === "sacrifice" ? a.target.length !== 0 : a.target.length < 1) ||
          (FINAL.includes(a.id) && !h.finalChoice)) throw Error("Ungültige Horror-Aufgabe");
      if (state.ended) throw Error("Horror-Aufgabe nach Missionsende");
    }
    return h;
  }
  function activate(state, id) {
    const h = state.horror, limit = LIMITS[state.station.difficulty], salt = h.records.length * 31 + 237;
    const seed = state.seed;
    const values = [], target = [];
    if (id === "glass" || id === "signal") {
      const count = state.station.difficulty === "nightmare" || id === "signal" ? 4 : 3;
      for (let i = 0; i < count; i++) target.push(random(seed, salt + i) % 4);
    } else if (id !== "sacrifice") {
      const correct = random(seed, salt) % 3;
      const base = random(seed, salt + 1) % 10;
      for (let i = 0; i < 3; i++)
        values.push(i === correct ? base : 20 + i * 19 + (random(seed, salt + i + 2) % 10));
      target.push(correct);
    }
    h.active = { id, remaining: limit, limit, cursor: 0, errors: 0, target, values, result: null };
    return h.active;
  }
  function maybeEncounter(state) {
    const h = state.horror, s = state.station;
    if (!h || h.active || h.finalDone || !s.active || s.event || s.puzzle ||
        s.step < h.nextStep || h.seen.length >= INCIDENTS.length) return false;
    const pool = INCIDENTS.filter(id => !h.seen.includes(id));
    // The first encounter is cinematic; later encounters are selected from the remaining events.
    const id = h.seen.length === 0 ? "glass" : pool[random(state.seed, s.step + 172) % pool.length];
    h.seen.push(id);
    h.nextStep = s.step + 4 + random(state.seed, s.step + 500) % 3;
    activate(state, id);
    return true;
  }
  function startFinal(state, choice) {
    const h = state.horror;
    if (!h || h.active || h.finalDone || !["escape", "hold", "emergency"].includes(state.scene) ||
        choice !== "end") return false;
    h.finalChoice = choice;
    h.finalScene = state.scene;
    activate(state, FINAL[0]);
    return true;
  }
  function options(state) {
    const a = state.horror.active;
    if (a.id === "sacrifice") return PRIORITIES.slice();
    if (a.id === "glass" || a.id === "signal")
      return SYMBOLS.map((title, i) => ({ id: String(i), title, detail: "" }));
    return a.values.map((n, i) => ({
      id: String(i), title: (a.id === "echo" ? "Kanal " : a.id === "silence" ? "Echo " : "Route ") + ["A", "B", "C"][i],
      detail: (a.id === "echo" ? "Kennung " : "Kontakt ") + String(n).padStart(2, "0"),
    }));
  }
  function award(state, id) {
    const list = state.station.achievements;
    if (!list.includes(id)) list.push(id);
  }
  function finish(state, outcome) {
    const h = state.horror, a = h.active, s = state.station;
    if (!a || a.result !== null) return;
    h.records.push({ id: a.id, outcome });
    if (outcome === "success") {
      s.threat = clamp(s.threat - 14, 0, 100);
      if (a.id === "echo") change(state, { knowledge: 1 });
      if (a.id === "glass") award(state, "horror_contact");
      a.result = "Kontakt abgewehrt. Die Crew gewinnt einen Moment Ruhe.";
    } else if (outcome === "failure") {
      const damage = Math.ceil(8 * ({ story: .6, normal: 1, hard: 1.25, nightmare: 1.5 }[s.difficulty]));
      s.threat = clamp(s.threat + 15, 0, 100);
      s.hull = clamp(s.hull - damage, 0, 100);
      const who = ["mara", "jonas", "lia"][random(state.seed, h.records.length + 371) % 3];
      s.injury[who] = clamp(s.injury[who] + 1, 0, 3);
      state.loyalty[who] = clamp(state.loyalty[who] - 1, 0, 10);
      change(state, { air: -damage, energy: -Math.ceil(damage / 2), trust: -1 });
      a.result = "Zu spät. Die Hülle nimmt Schaden; " +
        ({ mara: "Mara", jonas: "Jonas", lia: "Lia" }[who]) + " wird verletzt.";
    } else if (outcome === "crew") {
      change(state, { trust: 3, energy: -6 });
      a.result = "Die Crewverbindung steht wieder. Ein Teil der Daten geht verloren.";
    } else if (outcome === "data") {
      change(state, { knowledge: 3, air: -6 });
      state.flags.backup = true;
      a.result = "Der Datenblock ist gesichert. Die Reserveluft sinkt.";
    } else if (outcome === "quiet") {
      change(state, { knowledge: -2, air: 3 });
      a.result = "Die Verbindung verstummt. Für einen Augenblick lässt die Tiefe euch in Ruhe.";
    }
    s.notice = a.result;
    s.log.push(a.result);
    if (s.log.length > 40) s.log.shift();
  }
  function answer(state, id, timed = true) {
    const a = state.horror && state.horror.active;
    if (!a || a.result !== null || !options(state).some(o => o.id === id)) throw Error("Keine offene Horror-Aktion.");
    if (a.id === "sacrifice") { finish(state, id); return; }
    if (Number(id) === a.target[a.cursor]) {
      a.cursor++;
      if (a.cursor === a.target.length) finish(state, "success");
    } else {
      a.errors = Math.min(20, a.errors + 1);
      // Without time pressure, an incorrect answer remains recoverable.
      if (timed) tick(state, 4);
    }
  }
  function tick(state, elapsed = 1) {
    const a = state.horror && state.horror.active;
    if (!a || a.result !== null) return false;
    if (!Number.isInteger(elapsed) || elapsed < 1) throw Error("Ungültiger Zeitwert");
    a.remaining = Math.max(0, a.remaining - elapsed);
    if (!a.remaining) finish(state, "failure");
    return true;
  }
  function proceed(state) {
    const h = state.horror, a = h.active, s = state.station;
    if (!a || a.result === null) throw Error("Entscheidung noch offen.");
    const index = FINAL.indexOf(a.id);
    h.active = null;
    if (index >= 0) {
      if (index < FINAL.length - 1) {
        activate(state, FINAL[index + 1]);
        return { next: "horror" };
      }
      h.finalDone = true;
      const fails = h.records.filter(r => FINAL.includes(r.id) && r.outcome === "failure").length;
      if (fails >= 2) state.flags.finalFailure = true;
      if (!fails) award(state, "horror_final");
      return { next: "mission", choice: h.finalChoice };
    }
    if (h.seen.length === INCIDENTS.length &&
        h.records.filter(r => INCIDENTS.includes(r.id) && r.outcome === "success").length === INCIDENTS.length)
      award(state, "horror_survivor");
    if (s.hull <= 15 || state.air <= 23 || state.energy <= 18) {
      s.forced = true; s.active = false;
      s.notice = "Räumung: Die Reserven reichen nicht mehr. Die Mission geht weiter.";
    }
    return { next: s.active ? "station" : "mission" };
  }
  function summary(state) {
    const h = state.horror;
    if (!h) return null;
    return { incidents: h.records.filter(r => INCIDENTS.includes(r.id)),
      climax: h.records.filter(r => FINAL.includes(r.id)), finalDone: h.finalDone };
  }
  return { DEFINITIONS, LIMITS, SYMBOLS, INCIDENTS, FINAL, create, restore, maybeEncounter,
    startFinal, options, answer, tick, proceed, summary };
});
