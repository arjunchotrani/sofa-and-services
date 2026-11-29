import { describe, expect, it } from 'vitest';
import { TIME_SLOTS } from '../src/data/catalog';
import { computeQuote } from '../src/lib/pricing';
import {
  canModifyBooking,
  getUpcomingDates,
  istTodayIso,
  isSlotOpenForBooking,
  slotStartMs,
} from '../src/lib/schedule';
import { pickSpecialist } from '../src/lib/specialists';
import { isValidPincode, isValidUtr, normalizeIndianMobile, validateBookingRequest } from '../src/lib/validation';

// Sunday 29 Nov 2026, 10:00 IST
const NOW = Date.parse('2026-11-29T04:30:00Z');
const slot = (id: string) => TIME_SLOTS.find((s) => s.id === id)!;

describe('schedule (IST)', () => {
  it('uses the IST calendar date, not the server/browser one', () => {
    // 23:00 UTC on the 28th is already 04:30 on the 29th in India
    expect(istTodayIso(Date.parse('2026-11-28T23:00:00Z'))).toBe('2026-11-29');
  });

  it('lists 10 days starting today', () => {
    const days = getUpcomingDates(10, NOW);
    expect(days).toHaveLength(10);
    expect(days[0]).toMatchObject({ iso: '2026-11-29', weekday: 'Today', isToday: true });
    expect(days[9].iso).toBe('2026-12-08');
  });

  it('computes slot start in IST', () => {
    expect(new Date(slotStartMs('2026-11-29', slot('slot-1030'))!).toISOString()).toBe('2026-11-29T05:00:00.000Z');
  });

  it('closes slots that already started or start within an hour', () => {
    expect(isSlotOpenForBooking('2026-11-29', slot('slot-0800'), NOW)).toBe(false); // past
    expect(isSlotOpenForBooking('2026-11-29', slot('slot-1030'), NOW)).toBe(false); // in 30 min
    expect(isSlotOpenForBooking('2026-11-29', slot('slot-1330'), NOW)).toBe(true);
  });

  it('rejects dates outside the booking window and impossible dates', () => {
    expect(isSlotOpenForBooking('2026-11-28', slot('slot-1800'), NOW)).toBe(false);
    expect(isSlotOpenForBooking('2026-12-09', slot('slot-1800'), NOW)).toBe(false);
    expect(isSlotOpenForBooking('2026-02-31', slot('slot-1800'), NOW)).toBe(false);
  });

  it('allows changes only until 2 hours before arrival', () => {
    expect(canModifyBooking('2026-11-29', 'slot-1330', NOW)).toBe(true); // 3.5 h away
    expect(canModifyBooking('2026-11-29', 'slot-1030', NOW)).toBe(false); // 30 min away
  });
});

describe('pricing', () => {
  it('scales by sofa size and rounds to ₹10', () => {
    expect(computeQuote(['sofa-deep-shampoo'], '5-seater', []).total).toBe(1120);
    expect(computeQuote(['sofa-deep-shampoo'], '3-seater', []).total).toBe(800);
  });
  it('adds add-ons at a flat price', () => {
    expect(computeQuote(['sofa-deep-shampoo'], '3-seater', ['fabric-stain-guard']).total).toBe(1299);
  });
});

describe('validation', () => {
  it('normalises Indian mobile numbers', () => {
    expect(normalizeIndianMobile('98250 41720')).toBe('9825041720');
    expect(normalizeIndianMobile('+91 98250-41720')).toBe('9825041720');
    expect(normalizeIndianMobile('09825041720')).toBe('9825041720');
    expect(normalizeIndianMobile('12345 67890')).toBeNull(); // must start 6-9
    expect(normalizeIndianMobile('9825041720123')).toBeNull(); // too long
    expect(normalizeIndianMobile('982504172')).toBeNull(); // too short
  });
  it('checks pincode and UTR', () => {
    expect(isValidPincode('395007')).toBe(true);
    expect(isValidPincode('095007')).toBe(false);
    expect(isValidPincode('39500')).toBe(false);
    expect(isValidUtr('432891045612')).toBe(true);
    expect(isValidUtr('4328910456')).toBe(false);
  });
  it('requires consent and a valid service', () => {
    const base = {
      serviceIds: ['sofa-deep-shampoo'],
      propertyTierId: '3-seater',
      addOnIds: [],
      dateIso: '2026-11-30',
      slotId: 'slot-1030',
      specialistId: 'auto',
      customerName: 'Rohan Patel',
      customerPhone: '9825041720',
      addressLine: 'A-804, Rajhans Residency',
      city: 'Surat',
      pincode: '395007',
      surfaceNotes: '',
      consent: true,
    };
    expect(validateBookingRequest(base).ok).toBe(true);
    expect(validateBookingRequest({ ...base, consent: false }).ok).toBe(false);
    expect(validateBookingRequest({ ...base, serviceIds: ['made-up'] }).ok).toBe(false);
  });
});

describe('specialist auto-assign', () => {
  it('prefers the specialist who leads most selected services', () => {
    expect(pickSpecialist(['leather-recliner-care'], [])?.id).toBe('pro-suresh');
    expect(pickSpecialist(['cushion-pillow-cleaning', 'sofa-foam-reupholstery'], [])?.id).toBe('pro-amit');
  });
  it('skips busy specialists', () => {
    expect(pickSpecialist(['leather-recliner-care'], ['pro-suresh'])?.id).not.toBe('pro-suresh');
  });
});
