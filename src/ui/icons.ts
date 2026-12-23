/**
 * Replaces emoji with folded paper symbols (own renders, docs/origami/blender/symbole.py).
 * DOM: a MutationObserver swaps mapped emoji in text nodes for <img class="ico">.
 * Canvas: drawIcon() draws the same artwork. Unmapped emoji stay as text.
 */
const SYM_RAW = import.meta.glob('../assets/origami/sym/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const SYM: Record<string, string> = {};
for (const [k, v] of Object.entries(SYM_RAW)) SYM[k.split('/').pop()!.replace('.webp', '')] = v;
const OBJ_RAW = import.meta.glob('../assets/origami/{obj,ui}/*.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const OBJ: Record<string, string> = {};
for (const [k, v] of Object.entries(OBJ_RAW)) OBJ[k.split('/').pop()!.replace('.webp', '')] = v;
/** Origami-Papierobjekte ersetzen die Standard-Icons (Icon-Schlüssel → Dateiname). */
const OBJ_KEY: Record<string, string> = {
  soccer: 'obj_01_fussball', 'tile-soccer': 'obj_01_fussball', 'tile-hockey': 'obj_02_puck', coin: 'obj_03_muenze', 'tile-coins': 'obj_03_muenze',
  rocket: 'obj_04_rakete', 'tile-rocket': 'obj_04_rakete', bomb: 'obj_05_bombe', 'tile-bomb': 'obj_05_bombe', balloon: 'obj_06_ballon', 'tile-balloon': 'obj_06_ballon',
  star: 'obj_08_stern', heart: 'obj_09_herz', crown: 'obj_10_krone', trophy: 'obj_11_pokal', kart: 'obj_14_kart', 'tile-kart': 'obj_14_kart',
  'tile-cannon': 'obj_15_kanone', 'tile-blocks': 'obj_17_holzklotz', traffic: 'obj_18_ampel', 'tile-traffic': 'obj_18_ampel',
  banana: 'item_01_banane', magnet: 'item_02_magnet', shield: 'item_03_schild', bolt: 'item_04_blitz', flag: 'item_06_ziel_flagge', skull: 'item_07_totenkopf',
  fire: 'item_08_feuer', target: 'item_09_zielscheibe', wind: 'item_10_wind', 'medal-gold': 'rew_01_medaille_gold', 'medal-silver': 'rew_02_medaille_silber',
  'medal-bronze': 'rew_03_medaille_bronze', medal: 'rew_01_medaille_gold', sparkle: 'fig_08_funke', sparkles: 'fig_08_funke', check: 'pan_05_haken', checkbtn: 'pan_05_haken',
  x: 'pan_06_kreuz', closebtn: 'pan_06_kreuz', plus: 'pan_07_plus', bulb: 'fig_03_gluehbirne', 'tile-penguin': 'fig_01_pinguin', 'tile-snake': 'fig_02_schlange',
  settings: 'ui_07_zahnrad', sponge: 'fig_04_radierer', plane: 'fig_06_papierflieger', drop: 'fig_07_schleimtropfen', wish: 'fig_05_wunschmuenze', arrowL: 'ui_08_zurueck',
  dice: 'obj_25_wuerfel', splat: 'obj_12_schleim', clock: 'obj_19_stoppuhr', question: 'obj_20_fragezeichen', music: 'obj_21_note', 'tile-pencil': 'obj_22_pinsel', 'tile-palette': 'obj_22_pinsel', 'tile-rope': 'obj_24_tau', rope: 'obj_24_tau',
};
/** Same symbol under another name. */
const SAME: Record<string, string> = { snow: 'frost', claps: 'clap', egg: 'jar', checkbtn: 'check', closebtn: 'x', 'tile-tap': 'finger', 'tile-abc': 'letters', 'tile-hockey': 'hockey', 'tile-cannon': 'boom', 'tile-pencil': 'pencil', 'tile-palette': 'palette', 'tile-palm': 'palm', 'tile-snake': 'snake' };
/** Folded symbols first (docs/origami/blender/symbole.py), then the objects of the games. */
const url = (k: string): string | undefined => { const n = SAME[k] ?? k; return SYM[n] ?? (OBJ_KEY[k] ? OBJ[OBJ_KEY[k]] : undefined) ?? SYM[n.replace('tile-', '')]; };

const MAP: Record<string, string> = {
  '🪣': 'splat', '🎲': 'dice', '🎟': 'ticket', '🏆': 'trophy', '📊': 'stats', '📈': 'stats', '⚙': 'settings', '❓': 'question', '❔': 'question',
  '💣': 'bomb', '🎈': 'balloon', '🪙': 'coin', '💰': 'cash', '🚀': 'rocket', '🎯': 'target',
  '🔍': 'search', '🔎': 'search', '🔥': 'fire', '❤': 'heart', '♥': 'heart', '💖': 'heart', 
  '⭐': 'star', '🌟': 'star', '★': 'star', '⚡': 'bolt', '🛡': 'shield', '👑': 'crown', '🏅': 'medal',
  '🥇': 'medal-gold', '🥈': 'medal-silver', '🥉': 'medal-bronze', '🎁': 'gift', '🔒': 'lock', 
  '🗓': 'calendar', '📅': 'calendar', '⏱': 'clock', '⏰': 'clock', '✏': 'pencil', '💀': 'skull',
  '👥': 'players', '🎵': 'music', '🎶': 'music', '🔇': 'mute', '🔊': 'sound', '✅': 'checkbtn', '✔': 'check', '✓': 'check',
  '✖': 'x', '✗': 'x', '✘': 'x', '❌': 'closebtn', '➕': 'plus', '✚': 'plus', 
  '🧲': 'magnet', '🍕': 'pizza', '🍌': 'banana', '🍩': 'cookie', '🍪': 'cookie', '👢': 'shoe', '🍀': 'clover',
  '🌍': 'planet', '🌐': 'planet', '📖': 'book', '📋': 'scroll', '📜': 'scroll', '💪': 'arm', '🐾': 'paw',
  '🥚': 'egg',
  '🔦': 'torch', 
  '🫘': 'egg', 
  '🎪': 'wheel', '🎡': 'wheel', '🔄': 'trade', '🔀': 'trade', '⬆': 'arrowU', '⬇': 'arrowD', '⬅': 'arrowL', '😇': 'halo', '💩': 'poop', '🕵': 'detective', '🏎': 'kart', '🚗': 'kart', '💫': 'sparkles', '🏟': 'podium', '📺': 'tv',
  '🏁': 'flag', '🏒': 'hockey', '⚽': 'soccer', '🔢': 'numbers', '🔤': 'letters', '🎨': 'palette', '👆': 'finger',
  '🚦': 'traffic', '🌀': 'spiral', '🐍': 'snake', '🧊': 'ice', '🪢': 'rope', '🧠': 'brain', '🥁': 'drum',
  '🧱': 'blocks', '🎬': 'clapper', '🎉': 'party', '🎊': 'party', '✨': 'sparkle', '✦': 'sparkle', '👻': 'ghost',
  '❄': 'snow', '⛄': 'snow', '💨': 'wind', '🎮': 'gamepad', '💡': 'bulb', '🪨': 'rock',
  '🔔': 'bell', '🌙': 'moon', '🎩': 'tophat', '🧢': 'cap', '🎓': 'grad', '👒': 'sunhat', '⛑': 'helmet', '🤖': 'robot', '🔗': 'link', '🥊': 'glove',
  '🚪': 'door', '🏮': 'lantern', '📡': 'dish', '🐞': 'ladybug', '🔟': 'ten', '🟡': 'yellow', '🟢': 'green', '🔷': 'diamondb', '🔺': 'tri',
  '➡': 'arrow', '🧽': 'sponge', '✈': 'plane', '💧': 'drop', '📏': 'ruler', '🌈': 'rainbow', '🌶': 'chili', '🚨': 'siren', '💢': 'anger', '💥': 'boom', '👀': 'eyes', '👏': 'claps',
  '🏗': 'blocks', '🤝': 'friend', '🎭': 'player',
  '😀': 'smile', '🙂': 'smile', '😊': 'smilesmall', '😂': 'laugh', '😱': 'shock', '😮': 'shock', '😎': 'cool', '😕': 'sad', '😟': 'sad',
  '😠': 'mad', '😤': 'mad', '😏': 'smirk', '🙄': 'roll', '😅': 'sweatsmile', '🤐': 'zip', '🤥': 'liar',
  '🐂': 'ox', '🏝': 'island', '🏐': 'volley', '⛳': 'golf', '📄': 'paper', '📻': 'radio', '🐒': 'monkey', '📱': 'phone', '🐦': 'bird', '🔵': 'circle', '🟩': 'square',
};

/** In DOM text these stand for a whole game and get another picture than on the canvas. */
const TILE: Record<string, string> = {
  '🧊': 'tile-penguin', '💥': 'tile-cannon',
};
const keys = Object.keys(MAP).sort((a, b) => b.length - a.length);
const RX = new RegExp(`(${keys.join('|')})\\uFE0F?`, 'gu');
const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'INPUT', 'OPTION', 'TITLE', 'CANVAS', 'NOSCRIPT']);

