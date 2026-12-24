// Zeichnet die Oberfläche aus einem Schnappschuss mit dem Browser nach.
// node gui_malen.mjs <ausgabe von schnappschuss> <Zielordner> [Ordner mit gerenderten Hintergründen <name>.png]
import fs from 'node:fs'; import path from 'node:path'; import { createRequire } from 'node:module'
const { chromium } = createRequire('/')('playwright'), [ein, aus, hinten] = process.argv.slice(2), P = path.join(path.dirname(new URL(import.meta.url).pathname), '..')
const b = await chromium.launch(), g = await b.newPage({ viewport: { width: 1600, height: 900 } })
const daten = (f) => 'data:image/png;base64,' + fs.readFileSync(f).toString('base64')
// Atlas an der gleichen Prüfsumme erkennen, die auch der Nachbau bildet
const atlas = {}
for (const f of ['schrift/atlas-noppen', 'schrift/atlas-glatt', 'schrift/atlas-flach', 'icons']) { const u = daten(`${P}/design/${f}.png`)
  const [q, w, h] = await g.evaluate(async (u) => { const i = new Image(); i.src = u; await i.decode(); const c = new OffscreenCanvas(i.width, i.height), x = c.getContext('2d'); x.drawImage(i, 0, 0); const d = x.getImageData(0, 0, i.width, i.height).data; let q = 0; for (let k = 3; k < d.length; k += 388) q += d[k]; return [q, i.width, i.height] }, u); atlas[q] = { n: f.split('-').pop(), u, w, h } }
const css = Object.values(atlas).map((a) => `.${a.n}{background-image:url(${a.u});-webkit-mask-image:url(${a.u})}`).join('') + '*{box-sizing:border-box}body{margin:0;background:#8db9e8;font-family:"Nunito Sans","Open Sans","DejaVu Sans",sans-serif}div{position:absolute}'
const l = ([s, o]) => !s ? o + 'px' : `calc(${s * 100}% + ${o}px)`, rgba = (c = '#ffffff', t = 0) => c + Math.round((1 - t) * 255).toString(16).padStart(2, '0')
function mal(k, reihe) { const w = k.w, s = []
  if (['UICorner', 'UIStroke', 'UIScale', 'UIListLayout', 'Camera', 'Model', 'UISizeConstraint'].includes(k.art) || w.Visible === false) return ''
  const kind = (a) => k.kinder.find((c) => c.art === a)?.w, G = w.Size ?? [0, 0, 0, 0], O = w.Position ?? [0, 0, 0, 0], A = w.AnchorPoint ?? [0, 0], flex = kind('UIListLayout'), sc = kind('UIScale')?.Scale ?? 1
  if (k.art === 'ScreenGui') s.push('inset:0')
  else { s.push(`width:${w.AutomaticSize === 'X' ? 'max-content' : l(G.slice(0, 2))};height:${l(G.slice(2))}`); s.push(reihe ? `position:relative;flex:none;order:${w.LayoutOrder ?? 0};transform:scale(${sc})` : `left:${l(O.slice(0, 2))};top:${l(O.slice(2))};transform-origin:0 0;transform:translate(${-A[0] * 100}%,${-A[1] * 100}%);`)
    if (!reihe && sc !== 1) s.push(`transform-origin:${A[0] * 100}% ${A[1] * 100}%;transform:translate(${-A[0] * 100}%,${-A[1] * 100}%) scale(${sc})`) }
  if (flex) s.push(`display:flex;flex-direction:${flex.FillDirection === 'Horizontal' ? 'row' : 'column'};align-items:center;justify-content:${flex.HorizontalAlignment === 'Left' ? 'flex-start' : 'center'};gap:${flex.Padding[1]}px`)
  if (w.BackgroundTransparency !== 1 && !['ScreenGui'].includes(k.art)) s.push('background-color:' + rgba(w.BackgroundColor3, w.BackgroundTransparency))
  if (w.ClipsDescendants) s.push('overflow:hidden'); if (w.ZIndex) s.push('z-index:' + w.ZIndex)
  const e = kind('UICorner'), r = kind('UIStroke'); if (e) s.push(`border-radius:${e.CornerRadius[1]}px`); if (r && r.Transparency !== 1) s.push(`box-shadow:0 0 0 ${r.Thickness}px ${r.Color}`)
  let kl = '', t = ''
  if (k.art === 'ImageLabel' && w.ImageContent !== undefined) { const a = atlas[Object.keys(atlas).sort((x, y) => Math.abs(x - w.ImageContent) - Math.abs(y - w.ImageContent))[0]]; const f = G[1] / w.ImageRectSize[0], y = `${a.w * f}px ${a.h * f}px`, p = `${-w.ImageRectOffset[0] * f}px ${-w.ImageRectOffset[1] * f}px`; kl = a.n; s.push(`background-size:${y};background-position:${p};-webkit-mask-size:${y};-webkit-mask-position:${p};background-repeat:no-repeat;background-color:${w.ImageColor3 ?? '#fff'};background-blend-mode:multiply`) }
  if (k.art === 'TextLabel') { t = `<span>${w.Text ?? ''}</span>`; s.push(`display:flex;align-items:center;white-space:nowrap;font-weight:800;font-size:${w.TextSize * .82}px;color:${w.TextColor3};justify-content:${w.TextXAlignment === 'Left' ? 'flex-start' : 'center'}`) }
  if (k.art === 'ViewportFrame') t = '<svg viewBox="0 0 68 68" width="100%"><rect x="16" y="14" width="36" height="34" rx="9" fill="#f5cd30"/></svg>'
  return `<div class="${kl}" style="${s.join(';').replaceAll('"', "'")}">${t}${k.kinder.map((c) => mal(c, !!flex)).join('')}</div>` }
for (const z of fs.readFileSync(ein, 'utf8').split('\n').filter((z) => z.startsWith('BILD|'))) { const [, n, ...r] = z.split('|'), d = JSON.parse(r.join('|')); fs.writeFileSync(`${aus}/${n}.json`, JSON.stringify(d))
  const h = hinten && fs.existsSync(`${hinten}/${n}.png`) ? `<img src="${daten(`${hinten}/${n}.png`)}" style="position:absolute;width:1600px;height:900px">` : ''
  await g.setContent(`<style>${css}</style>${h}${mal(d.gui)}`); await g.screenshot({ path: `${aus}/ui_${n}.png` }) }
await b.close()
