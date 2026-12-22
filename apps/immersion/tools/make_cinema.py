#!/usr/bin/env python3
"""Original, sample-free midnox soundtrack and UI sound design. Stereo, midrange-rich, normalized for small TV speakers."""
import numpy as np, math, subprocess, tempfile, pathlib, wave
OUT=pathlib.Path(__file__).resolve().parents[1]/'assets/audio';SR=32000

def note(m):return 440*2**((m-69)/12)
def render(name,seconds,bpm,progression,mode):
 rng=np.random.default_rng(sum(map(ord,name)));t=np.arange(int(SR*seconds))/SR; y=np.zeros((len(t),2));beat=60/bpm
 def add(at,dur,f,vol,pan=0,kind='pad'):
  start=int(at*SR);n=min(len(t)-start,int(dur*SR));
  if n<=0:return
  x=np.arange(n)/SR;attack=min(.14,dur*.08);release=min(.55,dur*.22);env=np.minimum(1,x/max(.01,attack))*np.minimum(1,(dur-x)/max(.01,release));ph=2*np.pi*f*x
  if kind=='pluck':a=(np.sin(ph)+.45*np.sin(2*ph)+.23*np.sin(3*ph))*np.exp(-x*4.5)*np.minimum(1,x/.015)
  elif kind=='pulse':a=(np.sin(ph)+.25*np.sin(ph*2)+.18*np.sin(ph*3))*np.exp(-x*8)*np.minimum(1,x/.015)
  elif kind=='lead':a=(np.sin(ph+.25*np.sin(2*np.pi*4.2*x))+.20*np.sin(2*ph))*env
  else:a=(np.sin(ph)+.24*np.sin(2*ph)+.12*np.sin(3*ph)+.20*np.sin(ph*1.003))*env
  y[start:start+n,0]+=a*vol*(1-pan*.45);y[start:start+n,1]+=a*vol*(1+pan*.45)
 def hit(at,vol,hard=False):
  start=int(at*SR);n=min(len(t)-start,int(.7*SR));
  if n<=0:return
  x=np.arange(n)/SR;a=(np.sin(2*np.pi*(78*x-32*x*x))+.38*np.sin(2*np.pi*156*x))*np.exp(-x*10)*np.minimum(1,x/.006);a+=rng.normal(0,.35 if hard else .16,n)*np.exp(-x*35);y[start:start+n]+=a[:,None]*vol
 bars=math.ceil(seconds/(4*beat));
 for b in range(bars):
  root,third,fifth,top=progression[b%len(progression)];at=b*4*beat
  for i,m in enumerate([root,third,fifth,top]):add(at,4*beat,note(m),(.040 if mode=='danger' else .052),[-.7,.3,-.25,.65][i])
  for k in range(8):
   m=[root, fifth, third, top, root+12, fifth, third, top][k];add(at+k*beat/2,beat*.68,note(m+12),.065 if mode=='danger' else .040,(-1)**k*.65,'pluck')
  for k in range(4):
   if mode in ('danger','escape') or k in (0,2):add(at+k*beat,beat*.70,note(root-12),.145 if mode in ('danger','escape') else .09,0,'pulse');hit(at+k*beat,.14 if mode in ('danger','escape') else .055,mode=='escape')
  if mode in ('calm','mystery','ending'):
   for k,m in enumerate([top,third+12,fifth+12,root+12]):add(at+k*beat,beat*.9,note(m),.056,(-1)**k*.25,'lead')
  elif mode=='danger':add(at+2*beat,2*beat,note(top+12),.05,.2,'lead')
  else:
   for k,m in enumerate([fifth+12,top,third+12,top+12]):add(at+k*beat,beat*.82,note(m),.075,(-1)**k*.45,'lead')
 fade=np.minimum(1,t/.35)*np.minimum(1,(seconds-t)/.55);y*=fade[:,None];write(name,y,-17)

def write(name,y,loud):
 y=np.asarray(y,dtype=float);y=np.clip(y,-1,1);y*=.93/max(.93,np.abs(y).max());data=(np.clip(y,-1,1)*32767).astype('<i2')
 with tempfile.NamedTemporaryFile(suffix='.wav') as f:
  with wave.open(f.name,'wb') as w:w.setparams((2,2,SR,0,'NONE','not compressed'));w.writeframes(data.tobytes())
  subprocess.run(['ffmpeg','-v','error','-y','-i',f.name,'-af',f'loudnorm=I={loud}:TP=-2:LRA=7,aresample=32000','-c:a','libmp3lame','-b:a','64k',str(OUT/(name+'.mp3'))],check=True)

P=[(50,53,57,62),(46,50,53,57),(48,51,55,60),(45,48,52,57)]
render('score_title',24,80,P,'calm');render('score_mystery',24,94,[(50,53,57,60),(49,53,56,61),(46,50,53,58),(45,48,52,57)],'mystery');render('score_crisis',24,120,P,'danger');render('score_escape',24,128,[(50,53,57,62),(46,50,53,58),(48,52,55,60),(45,48,52,57)],'escape');render('score_resolve',24,80,[(50,54,57,62),(47,50,54,59),(43,47,50,55),(45,49,52,57)],'ending');render('score_dread',20,74,[(48,51,54,59),(47,50,53,58),(46,49,52,57),(45,48,51,57)],'danger')
for name,secs in [('confirm',.35),('error',.64),('tick',.22),('impact',1.8),('pulse',2.1),('success',1.6),('reveal',2.5),('breach',2.8)]:
 rng=np.random.default_rng(sum(map(ord,name)));t=np.arange(int(SR*secs))/SR;env=np.minimum(1,t/.012)*np.exp(-t*(4 if secs>1 else 8));a=np.zeros_like(t)
 if name in ('confirm','success','reveal'):
  for k,f in enumerate([330,440,554,660] if name!='confirm' else [440,660]):
   x=np.maximum(0,t-k*secs/5);a+=np.where(t>=k*secs/5,np.sin(2*np.pi*f*x)*np.exp(-x*4)*np.minimum(1,x/.015),0)*.20
 elif name in ('impact','breach'):
  a=(np.sin(2*np.pi*(105*t-14*t*t))*.35+rng.normal(0,.21,len(t)))*env
  if name=='breach':a+=.12*np.sin(2*np.pi*(240*t+30*t*t))*np.sin(t*7)**2*env
 else:
  a=(np.sin(2*np.pi*(220*t-25*t*t))+.3*np.sin(2*np.pi*440*t))*env*.23
  if name=='pulse':a*=.5+.5*np.cos(t*18)
 y=np.stack([a,np.roll(a,int(SR*.007))],axis=1);write('fx_'+name,y,-19)
print('CINEMA AUDIO PASS: 6 original scores, 8 new action cues')
