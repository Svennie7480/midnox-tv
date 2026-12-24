"use strict";
// Presentation for the survival module; all mutations are handled by AbyssSurvival.
const SurvivalUI = (() => {
  const S = window.AbyssSurvival;
  const boxButton = (title, detail, action, id, cls = "", disabled = false) =>
    button("<b>" + H(title) + "</b><span>" + H(detail) + "</span>", action, id, "station-action " + cls, disabled);
  function chooseDifficulty(hasSave) {
    const descriptions = {
      story: "Viel Zeit · wenige Zwischenfälle · niedrige Kosten",
      normal: "Ausgewogen · Reserven bewusst einsetzen",
      hard: "Weniger Aktionen · häufigere Gefahren · anspruchsvollerer Code",
      nightmare: "Knappe Reserven · häufige Zwischenfälle · hoher Schaden",
    };
    return (
      '<p>Erkunde die Station in frei wählbarer Reihenfolge. Aktionen kosten Reserven; ' +
      'wichtige Funde und verletzte Crewmitglieder beeinflussen die Mission.' +
      (hasSave ? " Deine bisherige Mission wird erst bei Auswahl eines Schwierigkeitsgrads ersetzt." : "") + "</p>" +
      '<div class="difficulty-grid">' +
      Object.entries(S.LEVELS).map(([id, d]) => boxButton(d.name, descriptions[id], "survival-mode", id)).join("") +
      "</div>"
    );
  }
  function metric(label, value, max, cls = "") {
    return '<div class="station-meter ' + cls + '"><span>' + H(label) + "</span><strong>" + H(value) +
      (max === 100 ? "%" : "") + '</strong><div class="progress"><i style="width:' +
      Math.max(0, Math.min(100, value / max * 100)) + '%"></i></div></div>';
  }
  function stationMetrics(state) {
    const s = state.station, d = S.LEVELS[s.difficulty];
    return '<div class="station-meters">' +
      metric("Energie", state.energy, 100, state.energy <= 30 ? "danger" : "") +
      metric("Luft", state.air, 100, state.air <= 30 ? "danger" : "") +
      metric("Hülle", s.hull, 100, s.hull <= 35 ? "danger" : "") +
      metric("Kontakt", s.threat, 100, s.threat >= 64 ? "danger" : "contact-meter") +
      metric("Aktionen übrig", Math.max(0, d.budget - s.step), d.budget) + "</div>";
  }
  function map(state) {
    const s = state.station;
    return '<section class="station-panel station-map"><div class="station-heading"><h2>Stationsplan</h2>' +
      '<span>' + s.visited.length + " / 7 erkundet</span></div>" +
      '<div class="station-mapgrid">' + Object.entries(S.ROOMS).map(([id, room]) => {
        const current = s.location === id, reachable = !current && S.canMove(state, id) && !s.event && !s.puzzle;
        const locked = id === "archive" && !s.inventory.keycard;
        const detail = current ? "Aktueller Raum" : locked ? "Archivkarte nötig" :
          reachable ? (s.visited.includes(id) ? "Zurückkehren" : "Betreten") :
          s.visited.includes(id) ? "Erkundet" : "Nicht benachbart";
        const text = '<div class="room-photo" aria-hidden="true" style="background-image:url(img/' +
          H(room.visual || room.img) + '.jpg)"></div><div><b>' + H(room.name) + "</b><span>" + H(detail) + "</span></div>";
        return '<div class="room-slot" style="grid-column:' + (room.coords[0] + 1) + ';grid-row:' +
          (room.coords[1] + 1) + '">' + button(text, "station-move", id,
          "room-card " + (current ? "current" : "") + (s.visited.includes(id) ? " visited" : ""), !reachable) + "</div>";
      }).join("") + "</div><p class='station-maphelp'>Nur direkt verbundene Räume sind erreichbar. Der Verbindungsgang verbindet die Sektoren.</p></section>";
  }
  function panel(state) {
    const s = state.station, room = S.ROOMS[s.location];
    if (s.event) {
      const evt = S.EVENTS[s.event.id];
      return '<section class="station-panel event-panel" aria-live="polite">' +
        '<span class="station-kicker">ZWISCHENFALL · ' + H(S.CREW[s.event.crew]) + "</span><h2>" + H(evt.title) +
        "</h2><p>" + H(evt.text) + "</p><div class='station-options'>" +
        S.eventOptions(state).map(x => boxButton(x.title, x.sub +
          (x.enabled ? "" : " · Gegenstand fehlt") + (typeof session !== "undefined" && session && session.running ?
            " · " + countVotes(x.id) + " Stimme(n)" : ""), "station-choice", x.id, "", !x.enabled)).join("") +
        "</div></section>";
    }
    if (s.puzzle) return puzzle(state);
    const isReactor = s.location === "reactor";
    const isArchive = s.location === "archive";
    const searched = s.searched.includes(s.location);
    let buttons = boxButton(searched ? "Bereits durchsucht" : "Raum durchsuchen",
      searched ? "Alle Vorräte wurden gesichert" : "Vorräte und Hinweise finden · " +
        Math.ceil(S.LEVELS[s.difficulty].cost) + " Luft", "station-action", "search", "", searched);
    if (isReactor || isArchive) buttons += boxButton(
      s.completed.includes(s.location) ? "Manöver abgeschlossen" : isReactor ? "Relais konfigurieren" : "Archiv entschlüsseln",
      isReactor ? "Ersatzenergie und Hülle wiederherstellen" : "Forschungsakte sichern",
      "station-action", "puzzle", "", s.completed.includes(s.location));
    buttons += boxButton("Stille Pause", "Licht dämpfen · Kontakt reduzieren · " + (3 - s.quiet) + " verfügbar",
      "station-action", "quiet", "", s.quiet >= 3);
    return '<section class="station-panel room-panel"><span class="station-kicker">SEKTOR · ' +
      H(room.name.toUpperCase()) + "</span><h2>" + H(room.name) + "</h2><p>" + H(room.text) +
      '</p><div class="station-options">' + buttons + "</div></section>";
  }
  function puzzle(state) {
    const p = state.station.puzzle, reactor = p.id === "reactor";
    let controls;
    if (reactor) {
      controls = '<p>Jeder Schalter dreht seinen Zustand und den nächsten um. Erreiche das Zielmuster.</p>' +
        '<div class="relay-target"><span>Ziel</span>' + p.target.map((x, i) =>
          '<div class="relay-light ' + (x ? "on" : "") + '">' + (i + 1) + " · " + (x ? "AN" : "AUS") + "</div>").join("") +
        '</div><div class="relay-target"><span>Ist</span>' + p.input.map((x, i) =>
          button((i + 1) + " · " + (x ? "AN" : "AUS"), "station-puzzle", String(i), "relay-switch " + (x ? "on" : ""))).join("") +
        "</div>";
    } else {
      controls = '<p>Jede Anzeige enthält einen verschobenen Wert. Ziehe von jedem Wert 2 ab (nach 0 folgt 9).</p>' +
        '<div class="code-clue">' + p.target.map(n => '<strong>' + ((n + 2) % 10) + "</strong>").join("") + "</div>" +
        '<div class="code-input" aria-label="Codeeingabe">' + p.target.map((_, i) =>
          "<strong>" + (i < p.input.length ? p.input[i] : "·") + "</strong>").join("") + "</div>" +
        '<div class="code-pad">' + Array.from({ length: 10 }, (_, i) =>
          button(String(i), "station-puzzle", String(i), "ghost", p.input.length === p.target.length)).join("") + "</div>";
    }
    return '<section class="station-panel station-puzzle"><span class="station-kicker">STATIONSSYSTEM · ' +
      (reactor ? "ENERGIE" : "ARCHIV") + "</span><h2>" + (reactor ? "Relais-Matrix" : "Datenschloss") +
      "</h2>" + controls + '<div class="station-buttons">' +
      button("Bestätigen", "station-puzzle", "submit", "primary", p.input.length !== p.target.length) +
      button("Zurücksetzen", "station-puzzle", "clear", "ghost") + button("Abbrechen", "station-puzzle", "cancel", "ghost") +
      '</div><p>Fehlversuche: ' + p.attempts + " / 2 · falsche Versuche kosten Reserven.</p></section>";
  }
  function inventory(state, interactive) {
    const s = state.station;
    return '<div class="inventory-grid">' + Object.entries(S.ITEMS).map(([id, item]) => {
      const count = s.inventory[id] || 0;
      const usable = ["battery", "oxygen", "medkit"].includes(id);
      const disabled = !interactive || !usable || count === 0 || (id === "medkit" && !Object.values(s.injury).some(Boolean));
      return '<div class="inventory-item"><b>' + H(item.name) + " × " + count + "</b><span>" +
        H(item.description) + "</span>" + (usable && interactive ? button("Einsetzen", "station-item", id, "ghost", disabled) : "") +
        "</div>";
    }).join("") + "</div>";
  }
  function crew(state) {
    const s = state.station, labels = ["Einsatzbereit", "Leicht verletzt", "Verletzt", "Nicht einsatzfähig"];
    return '<div class="station-crew">' + Object.entries(S.CREW).map(([id, name]) =>
      '<div class="station-person"><img alt="" src="img/' + id + '.jpg"><div><b>' + H(name) +
      '</b><span class="' + (s.injury[id] ? "injured" : "") + '">' + labels[s.injury[id]] + "</span></div></div>").join("") + "</div>";
  }
  function goals(state) {
    const s = state.station;
    return '<div class="station-goals"><span class="' + (s.completed.includes("reactor") ? "done" : "") +
      '">' + (s.completed.includes("reactor") ? "✓" : "○") + " Reaktor stabilisieren</span><span class='" +
      (s.completed.includes("archive") ? "done" : "") + "'>" + (s.completed.includes("archive") ? "✓" : "○") +
      " Forschungsakte sichern</span></div>";
  }
  function renderStation(state) {
    const s = state.station, loc = S.ROOMS[s.location];
    return '<section class="station-view ' + (s.event ? "station-alert" : "") + '">' +
      '<div class="station-title"><div><span class="station-kicker">ABYSS · STATION ZERO · ' +
      H(S.LEVELS[s.difficulty].name.toUpperCase()) + (state.horror ? " · HORROR" : "") +
      '</span><h1>Station erkunden</h1></div>' +
      '<div class="station-exit">' + button("Zur Mission", "station-return", "", "primary", !!s.event || !!s.puzzle) +
      button("Handys koppeln", "coop", "", "ghost") + "</div></div>" + stationMetrics(state) +
      goals(state) + '<div class="station-main">' + map(state) +
      '<div class="station-right">' + panel(state) + '<div class="station-notice" role="status">' + H(s.notice) +
      '</div><div class="station-panel"><div class="station-heading"><h2>Besatzung</h2><span>' +
      H(loc.name) + "</span></div>" + crew(state) + "</div></div></div>" +
      '<div class="station-lower"><div class="station-panel"><h2>Inventar</h2>' +
      inventory(state, !s.event && !s.puzzle) + '</div><div class="station-panel"><h2>Protokoll</h2>' +
      '<p>' + s.clues.length + " Hinweise · " + s.incidents + " Zwischenfälle</p>" +
      (s.log.length ? '<ul class="station-log">' + s.log.slice(-3).reverse().map(x => "<li>" + H(x) + "</li>").join("") +
        "</ul>" : "<p>Das Protokoll wartet auf deinen ersten Fund.</p>") +
      button("Archiv öffnen", "archive", "", "ghost") + "</div></div></section>";
  }
  function archiveBody(a) {
    function cards(items, unlocked, descKey) {
      return '<div class="archive-grid">' + Object.entries(items).map(([id, item]) => {
        const open = unlocked.includes(id);
        return '<div class="archive-card ' + (open ? "unlocked" : "locked") + '"><b>' +
          H(open ? item.title : "🔒 " + (descKey === "description" ? item.title : "Unentdeckt")) + "</b><span>" +
          H(open ? item[descKey] : descKey === "description" ? item.description : "In einer Mission entdecken") + "</span></div>";
      }).join("") + "</div>";
    }
    const ends = Object.keys(A.finales).reduce((out, id) => {
      out[id] = { title: A.finales[id].title, text: A.finales[id].desc }; return out;
    }, {});
    return "<h3>Enden · " + a.endings.length + " / " + Object.keys(ends).length + "</h3>" +
      cards(ends, a.endings, "text") + "<h3>Ermittlungen · " + a.clues.length + " / " + Object.keys(S.CLUES).length +
      "</h3>" + cards(S.CLUES, a.clues, "text") + "<h3>Erfolge · " + a.achievements.length + " / " +
      Object.keys(S.ACHIEVEMENTS).length + "</h3>" + cards(S.ACHIEVEMENTS, a.achievements, "description");
  }
  function report(state) {
    if (!state.station) return "";
    const s = state.station;
    return '<div class="station-report"><h3>Stationsprotokoll · ' + H(S.LEVELS[s.difficulty].name) + "</h3>" +
      goals(state) + "<p>" + s.visited.length + "/7 Räume · " + s.incidents + " Zwischenfälle · " +
      s.hull + "% Hülle · " + s.clues.length + " Hinweise</p>" + crew(state) + "</div>";
  }
  return { chooseDifficulty, renderStation, archiveBody, report, crew };
})();
