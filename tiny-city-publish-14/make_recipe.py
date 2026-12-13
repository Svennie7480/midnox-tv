import hashlib,json,zipfile,struct,sys,pathlib
final_path=pathlib.Path(sys.argv[1]); template_path=pathlib.Path(sys.argv[2]); out=pathlib.Path(sys.argv[3])
f=final_path.read_bytes(); t=template_path.read_bytes()
def sha(b): return hashlib.sha256(b).hexdigest()
def payload(b,i):
 off=i.header_offset; assert b[off:off+4]==b'PK\x03\x04'
 name,extra=struct.unpack_from('<HH',b,off+26); pos=off+30+name+extra
 return pos,b[pos:pos+i.compress_size]
segments=[]; literals=bytearray(); offset=0; reused=0
with zipfile.ZipFile(final_path) as a,zipfile.ZipFile(template_path) as b:
 for i in sorted(a.infolist(),key=lambda i:i.header_offset):
  pos,data=payload(f,i)
  if i.filename not in b.namelist(): continue
  j=b.getinfo(i.filename)
  if i.CRC!=j.CRC or i.file_size!=j.file_size:continue
  _,src=payload(t,j)
  mode='raw' if src==data else None
  if mode is None and i.compress_type==0 and b.read(j)==data: mode='stored'
  if mode is None: continue
  if pos>offset:
   segments.append({'literal':pos-offset}); literals.extend(f[offset:pos])
  segments.append({'entry':i.filename,'mode':mode,'length':len(data),'sha256':sha(data)})
  reused+=len(data); offset=pos+len(data)
 if offset<len(f):segments.append({'literal':len(f)-offset});literals.extend(f[offset:])
recipe={'template_sha256':sha(t),'apk_sha256':sha(f),'apk_bytes':len(f),'literal_sha256':sha(literals),'segments':segments}
(out/'recipe.json').write_text(json.dumps(recipe,separators=(',',':')))
(out/'literal.bin').write_bytes(literals)
print('APK',len(f),'reused',reused,'literal',len(literals),'SHA256',sha(f))





