#!/usr/bin/env python3
"""Rendert die Store-Grafiken der Partyspiele (Playwright + Chrome).
   python3 assets.py  ->  listing/<app>/{icon-512,icon-114,firetv-icon-1280x720,background-1920x1080}.png/.jpg
   und apps/party/res/drawable-xhdpi/{banner,icon}.png (der Party-Banner war versehentlich der Tools-Banner)."""
import pathlib, sys
from playwright.sync_api import sync_playwright

HERE = pathlib.Path(__file__).resolve().parent
APPS = HERE.parent.parent

SANS = "'Inter Display','Inter',system-ui,sans-serif"
SERIF = "'Gelasio','DejaVu Serif',Georgia,serif"

EMBLEM = {
 'quiz': '''<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="#7c3aed" stroke-width="9"/>
   <text x="50" y="68" text-anchor="middle" font-family="Inter Display" font-weight="900" font-size="52" fill="#fff">?</text></svg>''',
 'party': '''<svg viewBox="0 0 100 100"><circle cx="50" cy="50" r="40" fill="none" stroke="#7c3aed" stroke-width="9"/>
   <path d="M30 74 L44 34 L66 56 Z" fill="#fff"/><path d="M36.5 56 L52 71" stroke="#7c3aed" stroke-width="4"/><path d="M40.5 45 L58 62" stroke="#7c3aed" stroke-width="4"/>
   <circle cx="62" cy="30" r="4" fill="#22d3ee"/><circle cx="74" cy="44" r="3.5" fill="#facc15"/><circle cx="55" cy="22" r="3" fill="#ec4899"/>
   <path d="M66 36 q6 -8 14 -4" stroke="#22d3ee" stroke-width="3.5" fill="none" stroke-linecap="round"/></svg>''',
 'krimi': '''<svg viewBox="0 0 100 100"><circle cx="42" cy="42" r="26" fill="#1a0b0d" stroke="#d9ad55" stroke-width="8"/>
   <path d="M61 61 L84 84" stroke="#d9ad55" stroke-width="11" stroke-linecap="round"/>
   <path d="M42 28 C42 28 32 42 32 49 A10 10 0 0 0 52 49 C52 42 42 28 42 28 Z" fill="#c0262d"/></svg>''',
 'karten': '''<svg viewBox="0 0 100 100">
   <g transform="rotate(-12 38 55)"><rect x="14" y="22" width="44" height="62" rx="6" fill="#f4f4f8"/><text x="20" y="40" font-family="Gelasio" font-weight="700" font-size="16" fill="#111">K</text><text x="36" y="70" text-anchor="middle" font-size="26" fill="#111">♠</text></g>
   <g transform="rotate(10 62 50)"><rect x="40" y="16" width="44" height="62" rx="6" fill="#fff" stroke="#ddd" stroke-width=".6"/><text x="46" y="34" font-family="Gelasio" font-weight="700" font-size="16" fill="#d11d3a">A</text><text x="62" y="64" text-anchor="middle" font-size="26" fill="#d11d3a">♥</text></g></svg>''',
}
THEME = {  # Hintergrund, Wortmarke
 'quiz':   ('radial-gradient(120% 120% at 70% 20%,#1b1636,#0b0a14 60%)', f'<div class="w1">midnox</div><div class="w2" style="color:#22d3ee">QUIZ</div>', True),
 'party':  ('radial-gradient(120% 120% at 70% 20%,#1b1636,#0b0a14 60%)', f'<div class="w1">midnox</div><div class="w2" style="color:#22d3ee">PARTY</div>', True),
 'krimi':  ('repeating-linear-gradient(105deg,#ffffff07 0 1px,transparent 1px 22px),radial-gradient(120% 120% at 30% 30%,#3a1115,#120709 70%)',
            f'<div class="w1" style="font-family:{SERIF};letter-spacing:0">midnox</div><div class="w2" style="font-family:{SERIF};color:#c0262d;text-transform:none;letter-spacing:0;line-height:.95">Krimi-<br>Abend</div>', False),
 'karten': ('radial-gradient(120% 120% at 30% 10%,#2a2560,#0d0c1d 65%)',
            '<div class="w1" style="font-weight:600">midnox</div><div class="w2" style="background:linear-gradient(90deg,#a78bfa,#22d3ee);-webkit-background-clip:text;color:transparent;text-transform:none;letter-spacing:0">Kartentisch</div>', False),
}

