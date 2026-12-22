#!/usr/bin/env python3
"""Original procedural cinematic sound design for ABYSS. No external samples."""
import math,random,wave,array,tempfile,subprocess
from pathlib import Path
out=Path(__file__).resolve().parents[1]/"assets/audio";out.mkdir(exist_ok=True)
rate=22050
# One continuous ambience for each location and a deliberate transition cue.
specs={
"amb_station":(12, "outside"),"amb_bridge":(12,"bridge"),"amb_corridor":(12,"corridor"),"amb_organism":(12,"organism"),
"amb_lab":(12,"lab"),"amb_reactor":(12,"reactor"),"amb_dock":(12,"dock"),"amb_surface":(12,"surface"),
"sfx_signal":(2.8,"signal"),"sfx_blackout":(3.2,"blackout"),"sfx_door":(3.4,"door"),"sfx_contact":(4.0,"contact"),"sfx_radio":(2.4,"radio"),"sfx_dock":(4.0,"undock"),"sfx_ascent":(4.0,"ascent"),"sfx_warning":(2.8,"warning")
}
def chirp(t,f0,f1,d):
 return math.sin(2*math.pi*(f0*t+(f1-f0)*t*t/(2*d)))
for n,(dur,kind) in specs.items():
 rng=random.Random(sum(map(ord,n))*131); buf=array.array('h');low=mid=slow=0
 for i in range(round(rate*dur)):
  t=i/rate;w=rng.uniform(-1,1);low=.985*low+.015*w;mid=.84*mid+.16*w;slow=.9992*slow+.0008*w
  band=mid-low;dark=low-slow;wavelet=math.sin(2*math.pi*.30*t)
  if n.startswith("amb_"):
   hum=lambda f:math.sin(2*math.pi*f*t+.4*math.sin(2*math.pi*.12*t))
   throb=(.62+.38*math.sin(2*math.pi*.28*t))
   if kind=="outside":v=.26*dark+.09*slow+hum(31)*.036*throb+hum(56)*.012
   elif kind=="bridge":v=.05*band+.08*dark+.024*hum(62)+.012*hum(124)+.009*hum(210)*wavelet
   elif kind=="corridor":v=.14*band+.18*dark+.02*hum(42)+.01*hum(106)*throb
   elif kind=="organism":v=.18*dark+.022*hum(53)+.029*math.sin(2*math.pi*(290*t+6*math.sin(t/2)))*throb
   elif kind=="lab":v=.06*band+.014*hum(80)+.018*hum(350)*(.4+.6*throb)+.16*dark
   elif kind=="reactor":v=.08*band+.06*hum(42)*throb+.03*hum(84)+.015*hum(126)+.15*dark
   elif kind=="dock":v=.18*dark+.034*hum(48)*throb+.01*hum(145)+.02*band
   else:v=.18*band+.21*dark+.02*hum(57)*throb
   env=min(1,t/.35,(dur-t)/.35);v*=env
  else:
   if kind=="signal":
    v=0
    for j,d in enumerate([0,.68,1.36]):
     a=t-d
     if a>=0:v+=.115*chirp(a,475+j*18,550+j*20,.6)*math.exp(-a*7)
    v+=.03*dark
   elif kind=="blackout":
    a=max(0,t-.17);v=.21*math.exp(-a*4)*chirp(a,118,25,2.1)+.16*band*math.exp(-a*3)+.09*dark*math.exp(-a*1.1)
   elif kind=="door":
    v=.18*band*math.sin(math.pi*min(1,t/dur))+.07*chirp(t,71,35,dur)*math.sin(math.pi*t/dur)
    for d in [0.2,2.67]:
     a=t-d
     if a>=0:v+=.23*dark*math.exp(-a*12)+.07*math.sin(2*math.pi*94*a)*math.exp(-a*17)
   elif kind=="contact":
    v=.07*chirp(t,105,260,dur)*math.sin(math.pi*t/dur)+.055*math.sin(2*math.pi*(420*t-19*t*t))*math.sin(math.pi*t/dur)+.065*dark
   elif kind=="radio":
    v=.12*band*(.4+.6*math.sin(t*7)**2)*math.exp(-t*1.7)
    for d in [.04,1.76]:
     a=t-d
     if a>=0:v+=.08*math.sin(2*math.pi*870*a)*math.exp(-a*16)
   elif kind=="undock":v=.10*chirp(t,45,91,dur)*math.sin(math.pi*t/dur)+.13*dark*math.sin(math.pi*t/dur)+.055*band
   elif kind=="ascent":v=.06*chirp(t,64,100,dur)*math.sin(math.pi*t/dur)+.10*band*math.sin(math.pi*t/dur)+.055*dark
   else:
    a=t%.86;v=.075*chirp(a,280,230,.86)*math.exp(-a*7)+.035*dark
   v*=min(1,t/.035,(dur-t)/.17)
  buf.append(int(max(-1,min(1,v))*32767))
 if __import__('sys').byteorder=='big':buf.byteswap()
 with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
  with wave.open(tmp.name,'wb') as f:f.setparams((1,2,rate,0,'NONE','not compressed'));f.writeframes(buf.tobytes())
  subprocess.run(['ffmpeg','-v','error','-y','-i',tmp.name,'-af','volume=2,alimiter=limit=0.85','-c:a','libopus','-b:a','18k',str(out/(n+'.ogg'))],check=True)
 print(n)
