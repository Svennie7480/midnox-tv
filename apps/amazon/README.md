# midnox Partyspiele im Amazon Appstore (Fire OS)

Die Amazon-Ausgabe wird aus **demselben Quellcode** gebaut wie die midnox-Store-Ausgabe.
Die midnox-Store-Apps bleiben unverändert und komplett frei. Die Amazon-Ausgabe unterscheidet sich so:

| | midnox Store | Amazon Appstore |
|---|---|---|
| Paket-ID | `de.midnox.party` … | `de.midnox.party.fire` … (beide laufen parallel) |
| Kaufen | – (alles frei) | kostenlos + Vollversion per In-App-Kauf |
| targetSdk | wie bisher | 36 (Amazon-Pflicht für Fire OS 14/16), minSdk 22 |
| Bauen | `apps/<app>/build.sh` | `apps/amazon/build.sh <app>` |

So funktioniert die Sperre: Die Klasse `de.midnox.shop.Shop` (Amazon Appstore SDK 3.0.9) gibt es nur in der Amazon-Ausgabe.
Die Apps binden sie per Reflection ein. Fehlt sie (midnox Store), ist alles freigeschaltet.

## Was gratis ist und was die Vollversion bringt

| App | Gratis | Vollversion (SKU) | Preis |
|---|---|---|---|
| midnox Party | Reaktor, Buzzer-Battle, Kritzel-Klau | alle 10 Spiele – `de.midnox.party.vollversion` | 7,99 € |
| midnox Krimi-Abend | „Mord im Hotel Seeblick“ (Dinner) + „Vorhang“ (Detektiv) | alle 15 Fälle – `de.midnox.krimi.vollversion` | 4,99 € |
| midnox Kartentisch | Texas Hold’em | Mau-Mau + Blackjack – `de.midnox.karten.vollversion` | 2,99 € |
| midnox Quiz | alles, Party bis 3 Handys | Party bis 12 Handys – `de.midnox.quiz.vollversion` | 2,99 € |

Die SKUs und Notnagel-Preise stehen in `apps.conf`. Der echte Preis kommt beim Start aus dem Appstore.

## Ablauf zum Einreichen

1. **Entwicklerkonto** auf developer.amazon.com anlegen. Das ist kostenlos. Für Verkäufe brauchst du Bankverbindung und Steuer-Interview, das machst du selbst.
2. **App anlegen** (pro Spiel): *Apps & Services → Add New App → Android*, Name wie unten.
3. **Public Key holen:** In der App *Upload Your App File → View Public Key* öffnen und `AppstoreAuthenticationKey.pem` herunterladen.
   Die Datei als `apps/amazon/keys/<app>.pem` ablegen (oder mir schicken) und neu bauen: `sh apps/amazon/build.sh <app>`.
4. **In-App-Item anlegen:** *In-App Items → Add Single IAP → Entitlement*. Die SKU muss genau wie in der Tabelle oben heißen. Titel, Beschreibung und Preis findest du unten.
5. **APK hochladen** aus `apps/amazon/apk/`. Geräte: nur Fire TV (Fire OS). Amazon signiert neu, das ist in Ordnung.
6. **Store-Texte und Grafiken** aus `listing/<app>/` und dem Abschnitt unten eintragen.
7. **Zielgruppe & Inhalte:** keine Werbung, keine Standortdaten, keine Konten. Kartentisch: „simuliertes Glücksspiel“ ankreuzen (Spielgeld, kein Echtgeld).
8. **Datenschutzerklärung** als URL angeben (Text unten, z. B. als Seite auf midnox.de).
9. **Vor der Einreichung testen:** Amazon **App Tester** auf dem Fire TV installieren, `amazon.sdktester.json` mit dem Item laden (*In-App Items → JSON herunterladen*), die APK per adb installieren und den Kauf durchspielen. Danach die Live App Testing-Spur nutzen.

## Grafiken (`listing/<app>/`)

- `icon-512.png`, `icon-114.png`: Icons für Tablet und Website (Pflicht)
- `firetv-icon-1280x720.png`: Fire-TV-Kachel (Pflicht, ohne Transparenz)
- `background-1920x1080.jpg`: Fire-TV-Hintergrund
- `1-…png` bis `5-…png`: Screenshots 1920×1080 (3–10 sind Pflicht)
- **Quiz:** Die Screenshots fehlen noch. Das Quiz zeichnet nativ und lässt sich nur auf dem Gerät abfotografieren:
  `adb shell screencap -p /sdcard/s.png && adb pull /sdcard/s.png`

