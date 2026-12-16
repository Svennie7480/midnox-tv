#!/usr/bin/env python3
"""Zeichnet die neun Epochen-Wunder für Tiny City (isometrisch, 2×2 Felder) als Atlas art/wonders.webp
und trägt sie in art/sprites.json ein. Gerendert wird SVG mit Chrome (Playwright), danach zugeschnitten.
Stil: weiche Gouache-Anmutung – Farbverläufe, Pinsel-Körnung, leicht unruhige Kanten, warmes Licht."""
import json, math, os, random, sys, tempfile
from PIL import Image

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
S = 840                      # Zeichenfläche (wird auf die Hälfte verkleinert)
CX, CY, A = 420, 650, 165    # Mitte der 2×2-Grundfläche und halbe Diamantbreite pro Einheit

def P(x, y, z=0):
    """Fußabdruck-Koordinaten (-1..1) und Höhe → Bildpunkt."""
    return (CX + (x - y) * A, CY + (x + y) * A / 2 - z)
def pts(*ps): return " ".join("%.1f,%.1f" % p for p in ps)
def poly(ps, fill, extra=""): return '<polygon points="%s" fill="%s" %s/>' % (pts(*ps), fill, extra)
def shade(hexc, f):
    h = hexc.lstrip('#'); r, g, b = int(h[0:2], 16), int(h[2:4], 16), int(h[4:6], 16)
    if f >= 1: r, g, b = [int(c + (255 - c) * (f - 1)) for c in (r, g, b)]
    else: r, g, b = [int(c * f) for c in (r, g, b)]
    return '#%02x%02x%02x' % (max(0, min(255, r)), max(0, min(255, g)), max(0, min(255, b)))

LINE = 'stroke="#3b2a1a" stroke-opacity=".55" stroke-width="2.2" stroke-linejoin="round"'

def box(x0, y0, z0, dx, dy, dz, col, top=None, line=True):
    """Quader: sichtbar sind Oberseite, linke (Y-) und rechte (X-) Seite."""
    x1, y1, z1 = x0 + dx, y0 + dy, z0 + dz
    L = LINE if line else ''
    out = poly([P(x0, y1, z0), P(x1, y1, z0), P(x1, y1, z1), P(x0, y1, z1)], shade(col, .78), L)        # links vorn
    out += poly([P(x1, y0, z0), P(x1, y1, z0), P(x1, y1, z1), P(x1, y0, z1)], shade(col, .95), L)       # rechts vorn
    out += poly([P(x0, y0, z1), P(x1, y0, z1), P(x1, y1, z1), P(x0, y1, z1)], top or shade(col, 1.12), L)
    return out

def gable(x0, y0, z0, dx, dy, h, col, along='x', over=.06):
    """Satteldach über einem Quader (First entlang x oder y)."""
    x1, y1 = x0 + dx, y0 + dy
    L = LINE
    if along == 'x':
        ym = (y0 + y1) / 2
        out = poly([P(x0 - over, y1 + over, z0), P(x1 + over, y1 + over, z0), P(x1 + over, ym, z0 + h), P(x0 - over, ym, z0 + h)], shade(col, .82), L)
        out += poly([P(x1, y0, z0), P(x1, y1, z0), P(x1, ym, z0 + h)], shade(col, 1.02), L)
        return out
    xm = (x0 + x1) / 2
    out = poly([P(x1 + over, y0 - over, z0), P(x1 + over, y1 + over, z0), P(xm, y1 + over, z0 + h), P(xm, y0 - over, z0 + h)], shade(col, 1.0), L)
    out += poly([P(x0, y1, z0), P(x1, y1, z0), P(xm, y1, z0 + h)], shade(col, .8), L)
    return out

def ellipse_pts(cx, cy, r, z, n=48, ry=None):
    ry = r if ry is None else ry
    return [P(cx + r * math.cos(t), cy + ry * math.sin(t), z) for t in [i / n * 2 * math.pi for i in range(n)]]

def cylinder(cx, cy, r, z0, h, col, n=40):
    """Stehender Zylinder mit Rundung (Seite als Verlauf)."""
    gid = 'cy%d' % random.randint(0, 10**9)
    left, right = P(cx - r * .7071, cy + r * .7071, 0), P(cx + r * .7071, cy - r * .7071, 0)
    wpx = right[0] - left[0]
    grad = '<linearGradient id="%s" x1="0" x2="1"><stop offset="0" stop-color="%s"/><stop offset=".55" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient>' % (gid, shade(col, .7), shade(col, 1.08), shade(col, .85))
    bot = ellipse_pts(cx, cy, r, z0, n); top = ellipse_pts(cx, cy, r, z0 + h, n)
    # Front-Hälfte des unteren Rings + Rückweg über den oberen Ring
    front = [p for p in bot if True]
    xs = [p[0] for p in bot]
    lx, rx = min(xs), max(xs)
    # Seitenfläche: Rechteck zwischen linkem und rechtem Rand, unten gerundet
    lower = sorted([p for p in bot if p[1] >= P(cx, cy, z0)[1] - 0.01], key=lambda p: p[0])
    side = [(lx, P(cx, cy, z0 + h)[1])] + lower + [(rx, P(cx, cy, z0 + h)[1])]
    out = '<defs>%s</defs>' % grad
    out += '<polygon points="%s" fill="url(#%s)" %s/>' % (pts(*side), gid, LINE)
    out += '<polygon points="%s" fill="%s" %s/>' % (pts(*top), shade(col, 1.15), LINE)
    return out

