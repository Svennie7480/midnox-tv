"""Update only the existing native Tiny City beta and its APK, preserving other apps."""
import hashlib,json,pathlib,shutil,sys
store=pathlib.Path(sys.argv[1])
apk=pathlib.Path(sys.argv[2])
sha="94233705e00f4f6bd60e989aaaf9c34cdc99bc685bffc5057a023477cbe3a24e"
oldsha="df6f598b7ae7dddb149c67fffa2726876189030837a04b19b127f4a623b50972"
def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest()
assert digest(apk)==sha
path=store/'store.json'
catalog=json.loads(path.read_text(encoding='utf-8'))
indices=[i for i,a in enumerate(catalog['apps']) if a['id']=='midnox-tiny-city-3d']
assert len(indices)==1
i=indices[0]
entry=catalog['apps'][i]
assert entry['pkg']=='de.midnox.tinycity3d'
assert entry['version'] in ('0.7.0','0.8.0')
out=store/'release'/'midnox-tiny-city-3d.apk'
assert out.is_file() and digest(out) in (oldsha,sha)
before=[a for j,a in enumerate(catalog['apps']) if j!=i]
entry.update({
 "name":"midnox Tiny City 2D (Beta)",
 "version":"0.8.0",
 "url":"https://raw.githubusercontent.com/Svennie7480/midnox-tv/main/release/midnox-tiny-city-3d.apk?v=0.8.0",
 "desc":"BETA 0.8.0 – Angeln mit Angelpose und Fischfang, Wasser schöpfen, Gemüsebeete gießen und ernten, Fische am Lagerfeuer braten. Animierte Wildtiere: Wolf, Wildschwein und Fuchs mit Geräuschen; Beobachten, Vertreiben und Schutz durch treue Hunde und Lagerfeuer. Keine Verletzungen oder Todesfälle durch Wildtiere, Besuche abschaltbar. Beete liegen auf der Bodenfläche, künstliche Pflanzenschatten entfernt. Alle bisherigen Funktionen, gleiche Signatur und kompatible Spielstände; physische Gerätetests ausstehend."
})
assert [a for j,a in enumerate(catalog['apps']) if j!=i]==before
shutil.copyfile(apk,out)
assert digest(out)==sha
path.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+"\n",encoding='utf-8')
print("Prepared exact signed 0.8.0 APK and updated existing catalog entry")

