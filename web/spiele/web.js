// midnox Spiele im Browser: Ersatz für die Fire-TV-Fernbedienung (Touch-Steuerkreuz, Vollbild, Zurück zur Übersicht)
(function () {
  'use strict';
  const GAME = (document.currentScript && document.currentScript.dataset.game) || '';
  // Eingebettet im Forum (WoltLab-Plugin): Ergebnisse an die Forenseite melden
  const Q = new URLSearchParams(location.search), EMBED = window.parent !== window && Q.get('embed') === '1', USER = (Q.get('user') || '').slice(0, 16);
  const post = m => { try { parent.postMessage(m, location.origin); } catch (e) {} };
  window.MIDNOX_SCORE = (mode, score, label) => { if (EMBED && score > 0) post({ type: 'midnox-score', game: GAME, mode: String(mode), score: Math.round(score), label: label || '' }); };
  // Die Apps rufen Android.exit() auf – im Browser geht es zurück zur Spieleübersicht
  if (!window.Android) window.Android = { exit() { if (EMBED) post({ type: 'midnox-exit' }); else location.href = '../'; } };
  addEventListener('load', () => {
    let L = null; try { L = LB; } catch (e) { return; }
    if (!L || !L.submit) return;
    const orig = L.submit.bind(L);
    if (USER && L.name) L.name = () => USER;
    if (GAME === 'arcade') L.submit = (id, name, score) => { let lab = id; try { for (const g of GAMES) for (const m of g.modes) if (m.id === id) lab = g.n.toLowerCase().replace(/(^|[\s-])\S/g, c => c.toUpperCase()) + (g.modes.length > 1 ? ' · ' + m.n : ''); } catch (e) {} window.MIDNOX_SCORE(id, score, lab); return orig(id, name, score); };
    else if (GAME === 'netz') L.submit = o => { if (o && /^c-[a-z]/.test(o.day || '')) { const id = o.day.slice(2); let lab = id; try { lab = MAPS[id].name; } catch (e) {} window.MIDNOX_SCORE(id, o.score, lab); } return orig(o); };
    else if (GAME === 'leitstelle') L.submit = (id, score) => { let lab = id; try { for (const c of CITIES) for (const sh of c.SHIFTS) for (const r in ROLES) if (sh.id + ROLES[r].lb === id) lab = c.n + ' · ' + sh.n + (r !== 'vm' ? ' (' + ROLES[r].n + ')' : ''); } catch (e) {} window.MIDNOX_SCORE(id, score, lab); return orig(id, score); };
  });

  const tv = () => { try { if (typeof TV !== 'undefined' && TV) return TV; } catch (e) {} return window.TV; };
  const send = (k, rep) => { const T = tv(); if (T && T.key) T.key(k, !!rep); };
  const up = k => { const T = tv(); if (T && T.up) T.up(k); };

  // App in den Hintergrund / zurück (wie beim Fernseher)
  document.addEventListener('visibilitychange', () => { try { if (document.hidden) { if (window.APP_PAUSE) window.APP_PAUSE(); } else if (window.APP_RESUME) window.APP_RESUME(); } catch (e) {} });

  const css = `
  #mxw-top{position:fixed;top:8px;right:8px;z-index:99999;display:flex;gap:6px;font:600 14px system-ui,sans-serif}
  #mxw-top a,#mxw-top button{background:rgba(18,12,46,.78);color:#e9d5ff;border:1px solid rgba(168,85,247,.55);border-radius:10px;padding:6px 10px;cursor:pointer;text-decoration:none;font:inherit;backdrop-filter:blur(4px)}
  #mxw-top a:hover,#mxw-top button:hover{background:#7c3aed;color:#fff}
  #mxw-pad{position:fixed;inset:auto 0 0 0;z-index:99998;pointer-events:none;display:none;justify-content:space-between;align-items:flex-end;padding:0 14px 14px}
  #mxw-pad.on{display:flex}
  body:has(#menu.on) #mxw-pad,body:has(#layer .dim) #mxw-pad{opacity:.28}
  .mxw-dp{position:relative;width:min(38vh,170px);height:min(38vh,170px);pointer-events:none}
  .mxw-b{position:absolute;pointer-events:auto;user-select:none;-webkit-user-select:none;touch-action:none;display:flex;align-items:center;justify-content:center;background:rgba(18,12,46,.55);border:2px solid rgba(236,72,153,.6);color:#fff;font:800 20px system-ui,sans-serif;border-radius:16px;box-shadow:0 0 14px rgba(168,85,247,.35)}
  .mxw-b.dn{background:rgba(219,39,119,.85)}
  .mxw-dp .mxw-b{width:34%;height:34%}
  .mxw-u{left:33%;top:0}.mxw-d{left:33%;bottom:0}.mxw-l{left:0;top:33%}.mxw-r{right:0;top:33%}
  .mxw-act{position:relative;width:min(44vh,200px);height:min(38vh,170px);pointer-events:none}
  .mxw-ok{right:0;bottom:6%;width:46%;height:46%;border-radius:50%!important;font-size:22px}
  .mxw-bk{right:50%;bottom:0;width:30%;height:28%;font-size:14px}
  .mxw-mn{right:50%;bottom:34%;width:30%;height:28%;font-size:18px}
  .mxw-pp{right:4%;top:0;width:30%;height:26%;font-size:16px}
  .mxw-ff{right:38%;top:0;width:24%;height:26%;font-size:14px}
  #mxw-rot{position:fixed;inset:0;z-index:100000;display:none;align-items:center;justify-content:center;flex-direction:column;gap:12px;background:#05060f;color:#e9d5ff;font:700 20px system-ui,sans-serif;text-align:center;padding:20px}
  @media (orientation:portrait) and (pointer:coarse){#mxw-rot{display:flex}}
  `;
  const st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);

  const top = document.createElement('div'); top.id = 'mxw-top';
  top.innerHTML = '<a href="../" title="Zur Spieleübersicht">⌂ Spiele</a><button id="mxw-padb" title="Steuerkreuz ein/aus">🎮</button><button id="mxw-fs" title="Vollbild">⛶</button>';
  const pad = document.createElement('div'); pad.id = 'mxw-pad';
  pad.innerHTML = '<div class="mxw-dp"><div class="mxw-b mxw-u" data-k="up">▲</div><div class="mxw-b mxw-l" data-k="left">◀</div><div class="mxw-b mxw-r" data-k="right">▶</div><div class="mxw-b mxw-d" data-k="down">▼</div></div>' +
    '<div class="mxw-act"><div class="mxw-b mxw-ff" data-k="ff">⏩</div><div class="mxw-b mxw-pp" data-k="playpause">⏯</div><div class="mxw-b mxw-mn" data-k="menu">≡</div><div class="mxw-b mxw-bk" data-k="back">Zurück</div><div class="mxw-b mxw-ok" data-k="ok">OK</div></div>';
  const rot = document.createElement('div'); rot.id = 'mxw-rot'; rot.innerHTML = '<div style="font-size:64px">📱↻</div><div>Bitte das Handy quer halten</div>';
  const add = () => { document.body.appendChild(top); document.body.appendChild(pad); document.body.appendChild(rot); };
  if (EMBED) top.firstChild.remove();
  if (document.body) add(); else addEventListener('DOMContentLoaded', add);

  // Steuerkreuz: bei Touch-Geräten automatisch an (außer Netz – das hat eigene Fingersteuerung)
  const touch = matchMedia('(pointer:coarse)').matches || navigator.maxTouchPoints > 0;
  let padOn; try { padOn = JSON.parse(localStorage.getItem('mxw_pad_' + GAME)); } catch (e) {}
  if (padOn == null) padOn = touch && GAME !== 'netz';
  const setPad = on => { padOn = on; pad.classList.toggle('on', on); try { localStorage.setItem('mxw_pad_' + GAME, JSON.stringify(on)); } catch (e) {} };
  setPad(padOn);
  top.querySelector('#mxw-padb').onclick = e => { e.stopPropagation(); setPad(!padOn); };
  top.querySelector('#mxw-fs').onclick = e => { e.stopPropagation(); const d = document; try { if (d.fullscreenElement) d.exitFullscreen(); else { d.documentElement.requestFullscreen({ navigationUI: 'hide' }).then(() => { try { screen.orientation.lock('landscape'); } catch (er) {} }).catch(() => {}); } } catch (er) {} };

  // Gedrückt halten = Tastenwiederholung wie auf der Fernbedienung
  pad.querySelectorAll('.mxw-b').forEach(b => {
    const k = b.dataset.k; let t1 = 0, t2 = 0, down = false;
    const stop = e => { if (!down) return; down = false; b.classList.remove('dn'); clearTimeout(t1); clearInterval(t2); up(k); if (e) e.preventDefault(); };
    b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch (er) {} down = true; b.classList.add('dn'); send(k, false); if (navigator.vibrate) navigator.vibrate(8);
      if (['up', 'down', 'left', 'right'].includes(k)) t1 = setTimeout(() => { t2 = setInterval(() => send(k, true), 85); }, 330); });
    b.addEventListener('pointerup', stop); b.addEventListener('pointercancel', stop); b.addEventListener('lostpointercapture', () => stop());
    b.addEventListener('contextmenu', e => e.preventDefault());
  });
  // Tastatur: Taste loslassen weitergeben (für gehaltene Richtungen), auch für Spiele ohne eigenes keyup
  const KU = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right', Enter: 'ok', ' ': 'ok' };
  if (GAME === 'leitstelle' || GAME === 'netz') addEventListener('keyup', e => { if (KU[e.key]) up(KU[e.key]); });
})();
