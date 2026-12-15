import { ROSTER, fig, FIGCSS, chromium } from './figlib.mjs';
const OUT = process.argv[2];

// ---------- Brett-Geometrie (wie im Entwurf A1) ----------
const TILES = [];
const row = (y, xs, types) => xs.forEach((x, i) => TILES.push([x, y, types[i]]));
row(40, [45,105,165,225,285,345], ['go','c','m','v','c','o']);
TILES.push([345,95,'p']);
row(150, [345,285,225,165,105,45], ['y','c','m','p','v','c']);
TILES.push([45,205,'o']);
row(260, [45,105,165,225,285,345], ['m','c','v','y','p','c']);
TILES.push([345,315,'m']);
row(370, [345,285,225,165,105,45], ['v','c','o','p','m','z']);
const GLYPH = { go:'GO', c:'+3', p:'−3', y:'★', m:'▶', v:'?', o:'◆', z:'ZIEL' };
const board = () => `<div class="x-board"><svg viewBox="0 0 390 420"><path d="M45 40 H345 V150 H45 V260 H345 V370 H45" class="x-track" fill="none" stroke-linejoin="round"/>${
  TILES.map(([x,y,t])=>`<rect class="t t-${t}" x="${x-22}" y="${y-22}" width="44" height="44"/><text class="tg tg-${t}" x="${x}" y="${y+5.5}" text-anchor="middle">${GLYPH[t]}</text>`).join('')
}</svg>${[[225,40,0],[219,146,2],[231,156,3],[225,260,4]].map(([x,y,k])=>`<div class="x-tok" style="left:${x/390*100}%;top:${y/420*100}%">${fig(TH.cur.fig, ROSTER[k], 34)}</div>`).join('')}</div>`;

let TH = { cur: null };

// ---------- Bildschirme ----------
const screens = (th) => {
  TH.cur = th;
  const F = th.fig;
  const start = `<div class="x-scr"><div class="x-logo"><b>1</b><i></i><b>2</b><i></i><b>34</b></div><div class="x-tag">Party-Spiele für 2 bis 12 Leute</div>
   <div class="x-hero"><div style="margin-right:-26px;margin-top:22px">${fig(F,ROSTER[1],112)}</div><div style="z-index:2">${fig(F,ROSTER[0],146,'happy',true)}</div><div style="margin-left:-26px;margin-top:22px">${fig(F,ROSTER[2],112)}</div></div>
   <div class="x-field"><span>Dein Name</span><b>Lisa</b></div>
   <div class="x-btn x-primary">Neue Runde starten</div><div class="x-btn x-second">Mit Code beitreten</div>
   <div class="x-foot">25 Minispiele · ohne App · ohne Konto</div></div>`;
  const rows = [['Lisa','Host','host'],['Du','bereit','ok'],['Tom','bereit','ok'],['Mia','wählt Figur','wait'],['Jonas','bereit','ok']].map(([n,c,k],i)=>`<div class="x-row"><span class="x-fig">${fig(F,ROSTER[[0,1,2,3,4][i]],54)}</span><b>${n}</b><span class="x-chip x-chip-${k}">${c}</span></div>`).join('');
  const lobby = `<div class="x-scr"><div class="x-lh"><span>Raum-Code</span><div class="x-code">KX72</div><div class="x-chip x-chip-ok">Link teilen</div></div>
   <div class="x-list">${rows}</div>
   <div class="x-sets"><span class="x-chip">10 Runden</span><span class="x-chip">Alle 25 Spiele</span><span class="x-chip">Ohne Teams</span></div>
   <div class="x-btn x-primary" style="margin-top:auto">Los geht's</div><div class="x-foot">Mia wählt noch ihre Figur</div></div>`;
  const nums=[9,3,15,7,12,1,16,5,10,14,2,8,6,13,4,11];
  const game = `<div class="x-scr"><div class="x-hud"><span class="x-chip">Runde 4/10</span><span class="x-timer">12,4</span><span class="x-chip x-chip-pt">55 P</span></div>
   <div class="x-gt">Zahlen-Jagd</div>
   <div class="x-target"><span>Tippe die</span><b>14</b></div>
   <div class="x-grid">${nums.map(n=>`<div class="x-num ${n<14?'x-done':n===14?'x-next':''}">${n}</div>`).join('')}</div>
   <div class="x-rank">${[1,0,2].map((k,i)=>`<div><span class="x-fig">${fig(F,ROSTER[k],32)}</span><em>${ROSTER[k].name}</em><i style="--w:${[78,62,40][i]}%"></i></div>`).join('')}</div></div>`;
  const brett = `<div class="x-scr"><div class="x-hud"><span class="x-chip">Runde 4/10</span><span class="x-chip x-chip-pt">24 Münzen</span><span class="x-chip x-chip-pt">★ 1</span></div>
   <div class="x-gt">Partyinsel</div>${board()}
   <div class="x-turn"><span class="x-fig">${fig(F,ROSTER[1],46)}</span><div><b>Du bist dran</b><small>Würfle und zieh weiter</small></div></div>
   <div class="x-btn x-primary">Würfeln</div></div>`;
  return [['Start',start],['Lobby',lobby],['Spiel',game],['Brett',brett]];
};

