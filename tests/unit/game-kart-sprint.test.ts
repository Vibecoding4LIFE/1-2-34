import { describe, expect, it } from 'vitest';
import type { HostCtx } from '../../src/core/game-api';
import { createRng, forkRng } from '../../src/core/rng';
import type { Player } from '../../src/core/types';
import mod from '../../src/games/kart-sprint';
import { GRASS, TRACKS, buildTrack, locate, pointAt } from '../../src/games/kart-sprint/tracks';
import { KartRace, MAX_SPEED, driftLevel, makeBoxes, newBody, parseInput, stepBody } from '../../src/games/kart-sprint/logic';

const player = (id: string, isBot = false): Player => ({ id, name: id, emoji: '😎', color: '#fff', joinedAt: 0, connected: true, ready: true, isBot, muted: false, spectator: false });

function setup(ids: string[], bots: string[] = [], difficulty: 1 | 2 | 3 = 2, seed = 5, durationSec = 80) {
  const ctx = { players: ids.map((i) => player(i, bots.includes(i))), settings: {} as any, seed, rng: createRng(seed), durationSec, difficulty, speed: 2 as const, now: () => 0, snapshotHz: 10, broadcast: () => {}, sendTo: () => {} } as HostCtx;
  const host = mod.createHost() as any; host.init(ctx); host.start();
  const step = (n = 1) => { for (let i = 0; i < n; i++) { for (const b of bots) { const inp = host.botInput(b, difficulty); if (inp != null) host.input(b, inp); } host.update(1 / 30); } };
  return { host, race: host.race as KartRace, step };
}
const race = (n: number, track = 0, laps = 3, cd = 0) => { const ids = Array.from({ length: n }, (_, i) => `p${i}`); return new KartRace(ids, ids.map(() => false), track, laps, 80, createRng(3), forkRng(3, 'items'), forkRng(3, 'bots'), cd); };

describe('kart-sprint tracks', () => {
  it.each([0, 1, 2])('track %i is closed, sane length, without overlapping sections', (ti) => {
    const t = buildTrack(ti);
    expect(t.len).toBeGreaterThan(4500); expect(t.len).toBeLessThan(8000);
    for (let i = 0; i < t.n; i += 3) for (let j = i + 1; j < t.n; j += 3) {
      const arc = Math.min(j - i, t.n - (j - i)) * (t.len / t.n);
      if (arc > 700) expect(Math.hypot(t.x[i] - t.x[j], t.y[i] - t.y[j])).toBeGreaterThan(2 * t.hw + 40);
    }
    // arc length is monotonic and locate() recovers a centreline position
    const p = pointAt(t, t.len * 0.37, 20), l = locate(t, p.x, p.y, Math.floor(t.n * 0.37), { i: 0, t: 0, s: 0, lat: 0, dist: 0 });
    expect(Math.abs(l.s - t.len * 0.37)).toBeLessThan(40); expect(Math.abs(l.lat - 20)).toBeLessThan(3);
  });
  it('there are 3 tracks and box layouts are seeded', () => {
    expect(TRACKS.length).toBe(3);
    const t = buildTrack(0);
    expect(makeBoxes(t, createRng(4))).toEqual(makeBoxes(t, createRng(4)));
    expect(makeBoxes(t, createRng(4))).not.toEqual(makeBoxes(t, createRng(5)));
    expect(makeBoxes(t, createRng(4)).length).toBeGreaterThanOrEqual(8);
  });
});

describe('kart-sprint physics', () => {
  it('accelerates automatically, stays on the track, steering turns, grass slows down', () => {
    const t = buildTrack(0), p = pointAt(t, 100, 0), b = newBody(p.x, p.y, p.a, 3);
    for (let i = 0; i < 45; i++) stepBody(b, t, 0, false, 1 / 30);
    expect(Math.hypot(b.vx, b.vy)).toBeGreaterThan(MAX_SPEED * 0.85);
    const a0 = b.a; for (let i = 0; i < 15; i++) stepBody(b, t, 1, false, 1 / 30); expect(b.a).toBeGreaterThan(a0 + 0.5);
    // drive straight off the road for a long time: the barrier keeps the kart inside
    const o = newBody(p.x, p.y, p.a + 1.2, 3);
    for (let i = 0; i < 400; i++) stepBody(o, t, 0, false, 1 / 30);
    expect(Math.abs(o.lat)).toBeLessThanOrEqual(t.hw + GRASS + 1);
  });
  it('drift needs the button and a turn; releasing after enough charge gives a boost', () => {
    const t = buildTrack(0), p = pointAt(t, 100, 0), b = newBody(p.x, p.y, p.a, 3);
    for (let i = 0; i < 60; i++) stepBody(b, t, 0, false, 1 / 30);
    let boosts = 0; const ev = { driftBoost: () => boosts++ };
    stepBody(b, t, 0, true, 1 / 30, ev); expect(b.driftOn).toBe(false);          // no steering: no drift
    stepBody(b, t, 1, true, 1 / 30, ev); expect(b.driftOn).toBe(true);
    for (let i = 0; i < 40; i++) { b.lat = 0; stepBody(b, t, -1, true, 1 / 30, ev); }
    expect(driftLevel(b.driftT)).toBeGreaterThanOrEqual(1);
    stepBody(b, t, -1, false, 1 / 30, ev);
    expect(boosts).toBe(1); expect(b.boostT).toBeGreaterThan(0.4); expect(b.driftOn).toBe(false);
    const quick = newBody(p.x, p.y, p.a, 3); for (let i = 0; i < 60; i++) stepBody(quick, t, 0, false, 1 / 30);
    stepBody(quick, t, 1, true, 1 / 30); stepBody(quick, t, 1, false, 1 / 30, ev); expect(boosts).toBe(1);   // tap-drift: no boost
  });
  it('is deterministic', () => {
    const run = () => { const r = race(4, 1, 3, 0); for (let i = 0; i < 300; i++) { r.setInput(0, { s: i % 40 < 20 ? 2 : -2, d: i % 70 < 30 ? 1 : 0, u: i > 100 ? 1 : 0 }); r.update(1 / 30); } return JSON.stringify(r.snapshot()); };
    expect(run()).toBe(run());
  });
});

