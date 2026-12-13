'use strict';
/* midnox Netz – Gratis/Vollversion (nur Amazon-Ausgabe, wird von build.sh in index.html eingehängt).
   Gratis: die ersten 5 Städte (Timmendorfer Strand bis Travemünde), deren Kampagnen-Aufträge, Tageschallenge, Rangliste, Handy-Mitspieler.
   Vollversion: alle Städte und Spezialkarten, die ganze Kampagne und der Kreativmodus. */
(function () {
  if (!window.Shop) return;
  const PRO = {
    on() { try { return Shop.isPro(); } catch (e) { return true; } },
    price() { try { return Shop.price() || ''; } catch (e) { return ''; } },
    buy() { try { Shop.buy(); } catch (e) {} },
  };
  const FREE = 5;
  const proLock = (i) => !PRO.on() && i >= FREE;
  const mapLock = (id) => proLock(MAPIDS.indexOf(id));

  function askPro(what, back) {
    const pr = PRO.price(), ret = () => (back ? back() : paintTitle());
    try { SND.error(); } catch (e) {}
    menu({ title: '🔒 Vollversion', sub: what + ' gehört zur Vollversion: alle ' + MAPIDS.length + ' Städte und Spezialkarten, die ganze Kampagne und der Kreativmodus' + (pr ? ' – einmalig ' + pr : '') + '.',
      items: [{ t: 'Vollversion kaufen' + (pr ? ' · ' + pr : ''), ic: '🛒', fn: () => { PRO.buy(); ret(); } }, { t: 'Später', ic: '←', fn: ret }], back: ret });
  }

  const _unl = unlocked, _lt = lockText;
  unlocked = function (i) { return proLock(i) ? false : _unl(i); };
  lockText = function (i) { return proLock(i) ? 'Vollversion' : _lt(i); };

  // Kreativmodus gibt es nur mit Vollversion (er öffnet sonst alle Städte)
  if (!PRO.on() && UI.mode2 === 'kreativ') UI.mode2 = 'spiel';
  const _tk = titleKey;
  titleKey = function (k) {
    if (k === 'ok' && !PRO.on()) {
      if (UI.tSel === 0 && proLock(UI.mapSel)) { askPro(MAPS[MAPIDS[UI.mapSel]].name); return; }
      if (UI.tSel === 1) { const b = (titleButtons()[UI.tbSel] || [])[0]; if (b === 'mode' && UI.mode2 !== 'kreativ') { askPro('Der Kreativmodus'); return; } }
    }
    return _tk(k);
  };

  // Kampagne: Aufträge in gesperrten Städten markieren
  const _cm = campMenu;
  campMenu = function () {
    if (PRO.on()) return _cm();
    const _menu = menu;
    menu = function (o) {
      menu = _menu;
      o.items.forEach((it, i) => { const m = MIS.list[i]; if (m && mapLock(m.map)) { it.ic = '🔒'; it.s = 'Vollversion'; it.off = false; it.col = '#3f3f46'; it.fn = () => askPro('Dieser Auftrag', campMenu); } });
      return _menu(o);
    };
    try { _cm(); } finally { menu = _menu; }
  };

  // Titel: Hinweis auf die Vollversion
  const _pt = paintTitle;
  paintTitle = function () {
    _pt();
    if (PRO.on()) return;
    const pr = PRO.price(), sh = document.getElementById('savehint');
    if (sh) sh.textContent = (sh.textContent ? sh.textContent + ' · ' : '') + '🎁 Gratis: ' + FREE + ' Städte · Vollversion' + (pr ? ' (' + pr + ')' : '') + ' schaltet alle ' + MAPIDS.length + ' frei';
  };

  let was = PRO.on();
  window.onShop = function (pro, err) {
    if (pro && !was) toast('🎉 Vollversion freigeschaltet – alle Städte offen!');
    was = pro; if (err) toast(err, true);
    if (UI.mode === 'title') paintTitle();
  };
  if (UI.mode === 'title') paintTitle();
})();
