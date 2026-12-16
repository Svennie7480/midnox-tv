"""Rollen-Medaillons (600x600, transparent) für midnox Werwolf.
Aufruf: python3 tools/art_roles.py → assets/img/role_<id>.png
"""
import os, sys
sys.path.insert(0, os.path.dirname(__file__))
from render import run

OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "img")

DEFS = """<defs>
<radialGradient id="bgW" cx=".5" cy=".38"><stop offset="0" stop-color="#5a1c22"/><stop offset=".65" stop-color="#2a0d14"/><stop offset="1" stop-color="#14070b"/></radialGradient>
<radialGradient id="bgV" cx=".5" cy=".38"><stop offset="0" stop-color="#22406a"/><stop offset=".65" stop-color="#121f38"/><stop offset="1" stop-color="#090f1c"/></radialGradient>
<radialGradient id="bgS" cx=".5" cy=".38"><stop offset="0" stop-color="#4a2a78"/><stop offset=".65" stop-color="#22143c"/><stop offset="1" stop-color="#0f0920"/></radialGradient>
<linearGradient id="gold" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#fff0b8"/><stop offset=".35" stop-color="#e0b65a"/><stop offset=".65" stop-color="#9c7124"/><stop offset="1" stop-color="#f3d48a"/></linearGradient>
<radialGradient id="moonG"><stop offset="0" stop-color="#fffbe9"/><stop offset=".75" stop-color="#efe2b8"/><stop offset="1" stop-color="#cdbb86"/></radialGradient>
<radialGradient id="halo"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<radialGradient id="eyeG"><stop offset="0" stop-color="#fff3a0"/><stop offset=".4" stop-color="#ffb020"/><stop offset="1" stop-color="#ff5a00" stop-opacity="0"/></radialGradient>
<radialGradient id="ballG" cx=".38" cy=".32"><stop offset="0" stop-color="#e9dcff"/><stop offset=".35" stop-color="#9c7ae8"/><stop offset=".8" stop-color="#4a2a9c"/><stop offset="1" stop-color="#2a1660"/></radialGradient>
<radialGradient id="purpleGlow"><stop offset="0" stop-color="#b48cff" stop-opacity=".8"/><stop offset="1" stop-color="#7a4dff" stop-opacity="0"/></radialGradient>
<linearGradient id="potionGreen" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b8ffb0"/><stop offset="1" stop-color="#1f9e4a"/></linearGradient>
<linearGradient id="potionPurple" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2a8ff"/><stop offset="1" stop-color="#6b1f9e"/></linearGradient>
<linearGradient id="glass" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity=".45"/><stop offset=".3" stop-color="#fff" stop-opacity=".08"/><stop offset="1" stop-color="#fff" stop-opacity=".2"/></linearGradient>
<linearGradient id="heartG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff8fa8"/><stop offset="1" stop-color="#c41848"/></linearGradient>
<linearGradient id="shieldG" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5c86c9"/><stop offset="1" stop-color="#1f3a6e"/></linearGradient>
<linearGradient id="wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#5c3a20"/><stop offset=".5" stop-color="#a06a3a"/><stop offset="1" stop-color="#5c3a20"/></linearGradient>
<linearGradient id="fur" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#6a7488"/><stop offset=".55" stop-color="#323848"/><stop offset="1" stop-color="#171a24"/></linearGradient>
<linearGradient id="houseWall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#d9c49a"/><stop offset="1" stop-color="#f3e4c0"/></linearGradient>
<radialGradient id="warm"><stop offset="0" stop-color="#ffcf70" stop-opacity=".9"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient>
<radialGradient id="bgWW" cx=".5" cy=".38"><stop offset="0" stop-color="#3a3f5a"/><stop offset=".65" stop-color="#1a1c2c"/><stop offset="1" stop-color="#0b0c14"/></radialGradient>
<radialGradient id="bgD" cx=".5" cy=".38"><stop offset="0" stop-color="#2f6a3a"/><stop offset=".65" stop-color="#173420"/><stop offset="1" stop-color="#0a160e"/></radialGradient>
<linearGradient id="furW" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffffff"/><stop offset=".55" stop-color="#cfd6e4"/><stop offset="1" stop-color="#7c8599"/></linearGradient>
<radialGradient id="moonR"><stop offset="0" stop-color="#ffd0c0"/><stop offset=".7" stop-color="#d84a3a"/><stop offset="1" stop-color="#8a1e18"/></radialGradient>
<linearGradient id="blade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#8b939e"/><stop offset=".5" stop-color="#e4e8ee"/><stop offset="1" stop-color="#7a828c"/></linearGradient>
<linearGradient id="helm" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#4b525e"/><stop offset=".45" stop-color="#a9b2c0"/><stop offset="1" stop-color="#3a404a"/></linearGradient>
<radialGradient id="yarn" cx=".4" cy=".35"><stop offset="0" stop-color="#ff9a9a"/><stop offset=".7" stop-color="#c8323c"/><stop offset="1" stop-color="#7a1a22"/></radialGradient>
<linearGradient id="capA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ff5a6a"/><stop offset="1" stop-color="#a01c2c"/></linearGradient>
<linearGradient id="capB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffd84a"/><stop offset="1" stop-color="#c08a10"/></linearGradient>
<clipPath id="clip"><circle cx="300" cy="300" r="244"/></clipPath>
<filter id="soft" x="-30%" y="-30%" width="160%" height="160%"><feGaussianBlur stdDeviation="6"/></filter>
<filter id="shadow" x="-20%" y="-20%" width="140%" height="140%"><feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#000" flood-opacity=".55"/></filter>
</defs>"""


