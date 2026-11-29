import type { AvailabilityMap, BookingRecord, BookingRef, BookingRequest, SettlementMode } from '../types/booking';

export class ApiRequestError extends Error {
  constructor(
    message: string,
    public status: number
  ) {
    super(message);
  }
}

async function request<T>(path: string, init?: RequestInit & { json?: unknown }): Promise<T> {
  let res: Response;
  try {
    res = await fetch(`/api${path}`, {
      ...init,
      headers: {
        ...(init?.json !== undefined ? { 'Content-Type': 'application/json' } : {}),
        ...init?.headers,
      },
      body: init?.json !== undefined ? JSON.stringify(init.json) : init?.body,
    });
  } catch {
    throw new ApiRequestError('Could not reach the booking server. Check your connection and try again.', 0);
  }
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new ApiRequestError(data?.error || `Request failed (${res.status}).`, res.status);
  }
  return data as T;
}

export const api = {
  availability: () => request<AvailabilityMap>('/availability'),

  createBooking: (body: BookingRequest) =>
    request<{ booking: BookingRecord; token: string }>('/bookings', { method: 'POST', json: body }),

  lookup: (refs: BookingRef[]) =>
    request<{ bookings: BookingRecord[] }>('/bookings/lookup', { method: 'POST', json: { refs } }),

  reschedule: (ref: BookingRef, dateIso: string, slotId: string) =>
    request<{ booking: BookingRecord }>(`/bookings/${encodeURIComponent(ref.id)}/reschedule`, {
      method: 'POST',
      json: { token: ref.token, dateIso, slotId },
    }),

  cancel: (ref: BookingRef) =>
    request<{ booking: BookingRecord }>(`/bookings/${encodeURIComponent(ref.id)}/cancel`, {
      method: 'POST',
      json: { token: ref.token },
    }),

  reportPayment: (ref: BookingRef, mode: SettlementMode, tipAmount: number, utr: string) =>
    request<{ booking: BookingRecord }>(`/bookings/${encodeURIComponent(ref.id)}/payment`, {
      method: 'POST',
      json: { token: ref.token, mode, tipAmount, utr },
    }),

  admin: {
    list: (password: string) =>
      request<{ bookings: BookingRecord[] }>('/admin/bookings', {
        headers: { Authorization: `Bearer ${password}` },
      }),
    update: (
      password: string,
      id: string,
      body: { action: 'mark-paid' | 'reject-payment' | 'cancel'; mode?: SettlementMode }
    ) =>
      request<{ booking: BookingRecord }>(`/admin/bookings/${encodeURIComponent(id)}`, {
        method: 'POST',
        json: body,
        headers: { Authorization: `Bearer ${password}` },
      }),
  },
};

/* ---------- Customer's own booking references (kept in this browser) ---------- */

const REFS_KEY = 'amardeep_booking_refs_v2';
const LEGACY_KEY = 'amardeep_cleaning_bookings_v1';

export function loadRefs(): BookingRef[] {
  try {
    localStorage.removeItem(LEGACY_KEY); // old demo-only bookings that never reached the business
    const parsed = JSON.parse(localStorage.getItem(REFS_KEY) ?? '[]');
    return Array.isArray(parsed)
      ? parsed.filter((r) => typeof r?.id === 'string' && typeof r?.token === 'string')
      : [];
  } catch {
    return [];
  }
}

export function saveRefs(refs: BookingRef[]) {
  try {
    localStorage.setItem(REFS_KEY, JSON.stringify(refs));
  } catch {
    // Storage can be unavailable (private mode); bookings still exist on the server.
  }
}