// ---------- Gemeinsames CSS ----------
const COMMON = `
*{box-sizing:border-box}
.x-ph{width:320px;height:672px;position:relative;flex:none}
.x-ph>div{width:390px;height:820px;transform:scale(.8205);transform-origin:0 0;border-radius:46px;overflow:hidden;position:absolute;left:0;top:0;box-shadow:0 0 0 5px rgba(255,255,255,.1)}
.x-scr{width:390px;height:820px;padding:48px 24px 28px;display:flex;flex-direction:column;gap:16px;position:relative;overflow:hidden;font-family:var(--fb);color:var(--tx);background:var(--bg)}
.x-scr>*{position:relative;z-index:1}
.x-logo{display:flex;justify-content:center;align-items:baseline;gap:6px;font-family:var(--fd);font-size:76px;line-height:1}
.x-logo i{width:18px;height:6px;background:currentColor;border-radius:3px;align-self:center}
.x-tag{text-align:center;font-size:17px;color:var(--mu);font-weight:600}
.x-hero{display:flex;justify-content:center;align-items:flex-end;margin:6px 0 4px;height:170px}
.x-field{padding:12px 18px;display:flex;flex-direction:column;gap:2px}.x-field span{font-size:13px;color:var(--mu);font-weight:600}.x-field b{font-family:var(--fd);font-size:28px;font-weight:inherit}
.x-btn{height:62px;display:flex;align-items:center;justify-content:center;font-family:var(--fd);font-size:24px;text-align:center}
.x-foot{text-align:center;font-size:14px;color:var(--mu);margin-top:auto;font-weight:600}
.x-lh{display:flex;flex-direction:column;align-items:center;gap:6px;font-size:14px;color:var(--mu);font-weight:600}.x-code{font-family:var(--fd);font-size:64px;line-height:1;letter-spacing:6px}
.x-list{display:flex;flex-direction:column;gap:10px}.x-row{display:flex;align-items:center;gap:14px;padding:8px 16px 8px 10px;font-size:22px}.x-row b{flex:1;font-family:var(--fd);font-weight:inherit}
.x-chip{display:inline-flex;align-items:center;padding:6px 14px;font-size:15px;font-weight:700;white-space:nowrap}
.x-sets{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.x-hud{display:flex;justify-content:space-between;align-items:center}.x-timer{font-family:var(--fd);font-size:40px}
.x-gt{font-family:var(--fd);font-size:34px;text-align:center;line-height:1}
.x-target{display:flex;flex-direction:column;align-items:center;padding:8px;font-size:16px;font-weight:700}.x-target b{font-family:var(--fd);font-size:72px;line-height:1;font-weight:inherit}
.x-grid{display:grid;grid-template-columns:repeat(4,1fr);gap:11px}.x-num{aspect-ratio:1/1;display:flex;align-items:center;justify-content:center;font-family:var(--fd);font-size:30px}
.x-rank{margin-top:auto;display:flex;flex-direction:column;gap:8px;padding:12px 14px}.x-rank div{display:flex;align-items:center;gap:10px;font-size:15px;font-weight:700}.x-rank em{font-style:normal;width:44px}.x-rank i{height:12px;width:var(--w);border-radius:8px;display:block}
.x-board{position:relative;width:342px;height:368px;align-self:center}.x-board svg{width:100%;height:100%;display:block;overflow:visible}.x-tok{position:absolute;transform:translate(-50%,-62%)}
.tg{font-family:var(--fd);font-size:15px;font-weight:700}
.x-turn{display:flex;align-items:center;gap:14px;padding:10px 16px;font-size:20px}.x-turn small{display:block;font-size:14px;color:var(--mu);font-weight:600;font-family:var(--fb)}.x-turn b{font-family:var(--fd);font-weight:inherit}
.x-fig{display:inline-flex}
`;

