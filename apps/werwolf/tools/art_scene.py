"""Zeichnet das Dorf bei Nacht und bei Tag (1920x1080) sowie Nebel- und Sternenebenen.
Aufruf: python3 tools/art_scene.py  → assets/img/*.webp|png
"""
import math, os, random, subprocess, sys
sys.path.insert(0, os.path.dirname(__file__))
from render import run

W, H = 1920, 1080
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "img")


def ridge(rng, y0, amp, n, rough, w=W):
    pts = []
    ph = [rng.uniform(0, 6.28) for _ in range(4)]
    for i in range(n + 1):
        x = w * i / n
        y = y0 + amp * (0.55 * math.sin(x / 420 + ph[0]) + 0.3 * math.sin(x / 190 + ph[1]) + 0.15 * math.sin(x / 77 + ph[2]))
        y += rng.uniform(-rough, rough)
        pts.append((x, y))
    return pts


def path_fill(pts, bottom=H + 5):
    d = "M-5,%d L" % bottom + " L".join("%.1f,%.1f" % p for p in pts) + " L%d,%d Z" % (W + 5, bottom)
    return d


def pine(x, y, h, col, rim=None, rng=None):
    """Tanne aus übereinander liegenden Zacken."""
    s = []
    layers = 5
    for i in range(layers):
        t = i / layers
        top = y - h + h * t * 0.78
        wid = h * (0.18 + 0.32 * (t + 0.2))
        bot = top + h * 0.34
        jag = wid * 0.12
        d = "M%.1f,%.1f L%.1f,%.1f L%.1f,%.1f L%.1f,%.1f L%.1f,%.1f Z" % (x, top, x + wid, bot, x + wid * 0.35, bot - jag, x - wid * 0.35, bot - jag, x - wid, bot)
        s.append('<path d="%s" fill="%s"/>' % (d, col))
        if rim:
            s.append('<path d="M%.1f,%.1f L%.1f,%.1f L%.1f,%.1f Z" fill="%s" opacity=".55"/>' % (x, top, x + wid, bot, x + wid * 0.55, bot - jag * 0.4, rim))
    s.append('<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" fill="%s"/>' % (x - h * 0.03, y - h * 0.05, h * 0.06, h * 0.08, col))
    return "".join(s)


