<?php require_once __DIR__.'/lib.php'; require_login(); ?>
<!DOCTYPE html>
<html lang="de">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1, viewport-fit=cover, user-scalable=no">
<title>midnox Einkaufszettel</title>
<style>
/* midnox-Markenlook: Violett -> Cyan. Dunkel ist Standard, Hell per [data-theme="light"]. */
:root{
  --bg:#0a0912; --bg2:#0f0d1b; --card:#16131f; --card2:#1b1829; --ink:#edecf7; --muted:#9793b6; --line:#2a2740;
  --brand:#8b5cf6; --brand2:#22d3ee; --brandSoft:rgba(139,92,246,.16); --cyanSoft:rgba(34,211,238,.14);
  --warm:#f5a524; --warmSoft:rgba(245,165,36,.16); --danger:#fb5f7f; --ok:#2dd4bf;
  --shadow:0 12px 30px rgba(0,0,0,.45); --shadow2:0 4px 16px rgba(0,0,0,.33);
  --glass:rgba(255,255,255,.05); --hair:rgba(255,255,255,.06);
  --r:20px; --safe-t:env(safe-area-inset-top,0px); --safe-b:env(safe-area-inset-bottom,0px);
}
[data-theme="light"]{
  --bg:#f3f2fb; --bg2:#ffffff; --card:#ffffff; --card2:#f7f6fd; --ink:#1a1730; --muted:#6c6885; --line:#e7e4f3;
  --brandSoft:rgba(124,58,237,.1); --cyanSoft:rgba(6,182,212,.1); --warmSoft:rgba(245,165,36,.14);
  --danger:#ef4a63; --ok:#10b981; --shadow:0 12px 30px rgba(60,40,120,.12); --shadow2:0 3px 12px rgba(60,40,120,.08);
  --glass:rgba(16,12,40,.015); --hair:rgba(16,12,40,.05);
}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent}
html,body{margin:0;height:100%}
body{font-family:-apple-system,BlinkMacSystemFont,"Segoe UI",Roboto,"Helvetica Neue",Arial,sans-serif;
  color:var(--ink); overflow:hidden; -webkit-font-smoothing:antialiased;
  background:
    radial-gradient(130% 80% at 85% -10%, rgba(34,211,238,.10), transparent 60%),
    radial-gradient(120% 70% at 0% 0%, rgba(139,92,246,.14), transparent 55%),
    var(--bg);}
.app{display:flex;flex-direction:column;height:100%}
.head{padding:calc(var(--safe-t) + 18px) 20px 20px; color:#fff; position:relative; overflow:hidden;
  background:linear-gradient(135deg,var(--brand),var(--brand2)); border-radius:0 0 26px 26px; box-shadow:var(--shadow);}