// ---------- Richtungen ----------
const D = [
{ key:'tisch', n:1, name:'Spieltisch', fig:'papier',
  font:'family=DM+Serif+Display&family=Figtree:wght@500;600;700;800', fd:"'DM Serif Display'", fb:"'Figtree'",
  satz:'Wir sitzen am Spieltisch: Filz, Holz und Karton. Das Handy ist der Spielstein.',
  mood:['warm','greifbar','ruhig','hochwertig'],
  pal:[['Filz','#0e4a4f'],['Karton','#f1e6cc'],['Messing','#d9a441'],['Lack-Rot','#c8452d'],['Tinte','#231a12']],
  rules:['Echte Materialien statt glatter Flächen: Filz als Hintergrund, Karton für Karten, Holz für Marken.','Jedes Feld hat Farbe und Zeichen. Bei Ticket to Ride kam die Farbe erst allein und später kamen Symbole dazu.','Der Hauptknopf sitzt in jedem Bildschirm an derselben Stelle (Asmodee Digital).','Titel in einer Serife wie auf Spieleschachteln, Zahlen und Text in einer ruhigen Sans.'],
  src:'Asmodee Digital (Materialien-Moodboard, feste Knopf-Positionen), Board Game Arena (Farbe allein reicht nicht), Ticket to Ride',
  css:`
.th{--bg:#0b3d41;--tx:#f7f0de;--mu:#a9cfc9;--paper:#f1e6cc;--ink:#231a12;--brass:#d9a441;--red:#c8452d;--fd:'DM Serif Display',serif;--fb:'Figtree',sans-serif}
.th .x-scr{background:radial-gradient(130% 70% at 50% 0%,#17666b 0%,#0b3d41 70%)}
.th .x-scr:before{content:"";position:absolute;inset:0;opacity:.5;mix-blend-mode:soft-light;background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='2'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23n)'/%3E%3C/svg%3E")}
.th .x-logo{color:var(--brass);text-shadow:0 2px 0 #6b4a14,0 5px 10px rgba(0,0,0,.45)}
.th .x-field,.th .x-row,.th .x-rank,.th .x-turn{background:var(--paper);color:var(--ink);border-radius:10px;box-shadow:0 3px 0 #b9a77c,0 10px 18px rgba(0,0,0,.35)}
.th .x-field span,.th .x-turn small{color:#6a5b43}
.th .x-btn{border-radius:12px}.th .x-primary{background:linear-gradient(#efc66e,#c8922d);color:#2a1c05;border:2px solid #7a561a;box-shadow:inset 0 2px 0 rgba(255,255,255,.55),0 6px 0 #6b4a14,0 12px 18px rgba(0,0,0,.4)}
.th .x-second{background:transparent;color:var(--tx);border:2px solid #a9cfc9;font-size:21px}
.th .x-chip{background:#0a2f32;color:var(--tx);border-radius:8px;border:1px solid #2c7a7e}.th .x-chip-host{background:var(--brass);color:#2a1c05;border-color:#7a561a}.th .x-chip-ok{background:#2d7a4f;border-color:#52b07c}.th .x-chip-wait{background:transparent;color:#6a5b43;border:1px dashed #8a7a58}
.th .x-row .x-chip{background:#e7d9b6;color:#4a3b22;border-color:#b9a77c}.th .x-row .x-chip-host{background:var(--brass);color:#2a1c05;border-color:#7a561a}.th .x-row .x-chip-ok{background:#cfe3c8;color:#1f4a31;border-color:#8fb78f}
.th .x-chip-pt{background:var(--brass);color:#2a1c05;border-color:#7a561a}
.th .x-code{color:var(--paper);text-shadow:0 3px 0 #000}
.th .x-num{border-radius:50%;background:radial-gradient(circle at 35% 28%,#efc28c,#b9803f 70%);color:#3b2210;border:2px solid #6b4420;box-shadow:0 4px 0 #4a2c12,0 8px 10px rgba(0,0,0,.4)}
.th .x-done{background:#0a2f32;color:#3f7377;border-color:#0a2f32;box-shadow:none}.th .x-next{background:radial-gradient(circle at 35% 28%,#ffe08a,#d9a441 70%);box-shadow:0 0 0 5px #f7f0de,0 8px 12px rgba(0,0,0,.45)}
.th .x-target{color:var(--tx)}.th .x-target b{color:var(--brass)}
.th .x-rank i{background:var(--red)}.th .x-rank div:nth-child(2) i{background:#2f6f9f}.th .x-rank div:nth-child(3) i{background:#4f9a5f}
.th .x-track{stroke:#0a2f32;stroke-width:12}.th .t{rx:6;stroke:#1f1408;stroke-width:2.5}
.th .t-c{fill:#3b8ea5}.th .t-p{fill:#c8452d}.th .t-y{fill:#d9a441}.th .t-m{fill:#5aa469}.th .t-v{fill:#8b5fa8}.th .t-o{fill:#e08a3c}.th .t-go,.th .t-z{fill:#f1e6cc}
.th .tg{fill:#1f1408}`},
{ key:'plakat', n:2, name:'Plakat', fig:'sticker',
  font:'family=Anton&family=Archivo:wght@500;600;700;800', fd:"'Anton'", fb:"'Archivo'",
  satz:'Ein Filmplakat aus den 1930ern: wenige Formen, flache Farben, große Gesten.',
  mood:['mutig','zeitlos','flach','laut'],
  pal:[['Tinte','#0f1b3d'],['Tomate','#ff5a36'],['Safran','#ffb81c'],['Türkis','#19b5a5'],['Papier','#f5ecd7']],
  rules:['Nur flache Farbe. Tiefe entsteht durch Farbe selbst, nicht durch Verläufe und Schatten (Leitgedanke der Monopoly-Go-Kunst).','Jedes Spiel bekommt eine eigene Hauptfarbe. So unterscheiden sich die Spiele, während das Gerüst gleich bleibt (Jackbox).','Figuren übertreiben Körper und Gesicht wie im Stummfilm. Das ist die Chaplin-Regel, nach der Scopely Monopoly Go ausrichtet.','Titel in schmaler, sehr fetter Schrift, immer groß.'],
  src:'Pocket Gamer: Rezept hinter Monopoly Go (Vortrag Howard Shin), Jackbox Party Pack 10 Art-Blog',
  css:`
.th{--bg:#0f1b3d;--tx:#f5ecd7;--mu:#b9c3e6;--paper:#f5ecd7;--tom:#ff5a36;--saf:#ffb81c;--tur:#19b5a5;--fd:'Anton',sans-serif;--fb:'Archivo',sans-serif}
.th .x-scr{background:repeating-conic-gradient(from 0deg at 50% 22%,#0f1b3d 0 7.5deg,#142556 7.5deg 15deg)}
.th .x-logo{color:var(--saf);transform:rotate(-4deg);margin:6px 0;text-shadow:5px 5px 0 #ff5a36;letter-spacing:2px}
.th .x-tag{background:var(--tur);color:#06231f;padding:6px 12px;font-weight:800;text-transform:none;align-self:center;transform:rotate(1.5deg);font-size:16px}
.th .x-field{background:var(--paper);color:#0f1b3d;border-radius:4px;box-shadow:6px 6px 0 #070d22}.th .x-field span{color:#5b5f78}
.th .x-btn{letter-spacing:1.5px;text-transform:uppercase;font-size:26px;border-radius:4px}.th .x-primary{background:var(--saf);color:#0f1b3d;box-shadow:6px 6px 0 #ff5a36}.th .x-second{background:transparent;color:var(--paper);border:3px solid var(--paper);font-size:22px}
.th .x-chip{background:#1d2f68;color:var(--paper);border-radius:3px}.th .x-chip-host{background:var(--tom);color:#fff}.th .x-chip-ok{background:var(--tur);color:#06231f}.th .x-chip-wait{background:transparent;border:2px dashed #7e8bc0}.th .x-chip-pt{background:var(--saf);color:#0f1b3d}
.th .x-row{background:#1d2f68;border-radius:4px;border-left:10px solid var(--c,var(--saf))}.th .x-row:nth-child(2){--c:var(--tom)}.th .x-row:nth-child(3){--c:var(--tur)}.th .x-row:nth-child(4){--c:#9b7bff}.th .x-row:nth-child(5){--c:var(--paper)}
.th .x-code{color:var(--saf);text-shadow:4px 4px 0 var(--tom)}
.th .x-num{border-radius:50%;background:var(--tur);color:#06231f;font-size:34px}.th .x-num:nth-child(3n){background:var(--tom);color:#fff}.th .x-num:nth-child(4n+2){background:var(--saf);color:#0f1b3d}
.th .x-done{background:#1d2f68!important;color:#4a5a99!important}.th .x-next{background:var(--paper)!important;color:#0f1b3d!important;box-shadow:0 0 0 6px var(--tom)}
.th .x-gt{color:var(--tom);text-shadow:3px 3px 0 #070d22;font-size:38px;letter-spacing:2px;text-transform:uppercase}
.th .x-target b{color:var(--saf);text-shadow:5px 5px 0 var(--tom);font-size:92px}
.th .x-rank,.th .x-turn{background:#1d2f68;border-radius:4px}.th .x-rank i{background:var(--saf)}.th .x-rank div:nth-child(2) i{background:var(--tom)}.th .x-rank div:nth-child(3) i{background:var(--tur)}
.th .x-track{stroke:#f5ecd7;stroke-width:10}.th .t{rx:3;stroke:none}
.th .t-c{fill:#19b5a5}.th .t-p{fill:#ff5a36}.th .t-y{fill:#ffb81c}.th .t-m{fill:#7d6bff}.th .t-v{fill:#e8a0d8}.th .t-o{fill:#ff8a4a}.th .t-go,.th .t-z{fill:#0f1b3d;stroke:#f5ecd7;stroke-width:3}
.th .tg{fill:#0f1b3d;font-size:16px}.th .tg-go,.th .tg-z{fill:#f5ecd7}`},
{ key:'spielzeug', n:3, name:'Spielzeug', fig:'gummi',
  font:'family=Fredoka:wght@500;600;700', fd:"'Fredoka'", fb:"'Fredoka'",
  satz:'Alles sieht aus, als könnte man es anfassen: weicher Kunststoff, Bonbonfarben, Spielzeug.',
  mood:['weich','glänzend','freundlich','bunt'],
  pal:[['Himmel','#4cc2ff'],['Sonne','#ffd23f'],['Koralle','#ff6b6b'],['Minze','#3dd9a6'],['Traube','#7c4dff']],
  rules:['Rundungen überall, keine harten Ecken. Wie Spielzeug aus der Mario-Party-Reihe, die Kritiker als „toy-like“ beschreiben.','Eine Lichtquelle für alles: der Glanzpunkt sitzt immer oben links.','Jede Berührung federt kurz nach. Das ist eine Bewegungsregel, im Bild nicht zu sehen.','Eine einzige runde, fette Schrift. Fall Guys setzt ebenfalls auf weiche Kurven und gesättigte Farben.'],
  src:'Kritiken zu Mario Party Superstars („toy-like art style“), Schriftanalysen zu Fall Guys (weiche Kurven, gesättigte Farbe)',
  css:`
.th{--bg:#4cc2ff;--tx:#2a1a66;--mu:#4b3a99;--fd:'Fredoka',sans-serif;--fb:'Fredoka',sans-serif}
.th .x-scr{background:linear-gradient(#35b4f5,#8de0ff 60%,#c8f3ff);font-weight:500}
.th .x-logo{color:#fff;text-shadow:0 6px 0 #7c4dff,0 10px 0 rgba(42,26,102,.25);font-weight:700;-webkit-text-stroke:0}
.th .x-logo i{box-shadow:0 3px 0 #7c4dff}
.th .x-tag{color:#1f3b8a;font-weight:600}
.th .x-field,.th .x-row,.th .x-rank,.th .x-turn{background:#fff;border-radius:26px;box-shadow:inset 0 3px 0 #fff,inset 0 -5px 0 #dbe7f5,0 7px 0 rgba(42,26,102,.2)}
.th .x-field b,.th .x-row b,.th .x-turn b{font-weight:600}.th .x-field span{color:#6a5fb0}
.th .x-btn{border-radius:31px;font-weight:700;color:#fff;position:relative;overflow:hidden;letter-spacing:.5px}
.th .x-btn:before{content:"";position:absolute;left:12%;right:12%;top:6px;height:18px;border-radius:12px;background:rgba(255,255,255,.4)}
.th .x-primary{background:#ff6b6b;box-shadow:0 8px 0 #c8434a,0 14px 16px rgba(42,26,102,.25);text-shadow:0 2px 0 rgba(0,0,0,.18)}.th .x-second{background:#7c4dff;box-shadow:0 8px 0 #4f2fc0;font-size:22px}
.th .x-chip{background:#fff;color:#2a1a66;border-radius:20px;box-shadow:0 3px 0 rgba(42,26,102,.2)}.th .x-chip-host{background:#ffd23f}.th .x-chip-ok{background:#3dd9a6}.th .x-chip-wait{background:#e9e4ff;color:#6a5fb0}.th .x-chip-pt{background:#ffd23f}
.th .x-code{color:#fff;text-shadow:0 5px 0 #7c4dff}
.th .x-lh{color:#1f3b8a}
.th .x-num{border-radius:50%;color:#fff;font-weight:700;text-shadow:0 2px 0 rgba(0,0,0,.2);background:radial-gradient(circle at 30% 24%,rgba(255,255,255,.75) 0,rgba(255,255,255,0) 30%),#3dd9a6;box-shadow:inset 0 -6px 0 rgba(0,0,0,.14),0 6px 0 rgba(42,26,102,.2)}
.th .x-num:nth-child(3n){background:radial-gradient(circle at 30% 24%,rgba(255,255,255,.75) 0,rgba(255,255,255,0) 30%),#ff6b6b}.th .x-num:nth-child(4n+2){background:radial-gradient(circle at 30% 24%,rgba(255,255,255,.75) 0,rgba(255,255,255,0) 30%),#7c4dff}
.th .x-done{background:rgba(255,255,255,.35)!important;color:rgba(42,26,102,.35)!important;box-shadow:none!important;text-shadow:none}
.th .x-next{background:radial-gradient(circle at 30% 24%,#fff 0,rgba(255,255,255,0) 30%),#ffd23f!important;color:#2a1a66!important;text-shadow:none!important;box-shadow:0 0 0 6px #fff,0 8px 0 rgba(42,26,102,.25)!important}
.th .x-gt{color:#fff;text-shadow:0 4px 0 #7c4dff}.th .x-target{color:#1f3b8a}.th .x-target b{color:#fff;text-shadow:0 6px 0 #7c4dff}
.th .x-rank i{background:#ffd23f}.th .x-rank div:nth-child(2) i{background:#ff6b6b}.th .x-rank div:nth-child(3) i{background:#7c4dff}
.th .x-track{stroke:#fff;stroke-width:14;opacity:.85}.th .t{rx:14;stroke:rgba(42,26,102,.28);stroke-width:2}
.th .t-c{fill:#4cc2ff}.th .t-p{fill:#ff6b6b}.th .t-y{fill:#ffd23f}.th .t-m{fill:#3dd9a6}.th .t-v{fill:#7c4dff}.th .t-o{fill:#ff9a3d}.th .t-go,.th .t-z{fill:#fff}
.th .tg{fill:#fff;font-weight:700}.th .tg-y,.th .tg-go,.th .tg-z{fill:#2a1a66}`},
{ key:'arcade', n:4, name:'Arcade-Nacht', fig:'neon',
  font:'family=Chakra+Petch:wght@500;600;700', fd:"'Chakra Petch'", fb:"'Chakra Petch'",
  satz:'Eine Spielhalle bei Nacht: dunkel, leuchtende Linien, jede Aktion steht unter Strom.',
  mood:['nachts','elektrisch','scharf','schnell'],
  pal:[['Nacht','#070312'],['Cyan','#35f2ff'],['Magenta','#ff2fa6'],['Limette','#b6ff3c'],['Bernstein','#ffb000']],
  rules:['Dunkle Fläche, Farbe nur für Wichtiges: Was leuchtet, ist wichtig.','Die Spielerfarbe ist die Linienfarbe und kommt immer mit Symbol dazu. Auf Board Game Arena melden Spieler, dass ähnliche Farben wie Orange und Pink schwer zu unterscheiden sind.','Zahlen in einer technischen Schrift, Tabellen und Punkte bleiben ruhig.','Auf dem Großbildschirm bildet ein Gitter den Boden. Die Figuren schweben darüber.'],
  src:'Board Game Arena Fehlerberichte (Farben verwechselbar), Jackbox Party Pack 10 (Musik und Bild verbunden)',
  css:`
.th{--bg:#070312;--tx:#eafcff;--mu:#8fb8d6;--cy:#35f2ff;--ma:#ff2fa6;--li:#b6ff3c;--fd:'Chakra Petch',sans-serif;--fb:'Chakra Petch',sans-serif}
.th .x-scr{background:radial-gradient(120% 50% at 50% 0%,#2a0c5e 0%,transparent 70%),#070312}
.th .x-scr:after{content:"";position:absolute;left:-30%;right:-30%;bottom:0;height:300px;z-index:0;background:repeating-linear-gradient(90deg,rgba(53,242,255,.28) 0 1px,transparent 1px 44px),repeating-linear-gradient(0deg,rgba(255,47,166,.28) 0 1px,transparent 1px 34px);transform:perspective(220px) rotateX(58deg);transform-origin:50% 100%;-webkit-mask-image:linear-gradient(transparent,#000 70%);mask-image:linear-gradient(transparent,#000 70%)}
.th .x-logo{color:#fff;font-weight:700;text-shadow:0 0 8px var(--cy),0 0 24px var(--cy)}.th .x-logo i{box-shadow:0 0 10px currentColor}
.th .x-tag{color:var(--cy)}
.th .x-field,.th .x-row,.th .x-rank,.th .x-turn{background:rgba(25,12,60,.75);border:1px solid rgba(53,242,255,.55);border-radius:6px;box-shadow:0 0 14px rgba(53,242,255,.18),inset 0 0 20px rgba(53,242,255,.06)}
.th .x-field b,.th .x-row b{font-weight:600;letter-spacing:.5px}
.th .x-btn{border-radius:4px;letter-spacing:3px;text-transform:uppercase;font-weight:700;font-size:21px}
.th .x-primary{background:var(--cy);color:#041018;box-shadow:0 0 22px rgba(53,242,255,.7)}.th .x-second{border:2px solid var(--ma);color:#ffd5ee;box-shadow:0 0 14px rgba(255,47,166,.5),inset 0 0 14px rgba(255,47,166,.25);font-size:18px}
.th .x-chip{border:1px solid var(--cy);color:var(--cy);border-radius:3px;letter-spacing:.5px}.th .x-chip-host{border-color:var(--ma);color:var(--ma)}.th .x-chip-ok{border-color:var(--li);color:var(--li)}.th .x-chip-wait{border-style:dashed;border-color:#8fb8d6;color:#8fb8d6}.th .x-chip-pt{border-color:#ffb000;color:#ffb000}
.th .x-code{color:var(--cy);text-shadow:0 0 12px var(--cy);font-weight:700}
.th .x-num{border-radius:8px;border:2px solid var(--cy);color:var(--cy);background:rgba(53,242,255,.07);box-shadow:0 0 12px rgba(53,242,255,.45),inset 0 0 12px rgba(53,242,255,.2);font-weight:700;text-shadow:0 0 8px var(--cy)}
.th .x-done{border-color:#2a3a5a!important;color:#3d5273!important;box-shadow:none!important;text-shadow:none!important;background:transparent!important}
.th .x-next{border-color:var(--li)!important;color:var(--li)!important;background:rgba(182,255,60,.14)!important;box-shadow:0 0 24px rgba(182,255,60,.8),inset 0 0 14px rgba(182,255,60,.3)!important;text-shadow:0 0 10px var(--li)!important}
.th .x-gt{color:var(--ma);text-shadow:0 0 14px var(--ma);letter-spacing:3px;text-transform:uppercase;font-size:28px;font-weight:700}.th .x-target b{color:var(--li);text-shadow:0 0 18px var(--li);font-weight:700}
.th .x-rank i{background:var(--cy);box-shadow:0 0 8px var(--cy)}.th .x-rank div:nth-child(2) i{background:var(--ma);box-shadow:0 0 8px var(--ma)}.th .x-rank div:nth-child(3) i{background:var(--li);box-shadow:0 0 8px var(--li)}
.th .x-track{stroke:rgba(143,184,214,.35);stroke-width:4}.th .t{rx:8;fill:rgba(7,3,18,.85);stroke-width:2.5}
.th .t-c{stroke:#35f2ff}.th .t-p{stroke:#ff2fa6}.th .t-y{stroke:#ffb000}.th .t-m{stroke:#b6ff3c}.th .t-v{stroke:#b07bff}.th .t-o{stroke:#ff7a3d}.th .t-go,.th .t-z{stroke:#fff}
.th .tg{fill:#eafcff}.th .tg-c{fill:#35f2ff}.th .tg-p{fill:#ff2fa6}.th .tg-y{fill:#ffb000}.th .tg-m{fill:#b6ff3c}.th .tg-v{fill:#b07bff}.th .tg-o{fill:#ff7a3d}
.th .x-board svg{filter:drop-shadow(0 0 4px rgba(53,242,255,.35))}`},
];

