import { Calendar, Check, Clock, Loader2, UserCheck, Wallet } from 'lucide-react';
import { type FormEvent, useMemo, useState } from 'react';
import { BUSINESS } from '../config/business';
import {
  CLEANING_SPECIALISTS,
  formatINR,
  PROPERTY_TIERS,
  SERVICE_ADDONS,
  SERVICES_CATALOG,
  TIME_SLOTS,
} from '../data/catalog';
import { computeQuote, scaledServicePrice } from '../lib/pricing';
import { getUpcomingDates } from '../lib/schedule';
import { findSpecialist, pickSpecialist } from '../lib/specialists';
import { LIMITS, validateBookingRequest } from '../lib/validation';
import type { AvailabilityMap, BookingRequest, SlotAvailability } from '../types/booking';
import { AnimatePresence, cta, EASE_OUT, fadeUp, interactive, motion, Reveal, Spinner, Stagger, tap, Tile } from './motion';

interface BookingStudioProps {
  selectedServiceIds: string[];
  onToggleService: (serviceId: string) => void;
  availability: AvailabilityMap | null;
  availabilityError: string | null;
  onRetryAvailability: () => void;
  onCreateBooking: (request: BookingRequest) => Promise<void>;
}

const isBookable = (s: SlotAvailability | undefined) => Boolean(s && s.open && s.remaining > 0);

