"""Pin the Store URL to the commit containing the already verified APK."""
import json,pathlib,re,sys
p=pathlib.Path(sys.argv[1]); raw=p.read_text(encoding="utf-8")
commit=sys.argv[2]
assert re.fullmatch(r"[0-9a-f]{40}",commit)
a=next(a for a in json.loads(raw)["apps"] if a["id"]=="midnox-tiny-city-3d")
assert a["version"]=="0.14.0" and a["pkg"]=="de.midnox.tinycity3d"
old=a["url"]
url=f"https://raw.githubusercontent.com/Svennie7480/midnox-tv/{commit}/release/midnox-tiny-city-3d.apk"
assert raw.count(old)==1
p.write_text(raw.replace(old,url),encoding="utf-8")





