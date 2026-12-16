"""Synthetisiert alle Klänge und Musikstücke für midnox Werwolf (keine fremden Aufnahmen, keine Lizenzen).
Aufruf: python3 tools/sound.py → assets/snd/*.ogg
"""
import os, subprocess
import numpy as np
from scipy.signal import butter, sosfilt, fftconvolve

SR = 44100
OUT = os.path.join(os.path.dirname(__file__), "..", "assets", "snd")
rng = np.random.default_rng(7)


def t_(d): return np.arange(int(d * SR)) / SR
def lp(x, f, o=2): return sosfilt(butter(o, f, "low", fs=SR, output="sos"), x)
def hp(x, f, o=2): return sosfilt(butter(o, f, "high", fs=SR, output="sos"), x)
def bp(x, lo, hi, o=2): return sosfilt(butter(o, [lo, hi], "band", fs=SR, output="sos"), x)
def env(n, a, r, sus=1.0):
    e = np.ones(n) * sus
    na, nr = int(a * SR), int(r * SR)
    if na: e[:na] = np.linspace(0, sus, na)
    if nr: e[-nr:] *= np.linspace(1, 0, nr) ** 2
    return e
def adsr(n, a, d, s, r):
    e = np.zeros(n); na, nd, nr = int(a * SR), int(d * SR), int(r * SR)
    e[:na] = np.linspace(0, 1, max(1, na))[:na]
    e[na:na + nd] = np.linspace(1, s, max(1, nd))[:len(e[na:na + nd])]
    e[na + nd:] = s
    if nr: e[-nr:] *= np.linspace(1, 0, nr)
    return e


def reverb(x, size=2.2, mix=0.3, bright=6000):
    n = int(size * SR)
    ir = rng.standard_normal((2, n)) * np.exp(-np.arange(n) / SR * (6.9 / size))
    ir = np.stack([lp(ir[0], bright), lp(ir[1], bright)])
    ir[:, :200] *= np.linspace(0, 1, 200)
    if x.ndim == 1: x = np.stack([x, x])
    L = x.shape[1] + n
    wet = np.zeros((2, L))
    for c in range(2):
        w = fftconvolve(x[c], ir[c])[:L]
        wet[c, :len(w)] = w
    wet /= (np.max(np.abs(wet)) + 1e-9)
    dry = np.pad(x, ((0, 0), (0, n)))
    dry_norm = dry / (np.max(np.abs(dry)) + 1e-9)
    return (1 - mix) * dry_norm + mix * wet


def save(name, x, vol=0.9, loop=False):
    if x.ndim == 1: x = np.stack([x, x])
    if loop:
        # Nahtlose Schleife: Ende weich über den Anfang blenden
        n = int(1.5 * SR)
        head, tail = x[:, :n], x[:, -n:]
        f = np.linspace(0, 1, n)
        x = x[:, :-n].copy()
        x[:, :n] = head * f + tail * (1 - f)
    x = x / (np.max(np.abs(x)) + 1e-9) * vol
    wav = "/tmp/ww_%s.wav" % name
    import wave
    with wave.open(wav, "wb") as w:
        w.setnchannels(2); w.setsampwidth(2); w.setframerate(SR)
        w.writeframes((np.clip(x.T, -1, 1) * 32767).astype("<i2").tobytes())
    subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wav, "-c:a", "libvorbis", "-q:a", "4", os.path.join(OUT, name + ".ogg")], check=True)


def note(f): return 440 * 2 ** ((f - 69) / 12)


def pluck(f, d, bright=0.5):
    """Harfe/Spieluhr: gedämpfte Teiltöne."""
    tt = t_(d); y = np.zeros_like(tt)
    for k, a in [(1, 1), (2, .45 * bright), (3, .25 * bright), (4, .12 * bright), (5.02, .06)]:
        y += a * np.sin(2 * np.pi * f * k * tt) * np.exp(-tt * (2.2 + k * 1.3))
    y *= env(len(tt), .004, .05)
    return y


