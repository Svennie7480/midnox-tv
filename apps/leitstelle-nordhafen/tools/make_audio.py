#!/usr/bin/env python3
"""Original music and radio fallback. Local Flite voices; manually transcribed German.
Flite uses English-trained voices, so fallback pronunciation is approximate.
On Android, the app prefers an installed German system voice.
"""
import ctypes as C, subprocess, pathlib, tempfile, wave, array, random, math
root=pathlib.Path(__file__).resolve().parents[1]/"assets/audio";root.mkdir(exist_ok=True)
fl=C.CDLL("libflite.so.1",mode=C.RTLD_GLOBAL);fl.flite_init()
fl.flite_phones_to_speech.argtypes=[C.c_char_p,C.c_void_p,C.c_char_p];fl.flite_phones_to_speech.restype=C.c_float
voices={}
for name in ["slt","rms","awb"]:
 lib=C.CDLL("libflite_cmu_us_"+name+".so.1",mode=C.RTLD_GLOBAL)
 fn=getattr(lib,"register_cmu_us_"+name);fn.argtypes=[C.c_char_p];fn.restype=C.c_void_p
 voices[name]=(lib,fn(None))
# German approximated from the English phone inventory. Content is intentionally short.
clips={
"ready":("rms","f eh r k ey r s m ay s t er pau ay n z ah t s b ax r ay t"),
"traffic":("awb","l ay t sh t eh l ax k ah m ax n pau f eh r k ey r s sh t er r uh ng pau v iy r sh t ey ax n ih m sh t aw"),
"breakdown":("awb","l ay t sh t eh l ax pau t eh k n ih sh ax sh t er r uh ng pau f aa r t s oy k n ih k t ay n z ah t s b ax r ay t"),
"driver":("awb","l ay t sh t eh l ax pau f aa r er aw s f ah l pau b ih t ax eh r z ah t s"),
"surge":("awb","l ay t sh t eh l ax pau sh t ah r k er f aa r g ah s t ah n d r ah ng pau b ih t ax f eh r sh t eh r k ung".replace("ung","uh ng")),
"urgent":("awb","l ay t sh t eh l ax pau d r ih ng eh n t pau l aa g ax f eh r sh eh r f t z ih k pau b ih t ax uh n t er sh t uh t s uh ng"),
"dispatch_vm":("slt","f eh r k ey r s m ay s t er pau b ih t ax t s uh r ay n z ah t s sh t eh l ax pau l aa g ax p r iy f eh n"),
"enroute":("rms","f eh r sh t ah n d ax n pau b ih n aw f ah n f aa r t"),
"onsite_traffic":("rms","b ih n f ao r ao r t pau uh m l ay t uh ng m er k l ih k pau v ah r t ax aw f aw f t r aa k"),
"onsite_breakdown":("rms","b ih n f ao r ao r t pau f aa r t s oy k sh t ey t pau v eh r k sh t ah t eh r f ao r d er l ih k"),
"onsite_driver":("rms","b ih n f ao r ao r t pau eh r z ah t s f aa r er eh r f ao r d er l ih k"),
"onsite_surge":("rms","b ih n f ao r ao r t pau ay n sh t ay k m uh s g ax ao r d n eh t v eh r d ax n"),
"request":("slt","f eh r k ey r s m ay s t er pau b ih t ax l aa g ax b ax r ih k t"),
"report":("rms","b ih n f ao r ao r t pau v ah r t ax aw f aw f t r aa k"),
"approve":("slt","m aa s n aa m ax f r ay g ax g ey b ax n pau b ih t ax r uh k m eh l d uh ng"),
"working":("rms","f eh r sh t ah n d ax n pau m aa s n aa m ax l oy f t"),
"returning":("rms","ay n z ah t s ah p g ax sh l ao s ax n pau b ih n aw f r uh k f aa r t"),
"free":("rms","f eh r k ey r s m ay s t er v iy d er f r ay"),
"resolved":("awb","m eh l d uh ng eh r l ey d ih k t pau b ax t r iy p l oy f t v iy d er"),
"info":("slt","f aa r g ah s t ih n f ao r m aa t s iy ow n f eh r ah n l ah s t"),
"detour":("slt","uh m l ay t uh ng ih s t f r ay g ax g ey b ax n"),
"tech":("awb","v eh r k sh t ah t pau aw f t r aa k iy b er n ao m ax n pau t eh k n ih k uh n t er v ey k s"),
"driver_sent":("slt","eh r z ah t s f aa r er d ih s p ow n iy r t pau ah n k uh n f t ih n f uh n f m ih n uh t ax n"),
"extra":("awb","f eh r sh t eh r k uh ng iy b er n ih m t ay n z ah t s"),
"ack":("awb","l ay t sh t eh l ax pau f eh r sh t ah n d ax n"),
}
with tempfile.TemporaryDirectory() as td:
 for key,(voice,phones) in clips.items():
  f=pathlib.Path(td)/(key+".wav")
  dur=fl.flite_phones_to_speech(("pau "+phones+" pau").encode(),voices[voice][1],str(f).encode())
  if not f.exists() or dur<=0:raise RuntimeError(key)
  # Real narrowband, mild compression, mechanical radio bandwidth. Noise is added by player.
  subprocess.run(["ffmpeg","-v","error","-y","-i",str(f),"-af","highpass=f=380,lowpass=f=2750,acompressor=threshold=0.07:ratio=4:attack=4:release=90,volume=1.8,alimiter=limit=0.85","-ac","1","-ar","16000","-c:a","libopus","-b:a","16k",str(root/(key+".ogg"))],check=True)
 # Compose original dark ambient 32-second loop with softly pulsing bass, chords, and quiet percussion.
 rate=16000;duration=32;data=array.array("h");random.seed(81)
 notes=[(55,82.407,110,130.813),(48.999,73.416,97.999,123.471),(43.654,65.406,87.307,110),(48.999,73.416,97.999,123.471)]
 for i in range(rate*duration):
  t=i/rate;bar=int(t/8)%4;pos=t%8;env=min(1,pos/1.5,(8-pos)/1.5);freq=notes[bar]
  pulse=(0.5+0.5*math.sin(2*math.pi*t*2))**3
  bass=(math.sin(2*math.pi*freq[0]*t)+.24*math.sin(2*math.pi*freq[0]*2*t))*.095*(.45+.55*pulse)
  pad=sum(math.sin(2*math.pi*f*t+.22*math.sin(2*math.pi*.2*t)) for f in freq[1:])*.025
  a=t%0.5;kick=.055*math.exp(-a*27)*math.sin(2*math.pi*(68*a-22*a*a))
  tick=.017*math.exp(-(t%.25)*45)*(random.random()*2-1)
  fade=min(1,t/.12,(duration-t)/.12);v=(env*(bass+pad)+kick+tick)*fade
  data.append(int(max(-1,min(1,v))*32767))
 f=pathlib.Path(td)/"music.wav"
 with wave.open(str(f),"wb") as w:w.setparams((1,2,rate,0,"NONE","not compressed"));w.writeframes(data.tobytes())
 subprocess.run(["ffmpeg","-v","error","-y","-i",str(f),"-c:a","libopus","-b:a","22k",str(root/"music.ogg")],check=True)
