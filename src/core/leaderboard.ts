// Online leaderboards: building the match submission (host only, bots excluded), sending it, and reading the lists.
// Everything pure is exported for unit tests; the network goes through an injectable `Rpc`.
import { cleanName } from '../net/sanitize';
import { defaultRpc, type Rpc } from './backend';
import { getGame } from './registry';
import { getDeviceId, loadJson, saveJson } from './storage';
import type { PlayerId, RoomState } from './types';

export type Period = 'day' | 'week' | 'all';
export type SubmitStatus = 'ok' | 'duplicate' | 'rate_limited' | 'invalid' | 'offline' | 'skipped';

export interface SubmitPlayer { device_id: string; name: string; emoji: string; color: string; total: number; place: number }
export interface SubmitRound { game_id: string; scores: { device_id: string; score: number; place: number }[] }
export interface Submission { match: string; device: string; players: SubmitPlayer[]; rounds: SubmitRound[] }

/** Deterministic UUID (v4 layout) from any string: a retry or a new host after a host change sends the same match id. */
export function uuidFromString(s: string): string {
  let a = 0x243f6a88, b = 0x85a308d3, c = 0x13198a2e, d = 0x03707344;
  for (let i = 0; i < s.length; i++) {
    const k = s.charCodeAt(i);
    a = Math.imul(a ^ k, 0x9e3779b1); b = Math.imul(b ^ k, 0x85ebca6b); c = Math.imul(c ^ k, 0xc2b2ae35); d = Math.imul(d ^ k, 0x27d4eb2f);
    a ^= b >>> 13; b ^= c >>> 11; c ^= d >>> 15; d ^= a >>> 12;
  }
  const w = [a, b, c, d].map((x) => (Math.imul(x ^ (x >>> 16), 0x7feb352d) >>> 0).toString(16).padStart(8, '0')).join('');
  const v = ((parseInt(w[16], 16) & 3) | 8).toString(16);
  return `${w.slice(0, 8)}-${w.slice(8, 12)}-4${w.slice(13, 16)}-${v}${w.slice(17, 20)}-${w.slice(20, 32)}`;
}

export interface BuildOpts {
  debug?: boolean;
  myDeviceId?: string;
  /** Games that never count (hidden/debug games). Default: registry meta.hidden or unknown game. */
  isHidden?: (gameId: string) => boolean;
}

const defaultHidden = (id: string): boolean => { const g = getGame(id); return !g || g.meta.hidden === true; };
const num = (n: number): number => (Number.isFinite(n) ? Math.round(n * 1000) / 1000 : 0);

/** Competition ranking (1,1,3) of ids by a descending value. */
function ranks(entries: [string, number][]): Map<string, number> {
  const sorted = [...entries].sort((a, b) => b[1] - a[1]);
  const out = new Map<string, number>();
  sorted.forEach(([id, v], i) => out.set(id, i > 0 && sorted[i - 1][1] === v ? out.get(sorted[i - 1][0])! : i + 1));
  return out;
}

/**
 * The payload for submit_match, or null when this match must not be submitted:
 * debug mode, fewer than 2 human players with a device id, or only hidden games played.
 * Bots, display devices, duplicate device ids (two tabs of one browser) and players without points are left out.
 */
export function buildSubmission(s: Pick<RoomState, 'code' | 'matchId' | 'players' | 'totals' | 'history'>, o: BuildOpts = {}): Submission | null {
  if (o.debug) return null;
  if (!s.matchId || s.matchId.startsWith('debug')) return null;
  const hidden = o.isHidden ?? defaultHidden;
  const seen = new Set<string>();
  const dev = new Map<PlayerId, string>(); // player id -> device id of the humans that count
  for (const p of s.players) {
    if (p.isBot || p.display || !p.deviceId || s.totals[p.id] == null || seen.has(p.deviceId)) continue;
    seen.add(p.deviceId);
    dev.set(p.id, p.deviceId);
  }
  if (dev.size < 2) return null;
  const rounds: SubmitRound[] = [];
  for (const rec of s.history) {
    if (hidden(rec.gameId)) continue;
    const mine = rec.ranking.placements.filter((pl) => dev.has(pl.playerId));
    if (mine.length === 0) continue;
    const ordered = [...mine].sort((a, b) => a.place - b.place);
    rounds.push({
      game_id: rec.gameId,
      scores: ordered.map((pl) => ({
        device_id: dev.get(pl.playerId)!,
        score: num(pl.score),
        place: 1 + ordered.filter((o2) => o2.place < pl.place).length,
      })),
    });
  }
  if (rounds.length === 0) return null;
  const place = ranks([...dev.keys()].map((id) => [id, s.totals[id] ?? 0]));
  const players = s.players.filter((p) => dev.has(p.id)).map((p): SubmitPlayer => ({
    device_id: dev.get(p.id)!, name: cleanName(p.name), emoji: p.emoji, color: p.color, total: Math.round(s.totals[p.id] ?? 0), place: place.get(p.id) ?? dev.size,
  }));
  return { match: uuidFromString(`${s.code}:${s.matchId}`), device: o.myDeviceId ?? getDeviceId(), players, rounds };
}

