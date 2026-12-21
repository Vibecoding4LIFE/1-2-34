import { describe, expect, it } from 'vitest';
import schleimspur, { SchleimHost } from '../../src/games/schleimspur';
import { SchleimGame, arenaSize, baseSpeed, decode, rankByScore, START_LEN, RESPAWN_S, INVULN_S, GROW, BOOST } from '../../src/games/schleimspur/logic';
import { createRng } from '../../src/core/rng';
import type { HostCtx } from '../../src/core/game-api';
import type { Player } from '../../src/core/types';

const ids = (n: number) => Array.from({ length: n }, (_, i) => `p${i}`);
const mkPlayers = (n: number): Player[] => ids(n).map((id, i) => ({ id, name: id, emoji: '🙂', color: '#00ff00', joinedAt: i, connected: true, ready: true, isBot: i > 0, muted: false, spectator: false }));
const mkCtx = (n: number, dur = 20, speed: 1 | 2 | 3 = 2): HostCtx => ({
  players: mkPlayers(n), settings: {} as never, seed: 5, rng: createRng(5), durationSec: dur, difficulty: 2, speed, now: () => 0, snapshotHz: 10, broadcast: () => {}, sendTo: () => {},
});
const STEP = 1 / 30;

const run = (g: SchleimGame, sec: number) => { for (let k = Math.round(sec * 30); k > 0; k--) g.update(STEP); };
/** Empty meadow; `at` puts one worm somewhere, solid at once. */
function setup(n = 2): SchleimGame { const g = new SchleimGame(ids(n), 60, 2, 1); g.pickups = []; g.items = []; g.worms.forEach((w, i) => g.place(w, 50, 4 + i * 6, 0, 99)); return g; }
const at = (g: SchleimGame, i: number, x: number, y: number, a: number, len = START_LEN, inv = 0) => { g.place(g.worms[i], x, y, a, inv, len); return g.worms[i]; };
const playBots = (g: SchleimGame, d: 1 | 2 | 3) => { for (const id of g.ids) { const m = g.bot(id, d); if (m) g.input(id, m); } g.update(STEP); };

