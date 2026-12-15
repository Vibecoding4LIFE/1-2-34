import { describe, expect, it } from 'vitest';
import fussball, { FussballHost } from '../../src/games/auto-fussball';
import { FussballGame, assignTeams, steer, STRIDE, BOOST_CD, MAX_V, BOOST_V } from '../../src/games/auto-fussball/logic';
import { PAUSE, PLAY } from '../../src/games/_arena/team-match';
import { createRng } from '../../src/core/rng';
import type { HostCtx } from '../../src/core/game-api';
import type { Player } from '../../src/core/types';

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
const mkPlayers = (n: number, team = false): Player[] => ids(n).map((id, i) => ({ id, name: id, emoji: '🙂', color: '#00ff00', joinedAt: i, connected: true, ready: true, isBot: i > 0, muted: false, spectator: false, team: team ? ((i < 3 ? 0 : 1) as 0 | 1) : 0 }));
const mkCtx = (n: number, dur = 30, teamMode = false): HostCtx => ({ players: mkPlayers(n, teamMode), settings: { teamMode } as never, seed: 4, rng: createRng(4), durationSec: dur, difficulty: 2, speed: 2, now: () => 0, snapshotHz: 10, broadcast: () => {}, sendTo: () => {} });
const STEP = 1 / 30;
const mk = (n: number, dur = 40, seed = 3) => new FussballGame(ids(n), assignTeams(mkPlayers(n), false), dur, 2, seed);
function play(g: FussballGame, diff: (id: string) => 1 | 2 | 3, maxTicks = 3000) {
  let t = 0;
  while (!g.over && t++ < maxTicks) { for (const id of g.ids) { const i = g.bot(id, diff(id)); if (i) g.input(id, i); } g.update(STEP); }
  return g;
}