// ------------------------------------------------------------------ sending

export interface SubmitRecord { matchId: string; status: SubmitStatus; at: number }
const LAST_KEY = 'submit-last';
export const lastSubmit = (): SubmitRecord | null => loadJson<SubmitRecord | null>(LAST_KEY, null);

const VALID = new Set<SubmitStatus>(['ok', 'duplicate', 'rate_limited', 'invalid']);
const sleep = (ms: number) => new Promise<void>((r) => setTimeout(r, ms));

/** Send once, retry once after a network error. Never throws. */
export async function sendSubmission(sub: Submission, rpc: Rpc = defaultRpc, retryMs = 1500): Promise<SubmitStatus> {
  const args = { p_match: sub.match, p_device: sub.device, p_players: sub.players, p_rounds: sub.rounds };
  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const { data, error } = await rpc('submit_match', args);
      if (!error && typeof data === 'string' && VALID.has(data as SubmitStatus)) return data as SubmitStatus;
      if (!error) return 'invalid';
    } catch { /* network error: retry below */ }
    if (attempt === 0) await sleep(retryMs);
  }
  return 'offline';
}

const done = new Set<string>();
/** Host-side entry: submit this match once. Resolves with the status and stores it for the stats screen. */
export async function submitOnce(s: RoomState, o: BuildOpts & { rpc?: Rpc; retryMs?: number } = {}): Promise<SubmitStatus> {
  if (done.has(s.matchId)) return 'skipped';
  done.add(s.matchId);
  const sub = buildSubmission(s, o);
  const status: SubmitStatus = sub ? await sendSubmission(sub, o.rpc, o.retryMs) : 'skipped';
  saveJson(LAST_KEY, { matchId: s.matchId, status, at: Date.now() } satisfies SubmitRecord);
  return status;
}

// ------------------------------------------------------------------ reading

export interface LbRow { device_id: string; name: string; emoji: string; color: string; score: number; created_at: string }
export interface OverallRow { device_id: string; name: string; emoji: string; color: string; wins: number; points: number; matches: number }

export async function fetchLeaderboard(game: string, period: Period, devices: string[] | null, rpc: Rpc = defaultRpc, limit = 50): Promise<LbRow[]> {
  const { data, error } = await rpc('leaderboard', { p_game: game, p_period: period, p_devices: devices, p_limit: limit });
  if (error) throw new Error(error.message);
  return (Array.isArray(data) ? data : []) as LbRow[];
}
export async function fetchOverall(period: Period, devices: string[] | null, rpc: Rpc = defaultRpc, limit = 50): Promise<OverallRow[]> {
  const { data, error } = await rpc('leaderboard_overall', { p_period: period, p_devices: devices, p_limit: limit });
  if (error) throw new Error(error.message);
  return (Array.isArray(data) ? data : []) as OverallRow[];
}

/** Score as shown in a list: milliseconds for the reflex game, points otherwise. */
export function formatScore(gameId: string, score: number): string {
  const v = Math.round(score);
  return gameId === 'ampel-reflex' ? `${v.toLocaleString('de-DE')} ms` : `${v.toLocaleString('de-DE')} Pkt.`;
}

// ------------------------------------------------------------------ local group ("Meine Gruppe")

export interface GroupMember { id: string; name: string; emoji: string; color: string; n: number; last: number }
const GROUP_KEY = 'group';
export const loadGroup = (): GroupMember[] => loadJson<GroupMember[]>(GROUP_KEY, []).filter((m) => m && typeof m.id === 'string');

/** Remember the humans you played with (device ids only, stored locally). */
export function rememberGroup(players: { deviceId?: string; name: string; emoji: string; color: string; isBot: boolean; display?: boolean }[], me = getDeviceId(), now = Date.now()): GroupMember[] {
  const list = loadGroup();
  for (const p of players) {
    if (p.isBot || p.display || !p.deviceId || p.deviceId === me) continue;
    const m = list.find((x) => x.id === p.deviceId);
    if (m) Object.assign(m, { name: p.name, emoji: p.emoji, color: p.color, n: m.n + 1, last: now });
    else list.push({ id: p.deviceId, name: p.name, emoji: p.emoji, color: p.color, n: 1, last: now });
  }
  const out = list.sort((a, b) => b.last - a.last).slice(0, 100);
  saveJson(GROUP_KEY, out);
  return out;
}
