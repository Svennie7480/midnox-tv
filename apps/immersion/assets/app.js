"use strict";
const A = window.Abyss,
  S = window.AbyssSurvival,
  HH = window.AbyssHorror,
  $ = (s) => document.querySelector(s),
  app = $("#app"),
  modal = $("#modal"),
  bridge = window.ImmersionNative;
const H = (x) =>
  String(x == null ? "" : x).replace(
    /[&<>"']/g,
    (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c],
  );
const ARCHIVE_KEY = "midnox.immersion.archive.v1";
let archiveData = S.archiveRead(null, A.finales);
let saveData = null,
  state = null,
  screen = "home",
  session = null,
  votes = {},
  lastPublish = "",
  reports = false,
  settings = {
    music: true,
    effects: true,
    voice: true,
    motion: true,
    auto: false,
    musicLevel: 0.72,
    pressure: true,
    cinemaAuto: true,
    technical: false,
    shocks: true,
  },
  toastTimer = 0,
  lastScene = "";
try {
  const legacy = JSON.parse(localStorage.getItem(A.KEY));
  if (legacy && !legacy.station && !legacy.horror && !localStorage.getItem("midnox.immersion.night.v1") &&
      (["tram","platform","shoal","nursery","paper","brood","beacon","skiff","lens","bell","spring","shore"].includes(legacy.scene)
       || Array.isArray(legacy.history) && legacy.history.some(h=>["tram","nursery","beacon"].includes(h.scene)))) {
    localStorage.setItem("midnox.immersion.night.v1",JSON.stringify(legacy));
  }
  saveData = A.validate(legacy);
  // A damaged optional station extension must never invalidate a usable original story save.
  try { S.restore(saveData); } catch (_ignored) { delete saveData.station; }
  try { HH.restore(saveData); } catch (_ignored) { delete saveData.horror; }
} catch (_ignored) {}
try {
  archiveData = S.archiveRead(JSON.parse(localStorage.getItem(ARCHIVE_KEY)), A.finales);
  if (saveData) S.archiveUpdate(archiveData, saveData);
} catch (_ignored) {}
try {
  Object.assign(settings, JSON.parse(localStorage.getItem("midnox.immersion.settings") || "{}"));
} catch (_ignored) {}
function store() {
  if (state) {
    try {
      localStorage.setItem(A.KEY, JSON.stringify(state));
      localStorage.setItem(ARCHIVE_KEY, JSON.stringify(S.archiveUpdate(archiveData, state)));
    } catch (_ignored) {}
    saveData = state;
  }
}
function saveSettings() {
  try {
    localStorage.setItem("midnox.immersion.settings", JSON.stringify(settings));
  } catch (_ignored) {}
  document.body.classList.toggle("reduced", !settings.motion);
  if (typeof motionSync === "function") motionSync();
}
function toast(t) {
  $("#toast").textContent = t;
  $("#toast").classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => $("#toast").classList.remove("show"), 3200);
}
function button(text, a, id = "", cls = "", disabled = false) {
  return (
    '<button type="button" class="' +
    cls +
    '" data-action="' +
    H(a) +
    '" data-id="' +
    H(id) +
    '" ' +
    (disabled ? "disabled" : "") +
    ">" +
    text +
    "</button>"
  );
}
function focusFirst() {
  AbyssNav.focus(AbyssNav.primary());
}
const motionFiles = { corridor: "corridor", organism: "organism", dock: "dock", archive: "archive", medbay: "medbay" };
function motionSync() {
  let v = $("#motionVideo"),
    name = motionFiles[lastScene];
  if (!v) return;
  if (
    !settings.motion ||
    document.hidden ||
    audioPaused ||
    !name ||
    (window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches)
  ) {
    v.pause();
    v.classList.remove("visible");
    return;
  }
  if (v.dataset.clip !== name) {
    v.dataset.clip = name;
    v.classList.remove("visible");
    v.src = "video/" + name + ".mp4";
    v.load();
  }
  let play = v.play();
  if (play && play.catch) play.catch(() => v.classList.remove("visible"));
}
const motionVideo = $("#motionVideo");
if (motionVideo) {
  motionVideo.addEventListener("playing", () => {
    if (settings.motion && !document.hidden && !audioPaused) motionVideo.classList.add("visible");
  });
  motionVideo.addEventListener("error", () => motionVideo.classList.remove("visible"));
}
function background(name) {
  if (lastScene !== name) {
    $("#backdrop").style.backgroundImage = 'url("img/' + name + '.jpg")';
    lastScene = name;
  }
  motionSync();
}
function nightActive() {
  try { const n=JSON.parse(localStorage.getItem("midnox.immersion.night.v1")); return n && !n.ended; } catch (_) { return false; }
}
function home() {
  background("station");
  $("#episode").textContent = "STATION ZERO";
  app.innerHTML =
    '<section class="home"><div class="heroContent"><span class="tag"><span class="dot"></span> INTERAKTIVES ' +
      'KINO · STATION ZERO · 0.7.1</span><h1>ABYSS</h1><p class="subtitle">4.800 Meter unter dem Meer</p><p ' +
      'class="description">Die Tiefseestation antwortet nicht mehr. Etwas im Ozean reagiert auf eure Signale. ' +
      'Führe die Besatzung durch eine Nacht, die niemand vergessen wird.</p><div class="homeActions">' +
    (saveData && !saveData.ended ? button("Mission fortsetzen", "resume", "", "primary") : "") +
    button(
      saveData && !saveData.ended ? "Neue Mission" : "Mission starten",
      "start",
      "",
      "" + (saveData && !saveData.ended ? "ghost" : "primary"),
    ) +
    button("Gemeinsam spielen", "coop", "", "ghost") +
    button("Survival starten", "survival-start", "", "primary survival-entry") +
    button("Horror starten", "horror-start", "", "horror-entry") +
    button(nightActive() ? "Nachtschicht fortsetzen" : "Nachtschicht", "episodes", "night", "episode-entry") +
    button("Die vierte Person", "episodes", "four", "episode-entry") +
    button("Story-Archiv", "archive", "", "ghost") +
    '</div><div class="homeMeta"><span>1–3 ' +
      'Personen</span><span>Entscheidungsstory</span><span>Deutsch</span><span>Offline-Grundspiel</span></div><p' +
      ' class="tip">Fiktion · Originalbilder mit animierten Filmszenen. Ruhige Lichteffekte optional. Keine ' +
      'Blinkeffekte. Kein echtes Notfall- oder Tauchsystem.</p></div></section>';
}
function stat(label, value, max) {
  return (
    '<div class="stat ' +
    (value / max < 0.28 ? "critical" : "") +
    '"><label>' +
    label +
    "</label><strong>" +
    value +
    (max === 100 ? " %" : "") +
    '</strong><div class="progress"><i style="width:' +
    Math.min(100, (value / max) * 100) +
    '%"></i></div></div>'
  );
}
function countVotes(id) {
  return Object.values(votes).filter((v) => v === id).length;
}
function crewStrip() {
  if (!state.loyalty) return "";
  return (
    '<div class="crew-strip"><div class="crew-members">' +
    ["mara", "jonas", "lia"]
      .map(
        (k) =>
          '<div class="crew-mini"><img src="img/' +
          k +
          '.jpg" alt=""><div><b>' +
          H(A.crew[k]) +
          "</b><small>" +
          (state.loyalty[k] >= 7 ? "Vertraut dir" : state.loyalty[k] <= 2 ? "Misstrauisch" : "Abwartend") +
          '</small><div class="progress"><i style="width:' +
          state.loyalty[k] * 10 +
          '%"></i></div></div></div>',
      )
      .join("") +
    "</div>" +
    (state.crewNotice
      ? '<div class="crew-notice"><b>' +
        H(state.crewNotice.name) +
        "</b> " +
        H(state.crewNotice.text) +
        "</div>"
      : "") +
    "</div>"
  );
}
function mission() {
  clearTimeout(epilogueTimer);
  const sc = A.current(state),
    ln = sc.lines[state.line],
    challenge = A.pending(state),
    ready = state.line === sc.lines.length - 1 && !challenge;
  $("#episode").textContent = "ABYSS · STATION 07";
  background(sc.img);
  let choices = ready
    ? '<div class="choiceHead"><strong>Was soll die Mannschaft tun?</strong><span class="voteHint">' +
      (session ? "Handys können abstimmen. TV bestätigt." : "Deine Wahl beeinflusst den Verlauf.") +
      '</span></div><div class="choices">' +
      sc.choices
        .map((o) =>
          button(
            "<b>" +
              H(state.horror && !state.horror.finalDone && o.next === "END" ? "Letzter Kontakt" : o.title) +
              "</b><span>" +
              H(state.horror && !state.horror.finalDone && o.next === "END" ? "Dreiteiliges Horror-Finale starten." : o.sub) +
              "</span>" +
              (session ? '<span class="voteNum">' + countVotes(o.id) + " Stimme(n)</span>" : ""),
            "choose",
            o.id,
            "choice",
          ),
        )
        .join("") +
      "</div>"
    : "";
  app.innerHTML =
    '<section class="mission tone-' +
    H(sc.tone) +
    (challenge ? " task-active" : "") +
    '"><div class="missionTop"><div class="sceneTitle"><small>' +
    H(sc.ch) +
    "</small><h1>" +
    H(sc.name) +
    '</h1></div><div class="stats">' +
    stat("Energie", state.energy, 100) +
    stat("Luftreserve", state.air, 100) +
    stat("Teamgeist", state.trust, 20) +
    '</div></div><div class="stage"><span class="signal ' +
    (sc.tone === "alert" ? "alert" : "") +
    '">' +
    (sc.tone === "alert"
      ? "● STATION · WARNSTATUS"
      : sc.tone === "mystery"
        ? "◉ EXTERNES SIGNAL"
        : "● TIEFSEE · 4.800 M") +
    '</span></div><div class="missionBottom"><div class="panel"><div class="speaker"><img class="portrait" src="img/' +
    (ln.speaker === "control" ? "echo" : ln.speaker) +
    '.jpg" alt=""><span class="wave"><i></i><i></i><i></i><i></i><i></i></span>' +
    H(A.crew[ln.speaker]) +
    '</div><p class="dialogue" role="region" aria-live="polite">' +
    H(
      challenge && ["escape", "hold", "emergency"].includes(state.scene)
        ? "Notmanöver erforderlich. Erst danach wird der Funkdialog fortgesetzt."
        : ln.text,
    ) +
    '</p><div class="dialogueControls"><div class="dots">' +
    sc.lines.map((_, i) => '<span class="' + (i === state.line ? "active" : "") + '"></span>').join("") +
    '<span class="mini" style="width:auto;height:auto;background:none">' +
    (state.line + 1) +
    "/" +
    sc.lines.length +
    '</span></div><div class="right">' +
    button(
      "↺ Anhören",
      "repeat",
      "",
      "ghost",
      !settings.voice ||
        !voiceAvailable() ||
        (!!challenge && ["escape", "hold", "emergency"].includes(state.scene)),
    ) +
    (ready
      ? button(reports ? "Hinweise ausblenden" : "Rollenhinweise", "reports", "", "ghost")
      : button("Weiter ›", "next", "", "primary", !!challenge)) +
    "</div></div>" +
    (reports
      ? '<div class="roleReports">' +
        Object.entries(sc.clues || {})
          .map(([k, v]) => '<div class="roleReport"><b>' + H(A.roles[k]) + "</b>" + H(v) + "</div>")
          .join("") +
        "</div>"
      : "") +
    puzzlePanel() +
    (state.station && state.station.forced ? '<div class="station-notice">' + H(state.station.notice) + '</div>' : "") +
    choices +
    (ready ? crewStrip() : "") +
    '</div><div class="statusrow"><span class="save-status" role="status" aria-live="polite"></span><span>' +
    button(session ? "Handys verbunden: " + session.count : "Handys koppeln", "coop", "", "ghost") +
    " " +
    button("Crew", "crew", "", "ghost") +
    " " +
    button("Station erkunden", "station-enter", "", "ghost",
      !S.allowed(state) || !!challenge || !!(state.station && state.station.forced)) +
    " " +
    button("Mission speichern", "save", "", "ghost") +
    "</span></div></div></section>";
}
function end() {
  let e = A.epilogue(state),
    page = Number(state.endingPage) || 0;
  $("#episode").textContent = "ABYSS · EPILOG";
  if (page < e.beats.length) {
    let b = e.beats[page];
    background(b.img);
    app.innerHTML =
      '<section class="ending-cinematic"><div class="ending-title"><span class="tag">FINALE · ' +
      (page + 1) +
      " / " +
      e.beats.length +
      "</span><h1>" +
      H(e.title) +
      '</h1></div><div class="ending-panel"><p>' +
      H(b.line) +
      '</p><div class="ending-controls">' +
      button(
        page === e.beats.length - 1 ? "Missionsbericht öffnen" : "Weiter ›",
        "epilogue-next",
        "",
        "primary",
      ) +
      "<span>" +
      (page + 1) +
      " / " +
      e.beats.length +
      "</span></div></div></section>";
    endingVoice(e, page, b);
    return;
  }
  stopVoice();
  $("#episode").textContent = "ABYSS · ERGEBNIS";
  background(e.beats[e.beats.length - 1].img);
  app.innerHTML =
    '<section class="end panel"><span class="tag">MISSIONSBERICHT · ' +
    H(e.key.toUpperCase()) +
    "</span><h1>" +
    H(e.title) +
    "</h1><p>" +
    H(e.desc) +
    '</p><div class="endStats">' +
    [
      ["Energie", state.energy + " %"],
      ["Luftreserve", state.air + " %"],
      ["Erkenntnisse", state.knowledge],
      ["Teamgeist", state.trust],
    ]
      .map(([k, v]) => "<div><small>" + k + "</small><strong>" + v + "</strong></div>")
      .join("") +
    "</div>" +
    (state.flags.secret
      ? '<div class="task-result fine"><b>GEHEIME SPUR ENTDECKT</b> Die Nachricht von morgen wurde entschlüsselt.</div>'
      : "") +
    crewStrip() +
    SurvivalUI.report(state) + HorrorUI.report(state) +
    '<h3>Dein Verlauf</h3><div class="decisions">' +
    state.history.map((h) => "<div><b>" + H(h.title) + "</b>" + H(h.choice) + "</div>").join("") +
    Object.entries(state.tasks || {})
      .filter((x) => x[1].done)
      .map(
        ([id, r]) =>
          "<div><b>" +
          H(A.challenges[id].name) +
          "</b>" +
          (r.success ? "Manöver gelungen" : "Manöver fehlgeschlagen") +
          "</div>",
      )
      .join("") +
    '</div><p class="ending-hint">Es gibt weitere Enden – andere Entscheidungen verändern den Ausgang.</p><div class="endActions">' +
    button("Neue Mission", "restart", "", "primary") +
    button("Startseite", "home", "", "ghost") +
    button(nightActive() ? "Nachtschicht fortsetzen" : "Nachtschicht", "episodes", "night", "episode-entry") +
    button("Die vierte Person", "episodes", "four", "episode-entry") +
    button("Story-Archiv", "archive", "", "ghost") +
    "</div></section>";
}
function render(preserve = true) {
  let f = document.activeElement,
    old = preserve && f && f.dataset && f.dataset.action ? { a: f.dataset.action, id: f.dataset.id } : null;
  if (screen === "home") home();
  else if (screen === "mission") mission();
  else if (screen === "station") {
    $("#episode").textContent = "ABYSS · STATIONSTEUERUNG";
    const room = S.ROOMS[state.station.location];
    background(state.station.event && state.station.event.id === "contact" ? "organism" : room.visual || room.img);
    app.innerHTML = SurvivalUI.renderStation(state);
  } else if (screen === "horror") {
    $("#episode").textContent = "ABYSS · HORROR-EINSATZ";
    background(HH.DEFINITIONS[state.horror.active.id].image);
    app.innerHTML = HorrorUI.render(state);
  } else end();
  AbyssNav.restore(old);
  publish();
}
function newGame(difficulty, horror = false) {
  state = A.create();
  screen = "mission";
  if (difficulty) {
    S.enter(state, difficulty);
    if (horror) HH.create(state);
    screen = "station";
  }
  votes = {};
  reports = false;
  store();
  render(false);
  syncMusic();
  sendLight(A.current(state).tone);
  if (screen === "station") actionFx("groan");
  else { effect(A.current(state).tone); speak(); }
  focusFirst();
}
function stationEnter() {
  if (A.pending(state)) throw Error("Schließe zuerst das aktuelle Manöver ab.");
  S.enter(state);
  screen = "station";
  votes = {};
  stopVoice();
  store();
  render(false);
  syncMusic();
  actionFx("confirm");
}
function stationReturn() {
  if (state.station.active) S.leave(state);
  screen = "mission";
  votes = {};
  store();
  render(false);
  syncMusic();
  sendLight(A.current(state).tone);
  speak();
}
function stationAction(action, id) {
  if (screen !== "station") throw Error("Station nicht geöffnet.");
  const oldEvent = state.station.event;
  if (action === "station-move") S.move(state, id);
  else if (action === "station-item") S.use(state, id);
  else if (action === "station-choice") S.resolve(state, id);
  else if (action === "station-puzzle") S.puzzleInput(state, id);
  else if (action === "station-action") {
    if (id === "search") S.search(state);
    else if (id === "quiet") S.quiet(state);
    else if (id === "puzzle") S.beginPuzzle(state);
    else throw Error("Unbekannte Stationsaktion.");
  }
  votes = {};
  store();
  if (!state.station.active) {
    actionFx("breach");
    stationReturn();
    return;
  }
  if (HH.maybeEncounter(state)) {
    startHorrorScene();
    return;
  }
  render(action === "station-puzzle" && /^\d$/.test(id));
  syncMusic();
  if (state.station.event && state.station.event !== oldEvent) {
    const event = S.EVENTS[state.station.event.id];
    actionFx(event.cue);
    sendLight("alert");
  } else {
    if (action === "station-move") playCue("door");
    else if (id === "submit" || action === "station-choice") actionFx("confirm");
    else actionFx("tick");
    sendLight(state.station.threat >= 64 ? "alert" : "mystery");
  }
}
function startHorrorScene() {
  screen = "horror";
  votes = {};
  stopVoice();
  store();
  render(false);
  syncMusic();
  const cueName = HH.DEFINITIONS[state.horror.active.id].cue;
  if (settings.effects && audioUnlocked && !audioPaused && !document.hidden &&
      settings.shocks && ["glass", "creature"].includes(cueName)) {
    track("cue", "fx_" + cueName + ".ogg", false);
  } else actionFx(settings.shocks || !["glass", "creature"].includes(cueName) ? cueName : "pulse");
  sendLight("alert");
}
function horrorAction(id) {
  if (screen !== "horror") return;
  const oldErrors = state.horror.active.errors;
  HH.answer(state, id, settings.pressure);
  store();
  const a = state.horror.active;
  // Replace only the console while the encounter plays; the creature keeps swimming.
  if (!a.result) {
    const updated = document.createElement("div");
    updated.innerHTML = HorrorUI.render(state);
    $(".horror-header").innerHTML = updated.querySelector(".horror-header").innerHTML;
    $(".horror-panel").innerHTML = updated.querySelector(".horror-panel").innerHTML;
    AbyssNav.restore({ a: "horror-answer", id });
  } else render(false);
  actionFx(a.result ? (a.remaining === 0 ? "breach" : "confirm") :
    a.errors > oldErrors ? "error" : "tick");
}
function horrorProceed() {
  if (screen !== "horror") return;
  const r = HH.proceed(state);
  store();
  if (r.next === "horror") {
    startHorrorScene();
    return;
  }
  screen = r.next;
  votes = {};
  if (r.choice) {
    choose(r.choice);
    return;
  }
  render(false);
  syncMusic();
  if (screen === "mission") speak();
  sendLight(screen === "station" ? "mystery" : A.current(state).tone);
}
function horrorTick() {
  if (!state || screen !== "horror" || !settings.pressure || audioPaused ||
      document.hidden || !modal.hidden || !state.horror.active) return;
  if (!HH.tick(state)) return;
  store();
  const a = state.horror.active;
  if (a.result) {
    render(false);
    actionFx("breach");
    return;
  }
  const clock = $("#horrorClock");
  if (clock) {
    clock.textContent = a.remaining + " s";
    clock.classList.toggle("urgent", a.remaining <= 10);
  }
  const bar = $("#horrorBar");
  if (bar) bar.style.width = a.remaining / a.limit * 100 + "%";
  if (a.remaining === 10 || a.remaining === 5) actionFx("pulse");
}
function nextLine() {
  if (screen !== "mission" || !modal.hidden) return;
  if (!A.advance(state)) return;
  actionFx("tick");
  store();
  render(false);
  speak();
  focusFirst();
}
function choose(id) {
  if (screen !== "mission") return;
  if (!A.pending(state) && state.line === A.current(state).lines.length - 1 &&
      A.current(state).choices.some(c => c.id === id && c.next === "END") && HH.startFinal(state, id)) {
    startHorrorScene();
    return;
  }
  A.choose(state, id);
  votes = {};
  reports = false;
  if (state.ended) state.endingPage = 0;
  store();
  if (state.ended) {
    screen = "end";
    stopVoice();
    sendLight("calm");
    actionFx("reveal");
  } else {
    actionFx("confirm");
    effect(A.current(state).tone);
    sendLight(A.current(state).tone);
  }
  render(false);
  syncMusic();
  if (!state.ended) speak();
  focusFirst();
}
function openModal(title, body, actions) {
  if (screen === "horror") stopCue();
  clearTimeout(epilogueTimer);
  stopVoice();
  modal.hidden = false;
  modal.querySelector(".dialog").innerHTML =
    '<h2 id="modalTitle">' + H(title) + "</h2>" + body + '<div class="dialogActions">' + actions + "</div>";
  focusFirst();
}
function closeModal() {
  modal.hidden = true;
  render();
  syncMusic();
  if (screen === "mission") speak();
  focusFirst();
}
function menu() {
  openModal(
    "Immersion",
    "<p>Spielstand bleibt auf diesem Gerät. Die Mission wartet, bis du weitermachst.</p>",
    button("Fortfahren", "close", "", "primary") +
      button("Ton & Darstellung", "settings") +
      button("Smart Home", "lights") +
      button("Startseite", "home"),
  );
}
function settingsModal() {
  openModal(
    "Ton & Darstellung",
    '<div class="config">' +
      button("Musik: " + (settings.music ? "AN" : "AUS"), "toggle", "music") +
      button("Stimmen: " + (settings.voice ? "AN" : "AUS"), "toggle", "voice") +
      button("Geräusche & Atmosphäre: " + (settings.effects ? "AN" : "AUS"), "toggle", "effects") +
      button(
        "Musiklautstärke: " + Math.round((Number(settings.musicLevel) || 0.72) * 100) + " %",
        "music-level",
      ) +
      button("Musik testen", "preview-music", "", "ghost") +
      button("Sonar testen", "preview-sfx", "signal", "ghost", !settings.effects) +
      button("Bewegte Szenen: " + (settings.motion ? "AN" : "AUS"), "toggle", "motion") +
      button("Schockeffekte: " + (settings.shocks ? "AN" : "AUS"), "toggle", "shocks") +
      button("Automatischer Dialog: " + (settings.auto ? "AN" : "AUS"), "toggle", "auto") +
      button("Zeitdruck bei Manövern: " + (settings.pressure ? "AN" : "AUS"), "toggle", "pressure") +
      button(
        "Finale automatisch abspielen: " + (settings.cinemaAuto ? "AN" : "AUS"),
        "toggle",
        "cinemaAuto",
      ) +
      button("Technische Infos: " + (settings.technical ? "AN" : "AUS"), "toggle", "technical") +
      "</div>" +
      (settings.technical
        ? '<section class="technical"><p>' +
          H(voiceStatus()) +
          (state ? " · " + state.history.length + " Entscheidungen · Erkenntnisse " + state.knowledge : "") +
          "</p><p>Verfügbare Aufnahmen: " +
          Object.keys(Pack.voices || {}).length +
          " Dialoge · " +
          Object.keys(Director.endingVoices || {}).length +
          " Epilog-Aufnahmen.</p></section>"
        : ""),
    button("Fertig", "close", "", "primary"),
  );
}
function sessionStatus() {
  if (!bridge) return null;
  try {
    let value = JSON.parse(bridge.sessionStatus());
    return value.running ? value : null;
  } catch (_ignored) {
    return null;
  }
}
function coop() {
  session = sessionStatus();
  let body =
    session && session.running
      ? '<div class="joinInfo"><div>Auf dem Handy im selben WLAN öffnen:</div><strong>' +
        H(session.url) +
        "</strong><div>PIN: <strong>" +
        H(session.pin) +
        '</strong></div><div id="roomCount">' +
        session.count +
        " Rolle(n) verbunden</div></div><p>Spieler wählen eine Rolle und stimmen ab. Der TV bleibt der gemeinsame " +
          "Film und bestätigt die Entscheidung. Lokale HTTP-Verbindung, nur im vertrauten WLAN verwenden.</p>"
      : "<p>Bis zu drei Rollen können per Browser im selben WLAN abstimmen. Keine zusätzliche Smartphone-App und " +
        "kein Konto erforderlich. Der Fire TV/Android-Host öffnet dazu vorübergehend einen lokalen Port. Die " +
        "Spieler benötigen die angezeigte Adresse und PIN.</p>";
  if (!bridge) body += "<p>Die Kopplung benötigt die installierte Android-App.</p>";
  openModal(
    "Gemeinsam spielen",
    body,
    (session && session.running
      ? button("Kopplung beenden", "stop-session", "", "danger")
      : button("Lokalen Raum öffnen", "start-session", "", "primary", !bridge)) +
      button("Zurück", "close", "", "ghost"),
  );
}
function lights() {
  openModal(
    "Smart Home · optional",
    "<p>Verknüpfe eine eigene Home-Assistant-Automation über einen LAN-Webhook. Die App sendet lediglich eine " +
      "Stimmung (calm, mystery, alert). Lege selbst fest, welche Lampen reagieren. Keine Sirenen, Schlösser " +
      "oder Sicherheitsgeräte anbinden. Die Webhook-Adresse wird nur für die laufende App-Sitzung " +
      "gehalten.</p><label for='hook'>Lokale Webhook-Adresse</label><input id='hook' type='url' " +
      "autocomplete='off' placeholder='http://192.168.1.2:8123/api/webhook/…' value=''>" +
      '<p class="mini" id="lightStatus">' +
      H((bridge && bridge.lightStatus && bridge.lightStatus()) || "Nur in der Android-App verfügbar") +
      "</p>",
    button("Verbinden & testen", "set-light", "", "primary", !bridge) +
      button("Deaktivieren", "stop-light", "", "ghost", !bridge) +
      button("Fertig", "close"),
  );
}
function sendLight(tone) {
  try {
    bridge && bridge.light && bridge.light(tone);
  } catch (_ignored) {}
}
function stationPublish() {
  const s = state.station;
  const event = s.event && S.EVENTS[s.event.id];
  const room = S.ROOMS[s.location];
  return {
    turn: 100000 + s.step,
    scene: event ? event.title : room.name,
    chapter: "Station Zero · Erkundung",
    speaker: "Stationsprotokoll",
    text: event ? event.text : room.text,
    energy: state.energy, air: state.air, trust: state.trust,
    clues: event ? event.hints : {
      captain: "Achte auf Luft, Hülle und Crew-Zustand.",
      tech: "Batterien und Werkzeuge sparen Notreserve. Der Maschinenraum bietet Ersatzenergie.",
      science: "Das Forschungsarchiv braucht eine Karte aus dem Labor.",
    },
    choices: event ? S.eventOptions(state).filter(o => o.enabled).map(o => ({ id:o.id,title:o.title,sub:o.sub })) : [],
    votes,
  };
}
function publish() {
  if (!(session && session.running) || !bridge) return;
  if (state && screen === "horror") {
    const a = state.horror.active, d = HH.DEFINITIONS[a.id];
    const p = JSON.stringify({
      turn: 200000 + state.horror.records.length, scene: d.title, chapter: "Horror-Einsatz",
      speaker: "Stationsprotokoll", text: a.result || d.text, energy: state.energy, air: state.air,
      trust: state.trust, clues: {
        captain: "Der Notfall wird am TV gesteuert. Achtet gemeinsam auf das Zeitlimit.",
        tech: d.instruction,
        science: "Verluste an Energie, Luft und Vertrauen beeinflussen das Ende."
      }, choices: [], votes: {}
    });
    if (p !== lastPublish) { bridge.publish(p); lastPublish = p; }
    return;
  }
  if (state && screen === "station") {
    const p = JSON.stringify(stationPublish());
    if (p !== lastPublish) { bridge.publish(p); lastPublish = p; }
    return;
  }
  if (!state || screen !== "mission") {
    let p = JSON.stringify({ turn: -1, waiting: true });
    if (p !== lastPublish) {
      bridge.publish(p);
      lastPublish = p;
    }
    return;
  }
  let sc = A.current(state),
    ready = state.line === sc.lines.length - 1 && !A.pending(state);
  let p = JSON.stringify({
    turn: state.turn,
    scene: sc.name,
    chapter: sc.ch,
    speaker: A.crew[sc.lines[state.line].speaker],
    text: sc.lines[state.line].text,
    energy: state.energy,
    air: state.air,
    trust: state.trust,
    clues: sc.clues,
    choices: ready ? sc.choices.map((o) => ({ id: o.id, title: o.title, sub: o.sub })) : [],
    votes,
  });
  if (p !== lastPublish) {
    bridge.publish(p);
    lastPublish = p;
  }
}
function poll() {
  if (!bridge || !(session && session.running)) return;
  try {
    let ss = sessionStatus();
    if (!(ss && ss.running)) {
      session = null;
      votes = {};
      if (modal.hidden) render();
      return;
    }
    let old = session.count;
    session = ss;
    let events = JSON.parse(bridge.takeVotes());
    let changed = old !== session.count;
    for (let v of events) {
      if (screen === "station" && state.station.event &&
          100000 + state.station.step === v.turn &&
          S.eventOptions(state).some(o => o.enabled && o.id === v.choice)) {
        votes[v.role] = v.choice;
        changed = true;
        continue;
      }
      if (
        screen === "mission" &&
        state.turn === v.turn &&
        state.line === A.current(state).lines.length - 1 &&
        !A.pending(state) &&
        A.current(state).choices.some((c) => c.id === v.choice)
      ) {
        votes[v.role] = v.choice;
        changed = true;
      }
    }
    if (changed && modal.hidden) render();
    else if (changed) publish();
    let roomCount = $("#roomCount");
    if (roomCount) roomCount.textContent = session.count + " Rolle(n) verbunden";
    let light = $("#lightStatus");
    if (light) light.textContent = bridge.lightStatus();
  } catch (_ignored) {}
}
function handle(a, id) {
  unlock();
  try {
    if (a === "episodes") {
      stopVoice(); stopAllAudio();
      if (bridge && bridge.stopSession) bridge.stopSession();
      sessionStorage.setItem("abyss.open",id);
      location.replace("episodes.html");
      return;
    }
    if (a === "horror-start") {
      openModal("Horror-Einsatz", HorrorUI.difficulty(saveData && !saveData.ended),
        button("Abbrechen", "close", "", "ghost"));
      return;
    }
    if (a === "horror-mode") {
      modal.hidden = true;
      newGame(id, true);
      return;
    }
    if (a === "horror-answer") { horrorAction(id); return; }
    if (a === "horror-next") { horrorProceed(); return; }
    if (a === "survival-start") {
      openModal("Survival-Mission", SurvivalUI.chooseDifficulty(saveData && !saveData.ended),
        button("Abbrechen", "close", "", "ghost"));
      return;
    }
    if (a === "survival-mode") {
      modal.hidden = true;
      newGame(id);
      return;
    }
    if (a === "archive") {
      openModal("Story-Archiv", SurvivalUI.archiveBody(archiveData), button("Zurück", "close", "", "primary"));
      return;
    }
    if (a === "station-enter") { stationEnter(); return; }
    if (a === "station-return") { stationReturn(); return; }
    if (["station-action","station-move","station-item","station-choice","station-puzzle"].includes(a)) {
      stationAction(a,id); return;
    }
    if (a === "crew") {
      openModal(
        "Besatzung",
        crewStrip() +
          "<p>Deine Entscheidungen verändern das Vertrauen jedes Crewmitglieds. Im vierten Kapitel kann die " +
            "Mannschaft selbst zusätzliche Hilfe anbieten oder verweigern.</p>",
        button("Zurück", "close", "", "primary"),
      );
      return;
    }
    if (a === "task") {
      let parts = id.split(":"),
        r = A.taskAction(state, parts[0], parts[1]);
      store();
      render(["item", "view", "move"].includes(parts[0]));
      if (r.done) {
        if (["escape", "hold", "emergency"].includes(state.scene)) speak();
        actionFx(r.success ? "success" : "breach");
      } else if (parts[0] === "scan") {
        playCue("signal");
      } else actionFx(parts[0] === "submit" ? "error" : "tick");
      if (!["item", "view", "move"].includes(parts[0]) || document.activeElement === document.body)
        focusFirst();
      return;
    }
    if (a === "epilogue-next") {
      stopVoice();
      state.endingPage = (Number(state.endingPage) || 0) + 1;
      store();
      render(false);
      actionFx("reveal");
      focusFirst();
      return;
    }
    if (a === "music-level") {
      let values = [0.48, 0.72, 1],
        i = values.indexOf(Number(settings.musicLevel));
      settings.musicLevel = values[(i + 1) % values.length];
      saveSettings();
      channelGain("music");
      settingsModal();
      return;
    }
    if (a === "preview-music") {
      if (!settings.music) {
        settings.music = true;
        saveSettings();
        settingsModal();
      }
      track("music", "score_crisis.mp3", true);
      toast("Musiktest · Spannungsmotiv");
      return;
    }
    if (a === "start") {
      if (saveData && !saveData.ended) {
        openModal(
          "Neue Mission beginnen?",
          "<p>Der bisherige Missionsstand wird ersetzt.</p>",
          button("Neue Mission", "restart", "", "primary") + button("Abbrechen", "close"),
        );
        return;
      }
      newGame();
    } else if (a === "restart") {
      modal.hidden = true;
      newGame();
    } else if (a === "resume") {
      state = A.validate(JSON.parse(JSON.stringify(saveData)));
      try { S.restore(state); } catch (_ignored) { delete state.station; }
      try { HH.restore(state); } catch (_ignored) { delete state.horror; }
      screen = state.ended ? "end" : state.horror && state.horror.active ? "horror" :
        state.station && state.station.active ? "station" : "mission";
      votes = {};
      reports = false;
      render(false);
      syncMusic();
      if (!state.ended) {
        sendLight(screen === "horror" ? "alert" : screen === "station" ? "mystery" : A.current(state).tone);
        if(screen === "mission") speak();
      }
      focusFirst();
    } else if (a === "next") nextLine();
    else if (a === "choose") choose(id);
    else if (a === "repeat") speak();
    else if (a === "reports") {
      reports = !reports;
      render();
    } else if (a === "save") {
      store();
      let notice = $(".save-status");
      if (notice) {
        notice.textContent = "Mission gespeichert";
        clearTimeout(toastTimer);
        toastTimer = setTimeout(() => {
          notice.textContent = "";
        }, 3200);
      }
    } else if (a === "menu") menu();
    else if (a === "settings") settingsModal();
    else if (a === "preview-sfx") playCue(id);
    else if (a === "toggle") {
      settings[id] = !settings[id];
      saveSettings();
      syncMusic();
      settingsModal();
    } else if (a === "coop") coop();
    else if (a === "start-session") {
      let msg = bridge.startSession();
      session = sessionStatus();
      lastPublish = "";
      if (!(session && session.running)) toast(msg || "Raum konnte nicht geöffnet werden");
      publish();
      coop();
    } else if (a === "stop-session") {
      bridge.stopSession();
      session = null;
      votes = {};
      lastPublish = "";
      coop();
    } else if (a === "lights") lights();
    else if (a === "set-light") {
      let result = bridge.setLight($("#hook").value.trim());
      $("#hook").value = "";
      $("#lightStatus").textContent = result;
      toast(result);
      if (result.startsWith("Aktiv")) sendLight("mystery");
    } else if (a === "stop-light") {
      bridge.setLight("");
      $("#lightStatus").textContent = "Deaktiviert";
      toast("Smart Home deaktiviert");
    } else if (a === "home") {
      store();
      stopVoice();
      screen = "home";
      modal.hidden = true;
      stopAllAudio();
      sendLight("calm");
      render(false);
      syncMusic();
      focusFirst();
    } else if (a === "close") closeModal();
  } catch (e) {
    toast(e.message || "Operation nicht möglich");
  }
}
document.addEventListener("click", (e) => {
  let b = e.target.closest("button[data-action]");
  if (b && !b.disabled) handle(b.dataset.action, b.dataset.id);
});
$("#menu").onclick = () => {
  unlock();
  menu();
};
$("#audio").onclick = () => {
  unlock();
  settingsModal();
};
window.ImmersionBack = () => {
  if (!modal.hidden) closeModal();
  else menu();
};
AbyssNav.init(window.ImmersionBack);
window.ImmersionPause = () => {
  audioPaused = true;
  motionSync();
  let feed = $(".camera-feed");
  if (feed) feed.pause();
  store();
  stopVoice();
  stopAllAudio();
};
window.ImmersionResume = () => {
  audioPaused = false;
  motionSync();
  let feed = $(".camera-feed");
  if (feed && settings.motion) {
    let p = feed.play();
    if (p && p.catch) p.catch(() => {});
  }
  if (bridge && bridge.audioSet) audioUnlocked = true;
  stopAllAudio();
  syncMusic();
  if (screen === "mission" && modal.hidden) speak();
  else if (screen === "end" && modal.hidden) render();
  AbyssNav.ensure();
};
document.addEventListener("visibilitychange", () => {
  motionSync();
  if (document.hidden) {
    store();
    stopVoice();
    stopAllAudio();
  } else {
    syncMusic();
    if (screen === "end" && modal.hidden) render();
  }
});
setInterval(atmosphere, 1500);
setInterval(horrorTick, 1000);
setInterval(() => {
  if (
    !settings.pressure ||
    audioPaused ||
    document.hidden ||
    screen !== "mission" ||
    !state ||
    !modal.hidden ||
    !A.pending(state)
  )
    return;
  let r = A.tickTask(state);
  if (!r) return;
  store();
  if (r.done) {
    render(false);
    if (["escape", "hold", "emergency"].includes(state.scene)) speak();
    actionFx("breach");
    focusFirst();
    return;
  }
  let clock = $("#taskClock");
  if (clock) {
    clock.textContent = r.remaining + " s";
    clock.classList.toggle("urgent", r.remaining <= 10);
  }
  if (r.remaining === 10 || r.remaining === 5) actionFx("pulse");
}, 1000);
setInterval(() => {
  poll();
  let el = $("#lightStatus");
  if (el && bridge) el.textContent = bridge.lightStatus();
}, 800);
document.addEventListener("pointerdown", unlock, { once: true });
let flexTest = document.createElement("div");
flexTest.style.cssText = "position:absolute;visibility:hidden;display:flex;flex-direction:column;row-gap:1px";
flexTest.appendChild(document.createElement("div"));
flexTest.appendChild(document.createElement("div"));
document.body.appendChild(flexTest);
document.body.classList.toggle("legacy-flex", flexTest.scrollHeight !== 1);
flexTest.remove();
saveSettings();
render();
focusFirst();
if (bridge && bridge.audioSet) {
  audioUnlocked = true;
  syncMusic();
}

