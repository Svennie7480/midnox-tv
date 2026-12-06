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
];
const GENRE_BY = id => GENRES.find(g => g.id === id);
