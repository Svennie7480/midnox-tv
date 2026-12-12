# Beta 0.2.0 – Release
Feedback nach erster Beta: **Gebäude müssen nutzbar sein, Atmosphäre, 3D-Grafik.**
## Bestehende Beta technisch erweitert
- Gebäude auswählen → **Gebäude benutzen**, oder im Bauen/Sammeln-Modus auf dem Gebäude OK drücken.
- Fabrik: 2 Holz + 2 Metall → 4 Waren / 6 Ticks (bei normalem Tempo etwa 12 Sekunden). Bewohner zuweisen (automatisch), Produktion starten/pausieren, lokales Gebäudelager leeren. Maximal 30 Einheiten im Lager; kein Materialverbrauch bei vollem Lager oder fehlenden Rohstoffen. Kreativmodus ohne Eingabekosten und ohne Pflicht, Mitarbeiter zu beschäftigen.
- Weitere Produktionsgebäude: Lagerfeuer, Garten, Werkstatt, Brunnen, Schule, Labor, Zukunftskuppel. Tauschmarkt und Büro öffnen vorhandene Funktionen. Wohnhäuser schaffen Arbeitskräfte. Wege, Brücke und Turm bleiben dekorativ bzw. ohne Produktionsrezept.
- Baumfällen / Steinabbau verändert das Gelände; Ressourcen werden gutgeschrieben. Originale Soundeffekte und leise Instrumentalmusik, offline und einzeln abschaltbar im Pausenmenü. Generierung reproduzierbar mit `python3 tools/make_audio.py`.
- Spielstand-Schema 1 bleibt erhalten: fehlende neue Rohstoffe und Gebäudelager werden beim Laden initialisiert.
- Tests: `node tests/world.test.js && node tests/facilities.test.js`. UI-Tests mit Playwright: `node tests/ui.test.js`, `node tests/facility-ui.test.js`. Android-Build 0.2.0 und APK-Signatur wurden geprüft. Die physische Geräteinstallation ist noch nicht getestet.
## Parallel: Godot 3D
Der Ordner `godot-prototype` enthält das separate 3D-Technikprojekt. Bitte nicht als fertiges Spiel ansehen: Die Logik der bisherigen Welt ist noch nicht vollständig migriert. Ziel ist, auf einer gemeinsamen Godot-Basis sowohl anspruchsvollere Grafik als auch skalierbare Leistung und vollständige Fernbedienungs-/Touchfunktion zu erreichen.
## Einmaliger Signaturwechsel
Die alte 0.1.0-APK wurde mit einem inzwischen nicht mehr verfügbaren Debug-Schlüssel signiert. 0.2.0 verwendet auf ausdrücklichen Wunsch des Eigentümers einen neuen, dauerhaft privat gesicherten Release-Schlüssel. Android akzeptiert diesen nicht als normales Update der alten App; eine vorherige Deinstallation kann nötig sein und dabei den alten lokalen Spielstand löschen. Die neue Signatur bei zukünftigen Tiny-City-Updates beibehalten. Schlüssel und Zugangsdateien sind nicht im Repository.

**Grafik:** Die veröffentlichte APK enthält noch die Canvas-Spielengine. Godot bleibt ein separates Technikprojekt; vollständige 3D-Portierung und Gerätetests stehen aus.
