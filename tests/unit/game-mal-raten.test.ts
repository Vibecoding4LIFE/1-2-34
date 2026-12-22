import { describe, expect, it } from 'vitest';
import type { HostCtx } from '../../src/core/game-api';
import { createRng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import mod, { MalHost } from '../../src/games/mal-raten';
import { DOODLES, DOODLE_WORDS } from '../../src/games/mal-raten/doodles';
import { DrawState, MAX_BATCH_INTS, MalGame, checkGuess, cleanCustom, editDistance, hintCount, hintString, normalizeGuess, planFor, simplifyPoints, wordOptions } from '../../src/games/mal-raten/logic';
import { ALL_WORDS, TIERS } from '../../src/games/mal-raten/words';

const player = (id: string, isBot = false): Player => ({ id, name: id, emoji: '😎', color: '#fff', joinedAt: 0, connected: true, ready: true, isBot, muted: false, spectator: false });

function setup(ids: string[], bots: string[] = [], difficulty: 1 | 2 | 3 = 2, seed = 6, durationSec = 120, customWords: string[] = []) {
  const sent: { to: string; e: any }[] = []; const bc: any[] = [];
  const ctx = {
    players: ids.map((i) => player(i, bots.includes(i))), settings: { customWords } as any, seed, rng: createRng(seed), durationSec, difficulty, speed: 1 as const,
    now: () => 0, snapshotHz: 10, broadcast: (e: unknown) => bc.push(e), sendTo: (to: string, e: unknown) => sent.push({ to, e }),
  } as HostCtx;
  const host = new MalHost(); host.init(ctx); host.start();
  const advance = (sec: number) => { for (let x = 0; x < sec; x += 1 / 30) { for (const b of bots) { const i = host.botInput(b); if (i != null) host.input(b, i); } host.update(1 / 30); } };
  return { host, game: host.game, sent, bc, advance };
}
const toDraw = (h: ReturnType<typeof setup>) => { h.host.input(h.game.drawer, { k: 'pick', r: 0, i: 0 }); };

describe('mal-raten content', () => {
  it('has >= 300 distinct words in 3 tiers, no empties, single words', () => {
    expect(ALL_WORDS.length).toBeGreaterThanOrEqual(300);
    expect(new Set(ALL_WORDS).size).toBe(ALL_WORDS.length);
    expect(TIERS.length).toBe(3); for (const t of TIERS) expect(t.length).toBeGreaterThanOrEqual(80);
    for (const w of ALL_WORDS) { expect(w).toMatch(/^[A-ZÄÖÜ][A-Za-zÄÖÜäöüß]{1,19}$/); }
  });
  it('has >= 15 valid doodles with in-range coordinates', () => {
    expect(DOODLE_WORDS.length).toBeGreaterThanOrEqual(15);
    for (const w of DOODLE_WORDS) { expect(ALL_WORDS).toContain(w); const st = DOODLES[w]; expect(st.length).toBeGreaterThan(0); for (const s of st) { expect(s.p.length % 2).toBe(0); expect(s.p.length).toBeGreaterThanOrEqual(2); for (const v of s.p) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThanOrEqual(500); } expect(s.c).toBeLessThan(6); } }
  });
});

describe('mal-raten guess checking', () => {
  it('is case and umlaut insensitive', () => {
    expect(normalizeGuess('  Mäuse!')).toBe('mause'); expect(checkGuess('MAEUSE', 'Mäuse')).toBe('ok'); expect(checkGuess('strasse', 'Straße')).toBe('ok'); expect(checkGuess('HAUS', 'haus')).toBe('ok');
    expect(checkGuess(42, 'Haus')).toBe('no'); expect(checkGuess('', 'Haus')).toBe('no');
  });
  it('tolerates typos only in longer words', () => {
    expect(checkGuess('Schmetterlng', 'Schmetterling')).toBe('ok');
    expect(checkGuess('Elefant', 'Elefent')).toBe('ok');
    expect(checkGuess('Hund', 'Hand')).not.toBe('ok');
    expect(checkGuess('Baun', 'Baum')).not.toBe('ok');
    expect(checkGuess('Kuchen', 'Kuchan')).toBe('ok');
    expect(checkGuess('Elefamt', 'Elefant')).toBe('ok');
    expect(checkGuess('Giraffa', 'Giraffe')).toBe('ok');
    expect(checkGuess('Giraxxe', 'Giraffe')).toBe('close');
    expect(editDistance('kitten', 'sitting')).toBe(3);
  });
  it('hints reveal letters progressively', () => {
    expect(hintCount('Hut')).toBe(1); expect(hintCount('Elefant')).toBe(3); expect(hintCount('Ei')).toBe(0);
    expect(hintString('Haus', new Set([1]))).toBe('_a__');
  });
});

