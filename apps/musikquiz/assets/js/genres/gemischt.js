// Musikrichtung „Gemischt“: alle Künstler und Fragen aus allen anderen Musikrichtungen, je Richtung ein Thema
'use strict';
(() => {
  const MIX = GENRE_BY('gemischt'), KEY = { deutschrap: 'rap', neunziger: 'neunzig', zweitausender: 'zwei', hiphop: 'hiphop', edm: 'edm', techno: 'techno', schlager: 'schlager', party: 'party', volksmusik: 'volk', punk: 'punk' };
  const by = {};
  MIX.topics = [{ id: 'alles', n: 'Alles gemischt', tags: null }];
  for (const g of GENRES) {
    if (g === MIX) continue;
    const k = KEY[g.id] || g.id.replace(/[^a-z]/g, '').slice(0, 8);
    MIX.topics.push({ id: k, n: g.n, tags: [k] });
    for (const a of g.artists) {
      if (by[a.id]) { if (!by[a.id].t.includes(k)) by[a.id].t.push(k); continue; }
      by[a.id] = Object.assign({}, a, { t: [k] }); MIX.artists.push(by[a.id]);
    }
    const seen = new Set(MIX.trivia.map(q => q[0]));
    for (const q of g.trivia) if (!seen.has(q[0])) MIX.trivia.push([q[0], q[1], q[2], q[3], q[4], k, q[6]]);
  }
})();
