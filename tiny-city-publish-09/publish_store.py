"""Update only the existing native Tiny City beta and its APK, preserving other apps."""
import hashlib,json,pathlib,shutil,sys
store=pathlib.Path(sys.argv[1])
apk=pathlib.Path(sys.argv[2])
sha="485c2589bf52cb9f1d9fe07eafea65d16a65e86721e7400d54656f89ca3794e9"
oldsha="94233705e00f4f6bd60e989aaaf9c34cdc99bc685bffc5057a023477cbe3a24e"
def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest()
assert digest(apk)==sha
path=store/'store.json'
catalog=json.loads(path.read_text(encoding='utf-8'))
indices=[i for i,a in enumerate(catalog['apps']) if a['id']=='midnox-tiny-city-3d']
assert len(indices)==1
i=indices[0]
entry=catalog['apps'][i]
assert entry['pkg']=='de.midnox.tinycity3d'
assert entry['version'] in ('0.8.0','0.9.0')
out=store/'release'/'midnox-tiny-city-3d.apk'
assert out.is_file() and digest(out) in (oldsha,sha)
before=[a for j,a in enumerate(catalog['apps']) if j!=i]
entry.update({
 "name":"midnox Tiny City 2D (Beta)",
 "version":"0.9.0",
 "url":"https://raw.githubusercontent.com/Svennie7480/midnox-tv/main/release/midnox-tiny-city-3d.apk?v=0.9.0",
 "desc":"BETA 0.9.0 – Individuell auswählbare Dorfbewohner mit Namen, Alter, Stimmung und Berufen (Holz, Stein, Ernte, Fischen), Siedler einladen, Kinder, Senioren und natürliche Lebensdauer. Friedhof mit dauerhaftem Gedenkbuch und Nachfolge des Gründers. 15 Aufgaben mit Belohnungen, 8 neue Pflanzen, 4 animierte Insekten, weitere Bewohnerillustrationen; Lebensdauer abschaltbar. Vorherige Funktionen, gleiche Signatur und kompatible Spielstände; physische Gerätetests ausstehend."
})
assert [a for j,a in enumerate(catalog['apps']) if j!=i]==before
shutil.copyfile(apk,out)
assert digest(out)==sha
path.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+"\n",encoding='utf-8')
print("Prepared exact signed 0.9.0 APK and updated existing catalog entry")