describe('mal-raten stroke state', () => {
  const ok = (s: number, a: number[], f = 0) => ({ k: 'st', r: 0, s, c: 1, w: 0, a, f });
  it('accepts batches, continues open strokes, supports undo/clear', () => {
    const d = new DrawState();
    expect(d.applyStroke(ok(1, [1, 2, 3, 4]))).toBe(true); expect(d.applyStroke(ok(1, [5, 6], 1))).toBe(true);
    expect(d.strokes.length).toBe(1); expect(d.strokes[0].p).toEqual([1, 2, 3, 4, 5, 6]);
    expect(d.applyStroke(ok(2, [9, 9, 10, 10], 1))).toBe(true); expect(d.strokes.length).toBe(2);
    expect(d.undo()).toBe(true); expect(d.strokes.length).toBe(1); expect(d.ver).toBe(4);
    expect(d.clear()).toBe(true); expect(d.clear()).toBe(false); expect(d.ints).toBe(0);
  });
  it('accepts all three brushes and all ten colours', () => {
    const d = new DrawState(); let id = 0;
    for (let w = 0; w < 3; w++) for (let c = 0; c < 10; c++) expect(d.applyStroke({ ...ok(++id, [1, 2], 1), c, w })).toBe(true);
    expect(d.strokes.length).toBe(30);
  });
  it('rejects bad data', () => {
    const d = new DrawState();
    for (const bad of [null, 'x', ok(0, [1, 2]), ok(1, []), ok(1, [1]), ok(1, [1, 600]), ok(1, [1.5, 2]), ok(1, [-1, 2]), { ...ok(1, [1, 2]), c: 10 }, { ...ok(1, [1, 2]), c: -1 }, { ...ok(1, [1, 2]), w: 3 }, { ...ok(1, [1, 2]), w: 5 }, ok(1, new Array(MAX_BATCH_INTS + 2).fill(1)), ok(1, ['a', 'b'] as any)]) expect(d.applyStroke(bad)).toBe(false);
    expect(d.applyStroke(ok(5, [1, 2], 1))).toBe(true);
    expect(d.applyStroke(ok(3, [1, 2]))).toBe(false); // ids must increase
  });
  it('caps strokes and total size', () => {
    const d = new DrawState();
    let n = 0; for (let i = 1; i < 400; i++) if (d.applyStroke(ok(i, [1, 1], 1))) n++;
    expect(n).toBe(300);
    const e = new DrawState(); let acc = 0;
    for (let i = 1; i < 400; i++) { const big = new Array(160).fill(7); if (e.applyStroke(ok(i, big, 1))) acc++; }
    expect(acc * 160).toBeLessThanOrEqual(30000);
  });
  it('simplify drops near-duplicate points but keeps the last', () => {
    const p = simplifyPoints([[0, 0], [0.001, 0], [0.002, 0], [0.5, 0.5], [0.5005, 0.5]]);
    expect(p.length).toBe(3); expect(p[p.length - 1]).toEqual([0.5005, 0.5]);
  });
});

describe('mal-raten plan and options', () => {
  it('fits rounds in the duration and caps by players', () => {
    expect(planFor(12, 120, 1).rounds).toBeLessThanOrEqual(2); expect(planFor(2, 400, 1).rounds).toBe(2); expect(planFor(5, 10, 2).rounds).toBe(1);
    const p = planFor(4, 120, 2); expect(p.rounds * (p.pick + p.draw + p.reveal)).toBeLessThanOrEqual(121);
  });
  it('offers 3 distinct options, harder tiers on hard, doodle words for bots, custom words sometimes', () => {
    const rng = createRng(3);
    for (let i = 0; i < 20; i++) { const o = wordOptions(rng, 2, new Set(), [], false); expect(new Set(o).size).toBe(3); }
    const bot = wordOptions(rng, 3, new Set(), [], true); for (const w of bot) expect(DOODLE_WORDS).toContain(w);
    let seen = 0; for (let i = 0; i < 30; i++) if (wordOptions(createRng(i), 1, new Set(), ['Zauberhut'], false).includes('Zauberhut')) seen++;
    expect(seen).toBeGreaterThan(5);
    expect(cleanCustom([' Pizza  Ofen ', 'x', 5 as any, 'Pizza Ofen'])).toEqual(['Pizza Ofen']);
  });
});

