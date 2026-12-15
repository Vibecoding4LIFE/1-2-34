import { describe, expect, it } from 'vitest';
import { World, Predictor, addPolyline } from '../../src/games/_arena/physics';
import { InterpBuffer, TICK_MS } from '../../src/games/_arena/interp';
import { qi, dq, qAngle, dqAngle, jsonSize } from '../../src/games/_arena/codec';
import { applyInput, newSlot, takeA, quantStick } from '../../src/games/_arena/input';
import { assignTeams, buildRink, goalAt, rankTeamPlayers, rinkFor, G_PLAYER, G_BALL } from '../../src/games/_arena/team-match';

function box(w: World, s = 10): void { addPolyline(w, [-s, -s, s, -s, s, s, -s, s], true); }

describe('arena physics', () => {
  it('is deterministic for identical inputs', () => {
    const run = () => {
      const w = new World(4); box(w);
      for (let i = 0; i < 4; i++) { w.add(i * 2 - 3, i - 1, 1, 1 + i, 0.3, 0.8); w.vx[i] = 5 - i * 3; w.vy[i] = i; }
      for (let k = 0; k < 600; k++) w.advance(1 / 30);
      return w.hash();
    };
    expect(run()).toBe(run());
  });

  it('keeps circles inside walls and apart', () => {
    const w = new World(6); box(w);
    for (let i = 0; i < 6; i++) { w.add(-5 + i * 2, (i % 2) * 3, 1, 1, 0.1, 0.9); w.vx[i] = 30; w.vy[i] = -25 + i * 8; }
    for (let k = 0; k < 900; k++) {
      w.advance(1 / 30);
      for (let i = 0; i < 6; i++) { expect(Math.abs(w.x[i])).toBeLessThanOrEqual(10.001); expect(Math.abs(w.y[i])).toBeLessThanOrEqual(10.001); }
    }
    for (let i = 0; i < 6; i++) for (let j = i + 1; j < 6; j++) expect(Math.hypot(w.x[i] - w.x[j], w.y[i] - w.y[j])).toBeGreaterThan(1.9);
  });

  it('conserves momentum in an elastic head-on hit and respects mass', () => {
    const w = new World(2);
    w.add(-3, 0, 1, 1, 0, 1); w.add(3, 0, 1, 3, 0, 1);
    w.vx[0] = 10;
    for (let k = 0; k < 120; k++) w.advance(1 / 60);
    expect(w.vx[0] * 1 + w.vx[1] * 3).toBeCloseTo(10, 6);
    expect(w.vx[0]).toBeLessThan(0);          // light body bounces back
    expect(w.vx[1]).toBeGreaterThan(0);
  });

  it('bounces off walls with restitution and applies damping', () => {
    const w = new World(1); w.addSeg(5, -10, 5, 10, -1, 0.5);
    w.add(0, 0, 1, 1, 0, 1); w.vx[0] = 10;
    for (let k = 0; k < 120; k++) w.advance(1 / 60);
    expect(w.vx[0]).toBeCloseTo(-5, 3);
    const d = new World(1); d.add(0, 0, 1, 1, 1, 1); d.vx[0] = 10;
    for (let k = 0; k < 60; k++) d.advance(1 / 60);
    expect(d.vx[0]).toBeLessThan(5.5); expect(d.vx[0]).toBeGreaterThan(3);
  });

  it('collision groups: mouth segment blocks players but not the puck', () => {
    const w = new World(2);
    w.addSeg(0, -5, 0, 5, G_PLAYER, 0.5);
    w.add(-3, 0, 1, 1, 0, 0.5, G_PLAYER); w.add(-3, 2, 0.5, 1, 0, 0.5, G_BALL, G_BALL);
    w.vx[0] = 8; w.vx[1] = 8;
    for (let k = 0; k < 120; k++) w.advance(1 / 60);
    expect(w.x[0]).toBeLessThan(0);
    expect(w.x[1]).toBeGreaterThan(5);
  });

  it('predictor follows the target', () => {
    const w = new World(1);
    const p = new Predictor(w.segs, 1, 1, 0.5, 0.8, 1, 1);
    p.setTarget(0, 0, 0, 0);
    p.setTarget(2, 1, 0, 0);
    for (let k = 0; k < 120; k++) p.step(1 / 60, () => {});
    expect(p.x).toBeCloseTo(2, 1); expect(p.y).toBeCloseTo(1, 1);
  });
});

