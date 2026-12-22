#!/usr/bin/env python3
"""Original procedural music for the ABYSS pilot. No external samples."""
import math, random, wave, array, tempfile, subprocess
from pathlib import Path
out=Path(__file__).resolve().parents[1]/"assets/audio";out.mkdir(exist_ok=True)
for name,tense in [('depth',False),('pressure',True)]:
 rate=16000;duration=24;frames=array.array('h');rng=random.Random(920 if tense else 728)
 chords=[(43.654,65.406,87.307,138.591),(36.708,55,73.416,110),(41.203,61.735,82.407,123.471)]
 for i in range(rate*duration):
  t=i/rate;phase=t%8;env=min(1,phase/1.6,(8-phase)/1.6);f=chords[int(t/8)%3]
  pad=sum(math.sin(2*math.pi*z*t+.38*math.sin(2*math.pi*.16*t)) for z in f)*.037
  sub=math.sin(2*math.pi*f[0]*t)*(.075 if tense else .055)
  beat=t%(.75 if tense else 1.5);heartbeat=math.sin(2*math.pi*53*beat)*math.exp(-beat*23)*(.065 if tense else .018)
  pingT=t%6;ping=math.sin(2*math.pi*(520*pingT-8*pingT*pingT))*math.exp(-pingT*6)*(.015 if tense else .032)
  rumble=math.sin(2*math.pi*17*t+.6*math.sin(t))*0.013 + (rng.random()*2-1)*.006
  fade=min(1,t/.5,(duration-t)/.5);v=(env*(pad+sub)+heartbeat+ping+rumble)*fade
  frames.append(int(max(-1,min(1,v))*32767))
 frames.byteswap() if __import__('sys').byteorder=='big' else None
 with tempfile.NamedTemporaryFile(suffix='.wav') as tmp:
  with wave.open(tmp.name,'wb') as w:w.setparams((1,2,rate,0,'NONE','not compressed'));w.writeframes(frames.tobytes())
  subprocess.run(['ffmpeg','-v','error','-y','-i',tmp.name,'-c:a','libopus','-b:a','18k',str(out/(name+'.ogg'))],check=True)