def page(app, kind):
    bg, word, bar = THEME[app]
    em = EMBLEM[app]
    base = f"""<html><head><style>
      html,body{{margin:0;width:100vw;height:100vh;overflow:hidden;background:{bg};font-family:{SANS};color:#fff}}
      .w1{{font-weight:900;letter-spacing:-.02em}} .w2{{font-weight:900;text-transform:uppercase;letter-spacing:.02em}}
      .bar{{position:absolute;left:0;right:0;bottom:0;height:4.5vh;background:linear-gradient(90deg,#7c3aed,#22d3ee)}}
      svg{{display:block;width:100%;height:100%}}
    </style></head><body>"""
    if kind == 'banner':      # 16:9 – Fire-TV-Kachel / res-Banner. Inhalt im sicheren Bereich (69 % x 62 %)
        lay = (f'<div style="position:absolute;inset:0;display:flex;align-items:center;justify-content:center;gap:5vw">'
               + (f'<div style="width:50vh;height:50vh">{em}</div><div><div style="font-size:14vh;line-height:1.05">{word}</div></div>' if app in ('krimi','karten')
                  else f'<div><div style="font-size:16vh;line-height:1.05">{word}</div></div><div style="width:40vh;height:40vh">{em}</div>')
               + '</div>' + ('<div class="bar"></div>' if bar else ''))
    elif kind == 'icon':      # quadratisch – Emblem + kleine Wortmarke
        lay = (f'<div style="position:absolute;inset:0;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:2vh">'
               f'<div style="width:62vh;height:62vh">{em}</div>'
               f'<div style="font-size:12vh;font-weight:900;{"font-family:"+SERIF+";" if app=="krimi" else ""}">{ {"quiz":"Quiz","party":"Party","krimi":"Krimi","karten":"Karten"}[app]}</div></div>'
               + ('<div class="bar" style="height:3.5vh"></div>' if bar else ''))
    else:                     # Hintergrund 1920x1080 – ruhig, Emblem groß rechts, ohne Text
        lay = f'<div style="position:absolute;right:-6vw;top:8vh;width:90vh;height:90vh;opacity:.22;filter:blur(1px)">{em}</div>' + ('<div class="bar" style="height:1.2vh"></div>' if bar else '')
    return base + lay + '</body></html>'

def main():
    out = []
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        def shot(app, kind, w, h, path, jpeg=False):
            pg = b.new_page(viewport={'width': w, 'height': h}); pg.set_content(page(app, kind)); pg.wait_for_timeout(150)
            path.parent.mkdir(parents=True, exist_ok=True)
            pg.screenshot(path=str(path), type='jpeg' if jpeg else 'png', quality=92 if jpeg else None); pg.close(); out.append(path)
        for app in ['party', 'krimi', 'karten', 'quiz']:
            d = HERE / app
            shot(app, 'icon', 512, 512, d / 'icon-512.png')
            shot(app, 'icon', 114, 114, d / 'icon-114.png')
            shot(app, 'banner', 1280, 720, d / 'firetv-icon-1280x720.png')
            shot(app, 'bg', 1920, 1080, d / 'background-1920x1080.jpg', jpeg=True)
        # Party bekommt endlich einen eigenen Launcher-Banner/Icon (gilt für beide Ausgaben)
        shot('party', 'banner', 320, 180, APPS / 'party/res/drawable-xhdpi/banner.png')
        shot('party', 'icon', 192, 192, APPS / 'party/res/drawable-xhdpi/icon.png')
        b.close()
    print('\n'.join(str(p) for p in out))

if __name__ == '__main__':
    main()