def cone(cx, cy, r, z0, h, col, n=40):
    base = ellipse_pts(cx, cy, r, z0, n)
    apex = P(cx, cy, z0 + h)
    xs = [p[0] for p in base]; lx, rx = min(xs), max(xs)
    lower = sorted([p for p in base if p[1] >= P(cx, cy, z0)[1] - .01], key=lambda p: p[0])
    gid = 'cn%d' % random.randint(0, 10**9)
    g = '<defs><linearGradient id="%s" x1="0" x2="1"><stop offset="0" stop-color="%s"/><stop offset=".6" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient></defs>' % (gid, shade(col, .68), shade(col, 1.08), shade(col, .82))
    return g + '<polygon points="%s" fill="url(#%s)" %s/>' % (pts(*([apex] + lower)), gid, LINE)

def ground(rng, base='#7d9a4e', dirt=None, r=1.08, stones=0, flowers=14):
    """Grasinsel wie bei den gemalten Großbauten: unregelmäßiger Rand, Erdkante, Büschel, Blumen."""
    blob = []
    for i in range(72):
        t = i / 72 * 2 * math.pi
        k = r * (1 + .05 * math.sin(3 * t + rng.random()) + .03 * math.sin(7 * t) + rng.uniform(-.015, .015))
        x, y = k * math.cos(t), k * math.sin(t)
        # Raute statt Kreis: in Fußabdruck-Koordinaten eher ein abgerundetes Quadrat
        m = max(abs(math.cos(t)), abs(math.sin(t)))
        blob.append((x / (m ** .55) * .8, y / (m ** .55) * .8))
    top = [P(x, y, 0) for x, y in blob]
    out = '<polygon points="%s" fill="#6b5034" transform="translate(0,14)"/>' % pts(*top)
    out += '<polygon points="%s" fill="%s"/>' % (pts(*top), base)
    out += '<polygon points="%s" fill="url(#grassg)" opacity=".75"/>' % pts(*top)
    if dirt:
        d = [P(x * .62, y * .62, 0) for x, y in blob]
        out += '<polygon points="%s" fill="%s" opacity=".9"/>' % (pts(*d), dirt)
    for i in range(46):
        t = rng.random() * 2 * math.pi; k = rng.uniform(.75, 1.0)
        x, y = math.cos(t) * k * .95, math.sin(t) * k * .95
        sx, sy = P(x, y, 0)
        if sy < CY - A * .3 and rng.random() < .6: continue
        c = rng.choice(['#4f6a2e', '#5e7d34', '#6f8f3c'])
        out += '<path d="M%.1f,%.1f l-4,-11 M%.1f,%.1f l1,-14 M%.1f,%.1f l5,-10" stroke="%s" stroke-width="2.4" stroke-linecap="round"/>' % (sx, sy, sx, sy, sx, sy, c)
    for i in range(flowers):
        t = rng.random() * 2 * math.pi; k = rng.uniform(.8, 1.0)
        sx, sy = P(math.cos(t) * k, math.sin(t) * k, 0)
        out += '<circle cx="%.1f" cy="%.1f" r="3.4" fill="%s"/>' % (sx, sy - 3, rng.choice(['#f3e6b0', '#e9a4b8', '#c9b3e8', '#f6d36b']))
    for i in range(stones):
        t = rng.random() * 2 * math.pi; k = rng.uniform(.85, 1.02)
        sx, sy = P(math.cos(t) * k, math.sin(t) * k, 0)
        out += '<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" fill="#9a958a" stroke="#4a4438" stroke-opacity=".4"/>' % (sx, sy - 2, rng.uniform(7, 12), rng.uniform(4, 6))
    return out

