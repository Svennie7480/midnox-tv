"""Update only the existing native Tiny City beta and its APK, preserving other apps."""
import hashlib,json,pathlib,shutil,sys
store=pathlib.Path(sys.argv[1])
apk=pathlib.Path(sys.argv[2])
sha="df6f598b7ae7dddb149c67fffa2726876189030837a04b19b127f4a623b50972"
oldsha="00d6e4ceca089d997c068bdd6c225472c57e38f51921a31885923510714060ef"
def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest()
assert digest(apk)==sha
path=store/'store.json'
catalog=json.loads(path.read_text(encoding='utf-8'))
indices=[i for i,a in enumerate(catalog['apps']) if a['id']=='midnox-tiny-city-3d']
assert len(indices)==1
i=indices[0]
entry=catalog['apps'][i]
assert entry['pkg']=='de.midnox.tinycity3d'
assert entry['version'] in ('0.6.0','0.7.0')
out=store/'release'/'midnox-tiny-city-3d.apk'
assert out.is_file() and digest(out) in (oldsha,sha)
before=[a for j,a in enumerate(catalog['apps']) if j!=i]
entry.update({
 "name":"midnox Tiny City 2D (Beta)",
 "version":"0.7.0",
 "url":"https://raw.githubusercontent.com/Svennie7480/midnox-tv/main/release/midnox-tiny-city-3d.apk?v=0.7.0",
 "desc":"BETA 0.7.0 – Bodenkontakt statt Schweben: 32 neue gezeichnete Bewegungsphasen für Menschen und alle zehn Tierarten, wechselnde Bein- und Flügelpositionen, enge Kontaktschatten und 16 abwechslungsreiche Bewohnerlaute. Alle bisherigen Funktionen bleiben erhalten. Für Fire TV und Android-Tablets; gleiche Signatur und kompatible Spielstände. Physische Gerätetests ausstehend."
})
assert [a for j,a in enumerate(catalog['apps']) if j!=i]==before
shutil.copyfile(apk,out)
assert digest(out)==sha
path.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+"\n",encoding='utf-8')
print("Prepared exact signed 0.7.0 APK and updated existing catalog entry")
