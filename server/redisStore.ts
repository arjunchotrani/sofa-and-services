import type { BookingStore, StoredBooking } from './store';

/**
 * Booking store backed by Upstash Redis over its REST API (no extra dependency).
 * Used on Vercel, where functions have no persistent disk.
 *
 * All bookings live in one JSON value plus a version counter. Writes use a
 * Lua compare-and-set on the version, so two simultaneous bookings for the
 * last crew can't both succeed — the loser re-reads and re-checks.
 */
export function createRedisStore(url: string, token: string, prefix = 'amardeep'): BookingStore {
  const dataKey = `${prefix}:bookings`;
  const versionKey = `${prefix}:bookings:version`;
  let bookings: StoredBooking[] = [];
  let version = '0';

  async function command<T>(args: (string | number)[]): Promise<T> {
    const res = await fetch(url, {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(args),
      signal: AbortSignal.timeout(8000),
    });
    const data = (await res.json().catch(() => ({}))) as { result?: T; error?: string };
    if (!res.ok || data.error) throw new Error(`Redis error: ${data.error ?? res.status}`);
    return data.result as T;
  }

  async function refresh() {
    const [raw, ver] = await command<[string | null, string | null]>(['MGET', dataKey, versionKey]);
    bookings = raw ? (JSON.parse(raw) as StoredBooking[]) : [];
    version = ver ?? '0';
  }

  const CAS_SCRIPT = `
    local current = redis.call('GET', KEYS[2]) or '0'
    if current ~= ARGV[1] then return 0 end
    redis.call('SET', KEYS[1], ARGV[2])
    redis.call('SET', KEYS[2], ARGV[3])
    return 1`;

  return {
    list: () => bookings,
    refresh,
    async mutate(fn) {
      for (let attempt = 0; attempt < 6; attempt++) {
        await refresh();
        const working = structuredClone(bookings);
        const result = fn(working); // may throw ApiError (e.g. slot full) — propagates
        const nextVersion = String(Number(version) + 1);
        const ok = await command<number>([
          'EVAL',
          CAS_SCRIPT,
          2,
          dataKey,
          versionKey,
          version,
          JSON.stringify(working),
          nextVersion,
        ]);
        if (ok === 1) {
          bookings = working;
          version = nextVersion;
          return result;
        }
        // someone else wrote first — retry against fresh data
      }
      throw new Error('Booking storage is busy, please try again.');
    },
  };
}

/** Upstash env vars as set by Vercel's Upstash / KV integration (either naming). */
export function redisConfigFromEnv(env: NodeJS.ProcessEnv = process.env) {
  const url = env.UPSTASH_REDIS_REST_URL || env.KV_REST_API_URL;
  const token = env.UPSTASH_REDIS_REST_TOKEN || env.KV_REST_API_TOKEN;
  return url && token ? { url, token } : null;
}