def bellsound(f, d):
    tt = t_(d); y = np.zeros_like(tt)
    for r, a, dec in [(0.5, .6, .35), (1, 1, .55), (1.19, .45, .8), (1.56, .5, .9), (2, .35, 1.2), (2.51, .25, 1.6), (3.01, .15, 2.2), (4.1, .08, 3)]:
        y += a * np.sin(2 * np.pi * f * r * tt + rng.uniform(0, 6)) * np.exp(-tt * dec)
    return y * env(len(tt), .002, .2)


def pad(fs, d, warm=900, det=0.004):
    tt = t_(d); y = np.zeros_like(tt)
    for f in fs:
        for dd in (-det, 0, det):
            ph = rng.uniform(0, 1)
            y += (2 * ((tt * f * (1 + dd) + ph) % 1) - 1)
    y = lp(y, warm, 2)
    return y * env(len(tt), d * 0.25, d * 0.3)


def place(buf, x, at):
    i = int(at * SR)
    if x.ndim == 1: x = np.stack([x, x])
    j = min(buf.shape[1], i + x.shape[1])
    buf[:, i:j] += x[:, :j - i]


def pan(x, p):
    return np.stack([x * np.cos((p + 1) * np.pi / 4), x * np.sin((p + 1) * np.pi / 4)])


# ---------------------------------------------------------------- Atmosphären
def amb_night():
    d = 40; n = d * SR; out = np.zeros((2, n))
    tt = t_(d)
    wind = lp(rng.standard_normal(n), 500, 2) * (0.35 + 0.3 * np.sin(2 * np.pi * tt / 13) + 0.15 * np.sin(2 * np.pi * tt / 5.3))
    out += np.stack([wind, np.roll(wind, 3000)]) * 0.6
    # Grillen: Zirp-Folgen bei ~4.6 kHz, links und rechts versetzt
    for side, base in ((-0.7, 4500), (0.6, 4800), (0.1, 4200)):
        at = rng.uniform(0, 1)
        while at < d - 1:
            ch = np.zeros(int(0.32 * SR)); ct = t_(0.32)
            for k in range(4):
                s = int(k * 0.07 * SR); e = s + int(0.045 * SR)
                ch[s:e] = np.sin(2 * np.pi * (base + rng.uniform(-150, 150)) * ct[s:e]) * np.sin(np.pi * np.linspace(0, 1, e - s))
            place(out, pan(ch * 0.028, side), at)
            at += rng.uniform(1.1, 2.8)
    # Eule in der Ferne
    for at in (7.5, 24.0, 33.0):
        for k, (dur, f) in enumerate(((0.35, 410), (0.18, 395), (0.6, 385))):
            ht = t_(dur); h = np.sin(2 * np.pi * f * ht) + 0.3 * np.sin(2 * np.pi * 2 * f * ht)
            h *= np.sin(np.pi * np.linspace(0, 1, len(ht))) ** 1.5
            place(out, pan(lp(h, 900) * 0.18, -0.5), at + [0, 0.5, 0.82][k])
    return reverb(out, 2.8, 0.35, 4000)


def amb_day():
    d = 36; n = d * SR; out = np.zeros((2, n)); tt = t_(d)
    breeze = lp(rng.standard_normal(n), 900) * (0.25 + 0.15 * np.sin(2 * np.pi * tt / 9))
    out += np.stack([breeze, np.roll(breeze, 2000)]) * 0.5
    at = 0.5
    while at < d - 2:
        # Vogelruf: Folge kurzer Pfeiftöne mit Tonhöhenbögen
        calls = rng.integers(2, 6); base = rng.uniform(2600, 4200); p = rng.uniform(-0.8, 0.8)
        for k in range(calls):
            dur = rng.uniform(0.06, 0.16); ct = t_(dur)
            f = base * (1 + 0.25 * np.sin(np.pi * ct / dur) * rng.choice([-1, 1]))
            ph = 2 * np.pi * np.cumsum(f) / SR
            c = np.sin(ph) * np.sin(np.pi * np.linspace(0, 1, len(ct)))
            place(out, pan(c * 0.12, p), at + k * rng.uniform(0.09, 0.2))
        at += rng.uniform(1.2, 3.5)
    return reverb(out, 1.6, 0.25)


