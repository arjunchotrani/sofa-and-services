import { CLEANING_SPECIALISTS, PROPERTY_TIERS, SERVICE_ADDONS, SERVICES_CATALOG } from '../data/catalog';
import type { BookingRequest } from '../types/booking';
import { findSlot } from './schedule';

/**
 * Normalises an Indian mobile number to its 10 digits.
 * Accepts "98250 41720", "+91 98250-41720", "09825041720".
 * Returns null unless it is exactly 10 digits starting with 6–9.
 */
export function normalizeIndianMobile(input: string): string | null {
  let digits = String(input ?? '').replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) digits = digits.slice(2);
  else if (digits.length === 11 && digits.startsWith('0')) digits = digits.slice(1);
  return /^[6-9]\d{9}$/.test(digits) ? digits : null;
}

export function formatIndianMobile(tenDigits: string): string {
  return `+91 ${tenDigits.slice(0, 5)} ${tenDigits.slice(5)}`;
}

export function isValidPincode(input: string): boolean {
  return /^[1-9]\d{5}$/.test(String(input ?? '').trim());
}

/** UPI transaction reference (UTR / RRN) is 12 digits. */
export function isValidUtr(input: string): boolean {
  return /^\d{12}$/.test(String(input ?? '').replace(/\s/g, ''));
}

export const LIMITS = {
  nameMin: 2,
  nameMax: 80,
  addressMin: 6,
  addressMax: 200,
  cityMax: 60,
  notesMax: 300,
};

const str = (v: unknown) => (typeof v === 'string' ? v : '');
const strArray = (v: unknown) =>
  Array.isArray(v) ? v.filter((x): x is string => typeof x === 'string') : [];

export type BookingValidation =
  | { ok: true; value: BookingRequest & { customerPhone: string } }
  | { ok: false; error: string };

/**
 * Validates and normalises a booking request. Shared by the form (for instant
 * feedback) and the server (authoritative). Time/capacity rules are checked
 * separately because they depend on "now" and on other bookings.
 */
export function validateBookingRequest(raw: unknown): BookingValidation {
  const r = (raw ?? {}) as Record<string, unknown>;

  const serviceIds = [...new Set(strArray(r.serviceIds))];
  if (serviceIds.length === 0) {
    return { ok: false, error: 'Please select at least one service.' };
  }
  if (!serviceIds.every((id) => SERVICES_CATALOG.some((s) => s.id === id))) {
    return { ok: false, error: 'One of the selected services is not available.' };
  }

  const propertyTierId = str(r.propertyTierId);
  if (!PROPERTY_TIERS.some((t) => t.id === propertyTierId)) {
    return { ok: false, error: 'Please choose your sofa / seating size.' };
  }

  const addOnIds = [...new Set(strArray(r.addOnIds))];
  if (!addOnIds.every((id) => SERVICE_ADDONS.some((a) => a.id === id))) {
    return { ok: false, error: 'One of the selected add-ons is not available.' };
  }

  const dateIso = str(r.dateIso);
  const slotId = str(r.slotId);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso) || !findSlot(slotId)) {
    return { ok: false, error: 'Please choose a date and arrival slot.' };
  }

  const specialistId = str(r.specialistId) || 'auto';
  if (specialistId !== 'auto' && !CLEANING_SPECIALISTS.some((s) => s.id === specialistId)) {
    return { ok: false, error: 'Please choose a specialist or keep auto-assign.' };
  }

  const customerName = str(r.customerName).trim().replace(/\s+/g, ' ');
  if (customerName.length < LIMITS.nameMin || customerName.length > LIMITS.nameMax) {
    return { ok: false, error: 'Please enter your full name.' };
  }

  const phone = normalizeIndianMobile(str(r.customerPhone));
  if (!phone) {
    return {
      ok: false,
      error: 'Please enter a valid 10-digit Indian mobile number (starting with 6, 7, 8 or 9).',
    };
  }

  const addressLine = str(r.addressLine).trim();
  if (addressLine.length < LIMITS.addressMin || addressLine.length > LIMITS.addressMax) {
    return { ok: false, error: 'Please provide your flat / house number, building and area.' };
  }

  const city = str(r.city).trim();
  if (city.length < 2 || city.length > LIMITS.cityMax) {
    return { ok: false, error: 'Please enter your city.' };
  }

  const pincode = str(r.pincode).trim();
  if (!isValidPincode(pincode)) {
    return { ok: false, error: 'Please enter a valid 6-digit pincode.' };
  }

  const surfaceNotes = str(r.surfaceNotes).trim();
  if (surfaceNotes.length > LIMITS.notesMax) {
    return { ok: false, error: `Notes must be ${LIMITS.notesMax} characters or fewer.` };
  }

  if (r.consent !== true) {
    return {
      ok: false,
      error: 'Please agree to the privacy notice so we can use your details for this visit.',
    };
  }

  return {
    ok: true,
    value: {
      serviceIds,
      propertyTierId,
      addOnIds,
      dateIso,
      slotId,
      specialistId,
      customerName,
      customerPhone: phone,
      addressLine,
      city,
      pincode,
      surfaceNotes,
      consent: true,
    },
  };
}
