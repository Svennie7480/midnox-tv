# Entwicklungsstand 0.2 (noch nicht im Store)
Feedback nach erster Beta: **Gebäude müssen nutzbar sein, Atmosphäre, 3D-Grafik.**
## Bestehende Beta technisch erweitert
- Gebäude auswählen → **Gebäude benutzen**, oder im Bauen/Sammeln-Modus auf dem Gebäude OK drücken.
- Fabrik: 2 Holz + 2 Metall → 4 Waren / 6 Ticks (bei normalem Tempo etwa 12 Sekunden). Bewohner zuweisen (automatisch), Produktion starten/pausieren, lokales Gebäudelager leeren. Maximal 30 Einheiten im Lager; kein Materialverbrauch bei vollem Lager oder fehlenden Rohstoffen. Kreativmodus ohne Eingabekosten und ohne Pflicht, Mitarbeiter zu beschäftigen.
- Weitere Produktionsgebäude: Lagerfeuer, Garten, Werkstatt, Brunnen, Schule, Labor, Zukunftskuppel. Tauschmarkt und Büro öffnen vorhandene Funktionen. Wohnhäuser schaffen Arbeitskräfte. Wege, Brücke und Turm bleiben dekorativ bzw. ohne Produktionsrezept.
- Baumfällen / Steinabbau verändert das Gelände; Ressourcen werden gutgeschrieben. Originale Soundeffekte und leise Instrumentalmusik, offline und einzeln abschaltbar im Pausenmenü. Generierung reproduzierbar mit `python3 tools/make_audio.py`.
- Spielstand-Schema 1 bleibt erhalten: fehlende neue Rohstoffe und Gebäudelager werden beim Laden initialisiert.
- Tests: `node tests/world.test.js && node tests/facilities.test.js`. UI-Tests mit Playwright: `node tests/ui.test.js`, `node tests/facility-ui.test.js`. Vorhandene 0.1-APK bleibt unverändert.
## Parallel: Godot 3D
Der Ordner `godot-prototype` enthält das separate 3D-Technikprojekt. Bitte nicht als fertiges Spiel ansehen: Die Logik der bisherigen Welt ist noch nicht vollständig migriert. Ziel ist, auf einer gemeinsamen Godot-Basis sowohl anspruchsvollere Grafik als auch skalierbare Leistung und vollständige Fernbedienungs-/Touchfunktion zu erreichen.
## Vor einer neuen Veröffentlichung
Die bisherige 0.1.0-Store-APK wurde mit einem nur im früheren Build-Workspace vorhandenen Debug-Schlüssel signiert. Dieser private Schlüssel steht im aktuellen Workspace nicht zur Verfügung. Ohne denselben Schlüssel kann die neue Version nicht zuverlässig als Update installiert werden. Kein Ersetzen des Store-APKs, keine Deinstallation oder Spielstandlöschung ohne Entscheidung. Dauerhaften privaten Release-Schlüssel sicher bereitstellen und Save-Export/-Import testen.
