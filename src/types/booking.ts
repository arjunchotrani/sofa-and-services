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
  image?: string;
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
  completedJobs: number;
  rating: string;
  upiId: string;
  specialty: string;
  initials: string;
}

export interface TimeSlotOption {
  id: string;
  timeLabel: string;
  windowLabel: string;
  baseCapacity: number;
}

export type PaymentMethod = 'pay-to-pro' | 'pay-online';
export type ProSettlementMode = 'upi-to-pro' | 'cash-to-pro';
export type BookingStatus = 'confirmed' | 'completed' | 'cancelled';
export type PaymentStatus = 'due-to-pro' | 'paid-to-pro' | 'paid-online';

export interface BookingRecord {
  id: string;
  createdAt: string;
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
  specialistUpiId: string;
  customerName: string;
  customerPhone: string;
  addressLine: string;
  cityPincode: string;
  surfaceNotes: string;
  subtotal: number;
  tipAmount: number;
  totalPaid: number;
  paymentMethod: PaymentMethod;
  paymentStatus: PaymentStatus;
  settlementMode?: ProSettlementMode;
  paymentReference?: string;
  paidAt?: string;
  status: BookingStatus;
}
