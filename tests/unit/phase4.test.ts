import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { COSMETICS, isUnlocked } from '../../src/core/cosmetics';
import { applyMatchToDaily, completeDay, currentStreak, dailyChallenge, dayKey, meetsChallenge, prevDay, type DailyState } from '../../src/core/daily';
import { buildSubmission, formatScore, sendSubmission, submitOnce, uuidFromString, type Submission } from '../../src/core/leaderboard';
import { ACHIEVEMENTS, addMatch, achievementProgress, computeStats, newlyUnlocked, recordFromState, type AchCtx, type MatchRec } from '../../src/core/stats';
import type { Player, RoomState } from '../../src/core/types';
import { DEFAULT_SETTINGS } from '../../src/core/defaults';
import { cleanProfile } from '../../src/net/sanitize';
import { Lab, drive, profile, phaseOf, run, useLabTimers } from './lab';

const D1 = '11111111-1111-4111-8111-111111111111';
const D2 = '22222222-2222-4222-8222-222222222222';
const D3 = '33333333-3333-4333-8333-333333333333';

const player = (id: string, over: Partial<Player> = {}): Player => ({ id, name: id, emoji: '😎', color: '#ff3d7f', joinedAt: 0, connected: true, ready: true, isBot: false, muted: false, spectator: false, ...over });
function state(over: Partial<RoomState> = {}): RoomState {
  const players = [player('a', { deviceId: D1 }), player('b', { deviceId: D2 }), player('c', { deviceId: D3 }), player('bot-1', { isBot: true })];
  const pl = (ids: string[], pts: number[], sc: number[]) => ids.map((id, i) => ({ playerId: id, place: i + 1, score: sc[i], points: pts[i] }));
  return {
    code: 'ABC234', version: 1, hostId: 'a', players, settings: DEFAULT_SETTINGS, phase: 'final', phaseEndsAt: 0, playlist: [], round: 1,
    totals: { a: 17, b: 17, c: 5, 'bot-1': 12 }, seed: 1, matchId: 'abc-def', kicked: [],
    history: [
      { gameId: 'zahlen-jagd', ranking: { highlights: [], placements: pl(['a', 'bot-1', 'b', 'c'], [10, 7, 5, 3], [30, 28, 25, 12]) } },
      { gameId: 'debug-tap', ranking: { highlights: [], placements: pl(['b', 'a', 'bot-1', 'c'], [10, 7, 5, 2], [99, 90, 80, 70]) } },
    ],
    ...over,
  };
}
const visible = (id: string) => id !== 'debug-tap';

