# MIDNOX Escape — Beta 0.2.0

**Paket:** de.midnox.escape · **Store-ID:** midnox-escape · **Godot:** 4.7.2 stable · Fire TV / Android-Tablet, Querformat.

Die verschlossene Sternwarte: fünf Gegenstände, mehrstufiger Rätselpfad, Inventar, Hinweise, Zeit/Fehlversuche und Abschluss. Keine Zeitbegrenzung. OK öffnet die fokussierte Aktion, Zurück schließt die Detailansicht, Menü öffnet die Optionen. Alternativ direkt antippen. Alle Menüs sind per Steuerkreuz erreichbar.

## Beta 0.2.0
- Feste TV-sichere Text- und Bedienflächen, keine Text/Objekt-Überlagerung. Große Schrift, klarer Fokus, Objektmarker in der Raumgrafik.
- Original midnox.de Logo beim Booten und im Titelbild; neue 48-Sekunden-Musikschleife und acht hörbare Klänge. Tontest im Titel und Menü, separate Musik-/Effektschalter.
- Automatische Layoutprüfung sämtlicher Dialoge, Mindestschriftgrößen, Textlängen und Überlagerungen; Tests für Audio-Start und Spielstandmigration.

## Entwicklung
- Ein Einstiegspunkt `project.godot`, zentraler Rätselzustand in `game_model.gd`, Inhalte in `content/rooms.json`.
- `godot --headless --path . --editor --import --quit`
- `godot --headless --path . --script tests/model_test.gd`
- `godot --headless --path . --script tests/ui_test.gd` (in temporärem XDG_DATA_HOME ausführen, da der Test einen Spielstand erzeugt).
- Save-Schema 2, Migration von 0 und 1 (Musik und Effekte getrennt); unbekannte neuere Versionen werden nicht als gültiger Spielstand geladen.
- Edition-Schalter: midnox gratis, amazon kann Premium-Räume sperren. Beta 0.2 hat weiterhin einen gratis Raum; Amazon IAP/Entitlement ist noch nicht implementiert.

## Eine Build-Pipeline
`tools/build_android.sh midnox` oder `tools/build_android.sh amazon`. Godot-Release-Export direkt aus dem Quellcode, TV-Launcher-Metadaten im eben exportierten Paket, zipalign, Signatur und Zertifikats-/Manifest-Prüfung. Keine APK oder Signaturdatei eines anderen Spiels.
Android-SDK 36, Build Tools 36.0.0, Java, Godot 4.7.2 Exportvorlage und Python Pillow. Die gleiche Pipeline läuft in GitHub Actions. Secrets ESCAPE_KEYSTORE_B64, ESCAPE_KEY_ALIAS, ESCAPE_KEY_PASS. Keystore niemals ins Repository einchecken. Eine private Sicherung ist separat aufzubewahren.

Versionen auf main; Versionsnummer in project.godot / export_presets.cfg gemeinsam erhöhen. Bei einem Push der Escape-Quellen auf main wird die neue Version automatisch gebaut und signiert. Manuell kann der Workflow ebenfalls gestartet werden. Der veröffentlichte Git-Tag verweist auf den gebauten Quellcode. Erst ein erfolgreicher signierter Build veröffentlicht eine Store-Zeile. Amazon wird als separates Artefakt erzeugt, nicht im midnox Store publiziert.

## Vor der nächsten Inhaltsversion
Echte Fire-TV- und Tablet-Proberunde: Menü/Zurück auf Geräten, Fokus, Schrift aus 3 m, Sound/Audio-Stumm, Unterbrechung/Weiterspielen, Dauer und Rätselverständnis. Automatische Tests ersetzen nicht diese Prüfung.
