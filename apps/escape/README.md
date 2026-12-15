# MIDNOX Escape — Beta 0.14.1

**Paket:** de.midnox.escape · **Store-ID:** midnox-escape · **Godot:** 4.7.2 stable · Fire TV / Android-Tablet, Querformat.

49 Kapitel mit insgesamt 363 Rätselstationen und 108 Erfolgen: sieben Einstiegsräume, acht Expertenräume, acht Meisterräume, zwei Inventar-Kapitel, acht Mechanikkapitel acht mehrteilige Abenteuer und acht zusammenhängende Kampagnenkapitel. 40 Kapitel sind direkt auswählbar, zwei Bonuskapitel werden durch Geheimsiegel freigeschaltet, sieben durch Kampagnenfortschritt. Keine Zeitbegrenzung. OK öffnet die fokussierte Aktion, Zurück schließt die Detailansicht, Menü öffnet die Optionen. Alternativ direkt antippen. Alle Menüs sind per Steuerkreuz erreichbar.

## Beta 0.14.2

- Kurzes midnox.de-Intro beim Start (ca. 2 Sekunden, jede Taste überspringt es).

## Beta 0.14.1 – Schärfere Raumbilder

- **Hintergründe in hoher Auflösung:** Alle 51 Raumbilder liegen jetzt in 2560×1440 statt 1116×628 vor. Auf dem Fernseher wirken sie nicht mehr aufgezoomt und unscharf, auch die Kamerafahrt beim Untersuchen und die Nahansichten bleiben deutlich schärfer.
- Inhalte, Rätsel und Spielstände unverändert.

## Beta 0.14.0 – Feinschliff & Atmosphäre

- **Hinweis zeigt auf die Stelle:** Nach einem Hinweis schwenkt die Kamera kurz zur passenden Station, der Ring pulsiert und bekommt den Fokus.
- **Erfolgsmomente:** Gelöste Stationen sprühen Funken mit einer Lichtwelle; bei der letzten Station bebt der Raum kurz.
- **Abschlussfahrt:** Der Siegbildschirm zeigt eine langsame Kamerafahrt durch den entkommenen Raum mit goldenem Funkenregen.

## Beta 0.13.0 – Lebendige Räume

- **Zoom statt Fenster:** Beim Untersuchen fährt die Kamera auf die gewählte Stelle, das Fenster wächst aus dem Ring heraus; beim Zurückgehen zoomt der Raum wieder heraus.
- **Nahansicht:** Rätselstationen zeigen einen Bildausschnitt rund um den Gegenstand statt des ganzen Raums.
- **Sichtbare Veränderungen:** Gelöste Stellen leuchten warm im Bild nach, und der Raum wird mit jedem Fortschritt heller.
- **Im Raum benutzen:** Im Inventar „Im Raum benutzen“ wählen, dann die passende Stelle im Bild anklicken. Falsche Stellen kosten nichts.

## Beta 0.12.0 – Point & Click
- Das Raumbild füllt jetzt den ganzen Fernseher. Gegenstände werden direkt im Bild angewählt: leuchtende Ringe markieren alles Untersuchbare, das Steuerkreuz springt räumlich von Gegenstand zu Gegenstand, ein Namensschild zeigt die Auswahl. Erledigte Stellen haben einen grünen Ring.
- Die Objektliste rechts entfällt; Inventar, Hinweis, Notizen und Menü liegen unten, Raumwechsel oben rechts. Auf dem Tablet werden die Ringe direkt angetippt.
- Dicht beieinander liegende Gegenstände werden automatisch auseinandergeschoben. Inhalte, Rätsel und Spielstände unverändert; alle Tests grün.

## Beta 0.11.0 – Das verlorene Vermächtnis
- Acht aufeinander aufbauende Kapitel, 64 neue Rätselstationen, acht neue Original-Hintergründe und 16 zusätzliche Erfolge.
- Eigene Kampagnenübersicht; Voss' Vermächtnis wird auf dem Archiv- oder Mechanikpfad entdeckt. Pfadwahl bestimmt die echten Registerrätsel in Kapitel 2–8 und das Ende.
- Relikte mit kampagnenabhängiger Gravur werden in das nächste Kapitel übernommen. Sie müssen dort eingesetzt und in die Rechnungen einbezogen werden.
- Pro Versuch ändern sich Registerwerte und Chiffren; beim Laden bleiben die Werte, der Pfad und die Entwürfe erhalten. Neue Kampagne setzt nur die Kampagnen-Spielstände zurück; historische Erfolge, Bestzeiten und andere Räume bleiben erhalten.
- Eigene nahtlos geloopte synthetische Raumklänge, pausierbar über Effekte; sanft pulsierende Raumbeleuchtung.
- Speicherformat bleibt v4 mit optionalen Kampagnenfeldern. Bestehende Spielstände bleiben kompatibel. Logik- und Modelltests prüfen beide Routen und Neuanfang; UI-Tests prüfen Navigation und Eingaben.