export function iconUrl(ch: string, dom = false): string | undefined {
  const c = ch.replace(/\uFE0F/g, '');
  const k = (dom ? TILE[c] : undefined) ?? MAP[c];
  return k ? url(k) : undefined;
}

function swap(node: Text): void {
  const text = node.data;
  RX.lastIndex = 0;
  if (!RX.test(text)) return;
  RX.lastIndex = 0;
  const frag = document.createDocumentFragment();
  let last = 0;
  for (let m = RX.exec(text); m; m = RX.exec(text)) {
    const src = iconUrl(m[1], true);
    if (!src) continue;
    if (m.index > last) frag.append(text.slice(last, m.index));
    const img = document.createElement('img');
    img.className = 'emo';
    img.src = src;
    img.alt = m[1];
    img.draggable = false;
    frag.append(img);
    last = m.index + m[0].length;
  }
  if (last === 0) return;
  if (last < text.length) frag.append(text.slice(last));
  node.replaceWith(frag);
}

export function iconify(root: Node): void {
  if (root.nodeType === 3) {
    const p = root.parentElement;
    if (p && !SKIP.has(p.tagName) && !p.closest('[data-noico]')) swap(root as Text);
    return;
  }
  if (root.nodeType !== 1) return;
  const el = root as Element;
  if (SKIP.has(el.tagName) || el.closest('[data-noico]')) return;
  const tw = document.createTreeWalker(el, NodeFilter.SHOW_TEXT, {
    acceptNode: (n) => {
      const p = (n as Text).parentElement;
      return p && !SKIP.has(p.tagName) && !p.closest('[data-noico]') ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });
  const list: Text[] = [];
  for (let n = tw.nextNode(); n; n = tw.nextNode()) list.push(n as Text);
  list.forEach(swap);
}

/** The pressed picture of every button is there before the first press. */
const KNOPF = import.meta.glob('../assets/origami/knopf/*1.webp', { eager: true, query: '?url', import: 'default' }) as Record<string, string>;
const held: HTMLImageElement[] = [];
export function startIconify(): void {
  for (const u of Object.values(KNOPF)) { const im = new Image(); im.src = u; held.push(im); }
  iconify(document.body);
  new MutationObserver((recs) => {
    for (const r of recs) {
      if (r.type === 'characterData') iconify(r.target);
      else r.addedNodes.forEach((n) => iconify(n));
    }
  }).observe(document.body, { childList: true, subtree: true, characterData: true });
}

const cache = new Map<string, HTMLImageElement>();
/** Draw a mapped emoji as artwork on a canvas, centred on (x, y). Returns false when unmapped or not loaded yet. */
export function drawIcon(g: CanvasRenderingContext2D, ch: string, x: number, y: number, size: number): boolean {
  const src = iconUrl(ch);
  if (!src) return false;
  let im = cache.get(src);
  if (!im) { im = new Image(); im.src = src; cache.set(src, im); }
  if (!im.complete || !im.naturalWidth) return false;
  g.drawImage(im, x - size / 2, y - size / 2, size, size);
  return true;
}

/** Canvas: a single mapped emoji passed to fillText is drawn as artwork instead (covers every game). */
export function patchCanvasEmoji(): void {
  const proto = CanvasRenderingContext2D.prototype;
  const origFill = proto.fillText;
  const origStroke = proto.strokeText;
  for (const k of Object.keys(MAP)) { const u = url(MAP[k]); if (u && !cache.has(u)) { const im = new Image(); im.src = u; cache.set(u, im); } }
  const single = (t: string): boolean => {
    const c = t.replace(/\uFE0F/g, '');
    return c.length > 0 && c.length <= 2 && MAP[c] !== undefined;
  };
  proto.fillText = function (this: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth?: number): void {
    if (single(text)) {
      const m = /(\d+(?:\.\d+)?)px/.exec(this.font);
      const s = (m ? parseFloat(m[1]) : 16) * 1.1;
      const ax = this.textAlign === 'center' ? x : this.textAlign === 'right' || this.textAlign === 'end' ? x - s / 2 : x + s / 2;
      const b = this.textBaseline;
      const ay = b === 'middle' ? y : b === 'top' || b === 'hanging' ? y + s / 2 : b === 'bottom' ? y - s / 2 : y - s * 0.38;
      if (drawIcon(this, text, ax, ay, s)) return;
    }
    if (maxWidth === undefined) origFill.call(this, text, x, y); else origFill.call(this, text, x, y, maxWidth);
  };
  proto.strokeText = function (this: CanvasRenderingContext2D, text: string, x: number, y: number, maxWidth?: number): void {
    if (single(text) && iconUrl(text)) return;
    if (maxWidth === undefined) origStroke.call(this, text, x, y); else origStroke.call(this, text, x, y, maxWidth);
  };
}
