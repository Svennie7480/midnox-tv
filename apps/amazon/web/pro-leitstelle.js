'use strict';
/* midnox Leitstelle – Gratis/Vollversion (nur Amazon-Ausgabe, wird von build.sh in index.html eingehängt).
   Gratis: Lübeck mit allen Schichten, Bestenliste. Vollversion: Hannover, Hamburg, München und Berlin. */
(function () {
  if (!window.Shop) return;
  const PRO = {
    on() { try { return Shop.isPro(); } catch (e) { return true; } },
    price() { try { return Shop.price() || ''; } catch (e) { return ''; } },
    buy() { try { Shop.buy(); } catch (e) {} },
  };
  const proLock = (ci) => ci > 0 && !PRO.on();
  const others = () => CITIES.slice(1).map((c) => c.n).join(', ').replace(/, ([^,]*)$/, ' und $1');

  function askPro(back) {
    const pr = PRO.price(), ret = back || (() => { closeMenu(); paintTitle(); });
    try { SND.bad(); } catch (e) {}
    menu({ title: '🔒 Vollversion', sub: esc(CITY.n) + ' gehört zur Vollversion: ' + esc(others()) + ' mit allen Schichten' + (pr ? ' – einmalig ' + esc(pr) : '') + '.',
      items: [{ t: 'Vollversion kaufen' + (pr ? ' · ' + esc(pr) : ''), ic: '🛒', fn: () => { closeMenu(); PRO.buy(); paintTitle(); } }, { t: 'Später', ic: '←', fn: ret }], back: ret });
  }

  const _open = cityOpen;
  cityOpen = function (ci) { return proLock(ci) ? false : _open(ci); };

  const _act = titleAct;
  titleAct = function (b) { if (b === 'start' && proLock(CITYI)) { askPro(); return; } return _act(b); };

  const _pt = paintTitle;
  paintTitle = function () {
    _pt();
    if (PRO.on()) return;
    if (proLock(CITYI)) document.querySelectorAll('#shifts .sh .lk').forEach((e) => { e.textContent = '🛒 Vollversion – OK zum Freischalten'; });
    const f = document.querySelector('#title .foot'), pr = PRO.price();
    if (f) f.innerHTML += ' · 🎁 Gratis: Lübeck · Vollversion' + (pr ? ' (' + esc(pr) + ')' : '') + ': ' + esc(others());
  };

  let was = PRO.on();
  window.onShop = function (pro, err) {
    if (pro && !was) toast('🎉 Vollversion freigeschaltet – alle Städte offen!', 'good');
    was = pro; if (err) toast(esc(err), 'bad');
    if (!UI.menu && document.querySelector('#title.on')) paintTitle();
  };
  if (document.querySelector('#title.on')) paintTitle();
})();
