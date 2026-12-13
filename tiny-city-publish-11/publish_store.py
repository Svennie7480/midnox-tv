"""Update only the existing native Tiny City beta and its APK, preserving other apps."""
import hashlib,json,pathlib,shutil,sys
store=pathlib.Path(sys.argv[1])
apk=pathlib.Path(sys.argv[2])
sha="edcbccdb0cfac823926ab94179867b057de2cbffca8060196a343cb65844b7a6"
oldsha="b00fa169d871903a6bb654b430d0a5d476b398c2c13c18561092c14587a5f1da"
def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest()
assert digest(apk)==sha
path=store/'store.json'
catalog=json.loads(path.read_text(encoding='utf-8'))
indices=[i for i,a in enumerate(catalog['apps']) if a['id']=='midnox-tiny-city-3d']
assert len(indices)==1
i=indices[0]
entry=catalog['apps'][i]
assert entry['pkg']=='de.midnox.tinycity3d'
assert entry['version'] in ('0.10.0','0.11.0')
out=store/'release'/'midnox-tiny-city-3d.apk'
assert out.is_file() and digest(out) in (oldsha,sha)
before=[a for j,a in enumerate(catalog['apps']) if j!=i]
entry.update({
 "name":"midnox Tiny City 2D (Beta)",
 "version":"0.11.0",
 "url":"https://raw.githubusercontent.com/Svennie7480/midnox-tv/main/release/midnox-tiny-city-3d.apk?v=0.11.0",
 "desc":"BETA 0.11.0 – Dorfleben: Freundschaften, Geschenke, Beziehungen, Hochzeit und Nachwuchs aller erwachsenen Paare mit gemeinsamem Wohnraum; Stammbaum, Charakterzüge, Fähigkeiten und Dorfchronik. Original illustrierte Gebäude-Innenräume, animierte Holzarbeit, Kochen, Schlafen und Tanzen. Vier Jahreszeiten, Regen, Schnee, Nebel, Händler und Dorffeste. Historisch abgestufte Lichtquellen: Fackel, Ölschale, Öl-Laterne und elektrische Straßenlampe. Frühere unpassende Laternen werden beim Laden automatisch ersetzt. Spielstände und Signatur bleiben erhalten; physische Gerätetests ausstehend."
})
assert [a for j,a in enumerate(catalog['apps']) if j!=i]==before
shutil.copyfile(apk,out)
assert digest(out)==sha
path.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+"\n",encoding='utf-8')
print("Prepared exact signed 0.11.0 APK and updated existing catalog entry")