describe('interpolation buffer', () => {
  const ent = (x: number, vx: number, a = 0) => [x, 0, vx, 0, a];
  it('interpolates between snapshots behind real time and extrapolates when starved', () => {
    const b = new InterpBuffer(1, 5);
    b.angle = [4];
    for (let k = 0; k < 4; k++) b.push(k * 3, ent(k * 10, 10 / (3 * TICK_MS / 1000)), 1000 + k * 100);
    b.sample(1000 + 3 * 100 + 50 - b.delay + 100 * 0);
    expect(b.out[0]).toBeGreaterThan(0);
    // a late sample runs ahead of the last snapshot but is capped
    b.sample(1000 + 300 + 5000);
    expect(b.out[0]).toBeLessThanOrEqual(30 + (b.maxExtrap / 1000) * 100 + 1e-6);
    expect(b.out[0]).toBeGreaterThan(30);
  });
  it('ignores older and duplicate snapshots and wraps angles via the short way', () => {
    const b = new InterpBuffer(1, 5); b.angle = [4];
    b.push(3, ent(0, 0, 6.2), 0); b.push(6, ent(0, 0, 0.2), 100); b.push(5, ent(99, 0, 3), 120); b.push(6, ent(99, 0, 3), 130);
    expect(b.latest[0]).toBe(0);
    b.sample(150 + b.delay + (b as unknown as { offset: number }).offset);
    const a = b.out[4];
    expect(a > 6.2 || a < 0.3).toBe(true);
  });
});

describe('codec / input / teams', () => {
  it('quantises round trips', () => {
    expect(dq(qi(3.14159, 16), 16)).toBeCloseTo(3.14, 1);
    expect(dqAngle(qAngle(-1))).toBeCloseTo(5.2832, 1);
    expect(jsonSize([1, 2])).toBe(5);
  });
  it('validates input and treats counters idempotently', () => {
    const s = newSlot();
    for (const junk of [null, 1, 'x', [], { x: 'a', y: 2 }, { x: NaN, y: 0 }, { x: 1.5, y: 0 }, { a: -1 }, { a: 1.5 }]) expect(applyInput(s, junk)).toBe(false);
    expect(applyInput(s, { x: 99, y: 99 })).toBe(true);
    expect(Math.hypot(s.sx, s.sy)).toBeLessThanOrEqual(1.0001);
    expect(applyInput(s, { x: 0, y: 0, a: 1000 })).toBe(true);
    expect(s.pa).toBe(4);                      // capped jump
    expect(takeA(s)).toBe(true); expect(takeA(s)).toBe(false);
    expect(applyInput(s, { a: 1000 })).toBe(false);   // replay
    expect(quantStick(2, -2)).toEqual([16, -16]);
  });
  it('splits teams by team field or by seat', () => {
    expect(assignTeams([{ team: 0 }, { team: 1 }, { team: 1 }], true)).toEqual([0, 1, 1]);
    expect(assignTeams([{ team: 0 }, { team: 0 }, { team: 0 }, { team: 0 }], true)).toEqual([0, 1, 0, 1]);
    expect(assignTeams([{ team: 1 }, { team: 1 }, { team: 0 }], false)).toEqual([0, 1, 0]);
  });
  it('builds a rink with goals and ranks winners first with shared places', () => {
    const s = rinkFor(12, 'hockey'); const w = new World(2); buildRink(w, s);
    expect(w.segs.length).toBeGreaterThan(15);
    expect(goalAt(s.L + 1, 0, s)).toBe(0); expect(goalAt(-s.L - 1, 1, s)).toBe(1); expect(goalAt(s.L + 1, s.H - 1, s)).toBe(-1);
    const r = rankTeamPlayers(['a', 'b', 'c', 'd'], [0, 0, 1, 1], [1, 1, 3, 0], [2, 3]);
    expect(r.winner).toBe(1);
    expect(r.placements.map((p) => p.playerId)).toEqual(['c', 'd', 'a', 'b']);
    expect(r.placements.map((p) => p.place)).toEqual([1, 2, 3, 3]);
    expect(rankTeamPlayers(['a', 'b'], [0, 1], [1, 1], [1, 1]).placements.map((p) => p.place)).toEqual([1, 1]);
  });
});

import { TeamMatch as TM } from '../../src/games/_arena/team-match';
describe('TeamMatch.extraTimeSec', () => {
  it('counts goal pauses and reserves golden-goal overtime when level', () => {
    const m = new TM(['a', 'b'], [0, 1], 10, 7);
    expect(m.extraTimeSec()).toBeCloseTo(0.5);
    m.goal(0, 0);
    for (let i = 0; i < 300; i++) m.tick(1 / 30);       // pause runs out, play resumes
    expect(m.extraTimeSec()).toBeGreaterThan(2);
    m.goal(1, 1);                                        // level again
    for (let i = 0; i < 600; i++) m.tick(1 / 30);
    expect(m.isOvertime() || m.over).toBe(true);
    expect(m.extraTimeSec()).toBeGreaterThan(10);
  });
});
