# MIDNOX Tiny City — illustrated isometric Godot beta 0.10.0

A separate native Godot 4.7.2 game for Android-based Fire TV and Android tablets.
This updates the previous native 3D beta in place, package `de.midnox.tinycity3d`;
the native save filename and schema remain unchanged. The separate WebView beta `de.midnox.tinycity` and its save remain untouched. No automatic
migration between these two different save formats.

- Illustrated 2D isometric world with original painted sprites, a continuous
  meadow texture, subtle water reflections, lively animals and active factory smoke.
  Smooth camera panning, rotation and zoom. Streamed tiles mean
  creative mode can continue beyond the initially visible map.
- Nine selectable starting eras, Discover and free-build modes, milestones,
  achievements, sixteen building types, eight independent production loops,
  resource collection, trade, research, clothing and a job.
- Ten animal species including cats, dogs, monkeys, birds, bees, sheep; training
  and same-species breeding. Five plant types with harvesting, growth, inherited
  traits and bee/bird dispersal. Original music and effects, independent toggles.
- Local JSON save (atomic replacement), no network requirement or monetization.
- Godot OpenGL Compatibility renderer; Android min SDK 24, target SDK 36;
  ARM 32/64-bit. Older Fire OS 5 and non-Android models are not supported.

## Controls

Remote/d-pad moves selection, OK opens the action list, d-pad/OK selects an
action. Back swaps action list and map. On tablets, touch a tile and choose an
action. Camera and audio controls in Einstellungen. A factory needs materials
and a free worker in Discover mode. Select it, start production and collect
finished goods from its local inventory.

## Build & test
Use Godot **4.7.2**, official matching export templates, Android build-tools
36.0.0, configured JDK/SDK and Python with Pillow. Desktop run:
`godot --path .`. Import first:
```
godot --headless --path . --editor --import --quit
godot --headless --path . --script res://tests/model_test.gd
godot --headless --path . -- --selftest
```
For a signed sideload APK, run `tools/build_android.sh`; it reads the private
keystore path, alias/password and Android SDK from environment variables. Never
commit signing secrets. The prebuilt-template TV patch adds optional touch,
faketouch and leanback features, Leanback launch intent and a 320×180 banner.
The build fails if the expected Godot manifest structure changes.

Headless game/model tests and APK signature/manifest verification do not replace
real device tests. Frame rate, visual rendering, remote key mapping and installation
on Fire TV Cube/Stick and tablets still require physical device testing. The MIDNOX Store listing is a beta; real device testing remains necessary. For Google Play later,
set up Gradle/AAB and official TV manifest resources with Play Console testing.

## Licenses
The Godot engine uses the MIT license: see LICENSE-GODOT.txt and
COPYRIGHT-GODOT.txt for its bundled third-party materials (also inside the app).
Game artwork and audio were made for MIDNOX Tiny City. See ART_SOURCES.md.

## Beta 0.5.0 – Families and caves

* Android back request is handled explicitly; a fixed Back button remains visible
  below the scrolling actions. Nested menus go back one level; the map can return
  safely to the main menu.
* Natural caves can be occupied in the Stone Age with 2 wood and 1 stone. Housing:
  cave 4 beds, hut 3, clay house 5. The first shelter is automatically the home;
  use another house's menu to move the family. Occupied homes cannot be demolished.
* Meet an adult partner with a warm home, two beds and 3 fruit; share time over
  separate game days, then plan a baby at relationship 3/3. 5 fruit and 2 wood
  plus an available bed, 3 days until birth. Children grow after 10 game days,
  then may work and move out to another home. Adults only count as workers.
* Old v0.4 saves migrate without resetting resources, map, eras or existing
  resident total; previous residents are retained as adult legacy villagers.
  Free-build mode has free resources but still respects room and relationship.

## Beta 0.6.0 – Living world

* Animals wander across nearby walkable tiles, with visible movement, turning
  and stride bounce. Tap a moving animal or select its original home tile.
* Build a four-wood fence around a tile; one animal per enclosure. It keeps the
  occupant safe and allows small movements inside. Unfenced animals may run
  away after 8 game days; any preexisting animals get 12 days on migration.
  A dog trained to trust 3/3 never runs away, even without a fence. The five-tick
  escape warning can be interrupted by a fence (or a loyal dog). The setting
  "Tiere können entlaufen" can disable this mechanic.
