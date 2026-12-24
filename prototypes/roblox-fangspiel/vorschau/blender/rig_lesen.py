"""Liest das R15-Gerüst (r15.rbxmx) und die Frisuren (o<ID>.rbxmx) in r15.json. Im Arbeitsordner RBX starten.
.rbxm vorher mit Rojo oder Studio in .rbxmx umwandeln. Die 3D-Netze liegen danach in mesh/."""
import xml.etree.ElementTree as T,json,glob,re,subprocess
def props(i): return {p.get('name'):p for p in i.find('Properties')}
def txt(p): return ''.join(p.itertext()).strip() if p is not None else ''
def cf(p): return [float(c.text) for c in p]
def nid(s): m=re.findall(r'\d{5,}',s); return m[0] if m else None
r=T.parse('r15.rbxmx').getroot(); teile={}; gel=[]; ref={}
for i in r.iter('Item'):
    p=props(i); c=i.get('class')
    if c in('MeshPart','Part'):
        n=txt(p['Name']); ref[i.get('referent')]=n
        d=dict(cf=cf(p['CFrame']),size=cf(p.get('size',p.get('Size'))))
        m=p.get('MeshId') if 'MeshId' in p else p.get('MeshContent'); d['mesh']=nid(txt(m)) if m is not None else None
        d['init']=cf(p['InitialSize']) if 'InitialSize' in p else None
        d['att']={txt(props(k)['Name']):cf(props(k)['CFrame']) for k in i.findall('Item') if k.get('class')=='Attachment'}
        teile[n]=d
for i in r.iter('Item'):
    if i.get('class')=='Motor6D':
        p=props(i); gel.append(dict(name=txt(p['Name']),a=ref.get(txt(p['Part0'])),b=ref.get(txt(p['Part1'])),C0=cf(p['C0']),C1=cf(p['C1'])))
acc={}
for f in glob.glob('o*.rbxmx'):
    d={}
    for i in T.parse(f).getroot().iter('Item'):
        p=props(i); c=i.get('class')
        if c in('Accessory','Hat'): d['name']=txt(p['Name'])
        if c=='SpecialMesh': d.update(mesh=nid(txt(next((p[k] for k in('MeshId','MeshContent') if k in p),None))),tex=nid(txt(next((p[k] for k in('TextureId','TextureContent') if k in p),None))),scale=cf(p['Scale']),off=cf(p['Offset']) if 'Offset' in p else [0,0,0])
        if c=='MeshPart': d.update(mesh=nid(txt(next((p[k] for k in('MeshId','MeshContent') if k in p),None))),size=cf(p['size']))
        if c=='Attachment': d['att']=(txt(p['Name']),cf(p['CFrame']))
    acc[re.findall(r'\d+',f)[0]]=d
json.dump(dict(teile=teile,gelenke=gel,acc=acc),open('r15.json','w'))
for n,d in teile.items(): print(n,[round(x,2) for x in d['size']],d['mesh'],d['init'] and [round(x,2) for x in d['init']],list(d['att'])[:6])
print([(g['name'],g['a'],g['b']) for g in gel]); 
for k,v in acc.items(): print(k,v)
ids={v.get(x) for v in acc.values() for x in('mesh','tex')}-{None}
for x in ids: subprocess.run(['curl','-s','--compressed','-L','-m','20','-o',f'mesh/{x}',f'https://assetdelivery.roblox.com/v1/asset/?id={x}'])
