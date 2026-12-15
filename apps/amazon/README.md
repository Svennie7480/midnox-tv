# midnox-Apps im Amazon Appstore (Fire OS)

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
Führerschein, Netz, Leitstelle, Arcade, Zoo und Pfote haben in ihrem Quellcode gar keine Sperre: `build.sh` setzt dort den Shop-Aufruf ein und hängt
`web/pro-<app>.js` (Gratis/Vollversion-Logik) in die `index.html`. Die Store-Ausgabe bleibt dadurch Byte für Byte gleich.

## Was gratis ist und was die Vollversion bringt

| App | Gratis | Vollversion (SKU) | Preis |
|---|---|---|---|
| midnox Party | Reaktor, Buzzer-Battle, Kritzel-Klau | alle 10 Spiele – `de.midnox.party.vollversion` | 7,99 € |
| midnox Krimi-Abend | „Mord im Hotel Seeblick“ (Dinner) + „Vorhang“ (Detektiv) | alle 15 Fälle – `de.midnox.krimi.vollversion` | 4,99 € |
| midnox Kartentisch | Texas Hold’em | Mau-Mau + Blackjack – `de.midnox.karten.vollversion` | 2,99 € |
| midnox Quiz | alles, Party bis 3 Handys | Party bis 12 Handys – `de.midnox.quiz.vollversion` | 2,99 € |
| midnox Führerschein | Gefahrenlehre, Vorfahrt, Verkehrszeichen + 1 Prüfungssimulation | alle 12 Themen, unbegrenzt Prüfungen – `de.midnox.fahrschule.vollversion` | 3,99 € |
| midnox Leitstelle | Lübeck mit allen Schichten | Hannover, Hamburg, München, Berlin – `de.midnox.leitstelle.vollversion` | 3,99 € |
| midnox Arcade | Neon Snake, Mauerbrecher, Memory-Duell, Minenfeld, Sudoku, Patience | alle 26 Spiele – `de.midnox.arcade.vollversion` | 2,99 € |
| midnox Zoo | Ziegen, Hirsche, Kängurus, Papageien, Pinguine, Eulen, Zebras + alle Stände, Deko, Gelände | alle 21 Tierarten und die 4 Häuser – `de.midnox.zoo.vollversion` | 3,99 € |
| midnox Pfote | Hund und Katze mit allen Spielen und Zubehör | Ente, Fuchs, Hase + Krone, Waldhütte, Strand, Weltall – `de.midnox.pfote.vollversion` | 1,99 € |
| midnox Escape | die 7 Einstiegsräume (Sternwarte bis Raumstation) | alle 49 Kapitel inkl. Kampagne und Bonuskapitel – `de.midnox.escape.vollversion` | 2,99 € |
| midnox Tiny City | Entdecken in Altsteinzeit und Jungsteinzeit | alle 9 Epochen bis zur Zukunft + Freies Bauen – `de.midnox.tinycity.vollversion` | 3,99 € |
| midnox Netz | die ersten 5 Städte (Timmendorf bis Travemünde) mit ihren Kampagnen-Aufträgen, Tageschallenge, Rangliste | alle 28 Städte und Spezialkarten, ganze Kampagne, Kreativmodus – `de.midnox.netz.vollversion` | 3,99 € |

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

Grafiken neu erzeugen: `python3 listing/assets.py` (Partyspiele) und `python3 listing/assets2.py` (Führerschein, Netz)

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

