#!/usr/bin/env python3
"""Amazon-Appstore-Ausgabe von midnox Tiny City aus dem fertigen Godot-Export erzeugen.

Fügt dem (bereits TV-gepatchten) APK hinzu:
  * classesN.dex mit de.midnox.shop.Shop/GodotShop und dem Amazon Appstore SDK
  * assets/shop.json (SKU, Notnagel-Preis) und assets/AppstoreAuthenticationKey.pem
  * im Manifest: <queries> für Amazon Appstore / App Tester und den IAP-ResponseReceiver

Aufruf: amazon_patch.py <in.apk> <classes.dex> <shop.json> <key.pem|-> <out.apk>
Vor zipalign und Signatur ausführen. Bricht ab, wenn die Manifest-Struktur unerwartet ist.
"""
import struct, sys, zipfile

P = lambda fmt, *a: struct.pack("<" + fmt, *a)
U = lambda fmt, b, o=0: struct.unpack_from("<" + fmt, b, o)
NONE = 0xffffffff
ATTR_IDS = {"name": 0x01010003, "permission": 0x01010006, "exported": 0x01010010}


def patch_manifest(b):
    assert U("HH", b) == (3, 8)
    chunks = []; off = 8
    while off < len(b):
        ty, h, n = U("HHI", b, off)
        assert n >= h >= 8 and off + n <= len(b)
        chunks.append((ty, b[off:off + n])); off += n
    ty, sp = chunks[0]; assert ty == 1
    _, head, _ = U("HHI", sp); count, styles, flags, start, style_start = U("5I", sp, 8)
    assert head == 28 and styles == 0 and flags == 0 and style_start == 0
    strings = []
    for i in range(count):
        p = start + U("I", sp, head + 4 * i)[0]
        n = U("H", sp, p)[0]; assert n < 32768
        strings.append(sp[p + 2:p + 2 + 2 * n].decode("utf-16le"))
    ty, rm = chunks[1]; assert ty == 0x180
    ids = list(U("I" * ((len(rm) - 8) // 4), rm, 8))

    def idx(s):
        if s not in strings: strings.append(s)
        return strings.index(s)
    android = idx("http://schemas.android.com/apk/res/android")
    attr_idx = {}
    for k, rid in ATTR_IDS.items():
        i = idx(k)
        if i < len(ids):
            assert ids[i] in (0, rid), (k, hex(ids[i]))
        else:
            ids += [0] * (i + 1 - len(ids))
        ids[i] = rid
        attr_idx[k] = i
    tags = {t: idx(t) for t in ("queries", "package", "receiver", "intent-filter", "action")}
    vals = {v: idx(v) for v in ("com.amazon.sdktestclient", "com.amazon.venezia", "com.amazon.device.iap.ResponseReceiver",
                                "com.amazon.inapp.purchasing.Permission.NOTIFY", "com.amazon.inapp.purchasing.NOTIFY")}
    assert "com.amazon.device.iap.ResponseReceiver" not in strings[:count], "Manifest ist bereits gepatcht"

    sdata = b""; offsets = []
    for s in strings:
        raw = s.encode("utf-16le"); offsets.append(len(sdata)); sdata += P("H", len(raw) // 2) + raw + b"\x00\x00"
    sdata += b"\x00" * ((-len(sdata)) % 4)
    st = 28 + 4 * len(strings)
    pool = P("HHI5I", 1, 28, st + len(sdata), len(strings), 0, 0, st, 0) + P("I" * len(offsets), *offsets) + sdata
    rmap = P("HHI", 0x180, 8, 8 + len(ids) * 4) + P("I" * len(ids), *ids)

    def a_str(k, v): return P("IIIHBBI", android, attr_idx[k], v, 8, 0, 3, v)
    def a_bool(k, v): return P("IIIHBBI", android, attr_idx[k], NONE, 8, 0, 0x12, NONE if v else 0)
    def elem(tag, attrs=()):
        attrs = sorted(attrs, key=lambda a: ids[U("I", a, 4)[0]])
        a = b"".join(attrs)
        return P("HHIIIIIHHHHHH", 0x102, 16, 36 + len(a), 1, NONE, NONE, tags[tag], 20, 20, len(attrs), 0, 0, 0) + a
    def end(tag): return P("HHIIII", 0x103, 16, 24, 1, NONE, NONE) + P("I", tags[tag])

    queries = (elem("queries")
               + elem("package", [a_str("name", vals["com.amazon.sdktestclient"])]) + end("package")
               + elem("package", [a_str("name", vals["com.amazon.venezia"])]) + end("package")
               + end("queries"))
    receiver = (elem("receiver", [a_str("name", vals["com.amazon.device.iap.ResponseReceiver"]), a_bool("exported", True),
                                  a_str("permission", vals["com.amazon.inapp.purchasing.Permission.NOTIFY"])])
                + elem("intent-filter")
                + elem("action", [a_str("name", vals["com.amazon.inapp.purchasing.NOTIFY"])]) + end("action")
                + end("intent-filter") + end("receiver"))

    out = [pool, rmap]; stack = []; q = r = 0
    for ty, c in chunks[2:]:
        if ty == 0x102:
            tag = strings[U("I", c, 20)[0]]
            if tag == "application" and stack == ["manifest"]:
                out.append(queries); q += 1
            stack.append(tag)
        elif ty == 0x103:
            tag = strings[U("I", c, 20)[0]]
            assert stack.pop() == tag
            if tag == "application" and stack == ["manifest"]:
                out.append(receiver); r += 1
        out.append(c)
    assert q == r == 1 and not stack
    body = b"".join(out)
    return P("HHI", 3, 8, 8 + len(body)) + body


def main():
    src, dex, shop, key, dst = sys.argv[1:]
    with zipfile.ZipFile(src) as z, zipfile.ZipFile(dst, "w") as out:
        names = z.namelist()
        n = 2
        while f"classes{n}.dex" in names: n += 1
        for info in z.infolist():
            if info.filename.startswith("META-INF/") and info.filename.upper().endswith((".RSA", ".DSA", ".SF", ".EC", ".MF")): continue
            data = z.read(info)
            if info.filename == "AndroidManifest.xml": data = patch_manifest(data)
            out.writestr(info, data)
        out.write(dex, f"classes{n}.dex", compress_type=zipfile.ZIP_DEFLATED)
        out.write(shop, "assets/shop.json", compress_type=zipfile.ZIP_DEFLATED)
        if key != "-": out.write(key, "assets/AppstoreAuthenticationKey.pem", compress_type=zipfile.ZIP_DEFLATED)
    print(f"Amazon-Ausgabe: classes{n}.dex, shop.json" + (", Appstore-Schlüssel" if key != "-" else " (OHNE Appstore-Schlüssel)"))


if __name__ == "__main__":
    main()