export function BookingStudio({
  selectedServiceIds,
  onToggleService,
  availability,
  availabilityError,
  onRetryAvailability,
  onCreateBooking,
}: BookingStudioProps) {
  const upcomingDates = useMemo(() => getUpcomingDates(), []);

  const [propertyTierId, setPropertyTierId] = useState<string>('5-seater');
  const [selectedAddOnIds, setSelectedAddOnIds] = useState<string[]>([]);
  const [selectedDateIso, setSelectedDateIso] = useState<string>(upcomingDates[1]?.iso ?? upcomingDates[0].iso);
  const [preferredSlotId, setSelectedSlotId] = useState<string>('slot-1030');
  const [preferredSpecialist, setSpecialistSelection] = useState<string>('auto');

  const [customerName, setCustomerName] = useState('');
  const [customerPhone, setCustomerPhone] = useState('');
  const [addressLine, setAddressLine] = useState('');
  const [city, setCity] = useState('Surat');
  const [pincode, setPincode] = useState('');
  const [surfaceNotes, setSurfaceNotes] = useState('');
  const [consent, setConsent] = useState(false);

  const [formError, setFormError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const slotsForDate = availability?.[selectedDateIso];
  // If the preferred slot is (or becomes) unavailable, fall back to the first open slot that day.
  const selectedSlotId =
    !slotsForDate || isBookable(slotsForDate[preferredSlotId])
      ? preferredSlotId
      : (TIME_SLOTS.find((s) => isBookable(slotsForDate[s.id]))?.id ?? preferredSlotId);
  const selectedSlotState = slotsForDate?.[selectedSlotId];
  const slotIsBookable = isBookable(selectedSlotState);
  const busySpecialistIds = selectedSlotState?.busySpecialistIds ?? [];
  // A hand-picked specialist who is busy in this slot falls back to auto-assign.
  const specialistSelection =
    preferredSpecialist !== 'auto' && busySpecialistIds.includes(preferredSpecialist) ? 'auto' : preferredSpecialist;

  const activeTier = PROPERTY_TIERS.find((t) => t.id === propertyTierId) ?? PROPERTY_TIERS[1];
  const quote = useMemo(
    () => computeQuote(selectedServiceIds, propertyTierId, selectedAddOnIds),
    [selectedServiceIds, propertyTierId, selectedAddOnIds]
  );
  const activeDateObj = upcomingDates.find((d) => d.iso === selectedDateIso) ?? upcomingDates[0];
  const activeSlotObj = TIME_SLOTS.find((s) => s.id === selectedSlotId) ?? TIME_SLOTS[0];

  const assignedSpecialist =
    specialistSelection === 'auto'
      ? pickSpecialist(selectedServiceIds, busySpecialistIds)
      : findSpecialist(specialistSelection);

  const toggleAddOn = (id: string) => {
    setSelectedAddOnIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setFormError(null);

    if (!availability) {
      setFormError('Still loading live slot availability — please wait a moment.');
      return;
    }
    if (!slotIsBookable) {
      setFormError('This arrival window is not available. Please choose another slot.');
      return;
    }

    const request: BookingRequest = {
      serviceIds: selectedServiceIds,
      propertyTierId,
      addOnIds: selectedAddOnIds,
      dateIso: selectedDateIso,
      slotId: selectedSlotId,
      specialistId: specialistSelection,
      customerName,
      customerPhone,
      addressLine,
      city,
      pincode,
      surfaceNotes,
      consent,
    };
    const check = validateBookingRequest(request);
    if (!check.ok) {
      setFormError(check.error);
      return;
    }

    setSubmitting(true);
    try {
      await onCreateBooking(request);
      setSurfaceNotes('');
    } catch (err) {
      setFormError((err as Error).message);
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'mt-1.5 w-full border border-[#D8D2C8] bg-[#FFFFFF] px-3.5 py-2.5 text-sm text-[#1C1A17] placeholder:text-[#9A948A] focus:border-[#9A6B2F]';

  return (
    <section id="book" className="border-b border-[#E5E0D8] bg-[#FFFFFF] py-16 lg:py-24">
      <div className="mx-auto max-w-7xl px-5 sm:px-8">
        <Reveal className="max-w-2xl">
          <p className="text-xs font-medium text-[#9A6B2F]">Sofa Slot Booking · Pay After Service</p>
          <h2 className="mt-2 font-serif text-3xl font-medium tracking-tight text-[#1C1A17] sm:text-4xl">
            Pick your sofa treatment, lock a slot, and pay after the job.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#5C564E]">
            Combine sofa shampooing, cushion sanitization, and on-site spring or foam repairs in one
            visit. Book with ₹0 upfront and pay by cash or UPI only after inspecting your seating.
          </p>
        </Reveal>

        <form onSubmit={handleSubmit} noValidate className="mt-12 grid grid-cols-1 gap-10 lg:grid-cols-12 lg:items-start">
          <div className="space-y-12 lg:col-span-7">
            {/* Step 01: Services & size */}
            <Reveal className="border-t border-[#E5E0D8] pt-8">
              <div className="flex items-baseline justify-between gap-4">
                <h3 className="font-serif text-2xl font-medium text-[#1C1A17]">
                  <span className="mr-2 font-mono text-sm text-[#9A6B2F]">01.</span>
                  Select Sofa, Cushion &amp; Repair Services
                </h3>
                <AnimatedText value={`${quote.services.length} selected`} className="text-xs text-[#5C564E] tabular-nums" />
              </div>

              <Stagger className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2" stagger={0.05}>
                {SERVICES_CATALOG.map((service) => {
                  const isChecked = selectedServiceIds.includes(service.id);
                  return (
                    <motion.div key={service.id} variants={fadeUp}>
                      <Tile
                        selected={isChecked}
                        onClick={() => onToggleService(service.id)}
                        className="flex h-full w-full items-start justify-between gap-3 p-4 text-left"
                      >
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-[#1C1A17]">{service.name}</p>
                          <p className="mt-0.5 text-xs text-[#5C564E]">
                            {service.durationLabel} <span aria-hidden="true">·</span> {service.crewSize}
                          </p>
                          <AnimatedText
                            value={formatINR(scaledServicePrice(service, activeTier))}
                            className="mt-2 block font-mono text-xs font-medium text-[#9A6B2F] tabular-nums"
                          />
                        </div>
                        <CheckBox checked={isChecked} />
                      </Tile>
                    </motion.div>
                  );
                })}
              </Stagger>

              <div className="mt-7">
                <p className="text-xs font-semibold text-[#1C1A17]">Sofa / Seating Set Size</p>
                <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-4">
                  {PROPERTY_TIERS.map((tier) => {
                    const active = propertyTierId === tier.id;
                    return (
                      <Tile
                        key={tier.id}
                        tone="dark"
                        selected={active}
                        onClick={() => setPropertyTierId(tier.id)}
                        className="px-3.5 py-3 text-left"
                      >
                        <span className="block text-xs font-semibold whitespace-nowrap">{tier.label}</span>
                        <span className={`mt-1 block text-[11px] ${active ? 'text-[#D6D0C6]' : 'text-[#5C564E]'}`}>
                          {tier.areaHint}
                        </span>
                      </Tile>
                    );
                  })}
                </div>
              </div>

              <div className="mt-7">
                <p className="text-xs font-semibold text-[#1C1A17]">Optional Cushion &amp; Protection Add-Ons</p>
                <div className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2">
                  {SERVICE_ADDONS.map((addon) => {
                    const checked = selectedAddOnIds.includes(addon.id);
                    return (
                      <Tile
                        key={addon.id}
                        selected={checked}
                        onClick={() => toggleAddOn(addon.id)}
                        className="flex items-start justify-between gap-3 px-4 py-3 text-left"
                      >
                        <div>
                          <p className="text-xs font-semibold text-[#1C1A17]">{addon.name}</p>
                          <p className="mt-0.5 text-[11px] text-[#5C564E]">{addon.description}</p>
                        </div>
                        <span className="shrink-0 font-mono text-xs font-medium whitespace-nowrap text-[#1C1A17] tabular-nums">
                          +{formatINR(addon.price)}
                        </span>
                      </Tile>
                    );
                  })}
                </div>
              </div>
            </Reveal>

            {/* Step 02: Date & slot */}
            <Reveal className="border-t border-[#E5E0D8] pt-8">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-serif text-2xl font-medium text-[#1C1A17]">
                  <span className="mr-2 font-mono text-sm text-[#9A6B2F]">02.</span>
                  Reserve Date &amp; Arrival Slot
                </h3>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#5C564E]">
                  <Calendar className="h-3.5 w-3.5 text-[#9A6B2F]" aria-hidden="true" />
                  <AnimatedText value={activeDateObj.fullLabel} />
                </span>
              </div>

              <Stagger className="mt-5 grid grid-cols-5 gap-2 md:grid-cols-10" stagger={0.03}>
                {upcomingDates.map((d) => {
                  const active = d.iso === selectedDateIso;
                  const dayHasSlots = availability
                    ? TIME_SLOTS.some((s) => isBookable(availability[d.iso]?.[s.id]))
                    : true;
                  return (
                    <motion.div key={d.iso} variants={fadeUp}>
                      <Tile
                        tone="solid"
                        selected={active}
                        onClick={() => setSelectedDateIso(d.iso)}
                        idleStyle={dayHasSlots ? undefined : { backgroundColor: '#F1EFEA', color: '#9A948A' }}
                        aria-label={`${d.fullLabel}${dayHasSlots ? '' : ' (fully booked)'}`}
                        className="flex w-full flex-col items-center justify-center px-1.5 py-2.5"
                      >
                        <span className={`text-[10px] font-medium ${active ? 'text-[#F8F7F4]' : 'text-[#5C564E]'}`}>{d.weekday}</span>
                        <span className="mt-0.5 font-mono text-base font-medium tabular-nums">{d.dayNum}</span>
                        <span className={`text-[10px] ${active ? 'text-[#F8F7F4]' : 'text-[#5C564E]'}`}>{d.monthShort}</span>
                      </Tile>
                    </motion.div>
                  );
                })}
              </Stagger>

              <AnimatePresence initial={false}>
                {availabilityError && (
                  <motion.div
                    key="availability-error"
                    role="alert"
                    initial={{ opacity: 0, height: 0 }}
                    animate={{ opacity: 1, height: 'auto' }}
                    exit={{ opacity: 0, height: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 flex flex-wrap items-center justify-between gap-3 border border-[#C69C63]/60 bg-[#FBF5EC] px-4 py-3 text-xs text-[#7D5422]">
                      <span>Live availability could not be loaded: {availabilityError}</span>
                      <motion.button type="button" onClick={onRetryAvailability} {...tap()} className="font-semibold underline underline-offset-4">
                        Retry
                      </motion.button>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              {/* Re-staggers whenever the date changes */}
              <motion.div
                key={selectedDateIso}
                className="mt-5 grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-3"
                initial="hidden"
                animate="show"
                variants={{ hidden: {}, show: { transition: { staggerChildren: 0.05 } } }}
              >
                {TIME_SLOTS.map((slot) => {
                  const state = slotsForDate?.[slot.id];
                  const loading = !availability;
                  const closed = Boolean(state && !state.open);
                  const full = Boolean(state && state.open && state.remaining === 0);
                  const disabled = loading || closed || full;
                  const isSelected = selectedSlotId === slot.id && !disabled;
                  const statusText = loading
                    ? 'Checking…'
                    : closed
                      ? 'Closed'
                      : full
                        ? 'Booked out'
                        : `${state!.remaining} ${state!.remaining === 1 ? 'crew' : 'crews'} open`;

                  return (
                    <motion.div key={slot.id} variants={{ hidden: { opacity: 0, y: 10 }, show: { opacity: 1, y: 0 } }}>
                      <Tile
                        tone="dark"
                        selected={isSelected}
                        disabled={disabled}
                        onClick={() => setSelectedSlotId(slot.id)}
                        className="flex w-full flex-col items-start p-4 text-left"
                      >
                        <div className="flex w-full items-center justify-between gap-2">
                          <span className="inline-flex items-center gap-1.5 font-mono text-sm font-medium tabular-nums">
                            <Clock className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{slot.timeLabel}</span>
                          </span>
                          <AnimatedText
                            value={statusText}
                            className={`text-[11px] tabular-nums ${
                              disabled ? 'text-[#8C8479]' : isSelected ? 'text-[#C69C63]' : 'text-[#5C564E]'
                            }`}
                          />
                        </div>
                        <span className={`mt-1 text-[11px] ${isSelected ? 'text-[#D6D0C6]' : 'text-[#5C564E]'}`}>
                          {slot.windowLabel}
                        </span>
                      </Tile>
                    </motion.div>
                  );
                })}
              </motion.div>
              <p className="mt-3 text-[11px] text-[#5C564E]">
                Same-day slots close 1 hour before the arrival window. All times are IST.
              </p>
            </Reveal>

            {/* Step 03: Specialist */}
            <Reveal className="border-t border-[#E5E0D8] pt-8">
              <div className="flex items-center justify-between gap-4">
                <h3 className="font-serif text-2xl font-medium text-[#1C1A17]">
                  <span className="mr-2 font-mono text-sm text-[#9A6B2F]">03.</span>
                  Choose Your Sofa &amp; Repair Specialist
                </h3>
                <span className="inline-flex items-center gap-1.5 text-xs text-[#5C564E]">
                  <UserCheck className="h-3.5 w-3.5 text-[#9A6B2F]" aria-hidden="true" />
                  <span>Know who visits</span>
                </span>
              </div>

              <div className="mt-5 space-y-3">
                <Tile
                  selected={specialistSelection === 'auto'}
                  onClick={() => setSpecialistSelection('auto')}
                  className="flex w-full items-center justify-between px-4 py-3.5 text-left"
                >
                  <div>
                    <p className="text-sm font-semibold text-[#1C1A17]">Auto-Assign Best Matched Specialist</p>
                    <p className="mt-0.5 text-xs text-[#5C564E]">
                      {specialistSelection === 'auto' && assignedSpecialist ? (
                        <>
                          Currently matches{' '}
                          <AnimatedText value={assignedSpecialist.name} className="font-medium text-[#1C1A17]" /> (
                          {assignedSpecialist.specialty})
                        </>
                      ) : (
                        'Matches the free specialist who leads most of your selected services.'
                      )}
                    </p>
                  </div>
                  <span className="shrink-0 text-xs font-medium whitespace-nowrap text-[#9A6B2F]">
                    {specialistSelection === 'auto' ? 'Selected' : 'Choose'}
                  </span>
                </Tile>

                <Stagger className="grid grid-cols-1 gap-3 sm:grid-cols-2" stagger={0.06}>
                  {CLEANING_SPECIALISTS.map((pro) => {
                    const isPicked = specialistSelection === pro.id;
                    const busy = busySpecialistIds.includes(pro.id);
                    return (
                      <motion.div key={pro.id} variants={fadeUp}>
                        <Tile
                          selected={isPicked}
                          disabled={busy}
                          onClick={() => setSpecialistSelection(pro.id)}
                          className={`flex h-full w-full items-start gap-3.5 p-4 text-left ${busy ? 'opacity-70' : ''}`}
                        >
                          <motion.div
                            className="flex h-10 w-10 shrink-0 items-center justify-center bg-[#1C1A17] font-serif text-base font-medium text-[#C69C63]"
                            animate={{ scale: isPicked ? 1.06 : 1 }}
                            transition={interactive}
                          >
                            {pro.initials}
                          </motion.div>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-baseline justify-between gap-2">
                              <p className="truncate text-sm font-semibold text-[#1C1A17]">{pro.name}</p>
                              {busy && <span className="shrink-0 text-[11px] text-[#8C8479]">Booked this slot</span>}
                            </div>
                            <p className="text-xs text-[#5C564E]">{pro.role}</p>
                            <p className="mt-1.5 text-[11px] text-[#5C564E] tabular-nums">
                              {pro.experienceYears} yrs experience <span aria-hidden="true">·</span>{' '}
                              <span className="font-mono">{pro.employeeCode}</span>
                            </p>
                          </div>
                        </Tile>
                      </motion.div>
                    );
                  })}
                </Stagger>
              </div>
            </Reveal>

            {/* Step 04: Address & contact */}
            <Reveal className="border-t border-[#E5E0D8] pt-8">
              <h3 className="font-serif text-2xl font-medium text-[#1C1A17]">
                <span className="mr-2 font-mono text-sm text-[#9A6B2F]">04.</span>
                Service Address &amp; Contact
              </h3>

              <div className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label htmlFor="booking-name" className="block text-xs font-medium text-[#1C1A17]">
                    Full Name
                  </label>
                  <input
                    id="booking-name"
                    type="text"
                    required
                    autoComplete="name"
                    maxLength={LIMITS.nameMax}
                    value={customerName}
                    onChange={(e) => setCustomerName(e.target.value)}
                    placeholder="e.g. Rohan Patel"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="booking-phone" className="block text-xs font-medium text-[#1C1A17]">
                    Mobile Number (WhatsApp / SMS Updates)
                  </label>
                  <input
                    id="booking-phone"
                    type="tel"
                    required
                    inputMode="tel"
                    autoComplete="tel-national"
                    maxLength={16}
                    value={customerPhone}
                    onChange={(e) => setCustomerPhone(e.target.value)}
                    placeholder="10-digit mobile number"
                    className={`${inputClass} font-mono placeholder:font-sans`}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="booking-address" className="block text-xs font-medium text-[#1C1A17]">
                    Flat / House No., Building &amp; Area
                  </label>
                  <input
                    id="booking-address"
                    type="text"
                    required
                    autoComplete="street-address"
                    maxLength={LIMITS.addressMax}
                    value={addressLine}
                    onChange={(e) => setAddressLine(e.target.value)}
                    placeholder="e.g. A-804, Rajhans Residency, Canal Road, Vesu"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="booking-city" className="block text-xs font-medium text-[#1C1A17]">
                    City
                  </label>
                  <input
                    id="booking-city"
                    type="text"
                    required
                    autoComplete="address-level2"
                    maxLength={LIMITS.cityMax}
                    value={city}
                    onChange={(e) => setCity(e.target.value)}
                    placeholder="Surat"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label htmlFor="booking-pincode" className="block text-xs font-medium text-[#1C1A17]">
                    Pincode
                  </label>
                  <input
                    id="booking-pincode"
                    type="text"
                    required
                    inputMode="numeric"
                    autoComplete="postal-code"
                    maxLength={6}
                    value={pincode}
                    onChange={(e) => setPincode(e.target.value.replace(/\D/g, ''))}
                    placeholder="395007"
                    className={`${inputClass} font-mono placeholder:font-sans`}
                  />
                </div>

                <div className="sm:col-span-2">
                  <label htmlFor="booking-notes" className="block text-xs font-medium text-[#1C1A17]">
                    Fabric &amp; Repair Notes (Optional)
                  </label>
                  <input
                    id="booking-notes"
                    type="text"
                    maxLength={LIMITS.notesMax}
                    value={surfaceNotes}
                    onChange={(e) => setSurfaceNotes(e.target.value)}
                    placeholder="e.g. Cream boucle L-sofa, coffee stain, sagging left seat foam"
                    className={inputClass}
                  />
                </div>
              </div>

              <div className="mt-8 border border-[#9A6B2F] bg-[#F8F7F4] p-5">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#1C1A17]">
                    <Wallet className="h-4 w-4 text-[#9A6B2F]" aria-hidden="true" />
                    <span>Pay After Service</span>
                  </span>
                  <span className="font-mono text-xs text-[#9A6B2F]">₹0 Now</span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#5C564E]">
                  Nothing is charged today. After inspecting the finished job, pay in cash to your
                  specialist{BUSINESS.upiId ? ' or by UPI to Amardeep' : ''}. You can record the
                  payment from “My Bookings”.
                </p>
              </div>

              <label className="mt-6 flex cursor-pointer items-start gap-3 text-xs leading-relaxed text-[#5C564E]">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-0.5 h-4 w-4 shrink-0 accent-[#9A6B2F]"
                />
                <span>
                  I agree that Amardeep Cleaning &amp; Service may use my name, phone number and
                  address to schedule and carry out this visit, as described in the{' '}
                  <a href="/privacy" target="_blank" rel="noopener" className="font-medium text-[#1C1A17] underline underline-offset-2">
                    Privacy Notice
                  </a>
                  .
                </span>
              </label>
            </Reveal>
          </div>

          {/* Summary */}
          <aside className="lg:sticky lg:top-24 lg:col-span-5">
            <Reveal delay={0.1}>
              <div className="bg-[#1C1A17] p-6 text-[#F8F7F4] sm:p-8">
                <div className="border-b border-[#2E2A25] pb-5">
                  <p className="text-xs text-[#C69C63]">Slot Summary</p>
                  <h3 className="mt-1 font-serif text-2xl font-medium text-[#F8F7F4]">Amardeep Dispatch Sheet</h3>
                </div>

                <motion.div layout className="mt-6 space-y-3 border-b border-[#2E2A25] pb-6">
                  <AnimatePresence initial={false} mode="popLayout">
                    {quote.services.length === 0 && (
                      <motion.p key="empty" {...listItemMotion} className="text-xs text-[#A8A095]">
                        Select one or more services on the left to compute your tariff.
                      </motion.p>
                    )}
                    {quote.services.map((s) => (
                      <motion.div key={s.id} layout {...listItemMotion} className="flex items-baseline justify-between gap-4 text-sm">
                        <div>
                          <p className="font-medium text-[#F8F7F4]">{s.name}</p>
                          <p className="text-xs text-[#A8A095]">{activeTier.label}</p>
                        </div>
                        <AnimatedText value={formatINR(s.price)} className="shrink-0 font-mono text-sm text-[#F8F7F4] tabular-nums" />
                      </motion.div>
                    ))}
                    {quote.addOns.map((addon) => (
                      <motion.div key={addon.id} layout {...listItemMotion} className="flex items-baseline justify-between gap-4 text-xs text-[#D6D0C6]">
                        <span>+ {addon.name}</span>
                        <span className="shrink-0 font-mono tabular-nums">{formatINR(addon.price)}</span>
                      </motion.div>
                    ))}
                  </AnimatePresence>
                </motion.div>

                <motion.dl layout className="mt-6 space-y-3 border-b border-[#2E2A25] pb-6 text-xs">
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#A8A095]">Scheduled Date</dt>
                    <dd className="text-right font-medium text-[#F8F7F4]">
                      <AnimatedText value={activeDateObj.fullLabel} />
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#A8A095]">Arrival Window</dt>
                    <dd className="text-right font-mono text-[#F8F7F4] tabular-nums">
                      <AnimatedText value={slotIsBookable ? activeSlotObj.windowLabel : 'Choose an open slot'} />
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#A8A095]">Assigned Specialist</dt>
                    <dd className="text-right">
                      {assignedSpecialist ? (
                        <>
                          <AnimatedText value={assignedSpecialist.name} className="block font-medium text-[#F8F7F4]" />
                          <span className="font-mono text-[11px] text-[#C69C63]">{assignedSpecialist.employeeCode}</span>
                        </>
                      ) : (
                        <span className="text-[#A8A095]">—</span>
                      )}
                    </dd>
                  </div>
                  <div className="flex justify-between gap-4">
                    <dt className="text-[#A8A095]">Payment</dt>
                    <dd className="text-right font-medium text-[#F8F7F4]">After service · Cash{BUSINESS.upiId ? ' or UPI' : ''}</dd>
                  </div>
                </motion.dl>

                <motion.div layout className="mt-6 space-y-2">
                  <div className="flex items-baseline justify-between text-sm">
                    <span className="text-[#D6D0C6]">Total Service Tariff</span>
                    <AnimatedText value={formatINR(quote.total)} className="font-mono text-2xl font-medium text-[#F8F7F4] tabular-nums" />
                  </div>
                  <div className="flex items-baseline justify-between text-xs text-[#C69C63]">
                    <span>Due today to lock slot</span>
                    <span className="font-mono text-sm font-medium tabular-nums">₹0</span>
                  </div>
                </motion.div>

                <AnimatePresence initial={false}>
                  {formError && (
                    <motion.div
                      key={formError}
                      role="alert"
                      initial={{ opacity: 0, height: 0, x: 0 }}
                      animate={{ opacity: 1, height: 'auto', x: [0, -6, 6, -3, 3, 0] }}
                      exit={{ opacity: 0, height: 0 }}
                      transition={{ duration: 0.35, x: { duration: 0.4 } }}
                      className="overflow-hidden"
                    >
                      <div className="mt-5 border border-[#C69C63]/60 bg-[#2B2722] px-4 py-3 text-xs text-[#F3D7AD]">{formError}</div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <motion.button
                  type="submit"
                  disabled={submitting}
                  {...cta({ backgroundColor: '#9A6B2F', opacity: submitting ? 0.75 : 1 }, { backgroundColor: '#B07C3A' }, { disabled: submitting, lift: true })}
                  className={`mt-6 inline-flex w-full items-center justify-center gap-2 rounded-sm bg-[#9A6B2F] px-6 py-4 text-sm font-semibold text-white ${submitting ? 'cursor-wait' : ''}`}
                >
                  {submitting && (
                    <Spinner>
                      <Loader2 className="h-4 w-4" />
                    </Spinner>
                  )}
                  {submitting ? 'Confirming your slot…' : 'Confirm Slot — Pay After Service'}
                </motion.button>

                <p className="mt-4 text-center text-[11px] text-[#8C8479]">
                  Free rescheduling or cancellation online up to 2 hours before arrival
                </p>
              </div>
            </Reveal>
          </aside>
        </form>
      </div>
    </section>
  );
}

const listItemMotion = {
  initial: { opacity: 0, x: -12 },
  animate: { opacity: 1, x: 0 },
  exit: { opacity: 0, x: 12 },
  transition: { duration: 0.25 },
} as const;

/** Text that cross-fades (slides up) whenever its value changes — prices, dates, names. */
function AnimatedText({ value, className = '' }: { value: string; className?: string }) {
  return (
    <span className={`relative inline-block overflow-hidden align-bottom ${className}`}>
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.span
          key={value}
          className="inline-block"
          initial={{ y: '100%', opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          exit={{ y: '-100%', opacity: 0 }}
          transition={{ duration: 0.25, ease: EASE_OUT }}
        >
          {value}
        </motion.span>
      </AnimatePresence>
    </span>
  );
}

/** Square check indicator with an animated fill and tick. */
function CheckBox({ checked }: { checked: boolean }) {
  return (
    <motion.span
      initial={false}
      animate={{
        backgroundColor: checked ? '#9A6B2F' : '#FFFFFF',
        borderColor: checked ? '#9A6B2F' : '#C9C2B6',
        scale: checked ? [1, 1.15, 1] : 1,
      }}
      transition={{ duration: 0.25 }}
      className="mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded-xs border text-white"
    >
      <AnimatePresence initial={false}>
        {checked && (
          <motion.span
            key="tick"
            initial={{ scale: 0, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ scale: 0, opacity: 0 }}
            transition={{ type: 'spring', stiffness: 500, damping: 25 }}
            className="inline-flex"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
          </motion.span>
        )}
      </AnimatePresence>
    </motion.span>
  );
}
