"""Update only the existing native Tiny City beta and its APK, preserving other apps."""
import hashlib,json,pathlib,shutil,sys
store=pathlib.Path(sys.argv[1])
apk=pathlib.Path(sys.argv[2])
sha="c05b0288c313ee93f426a35d30f2aca801d5eb8369034daf403425bb44995fc0"
oldsha="879fddf871f14a5b39b3beac506d7e3a4c0514985b3dbfb27d248fcd77d8a317"
def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest()
assert digest(apk)==sha
path=store/'store.json'
catalog=json.loads(path.read_text(encoding='utf-8'))
indices=[i for i,a in enumerate(catalog['apps']) if a['id']=='midnox-tiny-city-3d']
assert len(indices)==1
i=indices[0]
entry=catalog['apps'][i]
assert entry['pkg']=='de.midnox.tinycity3d'
assert entry['version'] in ('0.3.0','0.4.0')
out=store/'release'/'midnox-tiny-city-3d.apk'
assert out.is_file() and digest(out) in (oldsha,sha)
before=[a for j,a in enumerate(catalog['apps']) if j!=i]
entry.update({
 "name":"midnox Tiny City 2D (Beta)",
 "version":"0.4.0",
 "url":"https://raw.githubusercontent.com/Svennie7480/midnox-tv/main/release/midnox-tiny-city-3d.apk?v=0.4.0",
 "desc":"BETA 0.4.0 – Liebevoll illustrierte isometrische 2D-Welt in Godot: natürliche Farben, gemalte Bäume, Gebäude, Pflanzen und Tiere, fließende Kamerabewegung und lebendige Details. 9 Epochen, Errungenschaften, Forschung, Fabriken, Tiertraining und Zucht, Pflanzenkreuzung, Handel und freies Bauen ohne Geld. Musik und Geräusche. Fire-TV-Fernbedienung und Touch. Update der nativen 3D-Beta mit gleicher Paket-ID und Spielstand. Android 7.0+ (API 24), ARM 32/64 Bit. Physische Gerätetests ausstehend."
})
assert [a for j,a in enumerate(catalog['apps']) if j!=i]==before
shutil.copyfile(apk,out)
assert digest(out)==sha
path.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+"\n",encoding='utf-8')
print("Prepared exact signed 0.4.0 APK and updated existing catalog entry")
