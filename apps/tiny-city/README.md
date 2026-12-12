# MIDNOX Tiny City – From Stone to Future
**v0.1.0 – spielbarer Alpha-Prototyp** für Android-Tablets und Fire TV (Android-basiertes Fire OS).

Eine originale, gemütliche 2,5D-Isometrie, ohne Internet, Werbung, externe Assets oder Echtgeld. Die Android-App verwendet eine lokal gebündelte Canvas-Spielengine; derselbe Code funktioniert auf beiden Geräten. Keine Kopie eines bestehenden Spiels.

## Start und Spielsteuerung
- Fire TV: Steuerkreuz zur Navigation, OK zum Ausführen. Zurück wechselt zwischen Welt und Werkzeugleiste; Menü öffnet das Pausenmenü. Die Schaltfläche „◎ Welt“ fokussiert den Baucursor. Die Karte zentriert sich auf das ausgewählte Feld.
- Android-Tablet (Querformat): Feld antippen, Aktion wählen und **Ausführen** drücken. Wischen bewegt den Cursor, Pinch oder +/− zoomt; ↻ dreht die Ansicht. Auf älteren WebViews gibt es eine einfachere Tap-Steuerung.
- **Entdeckermodus:** Sammle auf Wald-, Fels- und Wildpflanzenfeldern. Entdecke erst Werkzeug, dann Feuer. Baue eine Urhütte und ernte eine reife Pflanze. Über die Chronik kannst du nach den jeweiligen Meilensteinen aufsteigen.
- **Unendlich bauen:** Alle Bauteile, Pflanzen und Tiere frei verfügbar; keine Baukosten und kein Geld verdienen. Die Landschaft wird prozedural und praktisch grenzenlos erzeugt. Auch Flüsse und Brücken sind möglich. Aktuell sind maximal 400 einzelne Pflanzen und 80 einzelne Tiere pro Spielstand simuliert, um die Last auf älteren Sticks zu begrenzen. Gebäude haben kein festes Limit.
- Wähle die Startepoche von Altsteinzeit bis Zukunft. Optional deaktivierbar: natürliche Vermehrung, Jahreszeiten-/Lichtwechsel und Epochenaufstieg.
- Tiere anfreunden, zweimal trainieren, danach sammeln sie regelmäßig Rohstoffe. Ein trainierter Affe benötigt einen reifen Baum in seiner Umgebung.
- Bienen beschleunigen Pflanzenwachstum; Bienen und Vögel fördern die natürliche Ausbreitung. Pflanzen reifen und können mehrfach geerntet werden.
- Zucht ab Jungsteinzeit (oder sofort im Kreativmodus): Aktion „Pflanzen kreuzen“ / „Tierzucht“ wählen. Erste und zweite Eltern derselben Art auswählen. Beide Pflanzen müssen reif, Tiere vertrauensvoll (mindestens 2/3) sein. Nachkommen erben variierende Werte (Pflanzen: Ertrag, Wachstum, Farbe; Tiere: Geschick, Tempo). Die Werte sind im Feldinfo sichtbar. Noch vereinfachtes Vererbungsmodell, keine artübergreifenden Hybride.
- Rohstoffe tauschen, Metall verarbeiten, ab Antike forschen; in der Moderne passende Kleidung aus Wolle und Bewerbung, danach tägliches Einkommen.
- 15 Errungenschaften, neun Epochen, zehn Tierarten, fünf Pflanzenarten, 15 Bauelemente. Bewohner sind derzeit kleine animierte Figuren; keine vollständige Einzelpersonen-Lebenssimulation.
- Autosave lokal, derzeit ein Welt-Slot pro Gerät; neue Welt ersetzt erst nach Bestätigung die bisherige. Keine Cloud-Anmeldung oder Synchronisierung.

## Bauen
JDK 17+, Android SDK platform 35 und build-tools 35.0.0:
```sh
ANDROID_HOME=/pfad/zum/android-sdk ./build.sh
```
Erzeugt `build/midnox-tiny-city.apk`. Standardmäßig wird ein lokaler Debug-Schlüssel verwendet, ausschließlich für Testinstallationen. Für einen dauerhaft updatefähigen Build eigene sichere, persistente Signierschlüssel außerhalb von Git nutzen und die Umgebungsvariablen MIDNOX_KEYSTORE, MIDNOX_KEYSTORE_PASS, MIDNOX_KEY_ALIAS und ggf. MIDNOX_KEY_PASS setzen. Kein Schlüssel wird mitgeliefert. Spätere Release-Schlüssel können von der Testsig unterscheiden; dann kann eine Neuinstallation notwendig sein (Spielstände vorher sichern).

Für ein späteres Android App Bundle (Google Play) ist zusätzlich ein Standard-Gradle-Projekt mit denselben Quellordnern enthalten. Mit kompatiblem Gradle und JDK z.B. `gradle bundleRelease`; dieser alternative Build wurde für 0.1 nicht ausgeführt. Release-Signierung, aktuelle Play-Anforderungen, Store-Metadaten und physische Gerätetests kommen vor Veröffentlichung.

## Tests
```sh
node tests/world.test.js
# Optional: Playwright + Chromium, per CHROME ausführbare Browserdatei angeben
node tests/ui.test.js
```
Game-Model-Tests und Browser-Oberflächentest sind reproduzierbar. Der Android-APK-Build mit aapt2/javac/d8 und Signaturprüfung war erfolgreich. Physische Fire-TV- und Android-Tablet-Installation stehen noch aus. Nicht als stabile Store-Version veröffentlichen.

## Nächste Ausbaustufen
- Weitere Gebäude und Produktionsketten, frei wählbare Berufe, Kleidungsstücke und Bewohner-Profile
- Sichtbar wandernde Tiere, personalisierte Namen, tierartspezifisches Verhalten, Kreuzungsvarianten
- Pflanzen- und Tierkatalog, differenziertere Forschung, Wetter, Musik, Geräusche, mehrere Welten und Save-Export
- Optimierung auf schwächeren Sticks, Übersetzungen, Play-AAB, dauerhafte Signierung und Store-Integration
