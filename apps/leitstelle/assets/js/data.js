// midnox Leitstelle – Netz, Linien, Schichten und Texte
'use strict';
// Kartenraum 1300 × 860 (wird links im Bild gezeichnet)
const MW = 1300, MH = 860;
const ST = {
  bsm:    { n: 'Bad Schwartau Markt', x: 260, y: 90 },
  bsb:    { n: 'Bad Schwartau Bf', x: 360, y: 180, rail: true },
  stock:  { n: 'Stockelsdorf', x: 90, y: 300 },
  lohm:   { n: 'Lohmühle', x: 470, y: 270, stadium: true },
  lorenz: { n: 'St. Lorenz', x: 300, y: 380 },
  hbf:    { n: 'Hauptbahnhof', x: 400, y: 480, rail: true, big: true },
  zob:    { n: 'ZOB', x: 400, y: 570, big: true },
  linden: { n: 'Lindenplatz', x: 500, y: 480 },
  holst:  { n: 'Holstentor', x: 580, y: 480 },
  kohl:   { n: 'Kohlmarkt', x: 680, y: 480, big: true },
  koberg: { n: 'Koberg', x: 680, y: 370 },
  burg:   { n: 'Burgtor', x: 680, y: 270 },
  markt:  { n: 'Markt', x: 780, y: 480 },
  marli:  { n: 'Marli', x: 860, y: 270 },
  eich:   { n: 'Eichholz', x: 1010, y: 270 },
  kueck:  { n: 'Kücknitz', x: 1010, y: 150 },
  trave:  { n: 'Travemünde Strand', x: 1210, y: 70, beach: true },
  juerg:  { n: 'St. Jürgen', x: 780, y: 620 },
  uksh:   { n: 'UKSH', x: 780, y: 760, hosp: true },
  hochs:  { n: 'Hochschulstadtteil', x: 1000, y: 720 },
  bunte:  { n: 'Buntekuh', x: 220, y: 570 },
  mois:   { n: 'Moisling', x: 120, y: 730 },
};
const DEPOT = { n: 'Betriebshof', x: 210, y: 450 };
// Linien: Nummer, Farbe, Haltestellen, Takt in Minuten, Fahrzeugtyp
const LINES = {
  1:  { c: '#f43f5e', st: ['bsm', 'bsb', 'lohm', 'lorenz', 'hbf', 'linden', 'holst', 'kohl', 'juerg', 'uksh'], takt: 10, veh: 'gelenk' },
  2:  { c: '#3b82f6', st: ['mois', 'bunte', 'zob', 'linden', 'holst', 'kohl', 'markt', 'marli', 'eich'], takt: 10, veh: 'gelenk' },
  3:  { c: '#22c55e', st: ['stock', 'lorenz', 'lohm', 'burg', 'koberg', 'kohl', 'juerg', 'hochs'], takt: 15, veh: 'solo' },
  5:  { c: '#a855f7', st: ['bsb', 'burg', 'koberg', 'markt', 'juerg', 'uksh', 'hochs'], takt: 15, veh: 'solo' },
  40: { c: '#f59e0b', st: ['zob', 'hbf', 'burg', 'marli', 'kueck', 'trave'], takt: 20, veh: 'solo' },
};
const VEHCAP = { solo: 75, gelenk: 110 };
// Gewicht der Haltestellen (wie viele Leute dort einsteigen wollen)
const WEIGHT = { hbf: 2.2, zob: 2.0, kohl: 1.8, markt: 1.3, holst: 1.1, linden: 1.0, uksh: 1.4, hochs: 1.1, bsm: 1.0, bsb: 1.1, trave: 1.0, juerg: 1.0, burg: 0.9, koberg: 0.8, lohm: 0.7, lorenz: 0.9, marli: 0.9, eich: 0.8, kueck: 0.8, mois: 1.0, bunte: 0.9, stock: 0.8 };
// Tagesverlauf (Fahrgäste je Stunde, relativ)
const DAYCURVE = [0.1, 0.05, 0.05, 0.05, 0.15, 0.45, 0.9, 1.35, 1.2, 0.8, 0.7, 0.75, 0.95, 1.05, 0.95, 0.95, 1.15, 1.3, 1.05, 0.8, 0.6, 0.45, 0.35, 0.2];