def medal(bg, inner, stars=True):
    s = ['<svg xmlns="http://www.w3.org/2000/svg" width="600" height="600" viewBox="0 0 600 600">', DEFS, '<g filter="url(#shadow)">']
    s.append('<circle cx="300" cy="300" r="272" fill="url(#gold)"/>')
    s.append('<circle cx="300" cy="300" r="259" fill="#1a1206"/>')
    s.append('<circle cx="300" cy="300" r="253" fill="url(#gold)"/>')
    s.append('<circle cx="300" cy="300" r="244" fill="url(#%s)"/>' % bg)
    # Zierpunkte auf dem Ring
    import math
    for i in range(36):
        a = i * math.pi / 18
        s.append('<circle cx="%.1f" cy="%.1f" r="3.2" fill="#fff4c8" opacity=".75"/>' % (300 + 265 * math.cos(a), 300 + 265 * math.sin(a)))
    s.append('</g><g clip-path="url(#clip)">')
    if stars:
        import random
        rng = random.Random(len(inner))
        for _ in range(40):
            x, y = rng.uniform(70, 530), rng.uniform(70, 330)
            s.append('<circle cx="%.0f" cy="%.0f" r="%.1f" fill="#fff" opacity="%.2f"/>' % (x, y, rng.choice([1, 1.4, 2]), rng.uniform(.25, .8)))
    s.append(inner)
    # Innerer Lichtschein oben
    s.append('<ellipse cx="300" cy="140" rx="200" ry="80" fill="url(#halo)" opacity=".18"/>')
    s.append('</g><circle cx="300" cy="300" r="244" fill="none" stroke="#000" stroke-opacity=".5" stroke-width="6"/></svg>')
    return "".join(s)


WOLF = """
<circle cx="372" cy="190" r="92" fill="url(#halo)" opacity=".6"/>
<circle cx="372" cy="190" r="70" fill="url(#moonG)"/>
<circle cx="350" cy="175" r="10" fill="#cdbb86" opacity=".6"/><circle cx="392" cy="210" r="7" fill="#cdbb86" opacity=".6"/>
<path d="M120,560 L150,470 C160,430 175,400 200,380 L215,330 C218,300 230,270 250,250 L262,200 L282,240 L300,232 L318,180 L330,228 C352,236 372,250 384,262 L440,250 C452,252 458,262 450,272 L398,300 C404,318 402,336 392,350 L380,346 C370,360 352,370 336,372 C334,402 342,440 360,480 L380,560 Z" fill="url(#fur)"/>
<path d="M250,250 L262,200 L282,240 Z M300,232 L318,180 L330,228 Z" fill="#8a94a8" opacity=".5"/>
<path d="M384,262 L440,250 C452,252 458,262 450,272 L398,300 Z" fill="#1a1d28"/>
<circle cx="446" cy="261" r="7" fill="#0b0c12"/>
<path d="M392,350 L380,346 C370,360 352,370 336,372 C346,360 362,352 372,334 Z" fill="#0d0f16"/>
<path d="M396,300 L408,312 L392,318 Z M378,322 L388,336 L374,338 Z" fill="#f4f1e6"/>
<circle cx="338" cy="262" r="26" fill="url(#eyeG)" filter="url(#soft)"/>
<path d="M322,262 Q338,248 356,260 Q340,272 322,262 Z" fill="#ffd34a"/>
<ellipse cx="340" cy="261" rx="4" ry="8" fill="#1a0800"/>
<path d="M200,380 C230,368 260,372 290,390 C262,392 236,400 212,420 Z M180,440 C215,430 245,438 270,458 C240,458 212,466 190,486 Z" fill="#454c60" opacity=".7"/>
<path d="M60,560 C120,520 200,520 300,540 C400,520 480,520 540,560 Z" fill="#0d0507"/>
"""

