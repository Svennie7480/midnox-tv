// midnox Werwolf – „Mondtal ermittelt“: Fall-Engine (rein, ohne Oberfläche; läuft im Browser und in Node)
(function(root){
  'use strict';
  const NAMES_F = ['Agathe','Berta','Dora','Frieda','Hedwig','Johanna','Liesel','Martha','Notburga','Paulina','Rosa','Thea','Wilma','Klara'];
  const NAMES_M = ['Bertram','Cornelius','Emil','Gustav','Ignaz','Konrad','Magnus','Otto','Quirin','Severin','Theodor','Valentin','Xaver','Anton'];
  const JOBS_F = ['Bäckerin','Wirtin','Weberin','Kräuterfrau','Hebamme','Fischerin','Lehrerin','Gärtnerin'];
  const JOBS_M = ['Müller','Pfarrer','Nachtwächter','Hirte','Zimmermann','Fischer','Lehrer','Kutscher'];
  const PLACES = [
    {id:'muehle',  name:'Mühle',      at:'in der Mühle',      icon:'🌾'},
    {id:'kirche',  name:'Kirche',     at:'in der Kirche',     icon:'⛪'},
    {id:'taverne', name:'Taverne',    at:'in der Taverne',    icon:'🍺'},
    {id:'brunnen', name:'Brunnen',    at:'am Brunnen',        icon:'⛲'},
    {id:'wald',    name:'Waldrand',   at:'am Waldrand',       icon:'🌲'},
    {id:'friedhof',name:'Friedhof',   at:'auf dem Friedhof',  icon:'🪦'},
    {id:'markt',   name:'Marktplatz', at:'auf dem Marktplatz',icon:'🏮'}
  ];
  const HOME = {id:'home', name:'Zuhause', at:'zu Hause', icon:'🏠'};
  const TRAITS = {
    hair:  {label:'Haare', vals:['schwarz','braun','blond','rot','grau']},
    head:  {label:'Kopfbedeckung', vals:['Hut','Kopftuch','Mütze','keine']},
    shoes: {label:'Schuhe', vals:['Stiefel','Holzschuhe','Sandalen']}
  };
  // Spuren am Tatort und Gerüchte, passend zu einem Merkmal
  const CLUE = {
    hair:  {schwarz:'Ein langes schwarzes Haar klebt am Tatort.', braun:'Am Tatort liegt ein braunes Haar.', blond:'Ein blondes Haar glänzt im Gras am Tatort.', rot:'Ein rotes Haar hängt an einem Dornenzweig.', grau:'Ein graues Haar liegt neben dem Opfer.'},
    head:  {Hut:'Im Schlamm liegt die abgerissene Krempe eines Hutes.', Kopftuch:'Ein Fetzen von einem Kopftuch hängt am Zaun.', 'Mütze':'Eine Wollfaser von einer Mütze klebt am Tor.', keine:'Der Täter trug nichts auf dem Kopf – im Mondlicht glänzte sein Haar, sagt ein Kind.'},
    shoes: {Stiefel:'Tiefe Abdrücke schwerer Stiefel führen vom Tatort weg.', Holzschuhe:'Man findet Abdrücke von Holzschuhen.', Sandalen:'Im Matsch sind Abdrücke von Sandalen.'}
  };
  const RUMOR = {
    hair:  v => 'Ich habe im Mondlicht ' + ({schwarz:'schwarzes', braun:'braunes', blond:'blondes', rot:'rotes', grau:'graues'})[v] + ' Haar aufblitzen sehen.',
    head:  v => v === 'keine' ? 'Die Gestalt, die ich sah, trug nichts auf dem Kopf.' : 'Die Gestalt, die ich davonlaufen sah, trug ' + ({Hut:'einen Hut', Kopftuch:'ein Kopftuch', 'Mütze':'eine Mütze'})[v] + '.',
    shoes: v => 'Ich habe ' + ({Stiefel:'schwere Stiefel', Holzschuhe:'Holzschuhe', Sandalen:'leise Sandalen'})[v] + ' auf dem Pflaster gehört.'
  };
  const DIFF = {
    leicht: {npcs:8,  wolves:1, questions:5, rumor:.3, sly:.15},
    mittel: {npcs:10, wolves:2, questions:5, rumor:.25, sly:.3},
    schwer: {npcs:12, wolves:3, questions:5, rumor:.2, sly:.4}
  };
  const SKIN = ['#f5d3b3','#eac09a','#d9a77c','#b9825a','#8d5a3b'];
  const HAIRC = {schwarz:'#1c1a1f', braun:'#6b4226', blond:'#e8c36a', rot:'#c4502a', grau:'#a9a9ae'};

  function rng(seed){ let s = seed >>> 0 || 1; return () => { s ^= s << 13; s >>>= 0; s ^= s >>> 17; s ^= s << 5; s >>>= 0; return s / 4294967296; }; }
  const pick = (r, a) => a[Math.floor(r() * a.length)];
  const shuffle = (r, a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--){ const j = Math.floor(r() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };

  function newCase(diff, seed){
    const D = DIFF[diff] || DIFF.mittel, r = rng(seed || (Date.now() ^ (Math.random() * 1e9)));
    const nf = shuffle(r, NAMES_F), nm = shuffle(r, NAMES_M), jf = shuffle(r, JOBS_F), jm = shuffle(r, JOBS_M);
    const npcs = [];
    for (let i = 0; i < D.npcs; i++){
      const f = i % 2 === 0;
      npcs.push({id:i + 1, name: f ? nf[i >> 1] : nm[i >> 1], job: f ? jf[(i >> 1) % jf.length] : jm[(i >> 1) % jm.length], f,
        hair:pick(r, TRAITS.hair.vals), head:pick(r, TRAITS.head.vals), shoes:pick(r, TRAITS.shoes.vals),
        skin:pick(r, SKIN), beard: !f && r() < .35, wolf:false, alive:true, out:null});
    }
    // Wölfe dürfen nicht völlig gleich aussehen wie alle anderen – genug Vielfalt sichern
    shuffle(r, npcs).slice(0, D.wolves).forEach(n => n.wolf = true);
    const c = {diff, D, seed, r, npcs, night:0, nights:[], clues:[], asked:{}, revealed:{}, over:null, log:[]};
    return c;
  }
  const alive = c => c.npcs.filter(n => n.alive);
  const wolves = c => c.npcs.filter(n => n.alive && n.wolf);
  const innocents = c => c.npcs.filter(n => n.alive && !n.wolf);
  const byId = (c, id) => c.npcs.find(n => n.id === id);
  const place = id => id === 'home' ? HOME : PLACES.find(p => p.id === id);

  // Eine Nacht: die Wölfe töten, jeder Bewohner war irgendwo, daraus entstehen Aussagen und eine Spur
  function runNight(c){
    const r = c.r; c.night++;
    const inn = innocents(c), ws = wolves(c);
    if (!inn.length || !ws.length) return null;
    const victim = pick(r, inn);
    const P = pick(r, PLACES).id;
    const loc = {};
    loc[victim.id] = P; ws.forEach(w => loc[w.id] = P);
    const others = PLACES.filter(p => p.id !== P);
    inn.filter(n => n !== victim).forEach(n => { loc[n.id] = r() < .28 ? 'home' : pick(r, others).id; });
    victim.alive = false; victim.out = 'killed'; victim.diedNight = c.night;
    const at = pl => alive(c).filter(n => loc[n.id] === pl);
    const st = {};
    // ehrliche Aussagen
    alive(c).filter(n => !n.wolf).forEach(n => {
      const L = loc[n.id];
      st[n.id] = {claim:L, saw: L === 'home' ? [] : at(L).filter(x => x !== n).map(x => x.id), truth:true};
    });
    // Lügen der Wölfe
    const wl = alive(c).filter(n => n.wolf);
    const occupied = others.filter(p => at(p.id).length);
    const mutual = wl.length >= 2 && r() < .3;
    if (mutual){
      const L = pick(r, others.filter(p => !at(p.id).length).concat(occupied)).id;
      wl.forEach(w => st[w.id] = {claim:L, saw: wl.filter(x => x !== w).map(x => x.id), truth:false});
    } else wl.forEach(w => {
      // Wölfe wählen eine Lüge: zu Hause (nicht prüfbar), allein an einem leeren Ort, oder mit Zeugen an einem belebten Ort
      const empty = others.filter(p => !at(p.id).length);
      const x = r();
      if (x < .3 || (!occupied.length && !empty.length)) st[w.id] = {claim:'home', saw:[], truth:false};
      else if ((x < .3 + c.D.sly && empty.length) || !occupied.length) st[w.id] = {claim:pick(r, empty).id, saw:[], truth:false};
      else { const L = pick(r, occupied).id; st[w.id] = {claim:L, saw:[pick(r, at(L)).id], truth:false}; }
    });
    // Gerüchte: Ehrliche erzählen Wahres über einen Wolf, Wölfe lenken auf falsche Merkmale
    Object.keys(st).forEach(id => {
      if (r() >= c.D.rumor) return;
      const n = byId(c, +id), key = pick(r, Object.keys(TRAITS));
      if (!n.wolf){ const w = pick(r, wl); st[id].rumor = {key, val:w[key]}; }
      else { const wrong = TRAITS[key].vals.filter(v => !wl.some(w => w[key] === v)); if (wrong.length) st[id].rumor = {key, val:pick(r, wrong)}; }
    });
    // Spur am Tatort: ein Merkmal eines Wolfs, möglichst noch nicht verraten
    const w = pick(r, ws);
    const keys = shuffle(r, Object.keys(TRAITS));
    const key = keys.find(k => !c.clues.some(cl => cl.wolf === w.id && cl.key === k)) || keys[0];
    const clue = {night:c.night, key, val:w[key], wolf:w.id, text:CLUE[key][w[key]]};
    c.clues.push(clue);
    const N = {night:c.night, victim:victim.id, place:P, loc, st, clue};
    c.nights.push(N); c.asked = {}; c.questionsLeft = c.D.questions;
    c.log.push({t:'night', night:c.night, victim:victim.id, place:P, clue:clue.text});
    check(c);
    return N;
  }

  function answerText(c, id){
    const N = c.nights[c.nights.length - 1], s = N && N.st[id]; if (!s) return null;
    const names = ids => ids.map(i => byId(c, i).name);
    const join = a => a.length <= 1 ? a.join('') : a.slice(0, -1).join(', ') + ' und ' + a[a.length - 1];
    const h = (id * 7 + c.night * 3) % 3;
    let t;
    if (s.claim === 'home') t = ['Ich war die ganze Nacht zu Hause und habe geschlafen.', 'Ich lag zu Hause im Bett – allein, das kann leider niemand bezeugen.', 'Ich bin früh schlafen gegangen und war daheim.'][h];
    else {
      const p = place(s.claim);
      t = s.saw.length ? ['Ich war ' + p.at + '. Dort ' + (s.saw.length === 1 ? 'war' : 'waren') + ' auch ' + join(names(s.saw)) + '.', 'Ich war ' + p.at + ', zusammen mit ' + join(names(s.saw)) + '.', p.at[0].toUpperCase() + p.at.slice(1) + ' war ich – ' + join(names(s.saw)) + (s.saw.length === 1 ? ' kann' : ' können') + ' das bezeugen.'][h]
        : ['Ich war ' + p.at + ', ganz allein. Niemand weit und breit.', 'Ich war ' + p.at + ' – allein, ich habe niemanden gesehen.', p.at[0].toUpperCase() + p.at.slice(1) + ' war ich. Allein.'][h];
    }
    if (s.rumor) t += ' ' + RUMOR[s.rumor.key](s.rumor.val);
    return t;
  }
  // Verhör: kostet eine Frage, wenn dieser Bewohner heute noch nicht befragt wurde
  function ask(c, id){
    const n = byId(c, id); if (!n || !n.alive || c.over) return null;
    if (!c.asked[id]){ if (c.questionsLeft <= 0) return null; c.questionsLeft--; c.asked[id] = true; c.log.push({t:'ask', night:c.night, id}); }
    const N = c.nights[c.nights.length - 1], s = N.st[id];
    return {id, night:c.night, text:answerText(c, id), claim:s.claim, saw:s.saw.slice(), rumor:s.rumor || null};
  }
  // Anklage: Werwolf oder unschuldig?
  function accuse(c, id){
    const n = byId(c, id); if (!n || !n.alive || c.over) return null;
    n.alive = false; n.out = 'banished'; n.outNight = c.night;
    c.log.push({t:'accuse', night:c.night, id, wolf:n.wolf});
    check(c);
    return {id, wolf:n.wolf};
  }
  function check(c){
    if (!wolves(c).length) c.over = 'win';
    else if (innocents(c).length <= wolves(c).length) c.over = 'lose';
    return c.over;
  }

  // Porträt als SVG – die Merkmale (Haare, Kopfbedeckung, Bart) sind im Bild zu sehen
  function portrait(n, size){
    const hc = HAIRC[n.hair], sk = n.skin, s = size || 120, id = 'p' + n.id;
    const dead = n.alive === false;
    let hairBack = '', hairFront = '', hat = '';
    if (n.f){ hairBack = `<path d="M22,62 C18,30 40,14 60,14 C80,14 102,30 98,62 L102,100 C96,96 90,92 86,80 L34,80 C30,92 24,96 18,100 Z" fill="${hc}"/>`; hairFront = `<path d="M33,48 C38,30 50,26 60,26 C72,26 84,32 88,48 C78,40 66,38 60,38 C52,38 42,40 33,48 Z" fill="${hc}"/>`; }
    else { hairFront = `<path d="M30,52 C28,30 44,18 60,18 C78,18 92,30 90,52 C84,42 76,36 60,36 C46,36 36,42 30,52 Z" fill="${hc}"/>`; }
    if (n.head === 'Hut') hat = `<ellipse cx="60" cy="34" rx="44" ry="9" fill="#3a2a1a"/><path d="M38,34 C38,14 46,8 60,8 C74,8 82,14 82,34 Z" fill="#4a3624"/><rect x="38" y="26" width="44" height="6" fill="#8a2a2a"/>`;
    if (n.head === 'Kopftuch') hat = `<path d="M26,56 C24,26 42,12 60,12 C78,12 96,26 94,56 C88,44 78,34 60,34 C42,34 32,44 26,56 Z" fill="#b8423a"/><g fill="#f3d48a"><circle cx="44" cy="26" r="2.5"/><circle cx="60" cy="20" r="2.5"/><circle cx="76" cy="26" r="2.5"/><circle cx="52" cy="30" r="2"/><circle cx="68" cy="30" r="2"/></g><path d="M86,50 L98,70 L88,66 Z" fill="#b8423a"/>`;
    if (n.head === 'Mütze') hat = `<path d="M30,42 C30,18 46,10 60,10 C74,10 90,18 90,42 Z" fill="#3d5a8a"/><rect x="28" y="36" width="64" height="10" rx="5" fill="#2c4470"/><circle cx="60" cy="9" r="6" fill="#e8e2d0"/>`;
    const beard = n.beard ? `<path d="M40,72 C42,92 52,100 60,100 C68,100 78,92 80,72 C74,82 68,84 60,84 C52,84 46,82 40,72 Z" fill="${hc}"/>` : '';
    const shirt = n.f ? '#7a4a8a' : '#4a6a5a';
    return `<svg viewBox="0 0 120 120" width="${s}" height="${s}" class="pt${dead ? ' ptdead' : ''}" xmlns="http://www.w3.org/2000/svg">
      <defs><radialGradient id="${id}bg" cx=".5" cy=".35"><stop offset="0" stop-color="#3a3550"/><stop offset="1" stop-color="#15131f"/></radialGradient><clipPath id="${id}c"><circle cx="60" cy="60" r="58"/></clipPath></defs>
      <circle cx="60" cy="60" r="58" fill="url(#${id}bg)"/>
      <g clip-path="url(#${id}c)">${hairBack}
      <path d="M18,120 C20,100 36,92 60,92 C84,92 100,100 102,120 Z" fill="${shirt}"/>
      <rect x="52" y="78" width="16" height="16" fill="${sk}"/>
      <ellipse cx="60" cy="58" rx="27" ry="31" fill="${sk}"/>
      <ellipse cx="33" cy="60" rx="5" ry="7" fill="${sk}"/><ellipse cx="87" cy="60" rx="5" ry="7" fill="${sk}"/>
      ${hairFront}${beard}
      <ellipse cx="49" cy="58" rx="3.4" ry="4" fill="#1e1a22"/><ellipse cx="71" cy="58" rx="3.4" ry="4" fill="#1e1a22"/>
      <path d="M43,50 Q49,47 55,50 M65,50 Q71,47 77,50" stroke="${n.hair === 'blond' ? '#a8823a' : hc}" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <path d="M60,60 L57,70 L62,70" stroke="#00000033" stroke-width="2" fill="none" stroke-linecap="round"/>
      <path d="M52,78 Q60,${n.beard ? 80 : 83} 68,78" stroke="#7a3a3a" stroke-width="2.4" fill="none" stroke-linecap="round"/>
      <circle cx="44" cy="68" r="4" fill="#ff8a8a" opacity=".25"/><circle cx="76" cy="68" r="4" fill="#ff8a8a" opacity=".25"/>
      ${hat}</g>
      <circle cx="60" cy="60" r="57" fill="none" stroke="#e7c37888" stroke-width="2"/>
      ${dead ? '<circle cx="60" cy="60" r="58" fill="#000" opacity=".45"/>' : ''}
    </svg>`;
  }
  const traitText = n => `Haare ${n.hair} · ${n.head === 'keine' ? 'ohne Kopfbedeckung' : n.head} · ${n.shoes}`;
  // öffentliche Sicht auf einen Bewohner (ohne Geheimnis)
  const pub = n => ({id:n.id, name:n.name, job:n.job, f:n.f, hair:n.hair, head:n.head, shoes:n.shoes, skin:n.skin, beard:n.beard, alive:n.alive, out:n.out, wolf: n.out === 'banished' || n.revealed ? n.wolf : undefined});

  root.INV = {newCase, runNight, ask, accuse, check, portrait, traitText, pub, place, PLACES, HOME, TRAITS, DIFF, alive, wolves, innocents, byId};
  if (typeof module !== 'undefined') module.exports = root.INV;
})(typeof window !== 'undefined' ? window : globalThis);
