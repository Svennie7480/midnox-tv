"""Erzeugt art/mood_icons.png: Symbole für Gedankenblasen der Bewohner (96 px je Symbol, Stil wie res_icons)."""
import math, sys
import cairocffi as cairo

S = 96
ICONS = ["star", "zzz", "cloud", "axe", "pick", "hammer", "wheat", "basket", "drop",
         "talk", "bench", "flower", "well", "lantern", "paw", "note", "heart"]
INK = (0.24, 0.18, 0.13)


def rgb(h):
    h = h.lstrip("#")
    return tuple(int(h[i:i + 2], 16) / 255 for i in (0, 2, 4))


def fill_stroke(c, col, lw=4.5):
    c.set_source_rgb(*rgb(col)); c.fill_preserve()
    c.set_source_rgb(*INK); c.set_line_width(lw); c.stroke()


def rrect(c, x, y, w, h, r):
    c.new_sub_path()
    c.arc(x + w - r, y + r, r, -math.pi / 2, 0); c.arc(x + w - r, y + h - r, r, 0, math.pi / 2)
    c.arc(x + r, y + h - r, r, math.pi / 2, math.pi); c.arc(x + r, y + r, r, math.pi, 1.5 * math.pi)
    c.close_path()


def star(c):
    pts = []
    for i in range(10):
        a = -math.pi / 2 + i * math.pi / 5
        r = 34 if i % 2 == 0 else 15
        pts.append((48 + r * math.cos(a), 50 + r * math.sin(a)))
    c.move_to(*pts[0])
    for p in pts[1:]: c.line_to(*p)
    c.close_path(); c.set_line_join(cairo.LINE_JOIN_ROUND); fill_stroke(c, "#f6c445")
    c.arc(40, 42, 4, 0, 2 * math.pi); c.set_source_rgba(1, 1, 1, .7); c.fill()


def zzz(c):
    c.set_line_join(cairo.LINE_JOIN_ROUND); c.set_line_cap(cairo.LINE_CAP_ROUND)
    for x, y, s in [(14, 52, 26), (44, 32, 20), (68, 16, 14)]:
        c.move_to(x, y); c.line_to(x + s, y); c.line_to(x, y + s); c.line_to(x + s, y + s)
        c.set_source_rgb(*INK); c.set_line_width(11); c.stroke_preserve()
        c.set_source_rgb(*rgb("#8fb4e8")); c.set_line_width(5.5); c.stroke()


def cloud(c):
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    for i, x in enumerate([30, 48, 66]):
        c.move_to(x, 64); c.line_to(x - 5, 82)
        c.set_source_rgb(*INK); c.set_line_width(8); c.stroke_preserve()
        c.set_source_rgb(*rgb("#6fa0d8")); c.set_line_width(4); c.stroke()
    c.new_path()
    c.arc(34, 44, 16, math.pi * .5, math.pi * 1.5); c.arc(52, 34, 20, math.pi, 0)
    c.arc(70, 46, 14, math.pi * 1.5, math.pi * .5); c.close_path()
    fill_stroke(c, "#9ea8b6")


def axe(c):
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.move_to(30, 84); c.line_to(64, 20)
    c.set_source_rgb(*INK); c.set_line_width(13); c.stroke_preserve()
    c.set_source_rgb(*rgb("#a8743f")); c.set_line_width(7); c.stroke()
    c.move_to(54, 16); c.curve_to(76, 14, 86, 30, 82, 48); c.line_to(62, 36); c.close_path()
    fill_stroke(c, "#b8c0c8")


def pick(c):
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.move_to(28, 86); c.line_to(60, 26)
    c.set_source_rgb(*INK); c.set_line_width(13); c.stroke_preserve()
    c.set_source_rgb(*rgb("#a8743f")); c.set_line_width(7); c.stroke()
    c.move_to(16, 30); c.curve_to(40, 8, 74, 10, 88, 36); c.curve_to(70, 24, 40, 22, 16, 30)
    c.close_path(); fill_stroke(c, "#a9b2bb")