VILLAGER = """
<circle cx="300" cy="330" r="190" fill="url(#warm)" opacity=".35"/>
<path d="M100,470 C200,440 400,440 500,470 L520,560 L80,560 Z" fill="#1a2a1a"/>
<rect x="180" y="300" width="240" height="170" fill="url(#houseWall)"/>
<rect x="180" y="300" width="12" height="170" fill="#5a3a24"/><rect x="294" y="300" width="12" height="170" fill="#5a3a24"/><rect x="408" y="300" width="12" height="170" fill="#5a3a24"/>
<rect x="180" y="380" width="240" height="10" fill="#5a3a24"/>
<path d="M180,380 L300,300 M420,380 L300,300" stroke="#5a3a24" stroke-width="9"/>
<path d="M150,305 L300,185 L450,305 Z" fill="#a8442f"/><path d="M300,185 L450,305 L360,305 Z" fill="#7d2f1f"/>
<path d="M170,290 L430,290 M200,262 L400,262 M230,236 L370,236" stroke="#5c1e12" stroke-width="4" opacity=".5"/>
<rect x="370" y="200" width="28" height="70" fill="#7a4a34"/>
<ellipse cx="392" cy="170" rx="20" ry="12" fill="#cfd6e6" opacity=".55"/><ellipse cx="410" cy="140" rx="26" ry="15" fill="#cfd6e6" opacity=".4"/><ellipse cx="434" cy="105" rx="30" ry="17" fill="#cfd6e6" opacity=".28"/>
<circle cx="238" cy="342" r="60" fill="url(#warm)"/><rect x="214" y="318" width="48" height="48" rx="4" fill="#ffc35c"/><path d="M238,318 V366 M214,342 H262" stroke="#5a3a24" stroke-width="6"/>
<circle cx="362" cy="342" r="60" fill="url(#warm)"/><rect x="338" y="318" width="48" height="48" rx="4" fill="#ffc35c"/><path d="M362,318 V366 M338,342 H386" stroke="#5a3a24" stroke-width="6"/>
<path d="M276,470 V418 a24,24 0 0 1 48,0 V470 Z" fill="#5a3a24"/><circle cx="314" cy="446" r="4" fill="#e0b65a"/>
<path d="M120,560 L140,380 M140,380 L130,340 M140,380 L140,336 M140,380 L150,340" stroke="#8a6a44" stroke-width="7" stroke-linecap="round"/>
<path d="M470,560 L470,470" stroke="#3b2a1a" stroke-width="8"/><circle cx="470" cy="455" r="34" fill="url(#warm)"/><rect x="456" y="440" width="28" height="32" rx="5" fill="#ffd27a" stroke="#3b2a1a" stroke-width="4"/>
"""

SEER = """
<circle cx="300" cy="290" r="200" fill="url(#purpleGlow)" opacity=".75"/>
<path d="M200,470 C210,420 250,400 300,400 C350,400 390,420 400,470 Z" fill="url(#gold)"/>
<path d="M180,470 H420 L400,510 H200 Z" fill="#8a6420"/>
<circle cx="300" cy="290" r="130" fill="url(#ballG)"/>
<ellipse cx="300" cy="300" rx="78" ry="44" fill="#f4ecff"/>
<circle cx="300" cy="300" r="34" fill="#6a3ac8"/><circle cx="300" cy="300" r="34" fill="url(#purpleGlow)"/>
<circle cx="300" cy="300" r="16" fill="#120626"/><circle cx="290" cy="290" r="7" fill="#fff"/>
<path d="M222,300 Q300,240 378,300 Q300,360 222,300 Z" fill="none" stroke="#3a1a7a" stroke-width="5"/>
<ellipse cx="252" cy="228" rx="40" ry="26" fill="#fff" opacity=".35" transform="rotate(-30 252 228)"/>
<g fill="#f6e6ff"><path d="M150,170 l8,22 22,8 -22,8 -8,22 -8,-22 -22,-8 22,-8 Z"/><path d="M445,150 l6,16 16,6 -16,6 -6,16 -6,-16 -16,-6 16,-6 Z"/><path d="M470,380 l5,13 13,5 -13,5 -5,13 -5,-13 -13,-5 13,-5 Z"/><path d="M128,360 l5,12 12,5 -12,5 -5,12 -5,-12 -12,-5 12,-5 Z"/></g>
"""

