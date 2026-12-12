"""Generate original, royalty-free-for-project-use sound material; no external samples.
Outputs PCM WAV effects and a softly repeating original instrumental Ogg track.
Requires Python + NumPy and ffmpeg. Render is deterministic.
"""
import numpy as np, wave, subprocess
from pathlib import Path
out=Path(__file__).resolve().parents[1]/'assets'/'audio'
out.mkdir(exist_ok=True)
SR=24000
rng=np.random.default_rng(2841)
def time(n):return np.arange(int(SR*n))/SR
def tone(f,t):return np.sin(2*np.pi*f*t)
def filt(x,k=8):return np.convolve(x,np.ones(k)/k,'same')
def write(name,a):
 a=np.clip(a,-.99,.99)
 with wave.open(str(out/(name+'.wav')),'wb') as w:
  w.setnchannels(1);w.setsampwidth(2);w.setframerate(SR);w.writeframes((a*32767).astype('<i2').tobytes())
def impact(d=.23,f=110,noise=.65):
 t=time(d);n=rng.normal(0,1,len(t));return (noise*filt(n,4)+.5*tone(f,t))*np.exp(-t*22)*np.minimum(t*150,1)
def mix(dst,src,at,level=1):
 i=int(at*SR);l=min(len(src),len(dst)-i)
 if l>0:dst[i:i+l]+=src[:l]*level
# Axe strikes, a cracking trunk and a falling canopy.
a=np.zeros(len(time(1.65)))
for sec in [0,.32,.64]:mix(a,impact(.22,155,.7),sec,.75)
t=time(.68);n=filt(rng.normal(0,1,len(t)),7);mix(a,(n*.65+.3*tone(56,t))*np.sin(np.pi*t/.68)**1.2,.85,.8)
mix(a,impact(.34,73,.65),1.28,.75);write('chop',a)
a=np.zeros(len(time(.85)))
for sec in [0,.25,.48]:mix(a,impact(.20,410,.45),sec,.55)
write('mine',a)
a=np.zeros(len(time(.60)))
for sec,f in [(0,440),(.1,660),(.21,880)]:
 t=time(.38);mix(a,(tone(f,t)+.2*tone(f*2,t))*np.exp(-t*10)*np.minimum(t*90,1),sec,.22)
write('collect',a)
a=np.zeros(len(time(.66)))
for sec in [0,.17,.34]:mix(a,impact(.24,185,.3),sec,.52)
write('build',a)
t=time(.52);write('harvest',filt(rng.normal(0,1,len(t)),12)*np.sin(np.pi*t/.52)**2*.34+tone(523,t)*np.exp(-t*10)*.09)
t=time(.18);write('click',tone(640,t)*np.exp(-t*23)*np.minimum(t*100,1)*.15)
t=time(.8);write('fire',filt(rng.normal(0,1,len(t)),3)*np.exp(-t*5)*np.minimum(t*18,1)*.27+tone(110,t)*np.exp(-t*9)*.1)
t=time(1.12);a=(tone(62,t)*.16+tone(124,t)*.07+filt(rng.normal(0,1,len(t)),8)*.11)*np.minimum(t*7,1)*np.minimum((1.12-t)*6,1);write('factory',a)
# Original 48-second loop: warm open fifths, soft plucked melody, subtle air.
dur=48; a=np.zeros(len(time(dur)))
def midi(n):return 440*2**((n-69)/12)
def pluck(n,length=2.3):
 t=time(length);f=midi(n);return (tone(f,t)+.22*tone(2*f,t)+.08*tone(3*f,t))*np.exp(-t*2.8)*np.minimum(t*28,1)
chords=[[48,55,60,64],[45,52,57,60],[53,60,65,69],[43,50,55,59],[48,55,62,64],[45,52,57,64],[53,60,65,69],[43,50,55,62]]
mel=[[67,64,62,60],[64,69,67,64],[65,69,72,69],[67,62,59,62],[64,67,71,67],[69,64,60,64],[65,67,69,72],[71,67,62,60]]
for bar,ch in enumerate(chords):
 start=bar*6
 for j,n in enumerate(ch):
  t=time(6);env=np.minimum(t*.65,1)*np.minimum((6-t)*.55,1)
  mix(a,(tone(midi(n),t)+.14*tone(midi(n)*2.003,t))*env,start,.034)
  mix(a,pluck(n,3),start+j*.4,.055)
 for j,n in enumerate(mel[bar]):mix(a,pluck(n),start+.65+j*1.38,.085)
air=filt(rng.normal(0,1,len(a)),90);a+=air*.008
write('meadow',a)
subprocess.run(['ffmpeg','-v','error','-y','-i',str(out/'meadow.wav'),'-c:a','libvorbis','-q:a','3',str(out/'meadow.ogg')],check=True)
(out/'meadow.wav').unlink()
