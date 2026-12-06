import json, re, time, urllib.request, urllib.parse, sys
sys.path.insert(0, __file__.rsplit('/', 1)[0]); from artists import A
def get(u):
    for i in range(4):
        try: return json.load(urllib.request.urlopen(u, timeout=15))
        except Exception as e: time.sleep(1.5)
    raise RuntimeError(u)
out = []
for name, q, tags in A:
    r = get('https://api.deezer.com/search/artist?limit=8&q=' + urllib.parse.quote(q or name))['data']
    exact = [a for a in r if a['name'].lower() == name.lower()]
    cand = sorted(exact or r, key=lambda a: -a['nb_fan'])
    a = cand[0]
    top = get('https://api.deezer.com/artist/%d/top?limit=5' % a['id'])['data']
    print('%-24s -> %-24s id=%-9d fans=%-8d top: %s' % (name, a['name'], a['id'], a['nb_fan'], ' | '.join(t['title'] for t in top[:3])))
    out.append(dict(q=name, id=a['id'], name=a['name'], fans=a['nb_fan'], pic=a['picture_medium'], tags=tags, alts=[(x['name'], x['id'], x['nb_fan']) for x in cand[1:3]]))
    time.sleep(0.25)
json.dump(out, open('/tmp/rq_artists.json', 'w'), ensure_ascii=False, indent=1)
