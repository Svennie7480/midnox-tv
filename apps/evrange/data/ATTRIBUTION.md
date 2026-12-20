# Fahrzeugkatalog – Quellen und Datenlizenz

Die 320 importierten Gaia-EVDB-Datensätze stammen aus dem Release **2026.08.14-1800**:
https://github.com/gaia-charge/evdb/releases/tag/2026.08.14-1800
Copyright/Attribution: Gaia EVDB contributors, https://github.com/gaia-charge/evdb.
Datenlizenz: **CC BY-SA 4.0**, https://creativecommons.org/licenses/by-sa/4.0/ (vollständiger Text: GAIA-LICENSE.txt).
Veränderungen: Auswahl von im Quellprojekt als verified markierten, quellenbelegten Varianten mit DE-Markteintrag und plausiblen Grenzwerten; Umbenennung/Projektion relevanter technischer Felder, Quellenverweise und Lizenzmetadaten. Die abgeleiteten Gaia-Daten werden unter derselben Lizenz bereitgestellt. Kein Anspruch auf Einzelverifikation durch MIDNOX; ein Quellenkatalog kann Fehler enthalten. Keine fremden Fotos, Preise oder proprietären Datenbanken kopiert.

Die übrigen 16 Datensätze sind gezielt aus veröffentlichten Hersteller-Spezifikationen, mit punktuellen Quellenverweisen auf unabhängige Tests, zusammengestellt. Kapazität ohne explizites Netto bleibt nominal. Die App schlägt bei fehlendem Netto einen explizit gekennzeichneten konservativen Modellwert (94 % nominal) vor; das ist keine Datenbankangabe. Der Referenzverbrauch bei 110 km/h wird bei fehlenden gemessenen Werten aus nutzbarem Akku / WLTP-Reichweite × 130 berechnet (heuristischer Startwert; nicht gemessen). Ladeleistung aus 10–80 %-Zeit oder 60 % Peakleistung geschätzt. Jede vorbefüllte Angabe kann bestätigt oder ersetzt werden.

Die Daten sind in assets/catalog.js und backend/catalog.json verfügbar. Lokale App-Profile werden nicht an Gaia EVDB übertragen. Die Lizenz für die Gaia-Daten ist unabhängig vom restlichen MIDNOX-Code.
