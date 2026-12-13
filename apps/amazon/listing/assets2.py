#!/usr/bin/env python3
"""Store-Grafiken für Führerschein und Netz (im Stil ihrer Launcher-Banner, aber in voller Auflösung).
   python3 assets2.py -> listing/<app>/{icon-512,icon-114,firetv-icon-1280x720}.png, background-1920x1080.png"""
import pathlib
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
SANS = "'Inter Display','Inter',system-ui,sans-serif"

WHEEL = '''<svg viewBox="0 0 100 100"><defs><linearGradient id="g" gradientUnits="userSpaceOnUse" x1="10" y1="10" x2="90" y2="90"><stop offset="0" stop-color="#38bdf8"/><stop offset="1" stop-color="#818cf8"/></linearGradient></defs>
  <circle cx="50" cy="50" r="38" fill="none" stroke="url(#g)" stroke-width="9"/><path d="M14 47 H86" stroke="url(#g)" stroke-width="8"/>
  <path d="M50 50 V88" stroke="url(#g)" stroke-width="8"/><circle cx="50" cy="48" r="9" fill="url(#g)"/></svg>'''
NETZ = '''<svg viewBox="0 0 100 100" style="overflow:visible"><g fill="none" stroke-width="7" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 3px currentColor)">
  <path d="M8 26 H44 L66 50 H96" stroke="#f43f5e" color="#f43f5e"/><path d="M44 4 V26 L24 48 V96" stroke="#3b82f6" color="#3b82f6"/>
  <path d="M4 68 H64 L80 52 V10" stroke="#facc15" color="#facc15"/></g>
  <g stroke="#fff" stroke-width="4" fill="#120f2a"><circle cx="44" cy="26" r="7"/><circle cx="80" cy="22" r="7"/><rect x="17" y="61" width="14" height="14"/><path d="M66 41 L74 55 H58 Z"/></g></svg>'''

NETZ_WIDE = '''<svg viewBox="0 0 160 56"><g fill="none" stroke-width="4" stroke-linecap="round" stroke-linejoin="round" style="filter:drop-shadow(0 0 2px currentColor)">
  <path d="M-5 30 H26 L36 22 H165" stroke="#f43f5e" color="#f43f5e"/><path d="M-5 46 H64 L72 40" stroke="#facc15" color="#facc15"/>
  <path d="M150 -5 V18 L124 34 V60" stroke="#3b82f6" color="#3b82f6"/></g>
  <g stroke="#fff" stroke-width="2.2" fill="#120f2a"><circle cx="26" cy="30" r="4"/><circle cx="64" cy="46" r="4"/><rect x="120" y="26" width="8" height="8"/><path d="M58 16 L63 25 H53 Z"/></g></svg>'''

LST = '''<svg viewBox="0 0 100 100"><g fill="none" stroke-width="7" stroke-linecap="round" stroke-linejoin="round">
  <path d="M28 14 H58 L66 26 V92" stroke="#22d3ee"/><path d="M8 52 L34 78 H66 L84 14" stroke="#fbbf24"/><path d="M6 78 L34 78 M34 78 L56 44 H96" stroke="#f43f5e"/></g>
  <g fill="#fff" stroke="#111827" stroke-width="3"><circle cx="66" cy="44" r="6"/><circle cx="34" cy="78" r="6"/><circle cx="66" cy="78" r="6"/></g>
  <g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round"><path d="M84 8 a8 8 0 0 1 8 8"/><path d="M84 0 a16 16 0 0 1 16 16"/></g></svg>'''
SYNTH = '''<div style="position:absolute;inset:0;background:linear-gradient(#0b0620 0%,#2a0a4a 55%,#12051f 56%)"></div>
  <div style="position:absolute;left:0;right:0;top:0;height:56%;overflow:hidden"><div style="position:absolute;left:50%;top:100%;width:52vh;height:52vh;transform:translate(-50%,-72%);border-radius:50%;background:linear-gradient(#ffd36b,#ff6fa5);box-shadow:0 0 8vh #ff6fa5aa;
    -webkit-mask:linear-gradient(#000 60%,transparent 60%,transparent 63%,#000 63%,#000 70%,transparent 70%,transparent 73%,#000 73%)"></div></div>
  <div style="position:absolute;left:-50%;right:-50%;top:56%;bottom:-10%;transform:perspective(30vh) rotateX(62deg);transform-origin:top;
    background-image:linear-gradient(#e879f9 .5vh,transparent .5vh),linear-gradient(90deg,#e879f9 .5vh,transparent .5vh);background-size:12vh 10vh;filter:drop-shadow(0 0 1vh #e879f9)"></div>'''
ARC_WORD = '<div class="w1" style="text-shadow:0 0 4vh #a855f7">midnox <i style="background:linear-gradient(90deg,#22d3ee,#e879f9,#fb7185);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 0 2vh #e879f9)">ARCADE</i></div>'

