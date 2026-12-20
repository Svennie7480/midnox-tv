# Changelog
## 1.0.1 – Glass Edition & Setup (2026-12-20)
- Dreistufiger Einrichtungsassistent, Such-/Herstellerfilter, Wiederaufruf in Einstellungen und Garage.
- Glas-Design, Reichweitenring, schwebende Navigation, vereinfachtes Dashboard, Dark/Light.
- 336 Varianten von 46 Marken offline: 320 quellenbelegte, upstream-verifizierte Gaia-EVDB-Sätze unter CC BY-SA 4.0 plus 16 einzelne Herstellerdatensätze; 322 mit expliziter Nettokapazität in der jeweiligen Quelle. Schätzungen werden angezeigt und aktiv bestätigt.
- Bestehende Fahrzeugprofile bleiben beim Update erhalten. Tests zu Migration, Assistent und Katalog.
- Keine neue Live-Datenbereitstellung; Backend bleibt erforderlich.

## 1.0.0 – Android beta (2026-12-20)
- MIDNOX-Markenlogo, dunkles und helles responsives Layout; Übersicht, Rechner, Route, Garage, Einstellungen.
- Offline-Physikmodell, Akku- und Ladesimulation, drei Szenarien, Geschwindigkeitsvergleich, Kostenwert.
- Lokale Fahrzeugprofile, kleiner quellengekennzeichneter Fahrzeugkatalog und Aktualisierung über REST.
- Backend-Adapter GraphHopper, kommerzielle Open-Meteo Customer-API, Open Charge Map. GPS auf Anforderung, Routenlinien-Canvas, Wetter-Zeitmodell und Kandidaten-Suche entlang rechnerischer Ladeabschnitte.
- Eigene Paket-ID/Signatur; automatisierte Modell-, Backend- und UI-Tests.
- Einschränkungen siehe README; fehlende Live-Zugänge und Gerätetest. Keine produktive Freigabe.
