"""python3 -I bauen.py <zielordner> <ordner-vorher> [<ordner-jetzt>]: baut die Sheet-Seite aus den echten Spielbildern."""
import sys, os, glob, shutil, json; H = os.path.dirname(os.path.abspath(__file__)); from PIL import Image
exec(open(H + '/daten.py').read()); exec(open(H + '/ideen.py').read()); FERTIG = set(G); Z = sys.argv[1]; V = sys.argv[2]; N = sys.argv[3] if len(sys.argv) > 3 else None; A = H + '/../../../src/assets/origami/'
os.makedirs(Z + '/e', exist_ok=True); os.makedirs(Z + '/s', exist_ok=True)
C = dict(rosa='#F285A8', pfirsich='#FFB46E', gelb='#FFD95E', mint='#A8E6BC', himmel='#A6DAF7', blau='#8CC8F2', lavendel='#B79BEA', koralle='#F58E84', gold='#F5C242', creme='#FFF9EE', karton='#D9B27C', nacht='#6A5E9E')
fehlt = []
def el(n):
    n, _, k = n.partition('*'); f = next((p for d in ('sym', 'knopf', 'papier', 'dom', 'neu', 'obj', 'ui2', 'ui', '../../../docs/origami/sheet/bilder') for p in glob.glob(f'{A}{d}/{n}.webp')), None)
    if not f: fehlt.append(n); return ''
    k = int(k or {'pc_wimpel_rot': 8, 'pc_wimpel_blau': 8, 'pc_wimpel_gelb': 8, 'pc_ziel': 8, 'pc_windsack': 8, 'pa_muenze': 8, 'pa_stern': 8, 'pa_knall': 7, 'pc_fisch': 6, 'pc_falter': 6, 'moderator': 22}.get(n, 1)); shutil.copy(f, f'{Z}/e/{n}.webp'); w, h = Image.open(f).size; w //= k
    if k > 1: return f'<i class="a" style="--n:{k};aspect-ratio:{w}/{h};background-image:url(e/{n}.webp);animation-duration:{1 if k > 2 else 1.6}s"></i>'
    return f'<img class="{"breit" if n == "kleidung" else "pap" if n.startswith("papier_") else ""}" src="e/{n}.webp" alt="" loading="lazy" style="aspect-ratio:{w}/{h}">'
def bild(q, g, a):
    f = next(iter(glob.glob(f'{q}/{g}-1.png')), None) if q else None
    if not f: return ''
    Image.open(f).convert('RGB').resize((640, 296), Image.LANCZOS).save(f'{Z}/s/{g}-{a}.webp', quality=78); return f'<figure><img src="s/{g}-{a}.webp" alt="{G[g][0]}, {a}" loading="lazy"><figcaption>{a.capitalize()}</figcaption></figure>'
def spiel(g):
    n, f, e, p = G[g]; ok = g in FERTIG; j = bild(N, g, 'jetzt') if ok else ''
    return f'<article style="--c:{C[f[0]]}" data-ok="{int(ok)}"><header><h3>{n}</h3><b>{"Überarbeitet" if ok else "Geplant"}</b></header><div class="v">{bild(V, g, "vorher")}{j}</div><p class="f">{"".join(f"<i style=background:{C[c]}></i>" for c in f)}</p><div class="e">{"".join(el(x) for x in e.split())}</div><p>{p}</p><p class="id"><b>Idee:</b> {SPIEL_IDEE[g]}</p></article>'
sp = ''.join(spiel(g) for g in G); al = ''.join(f'<section class="k"><h3>{t}</h3><div class="e g">{"".join(el(x) for x in e.split())}</div><p>{p}</p></section>' for t, e, p in ALLG)
html = open(H + '/vorlage.html').read().replace('{{PAL}}', ''.join(f'<li style="background:{h};color:{"#FFF9EE" if n == "Tinte" else "#2B211C"}"><b>{n}</b><span>{h}</span><small>{w}</small></li>' for n, h, w in PAL)).replace('{{ALLG}}', al).replace('{{IDEEN}}', ''.join(f'<section class="k"><h3>{t}</h3><ul class="il">' + ''.join(f'<li data-s="{q}"><b>{a}</b><span>{b}</span></li>' for q, a, b in x) + '</ul></section>' for t, x in IDEEN)).replace('{{FIG}}', ''.join(el(x) for x in FIG)).replace('{{SPIELE}}', sp).replace('{{OK}}', str(len(FERTIG))).replace('{{ALLE}}', str(len(G))).replace('{{LOGO}}', ''.join(el(f'pa_ziffer_{i}') for i in range(1, 5)))
open(Z + '/index.html', 'w').write(html); print('fehlt:', fehlt, 'Dateien:', sum(len(f) for _, _, f in os.walk(Z)))
import re, base64; m = {}
def ein(p): return m.setdefault(p, 'data:image/webp;base64,' + base64.b64encode(open(f'{Z}/{p}', 'rb').read()).decode())
open(Z + '/eins.html', 'w').write(re.sub(r'(?<=[("])(?:e|s)/[\w-]+\.webp', lambda t: ein(t[0]), html)); print('eins.html', os.path.getsize(Z + '/eins.html') // 1024, 'KB', len(m), 'Bilder')
