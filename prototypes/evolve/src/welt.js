// Welt: Höhenkarte (Inseln, Watt, Meer) + Wasserstand. Der Wasserstand allein entscheidet, was Land ist.
const HALB = 2500, HN = 768, EBBE = -.27, FLUT = .1;
const INSEL = [{ x: -1180, y: -1130, r: 760 }, { x: 1180, y: -1130, r: 740 }, { x: -1200, y: 1150, r: 300, riff: 1 }, { x: 1190, y: 1150, r: 780 }], QUELLE = { x: 0, y: 0, r: 250 };
function nh(x, y, s) { let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s, 1442695041); h = Math.imul(h ^ (h >>> 13), 1274126177); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; }
function noise(x, y, s) { const i = Math.floor(x), j = Math.floor(y), u = x - i, v = y - j, a = u * u * (3 - 2 * u), b = v * v * (3 - 2 * v); return lerp(lerp(nh(i, j, s), nh(i + 1, j, s), a), lerp(nh(i, j + 1, s), nh(i + 1, j + 1, s), a), b) * 2 - 1; }
function fbm(x, y, s, o = 4) { let v = 0, a = .5; for (let i = 0; i < o; i++) { v += a * noise(x, y, s + i); x = x * 2.03 + 7.1; y = y * 2.03 + 3.7; a *= .5; } return v; }
const HM = new Float32Array(HN * HN), BM = new Uint8Array(HN * HN * 4);
function buildHeight() {
  for (let j = 0; j < HN; j++) for (let i = 0; i < HN; i++) {
    const x = (i / (HN - 1) * 2 - 1) * HALB, y = (j / (HN - 1) * 2 - 1) * HALB, n = fbm(x / 520, y / 520, 5), n2 = fbm(x / 150, y / 150, 19, 3); let h = -9, w = [];
    for (const q of INSEL) { const d = Math.hypot(x - q.x, y - q.y); h = Math.max(h, q.riff ? Math.max((q.r - d) / 820, -.46 - Math.max(0, d - 900) / 1500) : (q.r - d) / 1750); w.push(Math.pow(Math.max(0, 1.75 - d / 1150), 6)); }
    const dq = Math.hypot(x, y), cq = Math.max(0, 1 - dq / 620); h = Math.max(h, (QUELLE.r - dq) / 1500);
    // Rinnen: auch bei Ebbe Wasserwege
    const rn = Math.abs(noise(x / 700 + 3, y / 700, 77) + noise(x / 310, y / 310, 78) * .4); h -= Math.pow(clamp(1 - rn / .2, 0, 1), 1.6) * .26 * clamp(1 - (h + .02) / .12, 0, 1);
    h += n * .13 + n2 * .035; const e = Math.max(Math.abs(x), Math.abs(y)); h -= Math.max(0, (e - 2150) / 350) * .5; h = Math.max(h, -.75);
    HM[j * HN + i] = h; const s = w.reduce((a, b) => a + b, 0) + 1e-6, k = (j * HN + i) * 4; w.forEach((v, c) => { BM[k + c] = Math.round(v / s * 255); }); if (cq > 0) { /* Quelle: Mischung aus allen */ }
  }
}
function hoehe(x, y) { const u = clamp((x / HALB + 1) / 2 * (HN - 1), 0, HN - 1.001), v = clamp((y / HALB + 1) / 2 * (HN - 1), 0, HN - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = j * HN + i; return lerp(lerp(HM[k], HM[k + 1], a), lerp(HM[k + HN], HM[k + HN + 1], a), b); }
function weltBei(x, y) { let b = 0, m = 1e9; INSEL.forEach((q, i) => { const d = Math.hypot(x - q.x, y - q.y); if (d < m) { m = d; b = i; } }); return b; }

// ---------- Boden und Wasser auf der Grafikkarte. Die fünf Bodenkacheln werden einmal gebacken (für Roblox als PNG exportierbar).
const VS = `#version 300 es
in vec2 p;out vec2 v;void main(){v=p*.5+.5;gl_Position=vec4(p,0,1);}`;
const NOISE = `
float H(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}
vec2 H2(vec2 p){vec3 q=fract(vec3(p.xyx)*vec3(.1031,.1030,.0973));q+=dot(q,q.yzx+33.33);return fract((q.xx+q.yz)*q.zy);}
float N(vec2 p,float P){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(H(mod(i,P)),H(mod(i+vec2(1,0),P)),f.x),mix(H(mod(i+vec2(0,1),P)),H(mod(i+vec2(1,1),P)),f.x),f.y);}
float F(vec2 p,float P){float a=.5,s=0.;for(int i=0;i<5;i++){s+=a*N(p,P);p*=2.;P*=2.;a*=.5;}return s;}
vec3 V(vec2 p,float P){vec2 i=floor(p),f=fract(p);float a=9.,b=9.,id=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 g=vec2(x,y),c=mod(i+g,P),o=H2(c)*.86+.07;float d=length(g+o-f);if(d<a){b=a;a=d;id=H(c+9.);}else if(d<b)b=d;}return vec3(a,b,id);}`;
const FS_TILE = `#version 300 es
precision highp float;in vec2 v;out vec4 o;uniform int k;${NOISE}
float blade(vec2 u,float P,float s){vec2 g=floor(u);float r=0.;for(int y=-1;y<2;y++)for(int x=-1;x<2;x++){vec2 c=g+vec2(x,y),q=H2(mod(c,P)+s);vec2 d=u-c-q;float a=(q.x-.5)*2.2+1.2;vec2 e=vec2(cos(a),sin(a));float l=dot(d,e),w=dot(d,vec2(-e.y,e.x))+l*l*.35*(q.y-.5);r=max(r,smoothstep(.13,.02,abs(w)/(1.05-l*.9+.001))*step(0.,l)*step(l,.95)*(.45+.55*l)*(.6+.4*q.y));}return r;}
void main(){vec2 u=v;vec3 c;float n=F(u*6.,6.),m=F(u*24.,24.),g=F(u*90.,90.);
if(k==0){vec3 a=vec3(.13,.2,.075),b=vec3(.25,.36,.12);c=mix(a,b,smoothstep(.3,.65,n+m*.3-.12));float e=F(u*10.+3.,10.);c=mix(c,vec3(.2,.145,.085)*(.8+g*.6),smoothstep(.53,.66,e));
 float bl=blade(u*46.,46.,1.),b2=blade(u*30.+.5,30.,7.);c=mix(c,vec3(.36,.54,.17)*(.7+n*.7),bl*.62*(1.-smoothstep(.55,.66,e)*.7));c=mix(c,vec3(.52,.68,.25),b2*.4*(1.-smoothstep(.5,.62,e)));
 vec3 w=V(u*26.,26.);float lf=smoothstep(.17,.13,w.x)*step(.74,w.z);c=mix(c,mix(vec3(.62,.36,.12),vec3(.75,.6,.2),fract(w.z*17.)),lf*.85);c*=.78+g*.45;}
else if(k==1){c=mix(vec3(.86,.75,.54),vec3(.97,.89,.7),n*.9+.1);float r=sin((u.y*30.+F(u*8.,8.)*3.2)*6.2832);c*=.965+.05*r;c*=.9+g*.21;vec3 w=V(u*34.,34.);float s=smoothstep(.15,.1,w.x)*step(.86,w.z);c=mix(c,mix(vec3(.98,.95,.9),vec3(.88,.5,.42),fract(w.z*31.)),s);c=mix(c,vec3(.55,.42,.28),smoothstep(.2,.16,w.x)*(1.-smoothstep(.16,.12,w.x))*step(.86,w.z)*.5);vec3 q=V(u*90.,90.);c=mix(c,vec3(.58,.45,.32),smoothstep(.22,.1,q.x)*step(.86,q.z)*.6);}
else if(k==2){vec2 q=u+vec2(F(u*12.,12.),F(u*12.+5.,12.))*.03;vec3 w=V(q*8.,8.),x=V(q*20.,20.);float e=w.y-w.x,e2=x.y-x.x;c=mix(vec3(.86,.79,.74),vec3(.97,.94,.9),n+.12)*(.95+.09*w.z);c=mix(c,vec3(.93,.7,.62),smoothstep(.5,.75,F(u*5.+2.,5.))*.4);c*=.86+.14*smoothstep(0.,.35,e);c=mix(c,vec3(1.,.995,.98),smoothstep(.11,.05,e)*.95);c=mix(c,vec3(.68,.55,.5),smoothstep(.035,.0,e)*.65);c=mix(c,vec3(.75,.65,.6),smoothstep(.05,.01,e2)*.3);c*=.93+g*.15;}
else if(k==3){vec3 a=vec3(.26,.34,.17),b=vec3(.41,.47,.22);c=mix(a,b,n+m*.3-.1);float bl=blade(u*44.,44.,3.);c=mix(c,vec3(.57,.62,.32),bl*.55);float h=smoothstep(.47,.6,F(u*9.+1.,9.));vec3 w=V(u*60.,60.);c=mix(c,mix(vec3(.42,.2,.45),vec3(.78,.46,.76),w.z)*(1.15-w.x*.9),h*smoothstep(.55,.3,w.x)*.92);float s=smoothstep(.56,.63,F(u*7.+9.,7.));vec3 q=V(u*18.,18.);vec3 st=mix(vec3(.45,.45,.46),vec3(.66,.64,.62),q.z)*(.78+g*.5)*(.65+.35*smoothstep(0.,.13,q.y-q.x));c=mix(c,st,s);c*=.84+g*.32;}
else if(k==4){c=mix(vec3(.45,.35,.24),vec3(.62,.5,.35),n*.8+.15);float ph=(u.x*22.+F(u*7.,7.)*4.5+sin(u.y*6.2832*2.)*.3)*6.2832,r=sin(ph);c*=.92+.09*smoothstep(-.8,.9,r);c+=vec3(.09,.1,.1)*smoothstep(.45,1.,sin(ph+1.1))*m;c=mix(c,vec3(.37,.4,.38),smoothstep(-.4,-1.,r)*.4);vec3 w=V(u*22.,22.);float d=smoothstep(.2,.05,w.x)*step(.86,w.z);c=mix(c,vec3(.36,.26,.17),d*.75);c+=.09*smoothstep(.05,.0,abs(w.x-.13))*step(.86,w.z);c*=.9+g*.2;}
else{vec2 q=u+vec2(F(u*5.,5.),F(u*5.+3.,5.))*.09;vec3 w=V(q*7.,7.),x=V(q*13.+.4,13.);float a=smoothstep(.3,.0,w.y-w.x),b=smoothstep(.34,.0,x.y-x.x);a=a*a*a;b=b*b*b;c=vec3(a*.6+b*.4,n,m);}
o=vec4(clamp(c,0.,1.),1);}`;
const FS_WELT = `#version 300 es
precision highp float;precision highp sampler2DArray;in vec2 v;out vec4 o;uniform sampler2D hm,bm;uniform sampler2DArray ta;uniform vec2 cam,ext;uniform float T,t,fl;
vec3 S(vec2 w,float k,float s){vec3 c=texture(ta,vec3(w/s,k)).rgb;return k>4.5?c:mix(textureLod(ta,vec3(w/s,k),7.).rgb,c,.3);} // Boden bewusst ruhig, damit die Tiere vorn stehen
void main(){vec2 w=cam+vec2(v.x-.5,.5-v.y)*ext;vec2 u=w/${HALB}.*.5+.5;float h=texture(hm,u).r;vec4 b=texture(bm,u);float e=1./${HN}.;
float hx=texture(hm,u+vec2(e,0)).r-texture(hm,u-vec2(e,0)).r,hy=texture(hm,u+vec2(0,e)).r-texture(hm,u-vec2(0,e)).r;
vec3 n1=S(w,5.,1500.);float j=(n1.g-.45)*.09+(S(w,5.,260.).b-.5)*.03;
vec4 q=pow(b+(vec4(S(w,0.,640.).g,S(w,3.,640.).g,S(w,1.,560.).r,S(w,2.,760.).r)-.5)*.12,vec4(5.));q=max(q,vec4(1e-4));q/=q.x+q.y+q.z+q.w;
vec3 land=S(w,0.,640.)*q.x+S(w,3.,640.)*q.y+S(w,1.,560.)*q.z+S(w,2.,760.)*q.w;land*=.82+.36*n1.g;land*=1.+.32*q.x;
float qd=length(w);land=mix(land,mix(S(w,1.,560.),vec3(.32,.52,.36),.35),smoothstep(330.,230.,qd+j*900.)*.8);
vec3 watt=S(w,4.,520.),bed=S(w,1.,700.)*vec3(.86,.88,.82);
float ls=${FLUT.toFixed(2)}+.02;vec3 c=mix(watt,land,smoothstep(ls-.03,ls+.03,h+j));c=mix(bed,c,smoothstep(-.36,-.24,h+j));
float saum=smoothstep(.035,.0,abs(h+j-ls));c*=1.-.32*saum;c*=1.+clamp((hx+hy)*-5.5,-.28,.28);
float d=T-h,dj=d+j*.55;float wet=smoothstep(-.07,-.0,dj);c*=1.-.36*wet;
float ca=S(w+vec2(t*9.,t*6.),5.,430.).r*S(w-vec2(t*8.,-t*5.),5.,370.).r;
if(dj>-.03){float dp=max(dj,0.);vec3 deep=mix(vec3(.015,.17,.27),vec3(.02,.27,.36),n1.g),sh=vec3(.12,.62,.66);vec3 wc=mix(sh,deep,smoothstep(.0,.42,dp));float al=smoothstep(.0,.05,dp)*(.42+.5*smoothstep(.03,.38,dp));
 vec3 un=c+vec3(.55,.75,.62)*ca*1.*smoothstep(.015,.08,dp)*(1.-smoothstep(.22,.5,dp));vec3 r=mix(un,wc,al);
 float gl=S(w*vec2(1.,1.35)+vec2(-t*14.,t*4.),5.,610.).r*S(w*vec2(1.2,.9)+vec2(t*11.,t*3.),5.,560.).g;r+=vec3(.7,.9,.95)*smoothstep(.3,.6,gl)*.1;
 float wv=sin(dp*95.-t*1.5+n1.g*9.);float f1=smoothstep(.012,.0,abs(dj-.006)),f2=smoothstep(.55,1.,wv)*smoothstep(.075,.015,dp)*.55;float br=S(w+vec2(t*5.,0),5.,180.).b;f1*=.55+.75*br;f2*=smoothstep(.35,.62,br);
 c=mix(c,r,smoothstep(-.004,.004,dj));c=mix(c,vec3(.95,.99,.98),clamp(f1+f2,0.,1.)*.92);}
float ed=max(abs(w.x),abs(w.y));c=mix(c,vec3(.01,.09,.16),smoothstep(2250.,2500.,ed)*.85);
vec2 vg=v-.5;c*=1.-dot(vg,vg)*.34;o=vec4(pow(c,vec3(.94)),1);}`;
class Boden {
  constructor(cv) { this.cv = cv; const g = this.g = cv.getContext('webgl2', { antialias: false, alpha: false, preserveDrawingBuffer: false }); if (!g) throw new Error('webgl2');
    const prog = fs => { const p = g.createProgram(); for (const [k, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, fs]]) { const h = g.createShader(k); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(h)); g.attachShader(p, h); } g.bindAttribLocation(p, 0, 'p'); g.linkProgram(p); return p; };
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.kp = prog(FS_TILE); this.wp = prog(FS_WELT); const Q = this.Q = 1024, ta = this.ta = g.createTexture(); g.bindTexture(g.TEXTURE_2D_ARRAY, ta); g.texStorage3D(g.TEXTURE_2D_ARRAY, 11, g.RGBA8, Q, Q, 6);
    const fb = this.fb = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, fb); g.useProgram(this.kp); g.viewport(0, 0, Q, Q); for (let k = 0; k < 6; k++) { g.framebufferTextureLayer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, ta, 0, k); g.uniform1i(g.getUniformLocation(this.kp, 'k'), k); g.drawArrays(g.TRIANGLES, 0, 3); }
    g.bindFramebuffer(g.FRAMEBUFFER, null); g.generateMipmap(g.TEXTURE_2D_ARRAY); const P = (k, a) => g.texParameteri(g.TEXTURE_2D_ARRAY, k, a); P(g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); P(g.TEXTURE_MAG_FILTER, g.LINEAR); P(g.TEXTURE_WRAP_S, g.REPEAT); P(g.TEXTURE_WRAP_T, g.REPEAT);
    const tx = (u, i, f, y, d) => { const x = g.createTexture(); g.activeTexture(g.TEXTURE0 + u); g.bindTexture(g.TEXTURE_2D, x); g.texImage2D(g.TEXTURE_2D, 0, i, HN, HN, 0, f, y, d); for (const [k, a] of [[g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR], [g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE]]) g.texParameteri(g.TEXTURE_2D, k, a); };
    tx(1, g.R16F, g.RED, g.FLOAT, HM); tx(2, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, BM); g.activeTexture(g.TEXTURE0); g.bindTexture(g.TEXTURE_2D_ARRAY, ta);
    this.u = {}; for (const n of ['hm', 'bm', 'ta', 'cam', 'ext', 'T', 't']) this.u[n] = g.getUniformLocation(this.wp, n); }
  draw(x, y, w, h, T, t) { const g = this.g, u = this.u; g.viewport(0, 0, this.cv.width, this.cv.height); g.useProgram(this.wp); g.uniform1i(u.hm, 1); g.uniform1i(u.bm, 2); g.uniform1i(u.ta, 0); g.uniform2f(u.cam, x, y); g.uniform2f(u.ext, w, h); g.uniform1f(u.T, T); g.uniform1f(u.t, t); g.drawArrays(g.TRIANGLES, 0, 3); }
  kachel(k) { const g = this.g, Q = this.Q, b = new Uint8Array(Q * Q * 4); g.bindFramebuffer(g.FRAMEBUFFER, this.fb); g.framebufferTextureLayer(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, this.ta, 0, k); g.readPixels(0, 0, Q, Q, g.RGBA, g.UNSIGNED_BYTE, b); g.bindFramebuffer(g.FRAMEBUFFER, null); const c = canvas(Q, Q); c.getContext('2d').putImageData(new ImageData(new Uint8ClampedArray(b.buffer), Q, Q), 0, 0); return c; }
}
// ---------- Pflanzen, Felsen, Futter
const DEKO = {}, FUTTER = {};
function buildDeko() {
  const shadow = p => { const s = outlined(p, 1, '#07130f', false); return s; }, add = (id, R, seed, fn, o = {}) => { const p = part(-R, -R, R, R, seed, fn, o.res || 1.5); DEKO[id] = { p: outlined(p, o.o ?? 1.4, 'rgba(30,42,34,.6)'), s: shadow(p), R, ...o }; };
  const lappen = (R, n, amp, r, sq = 1) => { const p = []; for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU, d = R * (i % 2 ? 1 - amp : 1) * (.94 + r() * .1); p.push([Math.cos(a) * d, Math.sin(a) * d * sq]); } return blob(p); };
  // Mangrovenkrone: drei glatte Blattschichten und wenige Stelzwurzeln
  for (let v = 0; v < 2; v++) add('baum' + v, 132, 200 + v, (g, r) => { const c = v ? ['#2f6b3a', '#3d8147', '#4d9552', '#62a85e'] : ['#4a7230', '#5b8839', '#6f9c45', '#86b053']; for (let i = 0; i < 7; i++) { const a = i / 7 * TAU + r() * .3; curve(g, [[Math.cos(a) * 20, Math.sin(a) * 20], [Math.cos(a + .2) * 82, Math.sin(a + .2) * 82], [Math.cos(a) * 122, Math.sin(a) * 122]], 11, '#6d4e33'); } [[102, 9], [78, 8], [52, 7], [27, 5]].forEach(([R, n], i) => { g.save(); g.translate(-i * 2, -i * 3); g.rotate(i * .6); fl(g, lappen(R, n, .16, r), c[i]); g.restore(); }); }, { dach: 1, col: 17 });
  add('farn', 58, 210, (g, r) => { for (let k = 0; k < 2; k++) for (let i = 0; i < 8; i++) { g.save(); g.rotate(i / 8 * TAU + k * .4); const l = k ? 36 : 52; fl(g, [[4, 0], [l * .5, k ? 7 : 10], [l, 0], [l * .5, k ? -7 : -10]], k ? '#6aa34a' : '#4c8a3c'); g.restore(); } }, { busch: 1 });
  add('schilf', 52, 211, (g, r) => { for (let i = 0; i < 16; i++) { const a = i / 16 * TAU + r() * .25, l = 36 + r() * 12; taper(g, Math.cos(a) * 3, Math.sin(a) * 3, a, l, 5, i % 2 ? '#7d9440' : '#97ab52', (r() - .5) * 10); } for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + .4; g.save(); g.rotate(a); fl(g, ell(24, 0, 10, 4.6), '#7b5233'); g.restore(); } }, { busch: 1 });
  const fels = (a, moos) => (g, r) => { const pts = [], n = 9; for (let i = 0; i < n; i++) { const q = i / n * TAU, d = 46 + r() * 13; pts.push([Math.cos(q) * d, Math.sin(q) * d * .9]); } const p = fl(g, pts, dunkler(a, .22)); inClip(g, p, () => { fl(g, pts.map(q => [q[0] * .84 - 4, q[1] * .82 - 6]), a); fl(g, pts.map(q => [q[0] * .5 - 9, q[1] * .46 - 13]), heller(a, .16)); if (moos) for (const [x, y, s] of [[34, 22, 13], [22, 34, 9], [-40, 14, 9]]) fl(g, ell(x, y, s, s * .7, .5), moos); }); };
  add('fels0', 64, 220, fels('#8b8c8a', '#87a052'), { col: 47 }); add('fels1', 64, 221, fels('#a39482'), { col: 47 }); add('fels2', 64, 224, fels('#83868f', '#a88ab4'), { col: 47 });
  add('heide', 48, 230, (g, r) => { fl(g, lappen(43, 8, .14, r), '#6f8f4c'); for (let i = 0; i < 26; i++) { const a = i * 2.4, d = Math.sqrt(i / 26) * 35; fl(g, ell(Math.cos(a) * d, Math.sin(a) * d, 5.6, 5), i % 2 ? '#b07bbd' : '#c795cf'); } }, { busch: 1 });
  add('kiefer', 104, 231, (g, r) => { ['#24503a', '#2f6446', '#3d7852', '#508c60'].forEach((c, k) => { const R = 96 - k * 24, n = 12 - k * 2, p = new Path2D(); for (let i = 0; i < n * 2; i++) { const a = i / (n * 2) * TAU + k * .3, d = i % 2 ? R * .7 : R; p.lineTo(Math.cos(a) * d, Math.sin(a) * d); } p.closePath(); g.fillStyle = c; g.fill(p); }); }, { dach: 1, col: 15 });
  add('hirn', 50, 240, (g, r) => { const p = fl(g, ell(0, 0, 41, 39), '#b8703a'); inClip(g, p, () => { fl(g, ell(-3, -4, 35, 33), '#d98f4c'); g.strokeStyle = '#b8703a'; g.lineWidth = 4; for (let i = -2; i < 3; i++) { g.beginPath(); for (let x = -40; x <= 40; x += 8) g.lineTo(x, i * 15 + Math.sin(x * .2 + i * 2) * 5); g.stroke(); } }); }, { col: 34, nass: 1 });
  const zweig = (c1, c2) => (g, r) => { const br = (x, y, a, l, w, d) => { const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l; curve(g, [[x, y], [X, Y]], w + 2.6, mix(c1, '#000000', .5)); curve(g, [[x, y], [X, Y]], w, mix(c1, c2, 1 - d / 4)); curve(g, [[x - w * .15, y - w * .2], [X - w * .15, Y - w * .2]], w * .28, 'rgba(255,255,255,.18)'); if (d > 0) for (const s of [-.5, .45]) br(X, Y, a + s + (r() - .5) * .35, l * .74, w * .74, d - 1); else { g.fillStyle = mix(c2, '#ffffff', .55); g.beginPath(); g.arc(X, Y, w * .62, 0, TAU); g.fill(); } }; for (let i = 0; i < 6; i++) br(0, 0, i / 6 * TAU + r() * .4, 16, 7.5, 3); };
  add('geweih', 60, 241, zweig('#a8446a', '#d98a9c'), { busch: 1, nass: 1 }); add('blau', 60, 242, zweig('#5358a0', '#93b4dc'), { busch: 1, nass: 1 });
  add('tang', 56, 243, (g, r) => { for (let i = 0; i < 26; i++) { const a = r() * TAU, l = 28 + r() * 24; taper(g, 0, 0, a, l, 5, mix('#14593f', '#8fd46a', r()), (r() - .5) * 26); } }, { busch: 1, nass: 1 });
  add('anemone', 40, 244, (g, r) => { for (let k = 0; k < 3; k++) for (let i = 0; i < 20 - k * 4; i++) { const a = i / (20 - k * 4) * TAU + r() * .2, l = 34 - k * 8, x = Math.cos(a) * l, y = Math.sin(a) * l; curve(g, [[0, 0], [x * .6 + r() * 6 - 3, y * .6 + r() * 6 - 3], [x, y]], 4.6, mix('#1f7f7a', '#8ff0cc', k / 3)); g.fillStyle = '#ff8fc0'; g.beginPath(); g.arc(x, y, 3, 0, TAU); g.fill(); } }, { nass: 1 });
  add('kristall', 58, 250, (g, r) => { for (let i = 0; i < 13; i++) { const a = i / 13 * TAU + r() * .4, l = 24 + r() * 28, w = 8 + r() * 5, c = Math.cos(a), s = Math.sin(a), P = (d, q) => [c * d - s * q, s * d + c * q]; const f = (p, col) => { g.beginPath(); p.forEach((q, j) => j ? g.lineTo(...q) : g.moveTo(...q)); g.closePath(); g.fillStyle = col; g.fill(); }; const li = (s < 0 ? .25 : 0); f([P(4, 0), P(l * .75, w), P(l, 0)], mix('#d98f86', '#ffffff', .25 + li)); f([P(4, 0), P(l * .75, -w), P(l, 0)], mix('#fbe3dc', '#ffffff', .5 + li)); curve(g, [P(5, 0), P(l, 0)], 1, 'rgba(255,255,255,.95)'); } }, { col: 30 });
  add('dorn', 56, 251, (g, r) => { for (let i = 0; i < 34; i++) { const a = r() * TAU, l = 22 + r() * 28, X = Math.cos(a) * l, Y = Math.sin(a) * l; curve(g, [[0, 0], [X * .5 + r() * 14 - 7, Y * .5 + r() * 14 - 7], [X, Y]], 2.4, mix('#5a4630', '#a88a5c', r())); for (let j = 0; j < 4; j++) { g.fillStyle = mix('#7d8a4a', '#c9d08a', r()); g.fill(ell(X * (.5 + j * .15), Y * (.5 + j * .15), 3.6, 2, a + .8)); } } }, { busch: 1 });
  add('blume', 22, 252, (g, r) => { for (let i = 0; i < 4; i++) { const x = r() * 26 - 13, y = r() * 26 - 13; for (let j = 0; j < 5; j++) { const a = j / 5 * TAU; g.fillStyle = ['#ffe27a', '#ffffff', '#f7a0d0'][i % 3]; g.fill(ell(x + Math.cos(a) * 3, y + Math.sin(a) * 3, 2.7, 1.9, a)); } g.fillStyle = '#e8862a'; g.beginPath(); g.arc(x, y, 1.7, 0, TAU); g.fill(); } }, { o: .8, flach: 1 });
  const fu = (id, seed, xp, r0, fn) => { const p = part(-22, -22, 22, 22, seed, fn, 2), o = outlined(p, 1.8, '#1a120c'); FUTTER[id] = { p: o, hell: outlined(o, 2.6, STATUS.beute, false), xp, rang: r0 }; };
  const kugel = (g, x, y, R, c) => { const q = g.createRadialGradient(x - R * .35, y - R * .4, R * .1, x, y, R); q.addColorStop(0, mix(c, '#ffffff', .65)); q.addColorStop(.45, c); q.addColorStop(1, mix(c, '#000000', .45)); g.fillStyle = q; g.beginPath(); g.arc(x, y, R, 0, TAU); g.fill(); };
  fu('beere', 1, 6, 1, g => { g.fillStyle = '#4c8a34'; g.fill(ell(-3, -9, 7, 3.4, -.5)); kugel(g, -5, 2, 6.4, '#d8325a'); kugel(g, 5, 0, 6, '#e8466a'); kugel(g, 1, 7, 6, '#c22350'); });
  fu('plankton', 2, 6, 1, (g, r) => { for (let i = 0; i < 6; i++) kugel(g, Math.cos(i * 1.1) * 8 * (i ? 1 : 0), Math.sin(i * 1.1) * 8 * (i ? 1 : 0), 3.6, ['#7dffcf', '#5fd8ff'][i % 2]); });
  fu('samen', 3, 6, 1, g => { for (const [x, y, a] of [[-6, -2, .4], [5, -4, 1.4], [1, 6, 2.4]]) { g.save(); g.translate(x, y); g.rotate(a); const q = g.createLinearGradient(0, -4, 0, 4); q.addColorStop(0, '#fff0b8'); q.addColorStop(1, '#b8792c'); g.fillStyle = q; g.fill(ell(0, 0, 7.5, 4)); curve(g, [[-5, 0], [5, 0]], .9, 'rgba(110,60,10,.6)'); g.restore(); } });
  fu('muschel', 4, 26, 2, g => { const p = blob([[-14, 6], [-10, -8], [0, -14], [10, -8], [14, 6], [4, 11], [-4, 11]]); const q = g.createLinearGradient(0, -14, 0, 12); q.addColorStop(0, '#ffe0d0'); q.addColorStop(1, '#c4567a'); g.fillStyle = q; g.fill(p); for (let i = -4; i <= 4; i++) curve(g, [[i * .8, 10], [i * 3, -11 + Math.abs(i)]], 1, 'rgba(120,30,60,.45)'); });
  fu('wurm', 5, 22, 1, g => { curve(g, [[-14, 5], [-4, -12], [2, 1]], 6.4, '#c4604a'); curve(g, [[2, 1], [7, 12], [14, -3]], 6.4, '#d97a60'); curve(g, [[-13, 3], [-4, -13], [3, 0]], 1.8, 'rgba(255,220,200,.7)'); });
  fu('frucht', 6, 80, 3, g => { g.fillStyle = '#3f7a2c'; for (let i = 0; i < 5; i++) { const a = i / 5 * TAU; g.fill(ell(Math.cos(a) * 11, Math.sin(a) * 11, 7, 3.6, a)); } kugel(g, 0, 0, 12.5, '#f0a024'); for (let i = 0; i < 9; i++) { g.fillStyle = 'rgba(150,60,0,.4)'; g.beginPath(); g.arc(Math.cos(i * 2.4) * i, Math.sin(i * 2.4) * i, .9, 0, TAU); g.fill(); } });
  fu('perle', 7, 160, 4, g => { kugel(g, 0, 0, 13, '#9fe8ff'); g.strokeStyle = 'rgba(255,190,240,.8)'; g.lineWidth = 2; g.beginPath(); g.arc(0, 0, 9, .4, 2.4); g.stroke(); });
  fu('fleisch', 8, 40, 1, g => { const p = blob([[-15, 2], [-6, -11], [8, -10], [15, 0], [6, 11], [-8, 10]]); g.fillStyle = '#b83a34'; g.fill(p); g.fillStyle = '#e8786a'; g.fill(blob([[-10, 1], [-4, -7], [6, -6], [9, 0], [3, 6], [-5, 6]])); kugel(g, 1, 0, 3.6, '#fbeedd'); });
}