describe('submission payload', () => {
  it('excludes bots and hidden games, keeps raw scores and re-ranks among humans', () => {
    const sub = buildSubmission(state(), { isHidden: (id) => !visible(id), myDeviceId: D1 })!;
    expect(sub).not.toBeNull();
    expect(sub.players.map((p) => p.device_id).sort()).toEqual([D1, D2, D3]);
    expect(sub.rounds).toHaveLength(1);                     // debug-tap dropped
    expect(sub.rounds[0].game_id).toBe('zahlen-jagd');
    expect(sub.rounds[0].scores.map((s) => [s.device_id, s.score, s.place])).toEqual([[D1, 30, 1], [D2, 25, 2], [D3, 12, 3]]); // bot (place 2) removed, humans closed up
    expect(sub.players.find((p) => p.device_id === D1)).toMatchObject({ total: 17, place: 1 });
    expect(sub.players.find((p) => p.device_id === D2)).toMatchObject({ total: 17, place: 1 }); // tie shares the place
    expect(sub.players.find((p) => p.device_id === D3)).toMatchObject({ total: 5, place: 3 });
    expect(sub.device).toBe(D1);
    expect(sub.match).toMatch(/^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/);
  });
  it('is skipped in debug mode, with < 2 humans with device id, and when only hidden games were played', () => {
    const hid = { isHidden: (id: string) => !visible(id) };
    expect(buildSubmission(state(), { ...hid, debug: true })).toBeNull();
    expect(buildSubmission(state({ matchId: 'debug-x' }), hid)).toBeNull();
    const one = state(); one.players[1].deviceId = undefined; one.players[2].deviceId = undefined;
    expect(buildSubmission(one, hid)).toBeNull();
    const dup = state(); dup.players[1].deviceId = D1; dup.players[2].deviceId = D1; // two tabs of one browser
    expect(buildSubmission(dup, hid)).toBeNull();
    const onlyHidden = state({ history: state().history.slice(1) });
    expect(buildSubmission(onlyHidden, hid)).toBeNull();
    const tv = state(); tv.players.push(player('tv', { deviceId: '44444444-4444-4444-8444-444444444444', display: true })); tv.totals.tv = 0;
    expect(buildSubmission(tv, hid)!.players.map((p) => p.device_id)).not.toContain('44444444-4444-4444-8444-444444444444');
  });
  it('match id is deterministic per room and match', () => {
    expect(uuidFromString('ABC234:x')).toBe(uuidFromString('ABC234:x'));
    expect(uuidFromString('ABC234:x')).not.toBe(uuidFromString('ABC234:y'));
  });
  it('retries once after a network error and never throws', async () => {
    const sub = buildSubmission(state(), { isHidden: (id) => !visible(id), myDeviceId: D1 }) as Submission;
    const rpc = vi.fn().mockRejectedValueOnce(new Error('net')).mockResolvedValueOnce({ data: 'ok', error: null });
    expect(await sendSubmission(sub, rpc, 1)).toBe('ok');
    expect(rpc).toHaveBeenCalledTimes(2);
    expect(rpc.mock.calls[0][0]).toBe('submit_match');
    expect(rpc.mock.calls[0][1]).toMatchObject({ p_device: D1, p_match: sub.match });
    expect(await sendSubmission(sub, vi.fn().mockRejectedValue(new Error('x')), 1)).toBe('offline');
    expect(await sendSubmission(sub, vi.fn().mockResolvedValue({ data: 'rate_limited', error: null }), 1)).toBe('rate_limited');
  });
  it('submitOnce sends once per match', async () => {
    const mem = new Map<string, string>();
    vi.stubGlobal('localStorage', { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v), removeItem: (k: string) => void mem.delete(k) });
    const rpc = vi.fn().mockResolvedValue({ data: 'ok', error: null });
    const s = state({ matchId: 'once-1' });
    expect(await submitOnce(s, { rpc, isHidden: (id) => !visible(id), myDeviceId: D1 })).toBe('ok');
    expect(await submitOnce(s, { rpc, isHidden: (id) => !visible(id), myDeviceId: D1 })).toBe('skipped');
    expect(rpc).toHaveBeenCalledTimes(1);
    vi.unstubAllGlobals();
  });
  it('formats scores per game', () => {
    expect(formatScore('ampel-reflex', 1234.4)).toContain('ms');
    expect(formatScore('zahlen-jagd', 90)).toContain('Pkt');
  });
});

describe('profile sanitising', () => {
  it('keeps a valid device id and the display flag, drops junk', () => {
    expect(cleanProfile({ name: 'x', emoji: '😎', color: '#ff3d7f', deviceId: D1.toUpperCase(), display: true })).toMatchObject({ deviceId: D1, display: true });
    const bad = cleanProfile({ name: 'x', emoji: '😎', color: '#ff3d7f', deviceId: 'not-a-uuid', hat: '<img>' });
    expect(bad.deviceId).toBeUndefined(); expect(bad.hat).toBeUndefined(); expect(bad.display).toBeUndefined();
  });
});

