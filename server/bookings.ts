import { createHash, randomBytes, randomInt, timingSafeEqual } from 'node:crypto';
import { CLEANING_SPECIALISTS, PROPERTY_TIERS, TIME_SLOTS } from '../src/data/catalog';
import { computeQuote, MAX_TIP } from '../src/lib/pricing';
import {
  canModifyBooking,
  findSlot,
  formatDateLabel,
  getUpcomingDates,
  istTodayIso,
  isSlotOpenForBooking,
} from '../src/lib/schedule';
import { findSpecialist, pickSpecialist } from '../src/lib/specialists';
import { formatIndianMobile, isValidUtr, validateBookingRequest } from '../src/lib/validation';
import type { AvailabilityMap, BookingRecord, SettlementMode } from '../src/types/booking';
import type { BookingStore, StoredBooking } from './store';

export class ApiError extends Error {
  constructor(
    public status: number,
    message: string
  ) {
    super(message);
  }
}

const hashToken = (token: string) => createHash('sha256').update(token).digest('hex');

function tokenMatches(booking: StoredBooking, token: unknown): boolean {
  if (typeof token !== 'string' || token.length === 0) return false;
  const a = Buffer.from(hashToken(token), 'hex');
  const b = Buffer.from(booking.manageTokenHash, 'hex');
  return a.length === b.length && timingSafeEqual(a, b);
}

export function toPublic(b: StoredBooking): BookingRecord {
  const { manageTokenHash: _omit, ...rest } = b;
  return rest;
}

/** Bookings that occupy a crew in the given slot. */
function occupying(bookings: readonly StoredBooking[], dateIso: string, slotId: string, excludeId?: string) {
  return bookings.filter(
    (b) => b.status !== 'cancelled' && b.dateIso === dateIso && b.slotId === slotId && b.id !== excludeId
  );
}

function slotState(bookings: readonly StoredBooking[], dateIso: string, slotId: string, excludeId?: string) {
  const slot = findSlot(slotId)!;
  const taken = occupying(bookings, dateIso, slotId, excludeId);
  const busySpecialistIds = [...new Set(taken.map((b) => b.specialistId))];
  const crewsLeft = slot.baseCapacity - taken.length;
  const specialistsLeft = CLEANING_SPECIALISTS.length - busySpecialistIds.length;
  return { remaining: Math.max(0, Math.min(crewsLeft, specialistsLeft)), busySpecialistIds };
}

export function getAvailability(store: BookingStore, nowMs = Date.now()): AvailabilityMap {
  const map: AvailabilityMap = {};
  for (const day of getUpcomingDates(undefined, nowMs)) {
    map[day.iso] = {};
    for (const slot of TIME_SLOTS) {
      const state = slotState(store.list(), day.iso, slot.id);
      map[day.iso][slot.id] = { ...state, open: isSlotOpenForBooking(day.iso, slot, nowMs) };
    }
  }
  return map;
}

const ID_ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789'; // no 0/O/1/I/L

function newBookingId(existing: readonly StoredBooking[], nowMs: number): string {
  const ymd = istTodayIso(nowMs).replace(/-/g, '').slice(2); // YYMMDD
  for (;;) {
    let suffix = '';
    for (let i = 0; i < 5; i++) suffix += ID_ALPHABET[randomInt(ID_ALPHABET.length)];
    const id = `ACS-${ymd}-${suffix}`;
    if (!existing.some((b) => b.id === id)) return id;
  }
}

