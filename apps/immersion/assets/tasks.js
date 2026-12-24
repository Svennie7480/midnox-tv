/* Puzzle data and rules shared by browser and Node simulation. */
(function (root, factory) {
  if (typeof module === "object") module.exports = factory;
  else root.AbyssTasks = factory;
})(typeof globalThis !== "undefined" ? globalThis : this, function (deps) {
  "use strict";
  const { current, change } = deps;
  const symbols = [
    { id: "circle", mark: "●", label: "Kreis" },
    { id: "diamond", mark: "◆", label: "Raute" },
    { id: "triangle", mark: "▲", label: "Dreieck" },
    { id: "square", mark: "■", label: "Quadrat" },
  ];
  const challenges = {
    signal: {
      type: "sequence",
      name: "Das Echo entschlüsseln",
      intro:
        "Vier Lichtimpulse vom Meeresboden. Merke dir ihre Reihenfolge und sende sie als Antwort zurück.",
      pattern: ["circle", "diamond", "triangle", "circle"],
      success: { knowledge: 2, trust: 1 },
      failure: { energy: -7, trust: -1 },
      win: "Das Signal antwortet im gleichen Rhythmus. Lia sichert eine wichtige Spur.",
      lose: "Das Echo bricht ab. Die Station verliert Energie; das Muster bleibt unvollständig.",
    },
    blackout: {
      type: "power",
      name: "Reservebus A-7",
      intro:
        "Nur 6 fiktive Energieeinheiten stehen zur Verfügung. Aktiviere Lebenserhaltung und Schleuse, ohne " +
          "das Limit zu überschreiten. Ein Funkmodul passt eventuell noch dazu.",
      budget: 6,
      modules: [
        { id: "life", name: "Lebenserhaltung", cost: 3 },
        { id: "lock", name: "Schleuse", cost: 2 },
        { id: "radio", name: "Funk", cost: 1 },
        { id: "lab", name: "Labor", cost: 4 },
        { id: "light", name: "Außenlicht", cost: 2 },
      ],
      success: { energy: 12, air: 6 },
      failure: { energy: -10, air: -8 },
      win: "Die Notbeleuchtung springt an. Zwei Systeme sind wieder stabil.",
      lose: "Das virtuelle Lastlimit wurde verfehlt. Die nächste Sektion kostet zusätzliche Reserven.",
    },
    corridor: {
      type: "sequence",
      name: "Klopfen an der Außenwand",
      intro:
        "Die Kamera zeichnet eine zweite vierteilige Impulsfolge auf. Merke sie dir, bevor sie verschwindet.",
      pattern: ["square", "triangle", "diamond", "square"],
      success: { knowledge: 2, trust: 1 },
      failure: { air: -8, trust: -1 },
      win: "Das Klopfen verstummt. Ihr erkennt, dass es eine Antwort auf den ersten Kontakt war.",
      lose: "Die Aufzeichnung ist beschädigt. Das Team zieht sich unter Zeitdruck zurück.",
    },
    escape: {
      type: "sequence",
      name: "Letzte Verbindung",
      intro:
        "Die Dockanzeige zeigt den fiktiven Freigabecode. Merke dir die vier Symbole. Nur eine vollständige Sequenz bestätigt den Aufstieg.",
      pattern: ["triangle", "circle", "square", "diamond"],
      success: { air: 7, trust: 2 },
      failure: { energy: -18, air: -20 },
      win: "Die Verriegelung öffnet sich. Das Rettungsfahrzeug löst sich im letzten Moment.",
      lose: "Der erste Aufstiegsversuch scheitert. Nur die letzten Reserven tragen die Mannschaft nach oben.",
    },
    hold: {
      type: "power",
      name: "Letzte Reserve",
      intro:
        "Fünf Energieeinheiten. Sichere die beiden wichtigsten fiktiven Systeme für die verbleibende Zeit.",
      budget: 5,
      modules: [
        { id: "life", name: "Lebenserhaltung", cost: 3 },
        { id: "lock", name: "Schleuse", cost: 2 },
        { id: "radio", name: "Funk", cost: 1 },
        { id: "lab", name: "Labor", cost: 4 },
      ],
      success: { energy: 10, trust: 2 },
      failure: { energy: -18, air: -20 },
      win: "Der Notkreis bleibt stabil. Ein Signal der Oberfläche ist wieder hörbar.",
      lose: "Die Lastverteilung bricht zusammen. Die Station bleibt auf Reserve.",
    },
    emergency: {
      type: "sequence",
      name: "Notaufstieg",
      intro:
        "Das Rettungsfahrzeug sendet einen letzten Prüfcode. Speichere die Reihenfolge, bevor die Anzeige erlischt.",
      pattern: ["diamond", "square", "circle", "triangle"],
      success: { energy: 6, air: 10 },
      failure: { energy: -20, air: -24 },
      win: "Die Rettung gelingt trotz knapper Ressourcen.",
      lose: "Die Verbindung reißt ab. Niemand an der Oberfläche weiß, ob das Fahrzeug noch aufsteigt.",
    },
  };
  const sectors = ["N", "NO", "O", "SO", "S", "SW", "W", "NW"];
  const newChallenges = {
    hydrophone: {
      type: "sonar",
      name: "Sonar · Kontakt identifizieren",
      intro: "Starte zwei Messungen. Wähle den einzigen Sektor, der bei beiden Messungen ein Echo zeigt.",
      success: { knowledge: 2, trust: 1 },
      failure: { energy: -5, trust: -1 },
      win: "Ein stabiler Kontakt erscheint. Die Crew hat eine verwertbare Spur.",
      lose: "Das Ziel bleibt unbestätigt. Weitere Messungen werden abgebrochen.",
    },
    surveillance: {
      type: "camera",
      name: "Kamera · Zeitfehler lokalisieren",
      intro:
        "Stationszeit: 02:14. Prüfe jede Kamera und wähle den Kanal, dessen Aufnahme aus der Zukunft stammt.",
      success: { knowledge: 2, trust: 1 },
      failure: { energy: -5, trust: -1 },
      win: "Der fehlerhafte Kanal ist isoliert. Die Aufzeichnung bleibt als Beweis erhalten.",
      lose: "Der Zeitfehler kann nicht eindeutig isoliert werden.",
    },
    archive: {
      type: "route",
      name: "Stationsplan · Weg zum Archiv",
      intro:
        "Bewege den Crew-Marker nur auf benachbarte, freie Felder. Erreiche das Archiv in höchstens 7 Schritten. Rote Felder sind gesperrt.",
      success: { air: 6, trust: 1 },
      failure: { air: -9, energy: -5 },
      win: "Das Archiv ist erreicht. Die Crew hat Reserven gespart.",
      lose: "Der direkte Weg ist nicht mehr verfügbar. Die Crew nutzt einen längeren Umweg.",
    },
  };
  Object.assign(challenges, newChallenges);
  function seedValue(n) {
    return Number.isSafeInteger(n) && n >= 0 && n <= 0xffffffff ? n >>> 0 : 0;
  }
  function variation(st) {
    let n = seedValue(st.seed);
    return ((n ^ (n >>> 9)) >>> 0) % 8;
  }
  function dynamicTask(st, d) {
    if (d.type === "sonar") {
      let i = variation(st),
        rot = (x) => sectors[(x + i) % 8];
      return Object.assign({}, d, {
        sectors,
        echoes: [[0, 2, 5].map(rot), [0, 3, 7].map(rot)],
        target: rot(0),
      });
    }
    if (d.type === "camera") {
      let i = variation(st) % 3;
      return Object.assign({}, d, {
        cameras: [
          { id: "A", name: "Versorgungsgang", img: "corridor" },
          { id: "B", name: "Labor", img: "lab" },
          { id: "C", name: "Dock", img: "dock" },
        ].map((c, j) => Object.assign({}, c, { time: j === i ? "02:26" : j % 2 ? "02:13" : "02:14" })),
        target: ["A", "B", "C"][i],
      });
    }
    if (d.type === "route") {
      return Object.assign({}, d, {
        start: "0",
        goal: "11",
        blocked: variation(st) % 2 ? ["1", "5", "7"] : ["4", "6", "9"],
      });
    }
    return d;
  }
  function taskLimit(d) {
    return d.type === "power" ? 45 : d.type === "sequence" ? 35 : 60;
  }
  function taskDef(state) {
    if (state.ended) return null;
    let d = challenges[state.scene];
    if (!d) return null;
    let final = ["escape", "hold", "emergency"].includes(state.scene);
    return state.line === (final ? 0 : current(state).lines.length - 1) ? dynamicTask(state, d) : null;
  }
  function task(state) {
    let d = taskDef(state);
    if (!d) return null;
    state.tasks = state.tasks || {};
    if (!state.tasks[state.scene])
      state.tasks[state.scene] = {
        phase: d.type === "sequence" ? "observe" : "input",
        input: [],
        attempts: 0,
        remaining: taskLimit(d),
        scans: 0,
        viewed: [],
        active: null,
        path: d.type === "route" ? [d.start] : [],
        done: false,
        success: false,
      };
    let r = state.tasks[state.scene];
    if (!Number.isFinite(r.remaining)) r.remaining = taskLimit(d);
    return r;
  }
  function pending(state) {
    let r = task(state);
    return r && !r.done ? taskDef(state) : null;
  }
  function finishTask(state, result) {
    let r = task(state),
      d = taskDef(state);
    if (!r || r.done || !d) throw Error("Keine offene Aufgabe");
    r.done = true;
    r.success = !!result;
    r.phase = "result";
    change(state, result ? d.success : d.failure);
    if (["escape", "hold", "emergency"].includes(state.scene)) state.flags.finalFailure = !result;
    return r;
  }
  function taskAction(state, action, id) {
    let d = pending(state),
      r = task(state);
    if (!d || !r) throw Error("Keine offene Aufgabe");
    if (action === "skip") return finishTask(state, false);
    if (action === "begin" && d.type === "sequence" && r.phase === "observe") {
      r.phase = "input";
      return r;
    }
    if (action === "clear" && r.phase === "input") {
      r.input = [];
      if (d.type === "route") r.path = [d.start];
      return r;
    }
    if (action === "scan" && d.type === "sonar" && r.scans < 2) {
      r.scans++;
      change(state, { energy: -1 });
      return r;
    }
    if (action === "view" && d.type === "camera" && d.cameras.some((c) => c.id === id)) {
      r.active = id;
      if (!r.viewed.includes(id)) r.viewed.push(id);
      return r;
    }
    if (action === "back" && d.type === "route" && r.path.length > 1) {
      r.path.pop();
      return r;
    }
    if (action === "move" && d.type === "route") {
      let last = Number(r.path[r.path.length - 1]),
        n = Number(id);
      if (
        !/^([0-9]|1[01])$/.test(id) ||
        d.blocked.includes(id) ||
        Math.abs((last % 4) - (n % 4)) + Math.abs(Math.floor(last / 4) - Math.floor(n / 4)) !== 1 ||
        r.path.includes(id) ||
        r.path.length >= 8
      )
        throw Error("Dieser Weg ist nicht verfügbar");
      r.path.push(id);
      return r;
    }
    if (action === "observe" && d.type === "sequence" && r.phase === "input") {
      change(state, { energy: -2 });
      r.phase = "observe";
      r.input = [];
      return r;
    }
    if (action === "item" && r.phase === "input") {
      if (d.type === "sequence" && symbols.some((x) => x.id === id) && r.input.length < d.pattern.length)
        r.input.push(id);
      else if (d.type === "sonar" && d.sectors.includes(id) && r.scans === 2) r.input = [id];
      else if (d.type === "camera" && d.cameras.some((c) => c.id === id) && r.viewed.length === 3)
        r.input = [id];
      else if (d.type === "power" && d.modules.some((x) => x.id === id)) {
        if (r.input.includes(id)) r.input = r.input.filter((x) => x !== id);
        else r.input.push(id);
      }
      return r;
    }
    if (action === "submit" && r.phase === "input") {
      if (d.type === "sequence" && r.input.length !== d.pattern.length)
        throw Error("Sequenz noch nicht vollständig");
      if (
        (d.type === "sonar" && (r.scans !== 2 || r.input.length !== 1)) ||
        (d.type === "camera" && (r.viewed.length !== 3 || r.input.length !== 1)) ||
        (d.type === "route" && r.path[r.path.length - 1] !== d.goal)
      )
        throw Error("Manöver noch nicht vollständig");
      let ok =
        d.type === "sonar" || d.type === "camera"
          ? r.input[0] === d.target
          : d.type === "route"
            ? r.path.length <= 8
            : d.type === "sequence"
              ? r.input.join(",") === d.pattern.join(",")
              : r.input.includes("life") &&
                r.input.includes("lock") &&
                d.modules.filter((x) => r.input.includes(x.id)).reduce((n, x) => n + x.cost, 0) <= d.budget;
      if (ok) return finishTask(state, true);
      r.attempts++;
      if (r.attempts >= 2) return finishTask(state, false);
      change(state, { energy: -3 });
      r.remaining = taskLimit(d);
      r.input = [];
      if (d.type === "route") r.path = [d.start];
      r.phase = d.type === "sequence" ? "observe" : "input";
      return r;
    }
    throw Error("Aktion nicht verfügbar");
  }
  function tickTask(state) {
    let d = pending(state),
      r = task(state);
    if (!d || !r || r.phase !== "input") return null;
    r.remaining = Math.max(0, r.remaining - 1);
    if (r.remaining === 0) return finishTask(state, false);
    return r;
  }

  return { symbols, challenges, seedValue, variation, taskDef, task, pending, taskAction, tickTask };
});