* Residents stroll near home; occasional original nonverbal village sounds
  and speech bubbles have a separate on/off setting.
* The existing "Liebe & Nachwuchs" action shows both adults walking together,
  a short visible embrace/cheek kiss with floating hearts at their home, then
  returns to independent motion. Existing baby prerequisites are unchanged.
* Old save schema remains compatible; positions, pens, grace timers and new
  settings are migrated and saved. No new Android package or signing key.

## Beta 0.7.0 – Grounded world
- 32 new illustrated movement poses for all six human variants and ten
  animal species; alternating stride and wing frames, facing by movement.
- Alpha-based contact pivots, tight ground shadows, no fake terrain ovals
  or vertical bob on walking creatures. Couples are depth-sorted on land.
- 16 original short resident voices with varying pitch and no consecutive
  repetition. Existing independent sound control is preserved.
- Same package, signing key and save schema as 0.6.0.

## Beta 0.8.0 – Outdoors
- Select a reachable water tile or adjacent shore, choose Angeln, craft a
  rod (2 wood, 1 stone), cast, wait for a bite and reel in 1–3 fish. The line,
  float and ripples are shown at the actual shoreline. No timed penalty.
- Collect water; water growing vegetable beds to accelerate growth and get
  extra produce. Harvest garden tiles repeatedly after regrowth. Fish can
  be cooked into meals at campfires. All supplies can be viewed and traded.
- Occasional wolf, boar and fox visits with illustrated animation and sounds.
  Observe or scare them away; no resident or pet can be hurt or killed.
  Campfires and loyal dogs repel them; visits can be disabled in Settings.
- Ground-projected garden beds and no artificial shadows under vegetation.
  Existing save fields and package remain unchanged.

## Beta 0.9.0 – Village life
- Tap a resident on a tablet, or choose a resident at the selected tile / from Dorfbewohner with the Fire TV remote.
- Individual profiles retain names, ages, moods, energy, work assignments and actual work results. Assign woodcutting, stone collecting, harvesting, fishing (with rod), rest or leisure; children play.
- Invite settlers into housing with free beds. Seniors use distinct illustrated sprites, and residents age naturally. On the founder's death another adult continues the village (or a new settler arrives); the village never ends.
- Build a cemetery and open its memorial book. Names, birth and death days, age, last profession and cause are preserved in the save. Graves recorded before a cemetery exists are assigned once one is built.
- 15 claimable quests with rewards, 8 extra achievements, 8 extra plants and 4 insect species with animated poses and nature effects.
- Natural lifespan can be toggled in the settings. The previous save schema/package and signing identity are retained. Old worlds acquire village profiles on load; residents receive a grace period before aging can cause deaths.
- Verified by model and headless scene/control self-tests; real Fire TV/Tablet rendering and installation still need a device test.

## Beta 0.10.0 – Landscape & construction
- Rounded, multi-band riverbanks: interpolated shore curves join adjacent water cells. The logical map and old worlds remain unchanged. Muted original detailed meadow texture, ferns, reed clusters, mossy stones.
- 11 upgradable building types (nine with three tiers, school/lab with two): housing capacity, production throughput/storage and garden harvest/regrowth actually improve. Six new decorations including a restful bench and glowing lantern; residents near decorated homes get a mood bonus. Cemetery upgrades preserve all records. Expanded markets offer fair 2-for-2 or 1-for-1 trades.
- A gentle 180-second visual cycle, warm dusk, moonlit night, lantern/campfire glow and fireflies; it does not alter the existing 12-second simulation day. Settings allow fixed day or fixed night.
- 18 total quests (three added) and four new achievements. Upgrade costs/era gates apply in discovery mode; free building still bypasses those costs.
- Upgrade through selected building > Gebäude ausbauen; decorate through an empty field > Dorf dekorieren. Same package/signature, original save format and migration defaults retained.
- Model and scene self-tests include all 15 shoreline configurations at four camera rotations, actual production/harvest/housing effects, cemetery and old-save migration. Physical Fire TV and tablet visual/install/performance test remains outstanding.