## Beta 0.10.0 – Die geheime Kammer
- Acht Expertenkapitel: Herrenhaus, Getriebehalle, Pumpwerk, Signalturm, Relaisstation, Gewächshauslabor sowie Kronarchiv und Meistertor als freischaltbare Bonuskapitel. 62 neue Stationen (56 notwendige, sechs freiwillige Siegelnischen).
- Jedes Kapitel besitzt zwei Räume mit eigenen Ansichten und getrennten Interaktionspunkten. Erst der gelöste erste Mechanismus öffnet den Nebenraum; Ortswechsel und angefangene Prüfstände werden gespeichert. Verborgene Fächer werden mithilfe räumlicher Hinweise untersucht und enthalten Werkzeuge, die im Nebenraum tatsächlich benutzt werden.
- Getriebe mit sechs verschiedenen Zahnradgrößen: drei Achsabstände, korrekte Übersetzung und ein vorgegebenes Startzahnrad. Hydraulik: sechs Ventile leiten eine konservierte Flüssigkeitsmenge durch Verzweigungen und Zusammenführungen. Das Zeiträtsel programmiert Schalter taktweise (kein Zeitdruck durch langsame Fernbedienungen), prüft die Zielzustände und erkennt Überlastung. Die grafischen Prüfstände zeigen den aktuellen Zustand. Alle neuen Ausgangsschlösser sind interaktive Mechanismen statt PIN-Eingaben.
- Sechs freiwillige, erst nach dem Nebenmechanismus sichtbare Nischen enthalten Luna-/Sol-Siegel; je drei schalten ein Bonuskapitel dauerhaft frei. Siegel bleiben bei Raum-Neustart gespeichert. Spielstand-Schema 4 bleibt lesbar; neue Felder sind optional und werden validiert.
- Unabhängige Permutations-/Flusssuche prüft Eindeutigkeit der Getriebe und Ventile, dynamische Suche prüft die Schalterprogramme und alternative Lösungswege. Modell-, Speicher- und UI-Tests spielen alle 41 Kapitel durch, einschließlich Nebenraumwechsel und Bonusfreigabe.

## Beta 0.9.0 – Bewegung und Mechanik
- Vier neue Expertenräume: Torkatakomben, Frachtkammer, Mosaikatelier, Waagenkammer. Je zwei anspruchsvolle Mechanismen, miteinander verknüpfte Hinweise und unterschiedliche Codes. 33 Räume, 237 Stationen und 76 Erfolge insgesamt.
- Labyrinthe mit Schlüsseln und gesperrten Toren, Kisten-Schieberätsel mit tatsächlichen Kollisionsregeln, 3×3- und 4×4-Schiebemosaike, Hebelwaagen mit Gewichten, Gleichungen und sichtbarer Neigung. Keine starre Prüfung auf eine einzige Bewegungsfolge; jeder gültige Lösungsweg zählt.
- Steuerkreuz zur Auswahl der Richtung, OK zum Zug; Zug zurück und Raster neu ohne Fehlversuch. Teilweise gelöste Bewegungs- und Waagenrätsel werden als optionale, geprüfte Entwürfe gespeichert, ohne Änderung von Save-Schema 4; alte Spielstände bleiben lesbar. Nach Abschluss wird der Entwurf entfernt.
- Unabhängige Suche prüft kürzeste Pfade und Gewichtspermutationen, Godot-Migration und komplette Spielabläufe aller 33 Räume testen Bedienung, Notizen und TV-Layout.

## Beta 0.8.0 – Licht, Klang und Elektrik
- Spiegelkammer, Elektrikwerk, Klangarchiv und Schattenkabinett: 28 neue Stationen, insgesamt 29 Räume und 209 Prüfstationen. Zwei interaktive Prüfstände je neuem Raum; finale Registercodes verknüpfen die Ergebnisse.
- Native Godot-Rätselraster: echte geometrische Spiegelreflexion, Strompfade mit Prüfung auf offene Leitungsenden und vollständige Vernetzung, Lichtausbreitung mit Hindernissen und Licht-/Schattensensoren. Aktualisierung bei jeder Drehung oder Schaltung.
- Vier eigens synthetisierte Tonhöhen, fünf- und siebentönige Folgen mit wiederholbarem Signal, Probehörmodus und Wellenbild (auch bei stummen Effekten). Die Hintergrundmusik wird während der Tonfolge abgesenkt.
- Weiterhin drei Spielmodi; 68 Erfolge und getrennte Spielstände. Unverändertes Save-Schema 4 und Paket-ID. Eingaben bleiben beim Wechsel ins Notizbuch erhalten.
- Python prüft die Eindeutigkeit aller sechs physikalischen Raster unabhängig; Godot-Modell- und UI-Tests lösen alle 29 Kapitel über die Eingabekontrollen und prüfen die TV-Lesbarkeit.

