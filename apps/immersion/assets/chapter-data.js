/* The Lost Signal — original German story and choice data, independent of episode one. */
(function (root, factory) {
  if (typeof module === "object") module.exports = factory();
  else root.AbyssChapterData = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";
  const l = (speaker, text) => ({ speaker, text });
  const o = (id, title, detail, next, delta = {}, effects = {}) => ({ id, title, detail, next, delta, effects });
  const ROLES = { captain: "Kommandant", tech: "Technik", science: "Forschung" };
  const CREW = { captain: "Mara", tech: "Jonas", science: "Lia" };
  const ITEMS = { battery: ["Ersatzbatterie", "+18 Energie"], oxygen: ["Luftkartusche", "+20 Luft"],
    medkit: ["Med-Kit", "Versorgt ein verwundetes Crewmitglied"], key: ["Archivkarte", "Öffnet das geheime Archiv"] };
  const SCENES = {
    arrival: {
      title: "Ein Signal aus der Vergangenheit", image: "nereus", tone: "mystery",
      lines: [
        l("mara", "Hier Abyss Sieben. Wir haben einen Notruf empfangen. Die Kennung gehört zur NEREUS."),
        l("lia", "Diese Station ist seit siebzehn Jahren verschollen. Niemand dürfte dort antworten."),
        l("echo", "Signalquelle lokalisiert. Eine zweite Stimme überlagert den Notruf. Sie verwendet eure Kennung."),
      ],
      choices: [
        o("approach", "Leise annähern", "Spart Energie und hält den Kontaktpegel niedrig", "echoes", { energy: 2 }),
        o("broadcast", "Antwort senden", "Erkenntnisse, aber Aufmerksamkeit", "echoes", { evidence: 1, threat: 12 }),
      ],
    },
    echoes: {
      title: "Drei unterschiedliche Echos", image: "bridge", tone: "mystery", task: "sonar",
      lines: [
        l("jonas", "Die Messbilder widersprechen sich. Ich kann die Station nur mit drei unabhängigen Bestätigungen anfahren."),
        l("echo", "Rollenkanäle geöffnet. Jede Position muss ihren Teil der Messung bestätigen."),
      ],
      choices: [
        o("dock", "Andockversuch beginnen", "Nur die gemeinsamen Messungen geben eine sichere Richtung", "dock", { air: -3 }),
      ],
    },
    dock: {
      title: "Der verlassene Anleger", image: "nereus", tone: "alert", task: "dock", creature: "veil",
      lines: [
        l("lia", "Da ist etwas im Lichtkegel. Es bewegt sich wie ein Schleier, aber gegen die Strömung."),
        l("echo", "Schleierkontakt registriert. Licht und Schall beeinflussen sein Verhalten. Docking-Konsolen bereit."),
      ],
      choices: [
        o("dark", "Außenlicht aus", "Der Schleier verliert euch aus den Sinnen", "airlock", { threat: -12, air: -2 }),
        o("film", "Die Form filmen", "Mehr Beweise, mehr Kontakt", "airlock", { evidence: 2, threat: 14, energy: -3 }),
      ],
    },
    airlock: {
      title: "Der unmögliche Kalender", image: "corridor", tone: "mystery",
      lines: [
        l("mara", "Die Schleuse öffnet sich. Auf der Innenseite ist eine frische Handspur."),
        l("echo", "Stationszeit: morgen, 02:14 Uhr. Keine Verbindung zur Oberfläche. Lokale Erkundung verfügbar."),
      ],
      choices: [
        o("hub", "Zentralen Verteiler betreten", "Von dort aus sind mehrere Sektoren erreichbar", "hub", { air: -2 }),
      ],
    },
    hub: {
      title: "Verlassen oder bewohnt?", image: "archive", tone: "mystery",
      lines: [l("echo", "Sieben Sektoren sichtbar. Erkunde mindestens zwei, bevor du den Signalverteiler öffnest.")],
      choices: [],
    },
    lab: {
      title: "Labor 17", image: "lab", tone: "mystery", task: "terminal",
      lines: [
        l("echo", "Die Proben sind nicht tot. Ihr Wachstum folgt einer Nachricht, die noch nicht gesendet wurde."),
        l("lia", "Der Speicher enthält eine Zugangskarte. Ich kann die Akte sichern, aber der fremde Impuls wird stärker."),
      ],
      choices: [
        o("copy", "Probenakte kopieren", "Archivkarte, zwei Erkenntnisse, Kontakt steigt", "hub", { evidence: 2, threat: 9 }, { item: "key" }),
        o("card", "Nur Zugangskarte aufnehmen", "Leise, keine zusätzlichen Daten", "hub", { threat: -3 }, { item: "key" }),
      ],
    },
    reactor: {
      title: "Das schlagende Herz", image: "reactor", tone: "alert", task: "power",
      lines: [
        l("echo", "Der Reaktor reagiert auf die Schritte im Korridor. Die Messwerte ändern sich im Takt eures Herzschlags."),
        l("echo", "Ersatzenergie verfügbar. Verteile die fiktiven Reservemodule gemeinsam, bevor das System wieder abschaltet."),
      ],
      choices: [
        o("repair", "Ersatzkreise stabilisieren", "Energie und Batterie sichern", "hub", { energy: 14, threat: 5 }, { item: "battery", flag: "reactor" }),
        o("stop", "Reaktor abschalten", "Kontakt sinkt, Energie bleibt knapp", "hub", { threat: -18 }, { item: "battery" }),
      ],
    },
    medical: {
      title: "Krankenstation ohne Patienten", image: "medbay", tone: "mystery",
      lines: [
        l("echo", "Jedes Bett ist belegt gewesen. Auf den Monitoren erscheinen drei Namen gleichzeitig: eure Namen."),
        l("echo", "Eine Notfallkiste ist noch intakt. Ein schwaches Signal kommt aus dem Nebenraum."),
      ],
      choices: [
        o("search", "Nebenraum öffnen", "Erster Überlebender und Med-Kit; Luftverbrauch", "hub", { survivors: 1, air: -5 }, { item: "medkit" }),
        o("supplies", "Nur Notfallkiste bergen", "Weniger Risiko, kein Überlebender", "hub", {}, { item: "medkit" }),
      ],
    },
    habitat: {
      title: "Ein Foto aus der Zukunft", image: "archive", tone: "mystery",
      lines: [
        l("echo", "Das Mannschaftsfoto enthält Gesichter, die erst Jahre nach dem Verschwinden geboren wurden."),
        l("echo", "Eine verriegelte Kabine antwortet auf Klopfen. Dahinter ist jemand am Leben."),
      ],
      choices: [
        o("rescue", "Kabine öffnen", "Zwei Überlebende, Luftverbrauch", "hub", { survivors: 2, air: -8, trust: 2 }, { item: "oxygen" }),
        o("log", "Das Foto sichern", "Beweis statt Rettung, Luftreserve finden", "hub", { evidence: 2 }, { item: "oxygen" }),
      ],
    },
    drones: {
      title: "Drohne 04", image: "dock", tone: "mystery", task: "drone",
      lines: [
        l("echo", "Eine intakte Inspektionsdrohne findet einen schmalen Tunnel. Drei Konsolen steuern ihre virtuelle Route."),
        l("echo", "Ein Schatten folgt der Drohne. Die Kameras verlieren jeweils nur einen Teil des Bildes."),
      ],
      choices: [
        o("scan", "Drohne weiter untersuchen lassen", "Erkenntnisse, Kontakt und Energieverbrauch", "hub", { evidence: 3, threat: 10, energy: -5 }),
        o("recall", "Drohne zurückholen", "Kontakt verringern", "hub", { threat: -12, trust: 1 }),
      ],
    },
    archive: {
      title: "Das Geheimarchiv", image: "archive", tone: "alert", task: "camera",
      lines: [
        l("echo", "Das Archiv ist älter als die Station. Die Kamera zeigt einen Menschen, der genau wie ihr aussieht."),
        l("echo", "Ein Datensatz wird immer wieder überschrieben. Trennt das falsche Bild von den echten Aufnahmen."),
      ],
      choices: [
        o("save", "Den Datensatz sichern", "Drei Erkenntnisse und Beweis der Zeitschleife", "hub", { evidence: 3 }, { flag: "proof" }),
        o("erase", "Das Archiv isolieren", "Verringert den Kontakt, Daten bleiben zurück", "hub", { threat: -20 }, { flag: "isolated" }),
      ],
    },
    gallery: {
      title: "Der Wächter", image: "organism", tone: "alert", creature: "creature",
      lines: [
        l("echo", "Eine zweite Lebensform erscheint im Gang. Anders als der Schleier reagiert der Wächter auf schnelle Bewegungen."),
        l("echo", "Die Anzeige zeichnet den Namen eines Crewmitglieds nach. Das Wesen wartet."),
      ],
      choices: [
        o("quiet", "Still stehen und abwarten", "Weniger Kontakt, kostet Luft", "hub", { air: -6, threat: -20 }),
        o("observe", "Den Wächter untersuchen", "Mehr Erkenntnisse; ein Crewmitglied kann verletzt werden", "hub",
          { evidence: 3, threat: 16 }, { injury: 1 }),
        o("rush", "Durch den Gang rennen", "Schnell, aber gefährlich", "hub", { energy: -4, threat: 12 }, { injury: 1 }),
      ],
    },
    relay: {
      title: "Die falsche Funkstelle", image: "bridge", tone: "alert", task: "radio",
      lines: [
        l("control", "Abyss Sieben, bitte bestätigen. NEREUS meldet die Ankunft Ihrer Rettungsmannschaft."),
        l("echo", "Warnung: Diese Nachricht trägt eine Kennung von morgen. Drei unabhängige Filter müssen den Kanal trennen."),
      ],
      choices: [
        o("filter", "Nur bestätigtes Signal zulassen", "Kontakt senken", "mimic", { threat: -8 }),
        o("listen", "Falschen Kanal weiter abhören", "Zwei Erkenntnisse, steigender Kontakt", "mimic", { evidence: 2, threat: 10 }),
      ],
    },
    mimic: {
      title: "Deine eigene Stimme", image: "corridor", tone: "alert", creature: "veil",
      lines: [
        l("echo", "Die Aufnahme sagt exakt voraus, was ihr als Nächstes tut. Dann bittet eine bekannte Stimme darum, die Tür zu öffnen."),
        l("control", "Wenn ihr mich hören könnt: Vertraut nicht dem zweiten Notruf. Wir sind hier seit morgen."),
      ],
      choices: [
        o("lock", "Tür geschlossen halten", "Schützt die Crew und senkt den Kontakt", "chamber", { threat: -12, trust: 1 }),
        o("open", "Der Stimme folgen", "Neue Beweise, erhöhtes Verletzungsrisiko", "chamber", { evidence: 2, threat: 18 }, { injury: 1 }),
      ],
    },
    chamber: {
      title: "Die Kammer der Wiederholung", image: "organism", tone: "alert", task: "seal", creature: "creature",
      lines: [
        l("echo", "Der Wächter umkreist eine leuchtende Kammer. Der Schleier hält sich in der Nähe des Signals auf."),
        l("echo", "Die Kammer besitzt drei getrennte Schlüssel. Jede Rolle kennt nur einen Teil der virtuellen Sperre."),
      ],
      choices: [
        o("stabilize", "Kammer isolieren", "Sperrmöglichkeit fürs Finale freigeben", "survivors", { energy: -4, threat: -12 }, { flag: "seal" }),
        o("record", "Signal vollständig aufzeichnen", "Daten gewinnen, Kontakt steigt", "survivors", { evidence: 3, threat: 12 }),
      ],
    },
    survivors: {
      title: "Es gibt noch Leben", image: "medbay", tone: "alert",
      lines: [
        l("echo", "In der letzten Kabine sitzen zwei Überlebende. Sie erinnern sich an jede Version eurer Ankunft."),
        l("echo", "Das Rettungsfahrzeug hat begrenzte Reserven. Zwei weitere Personen kosten Luft und Zeit."),
      ],
      choices: [
        o("bring", "Beide Menschen mitnehmen", "Zwei zusätzliche Überlebende, Luftverbrauch", "collapse", { survivors: 2, air: -10, trust: 3 }),
        o("reserve", "Vorräte sichern und Hilfe markieren", "Energie schützen, die Menschen bleiben zurück", "collapse", { energy: 6, trust: -2 }),
      ],
    },
    collapse: {
      title: "Die Station erwacht", image: "nereus", tone: "alert", task: "escape", creature: "creature",
      lines: [
        l("echo", "Die ganze Station vibriert. Auf der Außenkamera erscheinen der Wächter und eine Wolke aus Schleiern."),
        l("echo", "Drei getrennte Notfallberechnungen erforderlich. Reserven sinken; das Signal folgt euch bis zum Dock."),
      ],
      choices: [
        o("slow", "Gemeinsam zurückziehen", "Luft kostet, Vertrauen wächst", "final", { air: -5, trust: 2 }),
        o("fast", "Schnellen Rückzug erzwingen", "Energie sparen, Gefahr für die Crew", "final", { energy: 3, threat: 8 }, { injury: 1 }),
      ],
    },
    final: {
      title: "Der letzte Funkspruch", image: "dock", tone: "alert", creature: "veil",
      lines: [
        l("echo", "Ein letzter Weg führt nach oben. Einer in die Kammer. Ein dritter lässt den Notruf wirklich die Oberfläche erreichen."),
        l("control", "Abyss Sieben, die Entscheidung liegt bei euch. Dieses Mal gibt es vielleicht kein Morgen."),
      ],
      choices: [
        o("escape", "Sofort zur Oberfläche", "Priorität: Überleben", "END", { energy: -4 }, { ending: "escape" }),
        o("rescue", "Überlebende zuerst evakuieren", "Mindestens zwei gerettete Menschen und genug Luft", "END", { air: -5 }, { ending: "rescue", require: "rescue" }),
        o("truth", "Die Wahrheit übertragen", "Mindestens sechs Erkenntnisse", "END", { energy: -6 }, { ending: "truth", require: "truth" }),
        o("seal", "Die Kammer versiegeln", "Isolation vorbereitet und Reserven ausreichend", "END", { energy: -5 }, { ending: "seal", require: "seal" }),
        o("follow", "Dem Signal folgen", "Das Echo in der Tiefe beantworten", "END", { air: -3 }, { ending: "loop" }),
      ],
    },
  };
  const ROOMS = {
    lab: "Labor", reactor: "Maschinenraum", medical: "Krankenstation", habitat: "Wohnmodule",
    drones: "Drohnenhangar", archive: "Geheimarchiv", gallery: "Beobachtungsgalerie",
  };
  const ENDINGS = {
    escape: { title: "Der Rückweg", img: "surface", text: "Das Fahrzeug durchbricht die Oberfläche. Die NEREUS bleibt in der Tiefe. Ein Funkimpuls fehlt." },
    rescue: { title: "Die Vergessenen", img: "dock", text: "Die geretteten Menschen sehen zum ersten Mal seit siebzehn Jahren Tageslicht. Ihre Uhren zeigen morgen." },
    truth: { title: "Das Signal der Wahrheit", img: "bridge", text: "Die Forschungsdaten erreichen die Oberfläche. Der Notruf wird zum ersten Mal von jemand anderem gehört." },
    seal: { title: "Stille in der Tiefe", img: "nereus", text: "Der letzte Impuls stirbt in der Kammer. Die NEREUS verschwindet erneut. Diesmal bleibt der Ozean still." },
    loop: { title: "Morgen, 02:14 Uhr", img: "organism", text: "Der fremde Kanal öffnet sich. Auf dem Monitor erscheint die eigene Kennung. Ihr seid die Quelle des Notrufs." },
    lost: { title: "Kein Morgen", img: "nereus", text: "Der Funkkanal verstummt. Kein Fahrzeug erreicht die Oberfläche. Die Station sendet weiter." },
  };
  const TASKS = {
    sonar: { title: "Dreifach-Ortung", types: ["route", "power", "sonar"], reward: { evidence: 1 } },
    dock: { title: "Virtuelle Dock-Freigabe", types: ["camera", "power", "terminal"], reward: { energy: 4 } },
    terminal: { title: "Datenschloss", types: ["camera", "terminal", "sonar"], reward: { evidence: 1 } },
    power: { title: "Notreserve verteilen", types: ["route", "power", "terminal"], reward: { energy: 5 } },
    drone: { title: "Drohnen-Tunnel", types: ["route", "camera", "sonar"], reward: { evidence: 1 } },
    camera: { title: "Zeitstempel überprüfen", types: ["camera", "terminal", "sonar"], reward: { evidence: 1 } },
    radio: { title: "Fremdsignal trennen", types: ["sonar", "terminal", "camera"], reward: { threat: -7 } },
    seal: { title: "Drei Schlüssel", types: ["terminal", "power", "route"], reward: { trust: 2 } },
    escape: { title: "Letzte Route", types: ["route", "power", "sonar"], reward: { air: 5 } },
  };
  return { SCENES, ROOMS, ROLES, CREW, ITEMS, ENDINGS, TASKS };
});