describe('schleimspur rules', () => {
  it('arena and speed scale', () => {
    expect(arenaSize(2)).toBeLessThan(arenaSize(12));
    expect(baseSpeed(1, 0)).toBeLessThan(baseSpeed(3, 0)); expect(baseSpeed(2, 1)).toBeGreaterThan(baseSpeed(2, 0));
  });
  it('spawns everybody alive, protected and inside', () => {
    const g = new SchleimGame(ids(12), 60, 2, 3);
    for (const w of g.worms) { expect(w.alive).toBe(true); expect(w.invuln).toBeGreaterThan(0); for (const v of w.nodes) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(g.size); } }
  });
  it('steers freely towards the stick and keeps its direction without input', () => {
    const g = setup(), w = at(g, 0, 20, 20, 0);
    run(g, 0.5); expect(w.y).toBeCloseTo(20); expect(w.x).toBeGreaterThan(23);
    g.input('p0', { x: 11, y: 11 }); run(g, 0.6); expect(w.a).toBeCloseTo(Math.PI / 4, 1);
    g.input('p0', { x: 0, y: 0 }); run(g, 0.3); expect(w.a).toBeCloseTo(Math.PI / 4, 1);
  });
  it('boost is faster, uses energy, stops when empty and refills', () => {
    const g = setup(), w = at(g, 0, 5, 30, 0);
    g.input('p0', { x: 0, y: 0, b: 1 }); run(g, 0.5);
    expect(w.x - 5).toBeGreaterThan(baseSpeed(2, 0) * 0.5 * BOOST * 0.95); expect(w.energy).toBeLessThan(0.85);
    w.energy = 0.01; g.update(STEP); g.update(STEP); expect(w.boosting).toBe(false);
    g.input('p0', { x: 0, y: 0, b: 0 }); const e = w.energy; run(g, 1); expect(w.energy).toBeGreaterThan(e);
  });
  it('drops junk input', () => {
    const g = setup(), w = g.worms[0];
    for (const m of [null, 5, 'x', {}, { x: 'a', y: 1 }, { x: 1.5, y: 0 }, { x: NaN, y: 0 }]) expect(g.input('p0', m)).toBe(false);
    expect(g.input('nobody', { x: 1, y: 1 })).toBe(false);
    g.input('p0', { x: 999, y: -999, b: 7 }); expect(w.sx).toBe(1); expect(w.sy).toBe(-1); expect(w.hold).toBe(false);
  });
  it('wall kills, costs points, worm returns after 3 s as a ghost', () => {
    const g = setup(), w = at(g, 0, g.size - 2, 20, 0); w.surv = 20;
    run(g, 0.5); expect(w.alive).toBe(false); expect(g.score(w)).toBe(15); expect(g.pickups.length).toBeGreaterThan(0);
    let t = 0; while (!w.alive && t < 6) { g.update(STEP); t += STEP; }
    expect(Math.abs(t - RESPAWN_S)).toBeLessThan(0.6); expect(w.invuln).toBeGreaterThan(INVULN_S - 0.2); expect(w.len).toBe(START_LEN);
  });
  it('another body kills and pays its owner; passing at a visible distance is fine', () => {
    const g = setup(); const a = at(g, 0, 30, 20, 0, 20), b = at(g, 1, 24, 26, -Math.PI / 2);
    run(g, 1); expect(b.alive).toBe(false); expect(a.kills).toBe(1); expect(a.alive).toBe(true);
    const h = setup(); at(h, 0, 30, 20, 0, 20); const c = at(h, 1, 20, 21.2, 0); run(h, 1); expect(c.alive).toBe(true);
  });
  it('own body is harmless, head-on kills both without credit, ghosts pass through', () => {
    const g = setup(), w = at(g, 0, 30, 30, 0, 30);
    for (let k = 0; k < 90; k++) { const t = w.a + 1.5; g.input('p0', { x: Math.round(Math.cos(t) * 16), y: Math.round(Math.sin(t) * 16) }); g.update(STEP); }
    expect(w.alive).toBe(true);
    const h = setup(), a = at(h, 0, 20, 20, 0), b = at(h, 1, 24, 20, Math.PI); run(h, 0.5);
    expect(a.alive || b.alive).toBe(false); expect(a.kills + b.kills).toBe(0);
    const i = setup(); at(i, 0, 30, 20, 0, 20); const gh = at(i, 1, 24, 24, -Math.PI / 2, 5, 3); run(i, 1); expect(gh.alive).toBe(true);
  });
  it('gems and power-ups', () => {
    const g = setup(), w = at(g, 0, 10, 20, 0), c = (x: number, y: number) => y * g.size + x;
    g.pickups = [c(12, 20)]; run(g, 0.4); expect(w.pickups).toBe(1); expect(w.len).toBe(START_LEN + GROW);
    const eat = (k: number) => { at(g, 0, 10, 20, 0); g.pickups = []; g.items = [{ c: c(12, 20), k }]; run(g, 0.2); };
    eat(0); expect(w.turbo).toBeGreaterThan(3); expect(w.boosting).toBe(true);
    eat(1); g.pickups = [c(13, 23)]; const p = w.pickups; g.update(STEP); expect(w.pickups).toBe(p + 1);
    eat(2); expect(w.invuln).toBeGreaterThan(3);
    const q = w.pickups; eat(3); expect(w.pickups).toBe(q + 3); expect(g.items.length).toBe(1);
  });
  it('is deterministic and never negative', () => {
    const play = () => { const g = new SchleimGame(ids(6), 30, 2, 99); while (!g.over) playBots(g, 2); return JSON.stringify([g.scores(), g.snapshot()]); };
    expect(play()).toBe(play());
    const g = setup(); g.worms[0].deaths = 50; expect(g.score(g.worms[0])).toBe(0);
  });
});