def house(x, y, w, h, roof, night, rng, kind="house"):
    """Fachwerkhaus mit Satteldach. (x,y) = Mitte unten."""
    s = []
    rh = h * rng.uniform(0.75, 1.0)
    over = w * 0.08
    if night:
        wall, wall_rim, roof_c, roof_rim, beam = "#121a2e", "#26365c", "#0b1120", "#2c3f6b", "#0a0f1c"
    else:
        wall, wall_rim, roof_c, roof_rim, beam = "#ead8b0", "#f7e9c8", roof, "#d9784f" if roof.startswith("#a") else "#a98a62", "#6b4a32"
    # Schatten am Boden
    s.append('<ellipse cx="%.1f" cy="%.1f" rx="%.1f" ry="%.1f" fill="#000" opacity="%s"/>' % (x, y + 2, w * 0.62, h * 0.08, ".35" if night else ".18"))
    s.append('<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" fill="%s"/>' % (x - w / 2, y - h, w, h, wall))
    s.append('<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" fill="%s" opacity=".7"/>' % (x + w * 0.32, y - h, w * 0.18, h, wall_rim))
    # Fachwerk
    for fx in (0.0, 0.5, 1.0):
        s.append('<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" fill="%s" opacity=".85"/>' % (x - w / 2 + w * fx - 2, y - h, 4, h, beam))
    s.append('<rect x="%.1f" y="%.1f" width="%.1f" height="3.5" fill="%s" opacity=".85"/>' % (x - w / 2, y - h * 0.52, w, beam))
    s.append('<path d="M%.1f,%.1f L%.1f,%.1f M%.1f,%.1f L%.1f,%.1f" stroke="%s" stroke-width="3" opacity=".6"/>' % (x - w / 2, y - h * 0.52, x, y - h, x + w / 2, y - h * 0.52, x, y - h, beam))
    # Fenster
    wins = []
    for wx in (-0.27, 0.27):
        for wy in (0.3, 0.72):
            if rng.random() < 0.82:
                wins.append((x + w * wx, y - h * wy))
    for (cx, cy) in wins:
        ww, wh = w * 0.14, h * 0.17
        lit = night and rng.random() < 0.75
        col = "#ffb04a" if lit else ("#1a2440" if night else "#3d5a7a")
        if lit:
            s.append('<circle cx="%.1f" cy="%.1f" r="%.1f" fill="url(#glow)" opacity=".9"/>' % (cx, cy, w * 0.42))
        s.append('<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" rx="2" fill="%s"/>' % (cx - ww / 2, cy - wh / 2, ww, wh, col))
        s.append('<path d="M%.1f,%.1f V%.1f M%.1f,%.1f H%.1f" stroke="%s" stroke-width="2"/>' % (cx, cy - wh / 2, cy + wh / 2, cx - ww / 2, cy, cx + ww / 2, beam))
    # Tür
    s.append('<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" rx="%.1f" fill="%s"/>' % (x - w * 0.07, y - h * 0.36, w * 0.14, h * 0.36, w * 0.07, "#0a0e18" if night else "#5a3a24"))
    # Dach
    s.append('<path d="M%.1f,%.1f L%.1f,%.1f L%.1f,%.1f Z" fill="%s"/>' % (x - w / 2 - over, y - h, x, y - h - rh, x + w / 2 + over, y - h, roof_c))
    s.append('<path d="M%.1f,%.1f L%.1f,%.1f L%.1f,%.1f Z" fill="%s" opacity=".55"/>' % (x, y - h - rh, x + w / 2 + over, y - h, x + w * 0.18, y - h, roof_rim))
    # Dachziegel-Linien
    for i in range(1, 5):
        t = i / 5
        s.append('<path d="M%.1f,%.1f L%.1f,%.1f" stroke="#000" stroke-width="1.5" opacity=".18"/>' % (x - (w / 2 + over) * t, y - h - rh * (1 - t), x + (w / 2 + over) * t, y - h - rh * (1 - t)))
    # Schornstein
    if rng.random() < 0.7:
        cxp = x + w * rng.uniform(0.12, 0.3)
        top = y - h - rh * 0.75
        s.append('<rect x="%.1f" y="%.1f" width="%.1f" height="%.1f" fill="%s"/>' % (cxp, top - h * 0.18, w * 0.09, h * 0.3, "#0e1526" if night else "#8c5a44"))
    return "".join(s)


def church(x, y, night):
    wall = "#131b30" if night else "#e3d4b4"
    rim = "#2a3b63" if night else "#f5e8c9"
    roof = "#0b1120" if night else "#5d4a3e"
    s = ['<ellipse cx="%d" cy="%d" rx="120" ry="12" fill="#000" opacity="%s"/>' % (x, y + 2, ".35" if night else ".18")]
    s.append('<rect x="%d" y="%d" width="150" height="110" fill="%s"/>' % (x - 75, y - 110, wall))
    s.append('<path d="M%d,%d L%d,%d L%d,%d Z" fill="%s"/>' % (x - 88, y - 110, x, y - 175, x + 88, y - 110, roof))
    # Turm
    s.append('<rect x="%d" y="%d" width="60" height="200" fill="%s"/>' % (x + 50, y - 200, wall))
    s.append('<rect x="%d" y="%d" width="16" height="200" fill="%s" opacity=".7"/>' % (x + 94, y - 200, rim))
    s.append('<path d="M%d,%d L%d,%d L%d,%d Z" fill="%s"/>' % (x + 42, y - 200, x + 80, y - 330, x + 118, y - 200, roof))
    s.append('<path d="M%d,%d V%d M%d,%d H%d" stroke="%s" stroke-width="5"/>' % (x + 80, y - 330, y - 370, x + 66, y - 355, x + 94, "#c9a64b" if not night else "#5d6f9a"))
    # Glockenfenster und Kirchenfenster
    s.append('<path d="M%d,%d v-22 a10,10 0 0 1 20,0 v22 Z" fill="%s"/>' % (x + 70, y - 150, "#ffb04a" if night else "#2c3e58"))
    if night:
        s.append('<circle cx="%d" cy="%d" r="60" fill="url(#glow)" opacity=".7"/>' % (x + 80, y - 160))
    for wx in (-45, -10, 25):
        s.append('<path d="M%d,%d v-34 a9,9 0 0 1 18,0 v34 Z" fill="%s"/>' % (x + wx, y - 40, "#e98f3b" if night else "#36506e"))
        if night:
            s.append('<circle cx="%d" cy="%d" r="40" fill="url(#glow)" opacity=".55"/>' % (x + wx + 9, y - 58))
    return "".join(s)