THEME = {
  'pfote': dict(bg='linear-gradient(#2e1065,#4c1d95 55%,#6d28d9)', em='', short='Pfote', zoo=True, an=['🐶', '🐱', '🐥', '🦊', '🐰'], ico='🦊',
                word='<div class="w1" style="text-shadow:0 0 3vh #a855f788">midnox <i style="color:#f472b6">Pfote</i></div>'),
  'zoo': dict(bg='linear-gradient(#25174f,#1d2a4a 45%,#1a4d2e)', em='', short='Zoo', zoo=True,
              word='<div class="w1" style="text-shadow:0 0 3vh #a855f788">midnox <i style="color:#ec4899">Zoo</i></div>'),
  'leitstelle': dict(bg='radial-gradient(130% 130% at 30% 30%,#1b1d4a,#090a1c 70%)', em=LST, short='Leitstelle',
                     word='<div class="w1">midnox</div><div style="font-weight:500;color:#60a5fa">Leitstelle</div>'),
  'arcade': dict(bg='#0b0620', em='', short='', word=ARC_WORD, synth=True),
  'fahrschule': dict(bg='radial-gradient(130% 130% at 20% 40%,#1e2a52,#05060d 70%)', em=WHEEL, short='Führerschein',
                     word='<div class="w1">midnox</div><div class="w2" style="background:linear-gradient(90deg,#38bdf8,#818cf8);-webkit-background-clip:text;color:transparent">Führerschein</div>'),
  'netz': dict(bg='radial-gradient(130% 130% at 70% 20%,#1d1846,#08071a 70%)', em=NETZ, short='Netz',
               word='<div class="w1">midnox <span style="background:linear-gradient(90deg,#a78bfa,#22d3ee);-webkit-background-clip:text;color:transparent">Netz</span></div>'),
}

def page(app, kind):
    t = THEME[app]
    base = f"""<html><head><style>html,body{{margin:0;width:100vw;height:100vh;overflow:hidden;background:{t['bg']};font-family:{SANS};color:#fff}}
      .w1{{font-weight:900;letter-spacing:-.02em}} .w2{{font-weight:900}} svg{{display:block;width:100%;height:100%}}</style></head><body>"""
    if t.get('zoo'):
        an = ''.join('<span>' + e + '</span>' for e in t.get('an', ['🦒', '🐘', '🦁', '🐧', '🐼']))
        if kind == 'banner':
            lay = (f'<div style="position:absolute;left:0;right:0;top:16vh;text-align:center;font-size:17vh">{t["word"]}</div>'
                   f'<div style="position:absolute;left:0;right:0;bottom:12vh;display:flex;justify-content:center;gap:4vw;font-size:18vh">{an}</div>')
        elif kind == 'icon':
            lay = '<div style="position:absolute;inset:0;display:grid;place-items:center;font-size:66vh;padding-bottom:6vh">' + t.get('ico', '🦁') + '</div><div style="position:absolute;left:0;right:0;bottom:6vh;text-align:center;font-size:14vh;font-weight:900;color:#fff">' + t['short'] + '</div>'
        else:
            lay = '<div style="position:absolute;left:0;right:0;bottom:6vh;display:flex;justify-content:space-around;font-size:20vh;opacity:.18">' + an + '</div>'
        return base + lay + '</body></html>'
    if t.get('synth'):
        if kind == 'bg':
            return base + SYNTH + '<div style="position:absolute;inset:0;background:#0b062088"></div></body></html>'
        size = '14vh' if kind == 'banner' else '0'
        lay = SYNTH + (f'<div style="position:absolute;left:0;right:0;top:9vh;text-align:center;font-size:{size}">{t["word"]}</div>' if kind == 'banner' else
               '<div style="position:absolute;left:0;right:0;top:12vh;text-align:center;font:italic 900 62vh/1 system-ui;background:linear-gradient(#22d3ee,#e879f9);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 0 3vh #e879f9)">A</div>')
        return base + lay + '</body></html>'
    if kind == 'banner':
        if app == 'netz':
            lay = (f'<div style="position:absolute;left:0;right:0;bottom:0;height:56.25vw">{NETZ_WIDE}</div>'
                   f'<div style="position:absolute;left:0;right:0;top:12vh;text-align:center;font-size:20vh">{t["word"]}</div>')
        else:
            lay = (f'<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:5vw">'
                   f'<div style="width:52vh;height:52vh">{t["em"]}</div><div style="font-size:14vh;line-height:1.05">{t["word"]}</div></div>')
    elif kind == 'icon':
        lay = (f'<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:3vh">'
               f'<div style="width:60vh;height:60vh">{t["em"]}</div><div style="font-size:12vh;font-weight:900">{t["short"]}</div></div>')
    else:
        lay = f'<div style="position:absolute;right:-6vw;top:8vh;width:90vh;height:90vh;opacity:.2;filter:blur(1px)">{t["em"]}</div>'
    return base + lay + '</body></html>'

def main():
    with sync_playwright() as pw:
        b = pw.chromium.launch()
        def shot(app, kind, w, h, name):
            pg = b.new_page(viewport={'width': w, 'height': h}); pg.set_content(page(app, kind)); pg.wait_for_timeout(200)
            (HERE / app).mkdir(exist_ok=True); pg.screenshot(path=str(HERE / app / name)); pg.close(); print(app, name)
        import sys
        for app in (sys.argv[1:] or THEME):
            shot(app, 'icon', 512, 512, 'icon-512.png'); shot(app, 'icon', 114, 114, 'icon-114.png')
            shot(app, 'banner', 1280, 720, 'firetv-icon-1280x720.png'); shot(app, 'bg', 1920, 1080, 'background-1920x1080.png')
        b.close()

if __name__ == '__main__':
    main()