describe('kart-sprint host', () => {
  it('karts stand still for a blink and drive right after "LOS!"', () => {
    const s = setup(['a', 'b']); const x0 = s.race.karts[0].x;
    s.step(3); expect(s.race.karts[0].x).toBe(x0);
    s.step(30); expect(s.race.karts[0].x).not.toBe(x0);
  });
  it('validates input and counts item-use presses once', () => {
    expect(parseInput({ s: 9, d: 1, u: 2 })).toEqual({ s: 4, d: 1, u: 2 });
    expect(parseInput({ s: -9, d: 0, u: -3 })).toEqual({ s: -4, d: 0, u: 0 });
    for (const bad of [null, 'x', {}, { s: NaN, u: 1 }, { s: 1, u: Infinity }, { d: 1 }]) expect(parseInput(bad)).toBeNull();
    const s = setup(['a', 'b']); s.step(100);
    s.race.karts[0].item = 1;
    s.host.input('a', { s: 0, d: 0, u: 1 }); s.host.input('a', { s: 0, d: 0, u: 1 }); s.host.input('a', { s: 0, d: 0, u: 1 });
    s.step(1);
    expect(s.race.karts[0].boostT).toBeGreaterThan(1.5); expect(s.race.karts[0].item).toBe(0);
    s.host.input('a', { s: 0, d: 0, u: 50 });               // a jump of the counter is still one press
    expect(s.race.karts[0].useQ).toBeLessThanOrEqual(1);
    s.host.input('nobody', { s: 1, d: 1, u: 1 });           // unknown player ignored
  });
  it('item boxes: pickup gives an item once, box respawns; Banane spins others, Schild protects', () => {
    const r = race(3, 0, 3, 0);
    const box = r.boxes[0];
    r.karts[0].x = box.x; r.karts[0].y = box.y; r.update(1 / 30);
    expect(r.karts[0].item).toBeGreaterThan(0); const first = r.karts[0].item;
    expect(r.snapshot().o & 1).toBe(0);                      // box is gone
    r.karts[0].x = box.x; r.karts[0].y = box.y; r.update(1 / 30); expect(r.karts[0].item).toBe(first);
    // banana
    const v = r.karts[1], a = r.karts[0];
    const pa = pointAt(r.tr, 900, 0), pv = pointAt(r.tr, 2500, 0);
    a.item = 2; a.useQ = 1; a.x = pa.x; a.y = pa.y; a.a = pa.a; a.seg = Math.floor(900 / (r.tr.len / r.tr.n)); a.prevS = 900; a.vx = a.vy = 0;
    v.x = pv.x; v.y = pv.y; v.seg = Math.floor(2500 / (r.tr.len / r.tr.n)); v.prevS = 2500; v.vx = v.vy = 0;
    r.update(1 / 30);
    expect(r.bananas.length).toBe(1);
    const bn = r.bananas[0]; v.x = bn.x; v.y = bn.y; v.seg = a.seg; v.prevS = 900; r.update(1 / 30);
    expect(v.spin).toBeGreaterThan(0.5); expect(r.bananas.length).toBe(0); expect(a.bananaHits).toBe(1);
    // shield absorbs
    const w = r.karts[2], pw = pointAt(r.tr, 4000, 0); w.shield = 3; r.bananas.push({ x: pw.x, y: pw.y, arm: 0, owner: 0 }); w.x = pw.x; w.y = pw.y; w.seg = Math.floor(4000 / (r.tr.len / r.tr.n)); w.prevS = 4000; w.vx = w.vy = 0; r.update(1 / 30);
    expect(w.spin).toBe(0); expect(w.shield).toBe(0);
  });
  it('catch-up: the last kart gets Turbo more often than the leader', () => {
    const count = (rank: 'first' | 'last') => {
      let turbo = 0;
      for (let seed = 1; seed <= 150; seed++) {
        const r = new KartRace(['a', 'b', 'c', 'd'], [false, false, false, false], 0, 3, 80, createRng(1), forkRng(seed, 'items'), forkRng(1, 'bots'), 0);
        r.karts.forEach((k, i) => { k.d = rank === 'first' ? (i === 0 ? 900 : 100) : (i === 0 ? 100 : 900); });
        r.ranks();
        const b = r.boxes[0]; r.karts[0].x = b.x; r.karts[0].y = b.y; r.update(1 / 30);
        if (r.karts[0].item === 1) turbo++;
      }
      return turbo;
    };
    expect(count('last')).toBeGreaterThan(count('first') + 15);
  });
  it('finish order then progress decides; scores/ties shaped correctly', () => {
    const r = race(4, 0, 2, 0); const len = r.tr.len;
    r.karts[2].d = len * 2 + 10; r.karts[0].d = len * 1.5; r.karts[1].d = len * 0.5; r.karts[3].d = len * 0.5;
    r.update(1 / 30);
    expect(r.karts[2].finished).toBeGreaterThan(0);
    const res = r.result();
    expect(res.placements[0].playerId).toBe('p2');
    expect(res.placements[1].playerId).toBe('p0');
    expect(res.placements.map((p) => p.place).slice(2)).toEqual([3, 3]);   // equal progress shares the place
    expect(res.highlights.length).toBeGreaterThanOrEqual(1); expect(res.highlights.length).toBeLessThanOrEqual(3);
    for (const h of res.highlights) expect(['p0', 'p1', 'p2', 'p3']).toContain(h.playerId);
    // an earlier finish beats a later one
    const q = race(2, 0, 1, 0); q.karts[0].d = q.tr.len + 1; q.update(1 / 30); q.rt += 5; q.karts[1].d = q.tr.len + 1; q.update(1 / 30);
    expect(q.result().placements.map((p) => p.playerId)).toEqual(['p0', 'p1']);
  });
  it('race ends when everyone finished, 15 s after the first finisher, or on timeout', () => {
    const r = race(3, 0, 1, 0); expect(r.over).toBe(false);
    r.karts[0].d = r.tr.len + 5; r.update(1 / 30); expect(r.over).toBe(false);
    r.rt += 14; expect(r.over).toBe(false); r.rt += 2; expect(r.over).toBe(true);
    const t = race(2, 0, 3, 0); t.rt = 80.5; expect(t.over).toBe(true);
  });
  it('stuck karts are put back on the track', () => {
    const r = race(2, 0, 3, 0); const k = r.karts[0];
    r.update(1 / 30);
    k.x += 3000; k.y += 3000;          // far outside; barrier clamps back but progress stalls if we hold it
    for (let i = 0; i < 200; i++) { k.vx = k.vy = 0; k.steer = 0; r.update(1 / 30); }
    expect(Math.abs(k.lat)).toBeLessThan(r.tr.hw + GRASS + 2);
  });
  it('bots on every difficulty finish the race; harder bots are faster; they stay inside the barrier', () => {
    const times: number[] = [];
    for (const diff of [1, 2, 3] as const) {
      const ids = ['b0', 'b1', 'b2', 'b3'];
      const r = new KartRace(ids, ids.map(() => true), 1, 3, 100, createRng(2), forkRng(2, 'items'), forkRng(2, 'bots'), 1);
      for (let i = 0; i < 30 * 100 && !r.over; i++) { for (const id of ids) { const inp = r.bot(id, diff); if (inp) r.setInput(r.ids.indexOf(id), inp); } r.update(1 / 30); for (const k of r.karts) expect(Math.abs(k.lat)).toBeLessThanOrEqual(r.tr.hw + GRASS + 2); }
      expect(r.karts.every((k) => k.finished > 0)).toBe(true);
      times.push(r.karts.reduce((s, k) => s + k.finished, 0) / 4);
    }
    expect(times[0]).toBeGreaterThan(times[1]); expect(times[1]).toBeGreaterThan(times[2]);
  });
  it('12-kart snapshot stays small and ranks are a permutation; isOver/result via the host wrapper', () => {
    const ids = Array.from({ length: 12 }, (_, i) => `p${i}`); const s = setup(ids, ids.slice(1), 3);
    s.step(30 * 12);
    const snap = s.host.snapshot();
    expect(snap.c).toHaveLength(12);
    expect([...snap.r].sort((a: number, b: number) => a - b)).toEqual(ids.map((_, i) => i));
    const size = JSON.stringify(snap).length;
    expect(size).toBeLessThan(1000);
    expect(s.host.isOver()).toBe(false);
    s.step(30 * 100);
    expect(s.host.isOver()).toBe(true);
    const res = s.host.result();
    expect(res.placements).toHaveLength(12);
    expect(res.placements[0].place).toBe(1);
  });
});