def hammer(c):
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    c.move_to(34, 86); c.line_to(54, 36)
    c.set_source_rgb(*INK); c.set_line_width(13); c.stroke_preserve()
    c.set_source_rgb(*rgb("#a8743f")); c.set_line_width(7); c.stroke()
    c.save(); c.translate(56, 30); c.rotate(math.radians(22))
    rrect(c, -26, -12, 52, 24, 5); fill_stroke(c, "#8d969f"); c.restore()


def wheat(c):
    c.set_line_cap(cairo.LINE_CAP_ROUND)
    for dx, ang in [(-14, -0.25), (0, 0), (14, 0.25)]:
        c.save(); c.translate(48 + dx * .4, 86); c.rotate(ang)
        c.move_to(0, 0); c.line_to(0, -52)
        c.set_source_rgb(*INK); c.set_line_width(7); c.stroke_preserve()
        c.set_source_rgb(*rgb("#9ab04f")); c.set_line_width(3); c.stroke()
        for k in range(4):
            for s in (-1, 1):
                c.save(); c.translate(s * 5, -54 + k * 9); c.rotate(s * .5)
                c.scale(1, 1.8); c.arc(0, 0, 4, 0, 2 * math.pi); c.restore()
                fill_stroke(c, "#e8c25a", 2.5)
        c.restore()


def basket(c):
    c.arc(48, 46, 24, math.pi, 0); c.set_source_rgb(*INK); c.set_line_width(9); c.stroke_preserve()
    c.set_source_rgb(*rgb("#c89656")); c.set_line_width(4); c.stroke()
    for x, y, col in [(36, 50, "#c43c3c"), (50, 44, "#7b3fa0"), (62, 52, "#c43c3c")]:
        c.arc(x, y, 9, 0, 2 * math.pi); fill_stroke(c, col, 3.5)
    c.move_to(18, 54); c.line_to(78, 54); c.line_to(70, 86); c.line_to(26, 86); c.close_path()
    fill_stroke(c, "#c89656")
    for y in (64, 75):
        c.move_to(22, y); c.line_to(74, y); c.set_source_rgba(*INK, .6); c.set_line_width(2.5); c.stroke()


def drop(c):
    c.move_to(48, 12); c.curve_to(64, 36, 76, 50, 76, 62); c.arc(48, 62, 28, 0, math.pi)
    c.curve_to(20, 50, 32, 36, 48, 12); c.close_path(); fill_stroke(c, "#5aa7e0")
    c.arc(38, 62, 6, 0, 2 * math.pi); c.set_source_rgba(1, 1, 1, .65); c.fill()


def talk(c):
    rrect(c, 10, 18, 76, 48, 20); fill_stroke(c, "#f4ecd8")
    c.move_to(30, 64); c.line_to(22, 84); c.line_to(46, 65); c.set_source_rgb(*rgb("#f4ecd8")); c.fill_preserve()
    c.set_source_rgb(*INK); c.set_line_width(4.5); c.stroke()
    for x in (32, 48, 64):
        c.arc(x, 42, 5.5, 0, 2 * math.pi); c.set_source_rgb(*rgb("#7c6a55")); c.fill()


def bench(c):
    for x in (24, 72):
        rrect(c, x - 4, 50, 8, 32, 3); fill_stroke(c, "#6e4a2c", 3.5)
    rrect(c, 12, 48, 72, 11, 4); fill_stroke(c, "#b4814a")
    rrect(c, 14, 22, 68, 10, 4); fill_stroke(c, "#b4814a")
    rrect(c, 14, 35, 68, 9, 4); fill_stroke(c, "#a6743f")


