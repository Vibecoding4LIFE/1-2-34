import { createRequire } from 'node:module';
import fs from 'node:fs';
const { chromium } = createRequire(import.meta.url)('playwright');


// ---------- Figuren (viewBox -6 -6 112 112). Klassen: b l d a e = Farbrollen, w weiß, k Pupille, m Linie, n = ohne Kontur
const SP = {
 fuchs: { v:{b:'#ff8a3d',l:'#fff1dc',d:'#3a1f5e',a:'#ff6f9f',e:'#35c8ff'}, svg:(mood)=>`
  <path class="b" d="M16 46 L12 10 L42 30 Z"/><path class="b" d="M84 46 L88 10 L58 30 Z"/>
  <path class="d n" d="M20 36 L19 21 L32 29 Z"/><path class="d n" d="M80 36 L81 21 L68 29 Z"/>
  <path class="b" d="M50 24 C72 24 92 36 94 58 C82 80 66 90 50 90 C34 90 18 80 6 58 C8 36 28 24 50 24 Z"/>
  <path class="l n" d="M50 60 C60 52 80 52 94 58 C82 80 66 90 50 90 C34 90 18 80 6 58 C20 52 40 52 50 60 Z"/>
  ${mood==='cheer'?`<path class="m" d="M28 53 Q34 44 40 53"/><path class="m" d="M60 53 Q66 44 72 53"/>`
   :mood==='shock'?`<circle class="w" cx="34" cy="50" r="8"/><circle class="w" cx="66" cy="50" r="8"/><circle class="k n" cx="34" cy="51" r="3.5"/><circle class="k n" cx="66" cy="51" r="3.5"/>`
   :mood==='sad'?`<ellipse class="k n" cx="34" cy="52" rx="5" ry="6.5"/><ellipse class="k n" cx="66" cy="52" rx="5" ry="6.5"/><circle class="w n" cx="35.8" cy="49.5" r="1.8"/><circle class="w n" cx="67.8" cy="49.5" r="1.8"/><path class="m" d="M26 41 L42 46 M74 41 L58 46"/><path class="e n" d="M30 60 Q27 68 31 70 Q35 68 32 60 Z"/>`
   :`<ellipse class="k n" cx="34" cy="50" rx="5" ry="6.5"/><ellipse class="k n" cx="66" cy="50" rx="5" ry="6.5"/><circle class="w n" cx="35.8" cy="47.5" r="1.8"/><circle class="w n" cx="67.8" cy="47.5" r="1.8"/>`}
  <path class="d" d="M44 70 Q50 67 56 70 Q50 78 44 70 Z"/>
  ${mood==='cheer'?`<path class="d" d="M40 78 Q50 94 60 78 Z"/>`:mood==='shock'?`<ellipse class="d" cx="50" cy="84" rx="5" ry="6.5"/>`:mood==='sad'?`<path class="m" d="M42 85 Q50 79 58 85"/>`:`<path class="m" d="M42 80 Q50 85 58 80"/>`}
  <circle class="a n" cx="20" cy="66" r="5" opacity=".55"/><circle class="a n" cx="80" cy="66" r="5" opacity=".55"/>`},
 panda: { v:{b:'#ffffff',l:'#ffffff',d:'#2a1a47',a:'#ff6f9f',e:'#35c8ff'}, svg:()=>`
  <circle class="d" cx="20" cy="22" r="13"/><circle class="d" cx="80" cy="22" r="13"/>
  <ellipse class="l" cx="50" cy="56" rx="42" ry="36"/>
  <ellipse class="d" cx="33" cy="52" rx="10" ry="13" transform="rotate(20 33 52)"/><ellipse class="d" cx="67" cy="52" rx="10" ry="13" transform="rotate(-20 67 52)"/>
  <circle class="w n" cx="34" cy="51" r="4.6"/><circle class="w n" cx="66" cy="51" r="4.6"/>
  <circle class="k n" cx="35" cy="52" r="2.4"/><circle class="k n" cx="65" cy="52" r="2.4"/>
  <ellipse class="d" cx="50" cy="66" rx="6.5" ry="4.4"/><path class="m" d="M43 74 Q50 80 57 74"/>
  <circle class="a n" cx="19" cy="70" r="5" opacity=".55"/><circle class="a n" cx="81" cy="70" r="5" opacity=".55"/>`},
 krake: { v:{b:'#ff6fa5',l:'#ffc2da',d:'#3a1f5e',a:'#ffd23f',e:'#35c8ff'}, svg:()=>`
  <path class="b" d="M14 62 C6 78 10 94 22 92 C30 90 24 78 30 76 C32 90 42 96 46 88 C48 84 52 84 54 88 C58 96 68 90 70 76 C76 78 70 90 78 92 C90 94 94 78 86 62 Z"/>
  <path class="b" d="M50 8 C78 8 92 30 90 56 C88 70 70 76 50 76 C30 76 12 70 10 56 C8 30 22 8 50 8 Z"/>
  <ellipse class="l n" cx="32" cy="24" rx="8" ry="4.5" transform="rotate(-30 32 24)" opacity=".7"/>
  <circle class="l n" cx="22" cy="84" r="2.4"/><circle class="l n" cx="78" cy="84" r="2.4"/><circle class="l n" cx="38" cy="86" r="2.4"/><circle class="l n" cx="62" cy="86" r="2.4"/>
  <circle class="w" cx="36" cy="46" r="10"/><circle class="w" cx="64" cy="46" r="10"/>
  <circle class="k n" cx="38" cy="47" r="5"/><circle class="k n" cx="62" cy="47" r="5"/><circle class="w n" cx="40" cy="45" r="1.8"/><circle class="w n" cx="64" cy="45" r="1.8"/>
  <path class="m" d="M43 64 Q50 70 57 64"/><circle class="a n" cx="20" cy="60" r="5" opacity=".6"/><circle class="a n" cx="80" cy="60" r="5" opacity=".6"/>`},
 roboter: { v:{b:'#7da2ff',l:'#e3ebff',d:'#23163f',a:'#ffd23f',e:'#35c8ff'}, svg:()=>`
  <path class="m" d="M50 24 V10"/><circle class="a" cx="50" cy="8" r="5.5"/>
  <rect class="b" x="3" y="42" width="12" height="24" rx="5"/><rect class="b" x="85" y="42" width="12" height="24" rx="5"/>
  <rect class="l" x="11" y="22" width="78" height="68" rx="24"/>
  <rect class="d" x="21" y="34" width="58" height="32" rx="13"/>
  <rect class="e n" x="29" y="43" width="13" height="14" rx="6"/><rect class="e n" x="58" y="43" width="13" height="14" rx="6"/>
  <rect class="d" x="35" y="73" width="30" height="10" rx="5"/>
  <path class="g" d="M43 73 V83 M50 73 V83 M57 73 V83"/>
  <circle class="a n" cx="21" cy="78" r="3.4"/><circle class="a n" cx="79" cy="78" r="3.4"/>`},
 frosch: { v:{b:'#4ccf6a',l:'#d9ffc9',d:'#1f3a3a',a:'#ff6f9f',e:'#35c8ff'}, svg:()=>`
  <circle class="b" cx="27" cy="27" r="17"/><circle class="b" cx="73" cy="27" r="17"/>
  <path class="b" d="M50 30 C77 30 95 46 95 66 C95 84 74 93 50 93 C26 93 5 84 5 66 C5 46 23 30 50 30 Z"/>
  <path class="l n" d="M30 80 Q50 92 70 80 Q50 88 30 80 Z" opacity=".0"/>
  <circle class="w" cx="27" cy="27" r="10.5"/><circle class="w" cx="73" cy="27" r="10.5"/>
  <circle class="k n" cx="29" cy="28" r="5.2"/><circle class="k n" cx="71" cy="28" r="5.2"/><circle class="w n" cx="31" cy="26" r="1.8"/><circle class="w n" cx="73" cy="26" r="1.8"/>
  <circle class="d n" cx="44" cy="52" r="2.2"/><circle class="d n" cx="56" cy="52" r="2.2"/>
  <path class="m" d="M20 66 Q50 88 80 66"/>
  <circle class="a n" cx="16" cy="76" r="5" opacity=".6"/><circle class="a n" cx="84" cy="76" r="5" opacity=".6"/>`},
 einhorn: { v:{b:'#ff8ce0',l:'#ffffff',d:'#3a1f5e',a:'#ffd23f',e:'#35c8ff'}, svg:()=>`
  <path class="b" d="M28 32 C6 38 2 64 12 86 C18 72 22 64 32 58 Z"/>
  <path class="l" d="M26 36 L22 12 L46 28 Z"/><path class="l" d="M74 36 L78 12 L54 28 Z"/>
  <path class="a" d="M43 30 L50 0 L57 30 Z"/><path class="m2" d="M45 22 L55 18 M46 14 L53 11"/>
  <path class="l" d="M50 26 C74 26 90 42 90 62 C90 80 72 92 50 92 C28 92 10 80 10 62 C10 42 26 26 50 26 Z"/>
  <path class="b" d="M28 40 C40 30 58 30 74 38 C64 46 54 44 46 52 C42 46 34 44 28 40 Z"/>
  <ellipse class="k n" cx="34" cy="62" rx="5" ry="6.5"/><ellipse class="k n" cx="66" cy="62" rx="5" ry="6.5"/><circle class="w n" cx="35.8" cy="59.5" r="1.8"/><circle class="w n" cx="67.8" cy="59.5" r="1.8"/>
  <circle class="d n" cx="44" cy="80" r="1.8"/><circle class="d n" cx="56" cy="80" r="1.8"/><path class="m" d="M43 85 Q50 90 57 85"/>
  <circle class="b n" cx="21" cy="74" r="5" opacity=".7"/><circle class="b n" cx="79" cy="74" r="5" opacity=".7"/>`},
};
const ROSTER = [
 {sp:'fuchs',name:'Lisa',pc:'#8b5cff',score:55},{sp:'panda',name:'Du',pc:'#ff3d7f',score:45},{sp:'krake',name:'Tom',pc:'#2ec5ff',score:32},
 {sp:'roboter',name:'Mia',pc:'#ffb000',score:30},{sp:'frosch',name:'Jonas',pc:'#ff6a3d',score:24},{sp:'einhorn',name:'Kim',pc:'#00e5c7',score:18}];

