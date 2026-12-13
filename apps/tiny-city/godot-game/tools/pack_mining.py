"""Pack original generated sprite sheets and illustrated backgrounds."""
from pathlib import Path
import sys,json
import numpy as np
from PIL import Image
from scipy.ndimage import label,binary_dilation,binary_fill_holes,distance_transform_edt
root=Path(__file__).resolve().parent.parent/'art'
meta=json.loads((root/'sprites.json').read_text())
def make_sheet(path, names, cols, rows, filename):
 src=Image.open(path).convert('RGBA')
 atlas=Image.new('RGBA',(cols*220,rows*220))
 for i,kind in enumerate(names):
  y,x=divmod(i,cols)
  a=np.array(src.crop((round(x*src.width/cols),round(y*src.height/rows),round((x+1)*src.width/cols),round((y+1)*src.height/rows))))
  alpha=a[:,:,3]
  lab,_=label(alpha>90);count=np.bincount(lab.ravel());count[0]=0
  main=lab==count.argmax();distance=distance_transform_edt(~main)
  keep=main.copy()
  for part in np.where(count>max(12,count.max()*.006))[0]:
   if float(distance[lab==part].min())<17: keep|=(lab==part)
  keep=binary_dilation(keep,iterations=2)
  a[:,:,3][~keep]=0
  yy,xx=np.where(a[:,:,3]>45)
  im=Image.fromarray(a).crop((xx.min(),yy.min(),xx.max()+1,yy.max()+1))
  im.thumbnail((208,208),Image.Resampling.LANCZOS)
  yy,xx=np.where(np.array(im)[:,:,3]>45); x0,x1,y0,y1=int(xx.min()),int(xx.max()+1),int(yy.min()),int(yy.max()+1)
  feet=xx[yy>=y1-max(3,int((y1-y0)*.16))]
  lo,hi=np.percentile(feet,[6,94]);pivot=float(np.clip(((lo+hi)/2-x0)/(x1-x0),.14,.86))
  ax,ay=x*220+6,y*220+6; atlas.paste(im,(ax,ay))
  meta['static'][kind]={'rect':[ax+x0,ay+y0,x1-x0,y1-y0],'pivot':round(pivot,4),'contact':round(float(np.clip((hi-lo)/(x1-x0),.12,1)),4)}
 atlas.save(root/filename,quality=89,method=6)
make_sheet(sys.argv[1],["meiler","kupferofen","bronzegiesserei","eisenschmiede","bergwerk","aufbereitung"],3,2,"mining_buildings.webp")
make_sheet(sys.argv[2],["ore_flint","ore_copper","ore_tin","ore_iron","ore_coal","ore_gold","ore_crystal","ore_salt","cave_fungus","cave_relic","cave_stalagmite","cave_pool"],4,3,"mining_deposits.webp")
(root/'sprites.json').write_text(json.dumps(meta,indent=2)+'\n')
