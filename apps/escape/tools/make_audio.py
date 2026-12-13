"""Generate original synthesized, royalty-free effects for MIDNOX Escape."""
import math, wave, random, struct
from pathlib import Path
OUT=Path(__file__).resolve().parents[1]/"audio"; OUT.mkdir(exist_ok=True)
RATE=22050
def save(name,dur,signal):
    with wave.open(str(OUT/(name+".wav")),"wb") as f:
        f.setparams((1,2,RATE,0,"NONE","not compressed"))
        f.writeframes(b"".join(struct.pack("<h",int(max(-1,min(1,signal(i/RATE)))*32767)) for i in range(int(RATE*dur))))
def effect(name,tones,dur,vol=.23):
    def sig(t):
        a=0
        for start,hz,length in tones:
            u=t-start
            if 0<=u<length:
                env=min(1,u/.008)*max(0,1-u/length)**2
                a+=env*(math.sin(2*math.pi*hz*u)+.25*math.sin(2*math.pi*hz*2*u))*vol
        return a
    save(name,dur,sig)
effect("click",[(0,440,.13)],.15,.12)
effect("find",[(0,392,.3),(.10,587,.4),(.22,784,.45)],.7)
effect("unlock",[(0,180,.16),(.16,330,.3),(.26,494,.4),(.4,659,.5)],.95)
effect("fail",[(0,196,.22),(.17,147,.38)],.6,.15)
effect("hint",[(0,523,.4),(.13,440,.4)],.6)
effect("win",[(0,262,.65),(.14,330,.7),(.28,392,.7),(.48,523,1.15)],1.65)
# Loop with frequencies that complete integer cycles in 8 seconds.
save("ambience",8,lambda t:.025*(math.sin(2*math.pi*55*t)+.5*math.sin(2*math.pi*82.5*t)+.25*math.sin(2*math.pi*110*t))*(.7+.3*math.cos(2*math.pi*t/8)))
