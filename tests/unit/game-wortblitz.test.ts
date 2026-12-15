import { describe, expect, it } from 'vitest';
import type { HostCtx } from '../../src/core/game-api';
import { createRng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import mod, { revealSec } from '../../src/games/wortblitz';
import { MIN_POSSIBLE, WortblitzGame, baseScore, canForm, cleanCustomWords, generateLetters, normalizeWord, possibleWords, wordScore } from '../../src/games/wortblitz/logic';
import { LEMMA_LIST, WORDS } from '../../src/games/wortblitz/words';

const player = (id: string, isBot = false): Player => ({ id, name: id, emoji: '😎', color: '#fff', joinedAt: 0, connected: true, ready: true, isBot, muted: false, spectator: false });

function setup(ids: string[], bots: string[] = [], difficulty: 1 | 2 | 3 = 2, seed = 5, durationSec = 60, customWords: string[] = []) {
  const sent: { to: string; e: any }[] = []; const bc: any[] = [];
  const ctx = {
    players: ids.map((i) => player(i, bots.includes(i))), settings: { customWords } as any, seed, rng: createRng(seed), durationSec, difficulty, speed: 1 as const,
    now: () => 0, snapshotHz: 10, broadcast: (e: unknown) => bc.push(e), sendTo: (to: string, e: unknown) => sent.push({ to, e }),
  } as HostCtx;
  const host = mod.createHost() as any; host.init(ctx); host.start();
  const advance = (sec: number) => { for (let x = 0; x < sec; x += 1 / 30) { for (const b of bots) { const i = host.botInput(b, difficulty); if (i != null) host.input(b, i); } host.update(1 / 30); } };
  return { host, advance, sent, bc, game: host.game as WortblitzGame };
}

describe('wortblitz word list', () => {
  const all = [...WORDS];
  it('has at least 6000 clean words', () => {
    expect(all.length).toBeGreaterThanOrEqual(6000);
    for (const w of all) { expect(w).toMatch(/^[A-ZÄÖÜ]{3,9}$/); }
    expect(all.some((w) => w.includes('ß'))).toBe(false);
  });
  it('keeps umlauts and has no obviously offensive words', () => {
    expect(WORDS.has('MÄUSE')).toBe(true); expect(WORDS.has('STRASSE')).toBe(true);
    for (const bad of ['ARSCH', 'SCHEISSE', 'FICKEN', 'HURE', 'NAZI', 'HITLER', 'WICHSER', 'FOTZE']) expect(WORDS.has(bad)).toBe(false);
  });
  it('has enough 7-9 letter seed words', () => { expect(LEMMA_LIST.filter((w) => w.length >= 7).length).toBeGreaterThan(500); });
});

describe('wortblitz letters', () => {
  it('normalizes input', () => {
    expect(normalizeWord('Straße')).toBe('STRASSE'); expect(normalizeWord('ärger!')).toBe('ÄRGER'); expect(normalizeWord(5)).toBe(''); expect(normalizeWord('a1 b')).toBe('AB');
  });
  it('is deterministic per seed and always offers >= 15 words, 9-10 letters, 3-5 vowels', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const a = generateLetters(createRng(seed)), b = generateLetters(createRng(seed));
      expect(a).toEqual(b);
      expect([9, 10]).toContain(a.letters.length);
      expect(a.possible).toBeGreaterThanOrEqual(MIN_POSSIBLE);
      expect(possibleWords(a.letters).length).toBe(a.possible);
      const v = a.letters.filter((c) => 'AEIOUÄÖÜ'.includes(c)).length;
      expect(v).toBeGreaterThanOrEqual(3); expect(v).toBeLessThanOrEqual(5);
      expect(canForm(a.seedWord, a.letters)).toBe(true);
    }
    expect(generateLetters(createRng(1)).letters.join('')).not.toBe(generateLetters(createRng(2)).letters.join(''));
  });
  it('reveal is shorter in practice', () => { expect(revealSec(10)).toBeLessThan(revealSec(60)); });
  it('canForm respects letter counts', () => { expect(canForm('HAUS', ['H', 'A', 'U', 'S'])).toBe(true); expect(canForm('ASS', ['A', 'S'])).toBe(false); });
  it('custom words are cleaned and can seed the set', () => {
    expect(cleanCustomWords(['Pizza', 'ab', 'Klettergarten!', 'Überraschung', 'ß'])).toEqual(['PIZZA']);
    const custom = ['MAUSEFALLE'.slice(0, 9)];
    const dict = new Set([...WORDS, ...custom]);
    let seen = 0; for (let s = 1; s < 30; s++) if (generateLetters(createRng(s), dict, undefined, custom).seedWord === custom[0]) seen++;
    expect(seen).toBeGreaterThan(3);
  });
});

describe('wortblitz scoring', () => {
  it('grows with length and shrinks with duplicates', () => {
    for (let l = 3; l < 10; l++) expect(baseScore(l + 1)).toBeGreaterThan(baseScore(l));
    expect(wordScore(6, 1)).toBe(6); expect(wordScore(6, 2)).toBe(3); expect(wordScore(6, 3)).toBeLessThan(wordScore(6, 2)); expect(wordScore(3, 5)).toBe(1); expect(wordScore(2, 1)).toBe(0);
  });
});

