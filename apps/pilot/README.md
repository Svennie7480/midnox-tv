# MIDNOX SchichtPilot — Beta 0.2.0
Ein originaler Offline-Schichtplaner für Android-Smartphones und Tablets (Android 6+, aktuelle System-WebView empfohlen). Paket: `de.midnox.pilot`; Vorschau: `de.midnox.pilot.preview`.

## Funktionen
- Monatskalender, beliebige Dienste, Vorlagen mit Farbe/Kürzel, Schichtfolgen bis 366 Tage, keine Überschreibung vorhandener Dienste.
- Plan-/Ist-Zeiten getrennt, Pausen, Nachtdienste über Mitternacht, geteilte Dienste ohne Überschneidungen, manuelle Ist-Minuten-Korrektur.
- Monatssoll und optionaler Anfangssaldo werden bewusst vom Nutzer gesetzt. Abwesenheits-Gutschriften zählen erst nach Bestätigung. Zeitzuordnung nach Startdatum und eingegebener Uhrzeit; Zeitumstellungen können manuell korrigiert werden. Kein automatischer Tarif-/Lohnrechner.
- Jahresurlaub mit manuell eingetragenem Anspruch und Übertrag, halbe Tage, geplant/bestätigt, verbleibende Tage.
- Lokale Datenspeicherung ohne Konto und Netzwerk-Rechte, keine Telemetrie. JSON-Backup/Import und Monats-CSV über den Android-Systemdateidialog. Deinstallation löscht die lokalen Daten; Backup vorher exportieren.
- Responsive, bedienbare Oberfläche. Keine Fire-TV-spezifische Optimierung; Schwerpunkt Handy/Tablet.
- Lokale Texterkennung mit Tesseract (Deutsch) für Fotos und Screenshots. Text und erkannte Zeilen können korrigiert werden; Fotos lassen sich um 90° drehen. Nur ausgewählte, gültige Dienste werden in den App-Kalender übernommen. Bereits belegte Tage bleiben unverändert. Mehrspaltige Tabellen können manuelle Nachbearbeitung erfordern; keine PDF-Unterstützung.
- Automatische Wecker, PDF-Import, externer Kalender, Zuschlagsberechnung, Synchronisierung und Bezahlsystem sind Folgeversionen.

## Entwicklung & Tests
`npm ci --ignore-scripts && tools/prepare_ocr.sh` installiert und bündelt die OCR-Abhängigkeiten; die fertige APK braucht kein Internet. `node tests/roster.test.js` prüft die Importlogik. `node tests/model.test.js` testet Modell und Dateiformate. `node tests/ui.test.js` nutzt Playwright mit installiertem Chromium/Chrome. Die Android-Hülle verwendet nur lokale App-Ressourcen unter einem festen HTTPS-Origin; blockiert externe URLs; fordert keine Internet- oder Speicherberechtigungen an.
`tools/build_android.sh release` benötigt Android SDK 36, JDK und die drei dedizierten Pilot-Signing-Variablen. `tools/build_android.sh preview` baut die separate Vorschau-ID und kann mit einem temporären Vorschau-Schlüssel signiert werden. Vorschau-Daten können per JSON in die Release-App übertragen werden; kein direktes APK-Update zwischen beiden IDs. Kein privater Schlüssel im Repository.

Die Store-APK 0.2.0 wurde lokal mit dem dedizierten Produktionsschlüssel signiert. CI verifiziert die eingecheckte APK anhand von Version, Paket-ID und dem öffentlichen Zertifikatsfingerabdruck und veröffentlicht sie als Release. Für spätere vollautomatische neue Versionsbuilds werden die drei PILOT-Secrets benötigt.
