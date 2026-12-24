#!/usr/bin/env python3
"""Render only the new chapter 2 dialogue, with the established five ElevenLabs voices."""
import argparse, json, os, pathlib, re, subprocess, urllib.parse
import render_elevenlabs as base

def lines():
    raw = subprocess.check_output(
        ["node", "-e", "console.log(JSON.stringify(require('./assets/chapter-data').SCENES))"],
        cwd=base.ROOT, text=True)
    return [(f"{scene}_{i}", line["speaker"], line["text"])
            for scene, data in json.loads(raw).items() for i, line in enumerate(data["lines"])]

def manifest(out, mapping):
    p = out / "assets/chapter_pack.js"
    p.parent.mkdir(parents=True, exist_ok=True)
    p.write_text("window.AbyssChapterPack=" + json.dumps(
        {"source": "elevenlabs" if mapping else "subtitles", "voices": mapping},
        separators=(",", ":")) + ";\n", encoding="utf-8")

def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--out", type=pathlib.Path, required=True)
    parser.add_argument("--generate", action="store_true")
    args = parser.parse_args()
    clips = lines()
    count = sum(len(text) for _, _, text in clips)
    if len(clips) != 36 or count > 6200 or any(role not in base.ROLES for _, role, _ in clips):
        raise RuntimeError("Unexpected chapter scope")
    print(f"Chapter 2: {len(clips)} lines, {count} characters; prior assets untouched.", flush=True)
    if not args.generate:
        return
    key = os.environ.get("ELEVENLABS_API_KEY", "").strip()
    if not key:
        raise RuntimeError("The existing GitHub ElevenLabs secret is required.")
    ids = {role: os.environ.get("ELEVENLABS_" + role.upper() + "_VOICE_ID", "").strip()
           for role in base.ROLES}
    if not all(re.fullmatch(r"[A-Za-z0-9_-]{10,100}", v) for v in ids.values()) or len(set(ids.values())) != 5:
        raise RuntimeError("Five distinct established voice variables required; no substitutes.")
    out = args.out.resolve()
    audio = out / "assets/audio"
    audio.mkdir(parents=True, exist_ok=True)
    mapping = {}
    try:
        for ident, role, text in clips:
            name = "voice_chapter_" + ident + ".ogg"
            target = audio / name
            if base.duration(target) <= .25:
                _, stability, style = base.ROLES[role]
                payload = {"text": text, "model_id": "eleven_multilingual_v2",
                           "voice_settings": {"stability": stability, "similarity_boost": .75,
                                              "style": style, "use_speaker_boost": True}}
                b, _ = base.request(key, "/v1/text-to-speech/" + urllib.parse.quote(ids[role], safe="")
                                    + "?output_format=mp3_44100_128", payload)
                filt = "highpass=f=85,lowpass=f=7000,loudnorm=I=-19:TP=-2:LRA=11"
                if role == "control":
                    filt = "highpass=f=380,lowpass=f=2900,acompressor=threshold=0.07:ratio=4,loudnorm=I=-19:TP=-2:LRA=11"
                elif role == "echo":
                    filt = "highpass=f=170,lowpass=f=4200,acompressor=threshold=0.09:ratio=2.5,loudnorm=I=-19:TP=-2:LRA=11"
                base.encode(b, target, filt)
            mapping[ident] = name
            manifest(out, mapping)
            print("Chapter clip:", ident, flush=True)
    finally:
        manifest(out, mapping)

if __name__ == "__main__":
    main()