### midnox Führerschein
- **Titel:** midnox Führerschein – Theorie Klasse B üben
- **Kurzbeschreibung:** Übungsfragen zu allen Themen der Theorieprüfung Klasse B – mit gezeichneten Verkehrsszenen, allen Verkehrszeichen und Prüfungssimulation. Am Fernseher mit der Fernbedienung oder auf dem Tablet.
- **Beschreibung:**
  Lerne für die theoretische Führerscheinprüfung Klasse B – bequem auf dem Sofa oder unterwegs auf dem Tablet.
  Über 600 Übungsfragen zu allen 12 Themen von Gefahrenlehre über Vorfahrt bis Technik, dazu Kreuzungen mit Vorfahrt-Reihenfolge, Rechenaufgaben (Anhalteweg, Abstand) und alle Verkehrszeichen zum Nachschlagen.
  Karteikasten-Prinzip: Falsche Fragen kommen öfter, sichere seltener. Prüfungssimulation mit 30 Fragen und Fehlerpunkten wie in der echten Prüfung, Prüfungsreife-Anzeige, Tagesziel, Lernserie, gemerkte Fragen und Sprachausgabe.
  Hinweis: Die Fragen sind selbst geschrieben und gezeichnet – es ist nicht der amtliche Fragenkatalog der Prüforganisationen.
  Gratis: Gefahrenlehre, Vorfahrt, Verkehrszeichen und eine Prüfungssimulation. Die Vollversion schaltet alle Themen und beliebig viele Prüfungen frei – einmal kaufen, keine Werbung, kein Abo.
- **In-App-Item:** „Vollversion“ – Alle 12 Themen und unbegrenzt Prüfungssimulationen. – 3,99 €
- **Inhalte/Daten:** keine Gewalt usw.; keine personenbezogenen Daten. Die Sprachausgabe lädt Audiodateien von midnox.de (nur Abruf, keine Konten).

### midnox Netz
- **Titel:** midnox Netz – Bau das Busnetz deiner Stadt
- **Kurzbeschreibung:** Verbinde Haltestellen mit farbigen Buslinien, bevor die Stadt überläuft – 28 Städte von Timmendorfer Strand bis Venedig, Kampagne, Tageschallenge und Online-Rangliste.
- **Beschreibung:**
  Haltestellen tauchen auf, Fahrgäste wollen zu ihrer Form (●, ▲, ■ …) – und du baust mit farbigen Buslinien das Netz, das alle ans Ziel bringt. Über Flüsse brauchst du Brücken, jede Woche gibt es Verstärkung: neue Linien, Gelenkbusse, Umsteigeknoten.
  22 echte Städte von sehr leicht bis extrem – Lübeck, Hamburg, Kiel, Köln, München, Berlin, Amsterdam, Venedig und viele mehr – plus 6 Spezialkarten wie Weihnachtsdorf, Atlantis und Mondbasis.
  Kampagne mit 23 Aufträgen und bis zu drei Sternen, Ereignisse wie Fußballspiel und Weihnachtsmarkt, Wetter, Tag und Nacht, Betriebshof mit E-Bus, Doppeldecker und Stadtbahn, Kreativmodus ohne Game Over, Erfolge, tägliche Challenge mit Online-Bestenliste und Mitspielen per Handy.
  Am Fernseher komplett mit der Fernbedienung spielbar, auf dem Tablet per Antippen und Ziehen.
  Gratis: die ersten 5 Städte mit ihren Kampagnen-Aufträgen, Tageschallenge und Rangliste. Die Vollversion schaltet alle Städte, die ganze Kampagne und den Kreativmodus frei – einmal kaufen, keine Werbung, kein Abo.
- **In-App-Item:** „Vollversion“ – Alle 28 Städte, die ganze Kampagne und der Kreativmodus. – 3,99 €
- **Inhalte/Daten:** keine Gewalt usw.; Online-Rangliste: selbst gewählter Spielername und Punkte gehen an midnox.de (wie beim Quiz).

