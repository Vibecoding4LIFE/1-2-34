# Eigene Origami-Elemente als Vektor-Vorlage: jede Fläche = Dreieck/Viereck mit fester Lichtrichtung (oben links hell)
C=dict(rosa='#F285A8',pfirsich='#FFB46E',mint='#A8E6BC',lavendel='#B79BEA',blau='#A6DAF7',gelb='#FFD95E',creme='#FFF9EE',karton='#D9B27C',koralle='#F58E84',gold='#F5C242',tinte='#2B211C',gruen='#7FCF97',papier='#F6DDB8')
def mix(h,f):
    v=[int(h[i:i+2],16) for i in (1,3,5)]
    return '#%02X%02X%02X'%tuple(round(c*f) if f<=1 else round(c+(255-c)*(f-1)) for c in v)
def P(pts,c,f=1): return '<path d="M%s Z" fill="%s" stroke="%s" stroke-width=".6" stroke-linejoin="round"/>'%(' L'.join('%g %g'%p for p in pts),mix(C[c],f),mix(C[c],f))
def oct(r,cy=0,k=.30): 
    a=r*(1-k*1.0); return [(-a,cy-r),(a,cy-r),(r,cy-a),(r,cy+a),(a,cy+r),(-a,cy+r),(-r,cy+a),(-r,cy-a)]
def button(c,icon,down=False):
    y=5 if down else 0; o=''
    if not down: o+=P(oct(44,7),c,.72)
    A,B=oct(44,y),oct(33,y); L=[1.45,1.2,.98,.9,.84,.9,1.05,1.3]
    for i in range(8): o+=P([A[i],A[(i+1)%8],B[(i+1)%8],B[i]],c,L[i])
    o+=P(B,'creme')+P([B[5],B[6],B[7],B[0],B[1]],'creme',.975)
    return o+'<g transform="translate(0 %d)">%s</g>'%(y,icon)
up=P([(0,-20),(-17,2),(0,-4)],'pfirsich',1.25)+P([(0,-20),(17,2),(0,-4)],'pfirsich',.92)+P([(-6,-1),(0,-4),(0,18),(-6,18)],'pfirsich',1.1)+P([(6,-1),(0,-4),(0,18),(6,18)],'pfirsich',.82)
down='<g transform="rotate(180)">%s</g>'%up
bolt=P([(6,-24),(-15,4),(-1,3)],'gelb',1.3)+P([(6,-24),(-1,3),(3,-5)],'gelb')+P([(-1,3),(3,-5),(15,-5)],'gold')+P([(-1,3),(15,-5),(-7,24)],'gold',.86)
crown=P([(-34,-14),(-18,6),(-28,24)],'gelb',1.35)+P([(-34,-14),(-18,6),(0,24),(-28,24)],'gelb')+P([(0,-28),(-18,6),(0,24)],'gelb',1.3)+P([(0,-28),(18,6),(0,24)],'gold')+P([(34,-14),(18,6),(0,24),(28,24)],'gold',.92)+P([(34,-14),(28,24),(22,12)],'gold',.8)+P([(-28,24),(28,24),(26,32),(-26,32)],'karton')+''.join('<circle cx="%d" cy="%d" r="4.5" fill="%s"/>'%(x,y,C[c]) for x,y,c in[(-34,-16,'rosa'),(0,-31,'blau'),(34,-16,'rosa')])
gem=P([(0,-32),(-24,-6),(0,-10)],'gelb',1.55)+P([(0,-32),(24,-6),(0,-10)],'gelb',1.15)+P([(-24,-6),(0,-10),(0,34)],'gelb')+P([(24,-6),(0,-10),(0,34)],'gold',.9)
star=''
import math
pts=[(math.sin(i*math.pi/5)*(34 if i%2==0 else 15),-math.cos(i*math.pi/5)*(34 if i%2==0 else 15)) for i in range(10)]
for i in range(10): star+=P([(0,0),pts[i],pts[(i+1)%10]],'rosa',[.95,.8,.9,.76,.86,1.05,1.0,1.2,1.12,1.35][i])
heart=P([(0,-14),(-17,-28),(-34,-14)],'koralle',1.4)+P([(0,-14),(-34,-14),(-30,4)],'koralle',1.2)+P([(0,-14),(-30,4),(0,32)],'koralle',1.05)+P([(0,-14),(17,-28),(34,-14)],'koralle',1.12)+P([(0,-14),(34,-14),(30,4)],'koralle',.95)+P([(0,-14),(30,4),(0,32)],'koralle',.84)
crane=P([(-4,4),(-22,-32),(10,-2)],'lavendel',1.3)+P([(2,0),(20,-34),(14,6)],'lavendel',.95)+P([(-4,4),(10,-2),(14,6),(2,24)],'lavendel',1.08)+P([(2,24),(14,6),(38,-12)],'lavendel',.82)+P([(-4,4),(2,24),(-30,-6)],'lavendel',.9)+P([(-30,-6),(-26,-1),(-42,2)],'pfirsich')
boat=P([(-40,6),(40,6),(24,28),(-24,28)],'blau',.86)+P([(-40,6),(-24,28),(0,6)],'blau',1.1)+P([(0,-32),(-20,6),(0,6)],'papier')+P([(0,-32),(20,6),(0,6)],'papier',.88)
mush=P([(-10,4),(0,4),(0,32),(-12,32)],'papier')+P([(10,4),(0,4),(0,32),(12,32)],'papier',.86)+P([(-36,4),(-20,-22),(-8,4)],'koralle',1.25)+P([(-20,-22),(0,-32),(-8,4)],'koralle',1.1)+P([(0,-32),(8,4),(-8,4)],'koralle')+P([(0,-32),(20,-22),(8,4)],'koralle',.9)+P([(20,-22),(36,4),(8,4)],'koralle',.78)+P([(-22,-8),(-16,-14),(-12,-7),(-18,-2)],'creme')+P([(14,-14),(21,-11),(18,-4),(11,-7)],'creme',.93)
worm=''
for i in range(4):
    x=-44+i*18; worm+=P([(x,2),(x+18,2),(x+18,14),(x,14)],'mint',1.15 if i%2 else 1.0)+P([(x,14),(x+18,14),(x+18,26),(x,26)],'gruen',1.0 if i%2 else .9)
