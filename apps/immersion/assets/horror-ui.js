"use strict";
const HorrorUI = (() => {
  const HH = window.AbyssHorror;
  const symbols = ["○", "△", "□", "✕"];
  function difficulty(hasSave) {
    return "<p>Ein zusätzlicher Horror-Einsatz mit überraschenden Kreaturenbegegnungen, " +
      "zeitkritischen Notfällen und einem dreiteiligen Finale. Enthält heftige Soundeffekte und Bedrohung. " +
      "Zeitdruck, Bewegung und Schockeffekte können unter Ton &amp; Darstellung abgeschaltet werden.</p>" +
      (hasSave ? "<p>Die neue Mission ersetzt nach Auswahl deinen aktiven Spielstand.</p>" : "") +
      '<div class="difficulty-grid">' +
      Object.entries(S.LEVELS).map(([id, d]) => button("<b>" + H(d.name) + "</b><span>" +
      HH.LIMITS[id] + ' Sekunden je Notfall</span>', "horror-mode", id, "station-action")).join("") + "</div>";
  }
  function prompt(a) {
    if (a.id === "glass" || a.id === "signal")
      return '<div class="horror-pattern" aria-label="Zielmuster">' +
        a.target.map((item, i) => '<span class="' + (i < a.cursor ? "done" : i === a.cursor ? "current" : "") +
          '">' + symbols[item] + "</span>").join("") + "</div>";
    if (a.id === "echo")
      return '<p class="horror-reference">Referenzkennung: <strong>' +
        String(a.values[a.target[0]]).padStart(2, "0") + "</strong></p>";
    return "";
  }
  function context(state, a) {
    if (a.id !== "signal") return HH.DEFINITIONS[a.id].text;
    if (state.horror.finalScene === "hold") return "Vor dem Kontrollraum erscheint ein riesiger Schatten. " +
      "Der Funkkanal zur Oberfläche droht zu verstummen.";
    if (state.horror.finalScene === "emergency") return "Kurz vor dem endgültigen Rückzug kehrt der Kontakt zurück. " +
      "Am Dock erscheint ein riesiger Schatten.";
    return "Ihr steigt in Richtung Oberfläche. Doch der Kontakt hat sich nicht vom Rettungsfahrzeug gelöst. " +
      "Eine Form zieht am Sichtfenster vorbei.";
  }
  function render(state) {
    const a = state.horror.active, d = HH.DEFINITIONS[a.id], finished = a.result !== null;
    const final = HH.FINAL.includes(a.id);
    const heading = final ? "FINALE · " + (HH.FINAL.indexOf(a.id) + 1) + " / 3" : "STATION ZERO · NOTFALL";
    const strong = settings.shocks ? " shock" : "";
    const clock = settings.pressure && !finished
      ? '<div class="horror-time"><span>Verbleibend</span><strong id="horrorClock">' + a.remaining +
        ' s</strong><div class="horror-timebar"><i id="horrorBar" style="width:' +
        (a.remaining / a.limit * 100) + '%"></i></div></div>' : "";
    const art = '<div class="horror-visual' + (d.creature ? " has-creature" + strong : "") +
      (finished ? " resolved" : "") + '" style="background-image:url(img/' + d.image + '.jpg)" aria-hidden="true">' +
      (d.creature ? '<img class="horror-creature" src="img/creature.png" alt="">' : "") + "</div>";
    const controls = finished
      ? '<div class="horror-result" role="status">' + H(a.result) + '</div>' +
        button(final && a.id === "silence" ? "Zum Epilog" : "Weiter", "horror-next", "", "primary")
      : '<p class="horror-instruction">' + H(d.instruction) + "</p>" + prompt(a) +
        '<div class="horror-options">' + HH.options(state).map(o => {
          const label = a.id === "glass" || a.id === "signal" ? symbols[Number(o.id)] + " " + o.title : o.title;
          return button("<b>" + H(label) + "</b>" + (o.detail ? "<span>" + H(o.detail) + "</span>" : ""),
            "horror-answer", o.id, "horror-option");
        }).join("") + "</div>" +
        (a.errors ? '<p class="horror-error">Fehleingaben: ' + a.errors +
          (settings.pressure ? " · je 4 Sekunden verloren" : "") + "</p>" : "");
    return '<section class="horror-view"><div class="horror-header"><div><span class="tag">' + H(heading) +
      "</span><h1>" + H(d.title) + "</h1></div>" + clock + "</div>" + art +
      '<div class="horror-panel"><p class="horror-narrative">' + H(context(state, a)) + "</p>" +
      controls + '<div class="horror-status"><span>Energie <b>' + state.energy + "%</b></span><span>Luft <b>" +
      state.air + "%</b></span><span>Hülle <b>" + state.station.hull + "%</b></span>" +
      button("Pause", "menu", "", "ghost") + "</div></div></section>";
  }
  function report(state) {
    const data = HH.summary(state);
    if (!data) return "";
    const labels = { success: "Überstanden", failure: "Fehlgeschlagen", crew: "Crew gesichert",
      data: "Forschungsblock gesichert", quiet: "Signal getrennt" };
    return '<div class="station-report horror-report"><h3>Horror-Protokoll</h3>' +
      '<p>' + data.incidents.length + " / 3 Begegnungen · " + data.climax.length + " / 3 Finale-Phasen</p>" +
      '<div class="decisions">' + [...data.incidents, ...data.climax].map(r =>
        "<div><b>" + H(HH.DEFINITIONS[r.id].title) + "</b>" + H(labels[r.outcome]) + "</div>").join("") +
      "</div></div>";
  }
  return { difficulty, render, report };
})();