describe('local stats', () => {
  const rec = (id: string, at: number, place: number, over: Partial<MatchRec> = {}): MatchRec => ({
    id, at, sec: 300, players: 4, humans: 3, place, total: 20 - place, team: false, comeback: false, neverLast: false,
    rounds: [{ g: 'zahlen-jagd', place, score: 10, pts: 5, n: 4 }, { g: 'ampel-reflex', place: 2, score: 1500, pts: 7, n: 4, rr: 5 }], ...over,
  });
  it('recordFromState condenses a match for me and ignores hidden games', () => {
    const r = recordFromState(state(), { me: 'c', now: 5, isHidden: (id) => !visible(id), durationOf: () => 30 })!;
    expect(r.place).toBe(4);               // totals 17,17,12(bot) all above c's 5
    expect(r.rounds).toHaveLength(1);
    expect(r.series![0].pts).toHaveLength(1);
    expect(recordFromState(state({ matchId: 'debug-1' }), { me: 'a' })).toBeNull();
    expect(recordFromState(state(), { me: 'nobody' })).toBeNull();
  });
  it('computes wins, streak, favourite/best game and reaction time', () => {
    const ms = [rec('1', 1, 1), rec('2', 2, 1), rec('3', 3, 3), rec('4', 4, 1)];
    const st = computeStats(ms);
    expect(st.played).toBe(4); expect(st.wins).toBe(3); expect(st.winRate).toBe(0.75);
    expect(st.bestStreak).toBe(2); expect(st.curStreak).toBe(1);
    expect(st.totalPoints).toBe(19 + 19 + 17 + 19); expect(st.playSec).toBe(1200);
    expect(st.favGame).toBe('zahlen-jagd');   // equally often played, better average place
    expect(st.bestGame).toBe('zahlen-jagd');
    expect(st.avgReaction).toBe(300);          // 1500 ms summed over 5 lights
    expect(computeStats([rec('x', 1, 2, { rounds: [{ g: 'zahlen-jagd', place: 1, score: 1, pts: 1, n: 2 }] })]).avgReaction).toBeNull();
    expect(computeStats([]).played).toBe(0);
  });
  it('keeps chart details only for the newest 20 matches and replaces duplicates', () => {
    let list: MatchRec[] = [];
    const series = [{ name: 'a', emoji: 'x', color: '#fff', me: true, pts: [1] }];
    for (let i = 0; i < 25; i++) list = addMatch(list, rec(`m${i}`, i, 1, { series }));
    list = addMatch(list, rec('m24', 24, 2, { series }));
    expect(list).toHaveLength(25);
    expect(list.filter((m) => m.series).length).toBe(20);
    expect(list[0].series).toBeUndefined();
    expect(list.find((m) => m.id === 'm24')!.place).toBe(2);
  });
  it('evaluates achievements incl. progress and only reports new ones', () => {
    expect(ACHIEVEMENTS.length).toBeGreaterThanOrEqual(12);
    const ms = [rec('1', 1, 1, { team: true }), rec('2', 2, 1, { comeback: true, team: true }), rec('3', 3, 1, { team: true, neverLast: true, players: 6 })];
    const ctx: AchCtx = { matches: ms, stats: computeStats(ms), dailyDone: 0, dailyBestStreak: 0, totalGames: 25 };
    const get = (id: string) => achievementProgress(ACHIEVEMENTS.find((a) => a.id === id)!, ctx);
    expect(get('first').done).toBe(true); expect(get('firstwin').done).toBe(true); expect(get('winstreak').done).toBe(true);
    expect(get('comeback').done).toBe(true); expect(get('team').done).toBe(true); expect(get('crowd').done).toBe(true);
    expect(get('ten')).toMatchObject({ value: 3, goal: 10, done: false });
    expect(get('all25')).toMatchObject({ value: 2, goal: 25, done: false });
    expect(get('blitz').done).toBe(false);                 // 300 ms average is not below 300
    const fast = [rec('f', 1, 1, { rounds: [{ g: 'ampel-reflex', place: 1, score: 1200, pts: 10, n: 3, rr: 5 }] })];
    expect(achievementProgress(ACHIEVEMENTS.find((a) => a.id === 'blitz')!, { ...ctx, matches: fast, stats: computeStats(fast) }).done).toBe(true);
    const fresh = newlyUnlocked(ctx, { first: 1 });
    expect(fresh).not.toContain('first'); expect(fresh).toContain('firstwin');
  });
});