### Beta 0.11.0 – Dorfleben
- Freundschaft, Geschenke, Liebesbeziehungen und Hochzeiten für alle nicht verwandten Erwachsenen; Nachwuchs von weiteren Paaren mit gemeinsamem Wohnraum und reserviertem Bett. Charakterzüge, Erfahrung, Familienstammbuch und Dorfchronik einschließlich Abschied, Geburt, Geburtstag und Errungenschaften.
- Vier Jahreszeiten mit Bodenillustrationen, Sonnenschein, Wolken, Regen, Nebel, Schnee und Gewitterstimmung (deaktivierbar), Händlerbesuche und Dorffeste.
- Begehbare Wohn- und Arbeitsgebäude mit vier illustrierten Innenraumtypen, Schlafen, Mahlzeit und gebäudespezifischen Tätigkeiten. Animierte Holzarbeit, Kochen, Schlafen und Tanzen in zwei Kleidungsgruppen.
- Beleuchtung: Fackeln ab Feuerentdeckung; Ölschalen ab Bronzezeit, Öl-Laternen ab Mittelalter, Stromlampen erst in der Industriezeit. Die Epochen-Sperren gelten auch für freies Bauen. Unpassende alte Lampen werden beim Laden kostenlos ersetzt. Bestehende Paket-ID und Signatur bleiben unverändert.
- Fire-TV-Fernbedienung und Tablet-Touch; automatisierte Modell- und Godot-Szenentests, physische Geräteprüfung noch offen.

### Beta 0.12.0 – Überleben & große Bauwerke
- Epochengebundene Jagdausrüstung (9 Abstufungen); ausschließlich Wildjagd auf Wildschwein, Hirsch, Auerochse und Mammut. Große Tiere benötigen im Entdeckungsmodus mindestens zwei Erwachsene. Fleisch lässt sich zu Mahlzeiten verarbeiten; keine Gewaltdarstellungen. Tiere der Nacht (Eule, Fledermaus, Dachs, Igel) erscheinen nur nachts.
- Gemeinsame Nahrungsvorräte, Mahlzeiten aus Küchenlagern, Hungeranzeige, Verhungern mit dokumentierter Todesursache. Alle drei Spieltage eine Ration pro Person; sechs Spieltage Schonfrist bei Einführung, danach vier fehlende Rationen bis zum Tod. Freies Bauen bleibt hungerfrei, Hunger im Entdecken abschaltbar.
- Liebe erforschen: autonome Freundschaften, Flirts, Hochzeiten und Familiengründung bei ausreichenden Nahrungs- und Wohnraumvorräten, erwachsenen nicht verwandten Partnern; abschaltbar. Neue Kinder erhalten eine dem Elternalter entsprechende natürliche Lebenserwartung. Bestehende Grabdaten bleiben erhalten. Obdachlose Bewohner haben eigene feste Aufenthaltsanker.
- Friedhofsgrafiken aus Holz, Stein und Erde, vier Kapazitätsstufen 8/16/32/64. Letzte Stufe 3×3 Felder. Volle Anlagen lassen neue Grabdaten zunächst im Gedenkbuch; zusätzliche Grabplätze verteilen sie automatisch.
- Neun neue Gebäude: Langhaus, Getreidespeicher, Gasthaus, Industrie-Lagerhalle, Gemeinschaftszentrum, Öko-Wohnturm, Räucherkammer, Backstube, Holzwerkstatt. Sechs Großgebäude benötigen 2×2 bzw. 3×3 freie Felder; Bau- und Erweiterungsaufträge mit Zeit, Fortschrittsanzeige, speicherbarer Reservierung, Abbruch mit Erstattung und Bauarbeitern.
- Neue Tätigkeiten: Jagen, Nahrung sammeln, Wasser holen, Bauarbeit, Versorgung; neue Aufgaben und Errungenschaften. Vorhandene Grundfunktionen und Signatur unverändert. Physischer Gerätetest steht aus.

