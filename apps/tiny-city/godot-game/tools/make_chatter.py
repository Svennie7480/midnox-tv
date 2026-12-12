"""Original synthetic, non-verbal little village voices. No recordings or libraries."""
import math, random, wave, pathlib
import numpy as np
root=pathlib.Path(__file__).resolve().parent.parent/'audio'
rate=22050
def syllable(duration, pitch, end_pitch, formants, seed):
    t=np.arange(int(rate*duration))/rate; rng=np.random.default_rng(seed)
    f=np.linspace(pitch,end_pitch,t.size)*(1+.025*np.sin(2*np.pi*10*t))
    phase=2*np.pi*np.cumsum(f)/rate
    a=np.zeros_like(t)
    for n in range(1,16):
        hz=n*(pitch+end_pitch)/2
        weights=sum(np.exp(-.5*((hz-r)/b)**2)*v for r,b,v in formants)
        a+=(.07+weights)*np.sin(n*phase+rng.uniform(-.2,.2))/(n**.40)
    env=np.sin(np.pi*np.clip(t/duration,0,1))**1.35
    a=(a+.027*rng.normal(size=t.size))*env
    return a/(max(np.max(np.abs(a)),.1))
def render(name, segments):
    parts=[]
    for i,(dur,p1,p2,form) in enumerate(segments):
        parts.append(syllable(dur,p1,p2,form,i+len(name)*4))
        parts.append(np.zeros(int(rate*.045)))
    a=np.concatenate(parts); a*=.42/(max(np.max(np.abs(a)),.1))
    with wave.open(str(root/(name+'.wav')),'wb') as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(rate);w.writeframes((a*32767).astype('<i2').tobytes())
o=[(480,125,1),(1000,180,.7),(2450,230,.25)]
a=[(680,130,1),(1320,160,.7),(2600,240,.35)]
e=[(340,100,1),(1750,240,.8),(2600,280,.25)]
render('chatter_1',[(.17,205,258,o),(.16,258,188,a),(.17,190,225,e)])
render('chatter_2',[(.12,320,410,e),(.12,380,345,e),(.14,375,300,a)])
render('chatter_3',[(.22,180,140,o),(.19,150,232,a)])
render('chatter_4',[(.16,305,380,a),(.23,380,230,o)])
# Gentle nonverbal phrases with different pitch, timbre, and rhythm.
u=[(290,95,1),(780,155,.8),(2250,250,.18)]
m=[(220,120,1),(610,170,.60),(1300,280,.14)]
i=[(280,110,.8),(2150,250,1),(2900,250,.33)]
# chuckles, pondering, surprise, contented murmurs and little greetings
render('chatter_5',[(.09,262,205,a),(.10,280,217,a),(.15,240,176,o)])
render('chatter_6',[(.4,128,146,m),(.12,140,115,u)])
render('chatter_7',[(.11,260,440,i),(.28,435,255,o)])
render('chatter_8',[(.12,170,200,u),(.15,205,175,a),(.10,182,236,e),(.16,220,162,o)])
render('chatter_9',[(.32,345,290,m),(.21,288,250,u)])
render('chatter_10',[(.1,390,450,i),(.10,433,370,e),(.12,410,310,i),(.10,350,275,a)])
render('chatter_11',[(.19,146,214,o),(.28,215,122,u)])
render('chatter_12',[(.10,289,320,m),(.12,300,340,e),(.16,320,260,a),(.08,280,220,o)])
render('chatter_13',[(.20,198,276,e),(.14,276,320,i),(.18,315,195,o)])
render('chatter_14',[(.09,151,131,a),(.09,153,134,a),(.09,164,140,a),(.17,170,116,m)])
render('chatter_15',[(.21,355,430,u),(.13,430,351,i),(.13,354,290,m)])
render('chatter_16',[(.15,221,177,e),(.19,177,239,m),(.22,235,165,o)])
