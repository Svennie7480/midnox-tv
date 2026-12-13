#!/usr/bin/env python3
"""Update only the Escape item, preserving all other apps and requiring an APK URL."""
import json, sys
from pathlib import Path
path=Path(sys.argv[1]); version,url=sys.argv[2:4]
data=json.loads(path.read_text())
entry={"id":"midnox-escape","name":"midnox Escape (Beta)","cat":"midnox","pkg":"de.midnox.escape","url":url,"version":version,"desc":"Escape Room für Fire TV und Tablet. Löse die Geheimnisse der verschlossenen Sternwarte: untersuche Gegenstände, knacke Schlösser, kombiniere Hinweise und entkomme. Mit Atmosphäre, Soundeffekten, Inventar, Hilfen und automatischem Spielstand. Kostenlos und ohne Zeitdruck. Beta."}
apps=data["apps"]
matches=[i for i,a in enumerate(apps) if a["id"]==entry["id"]]
if len(matches)>1:raise SystemExit("Duplicate store id")
if matches:
    old=apps[matches[0]]
    if old["pkg"]!=entry["pkg"]:raise SystemExit("Package name has changed")
    def ver(s):return tuple(int(x) for x in s.split("."))
    if ver(old["version"])>ver(version):raise SystemExit("Refusing earlier version")
    apps[matches[0]]=entry
else:apps.append(entry)
path.write_text(json.dumps(data,ensure_ascii=False,indent=2)+"\n")
