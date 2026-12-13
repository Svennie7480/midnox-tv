#!/usr/bin/env python3
"""Erzeugt die Musik und die musikalischen Klangeffekte von MIDNOX Tiny City.

Alle Stücke sind hier als Noten notiert (eigene Kompositionen; die Weihnachtslieder
„Jingle Bells“ (1857) und „Stille Nacht“ (1818) sind gemeinfrei, das Arrangement ist eigen).
Gerendert wird mit FluidSynth und dem FluidR3_GM-Soundfont (MIT-Lizenz).

  python3 tools/music_gen.py            # alles nach audio/ schreiben
Benötigt: mido, fluidsynth, ffmpeg, /usr/share/sounds/sf2/FluidR3_GM.sf2
"""
import os, random, subprocess, sys, tempfile
import mido

SF2 = "/usr/share/sounds/sf2/FluidR3_GM.sf2"
OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), "..", "audio")
TPB = 480
NOTE = {"C": 0, "D": 2, "E": 4, "F": 5, "G": 7, "A": 9, "B": 11}


def n(s):
    """'F#5' -> MIDI-Nummer"""
    name, acc, octv = s[0], s[1:-1], int(s[-1])
    v = NOTE[name] + (1 if acc == "#" else -1 if acc == "b" else 0)
    return 12 * (octv + 1) + v


CHORDS = {"": [0, 4, 7], "m": [0, 3, 7], "7": [0, 4, 7, 10], "maj7": [0, 4, 7, 11], "m7": [0, 3, 7, 10], "sus4": [0, 5, 7], "add9": [0, 4, 7, 14]}


def chord(sym):
    root = sym[0] + (sym[1] if len(sym) > 1 and sym[1] in "#b" else "")
    q = sym[len(root):]
    r = NOTE[root[0]] + (1 if root[1:] == "#" else -1 if root[1:] == "b" else 0)
    return r, CHORDS[q]


def parse_mel(s):
    out = []
    for tok in s.split():
        p, d = tok.split(":")
        out.append((None if p == "r" else n(p), float(d)))
    return out


class Song:
    def __init__(self, bpm, beats=4):
        self.mid = mido.MidiFile(ticks_per_beat=TPB)
        self.events = {}  # ch -> list of (tick, msg)
        self.bpm, self.beats = bpm, beats
        self.rng = random.Random(7)

    def prog(self, ch, program, vol=100, pan=64, rev=60):
        ev = self.events.setdefault(ch, [])
        ev += [(0, mido.Message("program_change", channel=ch, program=program)),
               (0, mido.Message("control_change", channel=ch, control=7, value=vol)),
               (0, mido.Message("control_change", channel=ch, control=10, value=pan)),
               (0, mido.Message("control_change", channel=ch, control=91, value=rev))]

    def note(self, ch, pitch, start, dur, vel, human=True):
        if pitch is None:
            return
        j = self.rng.randint(-12, 12) if human and ch != 9 else 0
        t0 = max(0, int(start * TPB) + j)
        t1 = max(t0 + 10, int((start + dur) * TPB) - 8)
        v = max(1, min(127, vel + (self.rng.randint(-7, 7) if human else 0)))
        ev = self.events.setdefault(ch, [])
        ev.append((t0, mido.Message("note_on", channel=ch, note=pitch, velocity=v)))
        ev.append((t1, mido.Message("note_off", channel=ch, note=pitch, velocity=0)))

    def melody(self, ch, mel, start, vel=84, octave=0):
        t = start
        for p, d in mel:
            self.note(ch, None if p is None else p + 12 * octave, t, d * 0.96, vel)
            t += d
        return t

    def pad(self, ch, chords, start, vel=46, base=4):
        for i, c in enumerate(chords):
            r, iv = chord(c)
            for k in iv[:4]:
                self.note(ch, 12 * (base + 1) + r + k, start + i * self.beats, self.beats, vel, human=False)

    def bass(self, ch, chords, start, vel=70, pattern=(0, 2), octave=2):
        for i, c in enumerate(chords):
            r, iv = chord(c)
            for j, b in enumerate(pattern):
                p = 12 * (octave + 1) + r + (iv[2] if j % 2 and len(pattern) > 2 else 0)
                self.note(ch, p, start + i * self.beats + b, 1.6 if len(pattern) <= 2 else 0.9, vel)

    def arp(self, ch, chords, start, vel=56, step=0.5, shape=(0, 1, 2, 3, 2, 1, 0, 1), base=4):
        for i, c in enumerate(chords):
            r, iv = chord(c)
            tones = [12 * (base + 1) + r + iv[k % len(iv)] + 12 * (k // len(iv)) for k in range(5)]
            t = 0.0
            k = 0
            while t < self.beats - 1e-6:
                self.note(ch, tones[shape[k % len(shape)]], start + i * self.beats + t, step * 1.8, vel - (0 if k % 2 == 0 else 8))
                t += step
                k += 1

    def drum(self, pitch, times, start, bars, vel):
        for b in range(bars):
            for t in times:
                self.note(9, pitch, start + b * self.beats + t, 0.2, vel)

    def render(self, name, tail=2.5, gain=1.0):
        tr = mido.MidiTrack()
        self.mid.tracks.append(tr)
        tr.append(mido.MetaMessage("set_tempo", tempo=mido.bpm2tempo(self.bpm), time=0))
        allev = sorted([e for evs in self.events.values() for e in evs], key=lambda x: (x[0], x[1].type == "note_on"))
        last = 0
        for t, m in allev:
            tr.append(m.copy(time=t - last))
            last = t
        tr.append(mido.MetaMessage("end_of_track", time=int(tail * TPB * self.bpm / 60)))
        with tempfile.TemporaryDirectory() as d:
            midp, wavp = os.path.join(d, "s.mid"), os.path.join(d, "s.wav")
            self.mid.save(midp)
            subprocess.run(["fluidsynth", "-ni", "-q", "-g", str(0.55 * gain), "-r", "44100",
                            "-o", "synth.reverb.active=1", "-o", "synth.reverb.room-size=0.62",
                            "-o", "synth.reverb.level=0.55", "-o", "synth.chorus.active=0",
                            "-F", wavp, SF2, midp], check=True, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
            ext = os.path.splitext(name)[1]
            out = os.path.join(OUT, name)
            if ext == ".ogg":
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wavp, "-af",
                                "silenceremove=start_periods=1:start_threshold=-60dB,loudnorm=I=-20:TP=-2:LRA=11",
                                "-ar", "44100", "-c:a", "libvorbis", "-q:a", "3", out], check=True)
            else:
                subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-i", wavp, "-af",
                                "silenceremove=start_periods=1:start_threshold=-55dB,areverse,silenceremove=start_periods=1:start_threshold=-60dB,areverse,loudnorm=I=-17:TP=-1.5",
                                "-ac", "1", "-ar", "32000", out], check=True)
        print("ok", name)


