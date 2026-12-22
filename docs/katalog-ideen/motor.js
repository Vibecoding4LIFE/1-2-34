// Kleiner Zeichen-Motor fuer die Vorschauen: Buehne 640x360, t = Sekunde in der Schleife.
const INK='#2B211C',CREME='#FFF9EE',ROSA='#F285A8',PFI='#FFB46E',MINT='#A8E6BC',LAV='#B79BEA',BLAU='#A6DAF7',GELB='#FFD95E',ROT='#F58E84',GRUEN='#7FCF97',GOLD='#F5C242',KANTE='#EBC993',TEAMB='#7DBDF0',HELL='#75595F';
const P=[[0,0],[1,1],[2,2],[3,3],[4,4],[5,5],[1,3],[3,0]],FARB=[ROSA,PFI,MINT,LAV,BLAU,GELB,LAV,ROSA],DISP="'Titan One',system-ui,sans-serif";
let g,t=0,M={};const atlas=new Image();
const kl=v=>v<0?0:v>1?1:v,seg=(a,b)=>{const k=kl((t-a)/(b-a));return k*k*(3-2*k)},mix=(a,b,k)=>a+(b-a)*k,sin=Math.sin,cos=Math.cos,PI2=6.2832,ist=(a,b)=>t>=a&&t<b;
function S(n,x,y,w,rot=0,flip=0){const m=M[n];if(!m)return;const h=w*m[3]/m[2];g.save();g.translate(x,y);if(rot)g.rotate(rot);if(flip)g.scale(-1,1);g.drawImage(atlas,m[0],m[1],m[2],m[3],-w/2,-h/2,w,h);g.restore()}
const U=(n,x,y,w,flip)=>{const m=M[n];if(m)S(n,x,y-w*m[3]/m[2]/2,w,0,flip)};// steht auf y
function T(s,x,y,z=26,c=INK,rand=0){g.font=`${z}px ${DISP}`;g.textAlign='center';g.textBaseline='middle';if(rand){g.lineJoin='round';g.lineWidth=z*.28;g.strokeStyle=rand===1?CREME:rand;g.strokeText(s,x,y)}g.fillStyle=c;g.fillText(s,x,y)}
function R(x,y,w,h,r,f,s=INK,l=3){g.beginPath();g.roundRect(x,y,w,h,r);if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=l;g.stroke()}}
function K(x,y,r,f,s=INK,l=3){g.beginPath();g.arc(x,y,Math.max(0,r),0,PI2);if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=l;g.stroke()}}
function V(p,f,s=INK,l=3,zu=1){g.beginPath();p.forEach((q,i)=>i?g.lineTo(q[0],q[1]):g.moveTo(q[0],q[1]));if(zu)g.closePath();if(f){g.fillStyle=f;g.fill()}if(s){g.strokeStyle=s;g.lineWidth=l;g.lineJoin='round';g.lineCap='round';g.stroke()}}
const mit=(a,f)=>{const v=g.globalAlpha;g.globalAlpha=v*kl(a);f();g.globalAlpha=v};
const schatten=(x,y,r)=>{g.fillStyle='rgba(80,50,30,.2)';g.beginPath();g.ellipse(x,y,r,r*.3,0,0,PI2);g.fill()};
const kopf=(i,x,y,w,seite=0,flip=0,rot=0)=>S((seite?'s':'k')+P[i][0]+P[i][1],x,y,w*1.3,rot,flip);
const oben=(i,x,y,w=54)=>{schatten(x,y+w*.48,w*.42);kopf(i,x,y,w)};
/** Ganze Figur von der Seite, Fuesse auf y. pose: 'run' | 'steh' | 'sitz' | 'zieh' */
function fig(i,x,y,u=70,pose='steh',flip=0,cyc=t*1.8){const n=(pose==='run'?'lauf_'+(1+Math.floor(cyc*8+i*3)%8):pose)+P[i][1],m=M[n];if(!m)return;const k=u/102,w=m[2]*k,h=m[3]*k;schatten(x,y,u*.4);S(n,x,y-h/2,w,0,flip);kopf(i,x+(flip?-1:1)*u*.05,y-h-u*.16,u*.64,1,flip)}
function form(k,x,y,r,f,l=3){if(k===0)K(x,y,r,f||ROSA,INK,l);else if(k===1)V([[x,y-r*1.1],[x+r*1.05,y+r*.8],[x-r*1.05,y+r*.8]],f||GELB,INK,l);else if(k===2)R(x-r*.9,y-r*.9,r*1.8,r*1.8,3,f||TEAMB,INK,l);else V(Array.from({length:10},(_,i)=>{const a=-1.5708+i*.62832,q=i%2?r*.5:r*1.15;return[x+cos(a)*q,y+sin(a)*q]}),f||MINT,INK,l)}
/** Handy quer; f zeichnet auf den Bildschirm (Mitte = 0,0) */
function ph(x,y,w,h,farbe,f,rot=0){g.save();g.translate(x,y);if(rot)g.rotate(rot);R(-w/2-5,-h/2-4,w+10,h+8,10,INK,null);R(-w/2,-h/2,w,h,6,farbe||CREME,null);if(f){g.beginPath();g.rect(-w/2,-h/2,w,h);g.save();g.clip();f();g.restore()}g.restore()}
function bub(s,x,y,zx,zy,z=22,f=CREME){const L=String(s).split('\n');g.font=`${z}px ${DISP}`;const w=Math.max(...L.map(q=>g.measureText(q).width))+26,h=L.length*z*1.15+16;x=Math.max(w/2+6,Math.min(634-w/2,x));V([[x-9,y+h/2-3],[zx,zy],[x+11,y+h/2-3]],f);R(x-w/2,y-h/2,w,h,13,f);g.fillStyle=f;g.fillRect(x-9,y+h/2-7,20,6);L.forEach((q,i)=>T(q,x,y+(i-(L.length-1)/2)*z*1.15+1,z))}
const uhr=(s,x=586,y=34)=>{R(x-42,y-19,84,38,12,CREME);T(s,x,y+1,23)};
const boom=(x,y,k,r=90)=>{if(k<=0||k>=1)return;mit(1-k,()=>{for(let i=0;i<14;i++){const a=i*.449,d=r*k*(i%2?1.2:.8);V([[x+cos(a)*d,y+sin(a)*d],[x+cos(a+.2)*(d+16),y+sin(a+.2)*(d+16)],[x+cos(a-.1)*(d+20),y+sin(a-.1)*(d+20)]],[ROT,GELB,PFI,CREME][i%4],INK,2)}K(x,y,r*.5*(1-k),GELB,INK)})};
const konf=(a,b)=>{const k=(t-a)/(b-a);if(k<0||k>1)return;for(let i=0;i<34;i++){g.save();g.translate((i*97)%640,-20+((i*53)%120)+k*380);g.rotate(i+t*4);g.fillStyle=[ROSA,GELB,MINT,TEAMB,LAV][i%5];g.fillRect(-5,-3,10,7);g.restore()}};
const krone=(x,y,w)=>V([[x-w/2,y],[x-w/2,y-w*.55],[x-w*.22,y-w*.25],[x,y-w*.7],[x+w*.22,y-w*.25],[x+w/2,y-w*.55],[x+w/2,y]],GOLD);
const kreuz=(x,y,r,c=ROT)=>{for(const[f,l]of[[INK,r*.75],[c,r*.42]]){g.lineCap='round';V([[x-r,y-r],[x+r,y+r]],0,f,l,0);V([[x+r,y-r],[x-r,y+r]],0,f,l,0)}},haken=(x,y,r)=>{for(const[f,l]of[[INK,r*.8],[GRUEN,r*.45]])V([[x-r,y],[x-r*.25,y+r*.75],[x+r,y-r*.75]],0,f,l,0)};
const pfeil=(x,y,X,Y,c=ROT,l=6)=>{const a=Math.atan2(Y-y,X-x),e=[X-cos(a)*10,Y-sin(a)*10];for(const[f,q]of[[INK,l+5],[c,l]])V([[x,y],e],0,f,q,0);V([[X,Y],[X-cos(a-.5)*20,Y-sin(a-.5)*20],[X-cos(a+.5)*20,Y-sin(a+.5)*20]],c)};
/** Steuerung der Handy-Spiele: Joystick links, Knopf rechts */
function pad(dx,dy,knopf,druck){mit(.92,()=>{K(58,302,38,'rgba(255,249,238,.75)');K(58+dx*17,302+dy*17,19,ROSA);if(knopf){K(582,302,(druck?32:36),druck?GELB:PFI);g.font=`17px ${DISP}`;T(knopf,582,303,Math.min(18,17*58/g.measureText(knopf).width))}})}
// ---- Hintergruende
function falt(a,b,q=80){g.fillStyle=a;g.fillRect(0,0,640,360);g.fillStyle=b;for(let y=0;y<360;y+=q)for(let x=0;x<640;x+=q){g.beginPath();if((x+y)/q&1){g.moveTo(x,y);g.lineTo(x+q,y);g.lineTo(x,y+q)}else{g.moveTo(x+q,y);g.lineTo(x+q,y+q);g.lineTo(x,y+q)}g.fill()}}
const wiese=()=>falt('#DDF1D8','#D0EACB'),holz=()=>falt('#FBE7C8','#F7DDB6'),wasser=()=>falt('#C4E7FA','#B4DFF7'),stein=()=>falt('#EEE6F6','#E5DAF1'),nacht=()=>falt('#3B3558','#443D66');
const raum=(w='#FFE3D3',b='#FFD8C4')=>{falt(w,b,90);g.fillStyle='#E9B98A';g.fillRect(0,300,640,60)};
/** n Leute hinter dem Tisch, jeder mit Handy. o = {weg:[..Zeit je Person], f(i,x) Handy-Inhalt} */
function tisch(n,o={}){raum(o.w,o.b);const a=640/n;for(let i=0;i<n;i++){const x=a*(i+.5),w=o.weg?.[i]?seg(o.weg[i],o.weg[i]+.7):0;mit(1-w,()=>{kopf(o.p?o.p[i]:i,x,(o.y||178)+w*120+sin(t*2.2+i*1.7)*2.5,o.g||92)})}V([[-20,236],[660,236],[700,380],[-60,380]],'#D9A877');V([[-20,236],[660,236],[663,247],[-23,247]],'#EBC993',null);for(let i=0;i<n;i++){const x=a*(i+.5);mit(o.weg?.[i]&&t>o.weg[i]?.3:1,()=>ph(x,298,Math.min(116,a-22),66,o.farbe?o.farbe(i):CREME,()=>o.f&&o.f(i)))}return i=>a*(i+.5)}
const hand=(x,y,n,c='#FBD9B8')=>{for(let i=0;i<5;i++){const a=-2.35+i*.4,l=i<n?34:11;for(const[f,q]of[[INK,15],[c,10]])V([[x+cos(a)*12,y+sin(a)*12],[x+cos(a)*(12+l),y+sin(a)*(12+l)]],0,f,q,0)}K(x,y,17,c)};
const muenze=(x,y,r=13)=>{K(x,y,r,GOLD);K(x,y,r*.6,null,'#B97F1B',2)};
