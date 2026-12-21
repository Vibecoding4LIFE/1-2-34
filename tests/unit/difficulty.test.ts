import { describe, expect, it } from 'vitest';
import { DEFAULT_SETTINGS, difficultyFor } from '../../src/core/defaults';
import { cleanSettingsPatch } from '../../src/net/sanitize';
import { createRng } from '../../src/core/rng';
import { GAMES as ALL } from '../../src/core/registry';
import { LEVEL_NOTE, levelNote } from '../../src/ui/levels';
import { goalAt, rinkFor } from '../../src/games/_arena/team-match';
import { drawLimit, strainFor } from '../../src/games/ballon-pump/logic';
import { refill, REFILL } from '../../src/games/farbkampf/logic';
import { windFor, WIND_MAX } from '../../src/games/kanonen-duell/logic';
import { speedFactor, spinTime, SPIN_T } from '../../src/games/kart-sprint/logic';
import { KoenigGame } from '../../src/games/koenigsteich/logic';
import { LuegenGame, roundLen, timingFor } from '../../src/games/luegen-detektiv/logic';
import { levelPlan } from '../../src/games/memory-blitz/logic';
import { MuenzenGame } from '../../src/games/muenzen-fang/logic';
import { QuizGame, planRound } from '../../src/games/quiz-rakete/logic';
import { accuracy } from '../../src/games/schaetz-duell/logic';
import { baseSpeed } from '../../src/games/schleimspur/logic';
import { pmPlan } from '../../src/games/team-tauziehen/logic';
import { TipGame } from '../../src/games/tipp-tempo/logic';
import { makeLevels } from '../../src/games/wackel-turm/logic';
import { WortblitzGame, minLen } from '../../src/games/wortblitz/logic';
import { WORDS } from '../../src/games/wortblitz/words';

const GAMES = ALL.filter((g) => !g.meta.hidden);
const D = [1, 2, 3] as const;
const ids = ['a', 'b', 'c', 'd'];
const down = (v: number[]) => { expect(v[0]).toBeGreaterThan(v[1]); expect(v[1]).toBeGreaterThan(v[2]); };
const up = (v: number[]) => down([...v].reverse());

describe('difficulty per game: setting', () => {
  it('uses the own setting of a game, otherwise the one for all', () => {
    const s = { ...DEFAULT_SETTINGS, difficulty: 3 as const, gameDifficulty: { 'eis-hockey': 1 as const } };
    expect(difficultyFor(s, 'eis-hockey')).toBe(1);
    expect(difficultyFor(s, 'kart-sprint')).toBe(3);
    expect(difficultyFor(s, 'constructor')).toBe(3);
  });
  it('survives settings from older versions', () => {
    expect(difficultyFor({ difficulty: 1 }, 'x')).toBe(1);
    expect(difficultyFor({}, 'x')).toBe(2);
  });
  it('cleans what clients send', () => {
    const c = (g: unknown) => cleanSettingsPatch({ gameDifficulty: g } as never, DEFAULT_SETTINGS).gameDifficulty;
    expect(c({ 'eis-hockey': 3, a: 0, b: 4, c: '1', d: null, 'E<b>': 1, ['x'.repeat(41)]: 1 })).toEqual({ 'eis-hockey': 3 });
    expect(c([1, 2])).toBeUndefined(); expect(c('x')).toBeUndefined(); expect(c(null)).toBeUndefined();
    expect(c({})).toEqual({});
    expect(Object.keys(c(Object.fromEntries(Array.from({ length: 500 }, (_, i) => [`g${i}`, 1])))!).length).toBe(60);
  });
  it('explains easy and hard for every game', () => {
    for (const g of GAMES) { expect(levelNote(g.meta.id, 1), g.meta.id).not.toBe(''); expect(levelNote(g.meta.id, 3), g.meta.id).not.toBe(''); expect(levelNote(g.meta.id, 2)).toBe(''); }
    expect(Object.keys(LEVEL_NOTE).sort()).toEqual(GAMES.map((g) => g.meta.id).sort());
  });
});

