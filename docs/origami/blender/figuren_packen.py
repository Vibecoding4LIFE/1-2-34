import sys,os
from PIL import Image
L=sys.argv[1];O=sys.argv[2];os.makedirs(O,exist_ok=True);tot=0
def sp(im,p,q): im.save(p,'WEBP',quality=q,method=6,alpha_quality=90,use_sharp_yuv=True)
for t in range(12):
    S=Image.new('RGBA',(136*8,168*9))
    for i in range(68): S.paste(Image.open(f'{L}/f{t}_{i:02d}.png').convert('RGBA'),(i%8*136,i//8*168))
    sp(S,f'{O}/b{t}.webp',80)
    V=[Image.open(f'{L}/h{t}_v_{n}.png').convert('RGBA') for n in('normal','zu','froh','au')];b=V[0].getbbox()
    def eng(im,b): s=max(b[2]-b[0],b[3]-b[1]);Q=Image.new('RGBA',(s,s));Q.paste(im.crop(b),((s-b[2]+b[0])//2,(s-b[3]+b[1])//2));return Q.resize((224,224),Image.LANCZOS)
    S=Image.new('RGBA',(896,224));[S.paste(eng(im,b),(i*224,0)) for i,im in enumerate(V)];sp(S,f'{O}/k{t}.webp',84)
    im=Image.open(f'{L}/h{t}_s_normal.png').convert('RGBA');sp(eng(im,im.getbbox()),f'{O}/s{t}.webp',84)
    im=Image.open(f'{L}/g{t}_0.png').convert('RGBA');sp(im,f'{O}/g{t}.webp',82)
print(sum(os.path.getsize(f'{O}/{f}') for f in os.listdir(O))//1024,'KB')
