import type { AddressInfo } from 'node:net';
import type { Server } from 'node:http';
import express from 'express';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApiRouter } from '../server/app';
import { type BookingStore, createMemoryStore } from '../server/store';

// Sunday 29 Nov 2026, 10:00 IST
let now = Date.parse('2026-11-29T04:30:00Z');
const ADMIN = 'test-admin-password-123';

let store: BookingStore;
let server: Server;
let base: string;

const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  fetch(`${base}${path}`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...headers },
    body: JSON.stringify(body),
  });

const booking = (overrides: Record<string, unknown> = {}) => ({
  serviceIds: ['sofa-deep-shampoo'],
  propertyTierId: '5-seater',
  addOnIds: ['fabric-stain-guard'],
  dateIso: '2026-11-30',
  slotId: 'slot-1330',
  specialistId: 'auto',
  customerName: 'Rohan Patel',
  customerPhone: '+91 98250 41720',
  addressLine: 'A-804, Rajhans Residency, Vesu',
  city: 'Surat',
  pincode: '395007',
  surfaceNotes: 'Coffee stain',
  consent: true,
  ...overrides,
});

beforeAll(async () => {
  const app = express();
  // The router reads the store lazily via this proxy so each test gets a fresh one.
  const proxy: BookingStore = {
    list: () => store.list(),
    mutate: (fn) => store.mutate(fn),
  };
  app.use('/api', createApiRouter({ store: proxy, adminToken: ADMIN, now: () => now, bookingRateLimit: 1000 }));
  server = app.listen(0);
  await new Promise((r) => server.once('listening', r));
  base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`;
});

afterAll(() => new Promise<void>((r) => server.close(() => r())));

beforeEach(() => {
  store = createMemoryStore();
  now = Date.parse('2026-11-29T04:30:00Z');
});

describe('booking API', () => {
  it('creates a booking with a server-computed price and a manage token', async () => {
    const res = await post('/bookings', booking({ subtotal: 1 })); // client-sent price is ignored
    expect(res.status).toBe(201);
    const { booking: b, token } = await res.json();
    expect(b.id).toMatch(/^ACS-261129-[A-Z2-9]{5}$/);
    expect(b.subtotal).toBe(1120 + 499);
    expect(b.customerPhone).toBe('+91 98250 41720');
    expect(b.paymentStatus).toBe('due');
    expect(b).not.toHaveProperty('manageTokenHash');
    expect(typeof token).toBe('string');
  });

  it('rejects slots in the past / starting within an hour', async () => {
    const res = await post('/bookings', booking({ dateIso: '2026-11-29', slotId: 'slot-0800' }));
    expect(res.status).toBe(409);
  });

  it('rejects invalid input', async () => {
    expect((await post('/bookings', booking({ customerPhone: '12345' }))).status).toBe(400);
    expect((await post('/bookings', booking({ pincode: '12' }))).status).toBe(400);
    expect((await post('/bookings', booking({ consent: false }))).status).toBe(400);
  });

  it('enforces slot capacity across all customers', async () => {
    // slot-1330 has capacity 2
    expect((await post('/bookings', booking())).status).toBe(201);
    expect((await post('/bookings', booking({ customerName: 'Second Customer' }))).status).toBe(201);
    const third = await post('/bookings', booking({ customerName: 'Third Customer' }));
    expect(third.status).toBe(409);

    const avail = await (await fetch(`${base}/availability`)).json();
    expect(avail['2026-11-30']['slot-1330'].remaining).toBe(0);
  });

  it('handles simultaneous requests for the last crew safely', async () => {
    await post('/bookings', booking());
    const results = await Promise.all(
      [1, 2, 3].map((i) => post('/bookings', booking({ customerName: `Racer ${i}` })))
    );
    expect(results.filter((r) => r.status === 201)).toHaveLength(1);
  });

  it('never double-books a specialist in the same slot', async () => {
    expect((await post('/bookings', booking({ specialistId: 'pro-rajesh' }))).status).toBe(201);
    const clash = await post('/bookings', booking({ specialistId: 'pro-rajesh', customerName: 'Other' }));
    expect(clash.status).toBe(409);
    // auto-assign picks someone else
    const auto = await (await post('/bookings', booking({ customerName: 'Auto' }))).json();
    expect(auto.booking.specialistId).not.toBe('pro-rajesh');
  });

  it('only lets the owner (with token) see and change a booking', async () => {
    const { booking: b, token } = await (await post('/bookings', booking())).json();
    const ok = await (await post('/bookings/lookup', { refs: [{ id: b.id, token }] })).json();
    expect(ok.bookings).toHaveLength(1);
    const wrong = await (await post('/bookings/lookup', { refs: [{ id: b.id, token: 'nope' }] })).json();
    expect(wrong.bookings).toHaveLength(0);
    expect((await post(`/bookings/${b.id}/cancel`, { token: 'nope' })).status).toBe(404);
  });

  it('reschedules into a free slot and refuses full ones', async () => {
    const { booking: b, token } = await (await post('/bookings', booking())).json();
    // fill slot-1600 (capacity 2)
    await post('/bookings', booking({ slotId: 'slot-1600', customerName: 'Customer A' }));
    await post('/bookings', booking({ slotId: 'slot-1600', customerName: 'Customer B' }));
    expect((await post(`/bookings/${b.id}/reschedule`, { token, dateIso: '2026-11-30', slotId: 'slot-1600' })).status).toBe(409);

    const moved = await post(`/bookings/${b.id}/reschedule`, { token, dateIso: '2026-12-01', slotId: 'slot-0800' });
    expect(moved.status).toBe(200);
    expect((await moved.json()).booking.slotId).toBe('slot-0800');
  });

  it('blocks reschedule/cancel within 2 hours of arrival', async () => {
    const { booking: b, token } = await (await post('/bookings', booking({ dateIso: '2026-11-29', slotId: 'slot-1330' }))).json();
    now = Date.parse('2026-11-29T07:00:00Z'); // 12:30 IST, 1 h before 13:30
    expect((await post(`/bookings/${b.id}/cancel`, { token })).status).toBe(409);
    expect((await post(`/bookings/${b.id}/reschedule`, { token, dateIso: '2026-12-01', slotId: 'slot-0800' })).status).toBe(409);
  });

  it('records a customer payment as "reported" until admin confirms it', async () => {
    const { booking: b, token } = await (await post('/bookings', booking())).json();
    expect((await post(`/bookings/${b.id}/payment`, { token, mode: 'upi', tipAmount: 100, utr: '123' })).status).toBe(400);

    const reported = await (await post(`/bookings/${b.id}/payment`, { token, mode: 'upi', tipAmount: 100, utr: '432891045612' })).json();
    expect(reported.booking.paymentStatus).toBe('reported');
    expect(reported.booking.totalPaid).toBe(b.subtotal + 100);
    expect(reported.booking.status).toBe('confirmed');

    const auth = { Authorization: `Bearer ${ADMIN}` };
    const confirmed = await (await post(`/admin/bookings/${b.id}`, { action: 'mark-paid' }, auth)).json();
    expect(confirmed.booking.paymentStatus).toBe('paid');
    expect(confirmed.booking.status).toBe('completed');
  });

  it('protects admin endpoints', async () => {
    expect((await fetch(`${base}/admin/bookings`)).status).toBe(401);
    expect((await fetch(`${base}/admin/bookings`, { headers: { Authorization: 'Bearer wrong' } })).status).toBe(401);
    const ok = await fetch(`${base}/admin/bookings`, { headers: { Authorization: `Bearer ${ADMIN}` } });
    expect(ok.status).toBe(200);
  });

  it('frees the slot when a booking is cancelled', async () => {
    const { booking: b, token } = await (await post('/bookings', booking())).json();
    await post('/bookings', booking({ customerName: 'Customer B' }));
    expect((await post(`/bookings/${b.id}/cancel`, { token })).status).toBe(200);
    expect((await post('/bookings', booking({ customerName: 'Customer C' }))).status).toBe(201);
  });
});
