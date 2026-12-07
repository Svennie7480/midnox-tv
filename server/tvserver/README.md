# midnox TV-Server

Docker-App für den UGREEN NAS: eine eigene Senderliste mit Programmführer und Aufnahmen – für Emby, Jellyfin, midnox Media, midnox Live, TiviMate und VLC.

## Was er kann

- **Freie Sender** aus den Kodinerds-Listen: ARD, ZDF, 3sat, arte, phoenix, KiKA, die Dritten, Österreich & Schweiz, Lokalsender. Die Listen werden täglich aktualisiert, eine Kopie ist im Image dabei.
- **Telekom-Multicast** (MagentaTV am eigenen Anschluss, Adressen wie in der „Live TV“-Liste der FRITZ!Box, inkl. Source-Specific Multicast), solange die Telekom es noch ausstrahlt. Läuft **nur im Heimnetz**: externe Clients bekommen diese Sender gar nicht erst in die Liste, `/mc/…` antwortet von außen mit 403.
- **Eigene M3U-Listen** (Adresse oder Datei in `/config`), wahlweise nur fürs Heimnetz.
- **Eingebauter Programmführer**: das öffentliche TV-Programm von MagentaTV (rund 330 Sender, mit Bildern und Folgennummern) – Sender werden automatisch zugeordnet, unter „Sender“ lässt sich die Zuordnung ändern. Zusätzlich beliebige XMLTV-Quellen. Aktualisierung alle 6 Stunden.
- **Aufnahmen** per Klick im Programm, manuell („ab jetzt 60 Minuten“) oder als **Serienaufnahme** nach Titel. Gespeichert wird ohne Umwandeln als `.ts` mit `.nfo` – ein Ordner je Sendung, passend für Emby/Jellyfin.
- **Weboberfläche** im midnox-Stil mit Live-Player, Programm, Aufnahmen, Senderverwaltung (an/aus, umbenennen, sortieren per Ziehen).

## Installation auf dem UGREEN NAS

1. Ordner anlegen: `docker/midnox-tvserver` (Einstellungen) und `Aufnahmen`.
2. Docker → **Projekt** → **Erstellen** → Name `midnox-tvserver` → Inhalt von `docker-compose.yml` einfügen → Pfade anpassen, falls dein Volume anders heißt → **Starten**.
3. Im Browser `http://<IP-des-NAS>:8099` öffnen.

`network_mode: host` ist Absicht: Nur so kommt Multicast im Container an. Wenn Port 8099 belegt ist, `PORT` in der Compose-Datei ändern.

## Anbindung

| Wofür | Adresse |
|---|---|
| Senderliste (M3U) | `http://<NAS>:8099/playlist.m3u` |
| Programmführer | `http://<NAS>:8099/epg.xml` (oder `epg.xml.gz`) |
| Nur eine Gruppe | `http://<NAS>:8099/playlist.m3u?group=Hauptsender` |

**Emby:** Einstellungen → Live TV → TV-Quelle hinzufügen → *M3U Tuner* → Senderliste eintragen. Dann Programmführer hinzufügen → *XMLTV* → EPG-Adresse.
**Aufnahmen in Emby/midnox Media:** den Aufnahme-Ordner als Bibliothek (Typ *Heimvideos* oder *Gemischt*) hinzufügen.

## Programmführer-Quellen

Der eingebaute Programmführer ist ab Werk an. Sender ohne Treffer (z. B. reine Online-Sender) kann man unter Einstellungen → Programmführer mit zusätzlichen XMLTV-Adressen ergänzen (`.xml` oder `.xml.gz`). Die Sender-IDs der Kodinerds-Liste (z. B. `DasErste.de`, `ZDF.de`) passen zu den gängigen deutschen XMLTV-Quellen. Der Server ordnet zusätzlich über den Sendernamen zu. Wie viele Sender Programmdaten haben, steht direkt dort.

## Zugriff von außen

Im Heimnetz ist die Oberfläche ohne Anmeldung offen. Von außen (auch über einen Reverse-Proxy) geht sie nur mit Passwort – das setzt du unter Einstellungen → Zugriff. Senderliste und EPG sind von außen erreichbar, enthalten dann aber nur die freien Sender.

## Rechtliches

Der Server leitet nur frei empfangbare Streams weiter bzw. empfängt Multicast am eigenen Anschluss für den eigenen Haushalt. Er umgeht keine Verschlüsselung (DRM) und gibt Multicast-Sender nicht nach außen.
