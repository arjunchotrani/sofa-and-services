import fs from 'node:fs';
import path from 'node:path';
import type { BookingRecord } from '../src/types/booking';

/** What we persist: the public record plus a hash of the customer's manage token. */
export interface StoredBooking extends BookingRecord {
  manageTokenHash: string;
}

export interface BookingStore {
  list(): readonly StoredBooking[];
  /** Re-read shared storage before handling a request (remote stores only). */
  refresh?(): Promise<void>;
  /**
   * Runs `fn` against the live array and persists afterwards.
   * `fn` must be synchronous, so a check-then-write inside it is atomic
   * (Node runs one callback at a time) — this is what prevents two customers
   * taking the last crew in a slot at the same moment.
   */
  mutate<T>(fn: (bookings: StoredBooking[]) => T): Promise<T>;
}

export function createMemoryStore(initial: StoredBooking[] = []): BookingStore {
  const bookings = [...initial];
  return {
    list: () => bookings,
    mutate: async (fn) => fn(bookings),
  };
}

/**
 * Small JSON-file store. Good for a single-server deployment with a few
 * thousand bookings; move to a database (Postgres / Supabase) when you need
 * multiple servers or reporting.
 */
export function createFileStore(filePath: string): BookingStore {
  fs.mkdirSync(path.dirname(filePath), { recursive: true });
  let bookings: StoredBooking[] = [];
  if (fs.existsSync(filePath)) {
    const raw = fs.readFileSync(filePath, 'utf8');
    try {
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) throw new Error('not an array');
      bookings = parsed;
    } catch (err) {
      // Never silently discard real bookings: keep a copy and refuse to start.
      const backup = `${filePath}.corrupt-${Date.now()}`;
      fs.copyFileSync(filePath, backup);
      throw new Error(`Booking data file is unreadable (copied to ${backup}): ${String(err)}`);
    }
  }

  let writeChain: Promise<void> = Promise.resolve();
  const persist = () => {
    const snapshot = JSON.stringify(bookings, null, 2);
    writeChain = writeChain.then(async () => {
      const tmp = `${filePath}.tmp`;
      await fs.promises.writeFile(tmp, snapshot, 'utf8');
      await fs.promises.rename(tmp, filePath);
    });
    return writeChain;
  };

  return {
    list: () => bookings,
    mutate: async (fn) => {
      const result = fn(bookings);
      await persist();
      return result;
    },
  };
}