### Beta 0.13.0 – Landwirtschaft und Forschung
- Ab Jungsteinzeit: echte 2×2-Äcker, 12 epochengebundene Feldfrüchte, Aussaatzeiten, Feuchte, Fruchtbarkeit, Ernte mit Saatgutgewinn und Fruchtwechsel.
- Regenfässer, mit Fluss oder Brunnen verbundene Bewässerungsgräben, Kompost, Trockenspeicher, Wassermühle am Fluss und Gewächshaus für ganzjährigen Anbau. Ausbaubare Äcker und Gewächshäuser.
- Neue Ressourcen Gemüse, Hülsenfrüchte, Fasern, Kompost, Wintervorräte; haltbare Vorräte werden im Winter bevorzugt. Bewohnerberuf Landwirtschaft mit selbstständiger Aussaat, Bewässerung, Düngung und Ernte.
- 54 Technologien in sechs Zweigen, mit Erkenntnispunkten, Voraussetzungen, epochengerechten Freischaltungen und spielwirksamen Boni. Freier Baumodus ohne Kosten; Epochen bleiben historisch gestaffelt.
- 6 neue Aufgaben; 77 neue Errungenschaften. Alte Spielstände werden ergänzt, nicht ersetzt.
- Tests: `godot --headless --path . --script tests/farming_test.gd` sowie bisherige Modell- und UI-Selbsttests.

### Beta 0.14.0 – Bergbau, Höhlen und Metallurgie
- Natürliche Höhlen und Bergwerke öffnen eine eigene, begehbare 7×5-Kammer mit drei Ebenen, Nebel der Entdeckung und gemalten Felswänden. Steuerkreuz bewegt die Figur, OK öffnet die Aktionen, Touch wählt angrenzende Felder. Sicherer Rückweg jederzeit.
- 11 endliche Vorkommen (Feuerstein, Bruchstein, Kupfer-, Zinn-, Eisen- und Golderz, Steinkohle, Kristalle, Salz, Pilze und archäologische Funde), Fledermäuse und Höhlenwasser. Fundorte und Restmengen werden pro Höhle und Ebene gespeichert.
- Sechs epochengebundene Bergbauwerkzeuge und eine Höhlenfackel; tiefere Ebenen erfordern Licht, Werkzeug und passende Epoche. Bergwerke werden an unbewohnten natürlichen Höhleneingängen gebaut, können zweimal ausgebaut werden und bieten einen neuen Beruf Bergarbeiter mit wählbarem Förderziel.
- Kohlemeiler, Schmelzofen, Bronzegießerei, Eisenschmiede, Bergwerk und große Erzaufbereitung. Zwölf Produktionsrezepte (inkl. Rezeptwahl), echte Rohstoffe und separate Metallprodukte; beim Abholen von Kupfer, Bronze und Eisen entsteht zugleich der bisherige allgemeine Baurohstoff Metall. Die frühe vereinfachte Metallgewinnung benötigt nun Kupfererz statt beliebiger Steine.
- Siebter Forschungszweig Geologie/Bergbau, insgesamt 63 Technologien, 40 neue Errungenschaften und 8 neue Aufgaben. Vorhandene Spielstände werden ergänzt; Gebäude, Felder und Einwohner bleiben bestehen. 
- Neue automatische Tests: `tests/mining_test.gd` und `tests/mining_ui_test.gd`; Modell-, Landwirtschafts- und bisherige UI-Tests laufen weiter. 

### Beta 0.21.0 – Lebendiges Dorf

- Gedankenblasen über den Bewohnern: Arbeit (Axt, Spitzhacke, Hammer, Korb …), Müdigkeit, Hunger, schlechte Laune, Plaudern und Freude.
- Herzenswünsche: Bewohner wünschen sich Sitzbank, Blumen, Licht, Brunnen, ein Haustier, ein Gespräch, eine Mahlzeit oder ein Fest. Erfüllte Wünsche heben die Stimmung (Erfolge „Herzenswunsch“, „Wunschkonzert“); unerfüllte verfallen nach 6 Tagen.
- Tagesablauf: Nachts gehen Bewohner ohne laufende Arbeit nach Hause und schlafen drinnen; in der Freizeit spazieren sie über die Trampelpfade zu den Nachbarn.
- Arbeitsbewegung mit Staub bei Tätigkeiten ohne eigene Animation.
- Grafik: ausgetretene Trampelpfade zwischen Gebäuden, Höfe je Epoche (Erde, Pflaster, Platten) und Kontaktschatten – Gebäude stehen auf dem Boden.
- Der Weihnachtsschlitten fliegt jetzt in Farbe mit Rudolph, Sternenstaub und Schatten.

### Beta 0.22.0 – Handel & Jahreszeiten

