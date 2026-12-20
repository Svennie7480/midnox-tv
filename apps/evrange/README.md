# MIDNOX EV Range 1.0.1 (Android beta)
Paket-ID: `de.midnox.evrange` · versionCode 10001 · Android 6+ (aktuelles Android System WebView empfohlen).
Dies ist ein **weiterentwickelter installierbarer Beta-Build**, nicht die vollständige Produktionsversion gemäß Entwicklungsauftrag. Die manuelle Berechnung ist offline nutzbar. Keine Erreichbarkeitsgarantie.

## Bedienung
1. Beim ersten Start (oder Mehr → Einrichtungsassistent) Fahrzeug suchen, technische Angaben prüfen, Ladegrenzen und Wetter einstellen. 336 Offline-Varianten von 46 Marken, darunter 320 als verifiziert markierte und mit Quellen versehene Gaia-EVDB-Varianten. Herstellerkapazität ist nicht automatisch Netto: bei fehlendem Netto wird ein ausdrücklich gekennzeichneter Modellwert vorgeschlagen. Referenzverbrauch ist eine bestätigbare Schätzung (keine Messung). Alte Profile bleiben erhalten.
2. Reichweite → Akkustand, Zielreserve in Prozent oder km, Tempo, Strecke, Wetter, Reifen, Zuladung, HVAC, SOH, Preis etc. ändern. Rechenstopps setzen ideale Möglichkeiten entlang der Strecke voraus. Verbrauchs- und Ladezeitwerte sind Schätzungen.
3. Mehr → eigene HTTPS-Serveradresse speichern und Verbindung testen. Ohne Server funktionieren die Offline-Funktionen weiterhin.
4. Route → Start, Ziel, Zwischenziele und Abfahrt wählen. Adressauswahl, echte Straßenroute, abschnittsweise Prognose und tatsächliche Stationen benötigen konfigurierte Anbieter. Die Karte zeichnet die geografische Routenlinie, keine OSM-Basiskarte. Keine garantierte Zuordnung realer Ladestationen.
5. Die Profile werden lokal gespeichert. Das Löschen lokaler Daten entfernt sämtliche Profile und Einstellungen.

## Architektur
Native Android Activity mit lokalem WebView (HTML/CSS/JavaScript), keine externe Website und keine externen Scripts im WebView. Android-Netzwerkbridge mit HTTPS, festem API-Pfad-Allowlist, Größen-/Timeout-Limit und ohne API-Schlüssel. Standortberechtigung erst auf ausdrückliche Aktion; keine Hintergrundortung. Portable, reine JS-Verbrauchslogik und REST-API ermöglichen spätere Flutter/iOS-Portierung. Flutter/Dart standen im Entwicklungsworkspace nicht zur Verfügung. Lokale Daten derzeit WebView-Speicher, noch kein SQLite.

Modell: kalibrierte Roll- und Luftwiderstandskräfte, relative Windkomponenten, Druck/Temperatur, Reifen/Fahrbahn, Masse, Dachbox/Anhänger (pauschale technische Annahmen), Steigung/Rekuperation sowie zeitabhängige HVAC-Nebenlast; Energie- und SOH-Akkubilanz. Referenzverbrauch muss zum eigenen Fahrzeug passen. Unbekannte CdA, Masse, Wirkungsgrad, Rekuperation und Heizlast sind Modellparameter, keine behaupteten Herstellerdaten. Szenarien +/- definierte Verbrauchsfaktoren, keine Konfidenzintervalle. Kein separat kalibriertes Kälte-Kapazitätsmodell, keine Akkuvorkonditionierung, keine Verkehrssimulation/gesetzlichen Geschwindigkeitslimits. Zeitplan berücksichtigt theoretische Ladezeiten iterativ (max. vier Durchläufe); Ladeleistung ist ein selbst gewählter Durchschnitt, keine Ladekurve. Eine volle Autobahngeschwindigkeit ist nicht automatisch ein rechtlich erlaubtes oder sicheres Tempo.

## Server auf NAS
```bash
cd backend
cp .env.example .env
# eigene lizenzierten API-Zugänge ausschließlich in .env eintragen
chmod 600 .env
docker compose up -d --build
curl http://127.0.0.1:8086/v1/health
```
Reverse Proxy (z.B. Nginx Proxy Manager) für Ihre HTTPS-Subdomain auf Port 8086 einrichten. Die Compose-Datei bindet nur an 127.0.0.1; falls Proxy in einem anderen Container läuft, eigenes privates Docker-Netzwerk oder ausschließlich interne Bind-Adresse konfigurieren (nicht direkt öffentlich exponieren). API-Zugang am Reverse Proxy vor Missbrauch sichern: Rate-Limits, Quoten/Budgetlimits, Protokollierung ohne Standortdaten, Anbieter-Limits. Das eingebaute einfache IP-Minutenlimit ist allein kein Produktionsschutz; hinter dem Reverse Proxy teilen sich Nutzer ggf. dessen IP. Keine öffentlichen Requests ohne Prüfung der Provider-Verträge. Vor kommerziellem Einsatz Datenschutztext/Impressum, Lizenzprüfung und Schutzkonfiguration erforderlich. Community, Konten und Zahlungen sind nicht aktiv.

