"""Original synthesized music and effects for MIDNOX Escape. No external samples."""
from pathlib import Path
import wave
import subprocess
import numpy as np

OUT = Path(__file__).resolve().parents[1] / "audio"
OUT.mkdir(exist_ok=True)
RATE = 44100
RNG = np.random.default_rng(42)

def note(hz, duration, kind="bell"):
    t = np.arange(round(duration * RATE)) / RATE
    if kind == "pad":
        envelope = np.sin(np.pi * np.minimum(t/duration, 1))**1.2
        return envelope * (np.sin(2*np.pi*hz*t) + .21*np.sin(2*np.pi*2*hz*t) + .13*np.sin(2*np.pi*hz*1.002*t))
    envelope = np.minimum(1, t/.012) * np.exp(-3.9*t/duration) * np.minimum(1, (duration-t)/.04)
    return envelope * (np.sin(2*np.pi*hz*t) + .33*np.sin(2*np.pi*hz*2*t) + .13*np.sin(2*np.pi*hz*3.01*t))

def add(a, t, s, pan=0, gain=1):
    i=round(t*RATE)
    n=min(len(s),len(a)-i)
    if n>0:
        a[i:i+n,0]+=s[:n]*gain*np.sqrt((1-pan)/2)
        a[i:i+n,1]+=s[:n]*gain*np.sqrt((1+pan)/2)

def pcm(a, peak):
    return (np.clip(a/(np.max(np.abs(a)) or 1)*peak,-1,1)*32767).astype("<i2").tobytes()

def effect(name, duration, tones, metallic=False):
    a=np.zeros((round(duration*RATE),2))
    for start,hz,length,gain in tones:
        add(a,start,note(hz,length),0,gain)
    if metallic:
        t=np.arange(round(.18*RATE))/RATE
        noise=RNG.normal(0,1,len(t))
        noise=np.diff(noise,prepend=0)
        add(a,0,noise*np.exp(-28*t)*np.minimum(t/.006,1),-.22,.10)
    with wave.open(str(OUT/(name+".wav")),"wb") as f:
        f.setparams((2,2,RATE,0,"NONE","not compressed"))
        f.writeframes(pcm(a,.76))
effect("nav",.11,[(0,660,.10,.7)])
effect("click",.19,[(0,395,.16,.8),(.025,796,.11,.3)],True)
effect("find",.78,[(0,440,.48,.8),(.14,659,.56,.65),(.32,880,.45,.48)],True)
effect("unlock",1.0,[(0,120,.16,.85),(.16,220,.23,.5),(.3,440,.55,.7),(.47,659,.5,.6)],True)
effect("fail",.62,[(0,220,.32,.8),(.19,164,.40,.8)])
effect("hint",.70,[(0,587,.40,.8),(.18,784,.5,.55)])
effect("test",.90,[(0,523,.35,.8),(.24,659,.35,.8),(.48,784,.40,.8)])
effect("win",1.7,[(0,262,.9,.7),(.15,330,.9,.7),(.3,392,1,.8),(.5,523,1.15,.8),(.65,659,.95,.5)])
# Mechanical interaction effects, original synthesis (no sampled sounds).
effect("gear",.23,[(0,124,.09,.9),(.045,230,.12,.6),(.10,164,.12,.4)],True)
effect("assemble",.56,[(0,180,.15,.8),(.1,290,.2,.6),(.24,520,.32,.4)],True)
duration=.68
t=np.arange(round(duration*RATE))/RATE
noise=np.convolve(RNG.normal(0,1,len(t)),np.ones(35)/35,mode="same")
scrape=(np.sin(2*np.pi*(78*t+27*t*t))*.12+noise*.38)*np.sin(np.pi*t/duration)**1.4
a=np.zeros((len(t),2))
add(a,0,scrape,-.12,1)
add(a,.51,note(112,.17),.2,.20)
with wave.open(str(OUT/"slide.wav"),"wb") as f:
    f.setparams((2,2,RATE,0,"NONE","not compressed"))
    f.writeframes(pcm(a,.62))
# Original 48-second, 8-bar ambient score. Soft pads, bells and low strings.
length=48
music=np.zeros((length*RATE,2))
chords=[(110,130.81,164.81,196),(87.31,130.81,174.61,220),(98,146.83,196,246.94),(82.41,123.47,164.81,207.65),
        (110,146.83,164.81,220),(87.31,130.81,174.61,261.63),(98,146.83,196,293.66),(110,130.81,164.81,220)]
for bar,chord in enumerate(chords):
    for j,hz in enumerate(chord):
        add(music,bar*6,note(hz,6,"pad"),(-.48+j*.32),.37 if j==0 else .18)
    for j,index in enumerate([2,3,1,3]):
        hz=chord[index]*2
        at=bar*6+.5+j*1.25
        bell=note(hz,1.6)
        add(music,at,bell,(-.35 if j%2==0 else .35),.26)
        add(music,at+.23,bell,.65 if j%2==0 else -.65,.065)
# Fade ends to zero for a click-free loop.
fade=np.linspace(0,1,RATE//2)
music[:len(fade)]*=fade[:,None]; music[-len(fade):]*=fade[::-1,None]
subprocess.run(["ffmpeg","-v","error","-y","-f","s16le","-ar",str(RATE),"-ac","2","-i","pipe:0","-c:a","libvorbis","-q:a","4",str(OUT/"music.ogg")], input=pcm(music,.84),check=True)