# ---------------------------------------------------------------- Musikstücke
def morgenwiese():
    """Tag 1 – G-Dur, Harfe und Flöte, ruhig und hell."""
    s = Song(78)
    s.prog(0, 73, 96, 70, 70)   # Flöte
    s.prog(1, 46, 92, 44, 70)   # Harfe
    s.prog(2, 48, 70, 84, 80)   # Streicher
    s.prog(3, 32, 88, 64, 40)   # Akustikbass
    s.prog(4, 71, 80, 30, 60)   # Klarinette (Gegenstimme)
    A = ["G", "D", "Em", "C", "G", "C", "D", "G"]
    B = ["Em", "C", "G", "D", "Em", "C", "D", "G"]
    ma = parse_mel("B4:1 D5:1 G5:1.5 F#5:.5 E5:1 D5:1 A4:2 B4:1 E5:1 G5:1 F#5:1 E5:2 C5:2 "
                   "D5:1 B4:1 G4:1 B4:1 C5:1 E5:1 G5:1 E5:1 F#5:1.5 E5:.5 D5:1 C5:1 B4:3 r:1")
    mb = parse_mel("E5:1.5 F#5:.5 G5:1 E5:1 C5:1.5 D5:.5 E5:2 D5:1 B4:1 G4:1 B4:1 A4:3 r:1 "
                   "E5:1.5 F#5:.5 G5:1 B5:1 A5:1 G5:1 E5:2 D5:1 G5:1 F#5:1 A5:1 G5:4")
    t = 0
    s.arp(1, ["G", "D", "C", "G"], t, 50); s.pad(2, ["G", "D", "C", "G"], t, 36); t += 16
    for part, ch, mel, oc, v in [(A, 0, ma, 0, 80), (B, 0, mb, 0, 84), (A, 4, ma, -1, 72), (B, 0, mb, 1, 76), (A, 0, ma, 0, 80)]:
        s.arp(1, part, t, 52); s.pad(2, part, t, 40); s.bass(3, part, t, 62)
        s.melody(ch, mel, t, v, oc); t += 32
    s.arp(1, ["C", "D", "G"], t, 44); s.pad(2, ["C", "D", "G"], t, 34); s.note(0, n("G5"), t + 8, 4, 60)
    s.render("music_morgenwiese.ogg")


