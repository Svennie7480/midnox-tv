#!/usr/bin/env python3
"""Erzeugt synthetische Naturgeräusche für MIDNOX Tiny City (keine fremden Aufnahmen).
  python3 tools/ambience_gen.py   -> audio/amb_day.ogg, amb_night.ogg, wolf.wav, thunder.wav
"""
import os, subprocess, tempfile
import numpy as np
from scipy.io import wavfile
from scipy.signal import butter, sosfilt

SR = 32000
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "audio")
rng = np.random.default_rng(2070)


def env(n, a, r):
    e = np.ones(n)
    ai, ri = max(1, int(a * SR)), max(1, int(r * SR))
    e[:ai] = np.linspace(0, 1, ai)
    e[-ri:] *= np.linspace(1, 0, ri)
    return e


def bandpass(x, lo, hi, order=4):
    return sosfilt(butter(order, [lo, hi], btype="band", fs=SR, output="sos"), x)


def lowpass(x, f, order=4):
    return sosfilt(butter(order, f, btype="low", fs=SR, output="sos"), x)


def chirp(f0, f1, dur, vib=0.0):
    t = np.arange(int(dur * SR)) / SR
    f = np.geomspace(f0, f1, len(t)) * (1 + vib * np.sin(2 * np.pi * 28 * t))
    ph = 2 * np.pi * np.cumsum(f) / SR
    return np.sin(ph) * env(len(t), 0.008, dur * 0.4)


def bird_song(kind):
    if kind == 0:   # Meise: zi-zi-dä
        parts = [chirp(6200, 5400, .07), np.zeros(int(.05 * SR)), chirp(6200, 5400, .07), np.zeros(int(.05 * SR)), chirp(4200, 3600, .16)]
    elif kind == 1:  # Triller
        parts = []
        for i in range(9):
            parts += [chirp(3800 + i * 60, 4600, .045), np.zeros(int(.018 * SR))]
    elif kind == 2:  # Amsel-artige Flötenphrase
        parts = [chirp(2100, 2600, .18, .02), chirp(2600, 1900, .22, .02), np.zeros(int(.06 * SR)), chirp(2400, 3000, .14, .03)]
    else:           # kurzes Tschilpen
        parts = [chirp(4800, 3800, .05), np.zeros(int(.07 * SR)), chirp(4900, 3900, .05)]
    return np.concatenate(parts)


def seamless(x, fade=2.0):
    """Schleife ohne Knacken: Ende in den Anfang überblenden."""
    f = int(fade * SR)
    head, tail = x[:f], x[-f:]
    w = np.linspace(0, 1, f)
    x = x[f:].copy()
    x[-f:] = tail * (1 - w) + head * w
    return x


def wind(dur, level, lo=120, hi=900):
    n = int(dur * SR)
    w = bandpass(rng.standard_normal(n), lo, hi, 2)
    slow = lowpass(rng.standard_normal(n), 0.25, 2)
    slow = (slow - slow.min()) / (np.ptp(slow) + 1e-9)
    return w * (0.4 + 0.6 * slow) * level


def day(dur=46.0):
    n = int(dur * SR)
    x = np.zeros((n, 2))
    base = wind(dur, 0.012)
    x[:, 0] += base
    x[:, 1] += np.roll(base, 900)
    t = 0.6
    while t < dur - 2.5:
        s = bird_song(int(rng.integers(0, 4))) * rng.uniform(.05, .13)
        reps = int(rng.integers(1, 3))
        pan = rng.uniform(0.15, 0.85)
        for k in range(reps):
            i = int((t + k * (len(s) / SR + 0.35)) * SR)
            if i + len(s) >= n:
                break
            x[i:i + len(s), 0] += s * (1 - pan)
            x[i:i + len(s), 1] += s * pan
        t += rng.uniform(1.2, 3.8)
    return np.stack([seamless(x[:, 0]), seamless(x[:, 1])], 1)


def night(dur=40.0):
    n = int(dur * SR)
    x = np.zeros((n, 2))
    tt = np.arange(n) / SR
    for c in range(4):
        f = rng.uniform(4200, 5200)
        rate = rng.uniform(14, 19)
        burst = (np.sin(2 * np.pi * rate * tt + c) > 0.6).astype(float)
        pulse = lowpass((np.sin(2 * np.pi * 2.2 * tt + c * 1.7) > -0.2).astype(float), 8, 2)
        tone = np.sin(2 * np.pi * f * tt) * lowpass(burst, 300, 2) * pulse * rng.uniform(.012, .022)
        pan = rng.uniform(.2, .8)
        x[:, 0] += tone * (1 - pan)
        x[:, 1] += tone * pan
    base = wind(dur, 0.009, 90, 500)
    x[:, 0] += base
    x[:, 1] += np.roll(base, 700)
    # ab und zu ein Käuzchen
    for t0 in (9.0, 27.0):
        for k, d in enumerate((.32, .5)):
            s = chirp(820, 700 if k == 0 else 640, d, .01) * .05
            s = lowpass(s, 2000, 2)
            i = int((t0 + k * .45) * SR)
            x[i:i + len(s), 0] += s * .7
            x[i:i + len(s), 1] += s * .3
    return np.stack([seamless(x[:, 0]), seamless(x[:, 1])], 1)


def wolf():
    dur = 2.8
    t = np.arange(int(dur * SR)) / SR
    f = 380 + 260 * np.sin(np.pi * np.clip(t / dur, 0, 1)) ** 0.7 + 6 * np.sin(2 * np.pi * 5.5 * t)
    ph = 2 * np.pi * np.cumsum(f) / SR
    x = (np.sin(ph) + .35 * np.sin(2 * ph) + .15 * np.sin(3 * ph)) * env(len(t), .35, 1.0)
    x += bandpass(rng.standard_normal(len(t)), 400, 1800, 2) * .05 * env(len(t), .3, 1.0)
    return lowpass(x, 2600, 2) * .35


def thunder():
    dur = 4.0
    n = int(dur * SR)
    x = lowpass(rng.standard_normal(n), 180, 3)
    crack = bandpass(rng.standard_normal(n), 300, 3000, 2) * np.exp(-np.arange(n) / SR * 9)
    e = np.exp(-np.arange(n) / SR * 0.9) * (1 + .6 * lowpass(rng.standard_normal(n), 3, 2))
    return (x * 6 * e + crack * .5) * .3


def write(name, x, ogg=False):
    x = np.asarray(x, dtype=float)
    peak = np.max(np.abs(x)) + 1e-9
    x = x / peak * (0.5 if ogg else 0.85)
    with tempfile.TemporaryDirectory() as d:
        w = os.path.join(d, "a.wav")
        wavfile.write(w, SR, (x * 32767).astype(np.int16))
        out = os.path.join(OUT, name)
        if ogg:
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", w, "-c:a", "libvorbis", "-q:a", "2", out], check=True)
        else:
            subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", w, "-ac", "1", out], check=True)
    print("ok", name)


if __name__ == "__main__":
    write("amb_day.ogg", day(), True)
    write("amb_night.ogg", night(), True)
    write("wolf.wav", wolf())
    write("thunder.wav", thunder())
