# MIDNOX Leitstelle: Nordhafen – Beta 0.2.0

Eigenständiges Offline-Strategiespiel für Android, Tablet und Fire TV. Paket `de.midnox.leitstelle.nordhafen`, separat von der bestehenden MIDNOX Leitstelle 2.3. Fiktive Stadt und eigene Netzkarte.

## 0.2.0 – Betriebsfunk und Einsatzdruck
- Musik und Funkgeräusche, separate Schalter für Funk und Musik, automatische Absenkung der Musik während Funkmeldungen.
- Eindeutige Rollen (Leitstelle, Fahrer, Verkehrsmeister, Werkstatt) mit 25 mitgelieferten synthetischen Funk-Kurzmeldungen. Auf Android nutzt das Spiel bevorzugt eine lokal verfügbare deutsche Offline-Systemstimme, inklusive dynamischer Texte. Die mitgelieferten Stimmen basieren auf englisch trainierten Flite-Stimmen und einer manuellen phonetischen Annäherung an Deutsch; ihre Aussprache ist hörbar synthetisch und nicht gleichwertig mit professionellen Sprachaufnahmen. Das vollständige Funkprotokoll ist immer lesbar. Keine Internetberechtigung und keine ElevenLabs-API.
- Verkehrsmeister als begrenzte Ressource: disponieren, Anfahrt, Lagebericht, Auftrag an Ort und Stelle (Verkehr/Andrang), Rückfahrt. Bei Fahrzeug- und Personalausfall prüft der Verkehrsmeister die Lage; Werkstatt/Ersatzfahrer bleiben eigene Maßnahmen.
- Zusätzliche überlappende Störungen in allen Szenarien; unbehandelte Meldungen eskalieren, verschlechtern den Betrieb und kosten Wertungspunkte. Alarm-Pause ist umschaltbar, standardmäßig nur in der Frühspitze.
- Neue Funkzentrale mit wiederholbaren Meldungen, Einsatzstatus, vollständigem Text und mehr Kennzahlen. Alte Spielstände werden migriert.

## Basis
14 Haltestellen, 3 Linien, 10 Regelbusse; drei Szenarien. Zeitsteuerung 1×/2×/4×/8×, Pause, Einzelschritt, Budget, Reserven, Maßnahmen, Flottenübersicht, Linienfilter, Schichtberichte und lokale Bestwerte. Touch und D-Pad, Hoch- und Querformat. Reines Spiel; keine realen ÖPNV-Daten, keine Spracheingabe, kein Mehrspieler, kein Konto, keine Werbung.

## Entwicklung
`node tests/engine.test.js`; `npm install --ignore-scripts`, `npx playwright install chromium`, anschließend `node tests/ui.test.js` (alternativ CHROMIUM für vorhandenen Browser).
Tests: deterministische Simulation, Einsatzablauf und Eskalationen, Save-Migration, Responsive-Breiten 320–1920 px, Tastaturfokus. Android-/Fire-TV-Hardware und konkrete Systemstimmen müssen noch am Gerät getestet werden.

`tools/build_android.sh`: JDK, Android SDK 36 und dedizierte LEITSTELLE_KEYSTORE_PATH/LEITSTELLE_KEY_ALIAS/LEITSTELLE_KEY_PASS. Signatur und Paketname werden geprüft. Keine privaten Schlüssel im Repository.
`tools/make_audio.py`: erzeugt eigene Musik und Sprach-Kurzmeldungen mit FFmpeg und Flite (Debian libflite1). Die Flite-Software selbst wird nicht in der APK ausgeliefert; siehe AUDIO-NOTICES.txt.
