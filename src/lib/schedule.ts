/**
 * Scheduling rules shared by the browser and the server.
 * All business times are Indian Standard Time (UTC+05:30, no DST), regardless
 * of the visitor's or the server's own time zone.
 */
import { TIME_SLOTS } from '../data/catalog';
import type { TimeSlotOption } from '../types/booking';

export const IST_OFFSET_MINUTES = 330;
const MINUTE = 60_000;
const DAY = 24 * 60 * MINUTE;

/** How many days ahead (including today) customers can book. */
export const BOOKING_WINDOW_DAYS = 10;
/** A slot must start at least this far in the future to be bookable. */
export const BOOKING_LEAD_MINUTES = 60;
/** Reschedule / cancel allowed until this long before the slot starts. */
export const MODIFY_CUTOFF_MINUTES = 120;

export interface CalendarDay {
  iso: string;
  weekday: string;
  dayNum: string;
  monthShort: string;
  fullLabel: string;
  isToday: boolean;
}

const ISO_DATE = /^(\d{4})-(\d{2})-(\d{2})$/;

/** YYYY-MM-DD of "now" in IST. */
export function istTodayIso(nowMs: number = Date.now()): string {
  return new Date(nowMs + IST_OFFSET_MINUTES * MINUTE).toISOString().slice(0, 10);
}

function isoToUtcMidnight(iso: string): number | null {
  const m = ISO_DATE.exec(iso);
  if (!m) return null;
  const ms = Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  // Reject impossible dates such as 2026-02-31
  return new Date(ms).toISOString().slice(0, 10) === iso ? ms : null;
}

/** Epoch ms at which the slot's arrival window opens, or null if invalid. */
export function slotStartMs(dateIso: string, slot: TimeSlotOption): number | null {
  const midnight = isoToUtcMidnight(dateIso);
  if (midnight === null) return null;
  return midnight + (slot.startMinutes - IST_OFFSET_MINUTES) * MINUTE;
}

export function findSlot(slotId: string): TimeSlotOption | undefined {
  return TIME_SLOTS.find((s) => s.id === slotId);
}

/** The bookable calendar days, starting today (IST). */
export function getUpcomingDates(
  count: number = BOOKING_WINDOW_DAYS,
  nowMs: number = Date.now()
): CalendarDay[] {
  const todayMidnight = isoToUtcMidnight(istTodayIso(nowMs))!;
  const days: CalendarDay[] = [];
  for (let i = 0; i < count; i++) {
    const ms = todayMidnight + i * DAY;
    const iso = new Date(ms).toISOString().slice(0, 10);
    // Noon UTC on that date is the same calendar date in IST.
    const labelDate = new Date(ms + 12 * 60 * MINUTE);
    const fmt = (opts: Intl.DateTimeFormatOptions) =>
      labelDate.toLocaleDateString('en-IN', { timeZone: 'UTC', ...opts });
    days.push({
      iso,
      weekday: i === 0 ? 'Today' : fmt({ weekday: 'short' }),
      dayNum: String(labelDate.getUTCDate()),
      monthShort: fmt({ month: 'short' }),
      fullLabel: fmt({ weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' }),
      isToday: i === 0,
    });
  }
  return days;
}

/** Human label for any valid ISO date, e.g. "Mon, 30 Nov 2026". */
export function formatDateLabel(dateIso: string): string {
  const midnight = isoToUtcMidnight(dateIso);
  if (midnight === null) return dateIso;
  return new Date(midnight + 12 * 60 * MINUTE).toLocaleDateString('en-IN', {
    timeZone: 'UTC',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
    year: 'numeric',
  });
}

/** Is the date inside the booking window (today .. today + window - 1)? */
export function isWithinBookingWindow(dateIso: string, nowMs: number = Date.now()): boolean {
  const target = isoToUtcMidnight(dateIso);
  const today = isoToUtcMidnight(istTodayIso(nowMs))!;
  if (target === null) return false;
  const diffDays = Math.round((target - today) / DAY);
  return diffDays >= 0 && diffDays < BOOKING_WINDOW_DAYS;
}

/** Can a new booking (or a reschedule) be placed into this slot right now? */
export function isSlotOpenForBooking(
  dateIso: string,
  slot: TimeSlotOption,
  nowMs: number = Date.now()
): boolean {
  if (!isWithinBookingWindow(dateIso, nowMs)) return false;
  const start = slotStartMs(dateIso, slot);
  return start !== null && start - nowMs >= BOOKING_LEAD_MINUTES * MINUTE;
}

/** Can an existing booking in this slot still be rescheduled / cancelled? */
export function canModifyBooking(
  dateIso: string,
  slotId: string,
  nowMs: number = Date.now()
): boolean {
  const slot = findSlot(slotId);
  if (!slot) return false;
  const start = slotStartMs(dateIso, slot);
  return start !== null && start - nowMs >= MODIFY_CUTOFF_MINUTES * MINUTE;
}

/** Has the arrival window for this booking already started? */
export function hasSlotStarted(dateIso: string, slotId: string, nowMs: number = Date.now()): boolean {
  const slot = findSlot(slotId);
  if (!slot) return false;
  const start = slotStartMs(dateIso, slot);
  return start !== null && nowMs >= start;
}
