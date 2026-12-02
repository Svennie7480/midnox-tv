// midnox Netz – weitere Städte + gemeinsamer Karten-Renderer
'use strict';
Object.assign(MAPS, {
  kiel: {
    name: 'Kiel', sub: 'Förde, Hörn und Nord-Ostsee-Kanal – Ost- und Westufer verbinden', level: 'Schwer', bridges: 3, lines: 3, buses: 3, spawnMul: 1.1, overT: 34,
    center: { x: 960, y: 600 },
    water: [
      { name: 'Kieler Förde', w: 170, pts: [[1920, 96], [1640, 230], [1400, 380], [1210, 560], [1080, 720], [1020, 820]] },
      { name: '', w: 86, pts: [[1060, 760], [990, 860], [930, 960]] },
      { name: 'Nord-Ostsee-Kanal', w: 44, pts: [[0, 330], [400, 300], [800, 262], [1150, 250], [1450, 300]] },
    ],
    lakes: [],
    roads: [{ pts: [[700, 860], [760, 560], [800, 380]], w: 8, a: 0.10 }, { pts: [[1010, 640], [1180, 470], [1330, 330]], w: 6, a: 0.09 }],
    landmarks: [
      { n: 'Rathaus', x: 720, y: 660, type: 0, day: 0, icon: 'rathaus_kiel' },
      { n: 'Hauptbahnhof', x: 790, y: 915, type: 2, day: 0, icon: 'bahnhof' },
      { n: 'Kieler Schloss', x: 900, y: 540, type: 1, day: 0, icon: 'schloss_kiel' },
      { n: 'Holtenauer Schleuse', x: 1070, y: 345, type: 3, day: 4, icon: 'schleuse' },
      { n: 'Leuchtturm Friedrichsort', x: 1420, y: 170, type: 4, day: 6, icon: 'leuchtturm' },
      { n: 'Marine-Ehrenmal Laboe', x: 1810, y: 380, type: 0, day: 8, icon: 'ehrenmal' },
    ],
    anim: [
      { k: 'boat', kind: 'faehre', pts: [[1090, 700], [1700, 205]], sp: 22 },
      { k: 'boat', kind: 'segel', pts: [[1300, 470], [1520, 330]], sp: 14 },
      { k: 'boat', kind: 'segel', pts: [[1480, 270], [1760, 150]], sp: 11 },
      { k: 'boat', kind: 'kahn', pts: [[150, 318], [1100, 252]], sp: 16 },
      { k: 'beam', x: 1420, y: 50 },
    ],
  },
  hannover: {
    name: 'Hannover-Nordstadt', sub: 'Engelbosteler Damm, Klagesmarkt, Leine, Kanal und die Bahn mitten durchs Viertel', level: 'Schwer', bridges: 3, lines: 3, buses: 3, spawnMul: 1.15, overT: 34,
    center: { x: 930, y: 580 },
    water: [
      { name: 'Leine', w: 48, pts: [[330, 1080], [350, 920], [300, 780], [350, 640], [310, 500], [360, 360], [320, 220], [370, 96]] },
      { name: 'Mittellandkanal', w: 40, pts: [[0, 205], [500, 190], [1000, 200], [1500, 180], [1920, 190]] },
    ],
    lakes: [{ name: 'Nordhafen', x: 1250, y: 236, rx: 110, ry: 22 }],
    rails: [{ name: 'Bahn', w: 28, pts: [[1920, 960], [1660, 905], [1460, 760], [1330, 580], [1270, 400], [1240, 96]] }, { name: 'Bahn', w: 22, pts: [[1660, 905], [1560, 1080]] }],
    parks: [
      { name: 'Welfengarten', style: 'wald', pts: [[430, 760], [650, 730], [760, 800], [760, 930], [600, 960], [440, 940]] },
      { name: 'Georgengarten', style: 'wald', pts: [[392, 330], [560, 320], [600, 520], [560, 650], [410, 660]] },
    ],
    roads: [{ pts: [[900, 960], [900, 600], [880, 230]], w: 10, a: 0.12, name: 'Engelbosteler Damm' }, { pts: [[620, 500], [1250, 470]], w: 6, a: 0.08, name: 'Haltenhoffstraße' }, { pts: [[770, 700], [1300, 690]], w: 6, a: 0.08 }, { pts: [[1090, 870], [1480, 900]], w: 7, a: 0.09, name: 'Kurt-Schumacher-Straße' }],
    landmarks: [
      { n: 'Welfenschloss', x: 600, y: 860, type: 2, day: 0, icon: 'welfenschloss' },
      { n: 'Christuskirche', x: 1000, y: 560, type: 0, day: 0, icon: 'christuskirche' },
      { n: 'Hauptbahnhof', x: 1520, y: 905, type: 1, day: 0, icon: 'hbf_hannover' },
      { n: 'Lutherkirche', x: 790, y: 390, type: 1, day: 3, icon: 'lutherkirche' },
      { n: 'Nordhafen', x: 1110, y: 305, type: 3, day: 5, icon: 'hafen' },
      { n: 'Conti-Campus', x: 465, y: 895, type: 4, day: 7, icon: 'hochhaus' },
      { n: 'Bahnhof Nordstadt', x: 1215, y: 590, type: 0, day: 9, icon: 'sbahn' },
      { n: 'Klagesmarkt', x: 1090, y: 870, type: 2, day: 1, icon: 'klagesmarkt' },
      { n: 'Engelbosteler Damm', x: 905, y: 725, type: 4, day: 2, icon: 'engelbosteler' },
      { n: 'Schule auf dem Loh', x: 690, y: 600, type: 1, day: 6, icon: 'schule' },
    ],
    anim: [{ k: 'boat', kind: 'kahn', pts: [[60, 202], [1150, 196]], sp: 12 }],
  },
  herrenhausen: {
    name: 'Herrenhausen', sub: 'Großer Garten mit Graft, Berggarten, Georgengarten und Leine', level: 'Sehr schwer', bridges: 3, lines: 3, buses: 3, spawnMul: 1.2, overT: 30,
    center: { x: 900, y: 600 },
    water: [
      { name: 'Leine', w: 56, pts: [[140, 1080], [210, 900], [170, 720], [230, 540], [190, 360], [250, 200], [220, 96]] },
      { name: 'Graft', w: 22, sharp: true, pts: [[560, 360], [560, 880], [960, 880], [960, 360]] },
    ],
    lakes: [{ name: '', x: 1265, y: 600, rx: 80, ry: 24 }],
    parks: [
      { name: 'Großer Garten', style: 'barock', pts: [[575, 372], [945, 372], [945, 866], [575, 866]] },
      { name: 'Berggarten', style: 'wald', pts: [[590, 125], [930, 125], [930, 300], [590, 300]] },
      { name: 'Georgengarten', style: 'wald', pts: [[1010, 340], [1390, 300], [1560, 520], [1520, 860], [1120, 900], [1010, 640]] },
    ],
    roads: [{ pts: [[985, 405], [1600, 870]], w: 9, a: 0.13, trees: true, name: 'Herrenhäuser Allee' }, { pts: [[960, 340], [1500, 240]], w: 6, a: 0.08 }],
    landmarks: [
      { n: 'Schloss Herrenhausen', x: 760, y: 345, type: 0, day: 0, icon: 'schloss_herrenhausen' },
      { n: 'Große Fontäne', x: 760, y: 760, type: 1, day: 0, icon: 'fontaene' },
      { n: 'Welfenschloss', x: 1680, y: 880, type: 2, day: 0, icon: 'welfenschloss' },
      { n: 'Berggarten', x: 760, y: 200, type: 3, day: 3, icon: 'glashaus' },
      { n: 'Wilhelm-Busch-Museum', x: 1180, y: 430, type: 4, day: 5, icon: 'villa' },
      { n: 'Galerie Herrenhausen', x: 1060, y: 300, type: 1, day: 7, icon: 'orangerie' },
      { n: 'Leibniztempel', x: 1400, y: 720, type: 0, day: 9, icon: 'tempel' },
    ],
    anim: [{ k: 'fontaene', x: 760, y: 726, h: 130 }],
  },
  koeln: {
    name: 'Köln', sub: 'Dom, Rhein und Hohenzollernbrücke – Altstadt gegen Deutz', level: 'Schwer', bridges: 3, lines: 3, buses: 3, spawnMul: 1.15, overT: 34,
    center: { x: 1080, y: 600 },
    water: [{ name: 'Rhein', w: 130, pts: [[1240, 1080], [1180, 880], [1150, 700], [1180, 520], [1230, 380], [1210, 240], [1130, 96]] }],
    lakes: [],
    rails: [{ name: 'Hohenzollernbrücke', w: 24, pts: [[0, 300], [600, 330], [1000, 345], [1450, 352], [1920, 330]] }],
    parks: [{ name: 'Rheinpark', style: 'wiese', pts: [[1330, 150], [1560, 170], [1560, 300], [1320, 300]] }],
    roads: [{ pts: [[900, 500], [930, 900]], w: 7, a: 0.10, name: 'Hohe Straße' }, { pts: [[700, 600], [1100, 610]], w: 6, a: 0.08 }],
    landmarks: [
      { n: 'Kölner Dom', x: 1000, y: 470, type: 0, day: 0, icon: 'dom' },
      { n: 'Hauptbahnhof', x: 800, y: 440, type: 2, day: 0, icon: 'bahnhof' },
      { n: 'Arena', x: 1530, y: 580, type: 1, day: 0, icon: 'arena' },
      { n: 'Groß St. Martin', x: 1010, y: 640, type: 1, day: 3, icon: 'romanisch' },
      { n: 'KölnTriangle', x: 1370, y: 450, type: 3, day: 4, icon: 'glasturm' },
      { n: 'Kranhäuser', x: 1000, y: 800, type: 4, day: 6, icon: 'kranhaus' },
      { n: 'Schokoladenmuseum', x: 1020, y: 925, type: 0, day: 8, icon: 'schokomuseum' },
    ],
    anim: [{ k: 'boat', kind: 'kahn', pts: [[1215, 1040], [1150, 700], [1220, 300]], sp: 14 }, { k: 'boat', kind: 'faehre', pts: [[1190, 560], [1150, 840]], sp: 10 }],
  },
  muenchen: {
    name: 'München', sub: 'Isar, Eisbach und Englischer Garten – Frauenkirche bis Olympiapark', level: 'Schwer', bridges: 3, lines: 3, buses: 3, spawnMul: 1.15, overT: 34,
    center: { x: 1000, y: 560 },
    water: [
      { name: 'Isar', w: 64, pts: [[1400, 1080], [1420, 880], [1460, 700], [1500, 560], [1560, 400], [1660, 250], [1760, 96]] },
      { name: 'Eisbach', w: 18, pts: [[1290, 620], [1300, 440], [1380, 280], [1520, 170], [1610, 160]] },
    ],
    lakes: [{ name: '', x: 1450, y: 250, rx: 56, ry: 22 }],
    rails: [{ name: 'Bahn', w: 26, pts: [[0, 650], [540, 645]] }],
    parks: [{ name: 'Englischer Garten', style: 'wald', pts: [[1180, 620], [1220, 420], [1300, 260], [1420, 140], [1560, 110], [1600, 190], [1520, 330], [1470, 480], [1420, 620]] }],
    roads: [{ pts: [[1060, 300], [1070, 640]], w: 8, a: 0.10, name: 'Ludwigstraße' }, { pts: [[640, 655], [1010, 700]], w: 7, a: 0.10 }],
    landmarks: [
      { n: 'Frauenkirche', x: 870, y: 610, type: 0, day: 0, icon: 'frauenkirche' },
      { n: 'Marienplatz', x: 1040, y: 735, type: 2, day: 0, icon: 'neues_rathaus' },
      { n: 'Hauptbahnhof', x: 620, y: 700, type: 1, day: 0, icon: 'hbf_modern' },
      { n: 'Chinesischer Turm', x: 1410, y: 450, type: 3, day: 3, icon: 'chinaturm' },
      { n: 'Friedensengel', x: 1600, y: 620, type: 1, day: 4, icon: 'engel' },
      { n: 'Monopteros', x: 1220, y: 330, type: 4, day: 5, icon: 'tempel' },
      { n: 'Olympiaturm', x: 560, y: 270, type: 0, day: 6, icon: 'olympiaturm' },
      { n: 'Allianz Arena', x: 990, y: 250, type: 2, day: 8, icon: 'allianz' },
    ],
    anim: [{ k: 'glow', x: 990, y: 206, r: 60, col: 'rgba(239,68,68,A)', night: true }],
  },
});


