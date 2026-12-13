'use strict';
/* midnox Pfote – Gratis/Vollversion (nur Amazon-Ausgabe, wird von build.sh in index.html eingehängt).
   Gratis: Hund und Katze mit allem Spiel und Zubehör. Vollversion: Ente, Fuchs, Hase und die Premium-Sachen
   (Krone, Waldhütte, Strand, Weltall). */
(function () {
  if (!window.Shop) return;
  const PRO = {
    on() { try { return Shop.isPro(); } catch (e) { return true; } },
    price() { try { return Shop.price() || ''; } catch (e) { return ''; } },
    buy() { try { Shop.buy(); } catch (e) {} },
  };
  const FREE = ['hund', 'katze'], PREMIUM = ['krone', 'wald', 'strand', 'weltall'];
  const spLock = (k) => !FREE.includes(k) && !PRO.on();

  // Adoption: gesperrte Tiere kaufen statt adoptieren
  const _ak = ADOPT.key;
  ADOPT.key = function (k) {
    const sp = Object.keys(SPECIES)[ADOPT.sel];
    if (k === 'ok' && spLock(sp)) { AU.fx('ok'); PRO.buy(); return; }
    return _ak.call(ADOPT, k);
  };
  const _ad = ADOPT.draw;
  ADOPT.draw = function () {
    _ad.call(ADOPT);
    if (PRO.on()) return;
    const keys = Object.keys(SPECIES), pr = PRO.price();
    keys.forEach((k, i) => {
      if (!spLock(k)) return;
      const x = W / 2 + (i - 2) * 340;
      rr(X, x - 110, 892, 220, 46, 23); X.fillStyle = 'rgba(88,28,135,.85)'; X.fill();
      txt('🔒 Vollversion', x, 924, { s: 26, w: 800, a: 'center', c: '#f5d0fe' });
    });
    if (spLock(keys[ADOPT.sel])) txt('OK = Vollversion freischalten' + (pr ? ' (' + pr + ')' : '') + ' – Ente, Fuchs, Hase und Premium-Zubehör', W / 2, 1050, { s: 26, w: 700, a: 'center', c: '#f0abfc' });
  };

  // Laden: Premium-Sachen gehören zur Vollversion
  const _shop = HOME.shopMenu;
  HOME.shopMenu = function () {
    _shop.call(HOME);
    if (PRO.on() || !HOME.menu) return;
    SHOP.forEach((it, i) => {
      if (!PREMIUM.includes(it.k) || (P.s && P.s.own[it.k])) return;
      const row = HOME.menu.items[i]; if (!row) return;
      row[0] = it.ic + ' ' + it.n + '  · 🔒 Vollversion'; row[1] = () => PRO.buy(); row[2] = true;
    });
  };

  let was = PRO.on();
  window.onShop = function (pro, err) {
    if (pro && !was) { try { FX.float('🎉 Vollversion freigeschaltet!', W / 2, 300, C.gold, 52); AU.fx('item'); } catch (e) {} }
    was = pro; if (err) { try { FX.float(err, W / 2, 300, '#fca5a5', 36); } catch (e) {} }
  };
})();