const addS = (s) => s.replace(/class="([^"]+)"/g,(m,c)=>{const t=c.split(' ');return t.includes('n')||t.includes('m')||t.includes('g')||t.includes('m2')?`class="${c}"`:`class="${c} s"`;});
function charSvg(sp, pc, mood, uid, opts={}) {
  const S = SP[sp]; const v = S.v;
  return `<svg viewBox="-8 -8 116 116" style="--b:${v.b};--l:${v.l};--d:${v.d};--a:${v.a};--e:${v.e};--pc:${pc}" ${opts.id?`id="${opts.id}"`:''}>
   <defs><filter id="st${uid}" x="-20%" y="-20%" width="150%" height="150%"><feMorphology in="SourceAlpha" operator="dilate" radius="3.2" result="d"/><feFlood flood-color="#fff"/><feComposite in2="d" operator="in" result="wh"/><feOffset in="d" dx="4.5" dy="5.5" result="o"/><feFlood flood-color="${pc}"/><feComposite in2="o" operator="in" result="sh"/><feMerge><feMergeNode in="sh"/><feMergeNode in="wh"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>
   <g class="chr">${addS(S.svg(mood))}</g></svg>`;
}
const shade = (hex,f)=>{const n=parseInt(hex.slice(1),16);const c=[n>>16,(n>>8)&255,n&255].map(x=>Math.max(0,Math.min(255,Math.round(x*f))));return '#'+c.map(x=>x.toString(16).padStart(2,'0')).join('');};

