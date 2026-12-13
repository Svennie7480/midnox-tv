"""Update only the existing native Tiny City beta and its APK, preserving other apps."""
import hashlib,json,pathlib,shutil,sys
store=pathlib.Path(sys.argv[1])
apk=pathlib.Path(sys.argv[2])
sha="dec4ee06f158ffad6af9d31e8879741950eb9951d8aee086083b3ca266259fcf"
oldsha="3d197e8cff731d5cbd39cbf425ec141150ccaf7242872b186efa68b976baa953"
def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest()
assert digest(apk)==sha
path=store/'store.json'
catalog=json.loads(path.read_text(encoding='utf-8'))
indices=[i for i,a in enumerate(catalog['apps']) if a['id']=='midnox-tiny-city-3d']
assert len(indices)==1
i=indices[0]
entry=catalog['apps'][i]
assert entry['pkg']=='de.midnox.tinycity3d'
assert entry['version'] in ('0.13.0','0.14.0')
out=store/'release'/'midnox-tiny-city-3d.apk'
assert out.is_file() and digest(out) in (oldsha,sha)
before=[a for j,a in enumerate(catalog['apps']) if j!=i]
entry.update({
 "name":"midnox Tiny City 2D (Beta)",
 "version":"0.14.0",
 "url":"https://raw.githubusercontent.com/Svennie7480/midnox-tv/main/release/midnox-tiny-city-3d.apk?v=0.14.0",
 "desc":"BETA 0.14.0 – Bergbau und Höhlen: drei begehbare Ebenen mit Entdeckungsnebel, 11 endlichen Vorkommen, Fledermäusen, Höhlenwasser und archäologischen Funden. Sechs Bergbauwerkzeuge, Höhlenfackel, Bergarbeiter und wählbare Förderziele; sechs neue Gebäude, 12 Produktionsrezepte für Rohstoffe und Metalle, 9 neue Technologien (insgesamt 63), 8 Aufgaben und 40 Errungenschaften. Originale Illustrationen, bestehende Signatur und Spielstandmigration. Fire TV und Tablet; physische Gerätetests ausstehend."
})
assert [a for j,a in enumerate(catalog['apps']) if j!=i]==before
shutil.copyfile(apk,out)
assert digest(out)==sha
path.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+"\n",encoding='utf-8')
print("Prepared exact signed 0.14.0 APK and updated existing catalog entry")





