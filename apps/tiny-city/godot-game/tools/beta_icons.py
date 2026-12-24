#!/usr/bin/env python3
"""Versieht App-Icon und TV-Banner für die Beta-Ausgabe mit einem orangefarbenen BETA-Band (überschreibt die Dateien;
build_android.sh stellt die Originale danach wieder her)."""
import sys
from PIL import Image, ImageDraw, ImageFont

def font(px):
    for f in ["/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf","/usr/share/fonts/dejavu/DejaVuSans-Bold.ttf"]:
        try: return ImageFont.truetype(f, px)
        except OSError: pass
    return ImageFont.load_default()

def ribbon(path, frac):
    im = Image.open(path).convert("RGBA")
    w, h = im.size
    s = int(min(w, h) * frac)
    band = Image.new("RGBA", (s * 3, int(s * .32)), (255, 122, 18, 255))
    d = ImageDraw.Draw(band)
    f = font(int(band.height * .72))
    tw = d.textlength("BETA", font=f)
    d.text(((band.width - tw) / 2, band.height * .1), "BETA", font=f, fill="white")
    band = band.rotate(-45, expand=True, resample=Image.BICUBIC)
    # Band über die obere rechte Ecke legen
    cx, cy = w - int(s * .36), int(s * .36)
    layer = Image.new("RGBA", im.size)
    layer.paste(band, (cx - band.width // 2, cy - band.height // 2), band)
    im.alpha_composite(layer)
    im.save(path)

ribbon(sys.argv[1], .62)
ribbon(sys.argv[2], .5)
