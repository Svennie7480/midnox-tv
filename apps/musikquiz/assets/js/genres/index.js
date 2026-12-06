// midnox Musik-Quiz – Musikrichtungen. Neue Richtung: hier eintragen und zwei Dateien anlegen:
//   genres/<id>_kuenstler.js (erzeugt mit tools/build_genre.py <id>) und genres/<id>_fragen.js (Wissensfragen)
// Themen (topics) filtern Künstler und Fragen über ihre Kürzel. music = Menümusik aus audio.js, who = Frage bei Hörproben.
'use strict';
const GENRES = [
  {
    id: 'deutschrap', n: 'Deutschrap', d: 'Von 187 Strassenbande bis Apache 207', music: 'rap', who: 'Wer rappt hier?',
    topics: [
      { id: 'alles', n: 'Alles Deutschrap', tags: null },
      { id: 'otto', n: '187 Strassenbande', tags: ['187'] },
      { id: 'strasse', n: 'Straßenrap', tags: ['strasse'] },
      { id: 'berlin', n: 'Berlin', tags: ['b'] },
      { id: 'klassik', n: 'Klassiker', tags: ['alt'] },
      { id: 'neu', n: 'Neue Schule', tags: ['neu'] },
      { id: 'stars', n: 'Die Stars', tags: ['star'] },
      { id: 'pap', n: 'Palmen aus Plastik', tags: ['pap'] },
    ],
    artists: [], trivia: [],
  },
  {
    id: 'neunziger', n: '90er Hits', d: 'Eurodance, Boybands, Britpop und mehr', music: 'euro', who: 'Wer singt hier?',
    topics: [
      { id: 'alles', n: 'Alle 90er Hits', tags: null },
      { id: 'euro', n: 'Eurodance & Techno', tags: ['euro'] },
      { id: 'pop', n: 'Pop', tags: ['pop'] },
      { id: 'boy', n: 'Boy- & Girlbands', tags: ['boy'] },
      { id: 'rock', n: 'Rock & Britpop', tags: ['rock'] },
      { id: 'hiphop', n: 'Hip-Hop & R&B', tags: ['hiphop'] },
      { id: 'dt', n: 'Made in Germany', tags: ['dt'] },
    ],
    artists: [], trivia: [],
  },
  {
    id: 'zweitausender', n: '2000er Hits', d: 'Pop, R&B, Rock und Dance der 2000er', music: 'hub', who: 'Wer singt hier?',
    topics: [
      { id: 'alles', n: 'Alle 2000er Hits', tags: null },
      { id: 'pop', n: 'Pop', tags: ['pop'] },
      { id: 'rnb', n: 'Hip-Hop & R&B', tags: ['rnb'] },
      { id: 'rock', n: 'Rock', tags: ['rock'] },
      { id: 'dance', n: 'Dance', tags: ['dance'] },
      { id: 'dt', n: 'Made in Germany', tags: ['dt'] },
    ],
    artists: [], trivia: [],
  },
  {
    id: 'hiphop', n: 'Hip-Hop', d: 'US-Rap von Old School bis heute', music: 'rap', who: 'Wer rappt hier?',
    topics: [
      { id: 'alles', n: 'Aller Hip-Hop', tags: null },
      { id: 'klassik', n: 'Old School & 90er', tags: ['klassik'] },
      { id: 'west', n: 'Westküste', tags: ['west'] },
      { id: 'ost', n: 'Ostküste & Süden', tags: ['ost'] },
      { id: 'neu', n: 'Hip-Hop heute', tags: ['neu'] },
    ],
    artists: [], trivia: [],
  },
  {
    id: 'edm', n: 'EDM', d: 'Festival-Hymnen, House und Big Room', music: 'techno', who: 'Wer ist das?',
    topics: [
      { id: 'alles', n: 'Alles EDM', tags: null },
      { id: 'fest', n: 'Festival & Big Room', tags: ['fest'] },
      { id: 'house', n: 'House & Pop-Dance', tags: ['house'] },
      { id: 'dt', n: 'Aus DE, AT & CH', tags: ['dt'] },
    ],
    artists: [], trivia: [],
  },
  {
    id: 'techno', n: 'Techno', d: 'Von Detroit bis Berghain', music: 'techno', who: 'Wer ist das?',
    topics: [
      { id: 'alles', n: 'Aller Techno', tags: null },
      { id: 'legende', n: 'Pioniere & Legenden', tags: ['legende'] },
      { id: 'heute', n: 'Techno heute', tags: ['heute'] },
      { id: 'dt', n: 'Techno aus Deutschland', tags: ['dt'] },
    ],
    artists: [], trivia: [],
  },
  {
    id: 'schlager', n: 'Schlager', d: 'Von Roy Black bis Helene Fischer', music: 'schlager', who: 'Wer singt hier?',
    topics: [
      { id: 'alles', n: 'Aller Schlager', tags: null },
      { id: 'alt', n: 'Schlager-Legenden', tags: ['alt'] },
      { id: 'neu', n: 'Schlager heute', tags: ['neu'] },
      { id: 'at', n: 'Österreich & Schweiz', tags: ['at'] },
    ],
    artists: [], trivia: [],
  },
  {
    id: 'party', n: 'Party', d: 'Ballermann, Après-Ski und Partyklassiker', music: 'schlager', who: 'Wer singt hier?',
    topics: [
      { id: 'alles', n: 'Alle Partyhits', tags: null },
      { id: 'malle', n: 'Ballermann', tags: ['malle'] },
      { id: 'apres', n: 'Après-Ski', tags: ['apres'] },
      { id: 'klassik', n: 'Party-Klassiker', tags: ['klassik'] },
    ],
    artists: [], trivia: [],
  },
  {
    id: 'volksmusik', n: 'Volksmusik', d: 'Musikantenstadl, Alpen und Blasmusik', music: 'polka', who: 'Wer singt hier?',
    topics: [
      { id: 'alles', n: 'Alle Volksmusik', tags: null },
      { id: 'klassik', n: 'Volksmusik-Klassiker', tags: ['klassik'] },
      { id: 'alpen', n: 'Alpenländisch', tags: ['alpen'] },
    ],
    artists: [], trivia: [],
  },
  {
    id: 'punk', n: 'Punk', d: 'Von den Sex Pistols bis zu den Toten Hosen', music: 'punk', who: 'Wer spielt hier?',
    topics: [
      { id: 'alles', n: 'Aller Punk', tags: null },
      { id: 'klassik', n: 'Die Anfänge', tags: ['klassik'] },
      { id: 'pop', n: 'Pop-Punk', tags: ['pop'] },
      { id: 'dt', n: 'Deutschpunk', tags: ['dt'] },
    ],
    artists: [], trivia: [],
  },
  // Gemischt: wird in genres/gemischt.js aus allen anderen Musikrichtungen zusammengesetzt
  { id: 'gemischt', n: 'Gemischt', d: 'Querbeet durch alle Musikrichtungen', music: 'euro', who: 'Wer ist das?', topics: [], artists: [], trivia: [] },
];
const GENRE_BY = id => GENRES.find(g => g.id === id);
