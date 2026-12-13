"""Reconstruct the already-signed public APK, exactly, from the pinned previous signed public APK.
No signing key or secret is used. Reject all hash/length mismatches before publication.
"""
import hashlib,json,pathlib,struct,sys,zipfile
root=pathlib.Path(__file__).resolve().parent
recipe=json.loads((root/'recipe.json').read_text())
literal=b''.join(p.read_bytes() for p in sorted(root.glob('literal-*.bin')))
template=pathlib.Path(sys.argv[1])
output=pathlib.Path(sys.argv[2])
def sha(b): return hashlib.sha256(b).hexdigest()
assert sha(literal)==recipe['literal_sha256']
src=template.read_bytes()
assert sha(src)==recipe['template_sha256']
pos=0
with zipfile.ZipFile(template) as z,output.open('wb') as f:
    for segment in recipe['segments']:
        if 'literal' in segment:
            n=segment['literal']
            f.write(literal[pos:pos+n])
            pos+=n
        else:
            i=z.getinfo(segment['entry'])
            if segment['mode']=='raw':
                off=i.header_offset
                assert src[off:off+4]==b'PK\x03\x04'
                name_len,extra_len=struct.unpack_from('<HH',src,off+26)
                start=off+30+name_len+extra_len
                data=src[start:start+i.compress_size]
            elif segment['mode']=='stored':
                data=z.read(i)
            else:
                raise ValueError('Unknown recipe mode')
            assert len(data)==segment['length'] and sha(data)==segment['sha256']
            f.write(data)
assert pos==len(literal)
assert output.stat().st_size==recipe['apk_bytes']
assert sha(output.read_bytes())==recipe['apk_sha256']
with zipfile.ZipFile(output) as z: assert z.testzip() is None
print('Verified signed APK:',recipe['apk_sha256'], recipe['apk_bytes'])