// Browser presentation of each puzzle.
function symbolMark(id) {
  let mark = A.symbols.find((x) => x.id === id);
  return mark ? mark.mark : "·";
}
function puzzlePanel() {
  const r = A.task(state),
    d = A.taskDef(state);
  if (!r || !d) return "";
  if (r.done)
    return (
      '<div class="task-result ' +
      (r.success ? "fine" : "danger") +
      '"><b>' +
      H(r.success ? "SYSTEM BESTÄTIGT" : "RESERVE VERLOREN") +
      "</b> " +
      H(r.success ? d.win : d.lose) +
      "</div>"
    );
  let content = "";
  if (d.type === "sequence" && r.phase === "observe")
    content =
      '<div class="symbol-sequence" aria-label="Signalfolge">' +
      d.pattern.map((id) => "<span>" + H(symbolMark(id)) + "</span>").join("") +
      "</div>" +
      button("Signal gespeichert · Eingeben", "task", "begin", "primary");
  else if (d.type === "sequence") {
    content =
      '<div class="symbol-sequence" aria-label="Eingabe">' +
      d.pattern
        .map(
          (_, i) =>
            '<span class="' +
            (r.input[i] ? "filled" : "") +
            '">' +
            H(r.input[i] ? symbolMark(r.input[i]) : "·") +
            "</span>",
        )
        .join("") +
      '</div><div class="symbol-keys">' +
      A.symbols
        .map((x) =>
          button(
            "<span>" + H(x.mark) + "</span><small>" + H(x.label) + "</small>",
            "task",
            "item:" + x.id,
            "symbol-key",
            r.input.length >= d.pattern.length,
          ),
        )
        .join("") +
      '</div><div class="task-actions">' +
      button("Bestätigen", "task", "submit", "primary", r.input.length !== d.pattern.length) +
      button("Löschen", "task", "clear", "ghost") +
      button("Signal erneut ansehen (−2 Energie)", "task", "observe", "ghost") +
      "</div>";
  } else if (d.type === "sonar") {
    const count = r.scans || 0,
      signal = (name) =>
        d.echoes
          .slice(0, count)
          .map((scan, i) => (scan.includes(name) ? i + 1 : null))
          .filter(Boolean);
    content =
      '<div class="sonar-layout"><div class="sonar-radar" aria-label="Sonarkarte">' +
      d.sectors
        .map((k, i) => {
          let hit = signal(k);
          return button(
            "<span>" +
              k +
              "</span><b>" +
              (hit.length ? hit.map((x) => (x === 1 ? "●" : "◉")).join(" ") : "·") +
              "</b>",
            "task",
            "item:" + k,
            "sonar-sector sector-" + i + (r.input.includes(k) ? " selected" : ""),
            count !== 2,
          );
        })
        .join("") +
      '<div class="sonar-center" aria-hidden="true"><i></i><b>ABYSS</b></div></div><div class="sonar-info"><span class="tag">MESSUNG ' +
      count +
      " / 2</span><p>● Messung 1<br>◉ Messung 2</p><p>" +
      (count === 2
        ? "Wähle einen Sektor mit beiden Markierungen."
        : "Für eine sichere Zuordnung sind zwei Messungen nötig.") +
      "</p>" +
      button("Sonarimpuls senden · −1 Energie", "task", "scan", "primary", count === 2) +
      button("Kontakt bestätigen", "task", "submit", "primary", count !== 2 || r.input.length !== 1) +
      "</div></div>";
  } else if (d.type === "camera") {
    let cam = d.cameras.find((x) => x.id === r.active);
    content =
      '<div class="camera-layout"><div class="camera-view" style="background-image:url(img/' +
      (cam ? cam.img : "bridge") +
      '.jpg)"><span class="camera-time">' +
      (cam ? "KAMERA " + cam.id + " · " + cam.time : "KAMERA AUSWÄHLEN") +
      "</span>" +
      (cam && settings.motion && motionFiles[cam.img]
        ? '<video class="camera-feed" autoplay loop muted playsinline preload="metadata" poster="img/' +
          cam.img +
          '.jpg" src="video/' +
          motionFiles[cam.img] +
          '.mp4" aria-hidden="true"></video>'
        : "") +
      '<div class="camera-scan"></div></div><div class="camera-control"><div class="camera-buttons">' +
      d.cameras
        .map((c) =>
          button(
            c.id + " · " + H(c.name) + (r.viewed.includes(c.id) ? " ✓" : ""),
            "task",
            "view:" + c.id,
            "camera-select " + (r.active === c.id ? "selected" : ""),
          ),
        )
        .join("") +
      "</div><p>Gesehen: " +
      r.viewed.length +
      ' / 3</p><div class="camera-buttons">' +
      d.cameras
        .map((c) =>
          button(
            "Isolieren: " + c.id,
            "task",
            "item:" + c.id,
            r.input.includes(c.id) ? "selected" : "",
            r.viewed.length !== 3,
          ),
        )
        .join("") +
      "</div>" +
      button("Kanal trennen", "task", "submit", "primary", r.viewed.length !== 3 || !r.input.length) +
      "</div></div>";
  } else if (d.type === "route") {
    let last = r.path[r.path.length - 1],
      num = Number(last);
    content =
      '<div class="route-layout"><div class="station-grid" aria-label="Stationsplan">' +
      Array.from({ length: 12 }, (_, i) => {
        let k = String(i),
          blocked = d.blocked.includes(k),
          visited = r.path.includes(k),
          neighbor = Math.abs((num % 4) - (i % 4)) + Math.abs(Math.floor(num / 4) - Math.floor(i / 4)) === 1;
        return button(
          "<span>" +
            (blocked ? "×" : k === last ? "●" : k === d.goal ? "⚑" : visited ? "·" : "○") +
            "</span><small>" +
            (blocked
              ? "GESPERRT"
              : k === d.start
                ? "START"
                : k === d.goal
                  ? "ARCHIV"
                  : k === last
                    ? "CREW"
                    : "SEKTOR " + (i + 1)) +
            "</small>",
          "task",
          "move:" + k,
          "map-cell" +
            (blocked ? " blocked" : "") +
            (visited ? " visited" : "") +
            (k === last ? " current" : "") +
            (k === d.goal ? " goal" : ""),
          blocked || visited || !neighbor || r.path.length >= 8,
        );
      }).join("") +
      '</div><div class="route-info"><b>Schritte: ' +
      (r.path.length - 1) +
      " / 7</b><p>Grüne Felder zeigen deinen bisherigen Weg. Nur benachbarte freie Sektoren sind wählbar.</p>" +
      button("Schritt zurück", "task", "back", "ghost", r.path.length <= 1) +
      button("Neu beginnen", "task", "clear", "ghost", r.path.length <= 1) +
      button("Weg bestätigen", "task", "submit", "primary", last !== d.goal) +
      "</div></div>";
  } else {
    let used = d.modules.filter((x) => r.input.includes(x.id)).reduce((n, x) => n + x.cost, 0);
    content =
      '<div class="budget ' +
      (used > d.budget ? "over" : "") +
      '"><span>Reserveverteilung</span><strong>' +
      used +
      " / " +
      d.budget +
      '</strong><div><i style="width:' +
      Math.min(100, (used / d.budget) * 100) +
      '%"></i></div></div><div class="modules">' +
      d.modules
        .map((x) =>
          button(
            "<b>" +
              H(x.name) +
              "</b><small>" +
              x.cost +
              " Einh. · " +
              (r.input.includes(x.id) ? "AKTIV" : "AUS") +
              "</small>",
            "task",
            "item:" + x.id,
            "module " + (r.input.includes(x.id) ? "selected" : ""),
          ),
        )
        .join("") +
      "</div>" +
      button("Verteilung bestätigen", "task", "submit", "primary", r.input.length === 0);
  }
  return (
    '<section class="taskbox"><div class="taskhead"><span class="tag">● INTERAKTIVES MANÖVER</span><span>Versuch ' +
    (r.attempts + 1) +
    " / 2" +
    (settings.pressure
      ? ' · <strong id="taskClock" class="clock">' +
        (r.phase === "input" ? r.remaining + " s" : "Bereit") +
        "</strong>"
      : "") +
    "</span></div><h2>" +
    H(d.name) +
    "</h2><p>" +
    H(d.intro) +
    "</p>" +
    (r.attempts ? '<p class="danger">Fehlversuch · 3 Energie verloren. Noch eine Chance.</p>' : "") +
    content +
    '<div class="taskfoot">' +
    button("Abbrechen (Reserveverlust)", "task", "skip", "ghost") +
    "</div></section>"
  );
}