- Marktplatz mit Münzen: Waren verkaufen und kaufen, Menge 1/5/10 pro Druck, Münzen in der Kopfzeile. Preise schwanken täglich und nach Jahreszeit (Winter: Essen und Brennholz teuer; Herbst: Ernte günstig). Täglich ein Angebot und eine gesuchte Ware; ein ausgebauter Markt zahlt mehr. Tauschen ohne Münzen bleibt erhalten.
- Händlerkarren: bringt drei seltene Angebote (Rohstoffe, ein Tier, Saatgut) für die Dauer des Besuchs.
- Jahreszeiten am Dorf: Schneehauben auf Dächern, Bäumen und Felsen (auch zur Weihnachtszeit), Rauch aus Schornsteinen im Herbst/Winter und abends, warme Fenster bei Nacht, Herbstlaub und Frühlingsblüten unter Bäumen, verschneite Pfade.
- Neue Erfolge „Markttag“ und „Kaufmann“.

### Beta 0.22.1 – Mehr Sicht aufs Dorf

- Beim Laufen über die Karte ist die rechte Aktionsleiste ausgeblendet; Feldname und OK-Aktion stehen unten in der Fußzeile. Mit OK/≡ erscheint die Leiste wie gewohnt.
- Zielkarte schmaler; die Anleitung erscheint nur 12 Sekunden bei einem neuen Ziel, danach bleibt nur die Überschrift.
- Kopf- und Fußzeile flacher, Karte mittiger.

### Beta 0.22.2 – Fehlerbehebung

- Ereignisse (z. B. Unwetter), die beim Laufen auftauchten, hatten keinen Fokus – das Spiel reagierte nicht mehr auf die Fernbedienung. Behoben.

### Beta 0.22.3 – Pflege

- Flüssiger: Der Boden (Wiese, Ufer, Höfe, Pfade, Felder) wird nur noch neu gezeichnet, wenn sich daran etwas ändert – bisher bei jedem Spieltakt einmal pro Sekunde.
- Steuerkreuz: Nach dem Wechsel eines Menüs zeigte „Zurück“ manchmal auf gelöschte Knöpfe; Hoch/Runter blieb dort hängen. Behoben.
- Markt: kürzere Preiszeilen mit ↑ teuer / ↓ günstig; Wunschliste zeigt „Name: Wunsch“.
- Werkzeuge: `tools/fuzz_remote.gd` (Zufalls-Fernbedienung, findet Hänger) und `tools/soak.gd` (Langzeitlauf über ein Spieljahr). Alte Spielstände (0.20) laden weiterhin.

### Beta 0.22.4

- Kurzes midnox.de-Intro beim Start (ca. 2 Sekunden, jede Taste überspringt es).

### Beta 0.23.0 – Dorfstufe, Wunder und Rückkehr-Bericht

- **Dorfstufe** (bis 40): Jedes Gebäude bringt Dorfpunkte in Wohnen, Versorgung, Handwerk und Schönheit; neue Gebäudearten zählen extra, doppelte immer weniger, Bewohner und Ausbau zählen mit. Fortschrittsbalken oben, Belohnung bei jeder Stufe, Dorffest bei jeder dritten. Für jede neue Epoche ist eine Mindest-Dorfstufe nötig (zeigt das Zielfeld an).
- **Neun Wunder der Epochen** (2×2): Ahnenfeuer, Steinkreis, Sternwarte, Fürstenburg, Amphitheater, Kathedrale, Bahnhof mit Uhrturm, Fernsehturm, Raumhafen. Fundament bauen, dann vier Bauabschnitte liefern – das Bauwerk wächst sichtbar aus dem Gerüst. Vollendet gibt es einen dauerhaften Bonus (z. B. schnelleres Wachstum, tägliche Rohstoffe, kürzere Bauzeiten, mehr Ruhm). Grafik: `tools/make_wonders.py` → `art/wonders.webp`.
- **Rückkehr-Bericht**: Nach mehr als 10 Minuten Pause zeigt „Willkommen zurück!“, was Bewohner, Tiere, Werkstätten und Wunder geschafft haben (höchstens 8 Stunden werden gezählt). Pflanzen und Gärten sind dann reif.
- **Spiel beenden**: Knopf im Hauptmenü, „Speichern & Spiel beenden“ unter Dorf & Übersicht, zweimal Zurück im Hauptmenü beendet das Spiel. Gespeichert wird immer vorher.
- Neue Übersicht: Dorf & Übersicht › Dorfstufe & Wunder.
- Tests: `tests/progress_test.gd`; Bildschirmfotos: `tools/shot_progress.gd`.
