"""Holt Künstler und Alben von Deezer für eine Musikrichtung.
Aufruf: python3 build_genre.py <id>  (liest tools/genres/<id>.py, schreibt assets/js/genres/<id>_kuenstler.js)
Hörproben holt die App live."""
import json, re, time, urllib.request, urllib.parse, sys, os
GENRE = sys.argv[1] if len(sys.argv) > 1 else 'deutschrap'
sys.path.insert(0, os.path.join(os.path.dirname(os.path.abspath(__file__)), 'genres')); A = __import__(GENRE).A
def get(u):
    for i in range(5):
        try: return json.load(urllib.request.urlopen(u, timeout=15))
        except Exception: time.sleep(1.5)
    raise RuntimeError(u)
def clean(t): return re.sub(r'\s*[\(\[].*?(edition|deluxe|version|remaster|bonus|premium|limited|box|ltd|special|explicit).*?[\)\]]', '', t, flags=re.I).strip()
out = []
for name, q, tags in A:
    if isinstance(q, int): a = get('https://api.deezer.com/artist/%d' % q)
    else:
        r = get('https://api.deezer.com/search/artist?limit=8&q=' + urllib.parse.quote(q or name))['data']
        exact = [x for x in r if x['name'].lower() == name.lower()]
        a = sorted(exact or r, key=lambda x: -x['nb_fan'])[0]
    alb = get('https://api.deezer.com/artist/%d/albums?limit=100' % a['id'])['data']
    seen, albums = set(), []
    for x in sorted(alb, key=lambda x: x.get('release_date', '9999')):
        if x.get('record_type') != 'album': continue
        t = clean(x['title']); k = re.sub(r'[^a-z0-9]', '', t.lower())
        if not k or k in seen or 'live' in t.lower().split() or 'instrumental' in t.lower(): continue
        seen.add(k); albums.append([t, int(x['release_date'][:4]), x['cover_medium']])
    out.append({'id': a['id'], 'n': name if name != 'Beginner' else 'Beginner', 'pic': a['picture_medium'], 'fans': a['nb_fan'], 't': tags.split(), 'al': albums[:12]})
    print('%-22s %-8d alben=%d  %s' % (name, a['id'], len(albums), ', '.join('%s %d' % (t, y) for t, y, _ in albums[:4])))
    time.sleep(0.2)
dst = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'js', 'genres', GENRE + '_kuenstler.js')
os.makedirs(os.path.dirname(dst), exist_ok=True)
with open(dst, 'w') as f:
    f.write('// Automatisch erzeugt aus der Deezer-API (tools/build_genre.py %s) – nicht von Hand ändern\nGENRE_BY(%r).artists = ' % (GENRE, GENRE) + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n')
print('geschrieben:', dst, len(out), 'Künstler')