describe('mal-raten host', () => {
  it('sends options only to the drawer, then the word; the word never appears in snapshots before reveal', () => {
    const h = setup(['a', 'b', 'c']);
    const d = h.game.drawer;
    const o = h.sent.find((s) => s.e.k === 'o')!; expect(o.to).toBe(d); expect(o.e.o.length).toBe(3);
    expect(JSON.stringify(h.host.snapshot())).not.toContain(h.game.options[0]);
    const other = ['a', 'b', 'c'].find((i) => i !== d)!;
    h.host.input(other, { k: 'pick', r: 0, i: 0 }); expect(h.game.phase).toBe('pick');
    toDraw(h);
    expect(h.game.phase).toBe('draw');
    expect(h.sent.find((s) => s.e.k === 'w')!.to).toBe(d);
    const snap = h.host.snapshot() as any;
    expect(JSON.stringify(snap)).not.toContain(h.game.word);
    expect(snap.h.length).toBe(h.game.word.length); expect(snap.h).toMatch(/^_+$/);
    expect(snap.w).toBeUndefined();
  });
  it('shows wrong guesses in the chat but never the correct word', () => {
    const h = setup(['a', 'b', 'c']);
    toDraw(h);
    const d = h.game.drawer; const gs = ['a', 'b', 'c'].filter((i) => i !== d);
    h.host.input(gs[0], { k: 'g', r: 0, g: 'zzz' });
    expect(h.bc.filter((e: any) => e.k === 'chat').map((e: any) => e.t)).toEqual(['zzz']);
    h.host.input(d, { k: 'g', r: 0, g: h.game.word }); expect(h.game.guessed).toEqual([]);
    h.host.input(gs[0], { k: 'g', r: 0, g: h.game.word.toUpperCase() });
    expect(h.game.guessed).toEqual([gs[0]]);
    expect(h.sent.some((s) => s.to === gs[0] && s.e.k === 'ok')).toBe(true);
    const okc = h.bc.filter((e: any) => e.k === 'chat' && e.ok); expect(okc.length).toBe(1); expect(JSON.stringify(okc)).not.toContain(h.game.word);
    h.host.input(gs[0], { k: 'g', r: 0, g: h.game.word }); expect(h.game.guessed.length).toBe(1);
    expect((h.host.snapshot() as any).g).toEqual([['a', 'b', 'c'].indexOf(gs[0])]);
  });
  it('rate-limits guesses', () => {
    const h = setup(['a', 'b']); toDraw(h);
    const g = ['a', 'b'].find((i) => i !== h.game.drawer)!;
    for (let i = 0; i < 30; i++) h.host.input(g, { k: 'g', r: 0, g: 'nein' });
    h.host.input(g, { k: 'g', r: 0, g: h.game.word });
    expect(h.game.guessed.length).toBe(0);
  });
  it('faster guesses earn more; drawer earns too; ends early when all guessed', () => {
    const h = setup(['a', 'b', 'c']); toDraw(h);
    const d = h.game.drawer; const [g1, g2] = ['a', 'b', 'c'].filter((i) => i !== d);
    h.advance(2); h.host.input(g1, { k: 'g', r: 0, g: h.game.word });
    h.advance(20); h.host.input(g2, { k: 'g', r: 0, g: h.game.word });
    expect(h.game.scores[g1]).toBeGreaterThan(h.game.scores[g2]); expect(h.game.scores[g2]).toBeGreaterThan(0); expect(h.game.scores[d]).toBeGreaterThan(h.game.scores[g1] / 2);
    h.advance(2); expect(h.game.phase).toBe('reveal');
    expect((h.host.snapshot() as any).w).toBe(h.game.word);
  });
  it('validates drawing inputs: drawer only, matching round, broadcasts with versions', () => {
    const h = setup(['a', 'b']); toDraw(h);
    const d = h.game.drawer; const o = ['a', 'b'].find((i) => i !== d)!;
    h.host.input(o, { k: 'st', r: 0, s: 1, c: 0, w: 0, a: [1, 1, 2, 2], f: 1 }); expect(h.bc.length).toBe(0);
    h.host.input(d, { k: 'st', r: 3, s: 1, c: 0, w: 0, a: [1, 1, 2, 2], f: 1 }); expect(h.bc.length).toBe(0);
    h.host.input(d, { k: 'st', r: 0, s: 1, c: 0, w: 0, a: [1, 1, 2, 2], f: 1 }); h.host.input(d, { k: 'st', r: 0, s: 1, c: 0, w: 0, a: [9999, 1], f: 1 });
    expect(h.bc.length).toBe(1); expect(h.bc[0]).toMatchObject({ k: 'st', v: 1, s: 1 });
    h.host.input(d, { k: 'un', r: 0 }); expect(h.bc[1]).toMatchObject({ k: 'un', v: 2 });
    h.host.input(d, { k: 'clr', r: 0 }); expect(h.bc.length).toBe(2); // nothing to clear
  });
  it('keeps the full drawing in the snapshot keyframe (always when small, periodically when big)', () => {
    const h = setup(['a', 'b']); toDraw(h); const d = h.game.drawer;
    h.host.input(d, { k: 'st', r: 0, s: 1, c: 2, w: 1, a: [10, 10, 20, 20, 30, 30], f: 1 });
    const kf = (h.host.snapshot() as any).kf; expect(kf).toEqual([[2, 1, [10, 10, 20, 20, 30, 30]]]);
    for (let i = 2; i < 12; i++) h.host.input(d, { k: 'st', r: 0, s: i, c: 0, w: 0, a: new Array(60).fill(100), f: 1 });
    let withKf = 0, total = 0; for (let i = 0; i < 100; i++) { h.advance(0.1); total++; if ((h.host.snapshot() as any).kf) withKf++; }
    expect(withKf).toBeLessThan(total / 5); expect(withKf).toBeGreaterThan(0);
  });
  it('resends secrets to the drawer on request', () => {
    const h = setup(['a', 'b']); const n = h.sent.length; h.host.input(h.game.drawer, { k: 'need', r: 0 }); expect(h.sent.length).toBe(n + 1);
    h.host.input(['a', 'b'].find((i) => i !== h.game.drawer)!, { k: 'need', r: 0 }); expect(h.sent.length).toBe(n + 1);
  });
  it('auto-picks a word when the drawer is idle, reveals, rotates and finishes', () => {
    const h = setup(['a', 'b'], [], 2, 6, 120);
    h.advance(10); expect(h.game.phase).toBe('draw');
    h.advance(200); expect(h.host.isOver()).toBe(true);
    expect(h.game.log.length).toBe(h.game.plan.rounds);
    expect(new Set(h.game.drawers).size).toBe(h.game.drawers.length);
  });
  it('snapshot stays small without keyframes', () => {
    const h = setup(Array.from({ length: 12 }, (_, i) => `p${i}`)); toDraw(h);
    const s = h.host.snapshot() as any; delete s.kf; expect(JSON.stringify(s).length).toBeLessThan(400);
  });
});