export async function createBooking(store: BookingStore, raw: unknown, nowMs = Date.now()) {
  const v = validateBookingRequest(raw);
  if (!v.ok) throw new ApiError(400, v.error);
  const req = v.value;
  const slot = findSlot(req.slotId)!;

  if (!isSlotOpenForBooking(req.dateIso, slot, nowMs)) {
    throw new ApiError(409, 'That arrival slot is no longer available. Please pick a later slot.');
  }

  const token = randomBytes(24).toString('base64url');

  const booking = await store.mutate((bookings) => {
    const state = slotState(bookings, req.dateIso, req.slotId);
    if (state.remaining <= 0) {
      throw new ApiError(409, 'This time slot has just been fully booked. Please choose another arrival window.');
    }

    let specialist;
    if (req.specialistId === 'auto') {
      specialist = pickSpecialist(req.serviceIds, state.busySpecialistIds);
    } else {
      specialist = findSpecialist(req.specialistId);
      if (specialist && state.busySpecialistIds.includes(specialist.id)) {
        throw new ApiError(
          409,
          `${specialist.name} is already booked in this slot. Choose another slot or auto-assign.`
        );
      }
    }
    if (!specialist) throw new ApiError(409, 'No specialist is free in this slot.');

    const quote = computeQuote(req.serviceIds, req.propertyTierId, req.addOnIds);
    const tier = PROPERTY_TIERS.find((t) => t.id === req.propertyTierId)!;
    const nowIso = new Date(nowMs).toISOString();

    const record: StoredBooking = {
      id: newBookingId(bookings, nowMs),
      createdAt: nowIso,
      updatedAt: nowIso,
      serviceIds: quote.services.map((s) => s.id),
      serviceNames: quote.services.map((s) => s.name),
      propertyTierId: tier.id,
      propertyTierLabel: `${tier.label} (${tier.areaHint})`,
      addOnIds: quote.addOns.map((a) => a.id),
      addOnNames: quote.addOns.map((a) => a.name),
      dateIso: req.dateIso,
      dateFormatted: formatDateLabel(req.dateIso),
      slotId: slot.id,
      slotLabel: slot.windowLabel,
      specialistId: specialist.id,
      specialistName: specialist.name,
      specialistCode: specialist.employeeCode,
      specialistAuto: req.specialistId === 'auto',
      customerName: req.customerName,
      customerPhone: formatIndianMobile(req.customerPhone),
      addressLine: req.addressLine,
      city: req.city,
      pincode: req.pincode,
      surfaceNotes: req.surfaceNotes,
      subtotal: quote.total,
      tipAmount: 0,
      totalPaid: 0,
      paymentStatus: 'due',
      status: 'confirmed',
      manageTokenHash: hashToken(token),
    };
    bookings.push(record);
    return record;
  });

  return { booking: toPublic(booking), token };
}

function requireOwned(bookings: readonly StoredBooking[], id: string, token: unknown): StoredBooking {
  const b = bookings.find((x) => x.id === id);
  // Same error for "not found" and "wrong token" so ids can't be probed.
  if (!b || !tokenMatches(b, token)) throw new ApiError(404, 'Booking not found.');
  return b;
}

export function lookupBookings(store: BookingStore, refs: unknown): BookingRecord[] {
  if (!Array.isArray(refs)) return [];
  const out: BookingRecord[] = [];
  for (const ref of refs.slice(0, 50)) {
    const b = store.list().find((x) => x.id === ref?.id);
    if (b && tokenMatches(b, ref?.token)) out.push(toPublic(b));
  }
  return out;
}

export async function rescheduleBooking(
  store: BookingStore,
  id: string,
  body: { token?: unknown; dateIso?: unknown; slotId?: unknown },
  nowMs = Date.now()
) {
  const dateIso = typeof body.dateIso === 'string' ? body.dateIso : '';
  const slot = typeof body.slotId === 'string' ? findSlot(body.slotId) : undefined;
  if (!slot) throw new ApiError(400, 'Please choose a valid arrival slot.');

  return store.mutate((bookings) => {
    const b = requireOwned(bookings, id, body.token);
    if (b.status !== 'confirmed') throw new ApiError(409, 'Only upcoming bookings can be rescheduled.');
    if (!canModifyBooking(b.dateIso, b.slotId, nowMs)) {
      throw new ApiError(
        409,
        'Online rescheduling closes 2 hours before your arrival window. Please call us to change it.'
      );
    }
    if (b.dateIso === dateIso && b.slotId === slot.id) {
      throw new ApiError(400, 'That is already your booked slot.');
    }
    if (!isSlotOpenForBooking(dateIso, slot, nowMs)) {
      throw new ApiError(409, 'That arrival slot is not available. Please pick a later slot.');
    }

    const state = slotState(bookings, dateIso, slot.id, b.id);
    if (state.remaining <= 0) throw new ApiError(409, 'That slot is fully booked. Please choose another.');

    let specialist = findSpecialist(b.specialistId);
    if (specialist && state.busySpecialistIds.includes(specialist.id)) {
      if (!b.specialistAuto) {
        throw new ApiError(409, `${specialist.name} is already booked in that slot. Please choose another.`);
      }
      specialist = pickSpecialist(b.serviceIds, state.busySpecialistIds);
    }
    if (!specialist) throw new ApiError(409, 'No specialist is free in that slot.');

    Object.assign(b, {
      dateIso,
      dateFormatted: formatDateLabel(dateIso),
      slotId: slot.id,
      slotLabel: slot.windowLabel,
      specialistId: specialist.id,
      specialistName: specialist.name,
      specialistCode: specialist.employeeCode,
      updatedAt: new Date(nowMs).toISOString(),
    });
    return toPublic(b);
  });
}

