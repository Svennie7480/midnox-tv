# MIDNOX SchichtPilot — Beta 0.1.0
Ein originaler Offline-Schichtplaner für Android-Smartphones und Tablets (Android 6+, aktuelle System-WebView empfohlen). Paket: `de.midnox.pilot`; Vorschau: `de.midnox.pilot.preview`.

## Funktionen
- Monatskalender, beliebige Dienste, Vorlagen mit Farbe/Kürzel, Schichtfolgen bis 366 Tage, keine Überschreibung vorhandener Dienste.
- Plan-/Ist-Zeiten getrennt, Pausen, Nachtdienste über Mitternacht, geteilte Dienste ohne Überschneidungen, manuelle Ist-Minuten-Korrektur.
- Monatssoll und optionaler Anfangssaldo werden bewusst vom Nutzer gesetzt. Abwesenheits-Gutschriften zählen erst nach Bestätigung. Zeitzuordnung nach Startdatum und eingegebener Uhrzeit; Zeitumstellungen können manuell korrigiert werden. Kein automatischer Tarif-/Lohnrechner.
- Jahresurlaub mit manuell eingetragenem Anspruch und Übertrag, halbe Tage, geplant/bestätigt, verbleibende Tage.
- Lokale Datenspeicherung ohne Konto und Netzwerk-Rechte, keine Telemetrie. JSON-Backup/Import und Monats-CSV über den Android-Systemdateidialog. Deinstallation löscht die lokalen Daten; Backup vorher exportieren.
- Responsive, bedienbare Oberfläche. Keine Fire-TV-spezifische Optimierung; Schwerpunkt Handy/Tablet.
- Import per Foto/PDF, automatische Wecker, Zuschlagsberechnung, Synchronisierung und Bezahlsystem sind Folgeversionen, nicht Teil dieser Beta.

## Entwicklung & Tests
`node tests/model.test.js` testet Modell und Dateiformate. `node tests/ui.test.js` nutzt Playwright mit installiertem Chromium/Chrome. Die Android-Hülle verwendet nur lokale App-Ressourcen unter einem festen HTTPS-Origin; blockiert externe URLs; fordert keine Internet- oder Speicherberechtigungen an.
`tools/build_android.sh release` benötigt Android SDK 36, JDK und die drei dedizierten Pilot-Signing-Variablen. `tools/build_android.sh preview` baut die separate Vorschau-ID und kann mit einem temporären Vorschau-Schlüssel signiert werden. Vorschau-Daten können per JSON in die Release-App übertragen werden; kein direktes APK-Update zwischen beiden IDs. Kein privater Schlüssel im Repository.
