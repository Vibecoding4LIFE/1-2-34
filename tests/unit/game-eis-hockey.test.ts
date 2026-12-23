import { describe, expect, it } from 'vitest';
import hockey, { HockeyHost } from '../../src/games/eis-hockey';
import { HockeyGame, assignTeams, STRIDE, R_PLAYER, SHOT_V } from '../../src/games/eis-hockey/logic';
import { PAUSE, PLAY } from '../../src/games/_arena/team-match';
import { createRng } from '../../src/core/rng';
import type { HostCtx } from '../../src/core/game-api';
import type { Player } from '../../src/core/types';

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
const mkPlayers = (n: number, team = false): Player[] => ids(n).map((id, i) => ({ id, name: id, emoji: '🙂', color: '#00ff00', joinedAt: i, connected: true, ready: true, isBot: i > 0, muted: false, spectator: false, team: team ? ((i < 3 ? 0 : 1) as 0 | 1) : 0 }));
const mkCtx = (n: number, dur = 30, teamMode = false): HostCtx => ({ players: mkPlayers(n, teamMode), settings: { teamMode } as never, seed: 4, rng: createRng(4), durationSec: dur, difficulty: 2, speed: 2, now: () => 0, snapshotHz: 10, broadcast: () => {}, sendTo: () => {} });
const STEP = 1 / 30;
const mk = (n: number, dur = 40, seed = 3) => new HockeyGame(ids(n), assignTeams(mkPlayers(n), false), dur, 2, seed);
function play(g: HockeyGame, diff: (id: string) => 1 | 2 | 3, maxTicks = 3000) {
  let t = 0;
  while (!g.over && t++ < maxTicks) { for (const id of g.ids) { const i = g.bot(id, diff(id)); if (i) g.input(id, i); } g.update(STEP); }
  return g;
}