WITCH = """
<circle cx="220" cy="330" r="150" fill="#2ad06a" opacity=".18" filter="url(#soft)"/>
<circle cx="385" cy="330" r="150" fill="#b04dff" opacity=".18" filter="url(#soft)"/>
<path d="M90,520 C200,490 400,490 510,520 L520,560 L80,560 Z" fill="#20142a"/>
<g transform="translate(220 0)">
<rect x="-26" y="170" width="52" height="60" rx="8" fill="#c9d6e6" opacity=".5"/><rect x="-32" y="150" width="64" height="26" rx="6" fill="url(#wood)"/>
<path d="M-26,228 C-100,260 -110,470 0,490 C110,470 100,260 26,228 Z" fill="url(#potionGreen)"/>
<path d="M-26,228 C-100,260 -110,470 0,490 C110,470 100,260 26,228 Z" fill="url(#glass)"/>
<path d="M-88,340 C-40,320 40,360 88,330 C96,420 70,486 0,490 C-70,486 -96,420 -88,340 Z" fill="#0f7a34" opacity=".45"/>
<path d="M-12,330 h24 v-24 h20 v24 h24 v20 h-24 v24 h-20 v-24 h-24 Z" fill="#eaffea" opacity=".9"/>
<circle cx="-40" cy="300" r="9" fill="#fff" opacity=".6"/><circle cx="30" cy="270" r="6" fill="#fff" opacity=".5"/>
</g>
<g transform="translate(390 30)">
<rect x="-22" y="168" width="44" height="54" rx="8" fill="#c9d6e6" opacity=".5"/><rect x="-28" y="150" width="56" height="24" rx="6" fill="url(#wood)"/>
<path d="M-22,220 L-80,420 C-84,446 -64,462 -40,462 H40 C64,462 84,446 80,420 L22,220 Z" fill="url(#potionPurple)"/>
<path d="M-22,220 L-80,420 C-84,446 -64,462 -40,462 H40 C64,462 84,446 80,420 L22,220 Z" fill="url(#glass)"/>
<path d="M-62,360 C-20,345 30,372 62,352 L80,420 C84,446 64,462 40,462 H-40 C-64,462 -84,446 -80,420 Z" fill="#3e0a66" opacity=".5"/>
<circle cx="0" cy="378" r="26" fill="#f4e8ff"/><rect x="-14" y="394" width="28" height="18" rx="4" fill="#f4e8ff"/>
<circle cx="-9" cy="376" r="7" fill="#3e0a66"/><circle cx="9" cy="376" r="7" fill="#3e0a66"/><path d="M-4,394 v10 M4,394 v10" stroke="#3e0a66" stroke-width="3"/>
</g>
<g fill="#d8ffd8" opacity=".7"><circle cx="205" cy="140" r="9"/><circle cx="230" cy="110" r="6"/><circle cx="212" cy="88" r="4"/></g>
<g fill="#eed0ff" opacity=".7"><circle cx="400" cy="150" r="8"/><circle cx="380" cy="122" r="5"/><circle cx="396" cy="100" r="3.5"/></g>
"""