### midnox Leitstelle
- **Titel:** midnox Leitstelle – Busbetrieb am Fernseher
- **Kurzbeschreibung:** Du sitzt in der Verkehrsleitstelle: Busse umleiten, Verstärker schicken, Störungen lösen – von Lübeck bis Berlin, mit Funk, Meldungen und echtem Tagesverlauf.
- **Beschreibung:**
  Unfall auf der Strecke, Fahrer krank, Fußballspiel, Glatteis: In der midnox Leitstelle hältst du den Busverkehr einer ganzen Stadt am Laufen.
  Auf der Netzkarte siehst du jeden Bus live. Meldungen kommen per Funk – du entscheidest: Umleitung, Verstärker aus dem Betriebshof, Springer-Fahrer, Fahrgastinfo. Pünktlichkeit, Fahrgäste, Personal und Budget wollen im Gleichgewicht bleiben.
  5 Städte mit eigenen Liniennetzen – Lübeck, Hannover, Hamburg, München und Berlin – und 23 Schichten vom ruhigen Frühdienst bis zum Weihnachtsmarkt, mit bis zu drei Sternen, Rollen (Verkehrsmeister, Informationsdisponent oder beides), Sprachausgabe und Online-Bestenliste.
  Komplett mit der Fernbedienung spielbar.
  Gratis: Lübeck mit allen Schichten. Die Vollversion schaltet Hannover, Hamburg, München und Berlin frei – einmal kaufen, keine Werbung, kein Abo.
- **In-App-Item:** „Vollversion“ – Hannover, Hamburg, München und Berlin mit allen Schichten. – 3,99 €
- **Inhalte/Daten:** Unfälle nur als Text-Meldungen (keine Darstellung); Online-Bestenliste: Spielername und Punkte gehen an midnox.de.
- **Geräte:** nur Fire TV (keine Touch-Bedienung).

### midnox Arcade
- **Titel:** midnox Arcade – Retro-Spiele für den Fernseher
- **Kurzbeschreibung:** 26 Retro-Spiele im Neon-Look für die Fernbedienung: Snake, Mauerbrecher, Weltraum-Shooter, Flipper, Rennen, Sudoku, Patience und mehr – mit Online-Rekorden.
- **Beschreibung:**
  Die Spielhalle für dein Sofa: 26 Retro-Klassiker, neu gebaut im Synthwave-Neon-Look und komplett auf die Fernbedienung abgestimmt.
  Action: Neon Snake, Irrlicht, Mauerbrecher, Sternenfeuer, Entenweg, Asteroidenfeld, Neonflug, Neon-Rennen, Lichtrenner, Bombenleger, Flipper, Mondlandung, Paddle-Duell.
  Knobeln: Minenfeld, Zahlenfusion, Blasen, Juwelen, Kistenschieber, Sudoku, Wortraten, Farbcode, Tonfolge.
  Brett & Karten: Memory-Duell, Viererkette, Dame, Patience – teils auch zu zweit.
  Mit Musik, Soundeffekten, Rekorden auf dem Gerät und weltweiter Online-Bestenliste für jedes Spiel.
  Gratis: Neon Snake, Mauerbrecher, Memory-Duell, Minenfeld, Sudoku und Patience. Die Vollversion schaltet alle 26 Spiele frei – einmal kaufen, keine Werbung, kein Abo.
- **In-App-Item:** „Vollversion“ – Alle 26 Retro-Spiele. – 2,99 €
- **Inhalte/Daten:** Comic-Gewalt (Weltraum-Shooter, Bombenleger); Online-Bestenliste: Spielername und Punkte gehen an midnox.de.
- **Geräte:** nur Fire TV (keine Touch-Bedienung).
- **Amazon-Ausgabe:** ohne Blockfall, „Vier gewinnt“ heißt „Viererkette“ (Marken- und Nachbau-Risiko).