Grafiken neu erzeugen: `python3 listing/assets.py`

---

## Store-Texte

### midnox Party
- **Titel:** midnox Party – Partyspiele mit dem Handy
- **Kurzbeschreibung:** Der Fernseher ist das Spielbrett, jedes Handy der Controller: QR-Code scannen, Namen wählen, losspielen – bis zu 8 Spieler, ohne App-Installation bei den Gästen.
- **Beschreibung:**
  Die Spielesammlung für Partys, Familienabende und Spieleabende. Der Fernseher zeigt das Spiel, eure Handys sind die Controller. Einfach im selben WLAN den QR-Code scannen – die Gäste müssen nichts installieren.
  Zehn Spiele: Reaktor (wer ist am schnellsten?), Buzzer-Battle (Quiz), Kritzel-Klau (malen & raten), Schätzmeister, Wort-Bombe, Flaggen-Blitz, Flunkerei (Bluff-Antworten erfinden), Mal-Battle, Royale (Last Man Standing) und Blitzlicht (Foto-Aufgaben mit der Handykamera, anonym abstimmen, Diashow am Ende).
  Mit Bonusrunden, Soundeffekten, Musik und echtem Ansager. Punkte zählen über die ganze Party.
  Gratis spielbar: Reaktor, Buzzer-Battle und Kritzel-Klau. Die Vollversion schaltet alle zehn Spiele dauerhaft frei – einmal kaufen, keine Werbung, kein Abo.
- **Stichpunkte:** Handy als Controller, keine App für Gäste · Bis zu 8 Spieler · 10 Partyspiele auf Deutsch · Foto-Spiel mit der Handykamera · Keine Werbung, kein Abo
- **Suchbegriffe:** partyspiel, partyspiele, quiz, gesellschaftsspiel, familienspiel, spieleabend, multiplayer, handy controller, zeichnen raten, jackbox
- **In-App-Item:** Titel „Vollversion – alle 10 Spiele“ · Beschreibung „Schaltet alle zehn Partyspiele dauerhaft frei.“ · 7,99 €

### midnox Krimi-Abend
- **Titel:** midnox Krimi-Abend – Krimidinner für den Fernseher
- **Kurzbeschreibung:** Einer von euch ist der Mörder! Der Fernseher erzählt den Fall, jeder bekommt auf dem eigenen Handy eine geheime Rolle mit Alibi und Geheimnissen.
- **Beschreibung:**
  Das Krimidinner für zu Hause: Der Fernseher ist Erzähler und Spielleiter – mit eingesprochener Erzählerstimme, Regen, Gewitter und Spannungsmusik. Jeder Spieler bekommt per Handy eine geheime Rolle, verhört die anderen, sammelt Beweise und stimmt am Ende ab, wer der Täter ist.
  Krimi-Dinner für 4–6 Verdächtige (weitere Gäste ermitteln mit) oder Detektiv-Modus für 1–2 Spieler, allein, im Team oder im Duell.
  Keine App für die Gäste nötig: QR-Code scannen, fertig.
  Gratis: zwei komplette Fälle. Die Vollversion schaltet alle 15 Fälle dauerhaft frei – einmal kaufen, keine Werbung, kein Abo.
- **Stichpunkte:** Krimidinner ohne Vorbereitung · Geheime Rollen auf dem Handy · Erzählerstimme, Musik und Atmosphäre · 15 Fälle · Detektiv-Modus für 1–2 Spieler
- **Suchbegriffe:** krimidinner, krimi, mörderspiel, detektiv, rätsel, partyspiel, gesellschaftsspiel, spieleabend, rollenspiel, whodunit
- **In-App-Item:** Titel „Vollversion – alle 15 Fälle“ · Beschreibung „Schaltet alle Krimi-Fälle dauerhaft frei.“ · 4,99 €

