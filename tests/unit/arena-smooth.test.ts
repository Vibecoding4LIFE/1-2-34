// Movement must look soft: even steps on every screen rate, curved paths between snapshots, no jump after a late packet.
import { describe, expect, it } from 'vitest';
import { InterpBuffer } from '../../src/games/_arena/interp';
import { Predictor } from '../../src/games/_arena/physics';

describe('soft movement', () => {
  it('own figure moves the same way per frame on 60, 90 and 120 Hz', () => {
    for (const hz of [60, 90, 120]) {
      const p = new Predictor([], 1, 1, 0, 0.4, 1, 1); p.setTarget(0, 0, 10, 0); let last = p.x; const steps: number[] = [];
      for (let i = 1; i <= hz; i++) { p.setTarget((i / hz) * 10, 0, 10, 0); p.step(1 / hz, () => {}); steps.push(p.x - last); last = p.x; }
      const mean = 10 / hz; for (const s of steps.slice(3)) expect(Math.abs(s - mean)).toBeLessThan(mean * 0.12);
    }
  });
  const circle = (t: number): number[] => [Math.cos(t) * 5, Math.sin(t) * 5, -Math.sin(t) * 5, Math.cos(t) * 5];
  it('a circle stays round between snapshots', () => {
    const b = new InterpBuffer(1, 4); let worst = 0;
    for (let k = 0; k < 60; k++) { b.push(k * 12, circle(k * 0.4), k * 400); for (let q = 0; q < 24; q++) if (b.sample(k * 400 + q * 16.6) && k > 5) worst = Math.max(worst, Math.abs(Math.hypot(b.out[0], b.out[1]) - 5)); }
    expect(worst).toBeLessThan(0.05); // straight pieces would cut the corner by 0.1
  });
  it('things that bounce or have no speed stay on the straight line', () => {
    const b = new InterpBuffer(1, 4); b.push(0, [0, 0, 0, 0], 0); b.push(6, [6, 0, 0, 0], 200); let last = -1;
    for (let t = 200; t < 700; t += 10) { b.sample(t); expect(b.out[0]).toBeGreaterThanOrEqual(last - 1e-9); expect(b.out[0]).toBeLessThanOrEqual(6 + 1e-9); last = b.out[0]; }
  });
  it('a late snapshot is blended in instead of jumping', () => {
    const b = new InterpBuffer(1, 4); for (let k = 0; k < 4; k++) b.push(k * 3, [k, 0, 10, 0], k * 100);
    let prev = 0, big = 0; for (let t = 300; t < 900; t += 16) { b.sample(t); prev = b.out[0]; }
    b.push(27, [5, 0, 0, 0], 905); for (let t = 908; t < 1500; t += 16) { b.sample(t); big = Math.max(big, Math.abs(b.out[0] - prev)); prev = b.out[0]; }
    expect(big).toBeLessThan(0.6);
  });
});