def rock(x, y, w, h, rng, col='#8f8a80', lean=0.0):
    """Stehender, roh behauener Stein (Menhir)."""
    bx, by = P(x, y, 0)
    pts_ = []
    n = 9
    for i in range(n + 1):
        t = i / n
        ww = w * (1 - .25 * t) * (1 + rng.uniform(-.06, .06))
        pts_.append((bx - ww / 2 + lean * t * h, by - h * t + rng.uniform(-2, 2)))
    right = []
    for i in range(n, -1, -1):
        t = i / n
        ww = w * (1 - .22 * t) * (1 + rng.uniform(-.06, .06))
        right.append((bx + ww / 2 + lean * t * h, by - h * t + rng.uniform(-2, 2)))
    gid = 'rk%d' % rng.randint(0, 10**9)
    g = '<defs><linearGradient id="%s" x1="0" x2="1"><stop offset="0" stop-color="%s"/><stop offset=".5" stop-color="%s"/><stop offset="1" stop-color="%s"/></linearGradient></defs>' % (gid, shade(col, .7), shade(col, 1.1), shade(col, .85))
    out = g + '<polygon points="%s" fill="url(#%s)" %s/>' % (pts(*(pts_ + right)), gid, LINE)
    for j in range(3):   # Moos und Flechten
        out += '<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" fill="%s" opacity=".55"/>' % (bx + rng.uniform(-w * .3, w * .3), by - rng.uniform(.1, .85) * h, rng.uniform(3, 7), rng.uniform(2, 4), rng.choice(['#6d8a3c', '#a9b26a', '#c9c08a']))
    return out

def flame(x, y, s=1.0):
    return ('<path d="M{x},{y} c-{a},-{b} {c},-{d} 0,-{e} c{c},{d2} {a},{b2} 0,{e}z" fill="#f29a2e"/>'
            '<path d="M{x},{y} c-{a2},-{b3} {c2},-{d3} 0,-{e2} c{c2},{d4} {a2},{b4} 0,{e2}z" fill="#ffd25a"/>').format(
        x=x, y=y, a=18 * s, b=20 * s, c=4 * s, d=40 * s, e=62 * s, d2=18 * s, b2=26 * s, a2=10 * s, b3=12 * s, c2=2 * s, d3=24 * s, e2=38 * s, d4=12 * s, b4=16 * s)

def tree(x, y, s, rng, col='#5f7f36'):
    bx, by = P(x, y, 0)
    out = '<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" fill="#6b4a2e" rx="3"/>' % (bx - 5 * s, by - 34 * s, 10 * s, 34 * s)
    for i in range(6):
        out += '<circle cx="%.1f" cy="%.1f" r="%.1f" fill="%s" %s/>' % (bx + rng.uniform(-20, 20) * s, by - (44 + rng.uniform(-12, 18)) * s, rng.uniform(15, 22) * s, shade(col, rng.uniform(.85, 1.15)), 'stroke="#2f3f1a" stroke-opacity=".35"')
    return out

DEFS = '''<defs>
<linearGradient id="grassg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9bb664"/><stop offset="1" stop-color="#5f7a36"/></linearGradient>
<filter id="paint" x="-5%" y="-5%" width="110%" height="110%">
 <feTurbulence type="fractalNoise" baseFrequency="0.03" numOctaves="3" seed="4" result="warp"/>
 <feDisplacementMap in="SourceGraphic" in2="warp" scale="5" xChannelSelector="R" yChannelSelector="G" result="d"/>
 <feTurbulence type="fractalNoise" baseFrequency="0.9" numOctaves="3" seed="9" result="grain"/>
 <feColorMatrix in="grain" type="matrix" values="0 0 0 0 0.30  0 0 0 0 0.24  0 0 0 0 0.16  0 0 0 0.9 -0.32" result="g2"/>
 <feComposite in="g2" in2="d" operator="in" result="g3"/>
 <feMerge><feMergeNode in="d"/><feMergeNode in="g3"/></feMerge>
</filter>
<radialGradient id="warm" cx=".5" cy=".4"><stop offset="0" stop-color="#fff2c8" stop-opacity=".45"/><stop offset="1" stop-color="#fff2c8" stop-opacity="0"/></radialGradient>
</defs>'''