// ---------------------------------------------------------------- leichte Städte
const EASY = { bridges: 4, lines: 3, buses: 4, spawnMul: 0.82, overT: 48, level: 'Leicht' };
const VEASY = { bridges: 5, lines: 4, buses: 4, spawnMul: 0.66, overT: 58, level: 'Sehr leicht' };
Object.assign(MAPS, {
  timmendorf: Object.assign({}, VEASY, {
    name: 'Timmendorfer Strand', sub: 'Ostsee, Seebrücke und Strandkörbe – zum Reinkommen', center: { x: 1000, y: 560 },
    water: [{ name: 'Ostsee', w: 320, pts: [[1760, 0], [1700, 300], [1720, 640], [1780, 1080]] }],
    lakes: [{ name: 'Hemmelsdorfer See', x: 280, y: 360, rx: 150, ry: 90 }],
    parks: [{ name: 'Kurpark', style: 'wiese', pts: [[960, 640], [1180, 620], [1220, 780], [980, 800]] }],
    roads: [{ pts: [[1440, 150], [1440, 950]], w: 8, a: 0.10, name: 'Strandallee' }, { pts: [[500, 700], [1440, 640]], w: 6, a: 0.08 }],
    landmarks: [
      { n: 'Seebrücke', x: 1400, y: 470, type: 0, day: 0, icon: 'seebruecke' },
      { n: 'Strandpromenade', x: 1380, y: 760, type: 1, day: 0, icon: 'strandkorb' },
      { n: 'Kurpark', x: 1080, y: 590, type: 2, day: 0, icon: 'musikmuschel' },
      { n: 'Rathaus', x: 800, y: 760, type: 0, day: 3, icon: 'rathaus_klein' },
      { n: 'Bahnhof', x: 520, y: 840, type: 1, day: 5, icon: 'bahnhof' },
      { n: 'Hafen Niendorf', x: 1360, y: 230, type: 3, day: 7, icon: 'kutter' },
    ],
    anim: [{ k: 'boat', kind: 'segel', pts: [[1680, 300], [1720, 700]], sp: 10 }, { k: 'boat', kind: 'segel', pts: [[1800, 150], [1760, 500]], sp: 8 }, { k: 'boat', kind: 'segel', pts: [[220, 330], [360, 390]], sp: 5 }],
  }),
  segeberg: Object.assign({}, VEASY, {
    name: 'Bad Segeberg', sub: 'Kalkberg, Freilichtbühne und Segeberger See – gemütlich', center: { x: 900, y: 560 },
    water: [{ name: 'Trave', w: 34, pts: [[0, 930], [600, 900], [1200, 950], [1920, 920]] }],
    lakes: [{ name: 'Großer Segeberger See', x: 1560, y: 470, rx: 250, ry: 280 }],
    parks: [{ name: 'Kalkberg', style: 'wald', pts: [[560, 330], [840, 320], [860, 420], [580, 430]] }],
    roads: [{ pts: [[400, 640], [1260, 600]], w: 8, a: 0.10, name: 'Kurhausstraße' }, { pts: [[980, 300], [980, 900]], w: 6, a: 0.08 }],
    landmarks: [
      { n: 'Kalkberg', x: 700, y: 500, type: 0, day: 0, icon: 'kalkberg' },
      { n: 'Marienkirche', x: 960, y: 700, type: 1, day: 0, icon: 'lutherkirche' },
      { n: 'Rathaus', x: 1120, y: 520, type: 2, day: 0, icon: 'rathaus_klein' },
      { n: 'Bahnhof', x: 520, y: 800, type: 1, day: 3, icon: 'bahnhof' },
      { n: 'Seepromenade', x: 1200, y: 800, type: 3, day: 6, icon: 'musikmuschel' },
    ],
    anim: [{ k: 'boat', kind: 'segel', pts: [[1450, 380], [1640, 560]], sp: 6 }],
  }),
  schwartau: Object.assign({}, EASY, {
    name: 'Bad Schwartau', sub: 'Marmeladenstadt an der Schwartau – mit Bahn und Trave', center: { x: 900, y: 560 },
    water: [
      { name: 'Schwartau', w: 30, pts: [[700, 0], [760, 300], [720, 500], [800, 700], [880, 900], [1000, 1080]] },
      { name: 'Trave', w: 74, pts: [[1920, 700], [1700, 820], [1500, 1000], [1450, 1080]] },
    ],
    lakes: [],
    rails: [{ name: 'Bahn', w: 24, pts: [[1300, 0], [1250, 500], [1180, 1080]] }],
    parks: [{ name: 'Kurpark', style: 'wald', pts: [[300, 230], [560, 220], [600, 400], [330, 420]] }],
    roads: [{ pts: [[400, 560], [1200, 560]], w: 8, a: 0.10, name: 'Lübecker Straße' }, { pts: [[560, 300], [960, 860]], w: 6, a: 0.08 }],
    landmarks: [
      { n: 'Marmeladenfabrik', x: 1010, y: 420, type: 0, day: 0, icon: 'marmelade' },
      { n: 'Rathaus', x: 540, y: 620, type: 2, day: 0, icon: 'rathaus_klein' },
      { n: 'Bahnhof', x: 1110, y: 670, type: 1, day: 0, icon: 'bahnhof' },
      { n: 'Kurpark', x: 450, y: 470, type: 3, day: 3, icon: 'musikmuschel' },
      { n: 'Kirche Rensefeld', x: 980, y: 870, type: 1, day: 5, icon: 'lutherkirche' },
      { n: 'Holstein-Therme', x: 560, y: 860, type: 4, day: 7, icon: 'therme' },
    ],
    anim: [{ k: 'boat', kind: 'kahn', pts: [[1900, 712], [1490, 1010]], sp: 9 }],
  }),
  travemuende: Object.assign({}, EASY, {
    name: 'Travemünde', sub: 'Strand, Leuchtturm, Passat und die Fähren auf der Trave', center: { x: 860, y: 560 },
    water: [
      { name: 'Ostsee', w: 240, pts: [[0, 170], [600, 150], [1200, 160], [1920, 140]] },
      { name: 'Trave', w: 92, pts: [[1520, 1080], [1400, 800], [1260, 560], [1160, 330], [1120, 170]] },
    ],
    lakes: [],
    parks: [{ name: 'Brodtener Ufer', style: 'wald', pts: [[90, 330], [330, 310], [360, 520], [100, 560]] }],
    roads: [{ pts: [[380, 380], [1080, 380]], w: 7, a: 0.10, name: 'Strandpromenade' }, { pts: [[700, 380], [760, 900]], w: 6, a: 0.08 }],
    landmarks: [
      { n: 'Alter Leuchtturm', x: 620, y: 480, type: 0, day: 0, icon: 'leuchtturm' },
      { n: 'Hochhaus am Strand', x: 880, y: 440, type: 2, day: 0, icon: 'hochhaus' },
      { n: 'Passat', x: 1420, y: 430, type: 1, day: 0, icon: 'segelschiff' },
      { n: 'Strandkörbe', x: 420, y: 400, type: 3, day: 3, icon: 'strandkorb' },
      { n: 'Strandbahnhof', x: 700, y: 760, type: 1, day: 5, icon: 'bahnhof' },
      { n: 'Skandinavienkai', x: 1160, y: 880, type: 4, day: 7, icon: 'hafen' },
    ],
    anim: [{ k: 'boat', kind: 'faehre', pts: [[1490, 1000], [1380, 760], [1250, 540], [1150, 300], [1000, 150]], sp: 16 }, { k: 'boat', kind: 'segel', pts: [[200, 120], [700, 180]], sp: 9 }, { k: 'boat', kind: 'segel', pts: [[1300, 110], [1800, 160]], sp: 7 }, { k: 'beam', x: 620, y: 360 }],
  }),
  lueneburg: Object.assign({}, EASY, {
    name: 'Lüneburg', sub: 'Salz, Backsteingiebel, Wasserturm und der alte Kran an der Ilmenau', center: { x: 900, y: 580 },
    water: [{ name: 'Ilmenau', w: 46, pts: [[1250, 1080], [1300, 800], [1230, 560], [1300, 300], [1260, 0]] }],
    lakes: [],
    parks: [{ name: 'Kurpark', style: 'wald', pts: [[300, 760], [520, 740], [540, 920], [300, 930]] }],
    roads: [{ pts: [[560, 520], [1100, 560]], w: 8, a: 0.10, name: 'Bardowicker Straße' }, { pts: [[820, 300], [800, 900]], w: 6, a: 0.08 }],
    landmarks: [
      { n: 'Rathaus', x: 830, y: 620, type: 0, day: 0, icon: 'rathaus_barock' },
      { n: 'Wasserturm', x: 1110, y: 830, type: 2, day: 0, icon: 'wasserturm' },
      { n: 'Alter Kran', x: 1150, y: 440, type: 1, day: 0, icon: 'kran_alt' },
      { n: 'St. Johannis', x: 660, y: 860, type: 1, day: 3, icon: 'christuskirche' },
      { n: 'Am Sande', x: 560, y: 430, type: 3, day: 5, icon: 'giebel' },
      { n: 'Salzmuseum', x: 420, y: 640, type: 4, day: 7, icon: 'saline' },
    ],
    anim: [{ k: 'boat', kind: 'kahn', pts: [[1268, 1000], [1240, 620], [1290, 320]], sp: 7 }],
  }),
  bremen: Object.assign({}, EASY, {
    name: 'Bremen', sub: 'Rathaus, Roland, Stadtmusikanten, Schnoor und die Weser', center: { x: 960, y: 520 },
    water: [{ name: 'Weser', w: 110, pts: [[0, 820], [500, 780], [900, 720], [1300, 660], [1920, 580]] }],
    lakes: [],
    parks: [{ name: 'Wallanlagen', style: 'wald', pts: [[480, 520], [560, 330], [800, 240], [1100, 240], [1300, 330], [1240, 380], [1060, 300], [820, 300], [620, 390], [560, 540]] }],
    roads: [{ pts: [[700, 520], [1200, 470]], w: 7, a: 0.10, name: 'Obernstraße' }, { pts: [[900, 120], [900, 520]], w: 6, a: 0.08 }],
    landmarks: [
      { n: 'Rathaus', x: 900, y: 560, type: 0, day: 0, icon: 'rathaus_bremen' },
      { n: 'Roland', x: 1080, y: 590, type: 2, day: 0, icon: 'roland' },
      { n: 'Dom St. Petri', x: 760, y: 430, type: 1, day: 0, icon: 'dom' },
      { n: 'Stadtmusikanten', x: 1000, y: 440, type: 3, day: 3, icon: 'musikanten' },
      { n: 'Schnoor', x: 1220, y: 540, type: 4, day: 5, icon: 'fachwerk' },
      { n: 'Weserstadion', x: 1500, y: 790, type: 1, day: 7, icon: 'arena' },
      { n: 'Hauptbahnhof', x: 900, y: 200, type: 2, day: 9, icon: 'bahnhof' },
    ],
    anim: [{ k: 'boat', kind: 'kahn', pts: [[60, 815], [900, 720], [1880, 585]], sp: 12 }, { k: 'boat', kind: 'faehre', pts: [[1100, 690], [1500, 630]], sp: 8 }],
  }),
});