worm+=P([(14,-6),(30,-20),(30,6)],'mint',1.45)+P([(30,-20),(48,-6),(30,6)],'mint',1.2)+P([(14,-6),(30,6),(22,28)],'mint',1.05)+P([(48,-6),(30,6),(42,28)],'gruen',.95)+P([(30,6),(22,28),(42,28)],'gruen',1.08)+'<circle cx="24" cy="4" r="3.6" fill="#2B211C"/><circle cx="40" cy="4" r="3.6" fill="#2B211C"/><path d="M28 14 L32 19 L37 14Z" fill="#2B211C"/>'
gift=P([(-28,-6),(0,-6),(0,30),(-28,30)],'lavendel',1.2)+P([(28,-6),(0,-6),(0,30),(28,30)],'lavendel',.88)+P([(-33,-16),(0,-16),(0,-5),(-33,-5)],'lavendel',1.4)+P([(33,-16),(0,-16),(0,-5),(33,-5)],'lavendel')+P([(-5,-16),(5,-16),(5,30),(-5,30)],'gelb')+P([(0,-16),(-20,-34),(-22,-18)],'gelb',1.3)+P([(0,-16),(20,-34),(22,-18)],'gold')
tag=lambda c:P([(-44,-16),(44,-16),(36,0),(44,16),(-44,16),(-36,0)],c,.8)+P([(-36,-20),(36,-20),(36,14),(-36,14)],c)+P([(-36,-20),(36,-20),(-36,14)],c,1.3)
items=[('Knopf „Springen“',button('gelb',up)),('Knopf „Rutschen“',button('blau',down)),('Knopf gedrückt',button('rosa',bolt,True)),('Knopf „Turbo“',button('rosa',bolt)),('Krone',crown),('Edelstein',gem),('Stern',star),('Herz / Leben',heart),('Wurm',worm),('Geschenk-Kiste',gift),('Pilz',mush),('Kranich',crane),('Boot',boat),('Blitz',bolt),('Band Mint',tag('mint')),('Band Pfirsich',tag('pfirsich'))]
W,H=4*230,4*200+110
o=f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}"><rect width="{W}" height="{H}" fill="#FBE2BE"/><text x="30" y="58" font-family="Titan One,sans-serif" font-size="32" fill="#2B211C">Vorlage: eigene Origami-Elemente</text><text x="30" y="86" font-family="sans-serif" font-size="15" fill="#75595F">Selbst gezeichnet, nur zur Ansicht. Noch nicht im Spiel eingebaut.</text>'
for i,(n,g) in enumerate(items):
    x,y=i%4*230+20,i//4*200+104
    o+=f'<rect x="{x}" y="{y+4}" width="190" height="180" rx="18" fill="#EBC993"/><rect x="{x}" y="{y}" width="190" height="180" rx="18" fill="#FFF9EE"/><g transform="translate({x+95} {y+76}) scale(1.35)"><ellipse cx="0" cy="{38 if "Knopf" not in n else 50}" rx="32" ry="4" fill="#75595F" opacity=".14"/>{g}</g><text x="{x+95}" y="{y+166}" text-anchor="middle" font-family="sans-serif" font-weight="700" font-size="15" fill="#2B211C">{n}</text>'
import sys; open(sys.argv[1],'w').write(o+'</svg>')
