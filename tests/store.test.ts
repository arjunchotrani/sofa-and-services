import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, describe, expect, it } from 'vitest';
import { createFileStore, type StoredBooking } from '../server/store';

const dirs: string[] = [];
const tempFile = () => {
  const dir = fs.mkdtempSync(path.join(os.tmpdir(), 'amardeep-store-'));
  dirs.push(dir);
  return path.join(dir, 'bookings.json');
};
afterEach(() => dirs.splice(0).forEach((d) => fs.rmSync(d, { recursive: true, force: true })));

describe('file store', () => {
  it('persists bookings and reloads them after a restart', async () => {
    const file = tempFile();
    const store = createFileStore(file);
    await store.mutate((list) => list.push({ id: 'ACS-1' } as StoredBooking));
    expect(createFileStore(file).list().map((b) => b.id)).toEqual(['ACS-1']);
  });

  it('refuses to start on a corrupt file and keeps a backup', () => {
    const file = tempFile();
    fs.writeFileSync(file, '{not json');
    expect(() => createFileStore(file)).toThrow(/unreadable/);
    expect(fs.readdirSync(path.dirname(file)).some((f) => f.includes('.corrupt-'))).toBe(true);
  });
});