## Beta 0.7.0 – Erfolge und Spielmodi
- 60 lokale Erfolge: 10 übergreifende Ziele und je zwei pro Raum (Abschluss, Abschluss ohne Hinweise). Beim Entkommen werden neu gewonnene Erfolge angezeigt.
- Drei Spielmodi beim Start eines Raumes: Entspannt (konkrete Zielhilfe, unbegrenzt Tipps/Versuche, keine Bestzeitwertung), Standard (Regeln der bisherigen Version), Hardcore (keine Tipps, Ende des Versuchs beim fünften falschen Lösungsversuch). Die Rätsel selbst bleiben unverändert. Notizen bleiben in allen Modi zugänglich. Ein Moduswechsel startet nur den aktuellen Raum neu.
- Profil mit lebenslangen lokalen Statistiken, 60 Erfolge mit Fortschrittsanzeige und raumweisen persönlichen Bestzeiten für Standard/Hardcore; Entspannt zählt erfolgreiche Durchgänge separat. Keine Online-Rangliste. Bestzeiten werden nur bei einem erfolgreich abgeschlossenen Durchgang aktualisiert.
- Save-Schema 4 speichert den Modus, gescheiterte Versuche und die unabhängige Historie. Migration vorhandener Spielstände aus Schema 0–3: bereits gelöste Räume bleiben erhalten, bekannte vollständige Abschlüsse liefern historische Standard-Zeiten. Verlorene alte Versuchsdaten werden nicht erfunden; in diesem Fall markiert das Profil die Historie als unvollständig. Aktive Spielzeit läuft im Raum/Rätsel/Notizbuch/Inventar, nicht im Titel, in den Optionen oder im Profil.
- Automatische Tests für Profilseiten, Moduswahl, fehlgeschlagene Hardcore-Runden, erfolgreich abgeschlossene Durchgänge, Wiederholungen, getrennte persönliche Bestzeiten, Migration und 25 vollständige TV-Spielabläufe.

## Beta 0.6.0 – Interaktive Räume
- Zwei neue Abenteuer (Geheime Galerie und Maschinenkammer) mit 18 Stationen: insgesamt 25 Kapitel und 181 Prüfstationen.
- Inventaransicht für alle Räume. Die beiden neuen Kapitel sammeln echte Gegenstände, untersuchen sie mit Großansicht, kombinieren passende Teile und benutzen Werkzeuge an passenden Stationen. Falsche Kombinationen verbrauchen nichts.
- Animierte Gemälde und Kistenabdeckungen, UV-Effekt, native rotierende Messing-Zeiger mit vier Richtungen und drei neu synthetisierte mechanische Soundeffekte.
- Objektstatus wird aus den abgeschlossenen Stationen abgeleitet. Save-Schema 3 bleibt unverändert; alte Kapitel und Spielstände bleiben kompatibel. Die interaktiven Rätseltypen gelten zunächst in den zwei neuen Kapiteln.
- Logik-, Modell-, UI- und Speichertests prüfen neue Kombinationen, echte Bedienaktionen, Fehlerfälle, vorzeitige Zugriffe, korrekten Verbrauch und alte Kapitel.

## Beta 0.5.0 – Meisterklasse
- Acht neue Räume mit neun Stationen: Chiffrenarchiv, Planetarium, Glasatelier, Mathematikzimmer, Mineraltresor, Leuchtturm, Wächtertempel und Quantenlabor. Insgesamt 23 Kapitel, 163 Prüfstationen.
- Verzweigte, voneinander abhängige Rätsel mit Vigenère- und Transpositionschiffren, Morsealphabet, modularer Arithmetik, 5×5-Nonogrammen, 6×6-Sudoku, 4×4-Lights-Out, Mastermind, Logik und Wegoptimierung.
- Alphabet-Eingabe mit TV-Fernbedienung, Notizbuch mit gelösten Wörtern, Codes und Rasterzeilen, vier Kapitelseiten; falsche Prüfungen löschen die Eingabe nicht.
- Unabhängige Logiktests, vollständige Modell- und UI-Durchläufe aller Kapitel. Save-Schema bleibt 3.