def dorfleben():
    """Tag 2 – D-Dur, Gitarre, Blockflöte, Hand-Trommel; fröhlich."""
    s = Song(100)
    s.prog(0, 74, 96, 74, 50)   # Blockflöte
    s.prog(1, 25, 96, 50, 50)   # Steelgitarre
    s.prog(2, 21, 72, 90, 50)   # Akkordeon
    s.prog(3, 32, 92, 64, 30)
    s.prog(4, 105, 78, 40, 50)  # Banjo-Tupfer
    A = ["D", "G", "A", "D", "Bm", "G", "A", "D"]
    B = ["G", "A", "F#m", "Bm", "G", "A", "D", "D"]
    ma = parse_mel("D5:.5 E5:.5 F#5:1 A5:1 F#5:1 G5:1 B5:1 G5:1 E5:1 A5:1 G5:.5 F#5:.5 E5:1 C#5:1 D5:2 r:1 A4:1 "
                   "B4:.5 C#5:.5 D5:1 F#5:1 D5:1 G5:1 F#5:1 E5:1 D5:1 E5:1.5 F#5:.5 E5:1 C#5:1 D5:3 r:1")
    mb = parse_mel("B5:1 A5:1 G5:1 B5:1 A5:1 G5:1 F#5:1 E5:1 F#5:1 E5:1 D5:1 C#5:1 B4:2 D5:2 "
                   "G5:1.5 F#5:.5 E5:1 G5:1 A5:1 B5:.5 A5:.5 G5:1 E5:1 F#5:2 E5:1 D5:1 D5:4")
    t = 0
    s.arp(1, ["D", "G", "A", "D"], t, 58, 0.5, (0, 2, 1, 2, 3, 2, 1, 2)); s.drum(76, [0, 1.5, 2, 3], t, 4, 40); t += 16
    plan = [(A, 0, ma, 0, 86), (B, 0, mb, 0, 86), (A, 4, ma, -1, 80), (B, 0, mb, 0, 90), (A, 0, ma, 0, 86)]
    for part, ch, mel, oc, v in plan:
        s.arp(1, part, t, 60, 0.5, (0, 2, 1, 2, 3, 2, 1, 2)); s.bass(3, part, t, 70, (0, 1, 2, 3))
        s.pad(2, part, t, 34)
        s.drum(76, [0, 2], t, 8, 46); s.drum(77, [1, 1.5, 3, 3.5], t, 8, 30); s.drum(70, [0.5, 1.5, 2.5, 3.5], t, 8, 26)
        s.melody(ch, mel, t, v, oc); t += 32
    s.pad(2, ["G", "A", "D"], t, 36); s.note(0, n("D5"), t + 8, 3, 70); s.drum(76, [0], t + 8, 1, 50)
    s.render("music_dorfleben.ogg")


def abendfeuer():
    """Abend – a-Moll, Nylongitarre, Cello, Flöte; warm und etwas wehmütig."""
    s = Song(70)
    s.prog(0, 73, 92, 70, 80)
    s.prog(1, 24, 96, 50, 60)   # Nylongitarre
    s.prog(2, 42, 84, 84, 70)   # Cello
    s.prog(3, 89, 60, 64, 90)   # warmes Pad
    A = ["Am", "F", "C", "G", "Am", "F", "E", "Am"]
    B = ["F", "G", "C", "Am", "F", "G", "E", "Am"]
    ma = parse_mel("E5:1.5 D5:.5 C5:1 A4:1 F5:2 E5:1 C5:1 E5:1 G5:1 E5:1 D5:1 D5:3 r:1 "
                   "E5:1.5 D5:.5 C5:1 E5:1 F5:1 A5:1 G5:1 F5:1 E5:1 D5:1 B4:1 G#4:1 A4:4")
    mb = parse_mel("A5:1.5 G5:.5 F5:1 C5:1 D5:1 E5:1 F5:1 G5:1 E5:2 G5:2 C5:3 r:1 "
                   "A5:1.5 G5:.5 F5:1 A5:1 G5:1 F5:1 E5:1 D5:1 B4:2 G#4:2 A4:4")
    t = 0
    s.arp(1, A[:4], t, 54, 0.5, (0, 1, 2, 3, 4, 3, 2, 1)); s.pad(3, A[:4], t, 34); t += 16
    for part, mel, oc, v in [(A, ma, 0, 78), (B, mb, 0, 80), (A, ma, -1, 74), (B, mb, 0, 82), (A, ma, 0, 76)]:
        s.arp(1, part, t, 56, 0.5, (0, 1, 2, 3, 4, 3, 2, 1)); s.pad(3, part, t, 32)
        s.bass(2, part, t, 60, (0, 2), 2)
        s.melody(0 if oc >= 0 else 2, mel, t, v, oc + (1 if oc < 0 else 0)); t += 32
    s.arp(1, ["F", "E", "Am"], t, 46, 0.5, (0, 1, 2, 3, 4, 3, 2, 1)); s.pad(3, ["F", "E", "Am"], t, 30)
    s.render("music_abendfeuer.ogg")


