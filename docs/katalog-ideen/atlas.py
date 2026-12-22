# Packt Figuren und Gegenstaende (mit dunkler Kontur) in ein Bild fuer den Ideen-Katalog.
from PIL import Image, ImageFilter
import json, glob, os
A='src/assets/origami/'; COL=['f285a8','ffb46e','a8e6bc','b79bea','a6daf7','ffd95e']
def kontur(im,d):
    im=im.convert('RGBA'); p=Image.new('RGBA',(im.width+2*d+2,im.height+2*d+2)); p.alpha_composite(im,(d+1,d+1))
    a=p.split()[3].point(lambda v:255 if v>90 else 0).filter(ImageFilter.MaxFilter(2*d+1)).filter(ImageFilter.GaussianBlur(.6))
    o=Image.new('RGBA',p.size,(90,64,56,0)); o.putalpha(a); o.alpha_composite(p); return o
def farbe(im,c):
    im=im.convert('RGBA'); L=im.convert('L'); px=im.load(); l=L.load(); col=[int(c[i:i+2],16) for i in (0,2,4)]
    v=sorted(l[x,y] for x in range(im.width) for y in range(im.height) if px[x,y][3]>200); ref=v[int(len(v)*.7)]
    for x in range(im.width):
        for y in range(im.height):
            f=l[x,y]/ref; px[x,y]=tuple(int(min(255,q*f if f<=1 else q+(255-q)*(f-1)*1.6)) for q in col)+(px[x,y][3],)
    return im
def klein(p,m):
    im=Image.open(p).convert('RGBA'); im.thumbnail((m,m),Image.LANCZOS); return im
S={}
for s,c in [(0,0),(1,1),(2,2),(3,3),(4,4),(5,5),(1,3),(3,0)]:
    for k in 'ks': S[f'{k}{s}{c}']=kontur(klein(f'{A}kopf/{k}{s}_{c}.webp',150),2)
for n in ['lauf_1','lauf_2','lauf_3','lauf_4','lauf_5','lauf_6','lauf_7','lauf_8','steh','sitz','zieh']:
    im=Image.open(f'{A}neu/{n}.webp').convert('RGBA'); im=im.resize((im.width*2//3,im.height*2//3),Image.LANCZOS)
    for i,c in enumerate(COL): S[f'{n}{i}']=kontur(farbe(im.copy(),c),1)
for n in 'ball ballon banane baum_m baum_r blume bombe bombe_a bombe_f busch_l busch_o eckfahne farn fetzen flamme_l frucht haken kaktus kart_0 kart_1 kart_2 kart_3 kart_4 kart_5 auto_0 auto_1 auto_3 auto_4 kiste rakete ring schild_w stein stein_o turm'.split(): S[n]=kontur(klein(f'{A}neu/{n}.webp',130),2)
for f in glob.glob('src/assets/**/obj_0[38]*',recursive=True): S[os.path.basename(f)[7:].split('.')[0]]=kontur(klein(f,100),2)
W=1600; x=y=h=0; M={}
for k,im in sorted(S.items(),key=lambda q:-q[1].height):
    if x+im.width>W: x=0; y+=h+1; h=0
    M[k]=[x,y,im.width,im.height]; h=max(h,im.height); x+=im.width+1
B=Image.new('RGBA',(W,y+h)); [B.paste(S[k],tuple(M[k][:2])) for k in M]
B.save('docs/katalog-ideen/atlas.webp',quality=82,method=6); open('docs/katalog-ideen/atlas.js','w').write('// Lage der Bilder in atlas.webp: x, y, Breite, Hoehe (erzeugt von atlas.py)\nM='+json.dumps(M,separators=(',',':'))+';\n'); print(B.size,os.path.getsize('docs/katalog-ideen/atlas.webp'),[k for k in M if k in('muenze','stern')])