describe('auto-fussball rules', () => {
  it('meta is a team game', () => { expect(fussball.meta.formats).toEqual(['team']); expect(fussball.meta.netMode).toBe('shared'); });

  it('steering turns towards the stick direction, bounded by the turn rate; idle stick keeps the heading', () => {
    expect(steer(0, 0, 0, STEP)).toBe(0);
    const h = steer(0, 0, 1, STEP);
    expect(h).toBeGreaterThan(0); expect(h).toBeLessThan(0.3);
    let a = 0; for (let k = 0; k < 30; k++) a = steer(a, 0, 1, STEP);
    expect(a).toBeCloseTo(Math.PI / 2, 3);
    let b = 3; for (let k = 0; k < 30; k++) b = steer(b, -1, -0.01, STEP);       // wraps the short way
    expect(Math.abs(Math.abs(b) - Math.PI)).toBeLessThan(0.05);
  });

  it('car accelerates by itself while the stick is held, brakes when released, and boost is faster', () => {
    const g = mk(2); g.w.x[0] = -10; g.w.y[0] = 0; g.w.x[g.ball] = 20; g.w.y[g.ball] = 10; g.w.x[1] = 25; g.w.y[1] = -12;
    for (let k = 0; k < 60; k++) { g.input('p0', { x: 16, y: 0 }); g.update(STEP); }
    const v = Math.hypot(g.w.vx[0], g.w.vy[0]);
    expect(v).toBeGreaterThan(MAX_V * 0.7); expect(v).toBeLessThanOrEqual(MAX_V + 0.5);
    for (let k = 0; k < 60; k++) { g.input('p0', { x: 0, y: 0 }); g.update(STEP); }
    expect(Math.hypot(g.w.vx[0], g.w.vy[0])).toBeLessThan(v * 0.5);
    g.w.x[0] = -g.rink.L * 0.6; g.w.y[0] = 0; g.w.vx[0] = 0; g.w.vy[0] = 0;
    g.input('p0', { x: 16, y: 0, a: 1 });
    let max = 0;
    for (let k = 0; k < 25; k++) { g.update(STEP); max = Math.max(max, Math.hypot(g.w.vx[0], g.w.vy[0])); }
    expect(max).toBeGreaterThan(MAX_V + 1); expect(max).toBeLessThanOrEqual(BOOST_V + 0.5);
    expect(g.cd[0]).toBeGreaterThan(BOOST_CD - 1.2);
  });

  it('boost has a cooldown', () => {
    const g = mk(2);
    g.input('p0', { x: 16, y: 0, a: 1 }); g.update(STEP);
    const b = g.boost[0]; expect(b).toBeGreaterThan(0.8);
    for (let k = 0; k < 40; k++) g.update(STEP);
    g.input('p0', { x: 16, y: 0, a: 2 }); g.update(STEP);
    expect(g.boost[0]).toBe(0);
  });

  it('ball goals: correct team, celebration pause, kickoff reset, own goal credits nobody', () => {
    const g = mk(4);
    g.lastTouch = 1;                                   // team 1 player
    g.w.x[g.ball] = -g.rink.L - 1; g.w.y[g.ball] = 0;
    g.update(STEP);
    expect(g.match.score).toEqual([0, 1]); expect(g.match.goals[1]).toBe(1); expect(g.match.phase).toBe(PAUSE);
    for (let k = 0; k < 90; k++) g.update(STEP);
    expect(g.match.phase).toBe(PLAY); expect(g.w.x[g.ball]).toBe(0); expect(g.w.vx[g.ball]).toBe(0);
    g.lastTouch = 0; g.w.x[g.ball] = -g.rink.L - 1; g.w.y[g.ball] = 0; g.update(STEP);
    expect(g.match.score).toEqual([0, 2]); expect(g.match.lastScorer).toBe(-1);
  });

  it('a car pushes the ball and is blocked by the goal mouth', () => {
    const g = mk(2);
    g.w.x[0] = -5; g.w.y[0] = 0; g.w.x[g.ball] = 0; g.w.y[g.ball] = 0;
    for (let k = 0; k < 45; k++) { g.input('p0', { x: 16, y: 0 }); g.update(STEP); }
    expect(g.w.x[g.ball]).toBeGreaterThan(3); expect(g.lastTouch).toBe(0);
    g.w.x[1] = g.rink.L - 4; g.w.y[1] = 0; g.w.x[g.ball] = 0;
    for (let k = 0; k < 60; k++) { g.input('p1', { x: 16, y: 0 }); g.update(STEP); if (g.match.phase === PAUSE) break; }
    expect(g.w.x[1]).toBeLessThanOrEqual(g.rink.L + 0.01);
  });

  it('winner team ranks first, ties share a place, draws end level after overtime', () => {
    const g = mk(4, 60);
    for (let i = 0; i < 5; i++) { g.match.goal(1, 1); for (let k = 0; k < 80 && !g.over; k++) g.update(STEP); }
    expect(g.over).toBe(true);
    const r = g.result();
    expect(r.placements[0].playerId).toBe('p1'); expect(r.placements[0].place).toBe(1);
    expect(r.placements.find((p) => p.playerId === 'p3')!.place).toBe(2);
    expect(r.placements.filter((p) => p.place === 3)).toHaveLength(2);
    const d = mk(2, 3);
    for (let k = 0; k < 600 && !d.over; k++) d.update(STEP);
    expect(d.over).toBe(true);
    expect(d.result().placements.map((p) => p.place)).toEqual([1, 1]);
  });

  it('is deterministic; bots finish on all difficulties with 12 players and score', () => {
    const a = play(mk(6, 20, 5), () => 2), b = play(mk(6, 20, 5), () => 2);
    expect(JSON.stringify(a.snapshot())).toBe(JSON.stringify(b.snapshot()));
    let goals = 0;
    for (const d of [1, 2, 3] as const) {
      const g = play(mk(12, 40, d), () => d);
      expect(g.result().placements).toHaveLength(12); expect(g.result().highlights.length).toBeLessThanOrEqual(3);
      goals += g.match.score[0] + g.match.score[1];
    }
    expect(goals).toBeGreaterThan(0);
  });

  it('sharp bot team beats clumsy bot team over several games', () => {
    let sharp = 0, clumsy = 0;
    for (let s = 1; s <= 5; s++) { const g = play(mk(4, 45, s), (id) => (Number(id.slice(1)) % 2 === 0 ? 3 : 1)); sharp += g.match.score[0]; clumsy += g.match.score[1]; }
    expect(sharp + clumsy).toBeGreaterThan(0);
    expect(sharp).toBeGreaterThanOrEqual(clumsy);
  });

  it('snapshot < 1 KB for 12 players', () => {
    const g = mk(12, 30); let max = 0;
    for (let k = 0; k < 900; k++) { for (const id of g.ids) { const i = g.bot(id, 2); if (i) g.input(id, i); } g.update(STEP); if (k % 10 === 0) max = Math.max(max, JSON.stringify(g.snapshot()).length); }
    console.log('auto-fussball snapshot bytes (12 players):', max);
    expect(max).toBeLessThan(1000);
    expect(g.snapshot().e.length).toBe(13 * STRIDE);
  });
});

describe('auto-fussball host adapter', () => {
  it('junk input is ignored; teamMode uses the lobby teams; game ends', () => {
    const h = new FussballHost(); h.init(mkCtx(6, 3, true)); h.start();
    expect(h.game.team).toEqual([0, 0, 0, 1, 1, 1]);
    for (const j of [null, 7, 'x', { x: 'a', y: 1 }, { x: Infinity, y: 0 }, { a: 'z' }, []]) h.input('p0', j);
    for (let k = 0; k < 600 && !h.isOver(); k++) { for (const p of ['p1', 'p2', 'p3', 'p4', 'p5']) { const i = h.botInput(p, 3); if (i) h.input(p, i); } h.update(STEP); }
    expect(h.isOver()).toBe(true);
    expect(h.result().placements).toHaveLength(6);
  });
});
