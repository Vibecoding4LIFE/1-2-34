#!/usr/bin/env python3
"""Schneidet einen transparenten Bogen in Einzelteile. Aufruf: schneiden.py bogen.png spalten zeilen zielordner
Jedes Teil landet mittig auf gleich grosser Flaeche; meldet leere, beruehrende und angeschnittene Teile."""
import sys, os
import numpy as np
from PIL import Image
from scipy import ndimage as nd
src,c,r,out=sys.argv[1],int(sys.argv[2]),int(sys.argv[3]),sys.argv[4]
im=Image.open(src).convert("RGBA"); a=np.array(im); a[a[...,3]<20]=0
H,W=a.shape[:2]; lab,n=nd.label(a[...,3]>40,structure=np.ones((3,3)))
cells={}
for k,sl in enumerate(nd.find_objects(lab),1):
    m=lab[sl]==k; area=int(m.sum())
    if area<60: continue
    cy,cx=(sl[0].start+sl[0].stop)/2,(sl[1].start+sl[1].stop)/2
    cells.setdefault((int(cy*r/H),int(cx*c/W)),[]).append((k,sl))
bad=[]; parts=[]
for y in range(r):
    for x in range(c):
        ks=cells.get((y,x))
        if not ks: bad.append(f"leer {y},{x}"); continue
        y0=min(s[0].start for _,s in ks);y1=max(s[0].stop for _,s in ks);x0=min(s[1].start for _,s in ks);x1=max(s[1].stop for _,s in ks)
        if min(x0,y0)<2 or x1>W-2 or y1>H-2: bad.append(f"angeschnitten {y},{x}")
        if (x1-x0)>1.05*W/c or (y1-y0)>1.05*H/r: bad.append(f"beruehrt Nachbarn {y},{x}")
        grow=nd.binary_dilation(np.isin(lab[y0:y1,x0:x1],[k for k,_ in ks]),iterations=2)
        t=a[y0:y1,x0:x1].copy(); t[~grow]=0; parts.append(((y,x),Image.fromarray(t)))
os.makedirs(out,exist_ok=True); S=max(max(p.size) for _,p in parts)+8
for i,((y,x),p) in enumerate(parts,1):
    q=Image.new("RGBA",(S,S)); q.paste(p,((S-p.width)//2,(S-p.height)//2)); q.save(f"{out}/{i:02d}.png")
print(os.path.basename(src),len(parts),"Teile,",S,"px |",[p.size for _,p in parts][:3],"|","; ".join(bad) or "sauber")