# ------------------------------------------------------------------ die neun Wunder
def w_ahnenfeuer(r):
    o = ground(r, dirt='#9b7a52', stones=0)
    for i in range(12):   # Steinring
        t = i / 12 * 2 * math.pi
        o += rock(math.cos(t) * .52, math.sin(t) * .52, 30, 24 + r.uniform(0, 10), r, '#8d877a') if math.sin(t) < 0 else ''
    # Totempfähle hinten
    for (x, y, h) in [(-.75, -.35, 190), (.1, -.8, 220), (.75, -.2, 175)]:
        bx, by = P(x, y)
        o += '<rect x="%.1f" y="%.1f" width="26" height="%.1f" rx="6" fill="#7a5532" %s/>' % (bx - 13, by - h, h, LINE)
        for k in range(3):
            yy = by - h + 20 + k * (h / 3.4)
            o += '<rect x="%.1f" y="%.1f" width="30" height="8" fill="#b8452f" rx="3"/>' % (bx - 15, yy)
            o += '<circle cx="%.1f" cy="%.1f" r="3.5" fill="#f3e3b0"/><circle cx="%.1f" cy="%.1f" r="3.5" fill="#f3e3b0"/>' % (bx - 6, yy + 18, bx + 6, yy + 18)
        o += '<path d="M%.1f,%.1f q-26,-20 -34,-48 M%.1f,%.1f q26,-20 34,-48" stroke="#efe3c4" stroke-width="7" fill="none" stroke-linecap="round"/>' % (bx - 4, by - h + 4, bx + 4, by - h + 4)
    # großes Feuer
    fx, fy = P(0, 0)
    o += '<ellipse cx="%.1f" cy="%.1f" rx="70" ry="30" fill="#4a3624"/>' % (fx, fy)
    for k in range(7):
        a = k / 7 * math.pi
        o += '<rect x="%.1f" y="%.1f" width="90" height="14" rx="7" fill="#6e4a2a" transform="rotate(%.1f %.1f %.1f)" %s/>' % (fx - 45, fy - 14, -35 + k * 11, fx, fy - 7, LINE)
    o += '<circle cx="%.1f" cy="%.1f" r="95" fill="url(#warm)"/>' % (fx, fy - 70)
    o += flame(fx, fy - 6, 2.1) + flame(fx - 30, fy, 1.3) + flame(fx + 32, fy - 2, 1.4)
    for i in range(12):   # Steinring vorne
        t = i / 12 * 2 * math.pi
        if math.sin(t) >= 0: o += rock(math.cos(t) * .52, math.sin(t) * .52, 30, 22 + r.uniform(0, 10), r, '#8d877a')
    # Felle auf Gestell
    bx, by = P(-.65, .55)
    o += '<path d="M%.1f,%.1f l18,-70 l18,70 M%.1f,%.1f l0,0" stroke="#6b4a2e" stroke-width="6"/>' % (bx - 10, by, bx, by)
    o += '<path d="M%.1f,%.1f q18,-8 36,0 l-4,40 q-14,8 -28,0z" fill="#b08a5a" %s/>' % (bx - 8, by - 64, LINE)
    return o

def w_steinkreis(r):
    o = ground(r, stones=4)
    ring = []
    for i in range(14):
        t = i / 14 * 2 * math.pi + .1
        ring.append((math.sin(t), math.cos(t) * .62, math.sin(t) * .62, t))
    ring.sort(key=lambda q: q[1] + q[2])
    for s, x, y, t in ring:
        if (x + y) < 0:
            o += rock(x, y, 34, 112 + r.uniform(-6, 10), r, '#a09b8c')
    # Trilithen in der Mitte
    for (x, y) in [(-.12, -.18), (.18, .1)]:
        bx, by = P(x, y)
        o += rock(x - .09, y + .09, 34, 150, r, '#b0aa98') + rock(x + .09, y - .09, 34, 150, r, '#b0aa98')
        o += '<rect x="%.1f" y="%.1f" width="88" height="26" rx="5" fill="#a59f8d" %s/>' % (bx - 44, by - 172, LINE)
        o += '<rect x="%.1f" y="%.1f" width="88" height="7" rx="3" fill="#c7c1ae"/>' % (bx - 44, by - 172)
    for s, x, y, t in ring:
        if (x + y) >= 0:
            o += rock(x, y, 36, 108 + r.uniform(-6, 12), r, '#a09b8c')
    o += rock(.88, .62, 28, 70, r, '#9a9585', lean=.12)   # Fersenstein
    return o

def w_sternwarte(r):
    o = ground(r, dirt='#a8875e', stones=3)
    # Erdwall mit Palisade (Kreisgraben)
    for half in (0, 1):
        for i in range(36):
            t = i / 36 * 2 * math.pi
            x, y = math.cos(t) * .9, math.sin(t) * .9
            if ((x + y) < 0) == (half == 0) and not (.6 < t < 1.0):
                bx, by = P(x, y)
                o += '<rect x="%.1f" y="%.1f" width="9" height="%.1f" rx="3" fill="#7a5532" stroke="#3b2a1a" stroke-opacity=".5"/>' % (bx - 4.5, by - 46, 46)
        if half == 0:
            # Beobachtungsturm mit Himmelsscheibe
            o += box(-.18, -.18, 0, .36, .36, 26, '#8b6a44')
            for (x, y) in [(-.15, -.15), (.15, -.15), (-.15, .15), (.15, .15)]:
                bx, by = P(x, y, 26)
                o += '<rect x="%.1f" y="%.1f" width="10" height="150" fill="#6e4b2c" %s/>' % (bx - 5, by - 150, LINE)
            o += box(-.2, -.2, 176, .4, .4, 12, '#9b774c')
            cx, cy = P(0, 0, 250)
            o += '<circle cx="%.1f" cy="%.1f" r="74" fill="url(#warm)"/>' % (cx, cy)
            o += '<circle cx="%.1f" cy="%.1f" r="56" fill="#2f6a5a" stroke="#c99a3a" stroke-width="7"/>' % (cx, cy)
            o += '<circle cx="%.1f" cy="%.1f" r="17" fill="#e6b84a"/>' % (cx - 14, cy - 8)
            o += '<path d="M%.1f,%.1f a22,22 0 1,0 18,30 a16,16 0 1,1 -18,-30z" fill="#e6b84a"/>' % (cx + 18, cy - 20)
            o += '<path d="M%.1f,%.1f a50,50 0 0,1 30,40" stroke="#e6b84a" stroke-width="5" fill="none"/>' % (cx - 46, cy + 8)
            for k in range(9):
                o += '<circle cx="%.1f" cy="%.1f" r="3.5" fill="#f2d27a"/>' % (cx + r.uniform(-40, 40), cy + r.uniform(-38, 38))
            o += '<rect x="%.1f" y="%.1f" width="8" height="70" fill="#6e4b2c"/>' % (cx - 4, cy + 50)
    return o