### midnox Zoo
- **Titel:** midnox Zoo – Bau deinen eigenen Tierpark
- **Kurzbeschreibung:** Gehege bauen, Tiere pflegen, Besucher glücklich machen: Vom kleinen Streichelzoo zur Zoo-Legende mit Elefanten, Pandas, Aquarium und Delfinarium.
- **Beschreibung:**
  Du startest mit einem kleinen Gelände, 15.000 € und ein paar Ziegen – und baust daraus den beliebtesten Zoo des Landes.
  21 Tierarten von Ziege bis Panda, dazu Schmetterlings- und Reptilienhaus, Aquarium und Delfinarium. Gehege ausbauen, Nachwuchs bekommen, Tierpfleger und Hausmeister einstellen.
  Besucher laufen echt durch deinen Park: Sie wollen Eis, Getränke, Souvenirs, Toiletten und saubere Wege. Du legst die Preise fest, kaufst Gelände dazu, nimmst Kredite auf und schaltest Werbung vom Flyer bis zum Fernsehspot.
  24 Ziele führen dich vom ersten Gehege bis zur Zoo-Legende mit fünf Sternen. Am Fernseher mit der Fernbedienung, auf dem Tablet per Antippen.
  Gratis: 7 Tierarten mit allen Ständen, Deko und Geländekauf. Die Vollversion schaltet alle 21 Tierarten und die 4 Häuser frei – einmal kaufen, keine Werbung, kein Abo.
- **In-App-Item:** „Vollversion“ – Alle 21 Tierarten, Schmetterlings- und Reptilienhaus, Aquarium und Delfinarium. – 3,99 €
- **Inhalte/Daten:** keine; die App sendet keine Daten (Spielstand nur auf dem Gerät). Zielgruppe: alle Altersgruppen.
- **Geräte:** Fire TV und Fire-Tablets.

### midnox Pfote
- **Titel:** midnox Pfote – Dein Haustier auf dem Fernseher
- **Kurzbeschreibung:** Adoptiere Hund, Katze, Ente, Fuchs oder Hase: füttern, streicheln, waschen, Tricks üben, Minispiele spielen und Zubehör kaufen – dein Tier lebt in Echtzeit weiter.
- **Beschreibung:**
  Such dir dein Haustier aus, gib ihm einen Namen – und kümmere dich um es. Hunger, Laune, Energie, Sauberkeit, Gesundheit und Liebe wollen im Blick behalten werden, auch wenn der Fernseher aus ist: Dein Tier lebt in Echtzeit weiter.
  Füttern (Napf, Obst, Leckerli, Kuchen …), streicheln, waschen, aufräumen, schlafen legen. Tricks wie Sitz, Pfote, Rolle und Tanzen per Pfeilfolge einüben.
  Minispiele: Leckerli-Regen (Achtung, Schokolade und Zwiebeln sind giftig für Tiere!) und Stöckchen werfen. Mit verdienten Münzen kaufst du Mützen, Brillen, Kopfhörer und neue Zimmer.
  Für Kinder und Erwachsene, ohne Werbung, ohne Internet. Am Fernseher mit der Fernbedienung, auf dem Tablet per Antippen.
  Gratis: Hund und Katze mit allen Spielen und dem normalen Zubehör. Die Vollversion bringt Ente, Fuchs und Hase sowie Krone, Waldhütte, Strand und Weltall – einmal kaufen, kein Abo.
- **In-App-Item:** „Vollversion“ – Ente, Fuchs und Hase sowie Krone, Waldhütte, Strand und Weltall. – 1,99 €
- **Inhalte/Daten:** keine; sendet keine Daten. Zielgruppe: alle Altersgruppen (bei Kinder-Zielgruppe gelten Amazons Kinder-Regeln für In-App-Käufe – Kauf nur über Amazons eigene Kindersicherung).
- **Geräte:** Fire TV und Fire-Tablets.

