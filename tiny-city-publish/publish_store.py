"""Add the tested 3D beta as its own app, preserving every existing catalog item."""
import hashlib,json,pathlib,shutil,sys
store=pathlib.Path(sys.argv[1])
apk=pathlib.Path(sys.argv[2])
sha="879fddf871f14a5b39b3beac506d7e3a4c0514985b3dbfb27d248fcd77d8a317"
assert hashlib.sha256(apk.read_bytes()).hexdigest()==sha
entry={
 "id":"midnox-tiny-city-3d",
 "name":"midnox Tiny City 3D (Beta)",
 "cat":"midnox",
 "pkg":"de.midnox.tinycity3d",
 "url":"https://raw.githubusercontent.com/Svennie7480/midnox-tv/main/release/midnox-tiny-city-3d.apk",
 "version":"0.3.0",
 "desc":"BETA 0.3.0 – Native Godot-3D-Version: Landschaft, Häuser, Fabriken, Tiere, 9 Epochen, Forschung, Pflanzenzucht und freies Bauen. Mit Musik und Geräuschen. Fire-TV-Fernbedienung und Android-Touchsteuerung. Separate Test-App; bisherige 2D-Beta und deren Spielstand bleiben erhalten. Benötigt Android 7.0 (API 24) oder neuer und OpenGL ES 3.0; ARM 32/64 Bit. Gerätetests stehen noch aus."
}
path=store/'store.json'
catalog=json.loads(path.read_text(encoding='utf-8'))
existing=[a for a in catalog['apps'] if a['id']==entry['id']]
if existing and existing!=[entry]:
 raise RuntimeError('A different 3D entry already exists; refusing to overwrite')
before=[a for a in catalog['apps'] if a['id']!=entry['id']]
if not existing:
 old=next((i for i,a in enumerate(catalog['apps']) if a['id']=='midnox-tiny-city'),len(catalog['apps'])-1)
 catalog['apps'].insert(old+1,entry)
items=[a for a in catalog['apps'] if a['id']!=entry['id']]
assert items==before
path.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+"\n",encoding='utf-8')
out=store/'release'/'midnox-tiny-city-3d.apk'
out.parent.mkdir(exist_ok=True)
if out.exists() and hashlib.sha256(out.read_bytes()).hexdigest()!=sha:
 raise RuntimeError('A different 3D APK already exists; refusing to overwrite')
shutil.copyfile(apk,out)
assert hashlib.sha256(out.read_bytes()).hexdigest()==sha
print('Prepared catalog and signed APK')