def scene(night, seed=7):
    rng = random.Random(seed)
    defs = """<defs>
<radialGradient id="glow"><stop offset="0" stop-color="#ffb04a" stop-opacity=".75"/><stop offset=".35" stop-color="#ff8a2a" stop-opacity=".25"/><stop offset="1" stop-color="#ff8a2a" stop-opacity="0"/></radialGradient>
<radialGradient id="moonglow"><stop offset="0" stop-color="#f6efd6" stop-opacity=".55"/><stop offset=".25" stop-color="#9fb4e6" stop-opacity=".22"/><stop offset="1" stop-color="#3d5aa0" stop-opacity="0"/></radialGradient>
<radialGradient id="moon" cx=".42" cy=".4"><stop offset="0" stop-color="#fffaf0"/><stop offset=".7" stop-color="#efe5c8"/><stop offset="1" stop-color="#d8cba6"/></radialGradient>
<radialGradient id="sun"><stop offset="0" stop-color="#fff8e0" stop-opacity=".95"/><stop offset=".2" stop-color="#ffe7a8" stop-opacity=".5"/><stop offset="1" stop-color="#ffd27a" stop-opacity="0"/></radialGradient>
<linearGradient id="sky" x1="0" y1="0" x2="0" y2="1">%s</linearGradient>
<linearGradient id="ground" x1="0" y1="0" x2="0" y2="1">%s</linearGradient>
<filter id="blur8"><feGaussianBlur stdDeviation="8"/></filter>
<filter id="blur30" x="-50%%" y="-200%%" width="200%%" height="500%%"><feGaussianBlur stdDeviation="30"/></filter>
<filter id="blur12" x="-20%%" y="-200%%" width="140%%" height="500%%"><feGaussianBlur stdDeviation="12"/></filter>
<linearGradient id="hillg" x1="0" y1="0" x2="0" y2="1">%s</linearGradient>
<filter id="grain"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="3"/><feColorMatrix values="0 0 0 0 .5  0 0 0 0 .5  0 0 0 0 .5  0 0 0 .07 0"/></filter>
</defs>""" % (
        '<stop offset="0" stop-color="#03050d"/><stop offset=".45" stop-color="#0b1530"/><stop offset=".78" stop-color="#1d2e58"/><stop offset="1" stop-color="#2e4373"/>' if night else
        '<stop offset="0" stop-color="#5d9ad6"/><stop offset=".55" stop-color="#a9cde9"/><stop offset=".85" stop-color="#f5dfb4"/><stop offset="1" stop-color="#f7cf94"/>',
        '<stop offset="0" stop-color="#0f1a22"/><stop offset="1" stop-color="#05080c"/>' if night else '<stop offset="0" stop-color="#6f9a4a"/><stop offset="1" stop-color="#3f6a2e"/>',
        '<stop offset="0" stop-color="#1a2a40"/><stop offset=".35" stop-color="#0f1a2a"/><stop offset="1" stop-color="#0a121c"/>' if night else '<stop offset="0" stop-color="#9cc464"/><stop offset=".4" stop-color="#7fa953"/><stop offset="1" stop-color="#5d8a3e"/>')
    s = ['<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="%d" viewBox="0 0 %d %d">' % (W, H, W, H), defs]
    s.append('<rect width="%d" height="%d" fill="url(#sky)"/>' % (W, H))
    mx, my = 1440, 250
    if night:
        for _ in range(260):
            x, y = rng.uniform(0, W), rng.uniform(0, H * 0.62) ** 1.0
            r = rng.choice([0.6, 0.8, 1.0, 1.2, 1.6, 2.2])
            if math.hypot(x - mx, y - my) < 160: continue
            s.append('<circle cx="%.1f" cy="%.1f" r="%.1f" fill="#fff" opacity="%.2f"/>' % (x, y, r, rng.uniform(0.25, 0.95) * (1 - y / H)))
        s.append('<circle cx="%d" cy="%d" r="460" fill="url(#moonglow)"/>' % (mx, my))
        s.append('<circle cx="%d" cy="%d" r="96" fill="url(#moon)"/>' % (mx, my))
        for cx, cy, r in [(-30, -20, 18), (25, 10, 12), (5, 40, 9), (-40, 35, 7), (38, -35, 10), (-8, -48, 6)]:
            s.append('<circle cx="%d" cy="%d" r="%d" fill="#cbbd96" opacity=".45"/>' % (mx + cx, my + cy, r))
        # dünne Wolkenschleier vor dem Mond
        s.append('<g filter="url(#blur30)" opacity=".55"><ellipse cx="1300" cy="300" rx="380" ry="26" fill="#334a7c"/><ellipse cx="1560" cy="215" rx="260" ry="18" fill="#3b5288"/></g>')
    else:
        s.append('<circle cx="%d" cy="%d" r="420" fill="url(#sun)"/>' % (mx, my - 30))
        s.append('<circle cx="%d" cy="%d" r="70" fill="#fff6d8"/>' % (mx, my - 30))
        for cx, cy, sc in [(300, 170, 1.2), (820, 110, 0.9), (1700, 330, 0.8), (1080, 260, 0.7)]:
            s.append('<g filter="url(#blur8)" opacity=".9" transform="translate(%d %d) scale(%.2f)"><ellipse cx="0" cy="0" rx="150" ry="38" fill="#fff"/><ellipse cx="-60" cy="-22" rx="70" ry="40" fill="#fff"/><ellipse cx="40" cy="-30" rx="80" ry="48" fill="#fff"/><ellipse cx="0" cy="10" rx="170" ry="22" fill="#e6eef8"/></g>' % (cx, cy, sc))
    # Bergketten
    far = ridge(rng, 610, 70, 80, 6)
    s.append('<path d="%s" fill="%s"/>' % (path_fill(far), "#16213d" if night else "#8aa6c2"))
    mid = ridge(rng, 690, 45, 90, 4)
    s.append('<path d="%s" fill="%s"/>' % (path_fill(mid), "#101a31" if night else "#6c8f74"))
    # Waldsaum hinten
    for i in range(70):
        x = rng.uniform(-20, W + 20)
        base = 700 + 30 * math.sin(x / 300)
        s.append(pine(x, base + rng.uniform(0, 20), rng.uniform(60, 110), "#0c1428" if night else "#3e6a48", "#1c2c52" if night else "#567f5a"))
    # Dorfhügel
    hill = [(x, 800 - 120 * math.exp(-((x - 860) / 560) ** 2) + 10 * math.sin(x / 140)) for x in range(-10, W + 20, 20)]
    s.append('<path d="%s" fill="url(#hillg)"/>' % path_fill(hill))
    crest = "M" + " L".join("%.1f,%.1f" % (x, y + 3) for x, y in hill)
    s.append('<path d="%s" stroke="%s" stroke-width="10" fill="none" filter="url(#blur12)" opacity=".8"/>' % (crest, "#3d5c94" if night else "#c8e08c"))

    def hy(x):
        return 800 - 120 * math.exp(-((x - 860) / 560) ** 2) + 10 * math.sin(x / 140)
    roofs = ["#a8442f", "#8a4a32", "#9b5a3a", "#7d3f2c", "#a45a3a"]
    houses = [(440, 86, 74), (590, 112, 90), (1180, 104, 86), (1330, 90, 74), (1480, 80, 66), (1000, 98, 80), (290, 74, 62), (680, 70, 58), (1260, 64, 52)]
    items = []
    for x, w, h in houses:
        base = hy(x) + (6 if w > 75 else -8)
        items.append((base, house(x, base, w, h, rng.choice(roofs), night, rng)))
    # Laubbäume und Büsche zwischen den Häusern
    for x in [370, 520, 700, 930, 1100, 1250, 1400, 1560, 240]:
        r = rng.uniform(26, 40); base = hy(x) + rng.uniform(4, 14)
        c1, c2 = ("#0c1526", "#1d2d50") if night else ("#4b7a3a", "#79a957")
        t = '<rect x="%.1f" y="%.1f" width="8" height="%.1f" fill="%s"/>' % (x - 4, base - r * 0.9, r * 0.9, "#0a0f18" if night else "#5a3d28")
        t += '<circle cx="%.1f" cy="%.1f" r="%.1f" fill="%s"/><circle cx="%.1f" cy="%.1f" r="%.1f" fill="%s"/><circle cx="%.1f" cy="%.1f" r="%.1f" fill="%s" opacity=".8"/>' % (x - r * 0.4, base - r * 1.2, r * 0.8, c1, x + r * 0.35, base - r * 1.3, r * 0.85, c1, x + r * 0.2, base - r * 1.55, r * 0.55, c2)
        items.append((base, t))
    items.append((hy(800) + 4, church(800, hy(800) + 4, night)))
    for y, svg in sorted(items):
        s.append(svg)
    # Weg den Hügel hinab
    s.append('<path d="M760,%d C820,860 700,930 760,1090 L900,1090 C850,930 940,860 880,%d Z" fill="%s" opacity=".85"/>' % (hy(760) + 6, hy(880) + 6, "#1a2533" if night else "#c9b07c"))
    # Laternen am Weg
    for lx, ly, lh in [(735, 905, 70), (925, 905, 70), (700, 1010, 95), (965, 1010, 95)]:
        s.append('<rect x="%d" y="%d" width="6" height="%d" fill="%s"/>' % (lx - 3, ly - lh, lh, "#0a0e16" if night else "#4a3a2c"))
        s.append('<rect x="%d" y="%d" width="16" height="20" rx="3" fill="%s"/>' % (lx - 8, ly - lh - 20, "#ffc061" if night else "#3b3f46"))
        if night:
            s.append('<circle cx="%d" cy="%d" r="%d" fill="url(#glow)"/>' % (lx, ly - lh - 10, lh * 0.9))
    # Vordergrund-Wiese
    fg = ridge(rng, 960, 25, 60, 3)
    s.append('<path d="%s" fill="url(#ground)"/>' % path_fill(fg))
    for _ in range(420):
        x = rng.uniform(0, W); y = rng.uniform(950, H)
        h = rng.uniform(10, 26)
        s.append('<path d="M%.1f,%.1f q%.1f,%.1f %.1f,%.1f" stroke="%s" stroke-width="2" fill="none" opacity=".7"/>' % (x, y, rng.uniform(-6, 6), -h * 0.6, rng.uniform(-8, 8), -h, "#1b2c2c" if night else "#5f8f3c"))
    # Zaun
    for i in range(14):
        x = 1180 + i * 38; y = 985 + 6 * math.sin(i)
        s.append('<rect x="%.1f" y="%.1f" width="7" height="46" fill="%s"/>' % (x, y - 46, "#0b1015" if night else "#6e5038"))
    s.append('<path d="M1180,955 L1700,960 M1180,975 L1700,982" stroke="%s" stroke-width="5"/>' % ("#0b1015" if night else "#6e5038"))
    # Große Tannen als Rahmen
    for x, h in [(60, 620), (190, 470), (-40, 520), (1850, 640), (1720, 480), (1960, 520)]:
        s.append(pine(x, H + 40, h, "#05080f" if night else "#22402a", "#16223e" if night else "#35603c"))
    # leichte Körnung
    s.append('<rect width="%d" height="%d" filter="url(#grain)"/>' % (W, H))
    s.append("</svg>")
    return "".join(s)


def fog():
    rng = random.Random(3)
    s = ['<svg xmlns="http://www.w3.org/2000/svg" width="%d" height="400" viewBox="0 0 %d 400"><defs><filter id="b"><feGaussianBlur stdDeviation="40"/></filter></defs><g filter="url(#b)">' % (W * 2, W * 2)]
    for i in range(28):
        x = rng.uniform(0, W * 2); y = rng.uniform(120, 300)
        s.append('<ellipse cx="%.0f" cy="%.0f" rx="%.0f" ry="%.0f" fill="#c9d6f2" opacity="%.2f"/>' % (x, y, rng.uniform(220, 420), rng.uniform(30, 70), rng.uniform(0.18, 0.4)))
    s.append("</g></svg>")
    return "".join(s)


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    jobs = [(scene(True), "/tmp/ww_night.png", W, H, False), (scene(False), "/tmp/ww_day.png", W, H, False), (fog(), os.path.join(OUT, "fog.png"), W * 2, 400, True)]
    run(jobs)
    for n in ("night", "day"):
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", "/tmp/ww_%s.png" % n, "-quality", "88", os.path.join(OUT, "bg_%s.webp" % n)], check=True)
    print("ok")
