"""Pack original village sprite sheets: plants, resident poses, insect poses."""
import sys,json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import label,binary_dilation
root=Path(__file__).resolve().parent.parent/'art'
atlas=Image.new('RGBA',(8*208,4*208))
meta=json.loads((root/'sprites.json').read_text())
index=0
def pack(path,rows,cols,kinds,poses):
 global index
 src=Image.open(path).convert('RGBA')
 for i,kind in enumerate(kinds):
  if poses>1: meta['walk'][kind]=[]
  for pose in range(poses):
   cell=i*poses+pose;y,x=divmod(cell,cols)
   a=np.array(src.crop((round(x*src.width/cols),round(y*src.height/rows),round((x+1)*src.width/cols),round((y+1)*src.height/rows))))
   lab,_=label(a[:,:,3]>90);count=np.bincount(lab.ravel());count[0]=0
   keep=binary_dilation(np.isin(lab,np.where(count>max(12,count.max()*.006))[0]),iterations=2)
   a[:,:,3][~keep]=0
   yy,xx=np.where(a[:,:,3]>45)
   im=Image.fromarray(a).crop((xx.min(),yy.min(),xx.max()+1,yy.max()+1))
   im.thumbnail((196,196),Image.Resampling.LANCZOS)
   yy,xx=np.where(np.array(im)[:,:,3]>45)
   x0,x1,y0,y1=int(xx.min()),int(xx.max()+1),int(yy.min()),int(yy.max()+1)
   feet=xx[yy>=y1-max(3,int((y1-y0)*.12))]
   lo,hi=np.percentile(feet,[6,94])
   pivot=float(np.clip(((lo+hi)/2-x0)/(x1-x0),.1,.9))
   ax,ay=(index%8)*208+6,(index//8)*208+6
   atlas.paste(im,(ax,ay));index+=1
   entry={'rect':[ax+x0,ay+y0,x1-x0,y1-y0],'pivot':round(pivot,4),'contact':round(float(np.clip((hi-lo)/(x1-x0),.12,1)),4)}
   if pose==0: meta['static'][kind]=entry
   if poses==2 or pose>0: meta['walk'][kind].append(entry)
pack(sys.argv[1],3,3,['erdbeere','heidelbeere','himbeere','sonnenblume','kuerbis','lavendel','pilze','minze','friedhof'],1)
pack(sys.argv[2],4,3,['elder_man','elder_woman','human_var_man','human_var_woman'],3)
pack(sys.argv[3],2,4,['schmetterling','libelle','marienkaefer','heuschrecke'],2)
atlas.save(root/'village_atlas.webp',quality=90,method=6)
(root/'sprites.json').write_text(json.dumps(meta,indent=2)+'\n')
print('Packed',index,'original village sprites')