### midnox Escape
- **Titel:** midnox Escape – Escape Room für den Fernseher
- **Kurzbeschreibung:** 49 Escape-Rooms mit über 360 Rätselstationen: Untersuche Gegenstände, kombiniere Hinweise, knacke Schlösser und entkomme – bequem mit der Fernbedienung.
- **Beschreibung:**
  Das Escape-Room-Spiel fürs Wohnzimmer. Jeder Raum ist ein großes, detailreiches Bild: Steuere mit der Fernbedienung von Gegenstand zu Gegenstand, untersuche Schreibtische, Uhren und Truhen, sammle Werkzeuge und setze sie im Raum ein.
  Über 360 Rätselstationen: Zahlenschlösser, Logik- und Chiffrenrätsel, Licht-, Klang- und Elektrikrätsel, Schiebe- und Labyrinthpuzzles, Getriebe, Ventile und Takträtsel. Dazu verbundene Zimmer, verborgene Fächer, sechs Geheimsiegel für zwei Bonuskapitel und die achtteilige Kampagne „Das verlorene Vermächtnis“ mit zwei Pfaden.
  Gestaffelte Hinweise, wenn du nicht weiterkommst, drei Spielmodi, 108 Erfolge, Statistiken und persönliche Bestzeiten. Spielt komplett offline. Auf dem Fire-Tablet einfach antippen.
  Gratis: die sieben Einstiegsräume. Die Vollversion schaltet alle 49 Kapitel dauerhaft frei – einmal kaufen, keine Werbung, kein Abo.
- **Stichpunkte:** 49 Escape-Rooms · Über 360 Rätsel · Bedienung mit der Fernbedienung · Kampagne mit zwei Pfaden · Offline, keine Werbung
- **Suchbegriffe:** escape room, escape game, rätsel, puzzle, rätselspiel, point and click, adventure, knobeln, logik, exit
- **In-App-Item:** Titel „Vollversion – alle 49 Kapitel“ · Beschreibung „Schaltet alle Escape-Rooms, die Bonuskapitel und die Kampagne dauerhaft frei.“ · 2,99 €
- **Inhalte/Daten:** keine; sendet keine Daten, Spielstände nur lokal. Zielgruppe: ab 6 Jahren (keine Gewalt).
- **Geräte:** Fire TV und Fire-Tablets. **Paket:** `de.midnox.escape.fire`. Bauen: GitHub Actions → „MIDNOX Escape — source build“ mit Edition `amazon` (braucht `keys/escape.pem`), Grafiken in `listing/escape/`.

### midnox Tiny City
- **Titel:** midnox Tiny City – Aufbauspiel von der Steinzeit bis zur Zukunft
- **Kurzbeschreibung:** Gemütliches Aufbauspiel für den Fernseher: Gründe ein Dorf in der Steinzeit, kümmere dich um deine Bewohner und führe es durch neun Epochen bis in die Zukunft.
- **Beschreibung:**
  Du beginnst allein an einer Höhle: Früchte sammeln, Steinwerkzeug bauen, ein Lagerfeuer entzünden. Bald ziehen Bewohner zu, es entstehen Hütten, Felder und ein Marktplatz – und Epoche für Epoche wächst daraus eine Stadt.
  Jeder Bewohner hat Namen, Beruf, Stimmung und eigene Wünsche: Eine Sitzbank vor dem Haus, ein Haustier oder einfach ein Gespräch mit dir. Sie gehen zur Arbeit, plaudern mit den Nachbarn und kehren abends heim, wenn die Fenster leuchten.
  48 Gebäude, Felder mit 12 Feldfrüchten, Tiere, Bergbau, ein Technologiebaum mit 63 Entdeckungen, ein Marktplatz mit Preisen je nach Jahreszeit und Händlerkarren mit seltenen Waren. Frühling, Sommer, Herbst und Winter verändern das Dorf sichtbar – mit Schnee auf den Dächern und Laub auf den Wegen.
  Keine Zeitnot, keine Pflicht zum Geldverdienen: Spiel in deinem Tempo, komplett offline, bequem mit der Fernbedienung oder per Touch auf dem Fire-Tablet.
  Gratis: Altsteinzeit und Jungsteinzeit im Modus „Entdecken“. Die Vollversion schaltet alle neun Epochen bis zur Zukunft und den Modus „Freies Bauen“ dauerhaft frei – einmal kaufen, keine Werbung, kein Abo.