.head::after{content:"";position:absolute;right:-40px;top:-60px;width:180px;height:180px;border-radius:50%;background:rgba(255,255,255,.12);pointer-events:none}
.head::before{content:"";position:absolute;right:60px;bottom:-70px;width:120px;height:120px;border-radius:50%;background:rgba(255,255,255,.08);pointer-events:none}
.head .row{display:flex;align-items:flex-start;justify-content:space-between;position:relative;z-index:2}
.head .brand{display:flex;align-items:center;gap:13px;position:relative;z-index:2}
.head .logo{width:46px;height:46px;border-radius:14px;background:rgba(255,255,255,.17);display:grid;place-items:center;font-size:25px;flex:0 0 auto;box-shadow:inset 0 1px 0 rgba(255,255,255,.3),0 4px 12px rgba(0,0,0,.18);backdrop-filter:blur(6px)}
.head .eyebrow{display:block;font-size:10px;font-weight:800;letter-spacing:2.5px;opacity:.72;margin-bottom:1px}
.head h1{margin:0;font-size:21px;font-weight:800;letter-spacing:-.3px;text-shadow:0 2px 10px rgba(0,0,0,.18)}
.head p{margin:2px 0 0;font-size:12.5px;opacity:.8}
.gear{position:relative;border:none;background:rgba(255,255,255,.16);color:#fff;width:40px;height:40px;border-radius:13px;font-size:19px;box-shadow:inset 0 1px 0 rgba(255,255,255,.22);backdrop-filter:blur(6px)}
.gear:active{transform:scale(.94)}
.gear .dot{position:absolute;top:7px;right:7px;width:9px;height:9px;border-radius:50%;background:var(--warm);display:none;border:2px solid #0e8e8e}
.gear.upd .dot{display:block}
.scroll{flex:1;overflow-y:auto;padding:16px 16px 96px;-webkit-overflow-scrolling:touch}
.view{display:none;animation:fade .25s ease}
.view.on{display:block}
@keyframes fade{from{opacity:0;transform:translateY(6px)}to{opacity:1;transform:none}}
.card{background:var(--card);border:1px solid var(--hair);border-radius:var(--r);box-shadow:var(--shadow2);padding:14px;margin-bottom:14px}
.sect{font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase;color:var(--muted);margin:4px 2px 10px}
.addbar{display:flex;flex-direction:column;gap:8px;background:var(--card);border:1px solid var(--hair);border-radius:var(--r);box-shadow:var(--shadow);padding:10px;margin-bottom:14px}
.addrow{display:flex;gap:8px;align-items:center}
.addbar input.name{flex:1;min-width:0}
.mkt{-webkit-appearance:none;appearance:none;background:var(--card2)}
.mkthead{display:flex;align-items:center;gap:7px;font-size:12.5px;font-weight:800;letter-spacing:.3px;color:var(--brand2);margin:10px 4px 8px}
.mkthead .md{width:7px;height:7px;border-radius:50%;background:var(--brand2)}
.mkthead.none{color:var(--muted)} .mkthead.none .md{background:var(--muted)}
.mchip{border:1px solid var(--line);background:transparent;color:var(--muted);font-size:10.5px;font-weight:700;border-radius:999px;padding:3px 8px;white-space:nowrap}
.mchip.set{color:var(--brand2);border-color:var(--brand2);background:var(--cyanSoft)}
.mchip:active{transform:scale(.95)}
.mgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.mgrid button{border:1px solid var(--line);background:var(--card2);color:var(--ink);font-weight:700;border-radius:12px;padding:12px}
.mgrid button.on{border-color:var(--brand2);background:var(--cyanSoft);color:var(--brand2)}
.ck-res{border:none;background:var(--card2);border:1px solid var(--hair);border-radius:12px;padding:11px 12px;text-align:left;width:100%;margin-bottom:8px;font-weight:700;display:flex;gap:9px;align-items:center}
.ck-res small{color:var(--muted);font-weight:600;display:block;font-size:12px}
.ck-res:active{border-color:var(--brand2)}
.spin{width:18px;height:18px;border:2px solid var(--line);border-top-color:var(--brand2);border-radius:50%;display:inline-block;animation:spin .7s linear infinite;vertical-align:-3px}
@keyframes spin{to{transform:rotate(360deg)}}
input,select,button,textarea{font-family:inherit;font-size:15px;color:var(--ink)}
.fld{border:1px solid var(--line);background:transparent;border-radius:12px;padding:11px 12px;outline:none;transition:border .15s;width:100%}
.fld:focus{border-color:var(--brand);box-shadow:0 0 0 3px var(--brandSoft)}
.qty{width:62px;text-align:center}
.unit{width:88px;-webkit-appearance:none;appearance:none;background:transparent}
.add{border:none;background:linear-gradient(135deg,var(--brand),var(--brand2));color:#fff;width:46px;height:46px;border-radius:14px;font-size:24px;line-height:1;box-shadow:0 6px 14px rgba(14,142,142,.35);flex:0 0 auto}
.add:active{transform:scale(.94)}
.banner{display:none;align-items:center;gap:10px;background:var(--warmSoft);color:#9a6512;border-radius:16px;padding:12px 14px;margin-bottom:14px;font-weight:700;font-size:14px}
.banner.on{display:flex}
.banner button{margin-left:auto;border:none;background:var(--warm);color:#fff;font-weight:800;border-radius:10px;padding:9px 13px}
.prog{display:flex;align-items:center;gap:10px;margin:2px 2px 12px;font-size:13px;color:var(--muted)}
.bar{flex:1;height:7px;border-radius:7px;background:var(--line);overflow:hidden}
.bar>i{display:block;height:100%;width:0;background:linear-gradient(90deg,var(--brand),var(--brand2));border-radius:7px;transition:width .35s cubic-bezier(.2,.8,.2,1)}
.item{display:flex;align-items:center;gap:11px;padding:10px 4px;border-bottom:1px solid var(--line)}
.item:last-child{border-bottom:none}
.chk{width:23px;height:23px;border-radius:7px;border:2px solid var(--line);flex:0 0 auto;display:grid;place-items:center;transition:all .18s}
.chk svg{width:15px;height:15px;opacity:0;transform:scale(.4);transition:all .18s;stroke:#fff}
.item.done .chk{background:var(--ok);border-color:var(--ok)}
.item.done .chk svg{opacity:1;transform:scale(1)}
.imeta{flex:1;min-width:0;display:flex;flex-direction:column;gap:4px}
.iname{font-weight:600;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;max-width:100%}
.imeta .mchip{align-self:flex-start;max-width:100%;overflow:hidden;text-overflow:ellipsis}
.item .emoji{font-size:18px;flex:0 0 auto}
.item.done .iname{color:var(--muted);text-decoration:line-through}
.pill{font-size:11px;font-weight:700;color:var(--brand2);background:var(--cyanSoft);padding:3px 8px;border-radius:999px;white-space:nowrap}
.del{border:none;background:transparent;color:var(--muted);font-size:17px;padding:4px 3px;flex:0 0 auto}
.del:active{color:var(--danger)}
.empty{text-align:center;color:var(--muted);padding:34px 10px}
.empty .big{font-size:40px;margin-bottom:8px}
.ghost{display:block;width:100%;border:1px dashed var(--line);background:transparent;color:var(--muted);border-radius:14px;padding:12px;margin-top:4px;font-weight:600}
.ghost:active{border-color:var(--brand);color:var(--brand)}
.weeknav{display:flex;align-items:center;justify-content:space-between;margin:0 2px 12px}
.weeknav button{border:none;background:var(--card);box-shadow:var(--shadow2);width:40px;height:40px;border-radius:12px;font-size:20px}
.weeknav .lbl{font-weight:800;font-size:15px}
.day{background:var(--card);border:1px solid var(--hair);border-radius:var(--r);box-shadow:var(--shadow2);padding:12px 14px;margin-bottom:12px}
.day.tom{box-shadow:0 10px 26px rgba(245,165,36,.22);border:1.5px solid var(--warm)}
.day.today{border:1.5px solid var(--brand)}
.dhead{display:flex;align-items:baseline;gap:8px;margin-bottom:8px}
.dhead .dn{font-weight:800;font-size:16px}
.dhead .dd{font-size:12px;color:var(--muted)}
.dhead .tag{margin-left:auto;font-size:11px;font-weight:800;letter-spacing:.4px;padding:3px 9px;border-radius:999px}
.tag.tom{background:var(--warmSoft);color:#b9781a}
.tag.today{background:var(--brandSoft);color:var(--brand2)}
.meal{display:flex;align-items:center;gap:10px;padding:9px 0 4px;border-top:1px solid var(--line)}
.meal:first-of-type{border-top:none}
.meal .me{font-size:22px}
.meal .mn{flex:1;font-weight:600}
.vote{display:flex;align-items:center;gap:6px}
.vbtn{border:1px solid var(--line);background:transparent;border-radius:999px;padding:5px 10px;font-size:14px;font-weight:700;display:flex;gap:4px;align-items:center}
.vbtn.up.on{background:var(--cyanSoft);border-color:var(--brand2);color:var(--brand2)}
.vbtn.down.on{background:rgba(251,95,127,.16);border-color:var(--danger);color:var(--danger)}
.vbtn:active{transform:scale(.93)}
.voters{font-size:11.5px;color:var(--muted);margin:0 0 2px 32px;min-height:14px}
.voters b{color:var(--brand2)} .voters i{color:var(--danger);font-style:normal}
.mealactions{display:flex;gap:8px;margin:2px 0 6px;flex-wrap:wrap}
.chipbtn{border:none;background:var(--brandSoft);color:var(--brand2);font-weight:700;font-size:12px;border-radius:999px;padding:7px 12px}
.chipbtn.ghost{background:transparent;border:1px solid var(--line);color:var(--muted)}
.chipbtn:active{transform:scale(.95)}
.sugg{display:flex;gap:8px;overflow-x:auto;padding:4px 2px 2px;margin-top:6px}
.planactions{display:flex;gap:8px;margin:2px 2px 8px}
.planactions button{flex:1;border:1px solid var(--line);background:var(--card);color:var(--ink);font-weight:700;font-size:13px;border-radius:14px;padding:11px 8px}
.planactions button.prim{border:none;color:#fff;background:linear-gradient(135deg,var(--brand),var(--brand2))}
.pcalc{display:flex;align-items:center;justify-content:space-between;background:var(--card2);border:1px solid var(--hair);border-radius:14px;padding:8px 12px;font-weight:700;margin-bottom:4px}
.pstep{display:flex;align-items:center;gap:12px}
.pstep button{width:34px;height:34px;border:1px solid var(--line);background:var(--card);color:var(--ink);border-radius:10px;font-size:18px;font-weight:800}
.pstep b{min-width:22px;text-align:center;font-size:17px}
.listacts{display:flex;gap:8px;margin-top:8px}
.listacts button{flex:1;border:1px solid var(--line);background:var(--card);color:var(--ink);font-weight:700;font-size:13px;border-radius:12px;padding:10px 8px}
.qchip.radar{border-color:var(--warm);color:#9a6512;background:var(--warmSoft)}
.qchip small{opacity:.7;font-weight:600}
.totals{display:flex;align-items:center;gap:10px;justify-content:flex-end;padding:12px 6px 2px;font-size:14px;color:var(--muted);font-weight:700}
.totals b{color:var(--ink);font-size:16px}
.totals .rest{color:var(--brand2)} .totals .rest.over{color:var(--danger)}
.pricep{font-size:11px;font-weight:800;color:#2b9a5b;background:rgba(43,150,90,.14);padding:3px 8px;border-radius:999px;white-space:nowrap}
.prow{display:flex;align-items:center;justify-content:space-between;margin:12px 2px 2px;font-weight:700}
.prow input{width:130px;border:1px solid var(--line);background:transparent;border-radius:10px;padding:9px 11px;text-align:right;font-weight:700;color:var(--ink);outline:none}
.scanwrap{position:relative;border-radius:16px;overflow:hidden;background:#000;aspect-ratio:3/4;max-height:52vh;margin:4px 0 8px;display:flex;align-items:center;justify-content:center}
.scanwrap video{width:100%;height:100%;object-fit:cover}
.scanline{position:absolute;left:8%;right:8%;top:50%;height:2px;background:var(--brand2);box-shadow:0 0 12px var(--brand2);animation:scan 1.6s ease-in-out infinite}
@keyframes scan{0%,100%{top:28%}50%{top:72%}}
.sugg::-webkit-scrollbar{display:none}
.scard{flex:0 0 auto;border:1px solid var(--line);background:var(--card);border-radius:14px;padding:9px 12px;font-weight:700;font-size:13px;display:flex;gap:7px;align-items:center}
.scard:active{border-color:var(--brand)}
.nav{position:fixed;left:0;right:0;bottom:0;display:flex;background:var(--card);border-top:1px solid var(--hair);box-shadow:0 -8px 24px rgba(0,0,0,.25);padding:8px 10px calc(8px + var(--safe-b));z-index:20;backdrop-filter:blur(8px)}
.nav button{flex:1;border:none;background:transparent;color:var(--muted);font-weight:700;font-size:12px;display:flex;flex-direction:column;align-items:center;gap:4px;padding:7px 6px;border-radius:14px;margin:0 4px;transition:background .15s,color .15s}
.nav button .ic{font-size:22px;line-height:1}
.nav button.on{color:var(--brand2);background:var(--cyanSoft)}
.sheet{position:fixed;inset:0;background:rgba(10,16,28,.42);display:none;align-items:flex-end;z-index:40}
.sheet.on{display:flex;animation:fade .2s}
.sheetbody{background:var(--card);width:100%;border-radius:22px 22px 0 0;padding:16px 16px calc(20px + var(--safe-b));box-shadow:0 -10px 30px rgba(0,0,0,.2);animation:up .28s cubic-bezier(.2,.8,.2,1);max-height:88%;overflow-y:auto}
@keyframes up{from{transform:translateY(60px)}to{transform:none}}
.sheet h3{margin:4px 2px 12px;font-size:17px}
.flabel{font-size:12px;font-weight:700;color:var(--muted);margin:12px 2px 6px}
.ingrow{display:flex;align-items:center;gap:8px;padding:7px 0;border-bottom:1px solid var(--line);font-size:14px}
.ingrow .ipill{margin-left:auto;font-weight:700;color:var(--brand2);background:var(--brandSoft);padding:3px 9px;border-radius:999px;font-size:12px}
.primary{display:block;width:100%;border:none;border-radius:14px;padding:14px;font-size:15px;font-weight:800;color:#fff;background:linear-gradient(135deg,var(--brand),var(--brand2));margin-top:12px;box-shadow:0 8px 18px rgba(14,142,142,.3)}
.secondary{display:block;width:100%;border:1px solid var(--line);background:transparent;border-radius:14px;padding:13px;font-size:15px;font-weight:700;color:var(--ink);margin-top:10px}
.linkbtn{display:block;width:100%;text-align:center;background:transparent;border:none;color:var(--muted);padding:12px;font-weight:700}
.status{display:flex;align-items:center;gap:8px;font-size:13px;font-weight:600;margin:6px 2px 2px}
.status .d{width:9px;height:9px;border-radius:50%;background:var(--muted)}
.status.ok .d{background:var(--ok)} .status.off .d{background:var(--muted)} .status.err .d{background:var(--danger)}
.seg{display:flex;gap:6px;background:var(--card2);border:1px solid var(--hair);border-radius:14px;padding:5px;margin-top:6px}
.seg button{flex:1;border:none;background:transparent;color:var(--muted);font-weight:700;font-size:14px;padding:10px;border-radius:10px;transition:all .15s}
.seg button.on{background:linear-gradient(135deg,var(--brand),var(--brand2));color:#fff;box-shadow:0 4px 12px rgba(34,211,238,.25)}
.toast{position:fixed;left:50%;bottom:92px;transform:translateX(-50%) translateY(20px);background:#1b2130;color:#fff;padding:11px 18px;border-radius:999px;font-size:14px;font-weight:600;opacity:0;transition:all .3s;z-index:60;box-shadow:var(--shadow)}
.toast.on{opacity:1;transform:translateX(-50%) translateY(0)}
.quick{display:flex;gap:8px;overflow-x:auto;padding:0 2px 10px;align-items:center}
.quick::-webkit-scrollbar{display:none}
.quick .qlbl{font-size:11px;font-weight:800;letter-spacing:.4px;text-transform:uppercase;color:var(--muted);flex:0 0 auto;margin-right:2px}
.qchip{flex:0 0 auto;border:1px solid var(--line);background:var(--card);color:var(--ink);font-weight:700;font-size:13px;border-radius:999px;padding:7px 12px;white-space:nowrap}
.qchip:active{transform:scale(.95);border-color:var(--brand2)}
.tools{display:flex;gap:6px;background:var(--card2);border:1px solid var(--hair);border-radius:12px;padding:4px;margin:0 2px 12px}
.tchip{flex:1;border:none;background:transparent;color:var(--muted);font-weight:700;font-size:13px;padding:8px;border-radius:9px}
.tchip.on{background:linear-gradient(135deg,var(--brand),var(--brand2));color:#fff}
.item{touch-action:pan-y;transition:transform .05s linear}
</style>
<link rel="manifest" href="manifest.webmanifest"><meta name="theme-color" content="#0e8e8e"><meta name="apple-mobile-web-app-capable" content="yes"><meta name="apple-mobile-web-app-status-bar-style" content="black-translucent"><link rel="apple-touch-icon" href="apple-touch-icon.png"><script>window.__WEB__=true;window.__ADMIN__=<?php echo is_admin()?"true":"false"; ?>;</script><script>if("serviceWorker"in navigator){window.addEventListener("load",function(){navigator.serviceWorker.register("sw.js").catch(function(){});});}</script></head>
<body>
<div class="app">
  <div class="head">
    <div class="row">
      <div class="brand"><div class="logo">🛒</div><div class="brandtext"><span class="eyebrow">MIDNOX</span><h1>Einkaufszettel</h1><p id="subtitle">Alles für den Einkauf</p></div></div>
      <button class="gear" id="btn-gear">⚙️<span class="dot"></span></button>
    </div>
  </div>
  <div class="scroll">
    <div class="banner" id="upd-banner">🎉 Update verfügbar <button id="upd-go">Installieren</button></div>
    <section id="view-list" class="view on">
      <div class="addbar">
        <div class="addrow">
          <input id="in-name" class="fld name" placeholder="Produkt, z. B. Milch" autocomplete="off" list="names">
          <input id="in-qty" class="fld qty" type="number" inputmode="decimal" placeholder="1">
          <select id="in-unit" class="fld unit"></select>
          <button class="add" id="btn-add">+</button>
        </div>
        <select id="in-mkt" class="fld mkt"></select>
        <div class="listacts"><button id="btn-tpl">📋 Vorlagen</button><button id="btn-scan">📷 Scannen</button></div>
      </div>
      <datalist id="names"></datalist>
      <div id="radar" class="quick"></div>
      <div id="quick" class="quick"></div>
      <div class="prog"><div class="bar"><i id="prog-bar"></i></div><span id="prog-txt">0 von 0</span></div>
      <div id="tools" class="tools"></div>
      <div id="list"></div>
      <div id="totals" class="totals"></div>
    </section>
    <section id="view-plan" class="view">
      <div class="weeknav"><button id="wk-prev">‹</button><div class="lbl" id="wk-label">Diese Woche</div><button id="wk-next">›</button></div>
      <div class="planactions"><button id="wk-shop" class="prim">🛒 Wocheneinkauf</button><button id="wk-fill">🎲 Leere Tage füllen</button></div>
      <div id="plan"></div>
    </section>
  </div>
  <nav class="nav">
    <button data-v="list" class="on"><span class="ic">🛒</span>Einkauf</button>
    <button data-v="plan"><span class="ic">🍽️</span>Essensplan</button>
  </nav>
</div>
<div class="sheet" id="sheet"><div class="sheetbody" id="sheetbody"></div></div>
<div class="toast" id="toast"></div>

<script>
"use strict";
const UNITS=["Stück","g","kg","ml","L","Pkg","Dose","Glas","Bund","Becher","EL","TL","Prise"];
const MARKETS=["Egal","Edeka","Rewe","Kaufland","Aldi","Lidl","Penny","Netto","Norma","Markant","Famila","Citti","Combi","Schlachter","Bäcker","Drogerie","Getränkemarkt","Sonstiges"];
const MEALS=[
 {n:"Spaghetti Bolognese",e:"🍝",ing:[["Hackfleisch",500,"g"],["Spaghetti",500,"g"],["Passierte Tomaten",500,"ml"],["Zwiebel",2,"Stück"],["Knoblauch",2,"Stück"],["Parmesan",1,"Stück"]]},
 {n:"Gulasch",e:"🍲",ing:[["Rindergulasch",800,"g"],["Zwiebel",4,"Stück"],["Paprika",2,"Stück"],["Tomatenmark",1,"Dose"],["Kartoffeln",1,"kg"]]},
 {n:"Schnitzel mit Pommes",e:"🍗",ing:[["Schweineschnitzel",4,"Stück"],["Paniermehl",1,"Pkg"],["Eier",3,"Stück"],["Pommes",1,"kg"]]},
 {n:"Pizza",e:"🍕",ing:[["Pizzateig",2,"Pkg"],["Passierte Tomaten",250,"ml"],["Mozzarella",2,"Stück"],["Schinken",1,"Pkg"],["Champignons",1,"Dose"]]},
 {n:"Chili con Carne",e:"🌶️",ing:[["Hackfleisch",500,"g"],["Kidneybohnen",2,"Dose"],["Mais",1,"Dose"],["Passierte Tomaten",500,"ml"],["Zwiebel",2,"Stück"]]},
 {n:"Curry mit Reis",e:"🍛",ing:[["Hähnchenbrust",600,"g"],["Kokosmilch",1,"Dose"],["Currypaste",1,"Glas"],["Reis",500,"g"],["Paprika",2,"Stück"]]},
 {n:"Lasagne",e:"🧀",ing:[["Hackfleisch",500,"g"],["Lasagneplatten",1,"Pkg"],["Béchamel",500,"ml"],["Passierte Tomaten",500,"ml"],["Käse",200,"g"]]},
 {n:"Kartoffelsuppe",e:"🥣",ing:[["Kartoffeln",1,"kg"],["Möhren",3,"Stück"],["Lauch",1,"Stück"],["Würstchen",4,"Stück"],["Gemüsebrühe",1,"Pkg"]]},
 {n:"Flammkuchen",e:"🫓",ing:[["Flammkuchenteig",2,"Pkg"],["Schmand",1,"Becher"],["Speck",1,"Pkg"],["Zwiebel",2,"Stück"]]},
 {n:"Rührei mit Brot",e:"🍳",ing:[["Eier",6,"Stück"],["Brot",1,"Stück"],["Butter",1,"Stück"],["Schnittlauch",1,"Bund"]]},
 {n:"Nudeln mit Pesto",e:"🌿",ing:[["Nudeln",500,"g"],["Pesto",1,"Glas"],["Parmesan",1,"Stück"],["Cherrytomaten",1,"Pkg"]]},
 {n:"Burger",e:"🍔",ing:[["Burgerbrötchen",4,"Stück"],["Rinderhack",500,"g"],["Käse",1,"Pkg"],["Salat",1,"Stück"],["Tomaten",2,"Stück"]]},
 {n:"Ofengemüse",e:"🥗",ing:[["Zucchini",2,"Stück"],["Paprika",2,"Stück"],["Süßkartoffel",2,"Stück"],["Feta",1,"Pkg"],["Olivenöl",1,"Glas"]]},
 {n:"Fisch mit Kartoffeln",e:"🐟",ing:[["Lachsfilet",4,"Stück"],["Kartoffeln",1,"kg"],["Zitrone",1,"Stück"],["Dill",1,"Bund"]]},
 {n:"Maultaschen",e:"🥟",ing:[["Maultaschen",2,"Pkg"],["Zwiebel",2,"Stück"],["Eier",3,"Stück"],["Brühe",1,"Pkg"]]},
 {n:"Wraps",e:"🌯",ing:[["Wraps",1,"Pkg"],["Hähnchenbrust",600,"g"],["Salat",1,"Stück"],["Tomaten",2,"Stück"],["Joghurtsauce",1,"Glas"]]},
 {n:"Käsespätzle",e:"🧀",ing:[["Spätzle",500,"g"],["Bergkäse",200,"g"],["Zwiebel",3,"Stück"],["Röstzwiebeln",1,"Pkg"]]},
 {n:"Rinderrouladen",e:"🥩",ing:[["Rinderrouladen",4,"Stück"],["Senf",1,"Glas"],["Speck",1,"Pkg"],["Gewürzgurken",1,"Glas"],["Zwiebel",2,"Stück"]]},
 {n:"Frikadellen mit Kartoffelsalat",e:"🍖",ing:[["Hackfleisch",500,"g"],["Brötchen",2,"Stück"],["Eier",2,"Stück"],["Kartoffeln",1,"kg"],["Mayonnaise",1,"Glas"]]},
 {n:"Hähnchenschenkel mit Reis",e:"🍗",ing:[["Hähnchenschenkel",6,"Stück"],["Reis",500,"g"],["Paprika",2,"Stück"],["Zwiebel",2,"Stück"]]},
 {n:"Spaghetti Carbonara",e:"🍝",ing:[["Spaghetti",500,"g"],["Speck",200,"g"],["Eier",4,"Stück"],["Parmesan",1,"Stück"],["Sahne",200,"ml"]]},
 {n:"Tomatensuppe",e:"🍅",ing:[["Passierte Tomaten",1000,"ml"],["Zwiebel",2,"Stück"],["Sahne",200,"ml"],["Brot",1,"Stück"]]},
 {n:"Gemüsepfanne mit Reis",e:"🥘",ing:[["Reis",500,"g"],["Brokkoli",1,"Stück"],["Paprika",2,"Stück"],["Möhren",3,"Stück"],["Sojasauce",1,"Glas"]]},
 {n:"Döner-Teller",e:"🥙",ing:[["Hähnchenbrust",600,"g"],["Fladenbrot",2,"Stück"],["Salat",1,"Stück"],["Tomaten",2,"Stück"],["Joghurtsauce",1,"Glas"]]},
 {n:"Kaiserschmarrn",e:"🥞",ing:[["Mehl",300,"g"],["Eier",4,"Stück"],["Milch",300,"ml"],["Rosinen",1,"Pkg"]]},
 {n:"Pfannkuchen",e:"🥞",ing:[["Mehl",300,"g"],["Eier",4,"Stück"],["Milch",500,"ml"],["Apfelmus",1,"Glas"]]},
 {n:"Tortellini mit Sahnesauce",e:"🌀",ing:[["Tortellini",2,"Pkg"],["Sahne",200,"ml"],["Schinken",1,"Pkg"],["Erbsen",1,"Dose"],["Parmesan",1,"Stück"]]},
 {n:"Reispfanne mit Hähnchen",e:"🍚",ing:[["Reis",500,"g"],["Hähnchenbrust",500,"g"],["Eier",3,"Stück"],["Erbsen",1,"Dose"],["Sojasauce",1,"Glas"]]},
 {n:"Bratkartoffeln mit Spiegelei",e:"🥔",ing:[["Kartoffeln",1,"kg"],["Eier",4,"Stück"],["Zwiebel",2,"Stück"],["Speck",1,"Pkg"]]},
 {n:"Linseneintopf",e:"🍲",ing:[["Linsen",500,"g"],["Möhren",3,"Stück"],["Kartoffeln",500,"g"],["Würstchen",4,"Stück"],["Zwiebel",2,"Stück"]]},
 {n:"Gemüselasagne",e:"🧀",ing:[["Lasagneplatten",1,"Pkg"],["Zucchini",2,"Stück"],["Paprika",2,"Stück"],["Béchamel",500,"ml"],["Käse",200,"g"]]},
 {n:"Pulled-Pork-Burger",e:"🍔",ing:[["Schweinenacken",1,"kg"],["Burgerbrötchen",4,"Stück"],["BBQ-Sauce",1,"Glas"],["Krautsalat",1,"Becher"]]},
 {n:"Tacos",e:"🌮",ing:[["Taco-Schalen",1,"Pkg"],["Hackfleisch",500,"g"],["Mais",1,"Dose"],["Käse",200,"g"],["Salat",1,"Stück"]]},
 {n:"Quiche Lorraine",e:"🥧",ing:[["Blätterteig",1,"Pkg"],["Speck",200,"g"],["Eier",4,"Stück"],["Sahne",200,"ml"],["Käse",150,"g"]]},
 {n:"Pellkartoffeln mit Quark",e:"🥔",ing:[["Kartoffeln",1,"kg"],["Quark",500,"g"],["Leinöl",1,"Glas"],["Schnittlauch",1,"Bund"]]},
 {n:"Spinat mit Kartoffeln und Ei",e:"🥬",ing:[["Blattspinat",1000,"g"],["Kartoffeln",1,"kg"],["Eier",4,"Stück"],["Knoblauch",2,"Stück"]]},
 {n:"Champignon-Rahm-Schnitzel",e:"🍄",ing:[["Schweineschnitzel",4,"Stück"],["Champignons",500,"g"],["Sahne",200,"ml"],["Spätzle",500,"g"]]},
 {n:"Hähnchen-Curry-Wok",e:"🥡",ing:[["Hähnchenbrust",600,"g"],["Kokosmilch",1,"Dose"],["Brokkoli",1,"Stück"],["Paprika",2,"Stück"],["Reis",500,"g"]]},
 {n:"Nudelauflauf",e:"🧀",ing:[["Nudeln",500,"g"],["Schinken",1,"Pkg"],["Sahne",200,"ml"],["Käse",200,"g"],["Erbsen",1,"Dose"]]},
 {n:"Grüne Bohnen mit Kasseler",e:"🫘",ing:[["Kasseler",600,"g"],["Grüne Bohnen",1,"kg"],["Kartoffeln",1,"kg"],["Zwiebel",2,"Stück"]]},
 {n:"Reibekuchen",e:"🥔",ing:[["Kartoffeln",1,"kg"],["Eier",3,"Stück"],["Mehl",100,"g"],["Apfelmus",1,"Glas"]]},
 {n:"Shakshuka",e:"🍳",ing:[["Eier",5,"Stück"],["Passierte Tomaten",500,"ml"],["Paprika",2,"Stück"],["Zwiebel",2,"Stück"],["Fladenbrot",1,"Stück"]]},
 {n:"Gnocchi mit Tomatensauce",e:"🥔",ing:[["Gnocchi",1000,"g"],["Passierte Tomaten",500,"ml"],["Mozzarella",2,"Stück"],["Basilikum",1,"Bund"]]},
 {n:"Hackbraten",e:"🍖",ing:[["Hackfleisch",800,"g"],["Eier",2,"Stück"],["Brötchen",2,"Stück"],["Zwiebel",2,"Stück"],["Kartoffeln",1,"kg"]]},
 {n:"Putengeschnetzeltes",e:"🦃",ing:[["Putenbrust",600,"g"],["Champignons",400,"g"],["Sahne",200,"ml"],["Reis",500,"g"]]},
 {n:"Fischstäbchen mit Kartoffelpüree",e:"🐟",ing:[["Fischstäbchen",1,"Pkg"],["Kartoffeln",1,"kg"],["Milch",200,"ml"],["Butter",1,"Stück"]]},
 {n:"Ratatouille",e:"🍆",ing:[["Aubergine",1,"Stück"],["Zucchini",2,"Stück"],["Paprika",2,"Stück"],["Tomaten",4,"Stück"],["Zwiebel",2,"Stück"]]},
 {n:"Couscous-Salat",e:"🥗",ing:[["Couscous",400,"g"],["Gurke",1,"Stück"],["Tomaten",3,"Stück"],["Feta",1,"Pkg"],["Zitrone",1,"Stück"]]},
 {n:"Pizza Salami",e:"🍕",ing:[["Pizzateig",2,"Pkg"],["Passierte Tomaten",250,"ml"],["Käse",200,"g"],["Salami",1,"Pkg"]]},
 {n:"Hähnchen-Nuggets mit Wedges",e:"🍗",ing:[["Hähnchen-Nuggets",1,"Pkg"],["Kartoffeln",1,"kg"],["Ketchup",1,"Glas"],["Salat",1,"Stück"]]},
 {n:"Spargel mit Kartoffeln",e:"🌱",ing:[["Spargel",1,"kg"],["Kartoffeln",1,"kg"],["Kochschinken",1,"Pkg"],["Sauce Hollandaise",1,"Glas"]]},
 {n:"Bolognese-Auflauf",e:"🧀",ing:[["Hackfleisch",500,"g"],["Nudeln",500,"g"],["Passierte Tomaten",500,"ml"],["Käse",200,"g"],["Zwiebel",2,"Stück"]]},
 {n:"Thai-Curry",e:"🍛",ing:[["Hähnchenbrust",600,"g"],["Kokosmilch",1,"Dose"],["Rote Currypaste",1,"Glas"],["Paprika",2,"Stück"],["Reis",500,"g"]]},
 {n:"Käse-Sahne-Nudeln",e:"🧀",ing:[["Nudeln",500,"g"],["Frischkäse",1,"Becher"],["Sahne",200,"ml"],["Schinken",1,"Pkg"]]},
 {n:"Ofenkartoffel mit Kräuterquark",e:"🥔",ing:[["Kartoffeln",1,"kg"],["Quark",500,"g"],["Kräuter",1,"Bund"],["Leinöl",1,"Glas"]]},
 {n:"Möhreneintopf",e:"🥕",ing:[["Möhren",1,"kg"],["Kartoffeln",500,"g"],["Rindfleisch",400,"g"],["Zwiebel",2,"Stück"]]},
 {n:"Pasta mit Tomatensauce",e:"🍝",ing:[["Nudeln",500,"g"],["Passierte Tomaten",500,"ml"],["Knoblauch",2,"Stück"],["Zwiebel",1,"Stück"],["Parmesan",1,"Stück"]]},
 {n:"Überbackene Brötchen",e:"🧀",ing:[["Brötchen",4,"Stück"],["Schinken",1,"Pkg"],["Käse",150,"g"],["Tomaten",2,"Stück"]]}
];
const DAYNAMES=["Montag","Dienstag","Mittwoch","Donnerstag","Freitag","Samstag","Sonntag"];
const BASE_PORTIONS=4;const CNT_UNITS=/^(Stück|Pkg|Dose|Glas|Becher|Bund|Kopf|Zehe|Scheibe|Tasse|Kugel)$/;
function roundQty(v,u){if(CNT_UNITS.test(u)||!u)return Math.max(1,Math.round(v));if(v>=100)return Math.round(v/10)*10;return Math.round(v*10)/10;}
function weekIngredients(factor){const days=isoOfWeek(weekOffset).map(isoStr);const acc={},order=[];
  days.forEach(k=>mealsOn(k).forEach(m=>(m.ing||[]).forEach(([n,q,u])=>{const key=n.toLowerCase()+"|"+(u||"");const qn=parseFloat(String(q).replace(",","."));
    if(!acc[key]){acc[key]={n,u:u||"",q:(isFinite(qn)&&q!=="")?qn:null};order.push(key);}
    else if(isFinite(qn)&&q!==""){acc[key].q=(acc[key].q||0)+qn;}})));
  return order.map(key=>{const a=acc[key];let q="";if(a.q!=null){q=String(roundQty(a.q*factor,a.u));}return [a.n,q,a.u];});}
// Kategorien in Ladenlauf-Reihenfolge
const CATS=[["obst","🥦 Obst & Gemüse"],["milch","🧀 Molkerei & Eier"],["fleisch","🥩 Fleisch & Fisch"],["brot","🍞 Brot & Backwaren"],["tk","🧊 Tiefkühl"],["vorrat","🥫 Vorrat & Trocken"],["suess","🍫 Süßes & Snacks"],["getraenke","🧃 Getränke"],["haushalt","🧻 Haushalt & Drogerie"],["sonstiges","🧺 Sonstiges"]];
const CAT_KW={
 obst:["apfel","äpfel","banane","tomate","kartoffel","zwiebel","paprika","möhre","karotte","salat","gurke","zitrone","limette","knoblauch","champignon","pilz","lauch","porree","zucchini","aubergine","brokkoli","blumenkohl","spinat","avocado","beere","erdbeer","traube","orange","mandarine","birne","pfirsich","melone","ingwer","kräuter","petersilie","schnittlauch","basilikum","dill","gemüse","süßkartoffel","kürbis","radieschen","sellerie","kohl","frische bohnen","erbsen frisch","feldsalat","rucola","mango","kiwi","ananas","pflaume","nektarine"],
 milch:["milch","käse","joghurt","quark","butter","sahne","schmand","frischkäse","mozzarella","feta","parmesan","ei ","eier","margarine","pudding","creme fraiche","crème fraîche","skyr","buttermilch","mascarpone","ricotta"],
 fleisch:["fleisch","hackfleisch","hähnch","hühn","pute","rind","schwein","gulasch","schnitzel","steak","wurst","würst","schinken","speck","bacon","salami","lachs","fisch","thunfisch","garnele","filet","frikadelle","mett","leberwurst","bratwurst","hack","cabanossi","lyoner"],
 brot:["brot","brötchen","semmel","baguette","toast","croissant","kuchen","teig","mehl","brezel","knäcke","zwieback","hefe","lasagneplatten","flammkuchen","pizzateig","burgerbrötchen"],
 tk:["tiefkühl","tk-","pizza","pommes","eis","fischstäbchen","blätterteig","tiefgekühlt"],
 vorrat:["nudel","spagh","reis","passierte","dose","konserve","kidney","bohnen","mais","linsen","kichererbsen","brühe","soße","sauce","pesto","ketchup","senf","öl","essig","zucker","salz","pfeffer","gewürz","currypaste","kokosmilch","honig","marmelade","müsli","haferflocken","cornflakes","paniermehl","tomatenmark","gnocchi","couscous","bulgur","maultaschen","wraps","tortilla","chips ","nüsse"],
 suess:["schoko","praline","keks","kekse","gummibär","bonbon","riegel","snack","waffel","popcorn","schokolade","milka","nutella"],
 getraenke:["wasser","saft","cola","limo","bier","wein","sekt","kaffee","tee","energy","eistee","smoothie","getränk","sprudel","schorle","apfelschorle"],
 haushalt:["klopapier","toilettenpapier","küchenrolle","spülmittel","waschmittel","putz","müllbeutel","seife","shampoo","duschgel","zahnpasta","windel","taschentücher","alufolie","frischhalte","schwamm","batterie","zewa","weichspüler","deo","creme","allzweck","wc-","spültab"]
};
function catOf(name){const n=name.toLowerCase();for(const k in CAT_KW){for(const w of CAT_KW[k])if(n.includes(w))return k;}return "sonstiges";}
const COMMON=["Milch","Butter","Eier","Käse","Joghurt","Brot","Brötchen","Mehl","Zucker","Salz","Kaffee","Tee","Nudeln","Reis","Passierte Tomaten","Zwiebeln","Kartoffeln","Äpfel","Bananen","Tomaten","Paprika","Salat","Gurke","Hackfleisch","Hähnchenbrust","Aufschnitt","Sahne","Frischkäse","Öl","Klopapier","Küchenrolle","Spülmittel","Müllbeutel","Zahnpasta","Wasser","Saft","Bier"];
function learn(name,mkt,cat){const k=name.toLowerCase();const h=hist[k]||{name,count:0};h.name=name;h.count=(h.count||0)+1;if(mkt)h.mkt=mkt;h.cat=cat;h.u=Date.now();hist[k]=h;DB.save("hist",hist);}
function suggestNames(){const seen={},all=[];Object.values(hist).sort((a,b)=>(b.count||0)-(a.count||0)).forEach(h=>{const k=h.name.toLowerCase();if(!seen[k]){seen[k]=1;all.push(h.name);}});COMMON.forEach(n=>{const k=n.toLowerCase();if(!seen[k]){seen[k]=1;all.push(n);}});return all;}
function frequent(n){return Object.values(hist).filter(h=>(h.count||0)>=2).sort((a,b)=>(b.count||0)-(a.count||0)).slice(0,n);}
function fmtE(n){return (Number(n)||0).toLocaleString("de-DE",{minimumFractionDigits:2,maximumFractionDigits:2})+" €";}
/* ---- Nachkauf-Radar: lernt Kauf-Intervalle aus „erledigt" und sagt Fälliges voraus ---- */
function recordBuy(name){const k=name.toLowerCase();const h=hist[k]||{name,count:0};h.name=name;h.buys=h.buys||[];const t=Date.now();const last=h.buys[h.buys.length-1];if(!last||t-last>21600000){h.buys.push(t);if(h.buys.length>6)h.buys=h.buys.slice(-6);}h.lastBuy=t;hist[k]=h;DB.save("hist",hist);}
function avgInterval(h){if(!h.buys||h.buys.length<2)return 0;let tot=0;for(let i=1;i<h.buys.length;i++)tot+=h.buys[i]-h.buys[i-1];return tot/(h.buys.length-1);}
function dueItems(){const on={};list.filter(i=>!i.del&&!i.done).forEach(i=>on[i.name.toLowerCase()]=1);const now=Date.now();const out=[];
  Object.values(hist).forEach(h=>{const iv=avgInterval(h);if(!iv||!h.lastBuy)return;if(on[h.name.toLowerCase()])return;const ratio=(now-h.lastBuy)/iv;if(ratio>=0.8)out.push({name:h.name,days:Math.max(1,Math.round(iv/86400000)),over:ratio});});
  return out.sort((a,b)=>b.over-a.over).slice(0,6);}
function renderRadar(){const el=$("#radar");if(!el)return;const d=dueItems();el.innerHTML=d.length?('<span class="qlbl">🔮 Bald leer?</span>'+d.map(x=>`<button class="qchip radar" data-q="${esc(x.name)}">＋ ${esc(x.name)} <small>~${x.days} T</small></button>`).join("")):"";}
function renderTotals(){const el=$("#totals");if(!el)return;const open=list.filter(i=>!i.del&&!i.done);const sum=open.reduce((a,i)=>a+(parseFloat(i.price)||0),0);
  if(!sum&&!cfg.budget){el.innerHTML="";return;}
  if(cfg.budget){const rest=cfg.budget-sum;el.innerHTML=`<span>Summe</span><b>${fmtE(sum)} / ${fmtE(cfg.budget)}</b><span class="rest ${rest<0?'over':''}">${rest<0?"−"+fmtE(-rest)+" drüber":fmtE(rest)+" übrig"}</span>`;}
  else el.innerHTML=`<span>Zwischensumme</span><b>${fmtE(sum)}</b>`;}
const DEFAULT_SYNC="https://www.midnox.de/einkaufszettel/sync.php";
const loginURL=()=>cfg.url.replace(/sync\.php(\?.*)?$/,"login.php");

const DB={load(k,d){try{const v=localStorage.getItem("nox_"+k);return v==null?d:JSON.parse(v);}catch(e){return d;}},
  save(k,v){try{localStorage.setItem("nox_"+k,JSON.stringify(v));}catch(e){}}};
let list=DB.load("list",[]);     // {id,name,qty,unit,done,u,del}
let meals=DB.load("meals",[]);   // {id,d,n,e,votes:{name:1|-1},u,del}
let cfg=DB.load("cfg",{name:"",code:"",url:DEFAULT_SYNC,theme:"auto",apptoken:"",apptuser:""});
if(!cfg.theme)cfg.theme="auto";
if(!cfg.sort)cfg.sort="markt";
let hist=DB.load("hist",{});
let weekOffset=0, updateVer="";
const mq=window.matchMedia("(prefers-color-scheme: dark)");
function applyTheme(){const t=cfg.theme==="auto"?(mq.matches?"dark":"light"):cfg.theme;document.documentElement.dataset.theme=t;const meta=document.querySelector('meta[name="theme-color"]');}
mq.addEventListener&&mq.addEventListener("change",()=>{if(cfg.theme==="auto")applyTheme();});
applyTheme();
const $=s=>document.querySelector(s);
const uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const now=()=>Date.now();
function save(){DB.save("list",list);DB.save("meals",meals);scheduleSync();}
function toast(t){const el=$("#toast");el.textContent=t;el.classList.add("on");clearTimeout(el._t);el._t=setTimeout(()=>el.classList.remove("on"),1700);}
function esc(s){return String(s).replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));}
function emojiFor(name){const n=name.toLowerCase();const map=[["hackfleisch","🥩"],["rinderhack","🥩"],["gulasch","🥩"],["rouladen","🥩"],["steak","🥩"],["rindfleisch","🥩"],["kasseler","🍖"],["schnitzel","🍖"],["frikadell","🍖"],["hackbraten","🍖"],["nacken","🍖"],["hähnch","🍗"],["hühn","🍗"],["pute","🍗"],["nugget","🍗"],["schenkel","🍗"],["salami","🥓"],["schinken","🥓"],["speck","🥓"],["bacon","🥓"],["würst","🌭"],["wurst","🌭"],["lachs","🐟"],["thunfisch","🐟"],["fischst","🐟"],["fisch","🐟"],["garnele","🦐"],["milch","🥛"],["sahne","🥛"],["schmand","🥛"],["béchamel","🥛"],["mozzarella","🧀"],["parmesan","🧀"],["frischkäse","🧀"],["feta","🧀"],["quark","🧀"],["käse","🧀"],["joghurt","🥣"],["butter","🧈"],["margarine","🧈"],["eier","🥚"],["brötch","🥐"],["fladenbrot","🫓"],["baguette","🥖"],["brot","🍞"],["toast","🍞"],["apfelmus","🍎"],["apfel","🍎"],["banane","🍌"],["cherrytomate","🍅"],["tomate","🍅"],["kartoffel","🥔"],["gnocchi","🥔"],["zwiebel","🧅"],["paprika","🫑"],["möhre","🥕"],["karotte","🥕"],["zitrone","🍋"],["knoblauch","🧄"],["champignon","🍄"],["pilz","🍄"],["brokkoli","🥦"],["spinat","🥬"],["salat","🥗"],["gurke","🥒"],["zucchini","🥒"],["aubergine","🍆"],["mais","🌽"],["bohnen","🫘"],["linsen","🫘"],["erbse","🟢"],["spargel","🌱"],["kürbis","🎃"],["avocado","🥑"],["couscous","🍚"],["reis","🍚"],["spätzle","🍜"],["lasagne","🍝"],["tortellini","🍝"],["maultasch","🥟"],["nudel","🍝"],["spagh","🍝"],["pasta","🍝"],["mehl","🌾"],["pizza","🍕"],["kaffee","☕"],["tee","🍵"],["bier","🍺"],["wein","🍷"],["wasser","💧"],["saft","🧃"],["schoko","🍫"],["zucker","🍬"],["pesto","🌿"],["ketchup","🍅"],["ei","🥚"]];for(const[k,v]of map)if(n.includes(k))return v;return "🧺";}
function isoOfWeek(off){const d=new Date();d.setHours(0,0,0,0);const day=(d.getDay()+6)%7;d.setDate(d.getDate()-day+off*7);const out=[];for(let i=0;i<7;i++){const x=new Date(d);x.setDate(d.getDate()+i);out.push(x);}return out;}
const isoStr=d=>d.getFullYear()+"-"+String(d.getMonth()+1).padStart(2,"0")+"-"+String(d.getDate()).padStart(2,"0");
const todayStr=()=>isoStr(new Date());
const tomorrowStr=()=>{const d=new Date();d.setDate(d.getDate()+1);return isoStr(d);};

/* ---------- Einkauf ---------- */
let addMkt=DB.load("addmkt","Egal");
function fillUnits(){$("#in-unit").innerHTML=UNITS.map(u=>`<option>${u}</option>`).join("");
  $("#in-mkt").innerHTML=MARKETS.map(m=>`<option value="${m}">${m==="Egal"?"🏪 Markt (optional)":"🏪 "+m}</option>`).join("");
  $("#in-mkt").value=addMkt;}
function addItem(){const nameEl=$("#in-name");const name=nameEl.value.trim();if(!name)return;
  let sel=$("#in-mkt").value;addMkt=sel;DB.save("addmkt",sel);
  const hk=name.toLowerCase();
  let mkt=sel==="Egal"?"":sel;
  if(!mkt&&hist[hk]&&hist[hk].mkt)mkt=hist[hk].mkt;           // Markt aus Historie lernen
  const unit=$("#in-unit").value,qty=$("#in-qty").value.trim(),cat=catOf(name);
  const ex=list.find(i=>!i.del&&!i.done&&i.name.toLowerCase()===hk&&i.unit===unit);
  if(ex){const a=parseFloat(ex.qty)||0,b=parseFloat(qty)||0;if(a||b)ex.qty=String(+(a+b).toFixed(2));if(mkt)ex.mkt=mkt;ex.cat=cat;ex.u=now();toast(name+" zusammengefasst");}
  else list.unshift({id:uid(),name,qty,unit,mkt,cat,done:false,u:now()});
  learn(name,mkt,cat);
  nameEl.value="";$("#in-qty").value="";save();renderList();renderNames();nameEl.focus();}
function mergeIntoList(ings,mkt){ings.forEach(([name,qty,unit])=>{const ex=list.find(i=>!i.del&&!i.done&&i.name.toLowerCase()===name.toLowerCase()&&i.unit===unit);if(ex){const a=parseFloat(ex.qty)||0,b=parseFloat(qty)||0;if(a||b)ex.qty=String(+(a+b).toFixed(2));ex.u=now();}else list.unshift({id:uid(),name,qty:String(qty),unit,mkt:mkt||"",cat:catOf(name),done:false,u:now()});});save();renderList();}
function itemRow(i){return `<div class="item ${i.done?'done':''}" data-id="${i.id}"><div class="chk" data-act="toggle"><svg viewBox="0 0 24 24" fill="none" stroke-width="3.5" stroke-linecap="round" stroke-linejoin="round"><path d="M4 12l5 5L20 6"/></svg></div><span class="emoji">${emojiFor(i.name)}</span><div class="imeta"><span class="iname">${esc(i.name)}</span><button class="mchip ${i.mkt?'set':''}" data-act="mkt">${i.mkt?esc(i.mkt):"+ Markt"}</button></div>${i.qty?`<span class="pill">${esc(i.qty)}${i.unit==='Stück'?'×':' '+esc(i.unit)}</span>`:``}${i.price?`<span class="pricep">${fmtE(i.price)}</span>`:``}<button class="del" data-act="del">×</button></div>`;}
function renderQuick(){const el=$("#quick");if(!el)return;const fr=frequent(8);el.innerHTML=fr.length?('<span class="qlbl">Häufig</span>'+fr.map(h=>`<button class="qchip" data-q="${esc(h.name)}">＋ ${esc(h.name)}</button>`).join("")):"";}
function renderTools(){const el=$("#tools");if(!el)return;const open=list.filter(i=>!i.del&&!i.done).length;if(open<2){el.innerHTML="";return;}el.innerHTML=`<button class="tchip ${cfg.sort==='markt'?'on':''}" data-s="markt">🏪 Nach Markt</button><button class="tchip ${cfg.sort==='kategorie'?'on':''}" data-s="kategorie">🗂️ Nach Kategorie</button>`;}
function renderNames(){const dl=$("#names");if(!dl)return;dl.innerHTML=suggestNames().slice(0,60).map(n=>`<option value="${esc(n)}">`).join("");}
function quickAdd(name){const hk=name.toLowerCase();const mkt=(hist[hk]&&hist[hk].mkt)||"";const unit="Stück";const cat=(hist[hk]&&hist[hk].cat)||catOf(name);
  const ex=list.find(i=>!i.del&&!i.done&&i.name.toLowerCase()===hk&&i.unit===unit);
  if(ex){const a=parseFloat(ex.qty)||0;ex.qty=String((a||1)+1);ex.u=now();}else list.unshift({id:uid(),name,qty:"",unit,mkt,cat,done:false,u:now()});
  learn(name,mkt,cat);save();renderList();toast(name+" hinzugefügt");}
function renderList(){renderQuick();renderRadar();renderTools();const el=$("#list");const vis=list.filter(i=>!i.del);if(!vis.length){el.innerHTML=`<div class="card empty"><div class="big">🛒</div>Noch nichts auf dem Zettel.<br>Oben Produkt eintragen und <b>+</b> tippen.</div>`;updateProg();renderTotals();return;}
  const open=vis.filter(i=>!i.done),done=vis.filter(i=>i.done);
  let html="";
  if(!open.length){html=`<div class="card"><div class="empty" style="padding:18px">Alles erledigt 🎉</div></div>`;}
  else if(cfg.sort==="kategorie"){
    const groups={};open.forEach(i=>{const k=i.cat||catOf(i.name);(groups[k]=groups[k]||[]).push(i);});
    CATS.forEach(([k,lbl])=>{if(groups[k])html+=`<div class="mkthead"><span class="md"></span>${lbl}</div><div class="card">${groups[k].map(itemRow).join("")}</div>`;});
  } else {
    const groups={};open.forEach(i=>{const k=i.mkt||"";(groups[k]=groups[k]||[]).push(i);});
    const order=MARKETS.filter(m=>m!=="Egal").filter(m=>groups[m]).concat(groups[""]?[""]:[]);
    if(order.length<=1)html=`<div class="card">${open.map(itemRow).join("")}</div>`;
    else order.forEach(m=>{html+=`<div class="mkthead ${m?'':'none'}"><span class="md"></span>${m?"🏪 "+esc(m):"Ohne Markt"}</div><div class="card">${groups[m].map(itemRow).join("")}</div>`;});
  }
  if(done.length)html+=`<div class="sect">Erledigt</div><div class="card">${done.map(itemRow).join("")}<button class="ghost" id="clear-done">Erledigte löschen (${done.length})</button></div>`;
  el.innerHTML=html;updateProg();renderTotals();}
function openMarketPicker(id){const i=list.find(x=>x.id===id);if(!i)return;const sb=$("#sheetbody");
  sb.innerHTML=`<h3>„${esc(i.name)}"</h3><div class="mgrid">${MARKETS.map(m=>`<button data-m="${m}" class="${(i.mkt||'Egal')===m?'on':''}">${m==="Egal"?"— Egal":m}</button>`).join("")}</div>
    <div class="prow"><label>💶 Preis (€)</label><input id="mk-price" type="number" inputmode="decimal" step="0.01" min="0" value="${i.price||''}" placeholder="–"></div>
    <button class="linkbtn" id="mk-close">Fertig</button>`;
  openSheet();
  function savePrice(){const v=parseFloat(($("#mk-price").value||"").replace(",","."));i.price=(isFinite(v)&&v>0)?+v.toFixed(2):undefined;i.u=now();}
  $("#mk-price").addEventListener("change",()=>{savePrice();save();renderList();});
  $("#mk-close").onclick=()=>{savePrice();save();renderList();closeSheet();};
  sb.querySelectorAll("[data-m]").forEach(b=>b.onclick=()=>{i.mkt=b.dataset.m==="Egal"?"":b.dataset.m;savePrice();i.u=now();save();renderList();closeSheet();});}
function updateProg(){const vis=list.filter(i=>!i.del);const total=vis.length,done=vis.filter(i=>i.done).length;$("#prog-bar").style.width=total?(done/total*100)+"%":"0%";$("#prog-txt").textContent=total?`${done} von ${total} erledigt`:"Noch nichts";}
/* ---------- Vorlagen ---------- */
let tpl=DB.load("tpl",[]);
function openTemplates(){const sb=$("#sheetbody");
  sb.innerHTML=`<h3>📋 Vorlagen</h3>
    ${tpl.length?`<div class="card" style="box-shadow:none;padding:6px 8px;margin-bottom:8px">${tpl.map(t=>`<div class="ingrow"><b style="font-weight:800">${esc(t.name)}</b><small style="color:var(--muted);margin-left:6px">${t.items.length} Artikel</small><span style="margin-left:auto;display:flex;gap:6px"><button class="chipbtn" data-load="${t.id}">＋ Laden</button><button class="chipbtn ghost" data-deltpl="${t.id}">✕</button></span></div>`).join("")}</div>`:`<div class="empty" style="padding:18px">Noch keine Vorlage.<br>Speichere deine aktuelle Liste als Vorlage – praktisch für den Wochenendeinkauf oder eine Party.</div>`}
    <div class="prow" style="margin-top:10px"><input id="tpl-name" placeholder="Name, z. B. Wochenendeinkauf" style="width:100%;text-align:left"></div>
    <button class="primary" id="tpl-save">💾 Aktuelle Liste als Vorlage</button>
    <button class="linkbtn" id="tpl-close">Schließen</button>`;
  openSheet();$("#tpl-close").onclick=closeSheet;
  $("#tpl-save").onclick=()=>{const name=$("#tpl-name").value.trim()||("Vorlage "+(tpl.length+1));const items=list.filter(i=>!i.del&&!i.done).map(i=>({name:i.name,qty:i.qty,unit:i.unit,mkt:i.mkt||"",price:i.price}));if(!items.length){toast("Liste ist leer");return;}tpl.unshift({id:uid(),name,items});DB.save("tpl",tpl);toast("Vorlage gespeichert");openTemplates();};
  sb.querySelectorAll("[data-load]").forEach(b=>b.onclick=()=>loadTemplate(b.dataset.load));
  sb.querySelectorAll("[data-deltpl]").forEach(b=>b.onclick=()=>{tpl=tpl.filter(t=>t.id!==b.dataset.deltpl);DB.save("tpl",tpl);openTemplates();});}
function loadTemplate(id){const t=tpl.find(x=>x.id===id);if(!t)return;t.items.forEach(it=>{const ex=list.find(i=>!i.del&&!i.done&&i.name.toLowerCase()===it.name.toLowerCase()&&i.unit===it.unit);if(ex){const a=parseFloat(ex.qty)||0,b=parseFloat(it.qty)||0;if(a||b)ex.qty=String(+(a+b).toFixed(2));ex.u=now();}else list.unshift({id:uid(),name:it.name,qty:it.qty||"",unit:it.unit||"Stück",mkt:it.mkt||"",cat:catOf(it.name),price:it.price,done:false,u:now()});});save();renderList();closeSheet();toast(t.items.length+" Artikel geladen");goto("list");}
/* ---------- Barcode-Scanner ---------- */
let _scanStream=null,_scanStop=false;
function stopScan(){_scanStop=true;if(_scanStream){_scanStream.getTracks().forEach(t=>t.stop());_scanStream=null;}}
function openScanner(){const sb=$("#sheetbody");
  sb.innerHTML=`<h3>📷 Barcode scannen</h3><div class="scanwrap"><video id="scan-v" playsinline muted></video><div class="scanline"></div></div><div id="scan-msg" style="color:var(--muted);font-size:13px;text-align:center;margin-bottom:6px">Kamera startet …</div><button class="linkbtn" id="scan-close">Abbrechen</button>`;
  openSheet();const msg=$("#scan-msg");$("#scan-close").onclick=()=>{stopScan();closeSheet();};
  if(!("BarcodeDetector"in window)){msg.innerHTML="Dieses Gerät unterstützt den Scanner leider nicht.<br>Produkt bitte von Hand eintippen.";return;}
  if(!navigator.mediaDevices||!navigator.mediaDevices.getUserMedia){msg.textContent="Keine Kamera verfügbar.";return;}
  _scanStop=false;const det=new BarcodeDetector({formats:["ean_13","ean_8","upc_a","upc_e","code_128"]});
  navigator.mediaDevices.getUserMedia({video:{facingMode:"environment"}}).then(function(st){_scanStream=st;const v=$("#scan-v");v.srcObject=st;v.play();msg.textContent="Barcode vor die Kamera halten";
    function tick(){if(_scanStop)return;det.detect(v).then(function(codes){if(_scanStop)return;if(codes&&codes.length){stopScan();onScanned(codes[0].rawValue);}else setTimeout(tick,350);}).catch(function(){if(!_scanStop)setTimeout(tick,500);});}
    setTimeout(tick,600);
  }).catch(function(){msg.textContent="Kamerazugriff wurde abgelehnt.";});}
function onScanned(code){const msg=$("#scan-msg");if(msg)msg.textContent="Suche Produkt …";lookupEAN(code).then(function(name){closeSheet();const nm=$("#in-name");if(name){nm.value=name;renderNames();toast("Gefunden: "+name);}else{nm.value="";toast("Produkt unbekannt – bitte eintippen");}nm.focus();});}
function lookupEAN(code){const url="https://world.openfoodfacts.org/api/v0/product/"+encodeURIComponent(code)+".json";
  function parse(j){try{const d=typeof j==="string"?JSON.parse(j):j;if(d&&d.status===1&&d.product)return d.product.product_name_de||d.product.product_name||d.product.generic_name||"";}catch(e){}return "";}
  if(hasAndroid()&&Android.http)return nativeFetch(url).then(parse).catch(function(){return "";});
  return fetch(url).then(function(r){return r.json();}).then(parse).catch(function(){return "";});}
/* ---------- Essensplan ---------- */
function mealsOn(key){return meals.filter(m=>!m.del&&m.d===key);}
function renderPlan(){const days=isoOfWeek(weekOffset),el=$("#plan");
  $("#wk-label").textContent=weekOffset===0?"Diese Woche":weekOffset===1?"Nächste Woche":weekOffset===-1?"Letzte Woche":days[0].toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"})+" – "+days[6].toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"});
  el.innerHTML=days.map((d,idx)=>{const key=isoStr(d),dm=mealsOn(key);const isTom=key===tomorrowStr(),isToday=key===todayStr();
    const tag=isTom?`<span class="tag tom">MORGEN</span>`:isToday?`<span class="tag today">HEUTE</span>`:``;
    return `<div class="day ${isTom?'tom':''} ${isToday?'today':''}"><div class="dhead"><span class="dn">${DAYNAMES[idx]}</span><span class="dd">${d.toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"})}</span>${tag}</div>${dm.map(mealRow).join("")}<button class="ghost" data-add="${key}">+ Gericht hinzufügen</button></div>`;}).join("");}
function mealRow(m){const v=m.votes||{};const ups=Object.keys(v).filter(k=>v[k]===1),downs=Object.keys(v).filter(k=>v[k]===-1);const my=v[cfg.name]||0;
  const voters=(ups.length||downs.length)?`<div class="voters">${ups.length?`<b>👍 ${ups.map(esc).join(", ")}</b>`:``}${ups.length&&downs.length?` · `:``}${downs.length?`<i>👎 ${downs.map(esc).join(", ")}</i>`:``}</div>`:`<div class="voters"></div>`;
  return `<div class="meal" data-id="${m.id}"><span class="me">${m.e||"🍽️"}</span><span class="mn">${esc(m.n)}</span><div class="vote"><button class="vbtn up ${my===1?'on':''}" data-vote="1">👍 ${ups.length}</button><button class="vbtn down ${my===-1?'on':''}" data-vote="-1">👎 ${downs.length}</button></div></div>${voters}<div class="mealactions">${m.ing&&m.ing.length?`<button class="chipbtn" data-ing>🛒 Zutaten auf den Zettel</button>`:``}<button class="chipbtn" data-movemeal>📅 Verschieben</button><button class="chipbtn ghost" data-delmeal>Entfernen</button></div>`;}
function voteMeal(id,dir){if(!cfg.name){openSettings("Bitte zuerst deinen Namen eintragen, damit Sarah sieht wer abgestimmt hat.");return;}const m=meals.find(x=>x.id===id);if(!m)return;m.votes=m.votes||{};if(m.votes[cfg.name]===dir)delete m.votes[cfg.name];else m.votes[cfg.name]=dir;m.u=now();save();renderPlan();}
function addMeal(key,m){meals.push({id:uid(),d:key,n:m.n,e:m.e||"🍽️",votes:{},ing:(m.ing||[]).map(x=>x.slice()),u:now()});save();renderPlan();toast(m.n+" eingeplant");}
function delMeal(id){const m=meals.find(x=>x.id===id);if(m){m.del=true;m.u=now();save();renderPlan();}}
function mealBlocked(m){const dl=cfg.dislikes||[];if(!dl.length)return false;const hay=((m.n||"")+" "+((m.ing||[]).map(x=>x[0]).join(" "))).toLowerCase();return dl.some(k=>k&&hay.indexOf(k)>=0);}
function mealPool(){return MEALS.filter(m=>!mealBlocked(m));}
function fillWeek(){const days=isoOfWeek(weekOffset).map(isoStr);const empties=days.filter(k=>mealsOn(k).length===0);if(!empties.length){toast("Alle Tage sind schon geplant");return;}
  const used={};days.forEach(k=>mealsOn(k).forEach(m=>used[(m.n||"").toLowerCase()]=1));
  const pool=mealPool();if(!pool.length){toast("Mit deinen Ausschlüssen bleibt kein Gericht übrig");return;}
  function shuffle(a){for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]];}return a;}
  const order=shuffle(pool.filter(m=>!used[m.n.toLowerCase()])).concat(shuffle(pool.filter(m=>used[m.n.toLowerCase()])));
  let n=0;empties.forEach((k,idx)=>{const m=order[idx%order.length];if(!m)return;meals.push({id:uid(),d:k,n:m.n,e:m.e||"🍽️",votes:{},ing:(m.ing||[]).map(x=>x.slice()),u:now()});n++;});
  save();renderPlan();toast(n+" Tage gefüllt 🎲");}
function openMovePicker(id){const m=meals.find(x=>x.id===id);if(!m)return;let wo=weekOffset;const sb=$("#sheetbody");
  function lbl(days){return wo===0?"Diese Woche":wo===1?"Nächste Woche":wo===-1?"Letzte Woche":days[0].toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"})+" – "+days[6].toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"});}
  function draw(){const days=isoOfWeek(wo);
    sb.innerHTML=`<h3>${m.e||"🍽️"} ${esc(m.n)} verschieben</h3>
      <div class="weeknav"><button data-w="-">‹</button><div class="lbl">${lbl(days)}</div><button data-w="+">›</button></div>
      <div class="mgrid">${days.map((d,idx)=>{const k=isoStr(d);return `<button data-day="${k}" class="${k===m.d?'on':''}">${DAYNAMES[idx].slice(0,2)}. ${d.toLocaleDateString("de-DE",{day:"2-digit",month:"2-digit"})}</button>`;}).join("")}</div>
      <button class="linkbtn" id="mv-close">Abbrechen</button>`;
    $("#mv-close").onclick=closeSheet;
    sb.querySelectorAll("[data-w]").forEach(b=>b.onclick=()=>{wo+=b.dataset.w==="+"?1:-1;draw();});
    sb.querySelectorAll("[data-day]").forEach(b=>b.onclick=()=>{if(b.dataset.day!==m.d){m.d=b.dataset.day;m.u=now();save();renderPlan();toast("Verschoben");}closeSheet();});}
  draw();openSheet();}
function openWeekShop(){const sb=$("#sheetbody");
  function draw(){const f=(cfg.persons||BASE_PORTIONS)/BASE_PORTIONS,ings=weekIngredients(f);
    sb.innerHTML=`<h3>🛒 Wocheneinkauf</h3>
      <div class="pcalc"><span>👥 Portionen</span><div class="pstep"><button data-p="-">–</button><b>${cfg.persons||BASE_PORTIONS}</b><button data-p="+">+</button></div></div>
      <div style="color:var(--muted);font-size:12px;margin:4px 2px 10px">Mengen umgerechnet (Rezepte ≈ 4 Portionen)</div>
      ${ings.length?`<div class="card" style="box-shadow:none;padding:4px 8px;margin-bottom:6px;max-height:42vh;overflow:auto">${ings.map(([n,q,u])=>`<div class="ingrow">${emojiFor(n)} ${esc(n)}<span class="ipill">${q?esc(q)+(u==='Stück'?'×':(u?' '+esc(u):'')):'–'}</span></div>`).join("")}</div><button class="primary" id="ws-add">🛒 ${ings.length} Zutaten auf den Zettel</button>`:`<div class="empty" style="padding:26px">Diese Woche sind noch keine Gerichte mit Zutaten geplant.</div>`}
      <button class="linkbtn" id="ws-close">Schließen</button>`;
    sb.querySelectorAll("[data-p]").forEach(b=>b.onclick=()=>{let p=(cfg.persons||BASE_PORTIONS)+(b.dataset.p==="+"?1:-1);cfg.persons=Math.max(1,Math.min(20,p));DB.save("cfg",cfg);draw();});
    const a=$("#ws-add");if(a)a.onclick=()=>{mergeIntoList(ings);closeSheet();toast(ings.length+" Zutaten hinzugefügt");goto("list");};
    $("#ws-close").onclick=closeSheet;}
  draw();openSheet();}

/* ---------- Sheets ---------- */
function openSheet(){$("#sheet").classList.add("on");}
function closeSheet(){$("#sheet").classList.remove("on");}
function openAddMeal(key){const d=new Date(key+"T00:00:00");const sb=$("#sheetbody");
  sb.innerHTML=`<h3>Gericht für ${DAYNAMES[(d.getDay()+6)%7]}</h3>
    <div class="addrow" style="margin-bottom:8px"><input id="meal-name" class="fld name" placeholder="Eigenes Gericht eingeben" autocomplete="off"><button class="add" id="meal-add">+</button></div>
    ${hasAndroid()?`<div class="addrow" style="margin-bottom:6px"><input id="ck-q" class="fld name" placeholder="🔎 Rezept bei Chefkoch.de suchen" autocomplete="off"><button class="add" id="ck-go" style="background:linear-gradient(135deg,#f59e0b,#ef4444)">🔎</button></div><div id="ck-res"></div>`:``}
    <div class="sect" style="margin:10px 2px 8px">Schnell-Vorschläge</div>
    <div class="sugg"><button class="scard" data-rand style="background:var(--brandSoft);color:var(--brand2);font-weight:800">🎲 Überrasch mich</button>${MEALS.map((m,i)=>`<button class="scard" data-pick="${i}">${m.e} ${esc(m.n)}</button>`).join("")}</div>
    <button class="linkbtn" id="meal-close">Abbrechen</button>`;
  openSheet();
  $("#meal-add").onclick=()=>{const n=$("#meal-name").value.trim();if(!n)return;addMeal(key,{n,e:"🍽️",ing:[]});closeSheet();};
  $("#meal-close").onclick=closeSheet;
  sb.querySelectorAll("[data-pick]").forEach(b=>b.onclick=()=>{addMeal(key,MEALS[+b.dataset.pick]);closeSheet();});
  const rb=sb.querySelector("[data-rand]");if(rb)rb.onclick=()=>{const pool=mealPool();if(!pool.length){toast("Mit deinen Ausschlüssen bleibt kein Gericht übrig");return;}addMeal(key,pool[Math.floor(Math.random()*pool.length)]);closeSheet();};
  const go=$("#ck-go");
  if(go){const run=()=>{const q=$("#ck-q").value.trim();if(!q)return;const box=$("#ck-res");
      box.innerHTML=`<div style="padding:8px;color:var(--muted)"><span class="spin"></span> Suche bei Chefkoch …</div>`;
      ckSearch(q).then(rs=>{if(!rs.length){box.innerHTML=`<div style="padding:8px;color:var(--muted)">Nichts gefunden – versuch es anders.</div>`;return;}
        box.innerHTML=rs.map((r,i)=>`<button class="ck-res" data-ck="${i}">🍳 <span>${esc(r.title)}<small>chefkoch.de</small></span></button>`).join("");
        box.querySelectorAll("[data-ck]").forEach(b=>b.onclick=()=>{const r=rs[+b.dataset.ck];
          box.innerHTML=`<div style="padding:8px;color:var(--muted)"><span class="spin"></span> Lade Rezept & Zutaten …</div>`;
          ckRecipe(r.url).then(rec=>{addMeal(key,{n:rec.name||r.title,e:"🍳",ing:rec.ing});closeSheet();toast(rec.ing.length?"Rezept + "+rec.ing.length+" Zutaten übernommen":"Rezept übernommen");})
            .catch(()=>{box.innerHTML=`<div style="padding:8px;color:var(--danger)">Rezept konnte nicht geladen werden.</div>`;});});
      }).catch(err=>{box.innerHTML=(err==="no-native"||!hasAndroid())?`<div style="padding:8px;color:var(--muted)">📱 Rezept-Import geht nur in der Handy-App. Am PC kannst du das Gericht von Hand eintragen.</div>`:`<div style="padding:8px;color:var(--danger)">Keine Verbindung zu Chefkoch (geht nur mit Internet).</div>`;});};
    go.onclick=run;$("#ck-q").addEventListener("keydown",e=>{if(e.key==="Enter")run();});}}

/* ---------- Chefkoch (nativ, vom Handy aus) ---------- */
const _http={};let _hid=1;
function nativeFetch(url){return new Promise((res,rej)=>{if(!hasAndroid()||!Android.http){rej("no-native");return;}const id=_hid++;_http[id]={res,rej};Android.http(id,url);setTimeout(()=>{if(_http[id]){delete _http[id];rej("timeout");}},25000);});}
window.__http=function(id,status,body){const p=_http[id];if(!p)return;delete _http[id];if(status>=200&&status<300)p.res(body);else p.rej(status);};
function ckSearch(q){return nativeFetch("https://www.chefkoch.de/rs/s0/"+encodeURIComponent(q)+"/Rezepte.html").then(html=>{const out=[],seen={};const re=/href="(https:\/\/www\.chefkoch\.de\/rezepte\/\d+\/[^"]+\.html)"/g;let m;while((m=re.exec(html))&&out.length<8){const u=m[1];if(seen[u])continue;seen[u]=1;const slug=u.split("/").pop().replace(".html","").replace(/-/g," ").trim();out.push({url:u,title:slug.charAt(0).toUpperCase()+slug.slice(1)});}return out;});}
function parseIng(s){s=String(s).replace(/\s+/g," ").trim();let qty="",unit="",name=s;const mm=s.match(/^([\d.,]+(?:\s*\/\s*\d+)?|[½¼¾⅓⅔⅕])\s*(.*)$/);if(mm){qty=mm[1].replace(",",".").trim();let rest=mm[2];const um=rest.match(/^(kg|g|ml|l|L|EL|TL|Stück|Stk\.?|Prise|Prisen|Dose|Dosen|Pck\.?|Packung|Bund|Becher|Glas|Gläser|Zehe|Zehen|Kopf|Kugel|Scheibe|Scheiben|Tasse|Tassen)\s*(.*)$/);if(um){unit=um[1].replace("Stk","Stück").replace("Pck","Pkg").replace(/\.$/,"");name=um[2]||rest;}else name=rest;}name=name.trim();if(!name)name=s;return [name,qty,unit];}
function ckRecipe(url){return nativeFetch(url).then(html=>{const blocks=[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)];for(const b of blocks){try{const d=JSON.parse(b[1]);const cs=Array.isArray(d)?d:(d["@graph"]||[d]);for(const c of cs){if(c&&(c["@type"]==="Recipe"||c.recipeIngredient)){return {name:c.name||"",ing:(c.recipeIngredient||[]).map(parseIng)};}}}catch(e){}}return {name:"",ing:[]};});}
function openIngredients(id){const m=meals.find(x=>x.id===id);if(!m||!m.ing||!m.ing.length)return;const sb=$("#sheetbody");
  sb.innerHTML=`<h3>${m.e} ${esc(m.n)} – Zutaten</h3><div class="card" style="box-shadow:none;padding:4px 8px;margin-bottom:6px">${m.ing.map(([n,q,u])=>`<div class="ingrow">${emojiFor(n)} ${esc(n)}<span class="ipill">${q}${u==='Stück'?'×':' '+u}</span></div>`).join("")}</div><button class="primary" id="ing-add">🛒 Alle auf den Einkaufszettel</button><button class="linkbtn" id="ing-close">Schließen</button>`;
  openSheet();$("#ing-add").onclick=()=>{mergeIntoList(m.ing);closeSheet();toast("Zutaten hinzugefügt");goto("list");};$("#ing-close").onclick=closeSheet;}

/* ---------- Einstellungen + Sync + Update ---------- */
const hasAndroid=()=>typeof Android!=="undefined";
function openSettings(hint){const sb=$("#sheetbody");const ver=hasAndroid()?Android.appVersion():"Web";
  sb.innerHTML=`<h3>Einstellungen</h3>${hint?`<div class="banner on" style="margin-bottom:12px">ℹ️ ${esc(hint)}</div>`:``}
    <div class="flabel">Dein Name</div><input id="set-name" class="fld" placeholder="z. B. Sven" value="${esc(cfg.name||"")}">
    <div class="flabel">Haushalt-Code (mit Sarah teilen)</div><input id="set-code" class="fld" placeholder="z. B. sven-sarah-2026" value="${esc(cfg.code||"")}" autocapitalize="off" autocorrect="off">
    <div class="status ${cfg.code?'ok':'off'}" id="set-status"><span class="d"></span><span id="set-status-tx">${cfg.code?"Sync aktiv – gleicher Code = gleiche Liste":"Ohne Code bleibt alles nur auf diesem Handy"}</span></div>
    <div class="flabel">Sync-Adresse (für Profis)</div><input id="set-url" class="fld" value="${esc(cfg.url||DEFAULT_SYNC)}" autocapitalize="off" autocorrect="off">
    <div class="flabel">Darstellung</div>
    <div class="seg" id="set-theme">
      <button data-t="light" class="${cfg.theme==='light'?'on':''}">☀️ Hell</button>
      <button data-t="dark" class="${cfg.theme==='dark'?'on':''}">🌙 Dunkel</button>
      <button data-t="auto" class="${cfg.theme==='auto'?'on':''}">Auto</button>
    </div>
    <div class="flabel">Budget fürs Einkaufen (€, optional)</div><input id="set-budget" class="fld" type="number" inputmode="decimal" step="0.01" min="0" placeholder="z. B. 80 – zeigt Summe & Rest" value="${cfg.budget||''}">
    <div class="flabel">Mag ich nicht (kommagetrennt)</div><input id="set-dislikes" class="fld" placeholder="z. B. Fisch, Lachs, Erbsen" value="${esc((cfg.dislikes||[]).join(', '))}" autocapitalize="off"><div class="status off"><span class="d"></span><span>Gerichte mit diesen Zutaten werden bei „Leere Tage füllen" und „Überrasch mich" übersprungen</span></div>
    <button class="primary" id="set-save">Speichern</button>
    <div class="flabel" style="margin-top:18px">App-Version</div>
    <div class="status ${updateVer?'ok':'off'}"><span class="d"></span><span>${esc(ver)}${updateVer?` · Update ${esc(updateVer)} verfügbar`:` · aktuell`}</span></div>
    ${hasAndroid()?`<button class="${updateVer?'primary':'secondary'}" id="set-upd">${updateVer?"Update installieren":"Nach Update suchen"}</button>`:``}
    <button class="linkbtn" id="set-close">Schließen</button>`;
  openSheet();
  $("#set-save").onclick=()=>{cfg.name=$("#set-name").value.trim();cfg.code=$("#set-code").value.trim().replace(/[^a-zA-Z0-9_-]/g,"-");cfg.url=$("#set-url").value.trim()||DEFAULT_SYNC;const bv=parseFloat(($("#set-budget").value||"").replace(",","."));cfg.budget=(isFinite(bv)&&bv>0)?+bv.toFixed(2):0;cfg.dislikes=$("#set-dislikes").value.split(",").map(s=>s.trim().toLowerCase()).filter(Boolean);DB.save("cfg",cfg);closeSheet();toast("Gespeichert");renderList();renderPlan();syncNow(true);};
  $("#set-close").onclick=closeSheet;
  if(window.__WEB__){const _c=document.createElement("div");_c.style.marginTop="14px";_c.innerHTML='<div class="flabel">Konto</div>'+(window.__ADMIN__?'<button class="secondary" id="set-users">👥 Benutzer verwalten</button>':'')+'<button class="linkbtn" id="set-logout">Abmelden</button>';$("#sheetbody").appendChild(_c);const _su=document.getElementById("set-users");if(_su)_su.onclick=()=>location.href="users.php";document.getElementById("set-logout").onclick=()=>location.href="logout.php";}
  else{const _c=document.createElement("div");_c.style.marginTop="14px";
    if(cfg.apptoken){_c.innerHTML='<div class="flabel">Konto</div><div class="status ok"><span class="d"></span><span>Angemeldet als '+esc(cfg.apptuser||"?")+'</span></div><button class="linkbtn" id="app-logout">Abmelden</button>';}
    else{_c.innerHTML='<div class="flabel">Anmeldung (für Sync nötig)</div><input id="app-u" class="fld" placeholder="Benutzername" autocapitalize="off" autocorrect="off"><input id="app-p" class="fld" type="password" placeholder="Passwort"><button class="primary" id="app-login">Anmelden</button>';}
    $("#sheetbody").appendChild(_c);
    const lo=document.getElementById("app-logout");if(lo)lo.onclick=()=>{cfg.apptoken="";cfg.apptuser="";DB.save("cfg",cfg);toast("Abgemeldet");openSettings();};
    const li=document.getElementById("app-login");if(li)li.onclick=async()=>{const u=$("#app-u").value.trim(),p=$("#app-p").value;if(!u||!p){toast("Benutzer & Passwort eingeben");return;}if(await appLogin(u,p))openSettings();};}
  $("#set-theme").querySelectorAll("button").forEach(b=>b.onclick=()=>{cfg.theme=b.dataset.t;DB.save("cfg",cfg);applyTheme();$("#set-theme").querySelectorAll("button").forEach(x=>x.classList.toggle("on",x===b));});
  const ub=$("#set-upd");if(ub)ub.onclick=()=>{if(updateVer)Android.installUpdate();else{Android.checkUpdate();toast("Suche nach Update …");}};}
window.__update=function(ver){updateVer=ver||"";$("#btn-gear").classList.add("upd");$("#upd-banner").classList.add("on");};

/* ---------- Sync (gemeinsamer Haushalt-Code) ---------- */
let syncTimer=null,syncing=false;
function scheduleSync(){if(!cfg.code)return;clearTimeout(syncTimer);syncTimer=setTimeout(()=>syncNow(false),900);}
function mergeById(a,b){const map=new Map();[...a,...b].forEach(x=>{const o=map.get(x.id);if(!o||(x.u||0)>=(o.u||0)){if(o&&o.votes&&x.votes)x={...x,votes:{...o.votes,...x.votes}};map.set(x.id,x);}else if(o.votes&&x.votes){o.votes={...x.votes,...o.votes};}});return[...map.values()];}
async function syncNow(force){
  if(!cfg.code||!cfg.url||syncing)return;syncing=true;
  try{
    const ctrl=new AbortController();const to=setTimeout(()=>ctrl.abort(),9000);
    const res=await fetch(cfg.url+"?code="+encodeURIComponent(cfg.code)+(cfg.apptoken?("&key="+encodeURIComponent(cfg.apptoken)):""),{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({list,meals}),signal:ctrl.signal});
    clearTimeout(to);
    if(res.status===401){syncing=false;setStatus("auth");return;}
    if(!res.ok)throw new Error("HTTP "+res.status);
    const data=await res.json();
    if(data&&(data.list||data.meals)){
      list=mergeById(list,data.list||[]);
      meals=mergeById(meals,data.meals||[]);
      // alte Tombstones aufräumen (14 Tage)
      const cut=now()-14*864e5;
      list=list.filter(i=>!(i.del&&(i.u||0)<cut));
      meals=meals.filter(m=>!(m.del&&(m.u||0)<cut));
      DB.save("list",list);DB.save("meals",meals);
      renderList();if($("#view-plan").classList.contains("on"))renderPlan();
    }
    setStatus("ok");
  }catch(e){setStatus("err");}
  syncing=false;
}
function setStatus(s){const el=$("#set-status");if(!el)return;el.className="status "+(s==="auth"?"off":s);const tx=$("#set-status-tx");if(tx)tx.textContent=s==="ok"?"Verbunden – synchron mit dem Haushalt":s==="err"?"Keine Verbindung – versuche es gleich erneut":s==="auth"?"Anmeldung nötig – unten in den Einstellungen anmelden":tx.textContent;}
async function appLogin(user,pass){
  try{
    const body="u="+encodeURIComponent(user)+"&p="+encodeURIComponent(pass);
    const r=await fetch(loginURL()+"?app=1",{method:"POST",headers:{"Content-Type":"application/x-www-form-urlencoded"},body});
    if(!r.ok){toast("Anmeldung fehlgeschlagen");return false;}
    const d=await r.json();
    if(d&&d.token){cfg.apptoken=d.token;cfg.apptuser=d.user||user;DB.save("cfg",cfg);toast("Angemeldet als "+cfg.apptuser);syncNow(true);return true;}
    toast("Anmeldung fehlgeschlagen");return false;
  }catch(e){toast("Keine Verbindung zum Server");return false;}
}

/* ---------- Navigation ---------- */
function goto(v){document.querySelectorAll(".view").forEach(x=>x.classList.toggle("on",x.id==="view-"+v));document.querySelectorAll(".nav button").forEach(b=>b.classList.toggle("on",b.dataset.v===v));$("#subtitle").textContent=v==="list"?"Alles für den Einkauf":"Was essen wir diese Woche?";if(v==="plan")renderPlan();}
window.onBack=function(){if($("#sheet").classList.contains("on")){closeSheet();return true;}if($("#view-plan").classList.contains("on")){goto("list");return true;}return false;};

/* ---------- Events ---------- */
$("#btn-add").onclick=addItem;
$("#in-name").addEventListener("keydown",e=>{if(e.key==="Enter")addItem();});
$("#btn-gear").onclick=()=>openSettings("");
$("#upd-go").onclick=()=>{if(hasAndroid())Android.installUpdate();};
$("#list").addEventListener("click",e=>{if(e.target.id==="clear-done"){list.forEach(i=>{if(i.done){i.del=true;i.u=now();}});save();renderList();return;}const it=e.target.closest(".item");if(!it)return;const id=it.dataset.id,act=e.target.closest("[data-act]")?.dataset.act;if(act==="toggle"){const i=list.find(x=>x.id===id);i.done=!i.done;i.u=now();if(i.done)recordBuy(i.name);save();renderList();}else if(act==="del"){const i=list.find(x=>x.id===id);if(i){i.del=true;i.u=now();}save();renderList();}else if(act==="mkt"){openMarketPicker(id);}});
$("#quick").addEventListener("click",e=>{const b=e.target.closest("[data-q]");if(b)quickAdd(b.dataset.q);});
$("#radar").addEventListener("click",e=>{const b=e.target.closest("[data-q]");if(b)quickAdd(b.dataset.q);});
$("#btn-tpl").onclick=openTemplates;
$("#btn-scan").onclick=openScanner;
$("#tools").addEventListener("click",e=>{const b=e.target.closest("[data-s]");if(!b)return;cfg.sort=b.dataset.s;DB.save("cfg",cfg);renderList();});
$("#in-name").addEventListener("change",()=>{const h=hist[$("#in-name").value.trim().toLowerCase()];if(h&&h.mkt&&$("#in-mkt").value==="Egal")$("#in-mkt").value=h.mkt;});
(function(){const L=$("#list");let el=null,id=null,x0=0,y0=0,sw=false;
 L.addEventListener("touchstart",e=>{const it=e.target.closest(".item");if(!it){el=null;return;}el=it;id=it.dataset.id;const t=e.touches[0];x0=t.clientX;y0=t.clientY;sw=false;},{passive:true});
 L.addEventListener("touchmove",e=>{if(!el)return;const t=e.touches[0];const dx=t.clientX-x0,dy=t.clientY-y0;if(!sw&&Math.abs(dx)>14&&Math.abs(dx)>Math.abs(dy)*1.5)sw=true;if(sw){e.preventDefault();const d=Math.max(-160,Math.min(0,dx));el.style.transform="translateX("+d+"px)";el.style.opacity=String(Math.max(.35,1+d/220));}},{passive:false});
 L.addEventListener("touchend",e=>{if(!el)return;const dx=e.changedTouches[0].clientX-x0;if(sw&&dx<-85){const i=list.find(x=>x.id===id);if(i){i.del=true;i.u=now();}save();renderList();toast("Gelöscht");}else{el.style.transform="";el.style.opacity="";}el=null;id=null;sw=false;},{passive:true});
})();
$("#plan").addEventListener("click",e=>{const add=e.target.closest("[data-add]");if(add){openAddMeal(add.dataset.add);return;}const mealEl=e.target.closest(".meal");if(e.target.closest("[data-vote]")&&mealEl){voteMeal(mealEl.dataset.id,+e.target.closest("[data-vote]").dataset.vote);return;}const actions=e.target.closest(".mealactions");if(actions){const m=actions.previousElementSibling.previousElementSibling;const id=m?m.dataset.id:null;if(e.target.closest("[data-ing]"))openIngredients(id);else if(e.target.closest("[data-movemeal]"))openMovePicker(id);else if(e.target.closest("[data-delmeal]"))delMeal(id);}});
$("#wk-prev").onclick=()=>{weekOffset--;renderPlan();};
$("#wk-next").onclick=()=>{weekOffset++;renderPlan();};
$("#wk-shop").onclick=openWeekShop;
$("#wk-fill").onclick=fillWeek;
document.querySelectorAll(".nav button").forEach(b=>b.onclick=()=>goto(b.dataset.v));
$("#sheet").addEventListener("click",e=>{if(e.target.id==="sheet"){stopScan();closeSheet();}});
document.addEventListener("visibilitychange",()=>{if(!document.hidden)syncNow(false);});
setInterval(()=>{if(!document.hidden)syncNow(false);},6000);

/* ---------- Start ---------- */
fillUnits();renderNames();renderList();
if(hasAndroid()){try{const v=Android.updateVersion();if(v)window.__update(v);}catch(e){}}
syncNow(true);
</script>
</body>
</html>