def w_fuerstenburg(r):
    o = ground(r, dirt='#97764e', stones=2)
    # Erdwall
    o += poly([P(-.95, -.95, 0), P(.95, -.95, 0), P(.95, -.95, 34), P(-.95, -.95, 34)], '#7a6238')
    # Palisade
    def pal(x0, y0, x1, y1, n):
        s = ''
        for i in range(n):
            t = i / (n - 1); x, y = x0 + (x1 - x0) * t, y0 + (y1 - y0) * t
            bx, by = P(x, y)
            s += '<path d="M%.1f,%.1f v-58 l6,-10 l6,10 v58z" fill="%s" stroke="#3b2a1a" stroke-opacity=".55"/>' % (bx - 6, by, '#8a6238' if i % 2 else '#7a5530')
        return s
    o += pal(-.9, -.9, -.9, .9, 15) + pal(-.9, -.9, .9, -.9, 15)
    # Halle im Hof
    o += box(-.55, -.65, 0, .95, .5, 70, '#a5835a') + gable(-.55, -.65, 70, .95, .5, 74, '#b89a54', 'x')
    for k in range(3):
        bx, by = P(-.3 + k * .3, -.15, 0)
        o += '<rect x="%.1f" y="%.1f" width="14" height="22" fill="#3a2a1a" rx="2"/>' % (bx - 7, by - 34)
    o += pal(.9, -.9, .9, .25, 10)
    o += pal(-.9, .9, .2, .9, 9)
    # Torhaus vorne rechts
    o += box(.35, .55, 0, .5, .4, 120, '#8b6a44')
    o += gable(.35, .55, 120, .5, .4, 46, '#a07d42', 'y')
    gx, gy = P(.6, .95, 0)
    o += '<path d="M%.1f,%.1f v-60 a22,22 0 0,1 44,0 v60z" fill="#2c2016"/>' % (gx - 22, gy)
    for (x, y, c) in [(.4, .6, '#b8452f'), (.8, .6, '#3f6aa8')]:
        bx, by = P(x, y, 166)
        o += '<path d="M%.1f,%.1f v-50 l30,10 l-30,10" stroke="#5a3d24" stroke-width="4" fill="%s"/>' % (bx, by, c)
    return o

def w_amphitheater(r):
    o = ground(r, stones=2)
    rings = 6
    # Außenmauer hinten, Ränge innen, Arena; vorne aufgeschnitten
    for k in range(rings, 0, -1):
        rr = .35 + k * .1
        z = k * 22
        top = ellipse_pts(0, 0, rr, z, 64)
        col = shade('#d9c49a', .85 + k * .03)
        o += '<polygon points="%s" fill="%s" %s/>' % (pts(*top), col, LINE)
    o += '<polygon points="%s" fill="#e8d4a0" stroke="#8a6a3a" stroke-opacity=".5"/>' % pts(*ellipse_pts(0, 0, .35, 4, 48))
    # Rückwand mit Bögen
    for i in range(22):
        t = math.pi + i / 21 * math.pi * .999 - .0
        x, y = math.cos(t) * 1.0, math.sin(t) * 1.0
        if x + y > .2: continue
        bx, by = P(x, y, 0)
        o += '<rect x="%.1f" y="%.1f" width="30" height="150" fill="#cdb589" %s/>' % (bx - 15, by - 150, LINE)
        o += '<path d="M%.1f,%.1f v-30 a8,8 0 0,1 16,0 v30z M%.1f,%.1f v-28 a8,8 0 0,1 16,0 v28z" fill="#6b5536"/>' % (bx - 8, by - 20, bx - 8, by - 82)
    # Vorderer Halbring als niedrige Mauer (Schnittkante)
    front = [p for p in ellipse_pts(0, 0, .98, 40, 64)]
    o += '<polyline points="%s" fill="none" stroke="#bfa676" stroke-width="16" stroke-linecap="round" opacity=".95"/>' % pts(*[p for p in front if p[1] > CY - 20])
    for i in range(10):
        x, y = r.uniform(-.25, .25), r.uniform(-.2, .2)
        bx, by = P(x, y, 4)
        o += '<circle cx="%.1f" cy="%.1f" r="4" fill="%s"/>' % (bx, by - 6, r.choice(['#b8452f', '#3f6aa8', '#e6c06a']))
    for (x, y) in [(-.9, .8), (.85, .85)]:
        o += tree(x, y, 1.0, r, '#5c7a2e')
    return o