describe('eis-hockey rules', () => {
  it('meta is team format', () => { expect(hockey.meta.formats).toEqual(['team']); expect(hockey.meta.netMode).toBe('shared'); });

  it('teams: lobby team field in teamMode, alternating by seat otherwise', () => {
    expect(assignTeams(mkPlayers(6, true), true)).toEqual([0, 0, 0, 1, 1, 1]);
    expect(assignTeams(mkPlayers(6, true), false)).toEqual([0, 1, 0, 1, 0, 1]);
  });

  it('is deterministic', () => {
    const a = play(mk(6, 20, 5), () => 2), b = play(mk(6, 20, 5), () => 2);
    expect(JSON.stringify(a.snapshot())).toBe(JSON.stringify(b.snapshot()));
    expect(JSON.stringify(a.result())).toBe(JSON.stringify(b.result()));
  });

  it('shot needs the puck within reach and has a cooldown', () => {
    const g = mk(2);
    g.w.x[0] = -10; g.w.y[0] = 0; g.w.x[g.puck] = 30; g.w.y[g.puck] = 5;
    g.input('p0', { x: 16, y: 0, a: 1 }); g.update(STEP);
    expect(g.cd[0]).toBe(0);                          // too far: nothing happened
    g.w.x[g.puck] = g.w.x[0] + R_PLAYER + 1.2; g.w.y[g.puck] = g.w.y[0]; g.w.vx[g.puck] = 0; g.w.vy[g.puck] = 0;
    g.input('p0', { x: 16, y: 0, a: 2 }); g.update(STEP);
    expect(g.w.vx[g.puck]).toBeGreaterThan(SHOT_V * 0.8);
    expect(g.cd[0]).toBeGreaterThan(0.3);
    expect(g.fastestBy).toBe(0);
  });

  it('right stick: the shot goes where it aims, not where the player runs', () => {
    const g = mk(2); g.w.x[0] = 0; g.w.y[0] = 0; g.w.x[g.puck] = R_PLAYER + 1.2; g.w.y[g.puck] = 0; g.w.vx[g.puck] = 0; g.w.vy[g.puck] = 0;
    g.input('p0', { x: 16, y: 0, u: 0, v: -16, a: 1 }); g.update(STEP);
    expect(g.w.vy[g.puck]).toBeLessThan(-SHOT_V * 0.8); expect(Math.abs(g.w.vx[g.puck])).toBeLessThan(SHOT_V * 0.2);
  });

  it('right stick: a shot that comes a moment too early waits for the puck', () => {
    const g = mk(2); g.w.x[0] = 0; g.w.y[0] = 0; g.w.x[1] = -15; g.w.y[1] = 8; g.w.x[g.puck] = 12; g.w.y[g.puck] = 0; g.w.vx[g.puck] = -40; g.w.vy[g.puck] = 0;
    g.input('p0', { x: 0, y: 0, u: 16, v: 0, a: 1 }); g.update(STEP); expect(g.cd[0]).toBe(0);
    let hit = false; for (let k = 0; k < 10 && !hit; k++) { g.update(STEP); hit = g.cd[0] > 0; } expect(hit).toBe(true); expect(g.w.vx[g.puck]).toBeGreaterThan(SHOT_V * 0.5);
  });

  it('goal scores for the right team, pauses, resets and credits the last toucher', () => {
    const g = mk(4);
    g.lastTouch = 0;                                  // team 0 player
    g.w.x[g.puck] = g.rink.L + 1; g.w.y[g.puck] = 0; g.w.vx[g.puck] = 5;
    g.update(STEP);
    expect(g.match.score).toEqual([1, 0]); expect(g.match.goals[0]).toBe(1); expect(g.match.phase).toBe(PAUSE);
    g.input('p0', { x: 16, y: 0 });
    for (let k = 0; k < 90; k++) g.update(STEP);
    expect(g.match.phase).toBe(PLAY);
    expect(g.w.x[g.puck]).toBe(0);
    // own goal: nobody credited
    g.lastTouch = 0; g.w.x[g.puck] = -g.rink.L - 1; g.w.y[g.puck] = 0;
    g.update(STEP);
    expect(g.match.score).toEqual([1, 1]); expect(g.match.goals[0]).toBe(1); expect(g.match.lastScorer).toBe(-1);
  });

  it('puck outside the mouth is not a goal; players cannot enter the goal', () => {
    const g = mk(2);
    g.w.x[g.puck] = g.rink.L + 1; g.w.y[g.puck] = g.rink.goalW; g.update(STEP);
    expect(g.match.score).toEqual([0, 0]);
    g.w.x[0] = -g.rink.L + 3; g.w.y[0] = 0;
    for (let k = 0; k < 90; k++) { g.input('p0', { x: -16, y: 0 }); g.update(STEP); }
    expect(g.w.x[0]).toBeGreaterThan(-g.rink.L);
  });

  it('winning team ranks first, ties share, draw goes to overtime then ends level', () => {
    const g = mk(4, 5);
    g.match.goal(1, 1); for (let k = 0; k < 80; k++) g.update(STEP); g.match.goal(1, 3);
    for (let k = 0; k < 80; k++) g.update(STEP);
    g.match.goal(0, 0); for (let k = 0; k < 80; k++) g.update(STEP);
    const r = g.match.result();
    expect(r.winner).toBe(1);
    expect(r.placements.slice(0, 2).map((p) => p.playerId).sort()).toEqual(['p1', 'p3']);
    const d = mk(2, 3);
    for (let k = 0; k < 600 && !d.over; k++) d.update(STEP);
    expect(d.over).toBe(true);
    expect(d.match.isOvertime()).toBe(true);
    expect(d.result().placements.map((p) => p.place)).toEqual([1, 1]);
  });

  it('first to 7 ends the game after the celebration', () => {
    const g = mk(2, 60);
    for (let i = 0; i < 7; i++) { g.match.goal(0, 0); for (let k = 0; k < 80 && !g.over; k++) g.update(STEP); }
    expect(g.over).toBe(true);
    expect(g.result().placements[0].playerId).toBe('p0');
  });

  it('bots on three difficulties finish; 12 players; sharp team beats clumsy team', () => {
    for (const d of [1, 2, 3] as const) {
      const g = play(mk(12, 30, d), () => d);
      expect(g.result().placements).toHaveLength(12);
      expect(g.result().highlights.length).toBeLessThanOrEqual(3);
    }
    let sharp = 0, clumsy = 0, scored = 0;
    for (let s = 1; s <= 4; s++) {
      const g = play(mk(4, 40, s), (id) => (Number(id.slice(1)) % 2 === 0 ? 3 : 1));
      sharp += g.match.score[0]; clumsy += g.match.score[1]; scored += g.match.score[0] + g.match.score[1];
    }
    expect(scored).toBeGreaterThan(0);
    expect(sharp).toBeGreaterThan(clumsy);
  });

  it('snapshot < 1 KB for 12 players and carries the header', () => {
    const g = mk(12, 30);
    let max = 0;
    for (let k = 0; k < 900; k++) { for (const id of g.ids) { const i = g.bot(id, 2); if (i) g.input(id, i); } g.update(STEP); if (k % 10 === 0) max = Math.max(max, JSON.stringify(g.snapshot()).length); }
    console.log('eis-hockey snapshot bytes (12 players):', max);
    expect(max).toBeLessThan(1000);
    expect(g.snapshot().e.length).toBe(13 * STRIDE);
    expect(g.snapshot().h).toHaveLength(6);
  });
});

describe('eis-hockey host adapter', () => {
  it('ignores junk, uses the team field in teamMode and ends', () => {
    const h = new HockeyHost(); h.init(mkCtx(6, 3, true)); h.start();
    expect(h.game.team).toEqual([0, 0, 0, 1, 1, 1]);
    for (const j of [null, 1, 'x', { x: 'a' }, { x: NaN, y: 0 }, { a: -5 }, {}]) h.input('p0', j);
    h.input('nobody', { x: 1, y: 1 });
    for (let k = 0; k < 600 && !h.isOver(); k++) { for (const p of ['p1', 'p2', 'p3', 'p4', 'p5']) { const i = h.botInput(p, 3); if (i) h.input(p, i); } h.update(STEP); }
    expect(h.isOver()).toBe(true);
    expect(h.result().placements).toHaveLength(6);
  });
});
