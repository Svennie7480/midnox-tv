'use strict';
/* midnox Arcade – Amazon-Ausgabe (wird von build.sh in index.html eingehängt).
   - Blockfall fehlt (zu nah an einem geschützten Spielklassiker), „Vier gewinnt“ heißt hier „Viererkette“.
   - Gratis: Neon Snake, Mauerbrecher, Memory-Duell, Minenfeld, Sudoku, Patience. Vollversion: alle Spiele. */
(function () {
  if (!window.Shop) return;
  const PRO = {
    on() { try { return Shop.isPro(); } catch (e) { return true; } },
    price() { try { return Shop.price() || ''; } catch (e) { return ''; } },
    buy() { try { Shop.buy(); } catch (e) {} },
  };
  const bi = GAMES.findIndex((g) => g.id === 'blockfall'); if (bi >= 0) GAMES.splice(bi, 1);
  const vg = GAMES.find((g) => g.id === 'vier'); if (vg) vg.n = 'VIERERKETTE';
  const FREE = ['snake', 'mauerbrecher', 'memory', 'minen', 'sudoku', 'patience'];
  const locked = (g) => g && !g.soon && !FREE.includes(g.id) && !PRO.on();

  const _key = HUB.key;
  HUB.key = function (k) {
    if (HUB.modeSel < 0 && HUB.row === 0 && (k === 'ok' || k === 'playpause') && locked(GAMES[HUB.sel])) { try { AU.fx('ok'); } catch (e) {} PRO.buy(); return; }
    return _key.call(HUB, k);
  };
  const _start = HUB.start;
  HUB.start = function (g, m) { if (locked(g)) { PRO.buy(); return; } return _start.call(HUB, g, m); };

  // Schloss auf gesperrten Karten, Hinweis unter der Auswahl
  const _draw = HUB.draw;
  HUB.draw = function () {
    _draw.call(HUB);
    if (PRO.on()) return;
    const cw = 500, ch = 330, gap = 50, y0 = 610;
    GAMES.forEach((g, i) => {
      if (!locked(g)) return;
      const on = HUB.row === 0 && i === HUB.sel, s = on ? 1.06 : 1, cx = W / 2 + (i - HUB.cam) * (cw + gap), cy = y0 + ch / 2;
      if (cx < -cw || cx > W + cw) return;
      X.save(); X.translate(cx, cy); X.scale(s, s); X.translate(-cw / 2, -ch / 2);
      rr(X, 30, 30, 190, 40, 20); X.fillStyle = 'rgba(5,6,15,.85)'; X.fill(); X.strokeStyle = 'rgba(232,121,249,.8)'; X.lineWidth = 2; X.stroke();
      txt('🔒 VOLLVERSION', 46, 58, { s: 20, w: 800, c: '#f5d0fe' });
      X.restore();
    });
    const g = GAMES[HUB.sel];
    if (HUB.row === 0 && HUB.modeSel < 0) {
      const pr = PRO.price();
      const t = locked(g) ? '🔒 ' + g.n + ' gehört zur Vollversion – OK zum Freischalten' + (pr ? ' (' + pr + ')' : '')
                          : '🎁 Gratis: 6 Spiele · Vollversion' + (pr ? ' (' + pr + ')' : '') + ' schaltet alle ' + GAMES.length + ' frei';
      rr(X, W / 2 - 520, 492, 1040, 48, 24); X.fillStyle = locked(g) ? 'rgba(134,25,143,.85)' : 'rgba(10,6,30,.75)'; X.fill();
      txt(t, W / 2, 524, { s: 22, w: 700, a: 'center', c: '#fdf4ff' });
    }
  };
})();