describe('daily challenge', () => {
  const games = ['a-game', 'b-game', 'c-game', 'd-game', 'e-game'];
  it('is deterministic per date and varies between dates', () => {
    expect(dailyChallenge('2026-12-15', games)).toEqual(dailyChallenge('2026-12-15', games));
    const set = new Set(Array.from({ length: 30 }, (_, i) => dailyChallenge(`2026-11-${String(i + 1).padStart(2, '0')}`, games).game));
    expect(set.size).toBeGreaterThan(2);
    expect(games).toContain(dailyChallenge('2026-12-15', games).game);
  });
  it('streak continues on consecutive days and breaks after a gap', () => {
    expect(prevDay('2026-03-01')).toBe('2026-02-28');
    expect(dayKey(new Date(2026, 0, 5))).toBe('2026-01-05');
    let st: DailyState = { last: '', streak: 0, best: 0, done: 0, days: [] };
    st = completeDay(st, '2026-12-10'); st = completeDay(st, '2026-12-11'); st = completeDay(st, '2026-12-11');
    expect(st).toMatchObject({ streak: 2, best: 2, done: 2 });
    expect(currentStreak(st, '2026-12-12')).toBe(2);
    expect(currentStreak(st, '2026-12-13')).toBe(0);
    st = completeDay(st, '2026-12-14');
    expect(st).toMatchObject({ streak: 1, best: 2, done: 3 });
  });
  it('goal check needs enough players and applies to the right game', () => {
    const m: MatchRec = { id: 'x', at: 1, sec: 1, players: 4, humans: 4, place: 1, total: 1, team: false, comeback: false, neverLast: false, rounds: [{ g: 'a-game', place: 3, score: 1, pts: 1, n: 4 }] };
    expect(meetsChallenge({ date: 'd', game: 'a-game', goal: 'top3' }, m)).toBe(true);
    expect(meetsChallenge({ date: 'd', game: 'a-game', goal: 'win' }, m)).toBe(false);
    expect(meetsChallenge({ date: 'd', game: 'b-game', goal: 'play' }, m)).toBe(false);
    expect(meetsChallenge({ date: 'd', game: 'a-game', goal: 'top3' }, { ...m, rounds: [{ g: 'a-game', place: 2, score: 1, pts: 1, n: 3 }] })).toBe(false);
  });
  it('unlocks cosmetics by completed days, streak and achievements', () => {
    const crown = COSMETICS.find((c) => c.id === 'hat-crown')!, top = COSMETICS.find((c) => c.id === 'hat-top')!, helm = COSMETICS.find((c) => c.id === 'hat-helm')!;
    expect(isUnlocked(top, { daily: 0, bestStreak: 0, achievements: [] })).toBe(false);
    expect(isUnlocked(top, { daily: 1, bestStreak: 0, achievements: [] })).toBe(true);
    expect(isUnlocked(crown, { daily: 20, bestStreak: 6, achievements: [] })).toBe(false);
    expect(isUnlocked(crown, { daily: 7, bestStreak: 7, achievements: [] })).toBe(true);
    expect(isUnlocked(helm, { daily: 0, bestStreak: 0, achievements: ['ten'] })).toBe(true);
  });
  void applyMatchToDaily;
});

describe('big screen (display) devices never count as players', () => {
  beforeEach(useLabTimers);
  afterEach(() => vi.useRealTimers());
  it('joins as spectator, is ignored by start conditions, scoring and totals, even with maxPlayers 2', async () => {
    const lab = new Lab();
    const host = await lab.host('host', { gameIds: ['debug-tap'], rounds: 2, skipIntros: true, practice: false, maxPlayers: 2 });
    const p1 = await lab.join(host.code, 'p1');
    const tv = await drive(lab.factory('tv').join(host.code, { ...profile('tv'), display: true, deviceId: D3 }));
    await run(300);
    const me = host.state!.players.find((p) => p.id === tv.me)!;
    expect(me.display).toBe(true); expect(me.spectator).toBe(true); expect(me.ready).toBe(true);
    expect(host.state!.players).toHaveLength(3);          // admitted although maxPlayers is 2
    p1.setReady(true);
    await run(300);
    host.host({ a: 'start' });                            // tv does not need to be ready and does not block
    await run(300);
    expect(phaseOf(host)).toBe('countdown');
    expect(Object.keys(host.state!.totals).sort()).toEqual([host.me, p1.me].sort());
    const tapper = setInterval(() => { if (phaseOf(host) === 'playing') { host.sendGameInput({ tap: true }); p1.sendGameInput({ tap: true }); tv.sendGameInput({ tap: true }); } }, 100);
    await run(3000 + 11_000 + 8000 + 4000 + 11_500 + 8500);
    clearInterval(tapper);
    const st = host.state!;
    expect(st.phase).toBe('final');
    expect(st.history).toHaveLength(2);
    for (const r of st.history) expect(r.ranking.placements.map((p) => p.playerId)).not.toContain(tv.me);
    expect(st.totals[tv.me]).toBeUndefined();
    expect(st.players.find((p) => p.id === tv.me)!.spectator).toBe(true); // still a display after the match
    expect(tv.state!.phase).toBe('final');                // the display follows along
    const sub = buildSubmission(st, { isHidden: () => false, myDeviceId: D1 });
    expect(sub).toBeNull();                               // no device ids of the lab humans -> nothing to submit
    // a client cannot turn itself into a display or change its device id with a later profile message
    p1.updateProfile({ ...profile('p1'), display: true, deviceId: D2 });
    await run(300);
    const p1p = host.state!.players.find((p) => p.id === p1.me)!;
    expect(p1p.display).toBeUndefined(); expect(p1p.deviceId).toBeUndefined();
  });
});