describe('wortblitz host', () => {
  it('validates words: letters, dictionary, duplicates, short, closed', () => {
    const { game, host, sent } = setup(['a', 'b']);
    const seedWord = generateLetters(createRng(5)).seedWord;
    expect(game.submit('a', { w: seedWord.toLowerCase() })).toBe('ok');
    expect(game.submit('a', { w: seedWord })).toBe('dup');
    expect(game.submit('a', { w: 'AB' })).toBe('short');
    expect(game.submit('a', { w: 'QQQQQ' })).toBe('letters');
    expect(game.submit('a', { w: 123 })).toBe('short');
    expect(game.submit('zz', { w: seedWord })).toBe('player');
    const notWord = game.letters.slice(0, 4).join(''); // almost surely not a word
    if (!WORDS.has(notWord)) expect(game.submit('b', { w: notWord })).toBe('unknown');
    host.input('b', { w: 'ZZZZZ' });
    expect(sent.some((s) => s.to === 'b' && s.e.k === 'no')).toBe(true);
    host.input('a', null); host.input('a', 'x'); host.input('a', { w: { evil: 1 } });
  });
  it('rejects a word that is in the dictionary but not buildable from the letters', () => {
    const { game } = setup(['a']);
    const unbuildable = [...WORDS].find((w) => !canForm(w, game.letters))!;
    expect(game.submit('a', { w: unbuildable })).toBe('letters');
  });
  it('scores unique words fully and shared words less; ties share a place', () => {
    const g = new WortblitzGame(['a', 'b', 'c'], 'HAUSTIERE'.split(''), WORDS, 30, 1);
    const ws = g.possible.filter((w) => w.length >= 4).slice(0, 2);
    expect(ws.length).toBe(2);
    g.submit('a', { w: ws[0] }); g.submit('b', { w: ws[0] }); g.submit('a', { w: ws[1] }); g.submit('c', { w: ws[1] });
    const s = g.scores();
    expect(s.a).toBe(wordScore(ws[0].length, 2) + wordScore(ws[1].length, 2));
    const r = g.result();
    expect(r.placements.map((p) => p.playerId)[0]).toBe('a');
    const places = r.placements.map((p) => p.place);
    expect(places.filter((p) => p === 1).length).toBeGreaterThanOrEqual(1);
    const tie = new WortblitzGame(['x', 'y'], 'HAUSTIERE'.split(''), WORDS, 30, 1);
    expect(tie.result().placements.map((p) => p.place)).toEqual([1, 1]);
  });
  it('closes after the play time, sends the reveal once or twice and is over after durationSec', () => {
    const { host, advance, bc } = setup(['a', 'b'], [], 2, 5, 20);
    advance(10); expect(host.isOver()).toBe(false); expect((host.snapshot() as any).p).toBe(0);
    advance(9); // play time = 20 - 2 = 18
    expect((host.snapshot() as any).p).toBe(1);
    expect(bc.filter((e) => e.k === 'rev').length).toBeGreaterThanOrEqual(1);
    advance(2); expect(host.isOver()).toBe(true);
    expect(bc.filter((e) => e.k === 'rev').length).toBeLessThanOrEqual(2);
    const before = host.game.words.get('a').length; host.input('a', { w: host.game.possible[0] }); expect(host.game.words.get('a').length).toBe(before);
  });
  it('snapshot stays small', () => {
    const { host, advance } = setup(Array.from({ length: 12 }, (_, i) => `p${i}`), Array.from({ length: 11 }, (_, i) => `p${i + 1}`), 3);
    advance(30);
    expect(JSON.stringify(host.snapshot()).length).toBeLessThan(200);
  });
  it('result shape and highlights', () => {
    const { host, advance } = setup(['h', 'b1', 'b2'], ['b1', 'b2'], 3, 9, 40);
    advance(45);
    const r = host.result();
    expect(r.placements.length).toBe(3);
    expect(r.highlights.length).toBeGreaterThan(0); expect(r.highlights.length).toBeLessThanOrEqual(3);
    for (const h of r.highlights) { expect(['h', 'b1', 'b2']).toContain(h.playerId); expect(h.title.length).toBeGreaterThan(0); }
    expect(r.placements[0].place).toBe(1);
  });
  it('is deterministic with the same seed and bots', () => {
    const run = () => { const s = setup(['a', 'b1', 'b2'], ['b1', 'b2'], 2, 11, 40); s.advance(45); return s.game.scores(); };
    expect(run()).toEqual(run());
  });
});

describe('wortblitz bots', () => {
  const total = (d: 1 | 2 | 3) => { const s = setup(['b'], ['b'], d, 21, 60); s.advance(60); return s.game.words.get('b')!.length; };
  it('find words on all difficulties, more on harder levels, never invalid', () => {
    const e = total(1), m = total(2), h = total(3);
    expect(e).toBeGreaterThan(0); expect(m).toBeGreaterThan(e); expect(h).toBeGreaterThan(m);
    const s = setup(['b'], ['b'], 3, 22, 60); s.advance(60);
    for (const w of s.game.words.get('b')!) expect(WORDS.has(w)).toBe(true);
  });
  it('bots stay beatable on easy', () => { expect(total(1)).toBeLessThan(20); });
});
