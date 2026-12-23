/* midnox Media – Feiertags-Rubriken (2.26)
 * Zeigt zu bestimmten Zeiten im Jahr eine passende Reihe auf der Startseite.
 * Erkennung: Titel/Originaltitel, bekannte Filme, Genres und Beschreibung (nur bei passenden Genres). Ergebnis wird pro Tag zwischengespeichert. */
var SEASON = window.SEASON = {
  /** Ostersonntag (Gauß/Anonymous-Gregorian) */
  easter(y) {
    const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4, f = Math.floor((b + 8) / 25),
      g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30, i = Math.floor(c / 4), k = c % 4,
      l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451),
      mo = Math.floor((h + l - 7 * m + 114) / 31), da = ((h + l - 7 * m + 114) % 31) + 1;
    return new Date(y, mo - 1, da);
  },
  DEFS: [
    { id: 'xmas', title: '🎄 Weihnachtsfilme', small: 'Für die schönste Zeit des Jahres',
      // ein Monat vor Heiligabend bis eine Woche nach Weihnachten
      active: (d) => { const y = d.getMonth() === 0 ? d.getFullYear() - 1 : d.getFullYear(); return d >= new Date(y, 10, 24) && d < new Date(y + 1, 0, 2); },
      genres: ['Weihnachten', 'Weihnachtsfilm', 'Christmas', 'Holiday', 'Xmas'],
      match: /weihnacht|christmas|xmas|santa|grinch|nikolaus|christkind|rentier|wichtel|nussknacker|polar ?express|krampus|bescherung|heiligabend|jingle|holiday|x-mas/i,
      overview: /weihnacht|christmas|heiligabend|weihnachtsmann|santa claus|nikolaus|christkind|bescherung/i,
      ovGenres: ['Komödie', 'Comedy', 'Familie', 'Family', 'Liebesfilm', 'Romance', 'Fantasy', 'Animation', 'TV-Film', 'Musical', 'Musik'],
      known: ['Kevin - Allein zu Haus', 'Kevin - Allein in New York', 'Kevin allein zu Haus', 'Home Alone', 'Stirb langsam', 'Stirb langsam 2', 'Die Hard', 'Die Hard 2', 'Tatsächlich... Liebe', 'Tatsächlich Liebe', 'Love Actually', 'Schöne Bescherung', 'Drei Haselnüsse für Aschenbrödel', 'Der kleine Lord', 'Gremlins', 'Nightmare Before Christmas', 'Arthur Weihnachtsmann', 'Versprochen ist versprochen', 'Jingle All the Way', 'Liebe braucht keine Ferien', 'The Holiday', 'Last Christmas', 'Das Wunder von Manhattan', 'Ist das Leben nicht schön?', "It's a Wonderful Life", 'Die Geister, die ich rief', 'Scrooged', 'Bad Santa', 'Violent Night', 'Single All the Way', 'Die Muppets Weihnachtsgeschichte', 'Eine Weihnachtsgeschichte', 'A Christmas Carol', 'Der Polarexpress', 'Der Grinch', 'Santa Clause', 'Fröhliche Weihnachten', 'Familie Klumpp', 'Office Christmas Party', 'Weihnachten bei den Hoppers', 'Ein Weihnachtsprinz', 'The Christmas Chronicles', 'Spirited', 'Jack Frost', 'Der Weihnachtsmuffel', 'Fred Claus', 'Vier Weihnachten', 'Die Weihnachtsgeschichte'] },
    { id: 'nye', title: '🎆 Filme für Silvester', small: 'Bis Mitternacht wach bleiben',
      active: (d) => d.getMonth() === 11 && d.getDate() >= 28 || d.getMonth() === 0 && d.getDate() <= 1,
      genres: [], match: /silvester|new year|neujahr|jahreswechsel/i, overview: /silvester|neujahrs|new year'?s eve|jahreswechsel/i, ovGenres: ['Komödie', 'Comedy', 'Liebesfilm', 'Romance', 'Familie', 'Family'],
      known: ['Dinner for One', 'Happy New Year', 'Silvesternacht', 'Harry und Sally', 'When Harry Met Sally', 'Poseidon', 'Strange Days', 'Ocean\'s Eleven'] },
    { id: 'valentin', title: '💘 Valentinstag', small: 'Liebesfilme für zwei',
      active: (d) => d.getMonth() === 1 && d.getDate() >= 1 && d.getDate() <= 15,
      genres: [], match: /valentin|liebe|love|romanze/i, matchNeedsGenre: true, overview: /verlieb|große liebe|liebesgeschichte|romanze/i, ovGenres: ['Liebesfilm', 'Romance'], notGenres: ['Horror', 'Thriller', 'Krimi', 'Crime', 'Kriegsfilm', 'War'], known: ['Pretty Woman', 'Titanic', 'Notting Hill', 'Wie ein einziger Tag', 'The Notebook', 'Dirty Dancing'] },
    { id: 'easter', title: '🐣 Osterfilme', small: 'Für die Feiertage',
      active: (d) => { const e = SEASON.easter(d.getFullYear()); return d >= new Date(e.getFullYear(), e.getMonth(), e.getDate() - 14) && d < new Date(e.getFullYear(), e.getMonth(), e.getDate() + 2); },
      genres: ['Ostern', 'Easter'], match: /(^|[^a-zäöüß])(oster|easter)/i, overview: /(^|[^a-zäöüß])(ostern|osterhase|ostersonntag|osterfest|easter)/i, ovGenres: ['Familie', 'Family', 'Animation', 'Komödie', 'Comedy'],
      known: ['Hop - Osterhase oder Superstar', 'Die Abenteuer von Peter Hase', 'Peter Hase', 'Peter Rabbit', 'Die Zehn Gebote', 'Ben Hur', 'Die Passion Christi', 'Das Leben des Brian'] },
    { id: 'halloween', title: '🎃 Halloween', small: 'Gruselfilme für die dunkle Jahreszeit',
      active: (d) => d.getMonth() === 9 && d.getDate() >= 10 || d.getMonth() === 10 && d.getDate() <= 2,
      genres: ['Halloween'], match: /halloween|hexe|witch|zombie|geister|ghost|vampir|kürbis|hocus|spuk|grusel|addams/i, overview: /halloween|spukhaus|geisterhaus|hexen|vampir|zombie/i, ovGenres: ['Horror', 'Fantasy', 'Familie', 'Family', 'Komödie', 'Comedy', 'Mystery'], matchNeedsGenre: true, notGenres: ['Science Fiction', 'Anime', 'Action'],
      known: ['Hocus Pocus', 'Beetlejuice', 'Nightmare Before Christmas', 'Coraline', 'Die Addams Family', 'Casper', 'Gänsehaut', 'Goosebumps', 'Ghostbusters', 'Halloween', 'Trick \'r Treat', 'Corpse Bride', 'Hotel Transsilvanien', 'ParaNorman', 'Frankenweenie', 'Monster House'] },
  ],
  /** aktive Rubriken für ein Datum (Test: ?season=xmas) */
  current(d) {
    d = d || new Date();
    let force = null; try { force = new URLSearchParams(location.search).get('season'); } catch (e) {}
    if (force) return SEASON.DEFS.filter(x => x.id === force);
    if (STORE.get('seasonOff', false)) return [];
    return SEASON.DEFS.filter(x => x.active(d));
  },
  norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); },
  /** Bibliothek einmal am Tag durchgehen: Titel/Originaltitel, Beschreibung (nur bei passenden Genres), bekannte Filme, Genres */
  async items(def) {
    const day = new Date().toISOString().slice(0, 10) + '-' + Math.floor(new Date().getHours() / 6);
    const key = 'season_' + def.id + '_' + (EMBY.user && EMBY.user.id);
    const F = 'Overview,Genres,CommunityRating,OfficialRating,RunTimeTicks,ProductionYear';
    const c = STORE.get(key, null);
    if (c && c.day === day && Array.isArray(c.ids)) {
      if (!c.ids.length) return [];
      const r = await EMBY.items({ Ids: c.ids.slice(0, 60).join(','), Fields: F }).catch(() => ({ Items: [] }));
      const by = {}; for (const i of r.Items || []) by[i.Id] = i;
      return c.ids.map(id => by[id]).filter(Boolean);
    }
    const all = await EMBY.get('/Users/' + EMBY.user.id + '/Items', { Recursive: true, IncludeItemTypes: 'Movie', Fields: 'Overview,Genres,OriginalTitle,CommunityRating', EnableImages: false, EnableUserData: true, Limit: 20000 }).catch(() => ({ Items: [] }));
    const kn = def.known.map(SEASON.norm), gset = def.genres.map(g => g.toLowerCase()), og = (def.ovGenres || []).map(g => g.toLowerCase());
    const out = [];
    for (const it of all.Items || []) {
      const n = SEASON.norm(it.Name), on = SEASON.norm(it.OriginalTitle), gs = (it.Genres || []).map(g => g.toLowerCase());
      let score = 0;
      const genreOk = (!og.length || gs.some(g => og.includes(g))) && !(def.notGenres || []).some(x => gs.includes(x.toLowerCase()));
      if (def.match && (def.match.test(it.Name || '') || def.match.test(it.OriginalTitle || '')) && (!def.matchNeedsGenre || genreOk)) score = 3;
      else if (kn.some(k => n === k || on === k)) score = 3;
      else if (gset.length && gs.some(g => gset.includes(g))) score = 2;
      else if (def.overview && def.overview.test(it.Overview || '') && genreOk) score = 1;
      if (score) out.push([score, it]);
    }
    // stärkste Treffer zuerst, darin Ungesehenes zuerst, dann nach Bewertung
    out.sort((a, b) => (b[0] - a[0]) || (((a[1].UserData || {}).Played ? 1 : 0) - ((b[1].UserData || {}).Played ? 1 : 0)) || ((b[1].CommunityRating || 0) - (a[1].CommunityRating || 0)));
    const ids = out.slice(0, 60).map(x => x[1].Id);
    if ((all.Items || []).length) STORE.set(key, { day, ids });
    if (!ids.length) return [];
    const r = await EMBY.items({ Ids: ids.join(','), Fields: F }).catch(() => ({ Items: [] }));
    const by = {}; for (const i of r.Items || []) by[i.Id] = i;
    return ids.map(id => by[id]).filter(Boolean);
  },
  /** Reihen für die Startseite bauen */
  async rows(focus) {
    const out = [];
    for (const def of SEASON.current()) {
      try {
        const its = await SEASON.items(def);
        if (its.length < 3) continue;
        const r = V.row(def.title, its.slice(0, 30), 'poster', { focus, small: def.small + ' · ' + its.length + ' Filme' });
        r.classList.add('seasonrow', 'season-' + def.id);
        out.push(r);
      } catch (e) { console.error('season', e); }
    }
    return out;
  },
};
