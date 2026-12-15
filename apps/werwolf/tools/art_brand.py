"""Icon, Banner und Store-Kachel für midnox Werwolf (nutzt Hintergrund und Wolf-Medaillon)."""
import base64, os, sys
sys.path.insert(0, os.path.dirname(__file__))
from render import run
A = os.path.join(os.path.dirname(__file__), "..", "assets")
def b64(p, mime): return "data:%s;base64,%s" % (mime, base64.b64encode(open(p, "rb").read()).decode())
bg = b64(os.path.join(A, "img", "bg_night.webp"), "image/webp")
wolf = b64(os.path.join(A, "img", "role_werwolf.png"), "image/png")
cinzel = b64(os.path.join(A, "fonts", "cinzel-latin-900-normal.woff2"), "font/woff2")
alg = b64(os.path.join(A, "fonts", "alegreya-sans-latin-700-normal.woff2"), "font/woff2")
CSS = "<style>@font-face{font-family:C;src:url(%s)}@font-face{font-family:A;src:url(%s)}*{margin:0}</style>" % (cinzel, alg)
def tile(w, h, sub=True):
    return CSS + """<div style="position:relative;width:%dpx;height:%dpx;overflow:hidden;background:url(%s) center 40%%/cover">
<div style="position:absolute;inset:0;background:linear-gradient(90deg,#03050dee 0%%,#03050daa 45%%,#03050d10 75%%)"></div>
<img src="%s" style="position:absolute;right:%dpx;top:50%%;height:%dpx;transform:translateY(-50%%)">
<div style="position:absolute;left:%dpx;top:50%%;transform:translateY(-50%%);color:#f3e6c4">
<div style="font:700 %dpx A;letter-spacing:.32em;color:#b9a3ff;margin-bottom:%dpx">MIDNOX</div>
<div style="font:900 %dpx C;line-height:1;letter-spacing:.04em;background:linear-gradient(180deg,#fff3d0,#e0b65a);-webkit-background-clip:text;color:transparent;filter:drop-shadow(0 4px 10px #000)">WERWOLF</div>
%s</div></div>""" % (w, h, bg, wolf, int(w * .02), int(h * .74), int(w * .06), int(h * .07), int(h * .03), int(h * .155),
        ('<div style="font:700 %dpx A;color:#d9d3c2;margin-top:%dpx">Das Spiel um Nacht und Verrat – mit euren Handys</div>' % (int(h * .055), int(h * .03))) if sub else "")
icon = CSS + '<div style="width:512px;height:512px;background:radial-gradient(circle at 50%% 40%%,#22163e,#070510);display:flex;align-items:center;justify-content:center"><img src="%s" style="width:470px"></div>' % wolf
run([(tile(1280, 720), "/tmp/ww_tile.png", 1280, 720, False), (tile(320, 180, False), "res/drawable-xhdpi/banner.png", 320, 180, False),
     (icon, "/tmp/ww_icon512.png", 512, 512, False), (tile(1920, 1080), "/tmp/ww_bg_listing.png", 1920, 1080, False)])
from PIL import Image
Image.open("/tmp/ww_icon512.png").resize((192, 192), Image.LANCZOS).save("res/drawable-xhdpi/icon.png")
print("ok")