def flower(c):
    c.move_to(48, 54); c.line_to(48, 88); c.set_source_rgb(*INK); c.set_line_width(8); c.stroke_preserve()
    c.set_source_rgb(*rgb("#6c9a3e")); c.set_line_width(4); c.stroke()
    c.save(); c.translate(60, 74); c.rotate(-.6); c.scale(1.8, 1); c.arc(0, 0, 7, 0, 2 * math.pi); c.restore()
    fill_stroke(c, "#7bae48", 3.5)
    for i in range(6):
        a = i * math.pi / 3
        c.arc(48 + 15 * math.cos(a), 38 + 15 * math.sin(a), 11, 0, 2 * math.pi); fill_stroke(c, "#ef86a8", 3.5)
    c.arc(48, 38, 10, 0, 2 * math.pi); fill_stroke(c, "#f6c445", 3.5)


def well(c):
    c.move_to(16, 34); c.line_to(48, 12); c.line_to(80, 34); c.close_path(); fill_stroke(c, "#b5523b")
    for x in (24, 72):
        rrect(c, x - 4, 32, 8, 30, 2); fill_stroke(c, "#7a5233", 3.5)
    rrect(c, 16, 56, 64, 30, 8); fill_stroke(c, "#a9a39a")
    for y in (66, 76):
        c.move_to(18, y); c.line_to(78, y); c.set_source_rgba(*INK, .5); c.set_line_width(2.5); c.stroke()


def lantern(c):
    c.move_to(48, 8); c.line_to(48, 18); c.set_source_rgb(*INK); c.set_line_width(5); c.stroke()
    rrect(c, 28, 18, 40, 10, 4); fill_stroke(c, "#4b4f57", 3.5)
    rrect(c, 31, 28, 34, 46, 6); fill_stroke(c, "#ffd772")
    c.arc(48, 52, 13, 0, 2 * math.pi); c.set_source_rgba(1, .63, .2, .55); c.fill()
    rrect(c, 26, 74, 44, 10, 4); fill_stroke(c, "#4b4f57", 3.5)


def paw(c):
    c.save(); c.translate(48, 62); c.scale(1.25, 1); c.arc(0, 0, 18, 0, 2 * math.pi); c.restore()
    fill_stroke(c, "#a06a43")
    for x, y in [(24, 38), (40, 24), (58, 24), (74, 38)]:
        c.save(); c.translate(x, y); c.scale(1, 1.25); c.arc(0, 0, 9, 0, 2 * math.pi); c.restore()
        fill_stroke(c, "#a06a43", 4)


def note(c):
    c.move_to(40, 70); c.line_to(40, 20); c.line_to(76, 12); c.line_to(76, 60)
    c.set_source_rgb(*INK); c.set_line_width(10); c.set_line_join(cairo.LINE_JOIN_ROUND); c.stroke_preserve()
    c.set_source_rgb(*rgb("#7a5bd0")); c.set_line_width(4.5); c.stroke()
    for x, y in [(30, 72), (66, 62)]:
        c.save(); c.translate(x, y); c.rotate(-.35); c.scale(1.35, 1); c.arc(0, 0, 10, 0, 2 * math.pi); c.restore()
        fill_stroke(c, "#7a5bd0")


def heart(c):
    c.move_to(48, 84); c.curve_to(8, 56, 10, 20, 32, 20); c.curve_to(42, 20, 48, 28, 48, 34)
    c.curve_to(48, 28, 54, 20, 64, 20); c.curve_to(86, 20, 88, 56, 48, 84); c.close_path()
    fill_stroke(c, "#e0485c")
    c.arc(32, 36, 5, 0, 2 * math.pi); c.set_source_rgba(1, 1, 1, .6); c.fill()


def main(out):
    surf = cairo.ImageSurface(cairo.FORMAT_ARGB32, S * len(ICONS), S)
    c = cairo.Context(surf)
    for i, name in enumerate(ICONS):
        c.save(); c.translate(i * S, 0)
        c.save(); c.translate(48, 90); c.scale(1, .22); c.arc(0, 0, 30, 0, 2 * math.pi); c.restore()
        c.set_source_rgba(0, 0, 0, .10); c.fill()
        globals()[name](c)
        c.restore()
    surf.write_to_png(out)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "art/mood_icons.png")