// Landschaft (Kartenraum)
const WATER = [
  { n: 'Trave', w: 26, pts: [[30, 860], [180, 800], [330, 700], [450, 600], [520, 530], [540, 440], [560, 360], [620, 300], [700, 230], [800, 200], [900, 190], [1000, 120], [1100, 60], [1160, 0]] },
  { n: 'Wakenitz', w: 14, pts: [[740, 860], [760, 720], [740, 620], [730, 540], [740, 430], [730, 330]] },
  { n: 'Kanal', w: 14, pts: [[520, 530], [600, 560], [700, 560], [760, 600]] },
];
const SEA = [[1080, 0], [1300, 0], [1300, 200], [1250, 120], [1160, 60]];
const PARKS = [
  { n: 'Riesebusch', pts: [[60, 140], [190, 120], [200, 230], [80, 240]] },
  { n: 'Drägerpark', pts: [[880, 330], [960, 330], [960, 400], [880, 400]] },
  { n: 'Wesloer Forst', pts: [[1100, 380], [1270, 360], [1280, 560], [1120, 590]] },
  { n: 'Falkenwiese', pts: [[860, 540], [930, 540], [930, 600], [860, 600]] },
];
const ALTSTADT = [[560, 430], [620, 330], [700, 300], [760, 360], [790, 440], [800, 530], [740, 560], [640, 550], [580, 520]];
const DISTRICTS = [['Bad Schwartau', 180, 40], ['Stockelsdorf', 60, 360], ['St. Lorenz Nord', 330, 320], ['Altstadt', 690, 420], ['St. Gertrud', 900, 330], ['Kücknitz', 960, 100], ['Travemünde', 1180, 160], ['St. Jürgen', 880, 680], ['Moisling', 70, 800], ['Buntekuh', 180, 620]];

// Schichten
const SHIFTS = [
  { id: 'einstieg', n: 'Erste Schicht', sub: 'Einarbeitung: zwei Linien, ruhiger Morgen – die Leitstelle erklärt dir alles.', from: 5.5, to: 9.5, lines: [1, 5], rate: 12, reserve: 3, springer: 2, budget: 2600, tut: true, stars: [3500, 4800, 5800], ic: '🎓' },
  { id: 'frueh', n: 'Frühdienst', sub: 'Berufsverkehr und Schüler: vier Linien, die erste Welle rollt um sieben.', from: 5, to: 10.5, lines: [1, 2, 3, 5], rate: 7, reserve: 3, springer: 2, budget: 3300, stars: [4200, 5600, 6700], ic: '🌅' },
  { id: 'heimspiel', n: 'Heimspiel', sub: 'Spätdienst mit Fußball an der Lohmühle: erst Anreise, nach Abpfiff der große Andrang.', from: 14, to: 21, lines: [1, 2, 3, 5, 40], rate: 6.5, reserve: 4, springer: 2, budget: 3800, events: [{ at: 17.2, k: 'fans', st: 'lohm', n: 90 }, { at: 19.6, k: 'fans', st: 'lohm', n: 160 }], stars: [4300, 5800, 6900], ic: '⚽' },
  { id: 'glatteis', n: 'Glatteis', sub: 'Eisregen in der Nacht – alles rutscht, alles dauert länger.', from: 5, to: 10, lines: [1, 2, 3, 5, 40], rate: 6, reserve: 3, springer: 2, budget: 3600, ice: true, weather: 'eis', stars: [3500, 4800, 5900], ic: '🧊' },
  { id: 'weihnacht', n: 'Weihnachtsmarkt', sub: 'Adventssamstag: Markt und Kohlmarkt voller Menschen, Schnee am Abend.', from: 15, to: 22, lines: [1, 2, 3, 5, 40], rate: 6.5, reserve: 4, springer: 2, budget: 4000, weather: 'schnee', events: [{ at: 16, k: 'markt', st: 'markt', n: 70 }, { at: 17.5, k: 'markt', st: 'kohl', n: 80 }, { at: 19, k: 'markt', st: 'markt', n: 110 }, { at: 21, k: 'markt', st: 'markt', n: 120 }], stars: [3200, 4500, 5600], ic: '🎄' },
  { id: 'travewoche', n: 'Travemünder Woche', sub: 'Segelfest an der Ostsee: Linie 40 am Limit, Sperrungen am Strand.', from: 10, to: 18, lines: [1, 2, 3, 5, 40], rate: 5.5, reserve: 4, springer: 3, budget: 4200, takt: { 40: 10 }, boost: { trave: 2.4, kueck: 1.5 }, events: [{ at: 11, k: 'strand', st: 'trave', n: 80 }, { at: 14, k: 'strand', st: 'trave', n: 100 }, { at: 16.5, k: 'strand', st: 'trave', n: 130 }], stars: [3500, 4900, 6000], ic: '⛵' },
  { id: 'dauer', n: 'Dauerdienst', sub: 'Offenes Ende: Die Störungen werden immer mehr. Wie lange hältst du durch?', from: 5, to: 99, lines: [1, 2, 3, 5, 40], rate: 7, reserve: 4, springer: 3, budget: 4000, endless: true, stars: [5000, 9000, 14000], ic: '♾️' },
];

const FIRST = ['Jörg', 'Sabine', 'Mehmet', 'Anja', 'Thorsten', 'Kerstin', 'Dirk', 'Nicole', 'Sven', 'Olga', 'Holger', 'Petra', 'Kai', 'Yvonne', 'Marco', 'Tanja', 'Uwe', 'Birgit', 'Lars', 'Ayşe'];
const LAST = ['Peters', 'Krüger', 'Yılmaz', 'Hansen', 'Möller', 'Jensen', 'Schulz', 'Witt', 'Brandt', 'Petersen', 'Koch', 'Lange', 'Wulf', 'Kowalski', 'Thiel', 'Schröder'];
const DAYNAMES = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
