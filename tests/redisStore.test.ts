import { afterEach, describe, expect, it, vi } from 'vitest';
import { createRedisStore } from '../server/redisStore';
import type { StoredBooking } from '../server/store';

/** Minimal in-memory fake of the Upstash REST endpoint (MGET + our CAS script). */
function fakeUpstash() {
  const db = new Map<string, string>();
  let beforeCas: (() => void) | null = null;
  const handler = async (_url: string, init: RequestInit) => {
    const args = JSON.parse(String(init.body)) as string[];
    let result: unknown;
    if (args[0] === 'MGET') result = args.slice(1).map((k) => db.get(k) ?? null);
    else if (args[0] === 'EVAL') {
      beforeCas?.();
      beforeCas = null;
      const [, , , dataKey, versionKey, expected, value, next] = args;
      if ((db.get(versionKey) ?? '0') !== expected) result = 0;
      else {
        db.set(dataKey, value);
        db.set(versionKey, next);
        result = 1;
      }
    }
    return new Response(JSON.stringify({ result }), { status: 200 });
  };
  return { db, handler, interfereOnce: (fn: () => void) => (beforeCas = fn) };
}

afterEach(() => vi.unstubAllGlobals());

describe('redis store', () => {
  it('persists across store instances (i.e. across serverless invocations)', async () => {
    const fake = fakeUpstash();
    vi.stubGlobal('fetch', fake.handler);
    await createRedisStore('https://x', 't').mutate((list) => list.push({ id: 'ACS-1' } as StoredBooking));
    const other = createRedisStore('https://x', 't');
    await other.refresh!();
    expect(other.list().map((b) => b.id)).toEqual(['ACS-1']);
  });

  it('retries on a concurrent write and re-runs the checks on fresh data', async () => {
    const fake = fakeUpstash();
    vi.stubGlobal('fetch', fake.handler);
    const store = createRedisStore('https://x', 't');
    // Another instance writes between our read and our compare-and-set.
    fake.interfereOnce(() => {
      fake.db.set('amardeep:bookings', JSON.stringify([{ id: 'OTHER' }]));
      fake.db.set('amardeep:bookings:version', '1');
    });
    let runs = 0;
    await store.mutate((list) => {
      runs++;
      list.push({ id: 'MINE' } as StoredBooking);
    });
    expect(runs).toBe(2);
    expect(store.list().map((b) => b.id)).toEqual(['OTHER', 'MINE']);
  });
});