HUNTER = """
<circle cx="300" cy="300" r="190" fill="#e8a84a" opacity=".14" filter="url(#soft)"/>
<path d="M210,110 C380,170 380,430 210,490" stroke="url(#wood)" stroke-width="24" fill="none" stroke-linecap="round"/>
<path d="M210,110 C370,170 370,430 210,490" stroke="#3a2412" stroke-width="5" fill="none" opacity=".5"/>
<path d="M210,110 L210,490" stroke="#efe6d2" stroke-width="4"/>
<rect x="196" y="282" width="28" height="36" rx="6" fill="#7a4a24"/>
<path d="M150,300 L470,300" stroke="#e0b65a" stroke-width="9" stroke-linecap="round"/><path d="M150,297 L470,297" stroke="#fff0b8" stroke-width="3" opacity=".7"/>
<path d="M500,300 L458,278 L466,300 L458,322 Z" fill="#d9dee6"/>
<path d="M150,300 L118,280 L132,300 L118,320 Z M172,300 L140,280 L154,300 L140,320 Z" fill="#c9462e"/>
<circle cx="420" cy="170" r="44" fill="none" stroke="#f3d48a" stroke-width="7" opacity=".85"/>
<path d="M420,114 v24 M420,202 v24 M364,170 h24 M452,170 h24" stroke="#f3d48a" stroke-width="7" stroke-linecap="round" opacity=".85"/>
<circle cx="420" cy="170" r="6" fill="#f3d48a"/>
"""

CUPID = """
<circle cx="300" cy="300" r="200" fill="#ff5a8a" opacity=".2" filter="url(#soft)"/>
<path d="M300,470 C140,370 120,260 175,215 C225,175 285,200 300,250 C315,200 375,175 425,215 C480,260 460,370 300,470 Z" fill="url(#heartG)"/>
<path d="M205,235 C230,215 262,222 275,248" stroke="#fff" stroke-width="12" stroke-linecap="round" fill="none" opacity=".55"/>
<g transform="rotate(-25 300 320)">
<rect x="90" y="314" width="420" height="10" rx="5" fill="url(#gold)"/>
<path d="M510,319 L470,296 L478,319 L470,342 Z" fill="#e0b65a"/>
<path d="M90,319 L60,300 L72,319 L60,338 Z M110,319 L80,300 L92,319 L80,338 Z" fill="#fbe3ee"/>
</g>
<g fill="#fff6fa" opacity=".9">
<path d="M150,240 C110,210 80,220 60,250 C95,248 115,258 140,270 Z"/>
<path d="M150,262 C110,250 85,262 72,290 C105,280 125,284 146,290 Z"/>
<path d="M450,240 C490,210 520,220 540,250 C505,248 485,258 460,270 Z"/>
<path d="M450,262 C490,250 515,262 528,290 C495,280 475,284 454,290 Z"/>
</g>
<g fill="#ffd0de"><circle cx="190" cy="150" r="7"/><circle cx="430" cy="140" r="5"/><circle cx="470" cy="420" r="6"/><circle cx="140" cy="430" r="5"/></g>
"""

GUARD = """
<circle cx="300" cy="300" r="200" fill="#7ab0ff" opacity=".22" filter="url(#soft)"/>
<path d="M300,120 L460,180 C460,330 410,430 300,490 C190,430 140,330 140,180 Z" fill="url(#gold)"/>
<path d="M300,140 L442,193 C440,326 396,416 300,470 C204,416 160,326 158,193 Z" fill="url(#shieldG)"/>
<path d="M300,140 L300,470 C204,416 160,326 158,193 Z" fill="#000" opacity=".18"/>
<circle cx="300" cy="300" r="90" fill="url(#warm)" opacity=".9"/>
<path d="M300,232 C330,270 340,300 300,368 C260,300 270,270 300,232 Z" fill="#ffd27a"/>
<path d="M300,262 C315,284 318,300 300,340 C282,300 285,284 300,262 Z" fill="#fff3c4"/>
<path d="M300,180 v-28 M368,206 l18,-20 M232,206 l-18,-20" stroke="#f3d48a" stroke-width="8" stroke-linecap="round"/>
"""


WHITEWOLF = WOLF.replace('url(#moonG)', 'url(#moonR)').replace('url(#fur)', 'url(#furW)').replace('#8a94a8', '#ffffff').replace('#1a1d28', '#b8c0d0').replace('#454c60', '#e8edf5').replace('#cdbb86', '#8a1e18').replace('#0d0507', '#08090f')

