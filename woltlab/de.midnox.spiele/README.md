# de.midnox.spiele – midnox Spiele für WoltLab Suite 6.0

Bauen: `python3 woltlab/de.midnox.spiele/build.py` → `release/de.midnox.spiele.tar`
(holt die Spiele frisch aus `apps/<spiel>/assets` und `web/spiele/web.js`).

Inhalt:
- Seite **Spiele** (Spielemenü, Hauptmenü) mit Statistik, neuesten Bestwerten und Ruhmeshalle
- Seite **Spiel** (`?game=arcade|netz|leitstelle|pfote|zoo`): Spiel eingebettet, Vollbild, Bestenliste, eigene Bestwerte
- Seite **Bestenlisten** (Untermenü): pro Spiel und Modus Top 50, Ruhmeshalle
- Aktion `SpieleScore` (POST, nur angemeldet, Sicherheitstoken): speichert pro Mitglied/Spiel/Modus den Bestwert
- Tabelle `wcf1_midnox_spiele_score`, Spieldateien unter `<WCF>/midnox-spiele/`

Die Spiele melden Ergebnisse per `postMessage` an die Forenseite (web.js, Parameter `embed=1&user=`).
