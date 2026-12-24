/* midnox Media – Feiertags-Rubriken (2.27: längere Weihnachtsliste, TV-Klassiker, TMDB-Schlagwort „christmas“ online)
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
      // TMDB-Schlagwörter „christmas“ und „christmas eve“: aktuelle Online-Liste, jedes Jahr neue Filme automatisch
      tmdbKeywords: '207317|260365',
      match: /weihnacht|christmas|xmas|x-mas|santa|grinch|nikolaus|christkind|rentier|wichtel|nussknacker|nutcracker|polar ?express|krampus|bescherung|heiligabend|jingle|nordpol|north pole|tannenbaum|mistelzweig|mistletoe|lebkuchen|stille nacht|silent night|feliz navidad|joyeux no[eë]l|adventskalender|adventszeit|noelle|scrooge/i,
      overview: /weihnacht|christmas|heiligabend|weihnachtsmann|santa claus|nikolaus|christkind|bescherung|nordpol|north pole|festtage|feiertage zu hause|adventszeit/i,
      ovGenres: ['Komödie', 'Comedy', 'Familie', 'Family', 'Liebesfilm', 'Romance', 'Fantasy', 'Animation', 'TV-Film', 'Musical', 'Musik'],
      known: ['Kevin - Allein zu Haus', 'Kevin - Allein in New York', 'Kevin allein zu Haus', 'Kevin - Allein gegen alle', 'Kevin - Allein zu Haus 4', 'Home Alone', 'Home Alone 2: Lost in New York', 'Home Alone 3', 'Home Sweet Home Alone', 'Kevin allein zu Haus 2', 'Ist das Leben nicht schön?', 'It\'s a Wonderful Life', 'Das Wunder von Manhattan', 'Das Wunder von Manhattan (1994)', 'Miracle on 34th Street', 'Weiße Weihnachten', 'White Christmas', 'Musik, Musik und nur Musik', 'Holiday Inn', 'Rendezvous mit einem Engel', 'The Bishop\'s Wife', 'The Preacher\'s Wife', 'Rendezvous nach Ladenschluss', 'The Shop Around the Corner', 'Ein Weihnachtslied', 'Eine Weihnachtsgeschichte', 'A Christmas Carol', 'Scrooge', 'Die Geister, die ich rief', 'Scrooged', 'Disneys Eine Weihnachtsgeschichte', 'Die Muppets Weihnachtsgeschichte', 'Die Muppets-Weihnachtsgeschichte', 'The Muppet Christmas Carol', 'Der kleine Lord', 'Little Lord Fauntleroy', 'Drei Haselnüsse für Aschenbrödel', 'Tři oříšky pro Popelku', 'Die Feuerzangenbowle', 'Schöne Bescherung', 'National Lampoon\'s Christmas Vacation', 'Buddy - Der Weihnachtself', 'Elf', 'Versprochen ist versprochen', 'Jingle All the Way', 'Santa Clause - Eine schöne Bescherung', 'The Santa Clause', 'Santa Clause 2 - Eine noch schönere Bescherung', 'The Santa Clause 2', 'Santa Clause 3 - Eine frostige Bescherung', 'The Santa Clause 3: The Escape Clause', 'Santa Clause', 'Verrückte Weihnachten', 'Christmas with the Kranks', 'Vier Weihnachten', 'Four Christmases', 'Fred Claus', 'Fred Claus - Ein Weihnachtsmann kommt selten allein', 'Bad Santa', 'Bad Santa 2', 'Bad Moms 2', 'A Bad Moms Christmas', 'Daddy\'s Home 2', 'Daddy\'s Home 2 - Mehr Väter, mehr Probleme!', 'Office Christmas Party', 'Die Glücksritter', 'Trading Places', 'Der Weihnachtsmuffel', 'Weihnachten bei den Hoppers', 'Ein Hauch von Zen', 'Surviving Christmas', 'Familie Klumpp', 'Der Grinch', 'Der Grinch (2018)', 'Dr. Seuss\' Der Grinch', 'How the Grinch Stole Christmas', 'The Grinch', 'Wie der Grinch Weihnachten gestohlen hat', 'Jack Frost', 'Spirited', 'Noelle', 'Christmas Story', 'A Christmas Story', 'Fröhliche Weihnachten', 'Die Weihnachtsgeschichte', 'Red One - Alarmstufe Weihnachten', 'Red One', 'Violent Night', 'Krampus', 'Gremlins', 'Gremlins - Kleine Monster', 'Black Christmas', 'Anna and the Apocalypse', 'Tatsächlich... Liebe', 'Tatsächlich Liebe', 'Love Actually', 'Liebe braucht keine Ferien', 'The Holiday', 'Last Christmas', 'Während du schliefst', 'While You Were Sleeping', 'Serendipity', 'Serendipity – Weil es dich gibt', 'Die Familie Stone - Verloben verboten!', 'The Family Stone', 'Happiest Season', 'Single All the Way', 'Love Hard', 'Holidate', 'Ein Weihnachtsprinz', 'A Christmas Prince', 'Ein Weihnachtsprinz: Die royale Hochzeit', 'Prinzessinnentausch', 'The Princess Switch', 'Let It Snow', 'Das Weihnachtsgeschenk', 'Merry Christmas', 'Joyeux Noël', 'Weihnachten mit Holly', 'Ein Weihnachtswunsch', 'Stirb langsam', 'Stirb langsam 2', 'Die Hard', 'Die Hard 2', 'Lethal Weapon', 'Lethal Weapon - Zwei stahlharte Profis', 'Kiss Kiss Bang Bang', 'Batmans Rückkehr', 'Batman Returns', 'Edward mit den Scherenhänden', 'Edward Scissorhands', 'Tödliche Weihnachten', 'The Long Kiss Goodnight', 'Der Polarexpress', 'The Polar Express', 'Klaus', 'Arthur Weihnachtsmann', 'Arthur Christmas', 'Nightmare Before Christmas', 'The Nightmare Before Christmas', 'The Christmas Chronicles', 'The Christmas Chronicles: Teil zwei', 'The Christmas Chronicles 2', 'Jingle Jangle: Abenteuerliche Weihnachten', 'Jingle Jangle: A Christmas Journey', 'Der Nussknacker und die vier Reiche', 'The Nutcracker and the Four Realms', 'Barbie in: Der Nussknacker', 'Rudolph mit der roten Nase', 'Rudolph the Red-Nosed Reindeer', 'Rudolph the Red-Nosed Reindeer: The Movie', 'Robbie das Rentier', 'Der Schneemann', 'The Snowman', 'Die Eiskönigin - Olaf taut auf', 'Olaf\'s Frozen Adventure', 'Ice Age - Eine coole Bescherung', 'Ice Age: A Mammoth Christmas', 'Shrek - Oh du Shrekliche', 'Shrek the Halls', 'Mickys fröhliche Weihnachten', 'Mickey\'s Once Upon a Christmas', 'Mickys turbulente Weihnachten', 'Mickey\'s Twice Upon a Christmas', 'Die Peanuts - Fröhliche Weihnachten', 'A Charlie Brown Christmas', 'Pettersson und Findus - Das schönste Weihnachten überhaupt', 'Weihnachtsmann & Co. KG', 'Ernest Saves Christmas', 'Prep & Landing', 'Die Weihnachtsmaus', 'Saint Nick', 'Der Weihnachtsstern', 'The Star', 'Der Stern von Bethlehem', 'Die Schneekönigin', 'Das Weihnachtsekel', 'Unser Weihnachtsmann – sein größter Coup'],
      // TV-Klassiker, die viele traditionell über die Feiertage schauen (nach den echten Weihnachtsfilmen)
      classics: ['Sissi', 'Sissi - Die junge Kaiserin', 'Sissi - Schicksalsjahre einer Kaiserin', 'Das letzte Einhorn', 'The Last Unicorn', 'Die unendliche Geschichte', 'The NeverEnding Story', 'Der Zauberer von Oz', 'The Wizard of Oz', 'Mary Poppins', 'Die Eiskönigin - Völlig unverfroren', 'Frozen', 'Die Eiskönigin 2', 'Frozen II', 'Harry Potter und der Stein der Weisen', 'Harry Potter and the Philosopher\'s Stone', 'Harry Potter und die Kammer des Schreckens', 'Harry Potter und der Gefangene von Askaban', 'Harry Potter und der Feuerkelch', 'Der Herr der Ringe: Die Gefährten', 'The Lord of the Rings: The Fellowship of the Ring', 'Der Hobbit: Eine unerwartete Reise', 'Die Chroniken von Narnia: Der König von Narnia', 'The Chronicles of Narnia: The Lion, the Witch and the Wardrobe', 'Charlie und die Schokoladenfabrik', 'Willy Wonka & die Schokoladenfabrik', 'Wonka', 'Paddington', 'Paddington 2', 'Die Schöne und das Biest', 'Aschenputtel', 'Cinderella', 'Der Zauberlehrling', 'Ben Hur', 'Das Leben des Brian', 'Die Zehn Gebote', 'Pippi außer Rand und Band', 'Michel aus Lönneberga', 'Ronja Räubertochter', 'Die Brüder Löwenherz', 'Das kleine Gespenst', 'Hänsel und Gretel'] },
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
  /** Online-Liste von TMDB: alle Filme mit dem Schlagwort (ab 3 Stimmen), 7 Tage zwischengespeichert.
   *  Liefert ein Set von TMDB-IDs; ohne Schlüssel oder offline: alte Liste bzw. leer. */
  async tmdbIds(def) {
    const key = window.TMDB_KEY; if (!key || !def.tmdbKeywords) return null;
    const ck = 'tmdb_' + def.id, c = STORE.get(ck, null);
    if (c && Array.isArray(c.ids) && Date.now() - c.at < 7 * 864e5) return new Set(c.ids);
    const base = 'https://api.themoviedb.org/3/discover/movie?api_key=' + key + '&with_keywords=' + encodeURIComponent(def.tmdbKeywords) + '&vote_count.gte=3&sort_by=popularity.desc&page=';
    const get = (p) => fetch(base + p).then(r => r.ok ? r.json() : null).catch(() => null);
    const first = await get(1); if (!first) return c && Array.isArray(c.ids) ? new Set(c.ids) : null;
    const ids = (first.results || []).map(m => String(m.id)), pages = Math.min(first.total_pages || 1, 300);
    for (let p = 2; p <= pages; p += 6) {
      const batch = await Promise.all([0, 1, 2, 3, 4, 5].filter(i => p + i <= pages).map(i => get(p + i)));
      for (const b of batch) if (b) for (const m of b.results || []) ids.push(String(m.id));
    }
    STORE.set(ck, { at: Date.now(), ids });
    return new Set(ids);
  },
  /** Bewertung eines Films für eine Rubrik: 3 = Titel/bekannt, 2.5 = TMDB-Schlagwort, 2 = Genre, 1.5 = Feiertags-Klassiker, 1 = Beschreibung */
  scorer(def, tm) {
    const kn = new Set(def.known.map(SEASON.norm)), cl = new Set((def.classics || []).map(SEASON.norm)), gset = def.genres.map(g => g.toLowerCase()), og = (def.ovGenres || []).map(g => g.toLowerCase());
    return (it) => {
      const n = SEASON.norm(it.Name), on = SEASON.norm(it.OriginalTitle), gs = (it.Genres || []).map(g => g.toLowerCase());
      const genreOk = (!og.length || gs.some(g => og.includes(g))) && !(def.notGenres || []).some(x => gs.includes(x.toLowerCase()));
      if (def.match && (def.match.test(it.Name || '') || def.match.test(it.OriginalTitle || '')) && (!def.matchNeedsGenre || genreOk)) return 3;
      if (kn.has(n) || kn.has(on)) return 3;
      if (tm && it.ProviderIds && tm.has(String(it.ProviderIds.Tmdb || it.ProviderIds.tmdb || ''))) return 2.5;
      if (gset.length && gs.some(g => gset.includes(g))) return 2;
      if (cl.has(n) || cl.has(on)) return 1.5;
      if (def.overview && it.Overview && def.overview.test(it.Overview) && genreOk) return 1;
      return 0;
    };
  },
  /** Für midnox TV: Weihnachts-Erkenner (echte Weihnachtsfilme ≥ 2, Klassiker separat) */
  async xmasScorer() {
    const def = SEASON.DEFS.find(d => d.id === 'xmas');
    const tm = await SEASON.tmdbIds(def).catch(() => null);
    return SEASON.scorer(def, tm);
  },
  norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^a-z0-9]+/g, ' ').trim(); },
  /** Bibliothek einmal am Tag durchgehen: Titel/Originaltitel, Beschreibung (nur bei passenden Genres), bekannte Filme, Genres */
  async items(def) {
    const day = new Date().toISOString().slice(0, 10) + '-' + Math.floor(new Date().getHours() / 6);
    const key = 'season2_' + def.id + '_' + (EMBY.user && EMBY.user.id);
    const F = 'Overview,Genres,CommunityRating,OfficialRating,RunTimeTicks,ProductionYear';
    const c = STORE.get(key, null);
    if (c && c.day === day && Array.isArray(c.ids)) {
      if (!c.ids.length) return [];
      const r = await EMBY.items({ Ids: c.ids.slice(0, 100).join(','), Fields: F }).catch(() => ({ Items: [] }));
      const by = {}; for (const i of r.Items || []) by[i.Id] = i;
      return c.ids.map(id => by[id]).filter(Boolean);
    }
    const [all, tm] = await Promise.all([
      EMBY.get('/Users/' + EMBY.user.id + '/Items', { Recursive: true, IncludeItemTypes: 'Movie', Fields: 'Overview,Genres,OriginalTitle,CommunityRating,ProviderIds', EnableImages: false, EnableUserData: true, Limit: 20000 }).catch(() => ({ Items: [] })),
      SEASON.tmdbIds(def).catch(() => null)]);
    const score = SEASON.scorer(def, tm), out = [];
    for (const it of all.Items || []) { const sc = score(it); if (sc) out.push([sc, it]); }
    // stärkste Treffer zuerst, darin Ungesehenes zuerst, dann nach Bewertung
    out.sort((a, b) => (b[0] - a[0]) || (((a[1].UserData || {}).Played ? 1 : 0) - ((b[1].UserData || {}).Played ? 1 : 0)) || ((b[1].CommunityRating || 0) - (a[1].CommunityRating || 0)));
    const ids = out.slice(0, 100).map(x => x[1].Id);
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
