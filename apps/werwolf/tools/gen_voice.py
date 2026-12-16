#!/usr/bin/env python3
"""Nimmt alle Erzähler-Sätze von midnox Werwolf mit ElevenLabs auf (assets/voice/*.mp3).
Die Sätze kommen direkt aus assets/tv.html (const VOICE), Varianten werden zu <id>_1.mp3, <id>_2.mp3 …
Key & Stimme NUR über die Umgebung – niemals ins Repo schreiben:
  ELEVEN_KEY=... [ELEVEN_VOICE=<voice_id>] python3 tools/gen_voice.py [--force] [--list-voices]
"""
import json, os, pathlib, re, subprocess, sys, urllib.request

ROOT = pathlib.Path(__file__).resolve().parent.parent
OUT = ROOT / "assets" / "voice"
KEY = os.environ.get("ELEVEN_KEY", "")
VOICE = os.environ.get("ELEVEN_VOICE", "")
MODEL = os.environ.get("ELEVEN_MODEL", "eleven_multilingual_v2")

def lines():
    src = (ROOT / "assets" / "tv.html").read_text("utf-8")
    m = re.search(r"const VOICE = (\{.*?\n\});", src, re.S)
    js = "const VOICE = " + m.group(1) + "; process.stdout.write(JSON.stringify(VOICE));"
    d = json.loads(subprocess.check_output(["node", "-e", js]))
    out = {}
    for k, v in d.items():
        if isinstance(v, list):
            for i, t in enumerate(v): out["%s_%d" % (k, i + 1)] = t
        else: out[k] = v
    return out

def api(path, body=None):
    req = urllib.request.Request("https://api.elevenlabs.io" + path, data=json.dumps(body).encode() if body else None,
                                 method="POST" if body else "GET",
                                 headers={"xi-api-key": KEY, "Content-Type": "application/json"})
    with urllib.request.urlopen(req, timeout=90) as r: return r.read()

if __name__ == "__main__":
    if not KEY: sys.exit("ELEVEN_KEY fehlt")
    if "--list-voices" in sys.argv:
        for v in json.loads(api("/v1/voices"))["voices"]: print(v["voice_id"], v["name"], v.get("labels", {}))
        sys.exit()
    if not VOICE: sys.exit("ELEVEN_VOICE fehlt (Stimmen-ID, siehe --list-voices)")
    OUT.mkdir(parents=True, exist_ok=True)
    L = lines(); force = "--force" in sys.argv
    for k, t in L.items():
        f = OUT / (k + ".mp3")
        if f.exists() and not force: continue
        # ruhiger, tiefer Märchenerzähler: etwas mehr Stabilität, wenig Übertreibung
        mp3 = api("/v1/text-to-speech/%s?output_format=mp3_44100_128" % VOICE,
                  {"text": t, "model_id": MODEL, "voice_settings": {"stability": 0.55, "similarity_boost": 0.8, "style": 0.35, "use_speaker_boost": True}})
        f.write_bytes(mp3); print("✓", k, "–", t)
    print(len(L), "Sätze")
