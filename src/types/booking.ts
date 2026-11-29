export type ServiceCategory =
  | 'All'
  | 'Sofa Cleaning'
  | 'Cushion Cleaning'
  | 'Sofa Repairs'
  | 'Leather & Recliner'
  | 'Carpets & Chairs';

export interface ServiceItem {
  id: string;
  code: string;
  name: string;
  category: Exclude<ServiceCategory, 'All'>;
  tagline: string;
  description: string;
  basePrice: number;
  durationLabel: string;
  crewSize: string;
  imageAlt: string;
  surfaceNotes: string;
  includedSteps: string[];
}

export interface PropertyTier {
  id: string;
  label: string;
  areaHint: string;
  multiplier: number;
}

export interface ServiceAddOn {
  id: string;
  name: string;
  description: string;
  price: number;
}

export interface CleaningSpecialist {
  id: string;
  name: string;
  role: string;
  employeeCode: string;
  experienceYears: number;
  specialty: string;
  initials: string;
  /** Services this specialist leads — used for auto-assignment. */
  serviceIds: string[];
}

export interface TimeSlotOption {
  id: string;
  timeLabel: string;
  windowLabel: string;
  /** Minutes after midnight (IST) when the arrival window opens. */
  startMinutes: number;
  /** Number of crews that can be dispatched in this window. */
  baseCapacity: number;
}

export type SettlementMode = 'upi' | 'cash';
export type BookingStatus = 'confirmed' | 'completed' | 'cancelled';
/**
 * due       – nothing paid yet (pay after service)
 * reported  – customer says they paid; waiting for the business to confirm
 * paid      – business confirmed the money was received
 */
export type PaymentStatus = 'due' | 'reported' | 'paid';

/** What the customer submits. The server recomputes everything else. */
export interface BookingRequest {
  serviceIds: string[];
  propertyTierId: string;
  addOnIds: string[];
  dateIso: string;
  slotId: string;
  /** A specialist id, or 'auto'. */
  specialistId: string;
  customerName: string;
  customerPhone: string;
  addressLine: string;
  city: string;
  pincode: string;
  surfaceNotes: string;
  consent: boolean;
}

/** Booking as returned by the API (never includes the manage-token hash). */
export interface BookingRecord {
  id: string;
  createdAt: string;
  updatedAt: string;
  serviceIds: string[];
  serviceNames: string[];
  propertyTierId: string;
  propertyTierLabel: string;
  addOnIds: string[];
  addOnNames: string[];
  dateIso: string;
  dateFormatted: string;
  slotId: string;
  slotLabel: string;
  specialistId: string;
  specialistName: string;
  specialistCode: string;
  specialistAuto: boolean;
  customerName: string;
  customerPhone: string;
  addressLine: string;
  city: string;
  pincode: string;
  surfaceNotes: string;
  subtotal: number;
  tipAmount: number;
  totalPaid: number;
  paymentStatus: PaymentStatus;
  settlementMode?: SettlementMode;
  paymentReference?: string;
  reportedAt?: string;
  paidAt?: string;
  status: BookingStatus;
}

export interface SlotAvailability {
  remaining: number;
  busySpecialistIds: string[];
  /** False when the slot starts too soon (or is in the past). */
  open: boolean;
}

/** dateIso -> slotId -> availability */
export type AvailabilityMap = Record<string, Record<string, SlotAvailability>>;

/** Stored in the customer's browser so they can manage their own bookings. */
export interface BookingRef {
  id: string;
  token: string;
}