let uidc=0;
function fig(style, r, size, mood='happy', crown=false) {
  const uid = ++uidc;
  const crownSvg = crown ? `<svg class="crown" viewBox="0 0 52 36" style="width:${size*0.42}px;left:${size*0.29}px;top:${-size*0.22}px"><path d="M4 32 L2 8 L16 20 L26 4 L36 20 L50 8 L48 32 Z" fill="#ffd23f" stroke="#1b0a3c" stroke-width="3.5" stroke-linejoin="round"/></svg>` : '';
  if (style==='pixel') return `<div class="fig pixel" style="width:${size}px;height:${size}px;--pc:${r.pc}"><canvas class="pix" data-sp="${r.sp}" data-mood="${mood}" data-pc="${r.pc}" style="width:${size*0.86}px;height:${size*0.86}px"></canvas>${crownSvg}</div>`;
  return `<div class="fig ${style}" style="width:${size}px;height:${size}px;--pc:${r.pc};--pcd:${shade(r.pc,.72)}"><div class="bd"></div><div class="ch ${style==='sticker'?'stk':''}" ${style==='sticker'?`style="filter:url(#st${uid})"`:''}>${charSvg(r.sp,r.pc,mood,uid)}</div>${crownSvg}</div>`;
}


export { SP, ROSTER, fig, shade, chromium };
export const FIGCSS = `  /* figure base */
  .fig{position:relative;flex:none}.fig .bd,.fig .ch{position:absolute;inset:0}.fig svg{width:100%;height:100%;overflow:visible;display:block}
  .crown{position:absolute;z-index:3;height:auto}
  .b{fill:var(--b)}.l{fill:var(--l)}.d{fill:var(--d)}.a{fill:var(--a)}.e{fill:var(--e)}.w{fill:#fff}.k{fill:#1b0a3c}
  .m{fill:none;stroke:var(--d);stroke-width:3.4;stroke-linecap:round;stroke-linejoin:round}.g{fill:none;stroke:var(--l);stroke-width:2.2;stroke-linecap:round}.m2{fill:none;stroke:#1b0a3c;stroke-width:2.4;stroke-linecap:round}
  /* Gummi */
  .gummi .bd{border-radius:50%;background:radial-gradient(circle at 32% 26%,rgba(255,255,255,.55) 0,rgba(255,255,255,0) 38%),var(--pc);border:${'4px'} solid #0b0320;box-shadow:0 6px 0 #0b0320}
  .gummi .ch{inset:7% 7% 3% 7%}.gummi .s{stroke:#1b0a3c;stroke-width:4.4;stroke-linejoin:round;stroke-linecap:round}.gummi .m{stroke:#1b0a3c}
  /* Sticker */
  .sticker .ch{inset:6%}.sticker .s{stroke:none}.sticker .m{stroke:#1b0a3c}
  /* Papier */
  .papier .bd{border-radius:50%;background:var(--pc);box-shadow:inset 0 3px 6px rgba(255,255,255,.35),inset 0 -6px 10px rgba(0,0,0,.28),0 0 0 6px var(--pcd),0 12px 20px rgba(0,0,0,.45)}
  .papier .bd:after{content:"";position:absolute;inset:11%;border-radius:50%;background:radial-gradient(circle at 40% 30%,rgba(255,255,255,.22),rgba(0,0,0,0) 70%);box-shadow:0 3px 6px rgba(0,0,0,.35)}
  .papier .ch{inset:9% 8% 5% 8%}.papier .s{stroke:none;filter:url(#paper)}.papier .n{filter:none}
  /* Neon */
  .neon .bd{border-radius:50%;background:radial-gradient(circle,#1b0a4a 0,#0a0420 70%);border:3px solid var(--pc);box-shadow:0 0 14px var(--pc),inset 0 0 18px rgba(255,255,255,.08)}
  .neon .ch{inset:9% 8% 5% 8%}.neon svg{filter:drop-shadow(0 0 3px var(--pc)) drop-shadow(0 0 7px var(--pc))}
  .neon .b,.neon .l,.neon .d,.neon .a,.neon .e{fill:var(--pc);fill-opacity:.14;stroke:#fff;stroke-width:3;stroke-linejoin:round}
  .neon .b.s,.neon .l.s,.neon .d.s,.neon .a.s{stroke:var(--pc)}.neon .n{stroke:none}.neon .d.n,.neon .e.n{fill:var(--pc);fill-opacity:.9}.neon .k{fill:#fff}.neon .w{fill:#fff;fill-opacity:.9;stroke:none}.neon .a.n,.neon .b.n{fill:var(--pc);fill-opacity:.35}.neon .l.n{fill:var(--pc);fill-opacity:.22;stroke:#fff;stroke-opacity:.85;stroke-width:2.2}
  .neon .m,.neon .g,.neon .m2{stroke:var(--pc);stroke-width:3}
  /* Pixel */
  .pixel{background:var(--pc);box-shadow:0 0 0 ${'4px'} #0b0320,6px 6px 0 4px #0b0320;display:flex;align-items:center;justify-content:center}
  .pixel canvas{image-rendering:pixelated}
`;