describe('difficulty per game: rules (normal stays as it was)', () => {
  it('football and hockey: goal width', () => {
    for (const [k, w] of [['football', 10], ['hockey', 8.5]] as const) {
      down(D.map((d) => rinkFor(2, k, d).goalW)); expect(rinkFor(2, k, 2).goalW).toBe(w);
      for (const n of [2, 4, 12]) for (const d of D) { const r = rinkFor(n, k, d); expect(r.goalW / 2).toBeLessThan(r.H - r.chamfer); }
    }
    const y = 4.5; expect(D.map((d) => goalAt(99, y, rinkFor(2, 'football', d)))).toEqual([0, 0, -1]);
  });
  it('balloons: limit and warning', () => {
    const mean = (d: 1 | 2 | 3) => { const r = createRng(5); let s = 0; for (let i = 0; i < 2000; i++) s += drawLimit(r, d); return s / 2000; };
    const warn = (d: 1 | 2 | 3) => { const r = createRng(6); let s = 0; for (let i = 0; i < 2000; i++) s += strainFor(1, r, d); return s; };
    down(D.map(mean)); down(D.map(warn));
  });
  it('paint, wind, karts, worms', () => {
    down(D.map((d) => refill(2, d))); expect(refill(2, 2)).toBe(REFILL);
    const wind = D.map((d) => Math.max(...Array.from({ length: 300 }, (_, i) => Math.abs(windFor(i, 1, d)))));
    up(wind); expect(wind[1]).toBeLessThanOrEqual(WIND_MAX);
    up(D.map((d) => speedFactor(2, d))); up(D.map(spinTime)); expect([speedFactor(2, 2), spinTime(2)]).toEqual([1, SPIN_T]);
    up(D.map((d) => baseSpeed(2, 0, d))); expect(baseSpeed(2, 0, 2)).toBe(7);
  });
  it('pond: size of the floe and grip', () => {
    down(D.map((d) => new KoenigGame(ids, 60, 2, 1, d).R0));
    const slide = D.map((d) => { const g = new KoenigGame(ids, 60, 2, 1, d); g.w.x[0] = -8; g.w.y[0] = 0; g.w.vx[0] = 6; for (let i = 0; i < 20; i++) g.update(1 / 60); return g.w.x[0]; });
    up(slide);
  });
  it('lie detector: time and cost of a wrong vote, round length on easy as on normal', () => {
    down(D.map((d) => timingFor(90, 2, d).vote)); expect(roundLen(timingFor(90, 1, 1))).toBe(roundLen(timingFor(90, 1, 2)));
    const after = D.map((d) => {
      const g = new LuegenGame(ids, 90, 1, createRng(1), createRng(2), 3, undefined, d), v = g.voters[0];
      g.scores[v] = 80; g.update(3.1); expect(g.vote(v, { r: 0, a: g.truth ? 0 : 1 })).toBe(true); for (let i = 0; i < 200 && g.phase === 'vote'; i++) g.update(0.1);
      return g.scores[v];
    });
    expect(after).toEqual([80, 80, 30]);
  });
  it('memory, tug of war, tower, estimates', () => {
    expect(levelPlan(3, 2, 1).stepMs).toBeGreaterThan(levelPlan(3, 2, 2).stepMs);
    expect(D.map((d) => pmPlan(1, 60, d)[0].len)).toEqual([2, 3, 4]);
    const lv = D.map((d) => makeLevels(createRng(1), 2, 5, d)[0]);
    up(lv.map((l) => l.speed)); down(lv.map((l) => l.tol));
    down(D.map((d) => accuracy(150, 100, d))); expect(accuracy(100, 100, 3)).toBe(1000);
  });
  it('coins: how many and how much a hit costs', () => {
    const many = D.map((d) => { const g = new MuenzenGame(ids, 60, 2, 4, d); g.w.x.fill(500); for (let i = 0; i < 60 * 10; i++) g.update(1 / 60); return g.coinCount(); });
    expect(many[0]).toBeGreaterThan(many[2]);
  });
  it('quiz: three answers on easy, less time on hard, the right answer always there', () => {
    const q = D.map((d) => new QuizGame(ids, 60, 2, createRng(1), 1, 7, [], d));
    expect(q.map((g) => g.deck[0].a.length)).toEqual([3, 4, 4]);
    for (const g of q) for (const x of g.deck) expect(x.a[x.correct]).toBeTruthy();
    expect(planRound(60, 2, 3).windowMs).toBeLessThan(planRound(60, 2, 2).windowMs);
    expect(planRound(60, 3, 3).windowMs).toBeGreaterThan(3000);
  });
  it('tapping: icons and frost', () => {
    const life = D.map((d) => { const g = new TipGame(ids, [], 60, createRng(1), 1, d); g.start(0); g.update(20_000); const e = g.drainEvents().find((x) => x.k === 'pu') as { at: number; ex: number }; return e.ex - e.at; });
    down(life);
  });
  it('words: at least four letters on hard', () => {
    expect(D.map(minLen)).toEqual([3, 3, 4]);
    const letters = [...'HAUSTENRI'], three = [...WORDS].find((w) => w.length === 3 && [...w].every((c) => letters.includes(c)) && new Set(w).size === 3)!;
    expect(D.map((d) => new WortblitzGame(['a'], letters, WORDS, 60, 1, minLen(d)).submit('a', three))).toEqual(['ok', 'ok', 'short']);
  });
});