def sternennacht():
    """Nacht – C-Dur, Spieluhr/Celesta über weichem Pad; sehr ruhig."""
    s = Song(58)
    s.prog(0, 10, 90, 60, 90)   # Spieluhr
    s.prog(1, 8, 80, 70, 90)    # Celesta
    s.prog(2, 89, 74, 64, 100)  # Pad
    s.prog(3, 48, 56, 64, 90)   # Streicher
    A = ["C", "Am", "F", "G", "C", "Am", "Dm7", "G"]
    B = ["F", "C", "Dm", "Am", "F", "C", "G", "C"]
    ma = parse_mel("E5:2 G5:2 C6:2 B5:1 G5:1 A5:2 F5:2 D5:4 E5:2 G5:2 C6:2 D6:1 E6:1 D6:2 B5:2 C6:4")
    mb = parse_mel("A5:2 C6:2 G5:2 E5:2 F5:1 E5:1 D5:2 C5:4 A5:2 C6:2 G5:2 E5:1 G5:1 D5:2 B4:2 C5:4")
    t = 0
    s.pad(2, A[:4], t, 42); t += 16
    for part, mel, ch, v in [(A, ma, 0, 70), (B, mb, 1, 64), (A, ma, 1, 66), (B, mb, 0, 68)]:
        s.pad(2, part, t, 40); s.pad(3, part, t, 26, 3)
        s.arp(1 if ch == 0 else 0, part, t, 30, 1.0, (0, 2, 1, 3), 4)
        s.melody(ch, mel, t, v); t += 32
    s.pad(2, ["F", "G", "C"], t, 36); s.note(0, n("C6"), t + 8, 4, 54)
    s.render("music_sternennacht.ogg")


def jingle_bells():
    """Weihnachten – „Jingle Bells“ (J. Pierpont, 1857, gemeinfrei), eigenes Arrangement."""
    s = Song(124)
    s.prog(0, 8, 96, 70, 60)    # Celesta
    s.prog(1, 0, 84, 50, 60)    # Klavier
    s.prog(2, 48, 64, 84, 70)
    s.prog(3, 32, 88, 64, 30)
    s.prog(4, 56, 74, 40, 60)   # Trompete (2. Durchgang)
    ch_ = ["C", "C", "C", "C", "F", "C", "D7", "G", "C", "C", "C", "C", "F", "C", "G7", "C"]
    mel = parse_mel("E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 "
                    "F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 E5:1 D5:1 D5:1 E5:1 D5:2 G5:2 "
                    "E5:1 E5:1 E5:2 E5:1 E5:1 E5:2 E5:1 G5:1 C5:1.5 D5:.5 E5:4 "
                    "F5:1 F5:1 F5:1.5 F5:.5 F5:1 E5:1 E5:1 E5:.5 E5:.5 G5:1 G5:1 F5:1 D5:1 C5:4")
    t = 0
    s.drum(83, [0, .5, 1, 1.5, 2, 2.5, 3, 3.5], t, 2, 54); s.arp(1, ["C", "G7"], t, 50, 0.5, (0, 2, 1, 2)); t += 8
    for rep in range(3):
        s.pad(2, ch_, t, 34); s.bass(3, ch_, t, 70, (0, 1, 2, 3))
        s.arp(1, ch_, t, 48, 1.0, (1, 2, 1, 2))
        s.drum(83, [0, 1, 2, 3], t, 16, 46); s.drum(83, [.5, 1.5, 2.5, 3.5], t, 16, 30)
        s.melody(4 if rep == 1 else 0, mel, t, 88 if rep != 1 else 78, 0 if rep != 1 else -1); t += 64
    s.pad(2, ["C"], t, 40); s.note(0, n("C6"), t, 3, 80); s.drum(83, [0, .5, 1], t, 1, 60)
    s.render("music_jinglebells.ogg")


