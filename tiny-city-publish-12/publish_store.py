"""Update only the existing native Tiny City beta and its APK, preserving other apps."""
import hashlib,json,pathlib,shutil,sys
store=pathlib.Path(sys.argv[1])
apk=pathlib.Path(sys.argv[2])
sha="470e6d1fdf65dadecde851d9342053379181ddbf53a50a239738a2c40d44fccd"
oldsha="edcbccdb0cfac823926ab94179867b057de2cbffca8060196a343cb65844b7a6"
def digest(path): return hashlib.sha256(path.read_bytes()).hexdigest()
assert digest(apk)==sha
path=store/'store.json'
catalog=json.loads(path.read_text(encoding='utf-8'))
indices=[i for i,a in enumerate(catalog['apps']) if a['id']=='midnox-tiny-city-3d']
assert len(indices)==1
i=indices[0]
entry=catalog['apps'][i]
assert entry['pkg']=='de.midnox.tinycity3d'
assert entry['version'] in ('0.11.0','0.12.0')
out=store/'release'/'midnox-tiny-city-3d.apk'
assert out.is_file() and digest(out) in (oldsha,sha)
before=[a for j,a in enumerate(catalog['apps']) if j!=i]
entry.update({
 "name":"midnox Tiny City 2D (Beta)",
 "version":"0.12.0",
 "url":"https://raw.githubusercontent.com/Svennie7480/midnox-tv/main/release/midnox-tiny-city-3d.apk?v=0.12.0",
 "desc":"BETA 0.12.0 – Überleben und große Bauwerke: Nahrung, Hunger und dokumentierte Todesursache; neun epochengebundene Jagdwaffen, Wildschwein, Hirsch, Auerochse, Mammut und nachtaktive Eulen, Fledermäuse, Dachse und Igel. Automatische Liebe nach Entdeckung, verbesserte Lebensdauer und unabhängige Bewohner. Steinzeit-Grabfelder aus Holz und Stein mit 8 bis 64 Grabplätzen. Neun neue Gebäude, sechs davon auf 2×2 oder 3×3 Feldern, echte Bauzeit, Bauarbeiter, Baustellenfortschritt und speicherbare Bauaufträge. Freies Bauen bleibt hungerfrei. Bestehende Signatur und Spielstandmigration; physische Gerätetests ausstehend."
})
assert [a for j,a in enumerate(catalog['apps']) if j!=i]==before
shutil.copyfile(apk,out)
assert digest(out)==sha
path.write_text(json.dumps(catalog,ensure_ascii=False,indent=2)+"\n",encoding='utf-8')
print("Prepared exact signed 0.12.0 APK and updated existing catalog entry")