def w_kathedrale(r):
    o = ground(r, dirt='#a89a82', stones=0, flowers=10)
    st = '#cdbfa0'
    # Langhaus (entlang y)
    o += box(-.35, -.85, 0, .55, 1.25, 120, st) + gable(-.35, -.85, 120, .55, 1.25, 80, '#6e7f8f', 'y')
    # Strebepfeiler
    for i in range(5):
        y = -.75 + i * .26
        o += box(.2, y, 0, .1, .06, 100, shade(st, .95))
    # Querhaus
    o += box(-.65, -.35, 0, 1.15, .4, 130, st) + gable(-.65, -.35, 130, 1.15, .4, 78, '#6e7f8f', 'x')
    # Westfassade mit zwei Türmen vorne (y groß)
    for x in (-.42, .14):
        o += box(x, .35, 0, .28, .28, 250, st)
        bx, by = P(x + .14, .63, 0)
        o += cone(x + .14, .49, .19, 250, 120, '#5f7080')
        for k in range(3):
            wx, wy = P(x + .14, .63, 70 + k * 60)
            o += '<path d="M%.1f,%.1f v-30 l7,-12 l7,12 v30z" fill="#3a3550"/>' % (wx - 7, wy)
    fx, fy = P(-.0, .63, 0)
    o += '<polygon points="%s" fill="%s" %s/>' % (pts(P(-.14, .63, 0), P(.14, .63, 0), P(.14, .63, 170), P(-.14, .63, 170)), shade(st, .82), LINE)
    o += '<circle cx="%.1f" cy="%.1f" r="22" fill="#4a5a9a" stroke="#e8dcc0" stroke-width="5"/>' % (fx - 2, fy - 118)
    for k in range(8):
        a = k / 8 * 2 * math.pi
        o += '<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="#e8dcc0" stroke-width="2"/>' % (fx - 2, fy - 118, fx - 2 + 20 * math.cos(a), fy - 118 + 20 * math.sin(a))
    o += '<path d="M%.1f,%.1f v-50 l18,-26 l18,26 v50z" fill="#3a2a1f"/>' % (fx - 20, fy - 2)
    return o

def w_bahnhof(r):
    o = ground(r, dirt='#9a9284', stones=0, flowers=6)
    brick = '#b0553a'
    # Gleise vorne links
    for k in (0, 1):
        a, b = P(-1.0, .55 + k * .12), P(.9, .55 + k * .12)
        o += '<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="#5a5048" stroke-width="5"/>' % (a[0], a[1], b[0], b[1])
    # Bahnhofshalle mit Glasdach (Tonnengewölbe als Bögen)
    o += box(-.85, -.6, 0, 1.2, .8, 70, brick)
    for i in range(7):
        x = -.85 + i * .2
        pts_ = [P(x, -.6 + .8 * j / 12, 70 + 70 * math.sin(math.pi * j / 12)) for j in range(13)]
        o += '<polyline points="%s" fill="none" stroke="#5c6670" stroke-width="5"/>' % pts(*pts_)
    glass = [P(-.85, .2 - .8 * j / 24, 70 + 70 * math.sin(math.pi * (24 - j) / 24)) for j in range(25)] + [P(.35, -.6 + .8 * j / 24, 70 + 70 * math.sin(math.pi * j / 24)) for j in range(25)]
    o += '<polygon points="%s" fill="#a9c4cf" opacity=".75" %s/>' % (pts(*glass), LINE)
    # Uhrturm
    o += box(.35, -.2, 0, .32, .32, 260, brick)
    o += box(.33, -.22, 260, .36, .36, 14, '#d8c9a8')
    o += gable(.33, -.22, 274, .36, .36, 60, '#4e5a64', 'y')
    cx, cy = P(.51, .12, 205)
    o += '<circle cx="%.1f" cy="%.1f" r="26" fill="#f6f0dc" stroke="#3a3a3a" stroke-width="4"/>' % (cx, cy)
    o += '<path d="M%.1f,%.1f v-16 M%.1f,%.1f l12,6" stroke="#222" stroke-width="3.5" stroke-linecap="round"/>' % (cx, cy, cx, cy)
    for k in range(4):
        wx, wy = P(.51, .12, 40 + k * 42)
        o += '<path d="M%.1f,%.1f v-24 a7,7 0 0,1 14,0 v24z" fill="#3a2f3a"/>' % (wx - 7, wy)
    # Dampflok
    lx, ly = P(-.55, .62)
    o += '<rect x="%.1f" y="%.1f" width="96" height="34" rx="12" fill="#2f3a2f" %s/>' % (lx - 40, ly - 50, LINE)
    o += '<rect x="%.1f" y="%.1f" width="34" height="44" rx="4" fill="#3c4a3c" %s/>' % (lx + 24, ly - 70, LINE)
    o += '<rect x="%.1f" y="%.1f" width="12" height="22" fill="#222"/>' % (lx - 30, ly - 72)
    for k in range(3):
        o += '<circle cx="%.1f" cy="%.1f" r="11" fill="#b8452f" stroke="#222" stroke-width="3"/>' % (lx - 26 + k * 30, ly - 12)
    for k in range(4):
        o += '<circle cx="%.1f" cy="%.1f" r="%.1f" fill="#e8e4dc" opacity="%.2f"/>' % (lx - 24 - k * 12, ly - 86 - k * 16, 10 + k * 5, .8 - k * .15)
    return o

