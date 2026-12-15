// One shared, lazily created Supabase client for the leaderboard RPCs (anon key, read-only tables).
// The realtime relay (net/supabase-relay.ts) keeps its own client; this one never opens a socket.
import { createClient, type SupabaseClient } from '@supabase/supabase-js';

const DEFAULT_URL = 'https://wvaycgwwoxblgplzilyd.supabase.co';
const DEFAULT_KEY = 'sb_publishable_g5be-dz7Mi_ftdTM3Ery1w_PGB6I8Ue';

let client: SupabaseClient | null = null;
export function getBackend(): SupabaseClient {
  if (!client) {
    const env = (import.meta as unknown as { env?: Record<string, string | undefined> }).env;
    client = createClient(env?.VITE_SUPABASE_URL ?? DEFAULT_URL, env?.VITE_SUPABASE_KEY ?? DEFAULT_KEY, {
      auth: { persistSession: false, autoRefreshToken: false, detectSessionInUrl: false },
    });
  }
  return client;
}

/** Signature of a Postgres-function call; injectable so tests and scripts need no client. */
export type Rpc = (fn: string, args: Record<string, unknown>) => Promise<{ data: unknown; error: { message: string } | null }>;
export const defaultRpc: Rpc = async (fn, args) => {
  const r = await getBackend().rpc(fn, args);
  return { data: r.data as unknown, error: r.error ? { message: r.error.message } : null };
};
