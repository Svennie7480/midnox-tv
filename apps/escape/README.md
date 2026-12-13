# MIDNOX Escape — Beta 0.3.0

**Paket:** de.midnox.escape · **Store-ID:** midnox-escape · **Godot:** 4.7.2 stable · Fire TV / Android-Tablet, Querformat.

Sieben Kapitel: Sternwarte, Bibliothek, Gewächshaus, Kapitänskabine, Grabkammer, Berghütte und Raumstation. Je fünf Prüfstationen, mehrstufige Rätselpfade, Inventar, Hinweise, Zeit/Fehlversuche und Abschluss. Keine Zeitbegrenzung. OK öffnet die fokussierte Aktion, Zurück schließt die Detailansicht, Menü öffnet die Optionen. Alternativ direkt antippen. Alle Menüs sind per Steuerkreuz erreichbar.

## Beta 0.3.0
- Sechs neue Original-Raumgrafiken (Quelle und Prompt: ART_SOURCES.md), insgesamt sieben Kapitel mit 35 Prüfstationen.
- Kapitelauswahl mit Fortschritt/Abschluss, beliebige Reihenfolge, weitere Seiten für künftige Kapitel.
- Datengetriebene Rätseltypen: Sequenzen, Schalter, Drehregler, Zahlencodes und Auswahlfragen. Voraussetzungen und Hinweise pro Schritt.
- Save-Schema 3: unabhängige Spielstände pro Raum, Migration 0–2.
- Automatische Modell- und UI-Komplettdurchläufe für alle sieben Kapitel, falsche Lösungen, Abhängigkeiten, Layout, Texte und Migration.
- Musik, Tontest, Original-MIDNOX-Logo und TV-lesbare Dialoge aus Beta 0.2 bleiben erhalten.

## Entwicklung
- Ein Einstiegspunkt `project.godot`, zentraler Rätselzustand in `game_model.gd`, Inhalte in `content/rooms.json`.
- `godot --headless --path . --editor --import --quit`
- `godot --headless --path . --script tests/model_test.gd`
- `godot --headless --path . --script tests/ui_test.gd` (in temporärem XDG_DATA_HOME ausführen, da der Test einen Spielstand erzeugt).
- Save-Schema 3, Migration von 0, 1 und 2; separater Fortschritt, Zeit, Hinweise und Abschluss je Raum; unbekannte neuere Versionen werden nicht als gültiger Spielstand geladen.
- Edition-Schalter: midnox gratis, amazon kann Premium-Räume sperren. Alle sieben Räume sind im MIDNOX Store kostenlos. Amazon-Build: Sternwarte frei, sechs weitere Räume als Premium-Daten markiert; Amazon IAP/Entitlement ist noch nicht implementiert.

## Eine Build-Pipeline
`tools/build_android.sh midnox` oder `tools/build_android.sh amazon`. Godot-Release-Export direkt aus dem Quellcode, TV-Launcher-Metadaten im eben exportierten Paket, zipalign, Signatur und Zertifikats-/Manifest-Prüfung. Keine APK oder Signaturdatei eines anderen Spiels.
Für den Store können mit `tools/build_android.sh midnox armeabi-v7a` bzw. `tools/build_android.sh midnox arm64-v8a` zwei kleinere, direkt erzeugte APKs mit identischer Paket-ID, Version und Signatur gebaut werden. Der Katalog ersetzt `{abi}` automatisch durch die Gerätearchitektur. Standard bleibt der Universal-Build.

Android-SDK 36, Build Tools 36.0.0, Java, Godot 4.7.2 Exportvorlage und Python Pillow. Die gleiche Pipeline läuft in GitHub Actions. Secrets ESCAPE_KEYSTORE_B64, ESCAPE_KEY_ALIAS, ESCAPE_KEY_PASS. Keystore niemals ins Repository einchecken. Eine private Sicherung ist separat aufzubewahren.

Versionen auf main; Versionsnummer in project.godot / export_presets.cfg gemeinsam erhöhen. Ein Push geänderter Escape-Quellen auf main startet die automatisierte signierte MIDNOX-Veröffentlichung; manuelle Builds bleiben möglich. Der veröffentlichte Git-Tag verweist auf den gebauten Quellcode. Erst ein erfolgreicher signierter Build veröffentlicht eine Store-Zeile. Amazon wird als separates Artefakt erzeugt, nicht im midnox Store publiziert.

## Vor der nächsten Inhaltsversion
Echte Fire-TV- und Tablet-Proberunde: Menü/Zurück auf Geräten, Fokus, Schrift aus 3 m, Sound/Audio-Stumm, Unterbrechung/Weiterspielen, Dauer und Rätselverständnis. Automatische Tests ersetzen nicht diese Prüfung.