describe('mal-raten bots', () => {
  for (const d of [1, 2, 3] as const) {
    it(`bots play a full game on difficulty ${d} with valid output`, () => {
      const ids = ['b0', 'b1', 'b2', 'b3'];
      const h = setup(ids, ids, d, 10 + d, 120);
      h.advance(130);
      expect(h.host.isOver()).toBe(true);
      const r = h.host.result();
      expect(r.placements.length).toBe(4); expect(r.placements[0].place).toBe(1);
      expect(r.highlights.length).toBeLessThanOrEqual(3);
      expect(h.bc.some((e) => e.k === 'st')).toBe(true);            // bot drawers draw doodles through the normal path
      expect(h.game.log.some((l) => l.guessed.length > 0)).toBe(true);
    });
  }
  it('harder bots guess faster', () => {
    const avg = (d: 1 | 2 | 3) => { let n = 0, t = 0; for (let s = 1; s <= 8; s++) { const ids = ['b0', 'b1', 'b2', 'b3', 'b4']; const h = setup(ids, ids, d, s, 120); h.advance(130); for (const l of h.game.log) for (const g of l.guessed) { n++; t += g.t; } } return t / n; };
    expect(avg(3)).toBeLessThan(avg(1));
  });
  it('tie scores share a place', () => {
    const g = new MalGame(['a', 'b'], new Set(), 120, 1, 2, createRng(1), 1);
    expect(g.result().placements.map((p) => p.place)).toEqual([1, 1]);
  });
  it('module meta', () => { expect(mod.meta.id).toBe('mal-raten'); expect(mod.meta.category).toBe('creative'); });
});
