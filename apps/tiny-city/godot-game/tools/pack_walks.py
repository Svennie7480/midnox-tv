"""Prepare the original illustrated animation sheets for the Godot atlas.
Usage: python tools/pack_walks.py PEOPLE.png QUADRUPEDS.png SMALL.png
"""
import sys,json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import label,binary_dilation,binary_fill_holes
ROOT=Path(__file__).resolve().parent.parent
art=ROOT/'art'
groups=[
 ['human_early','human_woman_early','human_man_late','human_late','child_early','child_late'],
 ['hund','katze','schaf','kuh','pferd','elefant'],
 ['affe','huhn','vogel','biene']]
def contact(img):
    a=np.asarray(img)[:,:,3]
    ys,xs=np.where(a>45)
    x0,x1,y0,y1=int(xs.min()),int(xs.max()+1),int(ys.min()),int(ys.max()+1)
    h=y1-y0
    footx=xs[ys>=y1-max(3,int(h*.12))]
    lo,hi=np.percentile(footx,[6,94])
    pivot=float(np.clip(((lo+hi)/2-x0)/(x1-x0),.1,.9))
    width=float(np.clip((hi-lo)/(x1-x0),.12,1))
    return [x0,y0,x1-x0,y1-y0],round(pivot,4),round(width,4)
def extract(cell,human):
    a=np.array(cell.convert('RGBA'))
    if human:
        rgb=a[:,:,:3].astype(float)
        # The people sheet has near-white paper and faint guide lines:
        # isolate the colored figure, not the cell boundaries.
        mask=(rgb.max(axis=2)-rgb.min(axis=2)>29)&(rgb.min(axis=2)<218)
    else:
        mask=a[:,:,3]>90
    lab,n=label(mask)
    counts=np.bincount(lab.ravel());counts[0]=0
    main=lab==counts.argmax()
    main=binary_fill_holes(main)
    keep=binary_dilation(main,iterations=2)
    if human:
        sat=a[:,:,:3].max(axis=2).astype(float)-a[:,:,:3].min(axis=2).astype(float)
        a[:,:,3]=np.minimum(255,np.clip((sat-9)*12,0,255)).astype(np.uint8)
        a[:,:,3][main]=255
    a[:,:,3][~keep]=0
    im=Image.fromarray(a)
    box,_,_=contact(im)
    x,y,w,h=box
    im=im.crop((x,y,x+w,y+h))
    im.thumbnail((196,196),Image.Resampling.LANCZOS)
    return im
atlas=Image.new('RGBA',(8*208,4*208))
meta={'static':{},'walk':{}}
for f in sorted(art.glob('*.webp')):
    if f.stem in ['walk_atlas','meadow']: continue
    im=Image.open(f).convert('RGBA'); rect,p,w=contact(im)
    meta['static'][f.stem]={'rect':rect,'pivot':p,'contact':w}
idx=0
for i,(f,names) in enumerate(zip(sys.argv[1:],groups)):
    im=Image.open(f).convert('RGBA');rows=len(names)//2
    for j,name in enumerate(names):
        meta['walk'][name]=[]
        for pose in range(2):
            col=(j%2)*2+pose;row=j//2
            x0=round(col*im.width/4);x1=round((col+1)*im.width/4)
            y0=round(row*im.height/rows);y1=round((row+1)*im.height/rows)
            cell=extract(im.crop((x0,y0,x1,y1)),i==0)
            rect,p,w=contact(cell)
            x=(idx%8)*208+6;y=(idx//8)*208+6
            atlas.paste(cell,(x,y))
            rect[0]+=x;rect[1]+=y
            meta['walk'][name].append({'rect':rect,'pivot':p,'contact':w})
            idx+=1
atlas.save(art/'walk_atlas.webp',quality=90,method=6)
(art/'sprites.json').write_text(json.dumps(meta,indent=2)+'\n')
print('Packed',idx,'poses',len(meta['static']),'contact pivots')