# ---------------------------------------------------------------- Musik
def music_lobby():
    bpm = 72; beat = 60 / bpm; bars = 16; d = bars * 4 * beat
    n = int(d * SR) + SR; out = np.zeros((2, n))
    prog = [(50, 53, 57), (46, 50, 53), (48, 52, 55), (45, 49, 52)]  # Dm Bb C A
    mel = [74, 72, 69, 72, 74, 77, 76, 74, 70, 69, 70, 72, 69, 67, 69, 64]
    for b in range(bars):
        ch = prog[b % 4]
        place(out, pan(pad([note(x) for x in ch], 4 * beat + 1.5, 700) * 0.09, 0), b * 4 * beat)
        place(out, pan(pluck(note(ch[0] - 12), 3.5, .3) * 0.35, -0.2), b * 4 * beat)
        for k in range(8):
            if rng.random() < 0.82:
                m = mel[(b * 2 + k // 4) % len(mel)] + [0, 7, 12, 7, 3, 7, 12, 15][k] - 12
                place(out, pan(pluck(note(m), 1.6, .8) * 0.16, 0.35 * np.sin(k)), b * 4 * beat + k * beat / 2)
    return reverb(out[:, :int(d * SR)], 3.2, 0.42)


def music_night():
    d = 48; n = d * SR; out = np.zeros((2, n)); tt = t_(d)
    drone = lp(np.sin(2 * np.pi * 73.42 * tt) + 0.6 * np.sin(2 * np.pi * 110 * tt + np.sin(2 * np.pi * 0.1 * tt)) + 0.4 * (2 * ((tt * 36.71) % 1) - 1), 380)
    out += np.stack([drone, drone]) * (0.25 + 0.1 * np.sin(2 * np.pi * tt / 11))
    for at in np.arange(1.0, d - 2, 4.0):
        for k, s in enumerate([62, 65, 69, 68] if int(at) % 8 else [62, 65, 70, 69]):
            place(out, pan(pluck(note(s + 12), 2.5, .6) * 0.12, -0.4 + 0.25 * k), at + k * 0.42)
    # dunkle Streicherwellen
    for at in (6, 22, 38):
        place(out, pan(pad([note(38), note(45), note(50)], 9, 500, 0.006) * 0.12, 0), at)
    return reverb(out, 3.5, 0.45, 5000)


# ---------------------------------------------------------------- Effekte
def howl():
    d = 4.2; tt = t_(d)
    f = 380 + 270 * np.interp(tt, [0, .5, 1.2, 2.6, 3.5, 4.2], [0, .75, 1, .9, .55, .2])
    f *= 1 + 0.012 * np.sin(2 * np.pi * 5.5 * tt) * np.clip(tt - .6, 0, 1)
    ph = 2 * np.pi * np.cumsum(f) / SR
    y = sum(a * np.sin(k * ph) for k, a in [(1, 1), (2, .35), (3, .18), (4, .08)])
    y = bp(y, 300, 2400) + 0.08 * bp(rng.standard_normal(len(tt)), 800, 3000) * np.interp(tt, [0, .3, 4.2], [1, .3, .2])
    y *= np.interp(tt, [0, .35, 3.0, 4.2], [0, 1, .85, 0]) ** 1.3
    second = np.roll(y, int(0.9 * SR)) * 0.4
    second[:int(0.9 * SR)] = 0
    return reverb(np.stack([y + second * 0.5, y * 0.8 + second]), 3.5, 0.45, 5000)


def bell():
    y = bellsound(196, 6) + 0.5 * bellsound(98, 6)
    out = np.zeros((2, int(8 * SR)))
    place(out, pan(y * 0.5, 0), 0)
    return reverb(out, 3.0, 0.4)


def morning():
    out = np.zeros((2, int(6 * SR)))
    place(out, pan(pad([note(60), note(64), note(67), note(72)], 4.5, 2200, 0.003) * 0.25, 0), 0)
    for k, m in enumerate([72, 76, 79, 84, 88]):
        place(out, pan(bellsound(note(m), 2.5) * 0.18, -0.5 + k * 0.25), 0.6 + k * 0.16)
    amb = amb_day()[:, :int(6 * SR)] * 0.6
    out += amb
    return reverb(out, 2.0, 0.3)


def heartbeat():
    d = 1.0; out = np.zeros(int(d * SR))
    for at, a in ((0.0, 1), (0.22, 0.7)):
        tt = t_(0.18); th = np.sin(2 * np.pi * (55 - 25 * tt / 0.18) * tt) * np.exp(-tt * 28)
        i = int(at * SR); out[i:i + len(th)] += th * a
    return lp(out, 200) * 1.0


def reveal():
    d = 3.0; tt = t_(d)
    sw = hp(lp(rng.standard_normal(len(tt)), 3000), 300) * np.interp(tt, [0, .6, .75, 3], [0, 1, .2, 0]) * 0.6
    boom = np.sin(2 * np.pi * (70 - 30 * np.clip(tt - .7, 0, 1)) * tt) * np.exp(-np.clip(tt - .7, 0, None) * 3) * (tt > .7)
    sh = sum(np.sin(2 * np.pi * note(m) * tt) * np.exp(-np.clip(tt - .72, 0, None) * 1.6) * (tt > .72) for m in (84, 88, 91, 96)) * 0.12
    return reverb(sw + boom * 1.2 + sh, 2.5, 0.35)


def knock():
    tt = t_(0.12)
    y = np.sin(2 * np.pi * 220 * tt) * np.exp(-tt * 60) + 0.5 * bp(rng.standard_normal(len(tt)), 900, 3000) * np.exp(-tt * 90)
    return reverb(y, 0.5, 0.2)


def tick():
    tt = t_(0.05)
    return hp(rng.standard_normal(len(tt)), 2500) * np.exp(-tt * 160) * 0.8 + np.sin(2 * np.pi * 1900 * tt) * np.exp(-tt * 120) * 0.4


def chime():
    out = np.zeros((2, int(2.5 * SR)))
    for k, m in enumerate([81, 88, 93]):
        place(out, pan(bellsound(note(m), 1.6) * 0.3, -0.3 + 0.3 * k), k * 0.07)
    return reverb(out, 1.8, 0.35)


def fanfare_village():
    out = np.zeros((2, int(7 * SR)))
    seq = [((60, 64, 67), 0, .45), ((60, 64, 67), .5, .25), ((65, 69, 72), .8, .45), ((67, 71, 74), 1.3, .45), ((72, 76, 79), 1.8, 2.8)]
    for ch, at, dur in seq:
        tt = t_(dur + .4); y = np.zeros_like(tt)
        for m in ch:
            f = note(m)
            for dd in (-0.003, 0.003):
                y += 2 * ((tt * f * (1 + dd)) % 1) - 1
        y = lp(y, 2400) * adsr(len(tt), .03, .1, .8, .35)
        place(out, pan(y * 0.16, 0), at)
        place(out, pan(lp(2 * ((t_(dur + .4) * note(ch[0] - 24)) % 1) - 1, 400) * adsr(len(tt), .02, .1, .8, .3) * .2, -0.2), at)
    for k, m in enumerate([84, 88, 91, 96]):
        place(out, pan(bellsound(note(m), 3) * 0.12, -0.6 + .4 * k), 1.85 + k * 0.1)
    return reverb(out, 2.6, 0.35)


def fanfare_wolves():
    out = np.zeros((2, int(8 * SR)))
    place(out, pan(pad([note(38), note(45), note(50), note(53)], 6.5, 650, 0.008) * 0.3, 0), 0)
    tt = t_(6.5); place(out, pan(np.sin(2 * np.pi * 36.7 * tt) * env(len(tt), 1.5, 2) * .5, 0), 0)
    h = howl()
    place(out, h[:, :int(4.5 * SR)] * 0.7, 1.2)
    return reverb(out, 3.0, 0.3)


def lovers():
    out = np.zeros((2, int(3.5 * SR)))
    for k, m in enumerate([72, 76, 79, 83, 84]):
        place(out, pan(pluck(note(m), 2.2, .7) * 0.3, -0.4 + .2 * k), k * 0.13)
    return reverb(out, 2.4, 0.45)


def potion():
    out = np.zeros(int(2.2 * SR))
    for k in range(18):
        at = rng.uniform(0, 1.6); dur = rng.uniform(0.04, 0.09); tt = t_(dur)
        f = rng.uniform(500, 1400) * (1 + 2 * tt / dur)
        b = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.sin(np.pi * tt / dur)
        i = int(at * SR); out[i:i + len(b)] += b * 0.3
    return reverb(out, 1.2, 0.3)


def seer():
    tt = t_(2.6)
    y = sum(np.sin(2 * np.pi * note(m) * tt + np.sin(2 * np.pi * 4 * tt) * 0.4) * a for m, a in ((84, .3), (91, .2), (96, .15), (100, .1)))
    y *= env(len(tt), 0.6, 1.2)
    return reverb(y, 2.8, 0.5)


def shot():
    tt = t_(0.9)
    twang = np.sin(2 * np.pi * (180 + 40 * np.exp(-tt * 20)) * tt) * np.exp(-tt * 9) * 0.6
    whoosh = bp(rng.standard_normal(len(tt)), 1200, 5000) * np.interp(tt, [0, .05, .35, .9], [0, .6, .1, 0])
    thud = np.zeros_like(tt); i = int(0.42 * SR); th = t_(0.3)
    thud[i:i + len(th)] = np.sin(2 * np.pi * 90 * th) * np.exp(-th * 22)
    return reverb(twang + whoosh + thud * 1.3, 1.0, 0.25)


# ---------------------------------------------------------------- Rollen-Stinger (kurze Erkennungsmelodien beim Aufwachen)
def saw(f, d, det=0.004, warm=1800):
    tt = t_(d)
    y = sum(2 * ((tt * f * (1 + dd)) % 1) - 1 for dd in (-det, 0, det))
    return lp(y, warm)

def brass(ms, at_list, d, warm=1400, vol=.2):
    out = np.zeros((2, int((max(at_list) + d + 3) * SR)))
    for m, at in zip(ms, at_list):
        y = saw(note(m), d, .003, warm) * adsr(int(d * SR), .05, .15, .75, .35)
        place(out, pan(y * vol, 0), at)
    return out

def sting_werwolf():
    out = np.zeros((2, int(4 * SR)))
    place(out, pan(pad([note(38), note(41), note(45), note(50)], 2.6, 520, .01) * .45, 0), 0)
    tt = t_(2.2); growl = lp(rng.standard_normal(len(tt)), 180) * (1 + .6 * np.sin(2 * np.pi * 23 * tt)) * env(len(tt), .3, .9)
    place(out, pan(growl * .9, 0), .15)
    tt = t_(2.4); place(out, pan(np.sin(2 * np.pi * 36.7 * tt) * env(len(tt), .05, 1.6) * .7, 0), 0)
    return reverb(out, 2.4, .35)

def sting_einzelgaenger():
    out = np.zeros((2, int(4.2 * SR)))
    tt = t_(3.2)
    for k, (m, p) in enumerate([(86, -.5), (87, .5), (93, 0)]):
        y = np.sin(2 * np.pi * note(m) * tt) * env(len(tt), .8, 1.6) * (1 + .3 * np.sin(2 * np.pi * (3 + k) * tt))
        place(out, pan(y * .16, p), 0)
    place(out, pan(pad([note(37), note(44)], 3, 400, .012) * .35, 0), 0)
    return reverb(out, 3.2, .5)

def sting_seherin():
    out = np.zeros((2, int(4 * SR)))
    for k, m in enumerate([74, 78, 81, 85, 86, 90]):
        place(out, pan(bellsound(note(m), 2.2) * .16, -.6 + k * .24), k * .11)
    place(out, pan(pad([note(62), note(66), note(69)], 2.6, 1400, .004) * .18, 0), 0)
    return reverb(out, 2.8, .45)

def sting_hexe():
    out = np.zeros((2, int(4 * SR)))
    for k, m in enumerate([76, 75, 74, 73, 70]):
        place(out, pan(pluck(note(m), 1.4, .9) * .32, .5 - k * .25), k * .16)
    b = potion()[:, :int(2 * SR)] * .5
    place(out, b, .3)
    place(out, pan(pad([note(45), note(48), note(52)], 2.4, 700, .008) * .2, 0), 0)
    return reverb(out, 2.2, .4)

def sting_amor():
    out = np.zeros((2, int(3.6 * SR)))
    for k, m in enumerate([60, 64, 67, 71, 72, 76, 79, 83, 84]):
        place(out, pan(pluck(note(m), 1.8, .7) * .26, -.7 + k * .17), k * .06)
    return reverb(out, 2.4, .45)

def sting_waechter():
    return reverb(brass([55, 62, 67, 67], [0, .32, .64, 1.1], 1.0, 1500, .22), 2.4, .35)

def sting_jaeger():
    return reverb(brass([60, 67, 72, 67, 72], [0, .22, .44, .7, .92], .7, 1700, .2), 2.2, .35)

def sting_narr():
    out = np.zeros((2, int(3.4 * SR)))
    for k, m in enumerate([55, 54, 53, 47]):
        d = .32 if k < 3 else .9; tt = t_(d)
        f = note(m) * (1 + (.03 * np.sin(2 * np.pi * 6 * tt) if k == 3 else 0))
        y = lp(2 * ((np.cumsum(f * np.ones_like(tt)) / SR) % 1) - 1, 900) * adsr(len(tt), .02, .05, .8, .12)
        place(out, pan(y * .3, 0), k * .34)
    return reverb(out, 1.4, .25)

def sting_schmiedin():
    out = np.zeros((2, int(4 * SR)))
    tt = t_(2.5); clang = sum(np.sin(2 * np.pi * f * tt) * np.exp(-tt * dcy) for f, dcy in ((1180, 4), (1745, 5), (2630, 6.5), (3412, 8))) * .25
    clang += hp(rng.standard_normal(len(tt)), 3000) * np.exp(-tt * 40) * .4
    place(out, pan(clang, .2), 0)
    place(out, brass([50, 57, 62], [.15, .15, .15], 1.8, 1100, .18)[:, :int(3.5 * SR)], 0)
    return reverb(out, 2.4, .35)

def sting_grossmutter():
    out = np.zeros((2, int(3.4 * SR)))
    for k, m in enumerate([79, 76, 72, 74, 79]):
        place(out, pan(pluck(note(m), 1.3, .35) * .3, 0), k * .2)
    return reverb(out, 1.8, .4)

def award():
    out = np.zeros((2, int(3 * SR)))
    for k, m in enumerate([84, 88, 91, 96, 100]):
        place(out, pan(bellsound(note(m), 1.6) * .18, -.6 + .3 * k), k * .05)
    tt = t_(1.2); place(out, pan(hp(rng.standard_normal(len(tt)), 6000) * np.exp(-tt * 4) * .15, 0), 0)
    return reverb(out, 2, .4)

STINGS = ["werwolf", "einzelgaenger", "seherin", "hexe", "amor", "waechter", "jaeger", "narr", "schmiedin", "grossmutter"]


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    import sys
    if "--stings" in sys.argv:   # nur die Rollen-Stinger und den Auszeichnungs-Klang (bestehende Klänge bleiben unverändert)
        for r in STINGS:
            save("sting_" + r, globals()["sting_" + r](), .9); print(r, end=" ", flush=True)
        save("award", award(), .85); print("award"); sys.exit()
    items = [("amb_night", amb_night(), .7, True), ("amb_day", amb_day(), .6, True), ("music_lobby", music_lobby(), .75, True),
             ("music_night", music_night(), .7, True), ("howl", howl(), .95, False), ("bell", bell(), .9, False),
             ("morning", morning(), .85, False), ("heartbeat", heartbeat(), .9, False), ("reveal", reveal(), .95, False),
             ("vote", knock(), .8, False), ("tick", tick(), .6, False), ("chime", chime(), .8, False),
             ("win_village", fanfare_village(), .95, False), ("win_wolves", fanfare_wolves(), .95, False),
             ("lovers", lovers(), .85, False), ("potion", potion(), .8, False), ("seer", seer(), .8, False), ("shot", shot(), .9, False)]
    for name, x, vol, loop in items:
        save(name, x, vol, loop)
        print(name, end=" ", flush=True)
    print()
