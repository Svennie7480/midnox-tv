"""Update only the existing native Tiny City beta and its APK, preserving other apps."""
import hashlib,json,pathlib,shutil,sys
store=pathlib.Path(sys.argv[1])
apk=pathlib.Path(sys.argv[2])
sha="f7e863e133942578569a54f85f6e11478d19edceffe620be357cdeff8093db16"
oldsha="c05b0288c313ee93f426a35d30f2aca801d5eb8369034daf403425bb44995fc0"
def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest()
assert digest(apk)==sha
path=store/'store.json'
catalog=json.loads(path.read_text(encoding='utf-8'))
indices=[i for i,a in enumerate(catalog['apps']) if a['id']=='midnox-tiny-city-3d']
assert len(indices)==1
i=indices[0]
entry=catalog['apps'][i]
assert entry['pkg']=='de.midnox.tinycity3d'
assert entry['version'] in ('0.4.0','0.5.0')
out=store/'release'/'midnox-tiny-city-3d.apk'
assert out.is_file() and digest(out) in (oldsha,sha)
before=[a for j,a in enumerate(catalog['apps']) if j!=i]
entry.update({
 "name":"midnox Tiny City 2D (Beta)",
 "version":"0.5.0",
 "url":"https://raw.githubusercontent.com/Svennie7480/midnox-tv/main/release/midnox-tiny-city-3d.apk?v=0.5.0",
 "desc":"BETA 0.5.0 – Familienleben: Partnerin, Beziehung, Kinder, Geburt, Heranwachsen und eigener Wohnraum. Natürliche bewohnbare Höhlen, Schlafplätze und Voraussetzungen für Nachwuchs. Zurück-Taste für Fire TV korrigiert, fest sichtbarer Zurück-Knopf. Illustrierte 2D-Welt, 9 Epochen, freies Bauen, Tiere, Pflanzen, Produktion, Forschung, Musik. Gleiche Paket-ID und Signatur, bestehende Spielstände werden übernommen. Android 7.0+ (API 24), ARM 32/64 Bit. Physische Gerätetests ausstehend."
})
assert [a for j,a in enumerate(catalog['apps']) if j!=i]==before
shutil.copyfile(apk,out)
assert digest(out)==sha
path.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+"\n",encoding='utf-8')
print("Prepared exact signed 0.5.0 APK and updated existing catalog entry")
