// midnox Werwolf – Spielmodus „Mondtal ermittelt“ (1–6 Spieler gemeinsam gegen die Werwölfe)
// Nutzt die Hilfsfunktionen aus tv.html (G, show, NARR, SND, view, setDay, sleep, esc, toast …) und die Fall-Engine INV.
'use strict';
const INVG = (function(){
  const DIFF_NAME = {leicht:'Leicht', mittel:'Mittel', schwer:'Schwer'};
  let run = 0;
  const C = () => G.inv;
  const ok = () => G.run === run;
  const pt = (n, s) => INV.portrait(n, s);
  const P = id => INV.place(id);

  // ---------------------------------------------------------- Ablauf
  async function start(){
    run = ++G.run; G.waiting = {}; G.paused = false;
    G.inv = INV.newCase(G.settings.diff || 'mittel');
    G.invAns = {}; G.invReady = {}; G.invPicks = {}; G.phase = 'inv_intro';
    SND.loop('mus', 'music_night'); SND.loop('amb', 'amb_night'); setDay(false, true);
    G.players.forEach(p => { p.alive = true; p.role = null; });
    const c = C(), wn = c.D.wolves;
    await show(`<div class="center" style="gap:2.2vh"><div class="brand">MONDTAL ERMITTELT · ${DIFF_NAME[c.diff].toUpperCase()}</div>
      <div class="title" style="font-size:6.4vh">Die Bewohner von Mondtal</div>
      <div class="sub mut" style="font-size:2.5vh">${wn === 1 ? 'Einer von ihnen ist ein Werwolf.' : wn + ' von ihnen sind Werwölfe.'} Findet ${wn === 1 ? 'ihn' : 'sie'}, bevor das Dorf fällt.</div>
      <div class="cast">${c.npcs.map((n, i) => `<div class="castc" style="animation-delay:${(i * .09).toFixed(2)}s">${pt(n, 96)}<b>${esc(n.name)}</b><span>${esc(n.job)}</span></div>`).join('')}</div>
      <div class="hintline">Merkt euch die Gesichter – Haare und Kopfbedeckung sind wichtige Spuren.</div></div>`);
    pushAll();
    await NARR.say('inv_intro'); if (!ok()) return;
    await NARR.say('inv_rules'); if (!ok()) return;
    await waitGo(25000); if (!ok()) return;
    for (;;){
      await night(); if (!ok()) return;
      if (C().over){ await end(); return; }
      await day(); if (!ok()) return;
      if (C().over){ await end(); return; }
    }
  }
  function waitGo(ms){
    return new Promise(res => { G.invGo = res; setTimeout(() => { if (G.invGo === res){ G.invGo = null; res(); } }, ms / SPD); });
  }
  function go(){ const f = G.invGo; G.invGo = null; if (f) f(); }

  async function night(){
    const c = C(); G.phase = 'inv_night'; setDay(false, true);
    SND.loop('amb', 'amb_night'); SND.loop('mus', 'music_night');
    await show(`<div class="center"><div class="brand">${c.night + 1}. NACHT</div><div class="title">Die Nacht bricht herein</div><div class="sub mut">Irgendwo in Mondtal schleichen die Werwölfe umher …</div><div class="awake"><span></span><span></span><span></span></div></div>`);
    pushAll();
    SND.play('howl', .8); await NARR.say('nightfall'); await sleep(2500);
    INV.runNight(c); G.invAns = {}; G.invReady = {}; G.invPicks = {};
    // Morgen
    G.phase = 'inv_dawn'; setDay(true);
    SND.loop('mus', null); SND.loop('amb', 'amb_day'); SND.play('morning', .8);
    const N = c.nights[c.nights.length - 1], v = INV.byId(c, N.victim), pl = P(N.place);
    await show(`<div class="center"><div class="brand">${c.night}. TAG</div><div class="title">Der Morgen graut</div></div>`);
    await NARR.say('dawn'); if (!ok()) return;
    SND.play('bell', .8);
    await show(`<div class="center"><div class="deathcard">${pt(v, 220)}<div class="title" style="font-size:6.5vh">${esc(v.name)}</div>
      <div class="sub">${esc(v.job)} · tot aufgefunden ${pl.at} ${pl.icon}</div></div></div>${CLAW}`);
    SND.play('howl', .35); await NARR.say('found'); await sleep(1800); if (!ok()) return;
    if (c.over) return;
    SND.play('seer', .6);
    await show(`<div class="center" style="gap:2.6vh"><div class="brand">SPUR AM TATORT · ${pl.name.toUpperCase()}</div><div class="clueicon">🔎</div>
      <div class="title" style="font-size:5vh;max-width:80vw">${esc(N.clue.text)}</div>
      <div class="sub mut">Einer der Werwölfe hat ${traitPhrase(N.clue)}.</div></div>`);
    await NARR.say('inv_clue'); await sleep(2600);
  }
  function traitPhrase(cl){
    if (cl.key === 'hair') return ({schwarz:'schwarze', braun:'braune', blond:'blonde', rot:'rote', grau:'graue'})[cl.val] + ' Haare';
    if (cl.key === 'head') return cl.val === 'keine' ? 'keine Kopfbedeckung' : ({Hut:'einen Hut', Kopftuch:'ein Kopftuch', 'Mütze':'eine Mütze'})[cl.val];
    return ({Stiefel:'Stiefel', Holzschuhe:'Holzschuhe', Sandalen:'Sandalen'})[cl.val] + ' an';
  }

  async function day(){
    const c = C(); G.phase = 'inv_day'; setDay(true);
    SND.loop('mus', 'music_lobby');
    renderBoard(false); pushAll();
    await NARR.say('inv_ask');
    await new Promise(res => { G.invDayDone = res; });
    G.invDayDone = null; if (!ok()) return;
    await accuse();
  }
  function dayDone(){ const f = G.invDayDone; G.invDayDone = null; if (f) f(); }

  async function accuse(){
    const c = C(); G.phase = 'inv_accuse'; G.invPicks = {}; G.invLocked = {};
    SND.loop('mus', null); SND.play('heartbeat', .7);
    renderAccuse(); pushAll();
    NARR.say('inv_accuse');
    await new Promise(res => { G.invAccDone = res; });
    G.invAccDone = null; if (!ok()) return;
    const ps = G.players, vals = ps.map(p => G.invPicks[p.pid]);
    const same = vals.length && vals.every(v => v === vals[0]);
    if (!same){ await show(`<div class="center"><div class="title" style="font-size:6vh">Uneinig</div><div class="sub">Ihr habt verschiedene Personen angeklagt – heute wird niemand verbannt.</div></div>`); await NARR.say('inv_split'); return; }
    if (!vals[0]){ await show(`<div class="center"><div class="title" style="font-size:6vh">Gnade</div><div class="sub">Ihr verschont heute alle Bewohner.</div></div>`); await NARR.say('inv_none'); return; }
    const n = INV.byId(c, vals[0]);
    await show(`<div class="center"><div class="deathcard">${pt(n, 220)}<div class="title" style="font-size:6.5vh">${esc(n.name)}</div><div class="sub mut">wird angeklagt und verbannt …</div></div></div>`);
    SND.play('heartbeat', .8); await sleep(2600);
    const res = INV.accuse(c, n.id);
    SND.play(res.wolf ? 'reveal' : 'bell', .9);
    await show(`<div class="center"><div class="deathcard">${pt(Object.assign({}, n, {alive:true}), 220)}<div class="title" style="font-size:6.5vh">${esc(n.name)}</div>
      <img class="medal flip" src="${R[res.wolf ? 'werwolf' : 'dorf'].img}" style="width:22vh;height:22vh"><h2>${res.wolf ? 'Ein Werwolf!' : 'Unschuldig!'}</h2></div></div>`);
    pushAll();
    await NARR.say(res.wolf ? 'inv_wolf' : 'inv_innocent');
    if (res.wolf && !c.over) await NARR.say('inv_more');
    await sleep(1200);
  }

  async function end(){
    const c = C(); const win = c.over === 'win'; G.phase = 'invend';
    setDay(win, !win); SND.loop('mus', null); SND.loop('amb', win ? 'amb_day' : 'amb_night');
    SND.play(win ? 'win_village' : 'win_wolves', 1);
    const wrong = c.log.filter(l => l.t === 'accuse' && !l.wolf).length, dead = c.npcs.filter(n => n.out === 'killed').length;
    const ws = c.npcs.filter(n => n.wolf);
    await show(`<div class="center" style="gap:2.4vh"><img class="medal glow" src="${R[win ? 'dorf' : 'werwolf'].img}" style="width:20vh;height:20vh">
      <div class="title">${win ? 'Mondtal ist gerettet!' : 'Die Werwölfe haben gesiegt'}</div>
      <div class="sub">${ws.length === 1 ? 'Der Werwolf war:' : 'Die Werwölfe waren:'}</div>
      <div class="cast">${ws.map(n => `<div class="castc">${pt(Object.assign({}, n, {alive:true}), 120)}<b>${esc(n.name)}</b><span>${esc(n.job)} · ${n.out === 'banished' ? 'entlarvt ✓' : 'nicht gefunden'}</span></div>`).join('')}</div>
      <div class="sub mut" style="font-size:2.3vh">${c.night} ${c.night === 1 ? 'Nacht' : 'Nächte'} · ${dead} ${dead === 1 ? 'Opfer' : 'Opfer'} · ${wrong} ${wrong === 1 ? 'Fehlanklage' : 'Fehlanklagen'} · ${DIFF_NAME[c.diff]}</div>
      <div class="hintline">OK: neuer Fall · Zurück: Lobby</div></div>`);
    pushAll();
    await NARR.say(win ? 'inv_win' : 'inv_lose');
  }

  // ---------------------------------------------------------- TV-Ansichten
  function board(){
    const c = C(), N = c.nights[c.nights.length - 1];
    const clueKeys = c.clues.map(cl => cl.key + ':' + cl.val);
    const hl = (n, k) => clueKeys.includes(k + ':' + n[k]) ? 'hit' : '';
    const cards = c.npcs.map(n => {
      const a = G.invAns[n.id];
      let st = '';
      if (n.out === 'killed') st = `<div class="st dead">✝ ${n.diedNight}. Nacht</div>`;
      else if (n.out === 'banished') st = `<div class="st ${n.wolf ? 'wolf' : 'inno'}">${n.wolf ? '🐺 Werwolf' : 'unschuldig verbannt'}</div>`;
      else if (a) st = `<div class="st said">${P(a.claim).icon} ${esc(P(a.claim).name)}</div>`;
      return `<div class="npc ${n.alive ? '' : 'gone'} ${a ? 'asked' : ''}">${pt(n, 64)}<div class="ni"><b>${esc(n.name)}</b><span class="job">${esc(n.job)}</span>
        <span class="tr"><i class="${hl(n, 'hair')}">${n.hair}</i> · <i class="${hl(n, 'head')}">${n.head === 'keine' ? 'ohne' : n.head}</i> · <i class="${hl(n, 'shoes')}">${n.shoes}</i></span>${st}</div></div>`;
    }).join('');
    // Ortsplan: wer sagt, wo er war – und wen er gesehen hat
    const rows = INV.PLACES.concat([INV.HOME]).map(pl => {
      const who = Object.values(G.invAns).filter(a => a.claim === pl.id);
      const crime = N && N.place === pl.id;
      if (!who.length && !crime) return '';
      return `<div class="prow ${crime ? 'crime' : ''}"><span class="pic">${pl.icon}</span><b>${pl.name}</b>${crime ? '<span class="tat">Tatort</span>' : ''}
        <span class="pw">${who.map(a => `${esc(INV.byId(c, a.id).name)}${a.saw.length ? ` <em>(sah ${a.saw.map(s => esc(INV.byId(c, s).name)).join(', ')})</em>` : (pl.id === 'home' ? '' : ' <em>(allein)</em>')}`).join(' · ') || '<em>niemand befragt</em>'}</span></div>`;
    }).join('');
    const rum = Object.values(G.invAns).filter(a => a.rumor).map(a => `<div class="rum">💬 <b>${esc(INV.byId(c, a.id).name)}:</b> ${esc(rumorShort(a.rumor))}</div>`).join('');
    return `<div class="invtop"><div><div class="brand">${c.night}. TAG · ERMITTLUNG</div><div class="title" style="font-size:4.6vh">Wer lügt?</div></div>
      <div class="qleft">${'<span class="q on"></span>'.repeat(c.questionsLeft)}${'<span class="q"></span>'.repeat(c.D.questions - c.questionsLeft)}<b>${c.questionsLeft}</b> ${c.questionsLeft === 1 ? 'Frage' : 'Fragen'} übrig</div></div>
    <div class="invmain"><div class="npcs">${cards}</div>
      <div class="side"><div class="panel sbox"><div class="cph">Spuren</div>${c.clues.map(cl => `<div class="clue"><span>${cl.night}.</span>${esc(cl.text)}</div>`).join('')}</div>
      <div class="panel sbox grow"><div class="cph">Ortsplan der Nacht</div>${rows || '<div class="mut">Noch niemand befragt – verhört die Bewohner am Handy.</div>'}${rum}</div></div></div>
    <div class="hintline">Verhört am Handy · Widersprüche entlarven die Wölfe · OK: zur Anklage</div>`;
  }
  function rumorShort(r){ return r.key === 'hair' ? 'sah ' + r.val + 'es Haar' : r.key === 'head' ? (r.val === 'keine' ? 'Gestalt ohne Kopfbedeckung' : 'Gestalt mit ' + r.val) : 'hörte ' + r.val; }
  function renderBoard(fast){ show(board(), fast !== false); }
  // Antworten nacheinander groß am TV zeigen (Warteschlange, falls mehrere gleichzeitig fragen)
  const popQ = []; let popBusy = false;
  function popAnswer(a){ popQ.push(a); if (!popBusy) nextPop(); }
  function nextPop(){
    const a = popQ.shift(); if (!a || !C()){ popBusy = false; return; }
    popBusy = true;
    const n = INV.byId(C(), a.id), hold = (popQ.length ? 4200 : 6500) / SPD;
    const el = document.createElement('div'); el.className = 'invpop panel';
    el.innerHTML = `${pt(n, 130)}<div><b>${esc(n.name)}</b><span class="mut"> · ${esc(n.job)}</span><p>„${esc(a.text)}“</p></div>`;
    document.body.appendChild(el);
    setTimeout(() => el.classList.add('out'), hold);
    setTimeout(() => { el.remove(); nextPop(); }, hold + 650 / SPD);
  }
  function renderAccuse(){
    const c = C();
    const picks = id => G.players.filter(p => G.invPicks[p.pid] === id);
    show(`<div class="center" style="gap:2.4vh"><div class="brand">${c.night}. TAG · ANKLAGE</div><div class="title" style="font-size:6vh">Wen klagt ihr an?</div>
      <div class="acc">${INV.alive(c).map(n => `<div class="accn ${picks(n.id).length ? 'hot' : ''}">${pt(n, 84)}<b>${esc(n.name)}</b><div class="votes">${picks(n.id).map(p => avatar(p, '', G.invLocked[p.pid] ? '' : 'opacity:.55')).join('')}</div></div>`).join('')}</div>
      <div class="hintline">${G.players.length > 1 ? 'Nur wenn ihr euch einig seid, wird verbannt.' : 'Wähle am Handy.'} ${picks(0).length ? '· ' + picks(0).map(p => esc(p.name)).join(', ') + ': niemanden' : ''}</div></div>`, true);
  }

  // ---------------------------------------------------------- Handy-Ansichten
  function phoneView(p){
    const c = C(); if (!c) return;
    const npcs = c.npcs.map(INV.pub);
    const base = {mode:'inv', npcs, clues:c.clues.map(cl => ({night:cl.night, text:cl.text, key:cl.key, val:cl.val})), night:c.night, diff:c.diff};
    if (G.phase === 'inv_intro') return view(p, Object.assign(base, {s:'inv_intro', wolves:c.D.wolves}));
    if (G.phase === 'inv_night' || G.phase === 'inv_dawn') return view(p, Object.assign(base, {s:'wait', title: G.phase === 'inv_night' ? 'Die Nacht' : 'Der Morgen', text:'Schaut auf den Fernseher.'}));
    if (G.phase === 'inv_day') return view(p, Object.assign(base, {s:'inv_day', q:c.questionsLeft, qmax:c.D.questions, ans:Object.values(G.invAns), ready:!!G.invReady[p.pid], readyN:Object.keys(G.invReady).length, total:G.players.length}));
    if (G.phase === 'inv_accuse') return view(p, Object.assign(base, {s:'inv_accuse', pick:G.invPicks[p.pid], locked:!!G.invLocked[p.pid],
      others:G.players.filter(q => q !== p).map(q => ({name:q.name, color:q.color, pick:G.invPicks[q.pid], locked:!!G.invLocked[q.pid]}))}));
    if (G.phase === 'invend') return view(p, Object.assign(base, {s:'inv_end', win:c.over === 'win', wolvesAll:c.npcs.filter(n => n.wolf).map(INV.pub).map(x => Object.assign(x, {wolf:true}))}));
    return view(p, Object.assign(base, {s:'wait', title:'Einen Moment …', text:'Schaut auf den Fernseher.'}));
  }
  function pushAll(){ G.players.forEach(phoneView); }

  // ---------------------------------------------------------- Eingaben
  function onEv(p, d){
    const c = C(); if (!c) return false;
    if (d.a === 'go' && G.phase === 'inv_intro'){ go(); return true; }
    if (d.a === 'ask' && G.phase === 'inv_day'){
      const a = INV.ask(c, d.id);
      if (!a) return true;
      if (!G.invAns[a.id]){ G.invAns[a.id] = a; SND.play('chime', .5); popAnswer(a); }
      renderBoard(true); pushAll(); return true;
    }
    if (d.a === 'ready' && G.phase === 'inv_day'){
      if (G.invReady[p.pid]) delete G.invReady[p.pid]; else G.invReady[p.pid] = 1;
      if (G.players.every(q => G.invReady[q.pid])) dayDone(); else { toast(p.name + (G.invReady[p.pid] ? ' ist bereit zur Anklage' : ' ermittelt weiter')); pushAll(); }
      return true;
    }
    if (d.a === 'pick' && G.phase === 'inv_accuse'){
      if (G.invLocked[p.pid]) return true;
      G.invPicks[p.pid] = d.id || 0; SND.play('vote', .4); renderAccuse(); pushAll(); return true;
    }
    if (d.a === 'lock' && G.phase === 'inv_accuse'){
      if (G.invPicks[p.pid] === undefined) return true;
      G.invLocked[p.pid] = !G.invLocked[p.pid];
      renderAccuse(); pushAll();
      if (G.players.every(q => G.invLocked[q.pid])){ const f = G.invAccDone; if (f) setTimeout(f, 600); }
      return true;
    }
    return false;
  }
  function key(k){
    if (G.phase === 'inv_intro' && k === 'ok'){ go(); return true; }
    if (G.phase === 'inv_day' && k === 'ok'){ dayDone(); return true; }
    if (G.phase === 'invend'){ if (k === 'ok'){ start(); return true; } if (k === 'back'){ backToLobby(); return true; } return true; }
    return false;
  }
  function refresh(p){ phoneView(p); }
  return {start, onEv, key, refresh, pushAll};
})();
