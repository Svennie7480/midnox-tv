"""Erzeugt Schneehauben für Gebäude, Bäume und Felsen (art/snow/*.webp).

Jede Maske hat dieselbe Größe wie die Quellgrafik. Schnee liegt auf allen oberen
Kanten (Dächer, Kronen, Felsen): ein unregelmäßiges Band, das von jeder
transparenten Stelle nach unten in die Grafik hineinreicht.
"""
import os, sys
import numpy as np
from PIL import Image

SOURCES = ["oak", "pine", "birch", "rock", "huette", "lager", "haus", "markt", "werkstatt", "brunnen",
           "schule", "burg", "fabrik", "labor", "buero", "kuppel", "hoehle",
           "village_atlas", "landscape_atlas", "large_buildings", "farm_atlas", "mining_buildings", "life_props"]


def snow_mask(rgba: np.ndarray, seed: int) -> np.ndarray:
    a = rgba[..., 3].astype(np.float32) / 255.0
    rgb = rgba[..., :3].astype(np.float32) / 255.0
    lum = rgb @ np.array([0.3, 0.59, 0.11], np.float32)
    h, w = a.shape
    opaque = a > 0.45
    depth = np.zeros((h, w), np.float32)
    run = np.zeros(w, np.float32)
    for y in range(h):
        run = np.where(opaque[y], run + 1, 0)
        depth[y] = run
    rng = np.random.default_rng(seed)
    noise = rng.random(w // 8 + 3)
    smooth = np.interp(np.arange(w) / 8.0, np.arange(noise.size), noise)
    thick = 12.0 + smooth * 15.0
    t = thick[None, :]
    # volle Decke oben, nach unten weich auslaufend
    cover = np.clip((t - depth) / (t * 0.45), 0, 1) * (depth > 0)
    left = np.roll(cover, 2, axis=1); right = np.roll(cover, -2, axis=1)
    cover = cover * np.clip((left + right) * 0.7, 0, 1)
    # helle (beleuchtete) Flächen halten mehr Schnee, Struktur des Daches bleibt sichtbar
    cover *= np.clip(0.55 + 0.7 * lum, 0, 1) * a
    shade = np.clip(depth / t, 0, 1)
    detail = 0.80 + 0.20 * np.clip(lum / max(float(lum[opaque].mean()) if opaque.any() else 0.5, 0.05), 0, 1.25)
    out = np.zeros((h, w, 4), np.float32)
    top = np.array([0.98, 0.99, 1.0]); low = np.array([0.82, 0.87, 0.96])
    col = top[None, None, :] * (1 - shade[..., None]) + low[None, None, :] * shade[..., None]
    out[..., :3] = np.clip(col * detail[..., None], 0, 1)
    out[..., 3] = cover * 0.93
    return (out * 255).astype(np.uint8)


def main(art: str) -> None:
    os.makedirs(os.path.join(art, "snow"), exist_ok=True)
    for i, name in enumerate(SOURCES):
        src = Image.open(os.path.join(art, name + ".webp")).convert("RGBA")
        mask = snow_mask(np.asarray(src), 7 + i)
        Image.fromarray(mask, "RGBA").save(os.path.join(art, "snow", name + ".webp"), lossless=True, quality=60, method=4)


if __name__ == "__main__":
    main(sys.argv[1] if len(sys.argv) > 1 else "art")