JESTER = """
<circle cx="300" cy="320" r="190" fill="#ffd84a" opacity=".12" filter="url(#soft)"/>
<path d="M190,360 C170,290 120,230 80,210 C130,200 190,230 225,290 Z" fill="url(#capA)"/>
<path d="M240,330 C250,250 270,170 300,120 C330,170 350,250 360,330 Z" fill="url(#capB)"/>
<path d="M410,360 C430,290 480,230 520,210 C470,200 410,230 375,290 Z" fill="url(#capA)"/>
<path d="M190,330 C230,300 370,300 410,330 L410,380 C370,360 230,360 190,380 Z" fill="#3a2a5a"/>
<g fill="#f3d48a" stroke="#9c7124" stroke-width="3">
<circle cx="80" cy="210" r="20"/><circle cx="300" cy="118" r="20"/><circle cx="520" cy="210" r="20"/>
<circle cx="210" cy="360" r="12"/><circle cx="255" cy="352" r="12"/><circle cx="300" cy="350" r="12"/><circle cx="345" cy="352" r="12"/><circle cx="390" cy="360" r="12"/></g>
<g fill="#7a4a10"><path d="M72,214 h16 M292,122 h16 M512,214 h16" stroke="#7a4a10" stroke-width="3"/></g>
<ellipse cx="300" cy="445" rx="110" ry="80" fill="#f2d2b0"/>
<circle cx="258" cy="430" r="14" fill="#fff"/><circle cx="342" cy="430" r="14" fill="#fff"/><circle cx="262" cy="434" r="7" fill="#1a1a1a"/><circle cx="338" cy="426" r="7" fill="#1a1a1a"/>
<path d="M250,475 Q300,520 350,475" stroke="#7a2a2a" stroke-width="8" fill="none" stroke-linecap="round"/>
<circle cx="236" cy="468" r="14" fill="#ff8a8a" opacity=".5"/><circle cx="364" cy="468" r="14" fill="#ff8a8a" opacity=".5"/>
"""

KNIGHT = """
<circle cx="300" cy="300" r="190" fill="#c87a3a" opacity=".14" filter="url(#soft)"/>
<path d="M190,250 C190,160 410,160 410,250 L410,420 C410,450 380,470 300,470 C220,470 190,450 190,420 Z" fill="url(#helm)"/>
<path d="M300,175 L300,470" stroke="#2a2e36" stroke-width="8" opacity=".5"/>
<rect x="215" y="290" width="170" height="20" rx="8" fill="#14161c"/>
<g fill="#14161c"><rect x="240" y="340" width="10" height="60" rx="5"/><rect x="270" y="340" width="10" height="70" rx="5"/><rect x="320" y="340" width="10" height="70" rx="5"/><rect x="350" y="340" width="10" height="60" rx="5"/></g>
<path d="M300,175 C280,120 330,90 360,110 C330,115 315,140 312,178 Z" fill="#c8323c"/>
<g transform="rotate(-38 300 300)">
<path d="M288,70 L312,70 L316,400 L300,440 L284,400 Z" fill="url(#blade)" stroke="#4a4f58" stroke-width="3"/>
<path d="M300,80 L300,420" stroke="#ffffff" stroke-width="3" opacity=".5"/>
<g fill="#8a4a1e" opacity=".85"><ellipse cx="294" cy="150" rx="9" ry="14"/><ellipse cx="306" cy="230" rx="11" ry="8"/><ellipse cx="292" cy="300" rx="8" ry="16"/><ellipse cx="305" cy="360" rx="7" ry="10"/><circle cx="296" cy="390" r="6"/></g>
<rect x="232" y="440" width="136" height="20" rx="8" fill="url(#gold)"/>
<rect x="290" y="458" width="20" height="70" rx="6" fill="#4a2a12"/>
<circle cx="300" cy="538" r="16" fill="url(#gold)"/>
</g>
"""

GRANNY = """
<circle cx="300" cy="330" r="190" fill="url(#warm)" opacity=".3"/>
<path d="M90,520 C200,490 400,490 510,520 L520,560 L80,560 Z" fill="#2a1a24"/>
<circle cx="290" cy="380" r="110" fill="url(#yarn)"/>
<g fill="none" stroke="#7a1a22" stroke-width="5" opacity=".7">
<path d="M190,350 C240,300 330,300 390,360"/><path d="M185,395 C240,340 340,340 398,400"/><path d="M200,440 C250,390 340,390 385,445"/><path d="M240,285 C220,340 230,420 270,485"/><path d="M320,275 C350,340 350,420 320,488"/></g>
<path d="M392,420 C440,450 470,500 430,530 C400,550 380,520 420,500" stroke="#c8323c" stroke-width="6" fill="none"/>
<path d="M150,250 L420,470" stroke="#d9b070" stroke-width="10" stroke-linecap="round"/><circle cx="150" cy="250" r="12" fill="#f3d48a"/>
<path d="M440,250 L200,480" stroke="#d9b070" stroke-width="10" stroke-linecap="round"/><circle cx="440" cy="250" r="12" fill="#f3d48a"/>
<g fill="none" stroke="url(#gold)" stroke-width="10"><circle cx="235" cy="170" r="48"/><circle cx="365" cy="170" r="48"/><path d="M283,165 Q300,150 317,165"/><path d="M187,160 L140,140"/><path d="M413,160 L460,140"/></g>
<g fill="#fff" opacity=".35"><ellipse cx="220" cy="155" rx="18" ry="10" transform="rotate(-25 220 155)"/><ellipse cx="350" cy="155" rx="18" ry="10" transform="rotate(-25 350 155)"/></g>
"""