def w_fernsehturm(r):
    o = ground(r, dirt='#b9b2a2', stones=0, flowers=12)
    o += box(-.75, -.75, 0, .6, .5, 40, '#e8e4da', top='#cfd8c8')
    o += box(.3, -.7, 0, .45, .45, 30, '#dcd8ce')
    for (x, y) in [(-.85, .55), (.75, .6), (.6, -.95), (-.95, -.3)]:
        o += tree(x, y, .9, r, '#5f8a3a')
    # Schaft
    o += cylinder(0, 0, .13, 0, 300, '#d8d6d0')
    o += cylinder(0, 0, .09, 300, 60, '#d0cec8')
    # Kugel
    cx, cy = P(0, 0, 395)
    o += '<defs><radialGradient id="ball" cx=".38" cy=".35"><stop offset="0" stop-color="#e8f0f6"/><stop offset=".55" stop-color="#8aa0b2"/><stop offset="1" stop-color="#4a5a6a"/></radialGradient></defs>'
    o += '<circle cx="%.1f" cy="%.1f" r="58" fill="url(#ball)" %s/>' % (cx, cy, LINE)
    o += '<ellipse cx="%.1f" cy="%.1f" rx="58" ry="10" fill="#3b4a5a" opacity=".55"/>' % (cx, cy + 4)
    for k in range(10):
        o += '<rect x="%.1f" y="%.1f" width="6" height="5" fill="#ffe7a0" opacity=".9"/>' % (cx - 48 + k * 10, cy + 1)
    o += cylinder(0, 0, .03, 455, 120, '#d8d6d0')
    tx, ty = P(0, 0, 575)
    o += '<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="#b8452f" stroke-width="4"/>' % (tx, ty, tx, ty - 40)
    o += '<circle cx="%.1f" cy="%.1f" r="5" fill="#ff5a4a"/>' % (tx, ty - 42)
    return o

def w_raumhafen(r):
    o = ground(r, dirt=None, stones=0, flowers=16)
    # Landeplattform
    o += '<polygon points="%s" fill="#cfd6dc" %s/>' % (pts(*ellipse_pts(0, 0, .72, 6, 64)), LINE)
    o += '<polygon points="%s" fill="none" stroke="#f0b840" stroke-width="5" stroke-dasharray="14 10"/>' % pts(*ellipse_pts(0, 0, .55, 7, 64))
    # Kuppeln hinten
    for (x, y, rr) in [(-.7, -.55, .22), (.65, -.65, .18)]:
        cx, cy = P(x, y, 0)
        o += '<path d="M%.1f,%.1f a%.1f,%.1f 0 0,1 %.1f,0z" fill="#bfe0ea" opacity=".9" %s/>' % (cx - rr * 165, cy, rr * 165, rr * 140, rr * 330, LINE)
        o += '<path d="M%.1f,%.1f q%.1f,-%.1f %.1f,-%.1f" stroke="#fff" stroke-width="4" fill="none" opacity=".7"/>' % (cx - rr * 110, cy - 6, rr * 30, rr * 80, rr * 80, rr * 100)
        o += tree(x + .05, y + .02, .55, r, '#6aa04a')
    # Startturm
    for k in range(10):
        bx, by = P(.32, -.18, k * 34)
        o += '<rect x="%.1f" y="%.1f" width="26" height="34" fill="none" stroke="#8a95a0" stroke-width="4"/>' % (bx - 13, by - 34)
        o += '<line x1="%.1f" y1="%.1f" x2="%.1f" y2="%.1f" stroke="#8a95a0" stroke-width="3"/>' % (bx - 13, by, bx + 13, by - 34)
    # Rakete
    o += cylinder(0, 0, .11, 10, 230, '#eef0f2')
    o += cone(0, 0, .11, 240, 90, '#d8dde2')
    for s in (-1, 1):
        bx, by = P(0, 0, 10)
        o += '<path d="M%.1f,%.1f l%d,40 l0,-80z" fill="#b8452f" %s/>' % (bx + s * 34, by - 20, s * 30, LINE)
    wx, wy = P(0, .11, 170)
    o += '<circle cx="%.1f" cy="%.1f" r="13" fill="#3f6aa8" stroke="#c9d2da" stroke-width="4"/>' % (wx, wy)
    o += '<rect x="%.1f" y="%.1f" width="40" height="10" fill="#b8452f"/>' % (wx - 20, wy + 40)
    for k in range(6):
        a = k / 6 * 2 * math.pi
        x, y = math.cos(a) * .62, math.sin(a) * .62
        bx, by = P(x, y, 8)
        o += '<circle cx="%.1f" cy="%.1f" r="5" fill="#7fe0ff"/><circle cx="%.1f" cy="%.1f" r="12" fill="#7fe0ff" opacity=".25"/>' % (bx, by, bx, by)
    return o

