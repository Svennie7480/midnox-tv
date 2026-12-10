// midnox – Touch-Bedienung für Tablets (nur Amazon-Ausgabe, wird von build.sh in tv.html eingehängt).
// Übersetzt Antippen in die vorhandenen Fernbedienungs-Befehle TV.key('left'|'right'|'up'|'down'|'ok'|'back'|'menu').
// Auf Fire TV (kein Touchscreen) bleibt alles wie gehabt.
(function(){
  if (!(('ontouchstart' in window) || navigator.maxTouchPoints > 0)) return;
  const K = k => { try { TV.key(k); } catch (e) {} };

  // Auswahl-Gruppen: Spielkarten (Party/Kartentisch), Fälle und Optionen (Krimi)
  const GROUPS = [ { s: '.gcard', mv: 'h' }, { s: '.case', mv: 'h' }, { s: '.opt', mv: 'v' } ];
  const sig = el => ((el.querySelector('h2,small') || el).textContent || '').trim();
  const all = s => Array.from(document.querySelectorAll(s));
  const live = s => all(s).find(x => x.classList.contains('sel') && !x.classList.contains('dim'));

  function pick(el, g, ev){
    const id = sig(el), find = () => all(g.s).find(x => sig(x) === id);
    // Zeile aktivieren (Krimi-Lobby: Fälle / Spielmodus / Zeit liegen in Zeilen übereinander)
    for (const d of ['up', 'down']) { let n = 0; while (!live(g.s) && n++ < 4) K(d); if (live(g.s)) break; }
    let t = find(); if (!t) return;
    if (!t.classList.contains('sel') || t.classList.contains('dim')) {
      // erstes Antippen: nur auswählen
      for (let n = 0; n < 30; n++) {
        t = find(); const cur = live(g.s); if (!t || !cur || t === cur) break;
        const fwd = all(g.s).indexOf(t) > all(g.s).indexOf(cur);
        K(g.mv === 'h' ? (fwd ? 'right' : 'left') : (fwd ? 'down' : 'up'));
      }
      return;
    }
    // schon ausgewählt: Wert-Umschalter (◀ … ▶) links/rechts, sonst starten
    if (/◀[\s\S]*▶/.test(t.textContent)) { const r = t.getBoundingClientRect(); K(ev.clientX < r.left + r.width / 2 ? 'left' : 'right'); return; }
    K('ok');
  }

  document.addEventListener('click', ev => {
    if (ev.target.closest('#mxTouch')) return;
    const df = ev.target.closest('.df');                 // Krimi Detektiv-Modus: Elemente haben eigene Aktion
    if (df && df._ok) { df._ok(); return; }
    for (const g of GROUPS) { const el = ev.target.closest(g.s); if (el) { pick(el, g, ev); return; } }
  }, true);

  // Leiste unten rechts: Zurück · Ton · OK
  const css = document.createElement('style');
  css.textContent = '#mxTouch{position:fixed;right:2vh;bottom:2vh;z-index:99999;display:flex;gap:1.4vh;opacity:.85}'
    + '#mxTouch button{font:600 2.6vh system-ui,sans-serif;color:#fff;background:#1d1a2ecc;border:.25vh solid #a78bfa66;border-radius:1.6vh;padding:1.2vh 2vh;min-width:8vh;-webkit-tap-highlight-color:transparent}'
    + '#mxTouch button:active{background:#7c3aed}#mxTouch .ok{background:#7c3aedcc;border-color:#c4b5fd}';
  document.head.appendChild(css);
  const bar = document.createElement('div'); bar.id = 'mxTouch';
  [['↩', 'back', ''], ['🔊', 'menu', ''], ['OK', 'ok', 'ok']].forEach(([l, k, c]) => {
    const b = document.createElement('button'); b.textContent = l; b.className = c;
    b.addEventListener('click', e => { e.stopPropagation(); K(k); });
    bar.appendChild(b);
  });
  // Fernbedienungs-Hinweise in Touch-Sprache umschreiben
  const RW = [
    [/▲\s*▼\s*Zeile wählen\s*·\s*◀\s*▶\s*ändern/g, 'Antippen wählt'],
    [/[◂◀]\s*[▸▶]\s*(Spiel\s*)?wählen/g, 'Antippen wählt'],
    [/MENU:?\s*/g, '🔊 '],
    [/Zurück zur Lobby/g, '↩ Lobby']
  ];
  function rewrite(root){
    const tw = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n;
    while ((n = tw.nextNode())) { if (n.parentNode && n.parentNode.closest && n.parentNode.closest('#mxTouch')) continue;
      let v = n.nodeValue, o = v; RW.forEach(([re, to]) => { v = v.replace(re, to); }); if (v !== o) n.nodeValue = v; }
  }
  new MutationObserver(ms => ms.forEach(m => m.addedNodes.forEach(x => { if (x.nodeType === 1) rewrite(x); else if (x.nodeType === 3 && x.parentNode) rewrite(x.parentNode); })))
    .observe(document.documentElement, { childList: true, subtree: true });
  const add = () => { document.body.appendChild(bar); rewrite(document.body); };
  if (document.body) add(); else document.addEventListener('DOMContentLoaded', add);
})();
