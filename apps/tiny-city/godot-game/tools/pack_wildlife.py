"""Pack a reference-guided 3x3 wildlife sheet, row = species; poses = idle/A/B."""
import sys,json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import label,binary_dilation,binary_fill_holes
root=Path(__file__).resolve().parent.parent/'art'
src=Image.open(sys.argv[1]).convert('RGBA')
atlas=Image.new('RGBA',(624,624))
meta=json.loads((root/'sprites.json').read_text())
for y,kind in enumerate(['wolf','wildschwein','fuchs']):
    meta['walk'][kind]=[]
    for x in range(3):
        a=np.array(src.crop((round(x*src.width/3),round(y*src.height/3),round((x+1)*src.width/3),round((y+1)*src.height/3))))
        lab,_=label(a[:,:,3]>90); count=np.bincount(lab.ravel());count[0]=0
        keep=binary_dilation(binary_fill_holes(lab==count.argmax()),iterations=2)
        a[:,:,3][~keep]=0
        im=Image.fromarray(a); aa=a[:,:,3]
        ys,xs=np.where(aa>45);im=im.crop((xs.min(),ys.min(),xs.max()+1,ys.max()+1))
        im.thumbnail((196,196),Image.Resampling.LANCZOS)
        aa=np.array(im)[:,:,3];ys,xs=np.where(aa>45)
        x0,x1,y0,y1=int(xs.min()),int(xs.max()+1),int(ys.min()),int(ys.max()+1)
        footx=xs[ys>=y1-max(3,int((y1-y0)*.12))]
        lo,hi=np.percentile(footx,[6,94])
        pivot=float(np.clip(((lo+hi)/2-x0)/(x1-x0),.1,.9))
        contact=float(np.clip((hi-lo)/(x1-x0),.12,1))
        ax,ay=x*208+6,y*208+6
        atlas.paste(im,(ax,ay))
        entry={'rect':[ax+x0,ay+y0,x1-x0,y1-y0],'pivot':round(pivot,4),'contact':round(contact,4)}
        if x==0:meta['static'][kind]=entry
        else:meta['walk'][kind].append(entry)
atlas.save(root/'wildlife_atlas.webp',quality=90,method=6)
(root/'sprites.json').write_text(json.dumps(meta,indent=2)+'\n')
print('Packed nine wildlife animation poses')
