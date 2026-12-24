/* Fictional original episode. No real-world operational guidance. */
(function (root, factory) {
  if (typeof module === "object") module.exports = factory(require("./tasks"));
  else root.Abyss = factory(root.AbyssTasks);
})(typeof globalThis !== "undefined" ? globalThis : this, function (makeTasks) {
  "use strict";
  const VERSION = 1,
    KEY = "midnox.immersion.abyss.v1",
    roles = { captain: "Kommandant", tech: "Technik", science: "Forschung" },
    crew = {
      mara: "Mara Voss",
      jonas: "Jonas Kern",
      lia: "Dr. Lia Brandt",
      echo: "ECHO · Bord-KI",
      control: "Oberfläche",
    };
  const s = (speaker, text) => ({ speaker, text });
  const opt = (id, title, sub, next, delta = {}, flags = {}) => ({ id, title, sub, next, delta, flags });
  const scenes = {
    intro: {
      ch: "Prolog",
      name: "Unter der letzten Sonne",
      img: "station",
      tone: "calm",
      music: "depth",
      lines: [
        s(
          "control",
          "Abyss Sieben, hier Oberflächenstation. Ihr seid auf viertausendachthundert Metern. Verbindung stabil. Gute Schicht.",
        ),
        s("mara", "Sechs Stunden bis zur Ablösung. Jonas, Status? Lia, wie sieht es mit der Probe aus?"),
        s("jonas", "Energie und Lebenserhaltung stabil. Ich habe noch einen Kaffee offen."),
        s("lia", "Wir haben etwas gefunden. Etwas, das auf unsere Messsignale antwortet."),
      ],
      clues: {
        captain: "Alle drei Besatzungsmitglieder sind an Bord.",
        tech: "Die Station läuft noch mit voller Energie.",
        science: "Die Probe hat auf ein Signal reagiert – ein ungewöhnlicher Befund.",
      },
      choices: [
        opt("listen", "Forschung anhören", "Zuerst verstehen, was Lia entdeckt hat.", "signal", {
          knowledge: 1,
        }),
        opt("check", "Stationssysteme prüfen", "Die Sicherheit der Besatzung priorisieren.", "signal", {
          trust: 1,
        }),
      ],
    },
    signal: {
      ch: "Kapitel 1",
      name: "Das zweite Echo",
      img: "bridge",
      tone: "mystery",
      lines: [
        s("echo", "Akustischer Impuls erkannt. Quelle außerhalb der Station."),
        s(
          "lia",
          "Das ist nicht unser Sonar. Hört euch den Rhythmus an. Er wiederholt genau unsere letzte Sequenz.",
        ),
        s("jonas", "Oder unsere Geräte spinnen. Ich sehe einen ungewöhnlichen Leistungsabfall."),
        s("mara", "Entscheidung: Senden wir noch einmal oder bleiben wir still?"),
      ],
      clues: {
        captain: "Ein weiteres Signal könnte Aufmerksamkeit erregen.",
        tech: "Ein Sendepuls kostet Energie.",
        science: "Die Wiederholung ist zu präzise für bloßes Rauschen.",
      },
      choices: [
        opt(
          "reply",
          "Ein Signal zurücksenden",
          "Kontaktversuch. Kostet Energie.",
          "blackout",
          { energy: -12, knowledge: 2 },
          { contact: true },
        ),
        opt(
          "silent",
          "Passiv beobachten",
          "Kein weiteres Signal. Sensoren bleiben aktiv.",
          "blackout",
          { knowledge: 1, trust: 1 },
          { contact: false },
        ),
      ],
    },
    blackout: {
      ch: "Kapitel 1",
      name: "Stille",
      img: "reactor",
      tone: "alert",
      music: "pressure",
      lines: [
        s("echo", "Verbindung zur Oberfläche unterbrochen. Sekundärsysteme aktiv."),
        s("jonas", "Der Hauptkreis ist ausgefallen. Wir haben noch Reserven, aber nicht für alles."),
        s("mara", "Die Schleuse zum unteren Laborkorridor ist blockiert."),
        s(
          "lia",
          "Meine Probe verändert sich. Wir müssen die Daten sichern, bevor jemand das Labor abschaltet.",
        ),
      ],
      clues: {
        captain: "Energie und Mannschaft sind wichtiger als Forschung, wenn die Situation kippt.",
        tech: "Reservegenerator kann Energie liefern, aber der Neustart kostet Zeit.",
        science: "Die Forschungsdaten sind noch nicht gesichert.",
      },
      choices: [
        opt(
          "power",
          "Jonas zum Generator",
          "Energieversorgung hat Vorrang.",
          "generator",
          { energy: 19, air: -7, trust: 1 },
          { generator: true },
        ),
        opt(
          "lab",
          "Lia im Labor unterstützen",
          "Die Daten sichern, bevor sie verloren gehen.",
          "labor",
          { energy: -9, knowledge: 2, trust: 1 },
          { generator: false },
        ),
        opt(
          "seal",
          "Untere Station isolieren",
          "Energie sparen, Forschung aufgeben.",
          "isolate",
          { energy: 12, trust: -1 },
          { isolated: true },
        ),
      ],
    },
    generator: {
      ch: "Kapitel 2",
      name: "Das Herz der Station",
      img: "reactor",
      tone: "alert",
      lines: [
        s(
          "jonas",
          "Wir sind im Generatorraum. Der Reservekreis läuft. Moment – das Signal kommt durch die Außenwand.",
        ),
        s("echo", "Anomalie im Schallkanal. Wiederholung alle neun Sekunden."),
        s("mara", "Jonas, nicht länger dort bleiben als nötig. Komm zurück."),
      ],
      clues: {
        captain: "Der Techniker kann die Station jetzt stabilisieren.",
        tech: "Ein zusätzlicher Test würde Erkenntnisse bringen, aber Ressourcen kosten.",
        science: "Die Frequenz stimmt mit der Probe überein.",
      },
      choices: [
        opt("return", "Jonas zurückrufen", "Keine weitere Zeit im Generatorraum verlieren.", "corridor", {
          trust: 1,
          air: 3,
        }),
        opt(
          "measure",
          "Signal messen lassen",
          "Mehr über die Quelle erfahren.",
          "corridor",
          { energy: -6, air: -7, knowledge: 2 },
          { signalMeasured: true },
        ),
      ],
    },
    labor: {
      ch: "Kapitel 2",
      name: "Licht im Glas",
      img: "lab",
      tone: "mystery",
      lines: [
        s("lia", "Schaut. Es bildet dieselben Muster wie das Signal draußen."),
        s("jonas", "Die Probe war vor einer Stunde noch reglos. Jetzt zieht sie Energie aus dem Messgerät."),
        s("mara", "Wir nehmen nur mit, was wir gefahrlos sichern können."),
      ],
      clues: {
        captain: "Ein Datenpaket ist ungefährlicher als eine lebende unbekannte Probe.",
        tech: "Die Laborgeräte zehren an der Reserve.",
        science: "Die Probe zeigt eine komplexe Reaktion auf Töne.",
      },
      choices: [
        opt(
          "data",
          "Messdaten sichern",
          "Daten kopieren und Probe zurücklassen.",
          "corridor",
          { knowledge: 2, energy: -5 },
          { backup: true },
        ),
        opt(
          "contain",
          "Probe eingeschlossen lassen",
          "Labor abriegeln, so wenig Eingriff wie möglich.",
          "corridor",
          { energy: 5, trust: 1 },
          { contained: true },
        ),
      ],
    },
    isolate: {
      ch: "Kapitel 2",
      name: "Hinter der letzten Tür",
      img: "corridor",
      tone: "alert",
      lines: [
        s("echo", "Unterer Stationsbereich isoliert. Verbrauch sinkt."),
        s("lia", "Die Probe und meine Arbeit sind hinter dieser Tür. Ich hoffe, du weißt, was du tust."),
        s("mara", "Wir müssen da oben lebend raus. Danach erklären wir alles."),
      ],
      clues: {
        captain: "Die Isolation verbessert die Reserve, belastet aber die Stimmung.",
        tech: "Der Energieverbrauch ist niedriger.",
        science: "Eine spätere Fernmessung wäre noch möglich.",
      },
      choices: [
        opt("promise", "Eine spätere Rückkehr versprechen", "Das Team wieder zusammenbringen.", "corridor", {
          trust: 2,
        }),
        opt("scan", "Fernmessung veranlassen", "Beobachten, ohne den Bereich zu öffnen.", "corridor", {
          knowledge: 1,
          energy: -4,
        }),
      ],
    },
    corridor: {
      ch: "Kapitel 2",
      name: "Das Geräusch hinter der Wand",
      img: "corridor",
      tone: "alert",
      lines: [
        s("jonas", "Mara, hörst du das? Es klingt, als würde jemand von draußen anklopfen."),
        s("echo", "Drucksensoren melden eine kurzzeitige Abweichung. Keine bestätigte Beschädigung."),
        s("lia", "Es antwortet auf unsere Bewegung. Vielleicht will es gar nicht herein."),
        s("mara", "Wir müssen die Besatzung sammeln. Wie gehen wir vor?"),
      ],
      clues: {
        captain: "Ein vorsichtiger Rückzug ist möglich.",
        tech: "Der alternative Weg kostet zusätzliche Luftreserve.",
        science: "Das Geräusch scheint mit dem Muster zu korrelieren.",
      },
      choices: [
        opt("regroup", "Gemeinsam zum Leitstand", "Alle bleiben zusammen.", "window", { trust: 2, air: -3 }),
        opt("route", "Sicheren Umweg nehmen", "Zeit gegen mehr Abstand tauschen.", "window", {
          air: -10,
          energy: 5,
        }),
        opt("observe", "Kurz beobachten", "Muster aufzeichnen, dann zurück.", "window", {
          knowledge: 2,
          air: -7,
        }),
      ],
    },
    window: {
      ch: "Kapitel 3",
      name: "Es ist nicht allein",
      img: "organism",
      tone: "mystery",
      music: "depth",
      lines: [
        s("lia", "Da draußen. Nicht hinsehen wie auf ein Monster – schaut auf das Licht."),
        s("mara", "Es sind mehrere Formen. Sie bleiben auf Abstand."),
        s(
          "jonas",
          "Die Schleusenkamera zeigt, dass sie um unsere Geräte herum schwimmen. Kein Angriff bestätigt.",
        ),
        s("echo", "Signalverhalten entspricht möglicherweise einer Annäherung."),
      ],
      clues: {
        captain: "Das Team hat keine bestätigte Information über eine Gefahr.",
        tech: "Aktive Beleuchtung kostet Energie.",
        science: "Das Muster könnte eine Art Kommunikation sein.",
      },
      choices: [
        opt(
          "dim",
          "Außenlichter reduzieren",
          "Beobachten, ob die Organismen Abstand halten.",
          "message",
          { energy: 9, knowledge: 1 },
          { gentle: true },
        ),
        opt(
          "signal",
          "Mit einem leisen Muster antworten",
          "Vorsichtiger Kommunikationsversuch.",
          "message",
          { energy: -8, knowledge: 3 },
          { gentle: true, contact: true },
        ),
        opt(
          "withdraw",
          "Sensoren einziehen",
          "Keine weitere Interaktion mit dem Fund.",
          "message",
          { trust: 1, energy: 3 },
          { gentle: false },
        ),
      ],
    },
    message: {
      ch: "Kapitel 3",
      name: "Eine Stimme zwischen den Signalen",
      img: "bridge",
      tone: "mystery",
      lines: [
        s("echo", "Funkfragment erkannt. Empfängerkennung unbekannt."),
        s("control", "Abyss Sieben … können Sie … hören? Unsere Messstation empfängt … starke Störung …"),
        s("mara", "Die Oberfläche lebt. Wir müssen entscheiden, was wir übermitteln."),
        s(
          "lia",
          "Bitte sendet das Muster mit. Das ist vielleicht unsere einzige Gelegenheit, die Entdeckung zu dokumentieren.",
        ),
      ],
      clues: {
        captain: "Eine kurze Notmeldung ist schneller als ein umfangreiches Paket.",
        tech: "Ein langes Datenpaket kostet mehr Reserve.",
        science: "Eine Übertragung könnte die Daten auch bei einem späteren Stationsverlust bewahren.",
      },
      choices: [
        opt(
          "distress",
          "Nur Statusmeldung senden",
          "Position und Besatzungsstatus übermitteln.",
          "choice",
          { energy: -3, trust: 1 },
          { distress: true },
        ),
        opt(
          "packet",
          "Status und Forschungsdaten senden",
          "Wissenschaftliche Entdeckung sichern.",
          "choice",
          { energy: -10, knowledge: 2 },
          { distress: true, transmitted: true },
        ),
        opt(
          "savepower",
          "Energie für Rückkehr sparen",
          "Verbindung nicht weiter belasten.",
          "choice",
          { energy: 8 },
          { distress: false },
        ),
      ],
    },
    choice: {
      ch: "Kapitel 4",
      name: "Die Stunde der Entscheidung",
      img: "dock",
      tone: "alert",
      music: "pressure",
      lines: [
        s("jonas", "Das Rettungsfahrzeug ist bereit. Wir können ablegen."),
        s("lia", "Wenn wir jetzt gehen, ist unklar, ob wir je zurückkommen können."),
        s("mara", "Wir haben eine Verantwortung für die Besatzung. Und für alles, was da unten lebt."),
        s("echo", "Entscheidung erforderlich. Alle Ressourcen sind im Statusfeld sichtbar."),
      ],
      clues: {
        captain:
          "Für „Zurück ans Licht“: Reserven sichern, statt einen Notruf zu senden; direkt zur Oberfläche aufbrechen und das Aufstiegsmanöver lösen.",
        tech: "Ein längerer Aufenthalt verbraucht Energie und Luftreserve.",
        science: "Ein letzter passiver Scan könnte die Entdeckung dokumentieren.",
      },
      choices: [
        opt(
          "evac",
          "Sofort zur Oberfläche",
          "Besatzung und gesicherte Daten mitnehmen.",
          "escape",
          { trust: 1, energy: -6 },
          { evac: true },
        ),
        opt(
          "lastscan",
          "Letzten passiven Scan durchführen",
          "Kurz bleiben, Daten vervollständigen.",
          "scan",
          { air: -12, energy: -10, knowledge: 2 },
          { lastScan: true },
        ),
        opt(
          "remain",
          "Station stabilisieren",
          "Nur bei ausreichenden Reserven bleiben.",
          "stay",
          { air: -12, energy: -12, trust: -1 },
          { stay: true },
        ),
      ],
    },
    scan: {
      ch: "Kapitel 4",
      name: "Das Archiv des Meeres",
      img: "organism",
      tone: "mystery",
      lines: [
        s("lia", "Das ist wunderschön. Sie reagieren aufeinander. Nicht nur auf uns."),
        s("echo", "Messdaten vollständig. Die Umgebung verändert sich. Rückkehr empfohlen."),
        s("jonas", "Dann lass uns gehen. Wir haben genug gelernt."),
      ],
      clues: {
        captain: "Die Mission kann jetzt abgeschlossen werden.",
        tech: "Der Scanner wurde abgeschaltet.",
        science: "Die Aufzeichnung ist ein wertvoller Befund.",
      },
      choices: [
        opt(
          "record",
          "Daten archivieren und ablegen",
          "Abreise mit gesicherter Forschung.",
          "escape",
          { knowledge: 1, energy: -3 },
          { backup: true },
        ),
        opt(
          "leave",
          "Alles Weitere in Ruhe lassen",
          "Keine weiteren Eingriffe.",
          "escape",
          { trust: 2 },
          { gentle: true },
        ),
      ],
    },
    stay: {
      ch: "Kapitel 4",
      name: "Die letzte Reserve",
      img: "reactor",
      tone: "alert",
      lines: [
        s("jonas", "Ich habe den Verbrauch reduziert. Aber auf Dauer ist die Reserve nicht ausreichend."),
        s("mara", "Niemand wird zurückgelassen. Wenn wir nicht mehr genug haben, fahren wir."),
        s("echo", "Berechne verbleibenden Missionsstatus. Keine dauerhafte Stabilisierung garantiert."),
      ],
      clues: {
        captain: "Die Entscheidung wird auf Basis der Ressourcen und Besatzung bewertet.",
        tech: "Ein erfolgreicher Generatorstart verbessert den möglichen Ausgang.",
        science: "Ein Aufenthalt erlaubt weitere Forschungen, bringt aber Risiko.",
      },
      choices: [
        opt(
          "hold",
          "Stabilisierung bestätigen",
          "Nur mit ausreichenden Reserven vertretbar.",
          "hold",
          { trust: 1 },
          { hold: true },
        ),
        opt(
          "evac",
          "Plan abbrechen und ablegen",
          "Die Mannschaft zurückbringen.",
          "escape",
          { trust: 1, energy: -4 },
          { evac: true },
        ),
      ],
    },
    hold: {
      ch: "Finale",
      name: "Der lange Morgen",
      img: "bridge",
      tone: "calm",
      lines: [
        s("echo", "Übertragung an die Oberfläche erneut möglich."),
        s("control", "Abyss Sieben, Signal empfangen. Unterstützung ist unterwegs."),
        s("mara", "Wir warten gemeinsam. Keine weiteren Experimente."),
      ],
      clues: {
        captain: "Mission abgeschlossen.",
        tech: "Status wird ausgewertet.",
        science: "Forschungsstand wird ausgewertet.",
      },
      choices: [opt("end", "Missionsbericht öffnen", "Entscheidungen und Ausgang ansehen.", "END")],
    },
    escape: {
      ch: "Finale",
      name: "Aufstieg",
      img: "surface",
      tone: "calm",
      music: "depth",
      lines: [
        s("jonas", "Das Dock ist hinter uns. Wir steigen."),
        s("lia", "Sie sind noch da unten. Ich hoffe, wir behandeln diesen Ort mit Respekt."),
        s("mara", "Abyss Sieben an Oberfläche. Wir kehren zurück. Wir haben eine Geschichte zu erzählen."),
      ],
      clues: {
        captain: "Besatzung und Reserven werden im Bericht bewertet.",
        tech: "Der Aufstieg ist Teil der fiktiven Geschichte.",
        science: "Gesicherte Erkenntnisse beeinflussen das Ende.",
      },
      choices: [opt("end", "Missionsbericht öffnen", "Dein Ende und deine Entscheidungen ansehen.", "END")],
    },
    emergency: {
      ch: "Finale",
      name: "Rettung auf Reserve",
      img: "dock",
      tone: "alert",
      lines: [
        s("echo", "Missionsreserve unter Grenzwert. Experiment abgebrochen."),
        s("mara", "Alle ins Rettungsfahrzeug. Wir nehmen keine weiteren Risiken auf uns."),
        s("jonas", "Die Station bleibt zurück. Jetzt zählt nur die Mannschaft."),
      ],
      choices: [opt("end", "Missionsbericht öffnen", "Ergebnis ansehen.", "END")],
      clues: {},
    },
  };

  // 0.4.0: the original recorded dialogue stays intact; new scenes are separate.
  Object.assign(scenes, {
    hydrophone: {
      ch: "Kapitel 2",
      name: "Das Echo bewegt sich",
      img: "bridge",
      tone: "mystery",
      lines: [
        s(
          "jonas",
          "Der Generator war nicht das Problem. Auf dem Sonar ist etwas, das sich zwischen den Messungen bewegt.",
        ),
        s(
          "lia",
          "Zwei Messungen. Wenn sich ein Echo wiederholt, ist es vermutlich kein zufälliges Störsignal.",
        ),
        s("mara", "Ich brauche eine Richtung. Nimm das Sonar selbst in die Hand."),
      ],
      clues: {
        captain: "Vergleiche die beiden Sonarmessungen.",
        tech: "Jede Messung kostet eine Energieeinheit.",
        science: "Nur ein Sektor taucht auf beiden Messungen auf.",
      },
      choices: [
        opt(
          "track",
          "Kontakt weiter verfolgen",
          "Mehr Erkenntnisse, aber ein höherer Verbrauch.",
          "corridor",
          { knowledge: 2, energy: -5 },
        ),
        opt("mute", "Sonar abschalten", "Das Team bleibt unauffällig.", "corridor", { energy: 3, trust: 1 }),
      ],
    },
    surveillance: {
      ch: "Kapitel 2",
      name: "Drei Augen im Dunkeln",
      img: "bridge",
      tone: "mystery",
      lines: [
        s("echo", "Drei interne Kameras online. Eine davon liefert widersprüchliche Zeitstempel."),
        s(
          "jonas",
          "Die Stationsuhr zeigt zwei Uhr vierzehn. Eine Aufnahme kann nicht aus der Zukunft stammen.",
        ),
        s(
          "mara",
          "Prüfe alle drei Bilder. Trenne nur den gestörten Kanal, sonst verlieren wir unsere Sicht.",
        ),
      ],
      clues: {
        captain: "Isoliere nur die Kamera mit dem unmöglichen Zeitstempel.",
        tech: "Kamera A, B und C befinden sich in verschiedenen Sektionen.",
        science: "Der Widerspruch könnte mit dem Signal zusammenhängen.",
      },
      choices: [
        opt(
          "record",
          "Aufnahmen sichern",
          "Beweis für die Zeitstempel-Anomalie.",
          "window",
          { knowledge: 1, energy: -3 },
          { footage: true },
        ),
        opt("purge", "Gestörte Daten verwerfen", "Zuerst die Mannschaft schützen.", "window", {
          trust: 1,
          energy: 3,
        }),
      ],
    },
    pressure: {
      ch: "Kapitel 3",
      name: "Wasser im Korridor",
      img: "corridor",
      tone: "alert",
      lines: [
        s("echo", "Warnung. Interne Druckabweichung im unbesetzten Versorgungsgang."),
        s(
          "jonas",
          "Wasser hinter der Wartungsscheibe. Ich kann die Sektion vom Leitstand aus schließen, aber Lia hat dort noch einen Datenspeicher.",
        ),
        s(
          "lia",
          "Vergiss den Speicher. Mach die Tür zu. Ich will nicht, dass irgendjemand deswegen verletzt wird.",
        ),
      ],
      clues: {
        captain: "Der Korridor ist unbesetzt.",
        tech: "Die Abriegelung schützt Reserven.",
        science: "Ein Datenspeicher liegt im betroffenen Gang.",
      },
      choices: [
        opt(
          "seal",
          "Sektion sofort abriegeln",
          "Niemand muss das Risiko eingehen.",
          "message",
          { air: 8, trust: 1 },
          { pressureSealed: true },
        ),
        opt(
          "remote",
          "Ferngesteuerte Datensicherung versuchen",
          "Niemand betritt den Gang, aber die Systeme kosten Reserven.",
          "message",
          { air: -7, energy: -5, knowledge: 2 },
          { backup: true },
        ),
      ],
    },
    medbay: {
      ch: "Kapitel 3",
      name: "Die Stimme im Kopfhörer",
      img: "lab",
      tone: "alert",
      lines: [
        s(
          "lia",
          "Ich habe gerade meine eigene Stimme im Kopfhörer gehört. Sie hat einen Satz gesagt, den ich noch gar nicht gesprochen hatte.",
        ),
        s("jonas", "Lia, setz dich. Niemand geht mehr allein irgendwohin."),
        s(
          "mara",
          "Entweder wir hören die Aufnahme gemeinsam an, oder wir trennen die Verbindung. Lia entscheidet nicht allein über ihre eigene Sicherheit.",
        ),
      ],
      clues: {
        captain: "Lia braucht Unterstützung.",
        tech: "Eine Wiedergabe verbraucht eine kleine Reserve.",
        science: "Die Aufnahme könnte eine Vorhersage enthalten.",
      },
      choices: [
        opt(
          "listen",
          "Aufnahme gemeinsam auswerten",
          "Die Crew bleibt zusammen und sucht nach dem Muster.",
          "message",
          { knowledge: 2, energy: -5, trust: 1 },
          { futureVoice: true },
        ),
        opt("disconnect", "Kanal trennen und Lia unterstützen", "Die Sicherheit hat Vorrang.", "message", {
          trust: 2,
          air: 3,
        }),
      ],
    },
    archive: {
      ch: "Kapitel 4",
      name: "Der blinde Weg",
      img: "corridor",
      tone: "alert",
      lines: [
        s("echo", "Wartungssystem meldet blockierte Sektionen. Stationsplan aktualisiert."),
        s(
          "jonas",
          "Wir müssen zum Datenarchiv. Einige Türen sind verriegelt. Über den Stationsplan können wir einen alternativen Weg bestimmen.",
        ),
        s("mara", "Führe uns zum Archiv. Kein Umweg durch eine beschädigte Sektion."),
      ],
      clues: {
        captain: "Der kürzeste sichere Weg schont Ressourcen.",
        tech: "Rote Felder sind gesperrt. Du kannst einen Schritt zurückgehen.",
        science: "Im Archiv liegt eine gesicherte Aufzeichnung.",
      },
      choices: [
        opt(
          "decode",
          "Schwarze Box entschlüsseln",
          "Wenn du genügend Hinweise gesammelt hast, kann sie eine verborgene Nachricht offenbaren.",
          "blackbox",
          { energy: -4, knowledge: 1 },
        ),
        opt(
          "skipdata",
          "Direkt zur Rettungssektion",
          "Keine weitere Zeit mit Forschung verlieren.",
          "conflict",
          { trust: 1, air: 4 },
        ),
      ],
    },
    blackbox: {
      ch: "Kapitel 4",
      name: "Die Nachricht von morgen",
      img: "organism",
      tone: "mystery",
      lines: [
        s("echo", "Archivfragment abgeglichen. Der Zeitstempel liegt zwölf Tage in der Zukunft."),
        s(
          "lia",
          "Da ist unser Rufname. Und eine Nachricht: Wir haben euch gehört. Kehrt nicht allein zurück.",
        ),
        s(
          "jonas",
          "Das ist unmöglich. Wir müssen diese Aufnahme der Oberfläche zeigen. Aber wir sollten nicht noch einmal senden.",
        ),
      ],
      clues: {
        captain: "Die Nachricht ist ungewöhnlich, nicht bestätigt.",
        tech: "Das Paket kann lokal archiviert werden.",
        science: "Sonar und Kameradaten bestätigen gemeinsam eine Spur.",
      },
      choices: [
        opt(
          "secure",
          "Nachricht sichern, aber nicht senden",
          "Die Crew nimmt den Beweis mit.",
          "conflict",
          { knowledge: 2 },
          { backup: true, secret: true },
        ),
        opt(
          "broadcast",
          "Die Nachricht an die Oberfläche senden",
          "Die Entdeckung dokumentieren, kostet Energie.",
          "conflict",
          { energy: -6, knowledge: 3 },
          { transmitted: true, secret: true },
        ),
      ],
    },
    conflict: {
      ch: "Kapitel 4",
      name: "Vor der letzten Schleuse",
      img: "dock",
      tone: "alert",
      lines: [
        s("lia", "Ich habe Angst, was mit dieser Entdeckung passiert, wenn wir sie nach oben bringen."),
        s(
          "jonas",
          "Und ich habe Angst, dass wir uns hier unten über eine Forschung streiten, während unsere Reserven schwinden.",
        ),
        s(
          "mara",
          "Wir haben alle Fehler gemacht. Aber ab jetzt entscheidet die Mannschaft, nicht die Angst.",
        ),
      ],
      clues: {
        captain: "Vertrauen bestimmt, wie die Crew bei der Abreise reagiert.",
        tech: "Ein freiwilliger Systemcheck kann Reserven verbessern.",
        science: "Ein Kompromiss kann den Zusammenhalt stärken.",
      },
      choices: [
        opt(
          "compromise",
          "Crew zusammenbringen",
          "Forschung versiegeln und gemeinsam übergeben.",
          "choice",
          { trust: 2, knowledge: 1 },
          { gentle: true },
        ),
        opt("delegate", "Jonas den Abschlusscheck anvertrauen", "Die Technik priorisieren.", "choice", {
          energy: 4,
          trust: 1,
        }),
        opt(
          "research",
          "Lia über die Daten entscheiden lassen",
          "Die Verantwortung für die Entdeckung teilen.",
          "choice",
          { knowledge: 2, energy: -4 },
        ),
      ],
    },
  });
  // Keep old save positions and recordings; route new decisions through the new chapters.
  for (const key of ["generator", "labor", "isolate"])
    scenes[key].choices.forEach((c) => (c.next = "hydrophone"));
  scenes.corridor.choices.forEach((c) => (c.next = "surveillance"));
  scenes.window.choices.forEach((c) => (c.next = "incident"));
  scenes.message.choices.forEach((c) => (c.next = "archive"));
  const crewChanges = {
    intro: { listen: { lia: 2 }, check: { jonas: 2, mara: 1 } },
    signal: { reply: { lia: 1, jonas: -1 }, silent: { jonas: 1, mara: 1 } },
    blackout: { power: { jonas: 2, lia: -1 }, lab: { lia: 2, jonas: -1 }, seal: { lia: -2, mara: 1 } },
    generator: { return: { jonas: 1, mara: 1 }, measure: { lia: 1, jonas: -1 } },
    labor: { data: { lia: 2 }, contain: { jonas: 1 } },
    isolate: { promise: { lia: 2 }, scan: { lia: 1 } },
    hydrophone: { track: { lia: 1 }, mute: { jonas: 1 } },
    corridor: { regroup: { mara: 2 }, route: { jonas: 1 }, observe: { lia: 1 } },
    surveillance: { record: { lia: 1 }, purge: { jonas: 1 } },
    window: { dim: { lia: 1 }, signal: { lia: 2, jonas: -1 }, withdraw: { mara: 1, jonas: 1 } },
    pressure: { seal: { jonas: 2, mara: 1 }, remote: { lia: 1, jonas: -1 } },
    medbay: { listen: { lia: 1, mara: 1 }, disconnect: { lia: 2, mara: 1 } },
    message: { packet: { lia: 2, jonas: -1 }, distress: { mara: 1 }, savepower: { jonas: 1 } },
    archive: { decode: { lia: 1, jonas: -1 }, skipdata: { jonas: 1, mara: 1 } },
    blackbox: { secure: { jonas: 1, lia: 1 }, broadcast: { lia: 2, jonas: -1 } },
    conflict: {
      compromise: { mara: 2, lia: 1, jonas: 1 },
      delegate: { jonas: 2 },
      research: { lia: 2, jonas: -1 },
    },
  };

  const clamp = (x, a, b) => Math.max(a, Math.min(b, x));
  const { symbols, challenges, seedValue, variation, taskDef, task, pending, taskAction, tickTask } =
    makeTasks({ current, change });
  function create(seed = Math.floor(Math.random() * 4294967296)) {
    return {
      version: VERSION,
      seed: seedValue(seed),
      loyalty: { mara: 5, jonas: 5, lia: 5 },
      crewNotice: null,
      incident: null,
      scene: "intro",
      line: 0,
      turn: 1,
      energy: 78,
      air: 85,
      knowledge: 0,
      trust: 5,
      flags: {},
      history: [],
      tasks: {},
      ended: false,
      ending: null,
    };
  }
  function current(state) {
    return scenes[state.scene];
  }
  function change(state, delta) {
    for (const [k, v] of Object.entries(delta))
      state[k] = clamp(state[k] + v, 0, k === "energy" || k === "air" ? 100 : 20);
  }
  function advance(state) {
    if (state.ended) throw Error("Mission beendet");
    if (pending(state)) return false;
    const scene = current(state);
    if (state.line < scene.lines.length - 1) {
      state.line++;
      return true;
    }
    return false;
  }
  function crewResponse(state, scene, id) {
    let delta = (crewChanges[scene] || {})[id] || {};
    state.crewNotice = null;
    for (const k of Object.keys(delta)) {
      state.loyalty[k] = clamp(state.loyalty[k] + delta[k], 0, 10);
    }
    let sorted = Object.keys(delta).sort((a, b) => Math.abs(delta[b]) - Math.abs(delta[a]));
    if (sorted.length) {
      let k = sorted[0];
      state.crewNotice = {
        name: crew[k],
        text: delta[k] > 0 ? "unterstützt diese Entscheidung." : "ist mit der Entscheidung unzufrieden.",
      };
    }
  }
  function choose(state, id) {
    if (state.ended) throw Error("Mission beendet");
    const sc = current(state);
    if (state.line !== sc.lines.length - 1 || pending(state))
      throw Error("Dialog oder Aufgabe noch nicht vollständig");
    const c = sc.choices.find((x) => x.id === id);
    if (!c) throw Error("Unbekannte Entscheidung");
    change(state, c.delta);
    Object.assign(state.flags, c.flags);
    if (!state.loyalty) state.loyalty = { mara: 5, jonas: 5, lia: 5 };
    crewResponse(state, state.scene, id);
    state.history.push({ scene: state.scene, title: sc.name, choice: c.title, delta: c.delta });
    state.turn++;
    state.line = 0;
    if (c.next === "END") {
      state.ended = true;
      state.ending = ending(state);
      return;
    }
    let next = c.next;
    if (next === "incident") {
      state.incident = variation(state) % 2 ? "pressure" : "medbay";
      next = state.incident;
    }
    if (
      next === "blackbox" &&
      (!(state.tasks.hydrophone && state.tasks.hydrophone.success) ||
        !(state.tasks.surveillance && state.tasks.surveillance.success))
    ) {
      next = "conflict";
      state.crewNotice = { name: "ECHO", text: "Archiv nicht verifizierbar. Die Spur bleibt verschlossen." };
    }
    if (state.scene === "conflict") {
      let ally = state.loyalty.jonas >= 7,
        scientist = state.loyalty.lia >= 7;
      if (ally) {
        change(state, { energy: 5 });
        state.flags.crewAssist = true;
        state.crewNotice = { name: crew.jonas, text: "Übernimmt freiwillig einen Zusatzcheck: +5 Energie." };
      } else if (state.loyalty.jonas <= 2) {
        change(state, { energy: -5 });
        state.crewNotice = { name: crew.jonas, text: "Verweigert den zusätzlichen Check: −5 Energie." };
      }
      if (sc.choices.find((x) => x.id === id).id === "research" && scientist) {
        change(state, { knowledge: 1 });
        state.flags.crewAssist = true;
        state.crewNotice = { name: crew.lia, text: "Teilt ihre bislang privaten Messdaten: +1 Erkenntnis." };
      }
    }
    state.scene =
      (state.energy < 29 || state.air < 27) && !["escape", "emergency", "hold"].includes(next)
        ? "emergency"
        : next;
  }
  const finales = {
    lost: {
      title: "Stille Frequenz",
      desc: "Das letzte Signal verstummt. Die Oberfläche wartet vergeblich auf eine Bestätigung.",
      beats: [
        {
          img: "dock",
          line: "02:17 · Die letzten Positionsdaten verschwinden. Der Aufstieg bleibt unbestätigt.",
        },
        {
          img: "bridge",
          line: "Zwei Tage später. Ein Signal wiederholt den Rufnamen der Station. Keine menschliche Stimme ist zu hören.",
        },
        {
          img: "organism",
          line: "Die Kamera einer Suchsonde findet einen leuchtenden Kreis. Darin pulsiert euer letzter Code. SCHNITT.",
        },
      ],
    },
    reserve: {
      title: "Rettung auf Reserve",
      desc: "Das Rettungsfahrzeug erreicht die Oberfläche, aber Abyss Sieben bleibt zurück.",
      beats: [
        {
          img: "dock",
          line: "Die stationäre Verbindung fällt aus. Die Besatzung zählt die verbleibenden Sekunden.",
        },
        {
          img: "surface",
          line: "Ein Licht durchbricht die Dunkelheit. Ein Rettungsschiff nimmt die erschöpfte Crew auf.",
        },
        {
          img: "organism",
          line: "Die Sonarstation registriert noch einen einzigen Impuls aus der Tiefe. Dann Stille. Die Frage bleibt offen: Was antwortete?",
        },
      ],
    },
    station: {
      title: "Wache in der Tiefe",
      desc: "Die Crew hält Abyss Sieben bis zum Eintreffen der Hilfe in Betrieb.",
      beats: [
        {
          img: "reactor",
          line: "Jonas hält die letzte Reserve stabil. Der Boden vibriert, dann kehrt Ruhe ein.",
        },
        {
          img: "bridge",
          line: "Die Oberfläche bestätigt das Rettungsteam. Lia spielt die letzte Aufnahme ab.",
        },
        {
          img: "organism",
          line: "Sie trägt den Rhythmus eures Herzschlags. Die Organismen reagieren nicht auf Maschinen – sondern auf euch.",
        },
      ],
    },
    fragile: {
      title: "Eine fragile Hoffnung",
      desc: "Die Hilfe ist unterwegs, doch die Lage der Station bleibt ungewiss.",
      beats: [
        {
          img: "reactor",
          line: "Die Lichter verlöschen einzeln. Mara entscheidet, dass alle zusammen bleiben.",
        },
        {
          img: "bridge",
          line: "Ein Funkfragment dringt durch die Stille. Das Hilfsteam ist unterwegs – ohne bestätigte Ankunftszeit.",
        },
        {
          img: "organism",
          line: "Außen flackert Licht im Rhythmus des Notrufs. Die Tiefe hat eure Anwesenheit nicht vergessen.",
        },
      ],
    },
    contact: {
      title: "Der erste Kontakt",
      desc: "Die Mannschaft sichert außergewöhnliche Beobachtungen und lässt den Lebensraum ungestört.",
      beats: [
        {
          img: "organism",
          line: "Die Formen weichen dem Rettungsfahrzeug aus. Für einen Augenblick bilden sie eine leuchtende Spirale.",
        },
        {
          img: "surface",
          line: "Die gesicherten Daten erreichen das Forschungsteam. Zum ersten Mal kann jemand die Muster vergleichen.",
        },
        {
          img: "bridge",
          line: "Zwölf Tage später. Eine ferne Messstation empfängt exakt eure Antwortsequenz. Der Kontakt ist nicht vorbei.",
        },
      ],
    },
    crew: {
      title: "Niemand zurückgelassen",
      desc: "Die Besatzung übersteht die Mission, weil sie sich gegenseitig vertraut.",
      beats: [
        {
          img: "dock",
          line: "Mara wartet, bis das letzte Teammitglied an Bord ist. Jonas bestätigt den Aufstieg.",
        },
        {
          img: "surface",
          line: "Oben stehen drei Namen auf der Überlebendenliste. Niemand spricht über die verlorene Forschung.",
        },
        {
          img: "organism",
          line: "In der Nacht empfängt der Funk ein leises Klopfen: drei Impulse. Eine Antwort aus der Tiefe.",
        },
      ],
    },
    surface: {
      title: "Zurück ans Licht",
      desc: "Die Besatzung erreicht die Oberfläche. Die Tiefe bewahrt einen Teil ihres Geheimnisses.",
      beats: [
        {
          img: "dock",
          line: "Der Funk verstummt hinter euch. Abyss Sieben verschwindet aus dem Lichtkegel.",
        },
        {
          img: "surface",
          line: "Die Besatzung erreicht das Rettungsschiff. Die Forschungsdaten bleiben lückenhaft.",
        },
        {
          img: "bridge",
          line: "Ein letzter Prüfbericht zeigt einen unmöglichen Zeitstempel: Das Signal war bereits vor eurer Ankunft da.",
        },
      ],
    },
  };
  function ending(st) {
    let key;
    if (st.flags.finalFailure && (st.energy < 22 || st.air < 22)) key = "lost";
    else if (st.scene === "emergency" || st.flags.finalFailure || st.energy < 29 || st.air < 27)
      key = "reserve";
    else if (st.scene === "hold")
      key = st.energy >= 30 && st.air >= 30 && st.flags.generator ? "station" : "fragile";
    else if (
      st.scene === "escape" &&
      st.flags.evac &&
      !st.flags.stay &&
      !st.flags.lastScan &&
      !st.flags.distress
    )
      key = "surface";
    else if (st.knowledge >= 8 && (st.flags.transmitted || st.flags.backup) && st.flags.gentle)
      key = "contact";
    else if (st.trust >= 9) key = "crew";
    else key = "surface";
    return Object.assign({ key }, finales[key]);
  }
  function epilogue(st) {
    let e = st.ending || ending(st);
    return Object.assign({ key: e.key }, finales[e.key] || finales.surface);
  }
  function validate(st) {
    if (
      !st ||
      st.version !== VERSION ||
      !scenes[st.scene] ||
      !Number.isInteger(st.line) ||
      st.line < 0 ||
      st.line >= scenes[st.scene].lines.length ||
      !Array.isArray(st.history) ||
      !Number.isInteger(st.turn) ||
      !st.flags ||
      !["energy", "air", "trust", "knowledge"].every(
        (k) => Number.isFinite(st[k]) && st[k] >= 0 && st[k] <= (k === "energy" || k === "air" ? 100 : 20),
      )
    )
      throw Error("Ungültiger Spielstand");
    if (!st.tasks || typeof st.tasks !== "object" || Array.isArray(st.tasks)) st.tasks = {};
    st.seed = seedValue(st.seed);
    if (
      !st.loyalty ||
      !["mara", "jonas", "lia"].every(
        (k) => Number.isFinite(st.loyalty[k]) && st.loyalty[k] >= 0 && st.loyalty[k] <= 10,
      )
    )
      st.loyalty = { mara: 5, jonas: 5, lia: 5 };
    if (!st.crewNotice || typeof st.crewNotice.text !== "string") st.crewNotice = null;
    return st;
  }
  return {
    VERSION,
    KEY,
    scenes,
    roles,
    crew,
    symbols,
    challenges,
    finales,
    create,
    advance,
    choose,
    current,
    validate,
    ending,
    epilogue,
    task,
    taskDef,
    pending,
    taskAction,
    tickTask,
  };
});
