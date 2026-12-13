"""Original procedural outdoor effects, using only generated sound samples."""
from pathlib import Path
import numpy as np,wave
p=Path(__file__).resolve().parent.parent/'audio'; rate=22050
rng=np.random.default_rng(872)
def save(name,a):
    a=a/(max(.001,np.max(abs(a))))*.38
    with wave.open(str(p/(name+'.wav')),'wb') as w:
        w.setnchannels(1);w.setsampwidth(2);w.setframerate(rate);w.writeframes((a*32767).astype('<i2').tobytes())
def splash(length,drops):
    t=np.arange(int(rate*length))/rate
    a=np.zeros_like(t)
    for at,fr in drops:
        tr=t-at; active=tr>=0; u=np.maximum(0,tr)
        a+=active*(.23*rng.normal(size=len(t))*np.exp(-u*25)+.7*np.sin(2*np.pi*(fr*u-100*u*u))*np.exp(-u*20))
    return a
save('splash',splash(.45,[(0,390),(.04,590),(.09,510),(.19,750)]))
save('catch',splash(.65,[(0,430),(.08,570),(.17,760),(.31,520),(.34,680)]))
t=np.arange(int(rate*.65))/rate
a=np.zeros_like(t)
for st in [0,.16,.32]:
    u=np.maximum(t-st,0);a+=(t>=st)*rng.normal(size=len(t))*np.exp(-u*51)
save('clap',a)
t=np.arange(int(rate*.9))/rate
f=68+12*np.sin(2*np.pi*2*t)
phase=2*np.pi*np.cumsum(f)/rate
noise=np.convolve(rng.normal(size=len(t)),np.ones(11)/11,mode='same')
a=(.55*np.sin(phase)+.3*np.sin(phase*2)+.18*np.sin(phase*3)+.48*noise)*(np.sin(np.pi*t/.9)**1.6)*(.8+.18*np.sin(t*30))
save('wild',a)
