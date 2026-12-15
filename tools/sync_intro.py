#!/usr/bin/env python3
"""Verteilt das midnox.de-Intro (apps/common/MidnoxIntro.java.in + Logo) auf alle Java-Apps.

- schreibt src/de/midnox/common/MidnoxIntro.java in jede App mit AndroidManifest.xml
- ruft MidnoxIntro.show(this) direkt nach super.onCreate(...) der Start-Activity auf (idempotent)
Aufruf: python3 tools/sync_intro.py [app ...]
"""
import base64, os, re, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
COMMON = os.path.join(ROOT, "apps", "common")
CALL = "de.midnox.common.MidnoxIntro.show(this);"


def launcher_activity(manifest: str) -> str:
    s = open(manifest, encoding="utf-8").read()
    pkg = re.search(r'package="([^"]+)"', s).group(1)
    for m in re.finditer(r'<activity\b[^>]*?(?:/>|>.*?</activity>)', s, re.S):
        blk = m.group(0)
        if "android.intent.category.LAUNCHER" in blk or "LEANBACK_LAUNCHER" in blk:
            n = re.search(r'android:name="([^"]+)"', blk).group(1)
            return pkg + n if n.startswith(".") else n
    raise SystemExit("keine Start-Activity in " + manifest)


def main(apps):
    logo = base64.b64encode(open(os.path.join(COMMON, "midnox_logo.png"), "rb").read()).decode()
    java = open(os.path.join(COMMON, "MidnoxIntro.java.in"), encoding="utf-8").read().replace("@@LOGO@@", logo)
    apps_dir = os.path.join(ROOT, "apps")
    names = apps or sorted(d for d in os.listdir(apps_dir) if os.path.isfile(os.path.join(apps_dir, d, "AndroidManifest.xml")))
    for name in names:
        app = os.path.join(apps_dir, name)
        dst = os.path.join(app, "src", "de", "midnox", "common")
        os.makedirs(dst, exist_ok=True)
        open(os.path.join(dst, "MidnoxIntro.java"), "w", encoding="utf-8").write(java)
        cls = launcher_activity(os.path.join(app, "AndroidManifest.xml"))
        src = os.path.join(app, "src", *cls.split(".")) + ".java"
        s = open(src, encoding="utf-8").read()
        if CALL in s:
            print(f"{name}: schon eingebaut")
            continue
        m = re.search(r'^([ \t]*)super\.onCreate\([^)]*\);[ \t]*$', s, re.M)
        if not m:
            raise SystemExit(f"{name}: super.onCreate nicht gefunden in {src}")
        s = s[:m.end()] + "\n" + m.group(1) + CALL + s[m.end():]
        open(src, "w", encoding="utf-8").write(s)
        print(f"{name}: Intro in {cls}")


if __name__ == "__main__":
    main(sys.argv[1:])
