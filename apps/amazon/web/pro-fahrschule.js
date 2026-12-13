'use strict';
/* midnox Führerschein – Gratis/Vollversion (nur Amazon-Ausgabe, wird von build.sh in index.html eingehängt).
   Gratis: Gefahrenlehre, Vorfahrt und Verkehrszeichen lernen, eine Prüfungssimulation, Zeichen & Formeln nachschlagen.
   Vollversion: alle 12 Themen und beliebig viele Prüfungen. */
(function () {
  if (!window.Shop) return;
  const PRO = {
    on() { try { return Shop.isPro(); } catch (e) { return true; } },
    price() { try { return Shop.price() || ''; } catch (e) { return ''; } },
    buy() { try { Shop.buy(); } catch (e) {} },
  };
  const FREE = ['gefahr', 'vorfahrt', 'zeichen'], FREE_EXAMS = 1;
  const free = (q) => FREE.includes(q.topic);
  const nTopics = Object.keys(TOPICS).length;

  async function askPro(what) {
    const pr = PRO.price();
    if (await UI.confirm('🔒 Vollversion', esc(what) + ' gehört zur Vollversion: alle ' + nTopics + ' Themen mit ' + Q.all.length + ' Fragen und beliebig viele Prüfungssimulationen' + (pr ? ' – einmalig <b>' + esc(pr) + '</b>' : '') + '.', 'Vollversion kaufen')) PRO.buy();
  }

  // Lernen: ohne Vollversion nur aus den Gratis-Themen
  const _pick = pickLearn;
  pickLearn = function (pool, n) { return _pick(PRO.on() ? pool : pool.filter(free), n); };

  // Prüfung: eine gratis, danach Vollversion
  const _start = startQuiz;
  startQuiz = function (list, title, exam) {
    if (!PRO.on()) {
      if (exam && ST.d.exams.length >= FREE_EXAMS) { askPro('Weitere Prüfungssimulationen'); return; }
      if (!exam && !list.length) { askPro('Dieses Thema'); return; }
    }
    return _start(list, title, exam);
  };

  // Themenliste: gesperrte Themen markieren
  const _learn = VIEWS.learn;
  VIEWS.learn = async function (m) {
    await _learn(m);
    if (PRO.on()) return;
    for (const [k, [name]] of Object.entries(TOPICS)) {
      if (FREE.includes(k)) continue;
      const e = m.querySelector('[data-k="t-' + k + '"]'); if (!e) continue;
      e.classList.add('prolock');
      const em = e.querySelector('.em'); if (em) em.textContent = '🔒';
      const sm = e.querySelector('small'); if (sm) sm.textContent = 'Vollversion';
      e.onclick = () => askPro('Das Thema „' + name + '“');
    }
    m.insertBefore(bar(), m.children[1] || null);
  };

  // Start: Hinweis auf die Vollversion
  const _home = VIEWS.home;
  VIEWS.home = async function (m) { await _home(m); if (!PRO.on()) m.insertBefore(bar(), m.children[1] || null); };

  function bar() {
    const pr = PRO.price();
    const b = h('div', 'probar f', '🎁 <b>Gratis:</b> Gefahrenlehre, Vorfahrt, Verkehrszeichen und ' + FREE_EXAMS + ' Prüfung · <b>Vollversion' + (pr ? ' für ' + esc(pr) : '') + '</b>: alle ' + nTopics + ' Themen und unbegrenzt Prüfungen');
    b.onclick = () => askPro('Der volle Fragenumfang');
    return b;
  }
  const css = document.createElement('style');
  css.textContent = '.probar{margin:1.2rem 0;padding:1rem 1.4rem;border-radius:1rem;background:linear-gradient(90deg,#7c3aed33,#06b6d433);border:1px solid #a78bfa66;cursor:pointer;line-height:1.5}'
    + '.tp.prolock{opacity:.6}.tp.prolock .gb{display:none}';
  document.head.appendChild(css);

  let was = PRO.on();
  window.onShop = function (pro, err) {
    if (pro && !was) toast('🎉 Vollversion freigeschaltet – viel Erfolg bei der Prüfung!');
    was = pro; if (err) toast(err);
    if (VIEW.name === 'home' || VIEW.name === 'learn') APP.show(VIEW.name, VIEW.arg);
  };
  if (VIEW.name === 'home') APP.show('home');
})();
