# MIDNOX Leitstelle: Nordhafen – Beta 0.1.0

Eigenständiges Offline-Strategiespiel für Android, Tablet und Fire TV. Paket `de.midnox.leitstelle.nordhafen`, separat von der bereits bestehenden MIDNOX Leitstelle 2.3. Fiktive Stadt, eigene schematische Karte, keine realen ÖPNV-Daten oder Fremdspiel-Assets.

## Spiel
- 14 Haltestellen, 3 Linien und 10 Regelbusse; Busse fahren mit simulierten Fahr- und Haltezeiten. Kapazität, Fahrgastnachfrage, Wartezeiten, Abbrüche und Pünktlichkeit entstehen aus dem Spielmodell.
- Drei Szenarien: Frühspitze, Arena-Ausverkauft und Sturm; unterschiedliche Nachfrage, Störungen, Ressourcen und Schichtlängen.
- Zeitsteuerung 1×/2×/4×/8×, Pause, Einzelschritt; bei Störungen pausiert die Simulation automatisch.
- Verkehrsbehinderungen, technische Störungen, Fahrermangel und Andrang. Umleitung, Werkstatt, Ersatzfahrer, Reservewagen, Verkehrsmeister, Fahrgastinformation – mit Budget und verzögerter Wirkung.
- Wagen selektieren, Haltzeit verlängern, Vorrang beantragen, Einstieg auslassen. Flottenübersicht, Linienfilter, Meldungszentrale, Funkprotokoll, Ziele, Schichtbericht und lokale Bestwerte.
- Originale generierte Signaltöne, abschaltbar. Lokaler Spielstand; Fortsetzung pausiert.
- Touch, D-Pad und TV-Launcher; Hoch-/Querformat. Keine Internetberechtigung, kein Konto, keine Werbung.
- Offline-Strategiesimulation, keine echte Betriebsleitstelle. Kein Mehrspieler, keine echten Städte, keine Sprachkommunikation oder Online-Rangliste. Diese Funktionen sind mögliche spätere Erweiterungen.

## Entwicklung
`node tests/engine.test.js`; `npm install --ignore-scripts` und `npx playwright install chromium`, anschließend `node tests/ui.test.js` (alternativ Umgebungsvariable CHROMIUM für vorhandenen Browser). Tests betreffen simulierte Szenarien, Aktionen, Budget, Erhalt von Daten, Responsive-Breiten 320–1920 px, Tastaturfokus. Physische Geräte noch nicht getestet.

`tools/build_android.sh`: JDK, Android SDK 36 und dedizierte LEITSTELLE_KEYSTORE_PATH/LEITSTELLE_KEY_ALIAS/LEITSTELLE_KEY_PASS. APK-Signatur und Paketname werden überprüft. Keine privaten Schlüssel im Repository.