## Beta 0.4.0 – Expertenkapitel
- Acht neue Räume: Uhrwerkstatt, Detektivsalon, Stellwerk, Musikzimmer, Hotel-Suite, Tiefseestation, Alchemistenlabor, Tresorkammer. 15 Räume und 91 Prüfstationen insgesamt.
- Sieben Stationen pro neuem Kapitel mit kombinierbaren Hinweisen, komplexeren Sequenzen und Codes, Zuordnungen, 3×3-Lampenrastern und interaktiver 4×4-Zahlenmatrix. Keine automatische Nennung des nächsten Schritts in diesen Räumen, drei freiwillige Hinweise pro Station.
- Notizbuch mit gefundenen Texten und Ergebnissen, auch mitten im Rätsel; beim Zurückkehren bleiben Werte erhalten.
- Kapitelauswahl über drei Seiten; die bisherigen Spielstände sind unverändert kompatibel (Schema 3).
- `python3 tests/logic_test.py` prüft unabhängig berechnete Lösungen, darunter eindeutige Logik-, Weg- und Zahlenmatrixlösungen. Godot-Tests prüfen alle Kapitel, Fernbedienungsaktionen, Notizbuch und TV-Layout.

## Beta 0.3.0
- Sechs neue Original-Raumgrafiken (Quelle und Prompt: ART_SOURCES.md), insgesamt sieben Kapitel mit 35 Prüfstationen.
- Kapitelauswahl mit Fortschritt/Abschluss, beliebige Reihenfolge, weitere Seiten für künftige Kapitel.
- Datengetriebene Rätseltypen: Sequenzen, Schalter, Drehregler, Zahlencodes und Auswahlfragen. Voraussetzungen und Hinweise pro Schritt.
- Save-Schema 3: unabhängige Spielstände pro Raum, Migration 0–2.
- Automatische Modell- und UI-Komplettdurchläufe für alle sieben Kapitel, falsche Lösungen, Abhängigkeiten, Layout, Texte und Migration.
- Musik, Tontest, Original-MIDNOX-Logo und TV-lesbare Dialoge aus Beta 0.2 bleiben erhalten.

## Entwicklung
- Ein Einstiegspunkt `project.godot`, zentraler Rätselzustand in `game_model.gd`, Inhalte in `content/rooms.json`.
- `godot --headless --path . --editor --import --quit`
- `godot --headless --path . --script tests/model_test.gd`
- `godot --headless --path . --script tests/ui_test.gd` (in temporärem XDG_DATA_HOME ausführen, da der Test einen Spielstand erzeugt).
- Save-Schema 4, Migration von 0, 1, 2 und 3; separater Fortschritt, Zeit, Hinweise und Abschluss je Raum; unbekannte neuere Versionen werden nicht als gültiger Spielstand geladen.
- Edition-Schalter: midnox gratis, amazon kann Premium-Räume sperren. Alle 49 Räume sind im MIDNOX Store kostenlos (neun spielintern freischaltbar). Amazon-Build: Sternwarte frei, 48 weitere Räume als Premium-Daten markiert; Amazon IAP/Entitlement ist noch nicht implementiert.

## Eine Build-Pipeline
`tools/build_android.sh midnox` oder `tools/build_android.sh amazon`. Godot-Release-Export direkt aus dem Quellcode, TV-Launcher-Metadaten im eben exportierten Paket, zipalign, Signatur und Zertifikats-/Manifest-Prüfung. Keine APK oder Signaturdatei eines anderen Spiels.

Android-SDK 36, Build Tools 36.0.0, Java, Godot 4.7.2 Exportvorlage und Python Pillow. Die gleiche Pipeline läuft in GitHub Actions. Secrets ESCAPE_KEYSTORE_B64, ESCAPE_KEY_ALIAS, ESCAPE_KEY_PASS. Keystore niemals ins Repository einchecken. Eine private Sicherung ist separat aufzubewahren.

Versionen auf main; Versionsnummer in project.godot / export_presets.cfg gemeinsam erhöhen. Ein Push geänderter Escape-Quellen auf main startet die automatisierte signierte MIDNOX-Veröffentlichung; manuelle Builds bleiben möglich. Der veröffentlichte Git-Tag verweist auf den gebauten Quellcode. Erst ein erfolgreicher signierter Build veröffentlicht eine Store-Zeile. Amazon wird als separates Artefakt erzeugt, nicht im midnox Store publiziert.

## Vor der nächsten Inhaltsversion
Echte Fire-TV- und Tablet-Proberunde: Menü/Zurück auf Geräten, Fokus, Schrift aus 3 m, Sound/Audio-Stumm, Unterbrechung/Weiterspielen, Dauer und Rätselverständnis. Automatische Tests ersetzen nicht diese Prüfung.
