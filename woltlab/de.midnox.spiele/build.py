#!/usr/bin/env python3
"""Baut das WoltLab-Paket de.midnox.spiele (WSC 6.0) nach release/de.midnox.spiele.tar.
Die Spieldateien kommen frisch aus apps/<spiel>/assets plus web/spiele/web.js."""
import io, os, re, tarfile, xml.etree.ElementTree as ET
HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, '..', '..'))
GAMES = ['arcade', 'netz', 'leitstelle', 'pfote', 'zoo', 'musikquiz']

def add(tar, name, data):
    ti = tarfile.TarInfo(name.replace(os.sep, '/'))
    ti.size, ti.mtime, ti.mode, ti.uid, ti.gid, ti.uname, ti.gname = len(data), 1764806400, 0o644, 0, 0, '', ''
    tar.addfile(ti, io.BytesIO(data))

def make_tar(entries):
    buf = io.BytesIO()
    with tarfile.open(fileobj=buf, mode='w', format=tarfile.USTAR_FORMAT) as t:
        for name, data in sorted(entries.items()):
            name.encode('ascii')  # WoltLab-Tar: nur ASCII-Namen
            add(t, name, data)
    return buf.getvalue()

def read(p):
    with open(p, 'rb') as f: return f.read()

files = {}
for base, _, names in os.walk(os.path.join(HERE, 'files')):
    for n in names:
        p = os.path.join(base, n); files[os.path.relpath(p, os.path.join(HERE, 'files'))] = read(p)
files['midnox-spiele/web.js'] = read(os.path.join(ROOT, 'web/spiele/web.js'))
files['midnox-spiele/index.html'] = read(os.path.join(ROOT, 'web/spiele/index.html'))
for g in GAMES:
    src = os.path.join(ROOT, 'apps', g, 'assets')
    for base, _, names in os.walk(src):
        for n in names:
            if n == 'phone.html': continue
            p = os.path.join(base, n); rel = os.path.relpath(p, src); data = read(p)
            if rel == 'index.html':
                h = data.decode('utf-8')
                h = h.replace('<head>', '<head><link rel="icon" href="icon.png">', 1)
                h = h.replace('</body>', '<script src="../web.js" data-game="%s"></script>\n</body>' % g, 1)
                data = h.encode('utf-8')
            files['midnox-spiele/%s/%s' % (g, rel)] = data
    for img in ('banner.png', 'icon.png'):
        files['midnox-spiele/%s/%s' % (g, img)] = read(os.path.join(ROOT, 'apps', g, 'res/drawable-xhdpi', img))

templates = {n: read(os.path.join(HERE, 'templates', n)) for n in os.listdir(os.path.join(HERE, 'templates'))}
version = ET.parse(os.path.join(HERE, 'package.xml')).getroot().find('{http://www.woltlab.com}packageinformation/{http://www.woltlab.com}version').text
pkg = {
    'package.xml': read(os.path.join(HERE, 'package.xml')),
    'page.xml': read(os.path.join(HERE, 'page.xml')),
    'menuItem.xml': read(os.path.join(HERE, 'menuItem.xml')),
    'files.tar': make_tar(files),
    'templates.tar': make_tar(templates),
}
out = os.path.join(ROOT, 'release', 'de.midnox.spiele.tar')
with open(out, 'wb') as f: f.write(make_tar(pkg))
print('fertig:', out, 'Version', version, '·', len(files), 'Dateien,', round(os.path.getsize(out) / 1024), 'KB')
