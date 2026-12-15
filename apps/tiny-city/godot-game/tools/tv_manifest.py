#!/usr/bin/env python3
"""Add TV launcher metadata to the official Godot 4.7.2 prebuilt Android export.
No decompilation or code modifications. Fails closed if its expected template
structure differs. The branding image resource doubles as 320x180 TV banner.
Run before zipalign and signing. MIT project source.
"""
import io, struct, sys, zipfile
from PIL import Image
P = lambda fmt,*a: struct.pack("<"+fmt,*a)
U = lambda fmt,b,o=0: struct.unpack_from("<"+fmt,b,o)
NONE = 0xffffffff

def patch(b,package="de.midnox.tinycity3d"):
    assert U("HH",b)==(3,8)
    chunks=[]; off=8
    while off<len(b):
        ty,h,n=U("HHI",b,off)
        assert n>=h>=8 and off+n<=len(b)
        chunks.append((ty,b[off:off+n])); off+=n
    ty,sp=chunks[0]; assert ty==1
    _,head,_=U("HHI",sp); count,styles,flags,start,style_start=U("5I",sp,8)
    assert head==28 and styles==0 and flags==0 and style_start==0
    strings=[]
    for i in range(count):
        p=start+U("I",sp,head+4*i)[0]
        n=U("H",sp,p)[0]; assert n<32768
        strings.append(sp[p+2:p+2+2*n].decode("utf-16le"))
    def idx(s):
        if s not in strings: strings.append(s)
        return strings.index(s)
    android=idx("http://schemas.android.com/apk/res/android")
    name=idx("name"); required=idx("required")
    banner=idx("banner")
    authorities=idx("authorities")
    startup_provider=idx("androidx.startup.InitializationProvider")
    startup_auth=idx(package+".androidx-startup")
    names=[idx("android.hardware.touchscreen"),idx("android.hardware.faketouch"),idx("android.software.leanback")]
    leanback=idx("android.intent.category.LEANBACK_LAUNCHER")
    uses=idx("uses-feature"); intent=idx("intent-filter"); action=idx("action"); cat=idx("category")
    main=idx("android.intent.action.MAIN")
    sdata=b""; offsets=[]
    for s in strings:
        raw=s.encode("utf-16le"); offsets.append(len(sdata)); sdata+=P("H",len(raw)//2)+raw+b"\x00\x00"
    sdata+=b"\x00"*((-len(sdata))%4)
    start=28+4*len(strings)
    pool=P("HHI5I",1,28,start+len(sdata),len(strings),0,0,start,0)+P("I"*len(offsets),*offsets)+sdata
    ty,rm=chunks[1]; assert ty==0x180
    ids=list(U("I"*((len(rm)-8)//4),rm,8))
    assert ids[name]==0x01010003 and ids[required]==0x0101028e
    ids += [0]*(max(0,banner+1-len(ids)))
    ids[banner]=0x010103f2
    rmap=P("HHI",0x180,8,8+len(ids)*4)+P("I"*len(ids),*ids)
    def attr(i,kind,val,raw=NONE): return P("IIIHBBI",android,i,raw,8,0,kind,val)
    def string_attr(i,v): return attr(i,3,v,v)
    def elem(i,attrs=()):
        a=b"".join(attrs)
        return P("HHIIIIIHHHHHH",0x102,16,36+len(a),1,NONE,NONE,i,20,20,len(attrs),0,0,0)+a
    def end(i): return P("HHIIII",0x103,16,24,1,NONE,NONE)+P("I",i)
    def feature(n): return elem(uses,(string_attr(name,n),attr(required,0x12,0)))+end(uses)
    tv_filter=elem(intent)+elem(action,[string_attr(name,main)])+end(action)+elem(cat,[string_attr(name,leanback)])+end(cat)+end(intent)
    out=[pool,rmap]; features=tv=0; stack=[]
    for ty,c in chunks[2:]:
        if ty==0x102:
            node=U("I",c,20)[0]; tag=strings[node]
            if tag=="application":
                out.extend(feature(n) for n in names); features+=1
                start,sz,num,ididx,clsidx,styleidx=U("6H",c,24)
                assert start==sz==20 and ididx==clsidx==styleidx==0
                attrs=[c[36+i*20:56+i*20] for i in range(num)]
                # Existing official drawable resource; payload replaced below.
                attrs.append(attr(banner,1,0x7f06000f))
                attrs.sort(key=lambda a:ids[U("I",a,4)[0]])
                c=bytearray(c[:36]+b"".join(attrs))
                struct.pack_into("<I",c,4,len(c)); struct.pack_into("<H",c,28,len(attrs))
                c=bytes(c)
            # Godot's export can accidentally assign the FileProvider authority
            # to AndroidX Startup as well. Keep both provider authorities unique.
            if tag=="provider":
                start,sz,num,*_=U("6H",c,24)
                assert start==sz==20
                attrs=[c[36+i*20:56+i*20] for i in range(num)]
                if any(U("I",a,4)[0]==name and U("I",a,16)[0]==startup_provider for a in attrs):
                    attrs=[string_attr(authorities,startup_auth) if U("I",a,4)[0]==authorities else a for a in attrs]
                    c=c[:36]+b"".join(attrs)
            stack.append(tag)
        elif ty==0x103:
            tag=strings[U("I",c,20)[0]]
            assert stack.pop()==tag
            if tag=="activity-alias":
                out.append(tv_filter); tv+=1
        out.append(c)
    assert features==tv==1 and not stack
    body=b"".join(out)
    return P("HHI",3,8,8+len(body))+body

def main():
    src,template,banner,out=sys.argv[1:5]
    package=sys.argv[5] if len(sys.argv)>5 else "de.midnox.tinycity3d"
    image=Image.open(banner).convert("RGB").resize((320,180))
    buf=io.BytesIO(); image.save(buf,"WEBP",quality=92)
    with zipfile.ZipFile(src) as z, zipfile.ZipFile(template) as tpl, zipfile.ZipFile(out,"w") as dest:
        for info in z.infolist():
            if info.filename.startswith("META-INF/") and info.filename.upper().endswith((".RSA",".DSA",".SF",".EC")): continue
            if info.filename=="AndroidManifest.xml": payload=patch(z.read(info),package)
            elif info.filename=="res/drawable/splash_branding_image.webp": payload=buf.getvalue()
            else: payload=z.read(info)
            dest.writestr(info,payload)
        name="res/mipmap-anydpi-v26/themed_icon.xml"
        if name not in z.namelist(): dest.writestr(name,tpl.read(name),compress_type=zipfile.ZIP_DEFLATED)
if __name__=="__main__": main()