describe('schleimspur snapshots', () => {
  it('nodes survive the wire (quarter unit), also with every 2nd packet lost, and stay small for 12 players', () => {
    const g = new SchleimGame(ids(12), 60, 3, 11), seen = ids(12).map(() => new Map<number, [number, number]>()), gen = ids(12).map(() => 0);
    let max = 0, sum = 0, n = 0, holes = 0, checks = 0;
    for (let t = 0; !g.over; t++) {
      playBots(g, 3);
      if (t % 3) continue;
      const snap = g.snapshot(), bytes = JSON.stringify(snap).length; max = Math.max(max, bytes); sum += bytes; n++;
      if (n % 2 && !snap.k) continue;
      snap.s.forEach((a, i) => {
        if (!(a[0] & 1)) return;
        const v = decode(a), w = g.worms[i]; if (v.gen !== gen[i]) { gen[i] = v.gen; seen[i].clear(); }
        v.nodes.forEach((p, j) => seen[i].set(v.last - j, p));
        expect(Math.hypot(v.x - w.x, v.y - w.y)).toBeLessThan(0.06); expect(v.last).toBe(w.n0 + w.nTimes.length - 1); expect(Math.abs(v.dist - w.dist)).toBeLessThan(0.11);
        if (snap.k) w.nTimes.forEach((_, k) => { checks++; const p = seen[i].get(w.n0 + k); if (!p) holes++; else expect(Math.hypot(p[0] - w.nodes[k * 2], p[1] - w.nodes[k * 2 + 1])).toBeLessThan(0.2); });
      });
    }
    console.log(`[schleimspur] 12 players: avg ${Math.round(sum / n)} B, max ${max} B`);
    expect(checks).toBeGreaterThan(500); expect(holes).toBe(0); expect(sum / n).toBeLessThan(1100); expect(max).toBeLessThan(2600);
  });
});

describe('schleimspur host + bots + result', () => {
  it('module meta', () => {
    expect(schleimspur.meta.id).toBe('schleimspur');
    expect(schleimspur.meta.netMode).toBe('shared');
    expect(schleimspur.meta.maxPlayers).toBe(12);
  });

  it('bots on all difficulties stay alive reasonably and quality rises with difficulty', () => {
    const avgDeaths: number[] = [];
    for (const d of [1, 2, 3] as const) {
      let deaths = 0, runs = 0;
      for (let seed = 1; seed <= 5; seed++) {
        const g = new SchleimGame(ids(6), 40, 2, seed * 13);
        while (!g.over) playBots(g, d);
        deaths += g.worms.reduce((a, s) => a + s.deaths, 0); runs++;
        expect(Object.values(g.scores()).every((v) => v >= 0)).toBe(true);
      }
      avgDeaths.push(deaths / runs);
    }
    console.log('[schleimspur] avg deaths per 6-worm 40 s round by difficulty', avgDeaths.map((x) => x.toFixed(1)).join(' / '));
    expect(avgDeaths[0]).toBeGreaterThan(avgDeaths[2]);
  });

  it('full host round: start gating, isOver, result shape, ties share a place', () => {
    const host = new SchleimHost();
    host.init(mkCtx(4, 8));
    host.update(1);
    expect(host.game.elapsed).toBe(0); // not started
    host.start();
    while (!host.isOver()) { for (const p of mkPlayers(4)) { const m = host.botInput(p.id, 2); if (m) host.input(p.id, m); } host.update(STEP); }
    const r = host.result();
    expect(r.placements).toHaveLength(4);
    expect(r.placements[0].place).toBe(1);
    expect(r.highlights.length).toBeGreaterThan(0);
    expect(r.highlights.every((h) => typeof h.title === 'string' && h.playerId.startsWith('p'))).toBe(true);
    expect(r.highlights.map((h) => h.title)).toEqual(expect.arrayContaining(['Längster Wurm', 'Überlebenskünstler']));
    expect(rankByScore({ a: 3, b: 3, c: 1 }).map((x) => x.place)).toEqual([1, 1, 3]);
  });

  it('ignores input after the end', () => {
    const g = new SchleimGame(ids(2), 1, 2, 1);
    g.update(1.1);
    expect(g.input('p0', { x: 1, y: 0 })).toBe(false);
  });
});