### midnox Kartentisch
- **Titel:** midnox Kartentisch – Poker, Mau-Mau & Blackjack
- **Kurzbeschreibung:** Der Kartenabend für den Fernseher: Der TV ist der Spieltisch, deine Karten siehst nur du – verdeckt auf dem eigenen Handy.
- **Beschreibung:**
  Der Fernseher wird zum Spieltisch, jedes Handy zur verdeckten Kartenhand. QR-Code scannen, Namen wählen, Platz nehmen – ohne App-Installation bei den Mitspielern.
  Texas Hold’em mit Chips, Blinds und All-ins für 2–8 Spieler, Mau-Mau mit allen klassischen Regeln und Blackjack gegen die Bank.
  Gespielt wird ausschließlich mit Spielgeld. Es gibt keine Echtgeld-Einsätze und keine Gewinne.
  Gratis: Texas Hold’em. Die Vollversion schaltet Mau-Mau und Blackjack dauerhaft frei – einmal kaufen, keine Werbung.
- **Stichpunkte:** Handy als verdeckte Kartenhand · Poker für 2–8 Spieler · Mau-Mau und Blackjack · Nur Spielgeld · Keine Werbung
- **Suchbegriffe:** poker, texas holdem, mau mau, blackjack, kartenspiel, spieleabend, multiplayer, familienspiel
- **In-App-Item:** Titel „Vollversion – Mau-Mau & Blackjack“ · Beschreibung „Schaltet Mau-Mau und Blackjack dauerhaft frei.“ · 2,99 €
- **Altersfreigabe:** simuliertes Glücksspiel → Amazon stuft meist ab 16/18 ein.

### midnox Quiz
- **Titel:** midnox Quiz – Quizshow mit Handy-Buzzer
- **Kurzbeschreibung:** Quizshow für den Fernseher mit über 770 Fragen: 15 Fragen bis zur Million, Tages-Duell mit weltweiter Bestenliste und Party-Modus mit dem Handy als Buzzer.
- **Beschreibung:**
  Die große Quizshow fürs Wohnzimmer. Spiel dich mit Jokern und Sicherheitsstufen durch 15 Fragen bis zur Million, miss dich jeden Tag im Tages-Duell mit Spielern aus aller Welt oder fordere Freunde per Code heraus.
  Im Party-Modus sind eure Handys die Buzzer: klassisch, auf Zeit, mit Schätz- und Sortierfragen oder in zwei Teams.
  Über 770 Fragen aus vielen Kategorien, eigene Musik und Moderator.
  Gratis: alles, Party-Modus mit bis zu 3 Handys. Die Vollversion schaltet die Party für bis zu 12 Spieler frei – einmal kaufen, keine Werbung.
- **Stichpunkte:** Über 770 Quizfragen · 15 Fragen bis zur Million · Tägliches Duell mit Bestenliste · Party mit Handy-Buzzer · Keine Werbung
- **Suchbegriffe:** quiz, quizshow, wissen, millionär, trivia, partyspiel, buzzer, familienquiz
- **In-App-Item:** Titel „Vollversion – Party bis 12 Spieler“ · Beschreibung „Party-Modus für bis zu 12 Handys.“ · 2,99 €
- **Hinweis:** Der Spielmodus heißt in der App „Die Million“. In Store-Texten nicht mit „Wer wird Millionär“ werben (Marke von RTL/Sony).

---

## Datenschutzerklärung (Vorlage, z. B. midnox.de/datenschutz-apps)

> **Datenschutz – midnox Apps für Fire TV**
> Verantwortlich: Sven …, Anschrift …, E-Mail …
>
> **midnox Party, midnox Krimi-Abend, midnox Kartentisch:** Die Apps verbinden die Handys der Mitspieler ausschließlich über das eigene WLAN mit dem Fernseher. Spielernamen, Eingaben und – bei „Blitzlicht“ – Fotos werden nur im Arbeitsspeicher des Fernsehers verarbeitet. Sie verlassen das Heimnetz nicht und werden beim Beenden gelöscht. Es gibt keine Konten, keine Werbung und kein Tracking.
>
> **midnox Quiz:** Für Bestenliste, Tages-Duell, Herausforderungen und Gruppen sendet die App den gewählten Spielernamen, Punktzahl und Spielzeit sowie eine zufällig erzeugte App-Kennung (keine Geräte- oder Werbe-ID) an den Server von midnox.de. Neue Fragen lädt die App von GitHub. Dabei wird technisch bedingt die IP-Adresse übertragen. Weitere personenbezogene Daten werden nicht erhoben. Einträge löschen wir auf Anfrage per E-Mail.
>
> **Käufe:** In-App-Käufe werden vollständig von Amazon abgewickelt. Wir erhalten keine Zahlungsdaten.