SMITH = """
<circle cx="300" cy="330" r="200" fill="#ff8a2a" opacity=".22" filter="url(#soft)"/>
<path d="M90,520 C200,495 400,495 510,520 L520,560 L80,560 Z" fill="#1a0e08"/>
<path d="M150,380 H450 C450,410 420,425 390,428 L370,470 H230 L210,428 C180,425 150,410 150,380 Z" fill="url(#helm)"/>
<path d="M150,380 H450 L445,395 H155 Z" fill="#e4e8ee" opacity=".5"/>
<path d="M230,470 H370 L390,520 H210 Z" fill="#2a2e36"/>
<path d="M110,380 C120,360 140,352 160,352 L160,380 Z" fill="url(#helm)"/>
<g transform="rotate(-28 330 250)">
<rect x="318" y="150" width="24" height="230" rx="8" fill="url(#wood)"/>
<rect x="270" y="110" width="120" height="62" rx="10" fill="url(#helm)" stroke="#2a2e36" stroke-width="4"/>
<rect x="270" y="110" width="22" height="62" rx="6" fill="#e4e8ee" opacity=".6"/>
</g>
<g fill="#ffd27a"><circle cx="230" cy="330" r="6"/><circle cx="205" cy="300" r="4"/><circle cx="262" cy="290" r="5"/><circle cx="180" cy="335" r="3.5"/><circle cx="245" cy="255" r="3"/></g>
<g stroke="#ffb040" stroke-width="5" stroke-linecap="round"><path d="M235,350 L200,315"/><path d="M250,345 L250,300"/><path d="M220,360 L175,350"/></g>
<circle cx="240" cy="360" r="40" fill="url(#warm)"/>
"""

LONER = """
<circle cx="320" cy="250" r="185" fill="url(#halo)" opacity=".55"/>
<circle cx="320" cy="250" r="135" fill="url(#moonG)"/>
<circle cx="275" cy="215" r="22" fill="#cdbb86" opacity=".45"/><circle cx="365" cy="300" r="15" fill="#cdbb86" opacity=".4"/><circle cx="350" cy="200" r="9" fill="#cdbb86" opacity=".4"/>
<path d="M40,560 L40,440 L130,410 L175,334 C230,326 330,326 385,336 L430,392 L560,430 L560,560 Z" fill="#07080d"/>
<g transform="translate(170 175) scale(1.45)" fill="#07080d">
<path d="M10,112 L30,30 C38,10 52,-4 66,-10 L74,-40 L84,-14 L94,-18 L100,-46 L108,-12 C120,-6 128,4 132,14 L166,8 C172,10 172,18 166,22 L134,40 C132,52 124,60 112,62 C110,80 114,98 126,112 Z"/>
<path d="M10,112 C-20,100 -40,80 -46,60 C-30,70 -12,74 6,70 Z"/>
</g>
<circle cx="321" cy="193" r="5" fill="#ffb020"/>
"""

ROLES = {"werwolf": ("bgW", WOLF), "dorf": ("bgV", VILLAGER), "seherin": ("bgS", SEER), "hexe": ("bgS", WITCH),
         "jaeger": ("bgV", HUNTER), "amor": ("bgS", CUPID), "waechter": ("bgV", GUARD),
         "einzelgaenger": ("bgWW", LONER), "narr": ("bgD", JESTER), "schmiedin": ("bgW", SMITH), "grossmutter": ("bgS", GRANNY)}

if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    only = sys.argv[1:] or list(ROLES)
    run([(medal(bg, art), os.path.join(OUT, "role_%s.png" % k), 600, 600, True) for k, (bg, art) in ROLES.items() if k in only])
    print("ok")
