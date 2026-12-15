// Smoke test of the leaderboard RPCs against the real project: node scripts/supabase-check.mjs
// Submits a fake 2-player zahlen-jagd match (random device ids), then reads the lists back.
import { createClient } from '@supabase/supabase-js';
import { readFileSync } from 'node:fs';
import { randomUUID } from 'node:crypto';
const env = Object.fromEntries(readFileSync('.env', 'utf8').split('\n').filter((l) => l.includes('=') && !l.startsWith('#')).map((l) => l.split(/=(.*)/s).slice(0, 2)));
const sb = createClient(env.VITE_SUPABASE_URL, env.VITE_SUPABASE_KEY, { auth: { persistSession: false } });
const a = randomUUID(), b = randomUUID(), match = randomUUID();
const players = [
  { device_id: a, name: 'Testfuchs', emoji: '🦊', color: '#ff3d7f', total: 17, place: 1 },
  { device_id: b, name: 'Testpanda', emoji: '🐼', color: '#2ec5ff', total: 12, place: 2 },
];
const rounds = [{ game_id: 'zahlen-jagd', scores: [{ device_id: a, score: 28, place: 1 }, { device_id: b, score: 19, place: 2 }] }];
const out = async (label, p) => { const r = await p; console.log(label, JSON.stringify(r.error ?? r.data)); return r; };
await out('submit_match      ->', sb.rpc('submit_match', { p_match: match, p_device: a, p_players: players, p_rounds: rounds }));
await out('submit_match again->', sb.rpc('submit_match', { p_match: match, p_device: a, p_players: players, p_rounds: rounds }));
await out("leaderboard('zahlen-jagd','day') ->", sb.rpc('leaderboard', { p_game: 'zahlen-jagd', p_period: 'day', p_devices: null, p_limit: 5 }));
await out("leaderboard_overall('day')       ->", sb.rpc('leaderboard_overall', { p_period: 'day', p_devices: null, p_limit: 5 }));
await out('leaderboard group filter         ->', sb.rpc('leaderboard', { p_game: 'zahlen-jagd', p_period: 'all', p_devices: [a], p_limit: 5 }));
