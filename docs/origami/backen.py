#!/usr/bin/env python3
"""Macht aus docs/origami/boegen/*.webp die fertigen Spielteile in src/assets/origami/neu und .../kopf."""
import subprocess, sys, pathlib, tempfile, json
import numpy as np
from PIL import Image
D=pathlib.Path(__file__).parent; R=D.parent.parent/"src/assets/origami"; N=R/"neu"; K=R/"kopf"
N.mkdir(exist_ok=True); K.mkdir(exist_ok=True)
T=pathlib.Path(tempfile.mkdtemp())
def cut(b,c,r):
    subprocess.run([sys.executable,str(D/"schneiden.py"),str(D/f"boegen/{b}.webp"),str(c),str(r),str(T/b)],check=True)
    return [Image.open(p).convert("RGBA") for p in sorted((T/b).glob("*.png"))]
trim=lambda im: im.crop(im.getchannel("A").point(lambda v:255 if v>25 else 0).getbbox())
def fit(im,m): k=min(1,m/max(im.size)); return im.resize((max(1,round(im.width*k)),max(1,round(im.height*k))),Image.LANCZOS)
def save(im,p): im.save(p,"WEBP",quality=84,method=6,alpha_quality=90)
def hexrgb(h): return np.array([int(h[i:i+2],16) for i in (1,3,5)],float)
COL=["#F285A8","#FFB46E","#A8E6BC","#B79BEA","#A6DAF7","#FFD95E"]
def toned(im,color,mask):  # Papier-Struktur bleibt, Farbton wird ersetzt
    a=np.array(im).astype(float); lum=a[...,:3]@np.array([.3,.59,.11]); ref=np.percentile(lum[(a[...,3]>200)&mask],70)
    c=hexrgb(color); f=(lum/ref)[...,None]; new=np.clip(np.where(f<=1,c*f,c+(255-c)*(f-1)*1.6),0,255)
    a[...,:3]=np.where(mask[...,None],new,a[...,:3]); return Image.fromarray(a.astype("uint8"),"RGBA")
def hsv(im): h=np.array(im.convert("RGB").convert("HSV")).astype(float); return h[...,0]/255*360,h[...,1]/255,h[...,2]/255
S={
"B02":(4,3,"baum_m baum_r busch_o stein_o kaktus reifen kegel banane kiste boost pfuetze blume_o".split(),200),
"B03":(4,3,"ball puck - - - - eckfahne bande - schlaeger ring pfeife".split(),200),
"B05":(4,3,"stein stamm busch_l haenge bienen ranken krokodil schild_w frucht blume farn saeule".split(),240),
"B07":(4,3,"block_1 block_2 block_3 block_4 haken sockel turm turm_b turm_k rohr lafette windsack".split(),240),
"B08":(4,3,"rakete flamme_s flamme_l planet ballon_s ballon fetzen pumpe pumpe_d bombe bombe_a bombe_f".split(),260),
"TOR":(2,1,["tor_blau","tor_rot"],300)}
for b,(c,r,names,m) in S.items():
    for n,im in zip(names,cut(b,c,r)):
        if n=="-": continue
        im=trim(im)
        if n=="rakete":  # Flamme abschneiden, die zeichnet das Spiel selbst
            h,s,_=hsv(im); a=np.array(im); rows=((h<60)&(s>.5)&(a[...,3]>200)).sum(1); y=next(i for i in range(int(im.height*.6),im.height) if rows[i]>6); im=trim(im.crop((0,0,im.width,y)))
        save(fit(im,m),N/f"{n}.webp")
fz=cut("B01",6,2)
for i in range(6): save(fit(trim(fz[i]),180),N/f"kart_{i}.webp"); save(fit(trim(fz[6+i]),180),N/f"auto_{i}.webp")
rot=trim(fz[6]); h,s,v=hsv(rot); save(fit(toned(rot,"#F58E84",(s>.18)&((h>300)|(h<25))),180),N/"auto_rot.webp")
# Koerper: Hals liegt waagrecht in der Mitte, Fuesse auf der Unterkante; Halshoehe je Bild in koerper.json
meta={}
def body(im,name,k):
    im=trim(im); im=im.resize((round(im.width*k),round(im.height*k)),Image.LANCZOS); a=np.array(im.getchannel("A"))>60
    nx=np.where(a[:max(3,im.height//22)].any(0))[0].mean(); W=2*int(max(nx,im.width-nx)+2)
    q=Image.new("RGBA",(W,im.height)); q.paste(im,(round(W/2-nx),0)); save(q,N/f"{name}.webp"); meta[name]=[W,im.height]
run=cut("B06L",4,2); k=150/max(trim(i).height for i in run)
for i,im in enumerate(run): body(im,f"lauf_{i+1}",k)
pose=cut("B06",4,3); body(pose[7],"rutsch",k); body(pose[0],"steh",k*1.15); body(pose[11],"sitz",k*1.15); body(pose[9],"zieh",k*1.15)
(N/"koerper.json").write_text(json.dumps(meta))
# Koepfe: 6 Tiere x 6 Farben, von vorn (k) und schraeg (s)
hd=cut("B19",6,2)
for j,im in enumerate(hd):
    im=trim(im); h,s,v=hsv(im); arr=np.array(im)
    mask=((s<.42)&(v>.55)&(h<60)) if j%6!=1 else ((h<30)&(s>.5)&(v>.6))
    W=176; kk=min(W*.9/im.width,W*.98/im.height)
    for c in range(6):
        t=toned(im,COL[c],mask).resize((round(im.width*kk),round(im.height*kk)),Image.LANCZOS)
        q=Image.new("RGBA",(W,W)); q.paste(t,((W-t.width)//2,(W-t.height)//2)); save(q,K/f"{'ks'[j//6]}{j%6}_{c}.webp")
print("Teile",len(list(N.glob('*.webp'))),"Koepfe",len(list(K.glob('*.webp'))))
