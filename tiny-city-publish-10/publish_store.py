"""Update only the existing native Tiny City beta and its APK, preserving other apps."""
import hashlib,json,pathlib,shutil,sys
store=pathlib.Path(sys.argv[1])
apk=pathlib.Path(sys.argv[2])
sha="b00fa169d871903a6bb654b430d0a5d476b398c2c13c18561092c14587a5f1da"
oldsha="485c2589bf52cb9f1d9fe07eafea65d16a65e86721e7400d54656f89ca3794e9"
def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest()
assert digest(apk)==sha
path=store/'store.json'
catalog=json.loads(path.read_text(encoding='utf-8'))
indices=[i for i,a in enumerate(catalog['apps']) if a['id']=='midnox-tiny-city-3d']
assert len(indices)==1
i=indices[0]
entry=catalog['apps'][i]
assert entry['pkg']=='de.midnox.tinycity3d'
assert entry['version'] in ('0.9.0','0.10.0')
out=store/'release'/'midnox-tiny-city-3d.apk'
assert out.is_file() and digest(out) in (oldsha,sha)
before=[a for j,a in enumerate(catalog['apps']) if j!=i]
entry.update({
 "name":"midnox Tiny City 2D (Beta)",
 "version":"0.10.0",
 "url":"https://raw.githubusercontent.com/Svennie7480/midnox-tv/main/release/midnox-tiny-city-3d.apk?v=0.10.0",
 "desc":"BETA 0.10.0 – Weich geschwungene Flussufer, detailreiche Grasflächen, Farne, Schilf und Moossteine. 11 ausbaubare Gebäudetypen mit neuen Illustrationen, mehr Schlafplätzen, höherer Produktion, Ernte und Lagerkapazität. Sechs Dekorationen (Holzbank, Laterne, Blumenkasten, Holzstapel, Vogeltränke, Blumenbeet), stimmungsvoller Tag-Nacht-Wechsel mit sanftem Licht und Glühwürmchen; festes Tageslicht oder Nacht einstellbar. Drei zusätzliche Aufgaben, vier neue Errungenschaften. Bestehende Funktionen, Spielstände und Signatur bleiben erhalten; physische Gerätetests ausstehend."
})
assert [a for j,a in enumerate(catalog['apps']) if j!=i]==before
shutil.copyfile(apk,out)
assert digest(out)==sha
path.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+"\n",encoding='utf-8')
print("Prepared exact signed 0.10.0 APK and updated existing catalog entry")



