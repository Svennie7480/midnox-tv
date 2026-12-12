"""Update only the existing native Tiny City beta and its APK, preserving other apps."""
import hashlib,json,pathlib,shutil,sys
store=pathlib.Path(sys.argv[1])
apk=pathlib.Path(sys.argv[2])
sha="00d6e4ceca089d997c068bdd6c225472c57e38f51921a31885923510714060ef"
oldsha="f7e863e133942578569a54f85f6e11478d19edceffe620be357cdeff8093db16"
def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest()
assert digest(apk)==sha
path=store/'store.json'
catalog=json.loads(path.read_text(encoding='utf-8'))
indices=[i for i,a in enumerate(catalog['apps']) if a['id']=='midnox-tiny-city-3d']
assert len(indices)==1
i=indices[0]
entry=catalog['apps'][i]
assert entry['pkg']=='de.midnox.tinycity3d'
assert entry['version'] in ('0.5.0','0.6.0')
out=store/'release'/'midnox-tiny-city-3d.apk'
assert out.is_file() and digest(out) in (oldsha,sha)
before=[a for j,a in enumerate(catalog['apps']) if j!=i]
entry.update({
 "name":"midnox Tiny City 2D (Beta)",
 "version":"0.6.0",
 "url":"https://raw.githubusercontent.com/Svennie7480/midnox-tv/main/release/midnox-tiny-city-3d.apk?v=0.6.0",
 "desc":"BETA 0.6.0 – Lebendige 2D-Welt: Bewohner und Tiere laufen, Tiere können ohne Gehege entlaufen, trainierte Hunde bleiben ohne Zaun. Holzzäune, sichere Tierplätze, lustige Bewohnerlaute, sichtbare romantische Umarmung mit Herzen bei Nachwuchs. Alle bisherigen Familien-, Höhlen-, Epochen-, Bau-, Pflanzen-, Forschungs- und Produktionsfunktionen. Für Fire TV und Android-Tablets; kompatible Spielstände und gleiche Signatur. Physische Gerätetests ausstehend."
})
assert [a for j,a in enumerate(catalog['apps']) if j!=i]==before
shutil.copyfile(apk,out)
assert digest(out)==sha
path.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+"\n",encoding='utf-8')
print("Prepared exact signed 0.6.0 APK and updated existing catalog entry")
