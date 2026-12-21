import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AVATAR_COLORS, AVATAR_EMOJIS } from '../../src/core/defaults';
import { ACC_COUNT, ACC_NAMES, ACC_PLACE, FACE_COUNT, FACE_EMOJIS, SHAPE_COUNT, SHAPES, figureOf, freeLook, lookKey, takenLooks } from '../../src/core/figure';
import { cleanProfile } from '../../src/net/sanitize';
import { Lab, drive, run, useLabTimers } from './lab';

describe('figure tables', () => {
  it('have one entry per face, shape and accessory', () => {
    expect(FACE_EMOJIS).toHaveLength(FACE_COUNT);
    expect(SHAPES).toHaveLength(SHAPE_COUNT);
    expect(ACC_PLACE).toHaveLength(ACC_COUNT);
    expect(ACC_NAMES).toHaveLength(ACC_COUNT);
  });
});

describe('figure helpers', () => {
  it('maps every old emoji onto a stable shape and face in range', () => {
    for (const e of AVATAR_EMOJIS) {
      const f = figureOf({ emoji: e, color: '#fff' });
      expect(f.face).toBeGreaterThanOrEqual(0); expect(f.face).toBeLessThan(FACE_COUNT);
      expect(f.shape).toBeGreaterThanOrEqual(0); expect(f.shape).toBeLessThan(SHAPE_COUNT);
      expect(figureOf({ emoji: e, color: '#000' })).toEqual(f);
    }
    expect(figureOf({ emoji: '🙃', color: '#fff' }).face).toBeLessThan(FACE_COUNT); // unknown emoji still maps
  });

  it('keeps valid shape/face and rejects junk', () => {
    expect(figureOf({ emoji: '😎', color: '#fff', shape: 2, face: 7 })).toEqual({ shape: 2, face: 0 });
    const j = figureOf({ emoji: '😎', color: '#fff', shape: 99, face: -1 });
    expect(j.shape).toBeLessThan(SHAPE_COUNT); expect(j.face).toBeLessThan(FACE_COUNT);
  });

  it('takenLooks ignores the asking player and big-screen displays, and is case-insensitive', () => {
    const ps = [
      { id: 'a', emoji: '😎', color: '#F285A8', shape: 1, face: 0 },
      { id: 'b', emoji: '😎', color: '#a8e6bc', shape: 2, face: 0 },
      { id: 'tv', emoji: '📺', color: '#a6daf7', shape: 0, face: 0, display: true },
    ];
    expect(takenLooks(ps)).toEqual(new Set([lookKey(1, '#f285a8'), lookKey(2, '#a8e6bc')]));
    expect(takenLooks(ps, 'a')).toEqual(new Set([lookKey(2, '#a8e6bc')]));
  });

  it('freeLook keeps a free look, otherwise keeps the shape and moves to the next free colour', () => {
    const want = { shape: 1, color: AVATAR_COLORS[0] };
    expect(freeLook(want, new Set())).toEqual(want);
    expect(freeLook(want, new Set([lookKey(1, AVATAR_COLORS[0])]))).toEqual({ shape: 1, color: AVATAR_COLORS[1] });
    const allColorsOfShape = new Set(AVATAR_COLORS.map((c) => lookKey(1, c)));
    const l = freeLook(want, allColorsOfShape);
    expect(l.shape).not.toBe(1);
  });

  it('colours saved before the redesign become the matching new colour', () => {
    expect(cleanProfile({ name: 'x', emoji: '😎', color: '#8ED3B0' }).color).toBe(AVATAR_COLORS[2]);
    expect(cleanProfile({ name: 'x', emoji: '😎', color: '#123456' }).color).toBe(AVATAR_COLORS[0]);
  });

  it('cleanProfile fills shape/face and ties the legacy emoji to the face', () => {
    const p = cleanProfile({ name: 'x', emoji: '🦊', color: '#f285a8' });
    expect(p.face).toBeDefined(); expect(p.shape).toBeDefined();
    expect(p.emoji).toBe(FACE_EMOJIS[p.face!]);
    const q = cleanProfile({ name: 'x', emoji: '😎', color: '#f285a8', shape: 3, face: 4 });
    expect(q).toMatchObject({ shape: 3, face: 0, emoji: FACE_EMOJIS[0] });
    expect(cleanProfile({ name: 'x', emoji: '😎', color: '#f285a8', shape: 3.5 as number, face: 'a' as unknown as number }).shape).toBeLessThan(SHAPE_COUNT);
  });
});

beforeEach(useLabTimers);
afterEach(() => vi.useRealTimers());

describe('room: shape + colour is unique', () => {
  const look = (s: { state: { players: { id: string; shape?: number; color: string }[] } | null }) => s.state!.players.map((p) => lookKey(p.shape ?? 0, p.color));

  it('gives a joiner a free look when theirs is already taken', async () => {
    const lab = new Lab();
    const base = { emoji: '😎', color: '#f285a8', shape: 1, face: 3 };
    const host = await lab.factory('host').create({ name: 'host', ...base });
    await run(20);
    const p1 = await drive(lab.factory('p1').join(host.code, { name: 'p1', ...base }));
    await run(300);
    const looks = look(host);
    expect(new Set(looks).size).toBe(2);
    const me = host.state!.players.find((p) => p.id === p1.me)!;
    expect(me.face).toBe(0); // faces no longer exist: always 0
  });

  it('refuses a look change onto a taken look but allows free ones', async () => {
    const lab = new Lab();
    const host = await lab.factory('host').create({ name: 'host', emoji: '😎', color: '#f285a8', shape: 0, face: 0 });
    await run(20);
    const p1 = await drive(lab.factory('p1').join(host.code, { name: 'p1', emoji: '😎', color: '#a8e6bc', shape: 0, face: 1 }));
    await run(300);
    p1.updateProfile({ name: 'p1', emoji: '😎', color: '#f285a8', shape: 0, face: 1 }); // taken by the host
    await run(300);
    const mine = () => p1.state!.players.find((p) => p.id === p1.me)!;
    expect(lookKey(mine().shape ?? 0, mine().color)).not.toBe(lookKey(0, '#f285a8'));
    p1.updateProfile({ name: 'p1', emoji: '😎', color: '#f285a8', shape: 2, face: 5 }); // free: other shape
    await run(300);
    expect(mine()).toMatchObject({ shape: 2, color: '#f285a8' });
  });

  it('twelve identical joiners all end up distinct, bots too', async () => {
    const lab = new Lab();
    const host = await lab.host('host', { fillWithBots: 2 });
    for (let i = 1; i < 10; i++) await lab.join(host.code, `p${i}`);
    await run(500);
    const looks = look(host);
    expect(looks.length).toBe(12);
    expect(new Set(looks).size).toBe(12);
  });
});