export async function cancelBooking(
  store: BookingStore,
  id: string,
  body: { token?: unknown },
  nowMs = Date.now()
) {
  return store.mutate((bookings) => {
    const b = requireOwned(bookings, id, body.token);
    if (b.status !== 'confirmed') throw new ApiError(409, 'This booking is not active.');
    if (b.paymentStatus !== 'due') {
      throw new ApiError(409, 'A payment has been recorded for this booking. Please call us to cancel.');
    }
    if (!canModifyBooking(b.dateIso, b.slotId, nowMs)) {
      throw new ApiError(409, 'Online cancellation closes 2 hours before arrival. Please call us.');
    }
    b.status = 'cancelled';
    b.updatedAt = new Date(nowMs).toISOString();
    return toPublic(b);
  });
}

function parseTip(raw: unknown): number {
  const tip = Number(raw ?? 0);
  if (!Number.isInteger(tip) || tip < 0 || tip > MAX_TIP) {
    throw new ApiError(400, `Tip must be a whole amount between ₹0 and ₹${MAX_TIP}.`);
  }
  return tip;
}

/** Customer says "I have paid". Recorded as `reported` until the business confirms. */
export async function reportPayment(
  store: BookingStore,
  id: string,
  body: { token?: unknown; mode?: unknown; tipAmount?: unknown; utr?: unknown },
  nowMs = Date.now()
) {
  const mode = body.mode;
  if (mode !== 'upi' && mode !== 'cash') throw new ApiError(400, 'Choose UPI or cash.');
  const tip = parseTip(body.tipAmount);
  const utr = typeof body.utr === 'string' ? body.utr.replace(/\s/g, '') : '';
  if (mode === 'upi' && !isValidUtr(utr)) {
    throw new ApiError(400, 'Enter the 12-digit UPI reference (UTR) shown in your UPI app after paying.');
  }

  return store.mutate((bookings) => {
    const b = requireOwned(bookings, id, body.token);
    if (b.status !== 'confirmed' || b.paymentStatus === 'paid') {
      throw new ApiError(409, 'This booking is not awaiting payment.');
    }
    const nowIso = new Date(nowMs).toISOString();
    Object.assign(b, {
      paymentStatus: 'reported',
      settlementMode: mode as SettlementMode,
      tipAmount: tip,
      totalPaid: b.subtotal + tip,
      paymentReference: mode === 'upi' ? `UTR ${utr}` : 'Cash to specialist',
      reportedAt: nowIso,
      updatedAt: nowIso,
    });
    return toPublic(b);
  });
}

/* ------------------------------ Admin ---------------------------------- */

export function listAllBookings(store: BookingStore): BookingRecord[] {
  const slotOrder = (id: string) => TIME_SLOTS.findIndex((s) => s.id === id);
  return [...store.list()]
    .sort((a, b) => a.dateIso.localeCompare(b.dateIso) || slotOrder(a.slotId) - slotOrder(b.slotId))
    .map(toPublic);
}

export type AdminAction = 'mark-paid' | 'reject-payment' | 'cancel';

export async function adminUpdate(
  store: BookingStore,
  id: string,
  body: { action?: unknown; mode?: unknown; tipAmount?: unknown },
  nowMs = Date.now()
) {
  return store.mutate((bookings) => {
    const b = bookings.find((x) => x.id === id);
    if (!b) throw new ApiError(404, 'Booking not found.');
    const nowIso = new Date(nowMs).toISOString();

    switch (body.action as AdminAction) {
      case 'mark-paid': {
        if (b.status === 'cancelled') throw new ApiError(409, 'Booking is cancelled.');
        const mode = (body.mode ?? b.settlementMode) as SettlementMode | undefined;
        if (mode !== 'upi' && mode !== 'cash') throw new ApiError(400, 'Choose how it was paid (UPI or cash).');
        const tip = body.tipAmount === undefined ? b.tipAmount : parseTip(body.tipAmount);
        Object.assign(b, {
          paymentStatus: 'paid',
          settlementMode: mode,
          tipAmount: tip,
          totalPaid: b.subtotal + tip,
          paymentReference: b.paymentReference ?? (mode === 'cash' ? 'Cash to specialist' : 'UPI'),
          paidAt: nowIso,
          status: 'completed',
        });
        break;
      }
      case 'reject-payment': {
        if (b.paymentStatus !== 'reported') throw new ApiError(409, 'No reported payment to reject.');
        Object.assign(b, {
          paymentStatus: 'due',
          settlementMode: undefined,
          paymentReference: undefined,
          reportedAt: undefined,
          tipAmount: 0,
          totalPaid: 0,
        });
        break;
      }
      case 'cancel': {
        if (b.status !== 'confirmed') throw new ApiError(409, 'Only active bookings can be cancelled.');
        b.status = 'cancelled';
        break;
      }
      default:
        throw new ApiError(400, 'Unknown action.');
    }
    b.updatedAt = nowIso;
    return toPublic(b);
  });
}