WONDERS = [('ahnenfeuer', w_ahnenfeuer), ('steinkreis', w_steinkreis), ('sternwarte', w_sternwarte), ('fuerstenburg', w_fuerstenburg),
           ('amphitheater', w_amphitheater), ('kathedrale', w_kathedrale), ('bahnhof', w_bahnhof), ('fernsehturm', w_fernsehturm), ('raumhafen', w_raumhafen)]

def render(only=None):
    from playwright.sync_api import sync_playwright
    out = {}
    with sync_playwright() as pw:
        b = pw.chromium.launch(executable_path='/usr/bin/google-chrome')
        page = b.new_page(viewport={'width': S, 'height': S})
        for i, (name, fn) in enumerate(WONDERS):
            if only and name not in only: continue
            rng = random.Random(1000 + i)
            body = fn(rng)
            svg = '<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">%s<g filter="url(#paint)">%s</g></svg>' % (S, S, S, S, DEFS, body)
            page.set_content('<html><body style="margin:0;background:transparent">%s</body></html>' % svg)
            fn_png = os.path.join(tempfile.gettempdir(), 'wonder_%s.png' % name)
            page.screenshot(path=fn_png, omit_background=True, clip={'x': 0, 'y': 0, 'width': S, 'height': S})
            out[name] = fn_png
        b.close()
    return out

def paint_finish(im):
    """Gouache-Anmutung: leichte Pinselflecken (Modusfilter), warme Tönung, Licht von links oben."""
    from PIL import ImageFilter, ImageChops
    a = im.split()[3]
    rgb = im.convert('RGB').filter(ImageFilter.ModeFilter(5)).filter(ImageFilter.SMOOTH_MORE)
    r, g, b = rgb.split()
    r = r.point(lambda v: min(255, int(v * 1.04 + 4))); b = b.point(lambda v: int(v * .92))
    rgb = Image.merge('RGB', (r, g, b))
    w, h = im.size
    light = Image.linear_gradient('L').rotate(-35, expand=False).resize((w, h)).point(lambda v: 205 + v // 5)
    rgb = ImageChops.multiply(rgb, Image.merge('RGB', (light, light, light)))
    rgb = Image.blend(rgb, rgb.filter(ImageFilter.UnsharpMask(2, 60, 2)), .5)
    out = rgb.convert('RGBA'); out.putalpha(a)
    return out

def build_atlas(pngs):
    cell = 420
    atlas = Image.new('RGBA', (cell * 3, cell * 3), (0, 0, 0, 0))
    meta = json.load(open(os.path.join(ROOT, 'art', 'sprites.json')))
    for i, (name, _) in enumerate(WONDERS):
        im = paint_finish(Image.open(pngs[name]).convert('RGBA')).resize((S // 2, S // 2), Image.LANCZOS)
        bb = im.getbbox(); crop = im.crop(bb)
        # in die Zelle setzen (unten bündig), Fußpunkt = Mitte der Grundfläche (CX)
        cx_local = (CX // 2) - bb[0]
        ox, oy = (i % 3) * cell + 4, (i // 3) * cell + 4
        crop = crop.crop((0, 0, min(crop.width, cell - 8), min(crop.height, cell - 8)))
        atlas.alpha_composite(crop, (ox, oy))
        w, h = crop.size
        # Breite der Grundfläche (330 px in halber Größe) soll ~1,13 Kacheln je Seite füllen wie bei den Großbauten
        # Grasinsel (fast so breit wie das Bild) soll auf der Karte ~285 px breit sein wie die Großbauten (vor dem 1,45-Faktor)
        island_w = 2 * A * .8 * 1.12 / 2
        height = 285.0 / 1.45 * h / max(island_w, w * .92)
        meta['static']['wonder_' + name] = {'rect': [ox, oy, w, h], 'pivot': round(cx_local / w, 4), 'contact': .7, 'height': round(height, 1)}
    atlas.save(os.path.join(ROOT, 'art', 'wonders.webp'), 'WEBP', quality=90, method=6)
    json.dump(meta, open(os.path.join(ROOT, 'art', 'sprites.json'), 'w'), indent=2)
    return atlas

if __name__ == '__main__':
    only = sys.argv[1:] or None
    pngs = render(only)
    if only:
        for n, p in pngs.items(): print(p)
    else:
        build_atlas(pngs); print('art/wonders.webp geschrieben')