Serverkatalog `backend/catalog.json` per Datei editierbar, read-only in Container montiert; App → Katalog aktualisieren. Unbekannte Fakten bleiben leer. Gaia EVDB (CC BY-SA 4.0), Quelle/Lizenz/Modifikationen siehe data/ATTRIBUTION.md und data/GAIA-LICENSE.txt; jeder Datensatz trägt Provenienz. Lizenztext ist in der App lesbar. Noch keine Administrationsoberfläche, kein PostgreSQL.
## Quellen
- Brand: [MIDNOX](https://midnox.de), öffentliches Logo der eigenen Marke, Schwarz #0e0e12, Türkis #20e4d4, Inter-Systemschrift-Fallback.
- BYD: [Dolphin Surf 2026](https://www.byd.com/de/konfiguration/dolphin-surf). Nominale Herstellerkapazität, WLTP und DC nur soweit veröffentlicht. Keine Annahme als Netto.
- Leapmotor: [T03](https://www.leapmotor.net/de-de/modelle/t03), [B10](https://www.leapmotor.net/de-de/models/b10). B10/C10 und zusätzliche BYD-Modelle mit einzelnen öffentlich veröffentlichten technischen Herstellerangaben; unbekanntes Netto bleibt offen. Gaia EVDB offen lizenziert (s.o.).
- [Open-Meteo Tarife](https://open-meteo.com/en/pricing) / [Nutzungsbedingungen](https://open-meteo.com/en/terms); der kostenlose gehostete Endpunkt ist nicht für kommerzielle Nutzung vorgesehen. Die App nutzt nur die kommerzielle Customer-API mit serverseitigem Schlüssel.
- [GraphHopper API](https://docs.graphhopper.com/openapi), [Custom Model](https://docs.graphhopper.com/guides/custom-model), OpenStreetMap-Mitwirkende.
- [Open Charge Map](https://openchargemap.org/site/develop/api) – API-Schlüssel, Quellen/Attribution und Lizenzbedingungen vor öffentlichem Betrieb prüfen. Daten sind keine Live-Verfügbarkeits- oder Preisinformation.
- [OSM-Tile-Policy](https://operations.osmfoundation.org/policies/tiles/); keine Nutzung öffentlicher OSM-Standardtiles aus dieser App.

## Build
Android SDK platforms/android-36, build-tools/36.0.0, JDK 17+, Node 20+, Python 3.12.
```bash
export ANDROID_HOME=/path/to/sdk
export EVRANGE_KEYSTORE_PATH=/private/release.p12
export EVRANGE_KEY_ALIAS=evrange
# EVRANGE_KEY_PASS sicher aus Secret-Manager als Umgebungsvariable setzen
node tests/model.test.js
node tests/catalog.test.js
python -m pip install -r backend/requirements.txt
python tests/backend_test.py
npm install --no-save playwright
npx playwright install chromium
node tests/ui.test.js
node tests/online-ui.test.js
tools/build_android.sh
```
Ausgabe `build/midnox-evrange-1.0.1.apk`. Signatur-SHA256: `ae3b2884d4490c3e99a3bc8d87ccb2a7def6d99d69992cc56b4e1d194c62be52`. Signierschlüssel privat sichern und dauerhaft wiederverwenden. Keine Schlüssel/Passwörter im Repository. Signaturwechsel macht Update unmöglich. GitHub Actions vorbereitete Secrets: EVRANGE_KEYSTORE_B64 (Base64 ohne Zeilenumbruch), EVRANGE_KEY_PASS, EVRANGE_KEY_ALIAS. AAB/Google Play, Tag und Release-Prozess folgen. 
## Tests / bekannte Grenzen
- JS-Modell: Referenzkalibrierung, Windrichtungen, Wärme, Höhenprofil, SOH, Akku-/Ladegrenzen, Wetterzeitfenster, 1.000 zufällige Energiebilanzen.
- Backend: Katalog, Ortsgrenzen, Segmentzerlegung, Fehler bei fehlenden Keys.
- UI Chromium: 320, 360, 800 und 1280 px, 5 Ansichten, Eingaben, Persistenz, Dark/Light, Offline-Fehler, Online-UI mit synthetischen Test-Fixtures. Keine Live-Provider-Verifikation ohne Zugang, kein Android-Geräte-/Emulatortest.
- APK kompiliert, Paket-ID und Signatur lokal verifiziert.
- Nicht fertig: komplette 1.0-Fahrzeugdatenbank/Kartenbasiskarte/Stationsoptimierung, vollständiges Wettermodell (Luftfeuchte, Strahlung, Böen werden geliefert, noch nicht vollständig modelliert), SQLite, Serverbetrieb, AAB, spätere Funktionen Fahrtenbuch, Statistik, Community, Live-Modus, Konto, Admin, Premium. Das ist eine Beta, keine fertige kommerzielle App.