def stille_nacht():
    """Weihnachten – „Stille Nacht“ (F. X. Gruber, 1818, gemeinfrei), Spieluhr und Streicher, 6/8."""
    s = Song(72, beats=3)  # 6/8 als 3 Viertel pro Takt, punktierte Viertel ~ 48
    s.prog(0, 10, 92, 60, 90)
    s.prog(1, 46, 84, 44, 80)   # Harfe
    s.prog(2, 48, 70, 84, 90)
    s.prog(3, 42, 70, 64, 80)
    # Notiert in Sechzehnteln (Takt = 12 Sechzehntel = 3 Viertel)
    mel_eighths = ("G4:3 A4:1 G4:2 E4:6 G4:3 A4:1 G4:2 E4:6 D5:4 D5:2 B4:6 C5:4 C5:2 G4:6 "
                   "A4:4 A4:2 C5:3 B4:1 A4:2 G4:3 A4:1 G4:2 E4:6 A4:4 A4:2 C5:3 B4:1 A4:2 G4:3 A4:1 G4:2 E4:6 "
                   "D5:4 D5:2 F5:3 D5:1 B4:2 C5:6 E5:6 C5:2 G4:2 E4:2 G4:3 F4:1 D4:2 C4:12")
    mel = [(p, d / 4) for p, d in parse_mel(mel_eighths)]  # Sechzehntel -> Viertel
    chords = ["C", "C", "G7", "C", "F", "C", "F", "C", "G7", "C", "G7", "C"]
    t = 0
    s.pad(2, ["C", "G"], t, 34); s.arp(1, ["C", "G"], t, 40, 0.5, (0, 1, 2, 1, 2, 1)); t += 6
    for rep, (ch, oc, v) in enumerate([(0, 0, 76), (3, -1, 70), (0, 1, 66)]):
        s.pad(2, chords, t, 32); s.arp(1, chords, t, 42, 0.5, (0, 1, 2, 1, 2, 1))
        s.bass(3 if rep != 1 else 2, chords, t, 46, (0,), 2)
        s.melody(ch, mel, t, v, oc); t += 3 * len(chords)
    s.pad(2, ["C"], t, 30); s.note(0, n("C6"), t, 3, 50)
    s.render("music_stillenacht.ogg")


# ---------------------------------------------------------------- Klangeffekte (musikalisch)
def sfx(name, program, notes, bpm=160, perc=None, vel=96, gain=1.0):
    s = Song(bpm)
    s.prog(0, program, 110, 64, 50)
    for p, st, d in notes:
        s.note(0, n(p), st, d, vel, human=False)
    for p, st in (perc or []):
        s.note(9, p, st, 0.3, vel - 10, human=False)
    s.render(name, tail=1.2, gain=gain)


def effects():
    sfx("levelup.wav", 61, [("C5", 0, .5), ("E5", .5, .5), ("G5", 1, .5), ("C6", 1.5, 2)], 170, [(49, 1.5)], 100)   # Blechbläser-Fanfare + Becken
    sfx("reward.wav", 9, [("E6", 0, .4), ("G6", .3, .4), ("C7", .6, .4), ("E7", .9, 1.2)], 190)                      # Glockenspiel-Funkeln
    sfx("coin.wav", 8, [("B6", 0, .3), ("E7", .3, 1.0)], 200, None, 100)                                          # Celesta-Münze
    sfx("event.wav", 60, [("G4", 0, 1), ("C5", 1, 1), ("G4", 2, 2)], 110, [(41, 0), (41, 1)], 96)                 # Horn-Signal
    sfx("alarm.wav", 60, [("A4", 0, .6), ("A4", .8, .6), ("D5", 1.6, 1.6)], 120, [(41, 0), (41, .8), (41, 1.6)], 104)
    sfx("success.wav", 46, [("G4", 0, .4), ("B4", .25, .4), ("D5", .5, .4), ("G5", .75, 1.4)], 150)                # Harfen-Glissando
    sfx("fail.wav", 33, [("E3", 0, .6), ("C3", .6, 1.4)], 110)                                                     # tiefer Bass „oh“
    sfx("bonus.wav", 11, [("C6", 0, .3), ("E6", .25, .3), ("G6", .5, .3), ("C7", .75, .3), ("E7", 1.0, 1.0)], 200)  # Vibraphon


if __name__ == "__main__":
    os.makedirs(OUT, exist_ok=True)
    which = sys.argv[1:] or ["music", "sfx"]
    if "music" in which:
        for f in (morgenwiese, dorfleben, abendfeuer, sternennacht, jingle_bells, stille_nacht):
            f()
    if "sfx" in which:
        effects()