const page = (d) => {
  const ph = screens(d).map(([t, html]) => `<div class="cellp"><div class="x-ph"><div>${html}</div></div><div class="lbl">${t}</div></div>`).join('');
  return `<!doctype html><html><head><meta charset="utf-8"><link rel="stylesheet" href="https://fonts.googleapis.com/css2?${d.font}&family=Inter:wght@400;600;800&display=swap"><style>
  *{box-sizing:border-box}body{margin:0;width:2010px;height:880px;background:#161326;color:#f1ecff;font-family:Inter,sans-serif;position:relative;overflow:hidden}
  .wrap{position:absolute;inset:0;display:flex;gap:56px;padding:56px 64px}
  .left{width:470px;display:flex;flex-direction:column;gap:20px}.k{font-size:15px;color:#9d93c9;font-weight:600}
  h1{margin:0;font-size:60px;line-height:1;font-weight:800;letter-spacing:-1px}.satz{font-size:21px;line-height:1.4;color:#e7e1ff;font-weight:500}
  .mood{display:flex;gap:8px}.mood span{background:#2a2447;border-radius:20px;padding:6px 14px;font-size:15px;font-weight:600}
  .pal{display:flex;gap:10px}.sw{flex:1}.sw i{display:block;height:54px;border-radius:10px;border:1px solid rgba(255,255,255,.18)}.sw b{display:block;font-size:13px;margin-top:6px}.sw small{font-size:12px;color:#9d93c9}
  .type{background:#221d3b;border-radius:14px;padding:14px 18px}.type .a{font-family:${d.fd},sans-serif;font-size:34px;line-height:1.1}.type .b{font-family:${d.fb},sans-serif;font-size:16px;color:#cfc7ee;margin-top:4px}
  ul{margin:0;padding:0;list-style:none;display:flex;flex-direction:column;gap:10px}li{font-size:15px;line-height:1.4;color:#ddd6f7;padding-left:18px;position:relative}li:before{content:"";position:absolute;left:0;top:7px;width:8px;height:8px;border-radius:2px;background:#8b6bff}
  .src{font-size:13px;color:#8e85b8;line-height:1.4;margin-top:auto}
  .right{display:flex;gap:24px;align-items:flex-start;padding-top:6px}.cellp{display:flex;flex-direction:column;align-items:center;gap:12px}.lbl{font-size:16px;font-weight:700;color:#cfc7ee}
  ${COMMON}${FIGCSS}
  </style></head><body><svg width="0" height="0" style="position:absolute"><defs><filter id="paper" x="-20%" y="-20%" width="140%" height="150%"><feDropShadow dx="0" dy="2.2" stdDeviation="1.6" flood-color="#000" flood-opacity=".42"/></filter></defs></svg>
  <style>${d.css}</style>
  <div class="wrap"><div class="left"><div class="k">Richtung ${d.n} von 4</div><h1>${d.name}</h1><div class="satz">${d.satz}</div>
  <div class="mood">${d.mood.map(m=>`<span>${m}</span>`).join('')}</div>
  <div class="pal">${d.pal.map(([n,h])=>`<div class="sw"><i style="background:${h}"></i><b>${n}</b><small>${h}</small></div>`).join('')}</div>
  <div class="type"><div class="a">1-2-34 Zahlen-Jagd</div><div class="b">Los geht's: tippe die 14, bevor die anderen schneller sind.</div></div>
  <ul>${d.rules.map(r=>`<li>${r}</li>`).join('')}</ul><div class="src">Angelehnt an: ${d.src}</div></div>
  <div class="right th">${ph}</div></div></body></html>`;
};

const browser = await chromium.launch();
for (const d of D) {
  const ctx = await browser.newContext({ viewport: { width: 2010, height: 880 }, deviceScaleFactor: 1 });
  const pg = await ctx.newPage();
  await pg.setContent(page(d), { waitUntil: 'networkidle', timeout: 30000 }).catch(()=>{});
  await pg.evaluate(() => document.fonts.ready);
  await pg.waitForTimeout(400);
  await pg.screenshot({ path: `${OUT}/richtung-${d.n}-${d.key}.png` });
  await ctx.close();
}
await browser.close();