- **Stichpunkte:** 9 Epochen von der Steinzeit bis zur Zukunft · Bewohner mit Berufen, Stimmung und Wünschen · Jahreszeiten, Markt und Händler · 178 Erfolge · Offline, keine Werbung
- **Suchbegriffe:** aufbauspiel, städtebau, siedlung, dorf, simulation, steinzeit, epochen, wirtschaft, gemütlich, cozy, strategie, familie
- **In-App-Item:** Titel „Vollversion – alle Epochen“ · Beschreibung „Schaltet alle neun Epochen bis zur Zukunft und den Modus Freies Bauen dauerhaft frei.“ · 3,99 €
- **Inhalte/Daten:** keine Konten, keine Werbung, sendet keine Daten; Spielstand nur lokal. Altersfreigabe: „Cartoon-Gewalt: mild“ (Wölfe, Jagd auf Wild, keine Darstellung von Blut). Zielgruppe: ab 6 Jahren.
- **Geräte:** Fire TV (Fire OS) und Fire-Tablets. **Paket:** `de.midnox.tinycity3d.fire`. Bauen (Quellcode auf `dev/tiny-city-claude`, `apps/tiny-city/godot-game`): `AMAZON_DIR=<repo>/apps/amazon tools/build_android.sh amazon` (braucht `keys/tinycity.pem`), Grafiken in `listing/tinycity/`.

## Nicht für den Verkauf geeignet
- **Hitster, Musik-Quiz:** Hörproben über die Deezer-Schnittstelle, die nur nicht-kommerziell genutzt werden darf.
- **Retro:** Snes9x darf nicht kommerziell vertrieben werden.
- **Preise:** lebt von eingesammelten Händler-Angeboten.
- **Live:** IPTV-Player lehnt Amazon in der Regel ab.
- **Maus:** braucht einen Bedienungshilfen-Dienst, den Amazon nur eng zulässt.
- **Rezepte:** übernimmt Rezepte von Chefkoch & Co. – Grauzone.
- **Tools:** Speedtest und IP-Abfrage über Cloudflare/ipinfo ohne Vertrag; „Aufräumen/Beschleunigen“-Apps sieht Amazon kritisch.
- **Infoscreen:** rechtlich möglich, aber als Geschäftskunden-Dienst mit Hosting auf midnox.de (AGB, Auftragsverarbeitung, laufende Serverkosten) – nicht per Einmalkauf.

## Datenschutzerklärung (Vorlage, z. B. midnox.de/datenschutz-apps)

> **Datenschutz – midnox Apps für Fire TV**
> Verantwortlich: Sven …, Anschrift …, E-Mail …
>
> **midnox Party, midnox Krimi-Abend, midnox Kartentisch:** Die Apps verbinden die Handys der Mitspieler ausschließlich über das eigene WLAN mit dem Fernseher. Spielernamen, Eingaben und – bei „Blitzlicht“ – Fotos werden nur im Arbeitsspeicher des Fernsehers verarbeitet. Sie verlassen das Heimnetz nicht und werden beim Beenden gelöscht. Es gibt keine Konten, keine Werbung und kein Tracking.
>
> **midnox Quiz:** Für Bestenliste, Tages-Duell, Herausforderungen und Gruppen sendet die App den gewählten Spielernamen, Punktzahl und Spielzeit sowie eine zufällig erzeugte App-Kennung (keine Geräte- oder Werbe-ID) an den Server von midnox.de. Neue Fragen lädt die App von GitHub. Dabei wird technisch bedingt die IP-Adresse übertragen. Weitere personenbezogene Daten werden nicht erhoben. Einträge löschen wir auf Anfrage per E-Mail.
>
> **midnox Escape:** Das Spiel läuft vollständig offline. Spielstände, Erfolge und Bestzeiten werden nur auf dem Gerät gespeichert. Es werden keine Daten gesendet, es gibt keine Konten, keine Werbung und kein Tracking.
>
> **Käufe:** In-App-Käufe werden vollständig von Amazon abgewickelt. Wir erhalten keine Zahlungsdaten.
