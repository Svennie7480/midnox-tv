"""Convert original generated grass into a color-consistent, seamless 512px game tile."""
from PIL import Image
import numpy as np
from pathlib import Path
import sys
im=Image.open(sys.argv[1]).convert('RGB').resize((512,512),Image.Resampling.LANCZOS)
a=np.array(im).astype(np.float32)
# Preserve detail while matching the game's quiet sage-green palette.
gray=(a*np.array([.2126,.7152,.0722])).sum(2,keepdims=True)
a=a*.76+gray*.24
a+=np.array([160,171,116])-a.mean(axis=(0,1))
# The generated texture is already close to a repeat; blend its opposing
# border samples into a shared edge, with a 20px falloff.
for axis in [0,1]:
 arr=a if axis==0 else a.transpose(1,0,2)
 low=arr[:20].copy();high=arr[-20:][::-1].copy()
 for i in range(20):
  weight=.5*(1-i/19)**2
  arr[i]=low[i]*(1-weight)+high[i]*weight
  arr[-i-1]=high[i]*(1-weight)+low[i]*weight
Image.fromarray(np.clip(a,0,255).astype('uint8')).save(Path(__file__).resolve().parent.parent/'art'/'meadow_detail.webp',quality=88,method=6)
