'use strict';
/* midnox Zoo – Gratis/Vollversion (nur Amazon-Ausgabe, wird von build.sh in index.html eingehängt).
   Gratis: Ziegen, Hirsche, Kängurus, Papageien, Pinguine, Eulen, Zebras und alle Stände, Deko, Gelände, Werbung.
   Vollversion: die übrigen 14 Tierarten und die 4 Häuser (Schmetterlinge, Reptilien, Aquarium, Delfinarium). */
(function () {
  if (!window.Shop) return;
  const PRO = {
    on() { try { return Shop.isPro(); } catch (e) { return true; } },
    price() { try { return Shop.price() || ''; } catch (e) { return ''; } },
    buy() { try { Shop.buy(); } catch (e) {} },
  };
  const FREE = ['ziege', 'hirsch', 'kanguru', 'papagei', 'pinguin', 'eule', 'zebra'];
  const proLock = (t) => !!t && t.startsWith('enc:') && !FREE.includes(t.slice(4)) && !PRO.on();
  const nAll = Object.keys(SPEC).filter((k) => !SPEC[k].house).length;

  const _locked = locked;
  locked = function (t) { return proLock(t) ? 'Vollversion' : _locked(t); };

  // OK auf ein gesperrtes Gehege im Baumenü: Kauf anbieten
  const _bk = buildKey;
  buildKey = function (k) {
    const B = UI.build;
    if (k === 'ok' && B) { const it = CATS[B.cat][1][B.sel]; if (it && proLock(it[0])) { try { AU.fx('ok'); } catch (e) {} PRO.buy(); return; } }
    return _bk(k);
  };

  setTimeout(() => {
    if (PRO.on()) return;
    const pr = PRO.price();
    news('🎁 Gratis: ' + FREE.length + ' Tierarten · Vollversion' + (pr ? ' (' + pr + ')' : '') + ': alle ' + nAll + ' Tierarten und Häuser', '#f0abfc');
  }, 2500);

  let was = PRO.on();
  window.onShop = function (pro, err) {
    if (pro && !was) { news('🎉 Vollversion freigeschaltet – alle Tiere und Häuser!', '#86efac'); try { AU.fx('level'); } catch (e) {} }
    was = pro; if (err) news(err, '#fca5a5');
  };
})();
