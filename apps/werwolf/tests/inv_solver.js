// Prüft, ob Fälle von „Mondtal ermittelt“ mit vernünftigem Nachdenken lösbar sind (einfacher Löser-Bot).
const INV = require('../assets/inv_engine.js');
function play(diff, seed, smart){
  const c = INV.newCase(diff, seed); const score = {}; const known = {};   // known: per Nacht gesammelte Aussagen
  const add = (id, v) => score[id] = (score[id] || 0) + v;
  let days = 0;
  while (!c.over){
    INV.runNight(c); if (c.over) break; days++;
    const N = c.nights.length; const st = known[N] = {};
    const cand = INV.alive(c);
    // Fragen: zuerst wer zu einer Spur passt, dann zufällig
    const clueMatch = n => c.clues.filter(cl => n[cl.key] === cl.val).length;
    const order = cand.slice().sort((a, b) => (smart ? clueMatch(b) - clueMatch(a) + (score[b.id]||0) - (score[a.id]||0) : 0) + (Math.random() - .5));
    for (const n of order){ if (c.questionsLeft <= 0) break; const a = INV.ask(c, n.id); if (a) st[n.id] = a; }
    // Widersprüche finden
    Object.values(st).forEach(a => {
      if (a.claim === 'home') add(a.id, .35);
      a.saw.forEach(s => { const b = st[s]; if (!b) return;
        if (b.claim !== a.claim || !b.saw.includes(a.id)){ add(a.id, 1); add(s, 1); } else { add(a.id, -.4); add(s, -.4); } });
      // jemand anderes am selben Ort, der mich nicht gesehen hat
      Object.values(st).forEach(b => { if (b !== a && b.claim === a.claim && a.claim !== 'home' && !b.saw.includes(a.id)){ add(a.id, .6); add(b.id, .6); } });
    });
    const sc = n => (score[n.id] || 0) + 1.1 * clueMatch(n);
    const rank = INV.alive(c).sort((a, b) => sc(b) - sc(a));
    const top = rank[0], second = rank[1];
    if (sc(top) - (second ? sc(second) : 0) >= .9 || INV.innocents(c).length - INV.wolves(c).length <= 1) INV.accuse(c, top.id);
  }
  return {win: c.over === 'win', days, wrong: c.log.filter(l => l.t === 'accuse' && !l.wolf).length};
}
for (const d of ['leicht','mittel','schwer']) for (const smart of [false, true]){
  let w = 0, days = 0, wrong = 0; const n = 2000;
  for (let i = 1; i <= n; i++){ const r = play(d, i * 7919, smart); w += r.win; days += r.days; wrong += r.wrong; }
  console.log(d.padEnd(7), smart ? 'klug ' : 'naiv ', 'Sieg', (100 * w / n).toFixed(0) + '%', 'Tage Ø', (days / n).toFixed(1), 'Fehlanklagen Ø', (wrong / n).toFixed(2));
}
const c = INV.newCase('mittel', 42); INV.runNight(c); console.log(c.clues[0].text); INV.alive(c).slice(0, 4).forEach(n => console.log(n.name, n.wolf ? '(W)' : '', '→', INV.ask(c, n.id).text));
