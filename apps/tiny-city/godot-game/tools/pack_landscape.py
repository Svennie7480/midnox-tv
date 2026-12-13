"""Pack three original 3x3 landscape asset sheets: homes, civic buildings, decorations."""
from pathlib import Path
import sys,json
import numpy as np
from PIL import Image
from scipy.ndimage import label,binary_dilation,binary_fill_holes, distance_transform_edt
root=Path(__file__).resolve().parent.parent/'art'
meta=json.loads((root/'sprites.json').read_text())
atlas=Image.new('RGBA',(8*208,4*208))
entries=[
['huette_2','huette_3','hoehle_2','hoehle_3','haus_2','haus_3','lager_2','lager_3','brunnen_2'],
['brunnen_3','werkstatt_2','werkstatt_3','markt_2','markt_3','friedhof_2','friedhof_3','schule_2','labor_2'],
['sitzbank','laterne','blumenkasten','holzstapel','vogeltraenke','blumenbeet','farn','ufergras','moossteine']]
index=0
for sheet,kinds in zip(sys.argv[1:],entries):
 src=Image.open(sheet).convert('RGBA')
 for i,kind in enumerate(kinds):
  y,x=divmod(i,3)
  a=np.array(src.crop((round(x*src.width/3),round(y*src.height/3),round((x+1)*src.width/3),round((y+1)*src.height/3))))
  alpha=a[:,:,3]
  # One generated sheet has an almost-white, non-transparent backing;
  # remove the backing by foreground chroma/luminance segmentation.
  if np.percentile(alpha,10)>70:
   rgb=a[:,:,:3].astype('int16')
   mask=((rgb.max(2)-rgb.min(2))>23)|(rgb.max(2)<183)
   lab,_=label(mask);count=np.bincount(lab.ravel());count[0]=0
   keep=binary_fill_holes(np.isin(lab,np.where(count>max(18,count.max()*.009))[0]))
   a[:,:,3]=np.where(keep,255,0).astype('uint8')
  else:
   lab,_=label(alpha>90);count=np.bincount(lab.ravel());count[0]=0
   main=lab==count.argmax()
   distance=distance_transform_edt(~main)
   keep=main.copy()
   for part in np.where(count>max(15,count.max()*.008))[0]:
    if float(distance[lab==part].min())<12: keep|=(lab==part)
   keep=binary_dilation(keep,iterations=2)
   a[:,:,3][~keep]=0
  yy,xx=np.where(a[:,:,3]>45)
  im=Image.fromarray(a).crop((xx.min(),yy.min(),xx.max()+1,yy.max()+1))
  im.thumbnail((196,196),Image.Resampling.LANCZOS)
  yy,xx=np.where(np.array(im)[:,:,3]>45)
  x0,x1,y0,y1=int(xx.min()),int(xx.max()+1),int(yy.min()),int(yy.max()+1)
  feet=xx[yy>=y1-max(3,int((y1-y0)*.12))]
  lo,hi=np.percentile(feet,[6,94])
  pivot=float(np.clip(((lo+hi)/2-x0)/(x1-x0),.14,.86))
  ax,ay=index%8*208+6,index//8*208+6
  atlas.paste(im,(ax,ay))
  meta['static'][kind]={'rect':[ax+x0,ay+y0,x1-x0,y1-y0],'pivot':round(pivot,4),'contact':round(float(np.clip((hi-lo)/(x1-x0),.12,1)),4)}
  index+=1
atlas.save(root/'landscape_atlas.webp',quality=91,method=6)
(root/'sprites.json').write_text(json.dumps(meta,indent=2)+'\n')
print('Packed',index,'original landscape sprites')