// ---------------------------------------------------------------- gemeinsamer Renderer
(function () {
  let seed = 1; const rnd = () => (seed = (seed * 9301 + 49297) % 233280) / 233280;
  const poly = (x, pts) => { x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.closePath(); };
  const bbox = pts => { let a = 1e9, b = 1e9, c = -1e9, d = -1e9; pts.forEach(p => { a = Math.min(a, p[0]); b = Math.min(b, p[1]); c = Math.max(c, p[0]); d = Math.max(d, p[1]); }); return { x: a, y: b, w: c - a, h: d - b }; };
  const stroke = (x, pts, col, w, dash) => { x.strokeStyle = col; x.lineWidth = w; x.lineCap = 'round'; x.lineJoin = 'round'; x.setLineDash(dash || []); x.beginPath(); x.moveTo(pts[0][0], pts[0][1]); for (let i = 1; i < pts.length; i++) x.lineTo(pts[i][0], pts[i][1]); x.stroke(); x.setLineDash([]); };

  function park(x, p, i) {
    const b = bbox(p.pts); seed = 17 + i * 31;
    x.save(); poly(x, p.pts); x.clip();
    if (p.style === 'barock') {
      x.fillStyle = '#10301f'; x.fillRect(b.x, b.y, b.w, b.h);
      const cx = b.x + b.w / 2;
      // Parterres: Beete mit Heckenrahmen und Ornamenten
      const cols = 4, rows = 6, gw = b.w / cols, gh = b.h / rows;
      for (let r = 0; r < rows; r++) for (let c = 0; c < cols; c++) {
        const X = b.x + c * gw + 8, Y = b.y + r * gh + 8, w = gw - 16, h = gh - 16;
        x.fillStyle = r < 2 ? '#1b4d2e' : '#163f27'; x.fillRect(X, Y, w, h);
        x.strokeStyle = 'rgba(74,222,128,0.45)'; x.lineWidth = 2; x.strokeRect(X + 3, Y + 3, w - 6, h - 6);
        if (r < 2) { x.strokeStyle = 'rgba(253,230,138,0.35)'; x.lineWidth = 1.5; x.beginPath(); x.ellipse(X + w / 2, Y + h / 2, w / 3, h / 3, 0, 0, 7); x.stroke(); x.beginPath(); x.moveTo(X + 6, Y + 6); x.lineTo(X + w - 6, Y + h - 6); x.moveTo(X + w - 6, Y + 6); x.lineTo(X + 6, Y + h - 6); x.stroke(); }
        else for (let k = 0; k < 6; k++) { x.fillStyle = 'rgba(34,197,94,0.35)'; x.beginPath(); x.arc(X + 8 + rnd() * (w - 16), Y + 8 + rnd() * (h - 16), 4 + rnd() * 3, 0, 7); x.fill(); }
      }
      // Wege: Mittelachse, Querachsen, Diagonalen
      x.strokeStyle = 'rgba(253,230,138,0.22)'; x.lineWidth = 8; x.beginPath(); x.moveTo(cx, b.y); x.lineTo(cx, b.y + b.h); for (let r = 1; r < rows; r++) { x.moveTo(b.x, b.y + r * gh); x.lineTo(b.x + b.w, b.y + r * gh); } x.stroke();
      x.lineWidth = 4; x.beginPath(); x.moveTo(b.x, b.y + b.h * 0.45); x.lineTo(cx, b.y + b.h * 0.78); x.lineTo(b.x + b.w, b.y + b.h * 0.45); x.stroke();
      // Wasserbecken an den Kreuzungen
      for (let r = 1; r < rows; r++) for (const fx of [0.25, 0.75]) { x.fillStyle = '#0369a1'; x.beginPath(); x.arc(b.x + b.w * fx, b.y + r * gh, 6, 0, 7); x.fill(); }
      // Baumreihen am Rand (Lindenalleen)
      x.fillStyle = 'rgba(34,197,94,0.55)'; for (let y = b.y + 6; y < b.y + b.h; y += 14) { x.beginPath(); x.arc(b.x + 5, y, 4, 0, 7); x.arc(b.x + b.w - 5, y, 4, 0, 7); x.fill(); }
    } else {
      const g = x.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h); g.addColorStop(0, p.style === 'wiese' ? '#14432c' : '#0f3b2a'); g.addColorStop(1, '#0c2f24'); x.fillStyle = g; x.fillRect(b.x, b.y, b.w, b.h);
      const n = Math.round(b.w * b.h / (p.style === 'wiese' ? 900 : 330));
      for (let k = 0; k < n; k++) { const px = b.x + rnd() * b.w, py = b.y + rnd() * b.h, r = 4 + rnd() * 8; x.fillStyle = `rgba(${20 + rnd() * 30 | 0},${110 + rnd() * 70 | 0},${60 + rnd() * 30 | 0},${0.18 + rnd() * 0.22})`; x.beginPath(); x.arc(px, py, r, 0, 7); x.fill(); }
      x.strokeStyle = 'rgba(214,211,245,0.07)'; x.lineWidth = 2;
      for (let k = 0; k < Math.max(3, n / 90); k++) { x.beginPath(); let px = b.x + rnd() * b.w, py = b.y + rnd() * b.h; x.moveTo(px, py); for (let j = 0; j < 3; j++) { const nx = px + (rnd() - 0.5) * 220, ny = py + (rnd() - 0.5) * 140; x.quadraticCurveTo(px + (rnd() - 0.5) * 160, py + (rnd() - 0.5) * 160, nx, ny); px = nx; py = ny; } x.stroke(); }
    }
    x.restore();
    x.save(); x.strokeStyle = p.style === 'barock' ? 'rgba(253,230,138,0.25)' : 'rgba(74,222,128,0.22)'; x.lineWidth = 3; x.shadowColor = '#22c55e'; x.shadowBlur = 14; poly(x, p.pts); x.stroke(); x.restore();
  }
  function under(x) {
    const m = G.map;
    (m.parks || []).forEach((p, i) => park(x, p, i));
    for (const r of m.roads || []) {
      stroke(x, r.pts, `rgba(253,230,138,${r.a})`, r.w);
      if (r.trees) { x.fillStyle = 'rgba(34,197,94,0.5)'; const [a, b] = [r.pts[0], r.pts[r.pts.length - 1]], L = Math.hypot(b[0] - a[0], b[1] - a[1]), nx = -(b[1] - a[1]) / L, ny = (b[0] - a[0]) / L; for (let s = 0; s < L; s += 15) { const px = a[0] + (b[0] - a[0]) * s / L, py = a[1] + (b[1] - a[1]) * s / L; for (const o of [-20, -12, 12, 20]) { x.beginPath(); x.arc(px + nx * o, py + ny * o, 3.4, 0, 7); x.fill(); } } }
    }
  }
  function labels(x) {
    const m = G.map; x.textAlign = 'center';
    for (const p of m.parks || []) { const b = bbox(p.pts); x.font = 'italic 700 24px system-ui, sans-serif'; x.fillStyle = p.style === 'barock' ? 'rgba(253,230,138,0.30)' : 'rgba(134,239,172,0.24)'; x.fillText(p.name.toUpperCase().split('').join(' '), b.x + b.w / 2, b.y + b.h - 22); }
    for (const r of m.roads || []) if (r.name) { const a = r.pts[0], b = r.pts[r.pts.length - 1]; x.save(); x.translate((a[0] + b[0]) / 2 + 14, (a[1] + b[1]) / 2); let ang = Math.atan2(b[1] - a[1], b[0] - a[0]); if (ang > Math.PI / 2) ang -= Math.PI; if (ang < -Math.PI / 2) ang += Math.PI; x.rotate(ang); x.font = '600 15px system-ui'; x.fillStyle = 'rgba(253,230,138,0.32)'; x.fillText(r.name, 0, -12); x.restore(); }
  }
  function rails(x) {
    for (const r of G.map.rails || []) {
      stroke(x, r.pts, '#1c1830', r.w + 6);
      stroke(x, r.pts, '#3a3456', r.w);
      stroke(x, r.pts, 'rgba(148,163,184,0.55)', r.w - 8, [3, 6]);    // Schwellen
      stroke(x, r.pts, '#94a3b8', r.w - 12); stroke(x, r.pts, '#3a3456', r.w - 16);   // zwei Schienen
    }
  }
  function over(x) {
    rails(x); labels(x);
    for (const l of G.map.landmarks || []) if (IC[l.icon]) { x.save(); const g = x.createRadialGradient(l.x + 8, l.y - 26, 0, l.x + 8, l.y - 26, 90); g.addColorStop(0, 'rgba(0,0,0,0.45)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.beginPath(); x.ellipse(l.x + 8, l.y - 26, 90, 18, 0, 0, 7); x.fill(); IC[l.icon](x, l.x, l.y - 28); x.restore(); }
  }
  function boat(x, kind, px, py, ang) {
    x.save(); x.translate(px, py); x.rotate(ang);
    if (kind !== 'segel') { x.strokeStyle = 'rgba(224,242,254,0.22)'; x.lineWidth = 2; for (const sd of [-1, 1]) { x.beginPath(); x.moveTo(-26, sd * 4); x.quadraticCurveTo(-60, sd * 10, -96, sd * 22); x.stroke(); } x.strokeStyle = 'rgba(224,242,254,0.12)'; x.lineWidth = 6; x.beginPath(); x.moveTo(-30, 0); x.lineTo(-80, 0); x.stroke(); }
    if (kind === 'faehre') { x.fillStyle = '#f8fafc'; R.rr(x, -34, -9, 68, 18, 8); x.fill(); x.fillStyle = '#1d4ed8'; x.fillRect(-30, 2, 60, 3); x.fillStyle = '#fde68a'; for (let i = 0; i < 8; i++) x.fillRect(-26 + i * 7, -5, 4, 3); x.fillStyle = '#ef4444'; x.fillRect(8, -13, 7, 6); }
    else if (kind === 'segel') { x.rotate(-ang); x.fillStyle = '#e2e8f0'; x.beginPath(); x.ellipse(0, 4, 12, 4, 0, 0, 7); x.fill(); x.fillStyle = '#fff'; x.beginPath(); x.moveTo(0, 2); x.lineTo(0, -26); x.lineTo(12, 0); x.closePath(); x.fill(); x.fillStyle = '#38bdf8'; x.beginPath(); x.moveTo(-2, 0); x.lineTo(-2, -18); x.lineTo(-10, 0); x.closePath(); x.fill(); }
    else if (kind === 'gondel') { x.fillStyle = '#0f172a'; x.beginPath(); x.ellipse(0, 0, 26, 4.5, 0, 0, 7); x.fill(); x.fillStyle = '#facc15'; x.fillRect(-4, -2, 8, 4); x.strokeStyle = '#e2e8f0'; x.lineWidth = 1.5; x.beginPath(); x.moveTo(18, -6); x.lineTo(24, 6); x.stroke(); }
    else { x.fillStyle = '#334155'; R.rr(x, -40, -7, 80, 14, 4); x.fill(); x.fillStyle = '#b45309'; x.fillRect(-30, -5, 40, 10); x.fillStyle = '#e2e8f0'; x.fillRect(22, -6, 10, 12); }
    x.restore();
  }
  function dyn(x, night) {
    const t = R.time;
    for (const a of G.map.anim || []) {
      if (a.k === 'boat') {
        const segs = []; let L = 0; for (let i = 1; i < a.pts.length; i++) { const d = Math.hypot(a.pts[i][0] - a.pts[i - 1][0], a.pts[i][1] - a.pts[i - 1][1]); segs.push(d); L += d; }
        let s = (t * a.sp) % (2 * L); const back = s > L; if (back) s = 2 * L - s;
        let i = 0; while (i < segs.length - 1 && s > segs[i]) { s -= segs[i]; i++; }
        const A = a.pts[i], B = a.pts[i + 1], f = s / segs[i];
        const px = A[0] + (B[0] - A[0]) * f, py = A[1] + (B[1] - A[1]) * f + Math.sin(t * 1.5 + A[0]) * 1.5;
        let ang = Math.atan2(B[1] - A[1], B[0] - A[0]); if (back) ang += Math.PI;
        // Kielwasser
        x.strokeStyle = 'rgba(224,242,254,0.25)'; x.lineWidth = 2; x.beginPath(); x.moveTo(px - Math.cos(ang) * 30, py - Math.sin(ang) * 30); x.lineTo(px - Math.cos(ang) * 70, py - Math.sin(ang) * 70); x.stroke();
        boat(x, a.kind, px, py, ang);
      }
      if (a.k === 'fontaene') {
        const h = a.h * (0.92 + 0.08 * Math.sin(t * 3));
        const g = x.createLinearGradient(0, a.y - h, 0, a.y); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(0.25, 'rgba(224,242,254,0.9)'); g.addColorStop(1, 'rgba(125,211,252,0.6)');
        x.fillStyle = g; x.beginPath(); x.moveTo(a.x - 4, a.y); x.lineTo(a.x - 2, a.y - h); x.lineTo(a.x + 2, a.y - h); x.lineTo(a.x + 4, a.y); x.closePath(); x.fill();
        x.fillStyle = 'rgba(224,242,254,0.55)'; for (let i = 0; i < 14; i++) { const k = ((t * 0.7 + i / 14) % 1), sx = a.x + Math.sin(i * 2.4) * k * 26, sy = a.y - h * 0.85 + k * k * h * 0.8; x.beginPath(); x.arc(sx, sy, 2.2 * (1 - k) + 0.6, 0, 7); x.fill(); }
        const sg = x.createRadialGradient(a.x, a.y - h, 0, a.x, a.y - h, 30); sg.addColorStop(0, 'rgba(255,255,255,0.35)'); sg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = sg; x.beginPath(); x.arc(a.x, a.y - h, 30, 0, 7); x.fill();
      }
      if (a.k === 'beam' && night > 0.3) {
        const ang = t * 1.3, L = 340, al = (night - 0.3) * 0.5;
        x.save(); x.translate(a.x, a.y + 60); const g = x.createRadialGradient(0, 0, 0, 0, 0, L); g.addColorStop(0, `rgba(253,230,138,${al})`); g.addColorStop(1, 'rgba(253,230,138,0)'); x.fillStyle = g;
        x.beginPath(); x.moveTo(0, 0); x.arc(0, 0, L, ang - 0.12, ang + 0.12); x.closePath(); x.fill(); x.restore();
      }
      if (a.k === 'glow') { const al = a.night ? 0.1 + night * 0.4 : 0.3; const g = x.createRadialGradient(a.x, a.y, 0, a.x, a.y, a.r); g.addColorStop(0, a.col.replace('A', al)); g.addColorStop(1, a.col.replace('A', 0)); x.fillStyle = g; x.beginPath(); x.arc(a.x, a.y, a.r, 0, 7); x.fill(); }
    }
    // nachts leuchten die Wahrzeichen leicht
    if (night > 0.3) for (const l of G.map.landmarks || []) { const g = x.createRadialGradient(l.x, l.y - 70, 0, l.x, l.y - 70, 80); g.addColorStop(0, `rgba(253,230,138,${(night - 0.3) * 0.16})`); g.addColorStop(1, 'rgba(253,230,138,0)'); x.fillStyle = g; x.fillRect(l.x - 80, l.y - 150, 160, 160); }
  }
  for (const id in MAPS) if (MAPS[id].landmarks && !R.extra[id] && id !== 'berlin') R.extra[id] = { under, over, dyn };
})();
